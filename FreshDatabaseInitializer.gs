/**
 * Guarded fresh-database initializer.
 *
 * This module requires the canonical source-derived schema manifest to be
 * approved and the effective user to match the configured database owner.
 * It creates a separate spreadsheet only; it never changes
 * PM_DATABASE_SPREADSHEET_ID or modifies an existing database.
 */

function validateFreshDatabaseManifest_(schemaManifest) {
  const manifest = schemaManifest || PMS_DATABASE_SCHEMA_MANIFEST_;
  if (!manifest || manifest.authoritativeForFreshInitialization !== true) {
    throw new Error('Fresh database initialization is blocked: the canonical schema manifest is not authoritative.');
  }
  if (!Array.isArray(manifest.tables) || manifest.tables.length !== 47) {
    throw new Error('Fresh database manifest must contain exactly 47 required tabs.');
  }
  if (!Array.isArray(manifest.optionalCompatibilityTabs) || manifest.optionalCompatibilityTabs.length !== 0) {
    throw new Error('Fresh database manifest must not define optional compatibility tabs.');
  }

  const tableKeys = Object.create(null);
  const sheetNames = Object.create(null);
  manifest.tables.forEach(function(table) {
    if (!table || !/^[A-Z0-9_]+$/.test(String(table.tableKey || '')) ||
        !String(table.sheetName || '').trim() || !Array.isArray(table.headers) || !table.headers.length) {
      throw new Error('Fresh database manifest contains a malformed required table definition.');
    }
    const key = String(table.tableKey);
    const name = String(table.sheetName);
    if (tableKeys[key] || sheetNames[name]) {
      throw new Error('Fresh database manifest contains a duplicate table key or sheet name: ' + key + ' / ' + name);
    }
    tableKeys[key] = true;
    sheetNames[name] = true;
    const headers = table.headers.map(function(header) { return String(header || '').trim(); });
    if (headers.some(function(header) { return !header; }) ||
        headers.length !== new Set(headers).size ||
        headers.some(function(header, index) { return header !== table.headers[index]; })) {
      throw new Error('Fresh database manifest contains blank, duplicate, or untrimmed headers for ' + key + '.');
    }
  });

  const configuredKeys = Object.keys(DB_CONFIG.TABS || {});
  if (configuredKeys.length !== 44) {
    throw new Error('DB_CONFIG.TABS inventory changed; reconcile required and optional tabs before initialization.');
  }
  const missingOrMismatched = configuredKeys.filter(function(key) {
    const table = manifest.tables.find(function(item) { return item.tableKey === key; });
    return !table || table.sheetName !== DB_CONFIG.TABS[key];
  });
  if (missingOrMismatched.length) {
    throw new Error('Fresh database manifest does not match DB_CONFIG.TABS: ' + missingOrMismatched.join(', '));
  }

  const auxiliary = manifest.tables.filter(function(table) {
    return !Object.prototype.hasOwnProperty.call(DB_CONFIG.TABS, table.tableKey);
  }).map(function(table) { return table.tableKey + '|' + table.sheetName; }).sort();
  const expectedAuxiliary = [
    'CLIENT_PRESENTATIONS|Client_Presentations',
    'ESCALATIONS|Escalations',
    'PMO_SNAPSHOTS|PMO_Snapshots'
  ].sort();
  if (JSON.stringify(auxiliary) !== JSON.stringify(expectedAuxiliary)) {
    throw new Error('Fresh database manifest auxiliary-tab inventory does not match the approved three-tab set.');
  }
  return manifest;
}

function buildFreshDatabaseRolePermissionRecords_() {
  const records = [];
  let nextId = 0;
  REQUIRED_SYSTEM_ROLES.forEach(function(role) {
    SYSTEM_MODULES.forEach(function(moduleName) {
      const permission = getRolePermissionCeiling_(role, moduleName);
      nextId++;
      records.push({
        Permission_ID: 'PRM-' + String(nextId).padStart(4, '0'),
        Role_Name: role,
        Module_Name: moduleName,
        Can_View: permission.view === true,
        Can_Create: permission.create === true,
        Can_Edit: permission.edit === true,
        Can_Delete: permission.delete === true,
        Can_Approve: permission.approve === true,
        Can_Import: permission.import === true,
        Can_Export: permission.export === true
      });
    });
  });
  return records;
}

function initializeFreshDatabaseSpreadsheet_(spreadsheet, schemaManifest) {
  const manifest = validateFreshDatabaseManifest_(schemaManifest);
  if (!spreadsheet || typeof spreadsheet.getSheets !== 'function' ||
      typeof spreadsheet.insertSheet !== 'function' || typeof spreadsheet.getSheetByName !== 'function') {
    throw new Error('A valid newly created spreadsheet is required.');
  }

  const existingSheets = spreadsheet.getSheets();
  if (!Array.isArray(existingSheets) || existingSheets.length !== 1) {
    throw new Error('Fresh database initialization requires a new spreadsheet containing only its default blank sheet.');
  }
  const defaultSheet = existingSheets[0];
  if (defaultSheet.getLastRow() > 0 || defaultSheet.getLastColumn() > 0) {
    throw new Error('The default sheet is not blank; refusing to overwrite existing spreadsheet content.');
  }

  const createdSheets = [];
  manifest.tables.forEach(function(table, index) {
    let sheet;
    if (index === 0) {
      sheet = defaultSheet;
      sheet.setName(table.sheetName);
    } else {
      if (spreadsheet.getSheetByName(table.sheetName)) {
        throw new Error('A sheet already exists with the required name: ' + table.sheetName);
      }
      sheet = spreadsheet.insertSheet(table.sheetName);
    }
    if (sheet.getLastRow() > 0 || sheet.getLastColumn() > 0) {
      throw new Error('A target sheet is not blank; refusing to overwrite: ' + table.sheetName);
    }
    sheet.getRange(1, 1, 1, table.headers.length).setValues([table.headers]);
    sheet.setFrozenRows(1);
    createdSheets.push(sheet);
  });

  const roleTable = manifest.tables.find(function(table) { return table.tableKey === 'ROLE_PERMISSIONS'; });
  if (!roleTable) throw new Error('Role_Permissions is missing from the fresh database manifest.');
  const roleSheet = spreadsheet.getSheetByName(roleTable.sheetName);
  const roleRecords = buildFreshDatabaseRolePermissionRecords_();
  if (!roleRecords.length) throw new Error('The default role permission matrix is empty.');
  const roleRows = roleRecords.map(function(record) {
    return roleTable.headers.map(function(header) {
      return Object.prototype.hasOwnProperty.call(record, header) ? record[header] : '';
    });
  });
  roleSheet.getRange(2, 1, roleRows.length, roleTable.headers.length).setValues(roleRows);

  const actualNames = spreadsheet.getSheets().map(function(sheet) { return sheet.getName(); }).sort();
  const expectedNames = manifest.tables.map(function(table) { return table.sheetName; }).sort();
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
    throw new Error('Fresh database sheet inventory verification failed.');
  }

  manifest.tables.forEach(function(table) {
    const sheet = spreadsheet.getSheetByName(table.sheetName);
    const actualHeaders = sheet.getRange(1, 1, 1, table.headers.length).getValues()[0];
    if (JSON.stringify(actualHeaders) !== JSON.stringify(table.headers)) {
      throw new Error('Fresh database header verification failed for ' + table.sheetName + '.');
    }
    const expectedLastRow = table.tableKey === 'ROLE_PERMISSIONS' ? roleRows.length + 1 : 1;
    if (sheet.getLastRow() !== expectedLastRow || sheet.getFrozenRows() !== 1) {
      throw new Error('Fresh database row-count or frozen-header verification failed for ' + table.sheetName + '.');
    }
  });

  return {
    schemaVersion: manifest.manifestVersion,
    initializedTabCount: createdSheets.length,
    seededRolePermissionRows: roleRows.length,
    emptyNonSeededTabCount: createdSheets.length - 1,
    operationalRowsSeeded: 0,
    bindingState: 'not_bound',
    firstAdministratorSetupRequired: true
  };
}

/**
 * Owner-run entry point. Run only after the schema manifest is explicitly
 * approved and PM_DATABASE_BINDING_OWNER_EMAIL is set to the deploying owner.
 * The new spreadsheet is returned but is never bound or selected automatically.
 */
function createFreshDatabaseFromManifest_() {
  const manifest = validateFreshDatabaseManifest_(PMS_DATABASE_SCHEMA_MANIFEST_);
  const properties = PropertiesService.getScriptProperties();
  const expectedOwner = String(properties.getProperty('PM_DATABASE_BINDING_OWNER_EMAIL') || '').trim().toLowerCase();
  const effectiveUser = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!expectedOwner || !effectiveUser || effectiveUser !== expectedOwner) {
    throw new Error('Fresh database creation is restricted to the configured deploying owner.');
  }

  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
  const database = SpreadsheetApp.create('PMS_VRY_FRESH_DB_' + stamp);
  const databaseId = String(database.getId() || '').trim();
  if (!databaseId) throw new Error('Google did not return a spreadsheet ID for the new database.');

  try {
    const verified = SpreadsheetApp.openById(databaseId);
    if (!verified || String(verified.getId() || '') !== databaseId) {
      throw new Error('New spreadsheet identity verification failed.');
    }
    const fileOwner = DriveApp.getFileById(databaseId).getOwner();
    const fileOwnerEmail = fileOwner ? String(fileOwner.getEmail() || '').trim().toLowerCase() : '';
    if (!fileOwnerEmail || fileOwnerEmail !== expectedOwner) {
      throw new Error('New database owner does not match the configured deploying owner.');
    }
    const report = initializeFreshDatabaseSpreadsheet_(verified, manifest);
    return {
      success: true,
      databaseSpreadsheetId: databaseId,
      databaseUrl: verified.getUrl(),
      databaseName: verified.getName(),
      bindingState: 'not_bound',
      scriptPropertiesChanged: [],
      firstAdministratorSetupRequired: true,
      report: report
    };
  } catch (error) {
    try {
      DriveApp.getFileById(databaseId).setTrashed(true);
    } catch (cleanupError) {
      throw new Error(
        'Fresh database initialization failed: ' + error.message +
        '. Automatic cleanup also failed; partial spreadsheet ID: ' + databaseId +
        '. Cleanup error: ' + cleanupError.message
      );
    }
    throw new Error('Fresh database initialization failed; the newly created spreadsheet was trashed. ' + error.message);
  }
}

/**
 * Owner-only, one-time bootstrap for the first trusted Administrator.
 *
 * Run manually from the Apps Script editor after the fresh database has been
 * explicitly bound with PM_DATABASE_SPREADSHEET_ID and
 * PM_DATABASE_BINDING_OWNER_EMAIL. Set PM_INITIAL_ADMIN_EMAILS to the
 * deploying owner's email first. The property is intentionally singular:
 * the first trusted Administrator must be the verified database owner.
 */
function initializeFirstAdministrator() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const properties = PropertiesService.getScriptProperties();
    const expectedOwner = String(properties.getProperty('PM_DATABASE_BINDING_OWNER_EMAIL') || '').trim().toLowerCase();
    const effectiveUser = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    const activeUser = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    const initialAdminEmail = String(properties.getProperty('PM_INITIAL_ADMIN_EMAILS') || '').trim().toLowerCase();

    if (!expectedOwner || !effectiveUser || effectiveUser !== expectedOwner ||
        !activeUser || activeUser !== expectedOwner) {
      throw new Error('First Administrator bootstrap is restricted to the configured database owner running from the Apps Script editor.');
    }
    if (!initialAdminEmail || initialAdminEmail !== expectedOwner ||
        !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(initialAdminEmail)) {
      throw new Error('PM_INITIAL_ADMIN_EMAILS must contain exactly the verified database owner email.');
    }
    if (!properties.getProperty('PM_DATABASE_SPREADSHEET_ID')) {
      throw new Error('PM_DATABASE_SPREADSHEET_ID must be explicitly configured before first Administrator bootstrap.');
    }

    const manifest = validateFreshDatabaseManifest_(PMS_DATABASE_SCHEMA_MANIFEST_);
    const spreadsheet = getMasterSpreadsheet_();
    const userTable = manifest.tables.find(function(table) { return table.tableKey === 'USERS'; });
    const roleTable = manifest.tables.find(function(table) { return table.tableKey === 'ROLE_PERMISSIONS'; });
    if (!userTable || !roleTable) throw new Error('The approved schema is missing Users or Role_Permissions.');

    const usersSheet = spreadsheet.getSheetByName(userTable.sheetName);
    const roleSheet = spreadsheet.getSheetByName(roleTable.sheetName);
    if (!usersSheet || !roleSheet) throw new Error('The bound database is missing Users or Role_Permissions.');
    const userHeaders = usersSheet.getRange(1, 1, 1, userTable.headers.length).getValues()[0];
    if (JSON.stringify(userHeaders) !== JSON.stringify(userTable.headers) ||
        usersSheet.getLastColumn() !== userTable.headers.length) {
      throw new Error('Users schema does not exactly match the approved source manifest.');
    }
    if (usersSheet.getLastRow() !== 1) {
      throw new Error('First Administrator bootstrap requires an empty Users table; existing user rows were preserved.');
    }
    if (roleSheet.getLastRow() < 2) {
      throw new Error('Role_Permissions has not been initialized; refusing to create an Administrator without the approved permission matrix.');
    }
    if (getTrustedAdminEmails_().length) {
      throw new Error('A trusted Administrator allowlist already exists; first Administrator bootstrap is not available.');
    }

    const fullName = String(properties.getProperty('PM_INITIAL_ADMIN_NAME') || initialAdminEmail).trim();
    if (!fullName || fullName.length > 150) throw new Error('PM_INITIAL_ADMIN_NAME must be a valid name of at most 150 characters.');

    const previousAllowlist = getTrustedAdminEmails_();
    setTrustedAdminEmails_([initialAdminEmail]);
    const userRecord = {
      User_ID: '',
      Email: initialAdminEmail,
      Full_Name: fullName,
      Position: '',
      Department: '',
      Department_Or_Team: '',
      Role_Name: 'Administrator',
      Role_ID: 'Administrator',
      Is_Active: 'TRUE',
      Created_At: getNowTimestamp_(),
      Updated_At: getNowTimestamp_()
    };
    try {
      insertRecordWithGeneratedId_(DB_CONFIG.TABS.USERS, 'User_ID', 'USR', 3, userRecord, function(recordObj, headers, rows) {
        const emailIndex = headers.indexOf('Email');
        if (emailIndex < 0) throw new Error('Users table is missing the Email column.');
        if (rows.some(function(row) { return String(row[emailIndex] || '').trim().toLowerCase() === initialAdminEmail; })) {
          throw new Error('The initial Administrator email already exists in Users.');
        }
      });
    } catch (error) {
      try {
        setTrustedAdminEmails_(previousAllowlist);
      } catch (rollbackError) {
        throw new Error('First Administrator creation failed and trusted-admin allowlist rollback also failed: ' +
          String(error && error.message || error) + '; ' + String(rollbackError && rollbackError.message || rollbackError));
      }
      throw error;
    }

    return {
      success: true,
      userId: userRecord.User_ID,
      email: initialAdminEmail,
      role: 'Administrator',
      trustedAdministratorConfigured: true,
      bootstrapCompleted: true
    };
  } finally {
    lock.releaseLock();
  }
}

