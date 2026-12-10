/**
 * Owner-only first-Administrator bootstrap for a newly initialized PMS-VRY database.
 *
 * Run manually from the Apps Script editor:
 *   initializeFirstAdministrator('PMS_VRY_FRESH_DB_... spreadsheet ID')
 *
 * Required Script Properties:
 *   PM_DATABASE_BINDING_OWNER_EMAIL - verified deploying owner
 *   PM_INITIAL_ADMIN_EMAILS - JSON array or comma/semicolon/newline-separated email addresses
 * Optional Script Property:
 *   PM_INITIAL_ADMIN_NAMES_JSON - JSON object mapping normalized email to display name
 *
 * This helper is intentionally separate from normal WebApp APIs and does not
 * bind or repoint the WebApp database. It refuses to run until the canonical
 * schema manifest is approved and the target is a verified fresh database.
 */

function initializeFirstAdministrator(databaseSpreadsheetId) {
  return initializeFirstAdministratorForSpreadsheet_(
    databaseSpreadsheetId,
    PMS_DATABASE_SCHEMA_MANIFEST_
  );
}

/**
 * TEST-only convenience entry point. Uses the explicitly configured blank
 * TEST spreadsheet and does not require copying its ID into the editor call.
 */
function initializeConfiguredTestAdministrator() {
  const targetId = String(PropertiesService.getScriptProperties()
    .getProperty('PM_TEST_DATABASE_SPREADSHEET_ID') || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(targetId)) {
    throw new Error('PM_TEST_DATABASE_SPREADSHEET_ID must identify the intended TEST spreadsheet.');
  }
  return initializeFirstAdministratorForSpreadsheet_(targetId, PMS_DATABASE_SCHEMA_MANIFEST_);
}

/**
 * Normalizes the optional email-to-display-name map for first-Administrator setup.
 * Missing names intentionally fall back to the email address as Full_Name.
 */
function normalizeFirstAdministratorNames_(rawNames, emails) {
  const raw = String(rawNames || '').trim();
  if (!raw) return Object.create(null);

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error('PM_INITIAL_ADMIN_NAMES_JSON must be a valid JSON object.');
  }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
    throw new Error('PM_INITIAL_ADMIN_NAMES_JSON must be a valid JSON object.');
  }

  const namesByEmail = Object.create(null);
  Object.keys(parsed).forEach(key => {
    const normalizedEmail = String(key || '').trim().toLowerCase();
    if (!normalizedEmail || Object.prototype.hasOwnProperty.call(namesByEmail, normalizedEmail)) {
      throw new Error('PM_INITIAL_ADMIN_NAMES_JSON contains duplicate email keys after normalization.');
    }
    namesByEmail[normalizedEmail] = String(parsed[key] || '').trim();
  });

  const expectedEmails = emails.slice().map(email => String(email || '').trim().toLowerCase());
  const suppliedEmails = Object.keys(namesByEmail);
  if (suppliedEmails.length !== expectedEmails.length ||
      expectedEmails.some(email => !Object.prototype.hasOwnProperty.call(namesByEmail, email) ||
        !namesByEmail[email] || namesByEmail[email].length > 150) ||
      suppliedEmails.some(email => expectedEmails.indexOf(email) === -1)) {
    throw new Error('PM_INITIAL_ADMIN_NAMES_JSON, when supplied, must contain exactly one non-empty display name (maximum 150 characters) for each PM_INITIAL_ADMIN_EMAILS address.');
  }
  return namesByEmail;
}

function initializeFirstAdministratorForSpreadsheet_(databaseSpreadsheetId, schemaManifest) {
  const manifest = validateFreshDatabaseManifest_(schemaManifest);
  const properties = PropertiesService.getScriptProperties();
  const expectedOwner = String(properties.getProperty('PM_DATABASE_BINDING_OWNER_EMAIL') || '').trim().toLowerCase();
  const activeEmail = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const effectiveEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  // Apps Script may intentionally hide the active user's email in editor
  // execution. The effective identity must still match the configured owner;
  // if active identity is exposed, it must not conflict with that owner.
  if (!expectedOwner || !effectiveEmail || effectiveEmail !== expectedOwner ||
      (activeEmail && activeEmail !== expectedOwner)) {
    throw new Error('First Administrator bootstrap is restricted to the verified deploying owner running from the Apps Script editor.');
  }

  const targetId = String(databaseSpreadsheetId || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(targetId)) {
    throw new Error('An explicit valid fresh database spreadsheet ID is required.');
  }
  const currentlyBoundId = String(properties.getProperty('PM_DATABASE_SPREADSHEET_ID') || '').trim();
  if (currentlyBoundId && currentlyBoundId === targetId) {
    throw new Error('First Administrator bootstrap refuses to modify the currently bound database. Use the separate fresh database ID.');
  }

  const rawEmails = String(properties.getProperty('PM_INITIAL_ADMIN_EMAILS') || '').trim();
  if (!rawEmails) throw new Error('PM_INITIAL_ADMIN_EMAILS is not configured.');
  let parsedEmails;
  try {
    const parsed = JSON.parse(rawEmails);
    parsedEmails = Array.isArray(parsed) ? parsed : rawEmails.split(/[;,\n]/);
  } catch (error) {
    parsedEmails = rawEmails.split(/[;,\n]/);
  }
  const emails = parsedEmails.map(value => String(value || '').trim().toLowerCase())
    .filter((value, index, all) => value && all.indexOf(value) === index);
  if (!emails.length || emails.some(email => email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error('PM_INITIAL_ADMIN_EMAILS must contain one or more valid email addresses.');
  }

  const rawNames = String(properties.getProperty('PM_INITIAL_ADMIN_NAMES_JSON') || '').trim();
  const namesByEmail = normalizeFirstAdministratorNames_(rawNames, emails);

  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(30000);
  let database = null;
  let usersSheet = null;
  let auditSheet = null;
  let priorTrustedEmails = null;
  let trustedAllowlistChanged = false;
  const insertedUsers = [];
  let insertedAudit = null;
  let bootstrapCompleted = false;
  try {
    // Re-check owner and one-time configuration after acquiring the lock.
    const lockedEffectiveEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    const lockedActiveEmail = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    if (lockedEffectiveEmail !== expectedOwner || (lockedActiveEmail && lockedActiveEmail !== expectedOwner) ||
        String(properties.getProperty('PM_INITIAL_ADMIN_EMAILS') || '').trim() !== rawEmails) {
      throw new Error('Owner identity or one-time bootstrap configuration changed before execution.');
    }

    database = SpreadsheetApp.openById(targetId);
    if (!database || String(database.getId() || '') !== targetId) {
      throw new Error('Fresh database identity verification failed.');
    }
    const databaseFile = DriveApp.getFileById(targetId);
    const owner = databaseFile.getOwner();
    const fileOwnerEmail = owner ? String(owner.getEmail() || '').trim().toLowerCase() : '';
    if (!fileOwnerEmail || fileOwnerEmail !== expectedOwner) {
      throw new Error('Target spreadsheet is not owned by the verified deploying owner.');
    }
    const configuredTestDatabaseId = String(properties.getProperty('PM_TEST_DATABASE_SPREADSHEET_ID') || '').trim();
    const isGuardedFreshDatabase = String(database.getName() || '').indexOf('PMS_VRY_FRESH_DB_') === 0;
    const isExplicitConfiguredTestDatabase = !!configuredTestDatabaseId && configuredTestDatabaseId === targetId;
    if (!isGuardedFreshDatabase && !isExplicitConfiguredTestDatabase) {
      throw new Error('Target must be a guarded fresh database or the explicitly configured TEST database.');
    }

    const actualSheets = database.getSheets();
    const expectedSheetNames = manifest.tables.map(table => table.sheetName).sort();
    const actualSheetNames = Array.isArray(actualSheets)
      ? actualSheets.map(sheet => String(sheet.getName() || '')).sort()
      : [];
    if (!Array.isArray(actualSheets) || JSON.stringify(actualSheetNames) !== JSON.stringify(expectedSheetNames)) {
      throw new Error('Target spreadsheet tab inventory does not exactly match the approved fresh-database manifest.');
    }
    manifest.tables.forEach(table => {
      const sheet = database.getSheetByName(table.sheetName);
      if (!sheet || sheet.getLastColumn() !== table.headers.length) {
        throw new Error(table.sheetName + ' is missing or has an unexpected header width.');
      }
      const actualHeaders = sheet.getRange(1, 1, 1, table.headers.length).getValues()[0]
        .map(value => String(value || '').trim());
      if (JSON.stringify(actualHeaders) !== JSON.stringify(table.headers)) {
        throw new Error(table.sheetName + ' ordered headers do not match the approved manifest.');
      }
      if (table.tableKey !== 'ROLE_PERMISSIONS' && sheet.getLastRow() !== 1) {
        throw new Error(table.sheetName + ' is not empty. First Administrator bootstrap requires a fresh, header-only database.');
      }
    });

    const findTable = key => manifest.tables.find(table => table.tableKey === key);
    const usersTable = findTable('USERS');
    const permissionsTable = findTable('ROLE_PERMISSIONS');
    const credentialsTable = findTable('AUTH_CREDENTIALS');
    const sessionsTable = findTable('AUTH_SESSIONS');
    const auditTable = findTable('AUDIT_LOGS');
    if (!usersTable || !permissionsTable || !auditTable || !credentialsTable || !sessionsTable) {
      throw new Error('Fresh database manifest is missing a required identity or audit table.');
    }
    usersSheet = database.getSheetByName(usersTable.sheetName);
    const permissionsSheet = database.getSheetByName(permissionsTable.sheetName);
    const credentialsSheet = database.getSheetByName(credentialsTable.sheetName);
    const sessionsSheet = database.getSheetByName(sessionsTable.sheetName);
    auditSheet = database.getSheetByName(auditTable.sheetName);
    if (!usersSheet || !permissionsSheet || !credentialsSheet || !sessionsSheet || !auditSheet) {
      throw new Error('Fresh database is missing Users, Auth_Credentials, Auth_Sessions, Role_Permissions, or Audit_Logs.');
    }

    function verifyHeaders(sheet, table) {
      const lastColumn = sheet.getLastColumn();
      if (lastColumn !== table.headers.length) {
        throw new Error(table.sheetName + ' header width does not match the approved manifest.');
      }
      const actual = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(value => String(value || '').trim());
      if (JSON.stringify(actual) !== JSON.stringify(table.headers)) {
        throw new Error(table.sheetName + ' ordered headers do not match the approved manifest.');
      }
    }
    verifyHeaders(usersSheet, usersTable);
    verifyHeaders(permissionsSheet, permissionsTable);
    verifyHeaders(credentialsSheet, credentialsTable);
    verifyHeaders(sessionsSheet, sessionsTable);
    verifyHeaders(auditSheet, auditTable);
    if (credentialsSheet.getLastRow() !== 1 || sessionsSheet.getLastRow() !== 1) {
      throw new Error('Auth_Credentials and Auth_Sessions must be empty before first Administrator bootstrap.');
    }
    if (usersSheet.getLastRow() !== 1) {
      throw new Error('Users is not empty. First Administrator bootstrap is permitted only once on a blank fresh database.');
    }
    if (auditSheet.getLastRow() !== 1) {
      throw new Error('Audit_Logs is not empty. Review the existing bootstrap history before retrying.');
    }

    const expectedPermissions = buildFreshDatabaseRolePermissionRecords_();
    const permissionLastRow = permissionsSheet.getLastRow();
    if (permissionLastRow !== expectedPermissions.length + 1) {
      throw new Error('Role_Permissions does not contain the complete seeded default role matrix.');
    }
    const actualPermissionRows = permissionsSheet.getRange(2, 1, expectedPermissions.length, permissionsTable.headers.length).getValues();
    const permissionIndex = {};
    permissionsTable.headers.forEach((header, index) => { permissionIndex[header] = index; });
    const actualPairs = {};
    actualPermissionRows.forEach(row => {
      const key = String(row[permissionIndex.Role_Name] || '') + '|' + String(row[permissionIndex.Module_Name] || '');
      actualPairs[key] = (actualPairs[key] || 0) + 1;
    });
    expectedPermissions.forEach(expected => {
      const key = expected.Role_Name + '|' + expected.Module_Name;
      if (actualPairs[key] !== 1) throw new Error('Role_Permissions has a missing or duplicate default permission pair: ' + key);
      const row = actualPermissionRows.find(item =>
        String(item[permissionIndex.Role_Name] || '') === expected.Role_Name &&
        String(item[permissionIndex.Module_Name] || '') === expected.Module_Name);
      ['Can_View','Can_Create','Can_Edit','Can_Delete','Can_Approve','Can_Import','Can_Export'].forEach(field => {
        if (row[permissionIndex[field]] !== expected[field]) {
          throw new Error('Role_Permissions default ceiling differs for ' + key + ' / ' + field + '.');
        }
      });
    });

    priorTrustedEmails = getTrustedAdminEmails_();
    const now = new Date().toISOString();
    const userRows = emails.map((email, index) => {
      const suppliedName = String(namesByEmail[email] || '').trim();
      const fullName = suppliedName || email;
      if (fullName.length > 150) throw new Error('Administrator display name exceeds 150 characters for ' + email + '.');
      const record = {
        User_ID: 'USR-' + String(index + 1).padStart(3, '0'),
        Email: email,
        Full_Name: fullName,
        Position: '',
        Department: '',
        Department_Or_Team: '',
        Role_Name: 'Administrator',
        Role_ID: 'Administrator',
        Is_Active: 'TRUE',
        Created_At: now,
        Updated_At: now
      };
      return usersTable.headers.map(header => record[header] !== undefined ? record[header] : '');
    });

    userRows.forEach(row => {
      const targetRow = usersSheet.getLastRow() + 1;
      insertedUsers.push({ id: row[usersTable.headers.indexOf('User_ID')], row: row });
      usersSheet.getRange(targetRow, 1, 1, usersTable.headers.length).setValues([row]);
    });

    const userIdIndex = usersTable.headers.indexOf('User_ID');
    const emailIndex = usersTable.headers.indexOf('Email');
    const roleIndex = usersTable.headers.indexOf('Role_Name');
    const roleIdIndex = usersTable.headers.indexOf('Role_ID');
    const activeIndex = usersTable.headers.indexOf('Is_Active');
    const persistedRows = usersSheet.getRange(2, 1, usersSheet.getLastRow() - 1, usersTable.headers.length).getValues();
    insertedUsers.forEach(expected => {
      const matches = persistedRows.filter(row => String(row[userIdIndex] || '') === expected.id);
      if (matches.length !== 1 ||
          String(matches[0][emailIndex] || '').toLowerCase() !== String(expected.row[emailIndex] || '').toLowerCase() ||
          String(matches[0][roleIndex] || '') !== 'Administrator' ||
          String(matches[0][roleIdIndex] || '') !== 'Administrator' ||
          String(matches[0][activeIndex] || '').toUpperCase() !== 'TRUE') {
        throw new Error('First Administrator read-back verification failed for ' + expected.id + '.');
      }
    });

    const auditId = 'AUD-00001';
    const auditRecord = {
      Audit_ID: auditId,
      Timestamp: now,
      User_Email: expectedOwner,
      User_Name: expectedOwner,
      Action: 'FRESH_DATABASE_FIRST_ADMIN_BOOTSTRAP',
      Module_Name: 'Database',
      Record_ID: insertedUsers.map(item => item.id).join(','),
      Previous_Value: '',
      Updated_Value: JSON.stringify(insertedUsers.map(item => ({ userId: item.id, email: item.row[emailIndex] }))),
      Reason_For_Change: 'Owner-only first Administrator bootstrap for a newly initialized database.'
    };
    const auditRow = auditTable.headers.map(header => auditRecord[header] !== undefined ? auditRecord[header] : '');
    insertedAudit = { id: auditId, row: auditRow };
    auditSheet.getRange(2, 1, 1, auditTable.headers.length).setValues([auditRow]);
    const auditReadBack = auditSheet.getRange(2, 1, 1, auditTable.headers.length).getValues()[0];
    if (JSON.stringify(auditReadBack) !== JSON.stringify(auditRow)) {
      throw new Error('First Administrator audit read-back verification failed.');
    }

    const nextTrustedEmails = priorTrustedEmails.concat(emails)
      .map(email => String(email || '').trim().toLowerCase())
      .filter((email, index, all) => email && all.indexOf(email) === index);
    trustedAllowlistChanged = true;
    setTrustedAdminEmails_(nextTrustedEmails);
    const verifiedTrustedEmails = getTrustedAdminEmails_();
    if (emails.some(email => verifiedTrustedEmails.indexOf(email) === -1)) {
      throw new Error('Trusted Administrator allowlist read-back verification failed.');
    }

    properties.deleteProperty('PM_INITIAL_ADMIN_EMAILS');
    properties.deleteProperty('PM_INITIAL_ADMIN_NAMES_JSON');
    bootstrapCompleted = true;
    return {
      success: true,
      databaseSpreadsheetId: targetId,
      administratorCount: insertedUsers.length,
      userIds: insertedUsers.map(item => item.id),
      trustedAdministratorEmails: emails,
      credentialsCreated: 0,
      databaseBindingChanged: false,
      bootstrapAuditId: auditId
    };
  } catch (error) {
    const rollbackErrors = [];
    if (!bootstrapCompleted && insertedAudit && auditSheet) {
      try {
        const auditIdIndex = manifest.tables.find(table => table.tableKey === 'AUDIT_LOGS').headers.indexOf('Audit_ID');
        const rows = auditSheet.getLastRow() > 1
          ? auditSheet.getRange(2, 1, auditSheet.getLastRow() - 1, auditSheet.getLastColumn()).getValues()
          : [];
        const matches = [];
        rows.forEach((row, index) => {
          if (String(row[auditIdIndex] || '') === insertedAudit.id) matches.push(index + 2);
        });
        if (matches.length > 1) throw new Error('Bootstrap audit ID became ambiguous; row deletion was refused.');
        if (matches.length === 1) {
          const persisted = auditSheet.getRange(matches[0], 1, 1, insertedAudit.row.length).getValues()[0];
          if (JSON.stringify(persisted) !== JSON.stringify(insertedAudit.row)) {
            throw new Error('Bootstrap audit row changed; automatic deletion was refused.');
          }
          auditSheet.deleteRow(matches[0]);
        }
      } catch (rollbackError) { rollbackErrors.push('audit row: ' + rollbackError.message); }
    }
    if (!bootstrapCompleted && usersSheet && insertedUsers.length) {
      try {
        const idIndex = manifest.tables.find(table => table.tableKey === 'USERS').headers.indexOf('User_ID');
        const rows = usersSheet.getLastRow() > 1
          ? usersSheet.getRange(2, 1, usersSheet.getLastRow() - 1, usersSheet.getLastColumn()).getValues()
          : [];
        const rowsToDelete = [];
        rows.forEach((row, index) => {
          const expected = insertedUsers.find(item => item.id === String(row[idIndex] || ''));
          if (!expected) return;
          if (JSON.stringify(row) !== JSON.stringify(expected.row)) {
            throw new Error('Bootstrap user row changed; automatic deletion was refused: ' + expected.id);
          }
          rowsToDelete.push(index + 2);
        });
        rowsToDelete.sort((a, b) => b - a).forEach(rowNumber => usersSheet.deleteRow(rowNumber));
      } catch (rollbackError) { rollbackErrors.push('user rows: ' + rollbackError.message); }
    }
    if (!bootstrapCompleted && trustedAllowlistChanged && priorTrustedEmails) {
      try { setTrustedAdminEmails_(priorTrustedEmails); }
      catch (rollbackError) { rollbackErrors.push('trusted allowlist: ' + rollbackError.message); }
    }
    if (!bootstrapCompleted) {
      try {
        if (!properties.getProperty('PM_INITIAL_ADMIN_EMAILS')) {
          properties.setProperty('PM_INITIAL_ADMIN_EMAILS', rawEmails);
        }
        if (rawNames && !properties.getProperty('PM_INITIAL_ADMIN_NAMES_JSON')) {
          properties.setProperty('PM_INITIAL_ADMIN_NAMES_JSON', rawNames);
        }
      } catch (rollbackError) {
        rollbackErrors.push('one-time bootstrap properties: ' + rollbackError.message);
      }
    }
    if (rollbackErrors.length) {
      throw new Error('First Administrator bootstrap failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}
