/**
 * PMS-VRY CENTRAL authentication, project authorization and registry resolver.
 *
 * MDB07-04: authorization and exact project database routing.
 * All identity/assignment/registry/journal reads are CENTRAL-only. The exact
 * PROJECT Spreadsheet_ID is opened only after authentication, permission,
 * assignment policy, unique registry and terminal provisioning evidence pass.
 * No active-workbook fallback or client-selected database ID is accepted.
 */

var PMS_AUTHENTICATED_USER_BRAND_ = {};
var PMS_PROJECT_ACTIONS_ = ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'];

function normalizePmsCentralTimestamp_(value) {
  if (value === null || value === undefined || value === '') return '';
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return isNaN(value.getTime()) ? '' : value.toISOString();
  }
  var text = String(value).trim();
  if (!text || !Number.isFinite(new Date(text).getTime())) return '';
  return text;
}

function isPmsCentralAssignmentActive_(assignment) {
  var row = assignment || {};
  var status = String(row.Assignment_Status == null ? '' : row.Assignment_Status).trim().toLowerCase();
  if (status) return status === 'active';
  if (row.Is_Active === undefined || row.Is_Active === '') return true;
  return isTruthySheetFlag_(row.Is_Active);
}

/** Read one manifest-owned table from an already-created trusted context. */
function getPmsContextTableRecords_(databaseContext, tableName) {
  var context = assertPmsDatabaseContext_(databaseContext);
  var role = String(context.kind || '').toUpperCase();
  var name = String(tableName || '').trim();
  var manifest = getPmsDatabaseRoleManifest_(role);
  var tab = manifest.tabs.find(function(item) { return item.name === name; });
  if (!tab) throw new Error('DATABASE_TABLE_NOT_OWNED_BY_ROLE:' + role + ':' + name);

  var sheet = context.spreadsheet.getSheetByName(name);
  if (!sheet) throw new Error('DATABASE_TABLE_UNAVAILABLE:' + name);
  var lastColumn = sheet.getLastColumn();
  if (lastColumn !== tab.headers.length) throw new Error('DATABASE_TABLE_HEADER_COUNT_MISMATCH:' + name);
  var actualHeaders = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0]
    .map(function(value) { return String(value == null ? '' : value).trim(); });
  if (JSON.stringify(actualHeaders) !== JSON.stringify(tab.headers)) {
    throw new Error('DATABASE_TABLE_HEADER_MISMATCH:' + name);
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, lastColumn).getValues();
  var records = [];
  values.forEach(function(row, offset) {
    if (row.every(function(cell) { return cell === '' || cell === null; })) return;
    var record = { _rowIndex: offset + 2 };
    tab.headers.forEach(function(header, index) {
      var value = row[index];
      // Match the legacy database reader's date representation for API compatibility.
      if (value instanceof Date) {
        value = Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      record[header] = value;
    });
    records.push(record);
  });
  return records;
}

function findPmsUniqueCentralUser_(users, predicate, errorCode) {
  var matches = (users || []).filter(predicate);
  if (matches.length !== 1) throw new Error(errorCode);
  return matches[0];
}

function hashPmsAuthBearerToken_(token) {
  if (typeof hashToken_ !== 'function') throw new Error('CENTRAL_AUTH_TOKEN_HASH_UNAVAILABLE');
  return hashToken_(String(token));
}

function isPmsTrustedAdminEmail_(email) {
  var normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (typeof getTrustedAdminEmails_ === 'function') {
    return getTrustedAdminEmails_().indexOf(normalized) !== -1;
  }
  var properties = PropertiesService.getScriptProperties();
  var raw = String(properties.getProperty('PM_ADMIN_EMAILS') || '[]');
  var parsed;
  try { parsed = JSON.parse(raw); } catch (err) { parsed = raw.split(/[;,\n]/); }
  return Array.isArray(parsed) && parsed.map(function(item) {
    return String(item || '').trim().toLowerCase();
  }).indexOf(normalized) !== -1;
}

function createPmsAuthenticatedUserContext_(fields) {
  var value = {};
  Object.keys(fields).forEach(function(key) {
    var fieldValue = fields[key];
    if (Array.isArray(fieldValue)) Object.freeze(fieldValue);
    if (fieldValue && typeof fieldValue === 'object' && !Array.isArray(fieldValue)) {
      Object.keys(fieldValue).forEach(function(childKey) {
        if (fieldValue[childKey] && typeof fieldValue[childKey] === 'object') {
          Object.freeze(fieldValue[childKey]);
        }
      });
      Object.freeze(fieldValue);
    }
    Object.defineProperty(value, key, {
      value: fieldValue, enumerable: false, writable: false, configurable: false
    });
  });
  Object.defineProperty(value, '__pmsAuthenticatedUserBrand__', {
    value: PMS_AUTHENTICATED_USER_BRAND_,
    enumerable: false, writable: false, configurable: false
  });
  Object.freeze(value);
  return value;
}

/**
 * Enforce page-level authorization against the trusted CENTRAL-derived user
 * context. This is the server-side page gate for context-bound services.
 */
/**
 * Reuse the request-scoped CENTRAL/principal context established by the
 * dispatcher or direct-call guard. A fallback creates that same branded
 * request context for trusted internal callers that bypass those wrappers.
 */
function getOrCreatePmsCentralRequestContext_() {
  var current = globalThis.getPmsCurrentCentralRequestContext_();
  if (current) return current;

  var centralContext = globalThis.resolveCentralDatabaseContext_();
  var authenticatedUserContext = globalThis.getPmsCentralAuthenticatedUserContext_(
    centralContext,
    { token: String(globalThis.AUTH_CALL_TOKEN_ || '').trim() }
  );
  globalThis.setPmsCentralRequestContext_(centralContext, authenticatedUserContext);

  var created = globalThis.getPmsCurrentCentralRequestContext_();
  if (!created) throw new Error('CENTRAL_REQUEST_CONTEXT_CREATION_FAILED');
  return created;
}


function getPmsCentralAuthWritableTable_(centralContext, tableName) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var allowed = ['Auth_Credentials', 'Auth_Sessions', 'Audit_Logs'];
  var name = String(tableName || '').trim();
  if (allowed.indexOf(name) === -1) throw new Error('CENTRAL_AUTH_TABLE_NOT_ALLOWED:' + name);
  var manifest = getPmsDatabaseRoleManifest_('CENTRAL');
  var tab = manifest.tabs.find(function(item) { return item.name === name; });
  if (!tab) throw new Error('CENTRAL_AUTH_TABLE_NOT_IN_MANIFEST:' + name);
  var sheet = central.spreadsheet.getSheetByName(name);
  if (!sheet) throw new Error('CENTRAL_AUTH_TABLE_UNAVAILABLE:' + name);
  var lastColumn = sheet.getLastColumn();
  if (lastColumn !== tab.headers.length) throw new Error('CENTRAL_AUTH_HEADER_COUNT_MISMATCH:' + name);
  var headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(function(value) {
    return String(value == null ? '' : value).trim();
  });
  if (JSON.stringify(headers) !== JSON.stringify(tab.headers)) throw new Error('CENTRAL_AUTH_HEADER_MISMATCH:' + name);
  return { context: central, sheet: sheet, headers: headers };
}

function withPmsCentralAuthWriteLock_(callback) {
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try { return callback(); }
  finally { if (ownsLock) lock.releaseLock(); }
}

function insertPmsCentralAuthRecord_(centralContext, tableName, record, idSpec) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('CENTRAL_AUTH_RECORD_INVALID');
  return withPmsCentralAuthWriteLock_(function() {
    var table = getPmsCentralAuthWritableTable_(centralContext, tableName);
    var headers = table.headers;
    Object.keys(record).forEach(function(key) {
      if (headers.indexOf(key) === -1) throw new Error('CENTRAL_AUTH_FIELD_NOT_IN_SCHEMA:' + tableName + ':' + key);
    });
    var existing = getPmsContextTableRecords_(table.context, tableName);
    var output = Object.assign({}, record);
    if (tableName === 'Auth_Credentials') {
      var username = String(output.Username || '').trim().toLowerCase();
      if (username && existing.some(function(row) {
        return String(row.Username || '').trim().toLowerCase() === username;
      })) throw new Error('CENTRAL_AUTH_USERNAME_DUPLICATE');
    }
    if (tableName === 'Auth_Sessions') {
      var tokenHash = String(output.Token_Hash || '').trim();
      if (tokenHash && existing.some(function(row) {
        return String(row.Token_Hash || '').trim() === tokenHash;
      })) throw new Error('CENTRAL_AUTH_TOKEN_HASH_DUPLICATE');
    }
    if (idSpec) {
      var idColumn = String(idSpec.idColumn || '').trim();
      var prefix = String(idSpec.prefix || '').trim();
      var padLength = Math.max(1, Number(idSpec.padLength) || 3);
      if (!idColumn || headers.indexOf(idColumn) === -1 || !/^[A-Z][A-Z0-9_]*$/.test(prefix)) throw new Error('CENTRAL_AUTH_ID_SPEC_INVALID');
      if (!String(output[idColumn] || '').trim()) {
        var maxId = 0;
        existing.forEach(function(row) {
          var value = String(row[idColumn] || '').trim();
          var prefixText = prefix + '-';
          if (value.indexOf(prefixText) === 0) maxId = Math.max(maxId, Number(value.slice(prefixText.length)) || 0);
        });
        output[idColumn] = prefix + '-' + String(maxId + 1).padStart(padLength, '0');
      }
      if (existing.some(function(row) { return String(row[idColumn] || '').trim() === String(output[idColumn]).trim(); })) {
        throw new Error('CENTRAL_AUTH_RECORD_ID_DUPLICATE:' + tableName + ':' + idColumn);
      }
    }
    var rowValues = headers.map(function(header) {
      return output[header] === undefined || output[header] === null ? '' : output[header];
    });
    table.sheet.getRange(table.sheet.getLastRow() + 1, 1, 1, headers.length).setValues([rowValues]);
    return output;
  });
}


function updatePmsCentralAuthRecordById_(centralContext, tableName, idColumn, recordId, updates) {
  var idKey = String(idColumn || '').trim();
  var wantedId = String(recordId || '').trim();
  if (!idKey || !wantedId || !updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new Error('CENTRAL_AUTH_UPDATE_INVALID');
  }
  return withPmsCentralAuthWriteLock_(function() {
    var table = getPmsCentralAuthWritableTable_(centralContext, tableName);
    if (table.headers.indexOf(idKey) === -1) throw new Error('CENTRAL_AUTH_ID_COLUMN_MISSING:' + idKey);
    Object.keys(updates).forEach(function(key) {
      if (table.headers.indexOf(key) === -1) throw new Error('CENTRAL_AUTH_FIELD_NOT_IN_SCHEMA:' + tableName + ':' + key);
    });
    var matches = getPmsContextTableRecords_(table.context, tableName).filter(function(row) {
      return String(row[idKey] || '').trim() === wantedId;
    });
    if (matches.length !== 1) throw new Error('CENTRAL_AUTH_RECORD_MISSING_OR_DUPLICATE:' + tableName + ':' + idKey);
    var target = matches[0];
    var changed = [];
    table.headers.forEach(function(header, index) {
      if (Object.prototype.hasOwnProperty.call(updates, header)) {
        changed.push({ index: index, value: updates[header] === undefined || updates[header] === null ? '' : updates[header] });
      }
    });
    var cursor = 0;
    while (cursor < changed.length) {
      var end = cursor;
      while (end + 1 < changed.length && changed[end + 1].index === changed[end].index + 1) end++;
      table.sheet.getRange(Number(target._rowIndex), changed[cursor].index + 1, 1, end - cursor + 1)
        .setValues([changed.slice(cursor, end + 1).map(function(item) { return item.value; })]);
      cursor = end + 1;
    }
    return { previous: target, updated: Object.assign({}, target, updates) };
  });
}

function deletePmsCentralAuthRecordsByIds_(centralContext, tableName, idColumn, recordIds) {
  var idKey = String(idColumn || '').trim();
  var ids = Array.isArray(recordIds) ? recordIds.map(function(id) { return String(id || '').trim(); }).filter(Boolean) : [];
  if (!idKey) throw new Error('CENTRAL_AUTH_DELETE_INVALID');
  if (!ids.length) return { deletedCount: 0, deletedIds: [] };
  return withPmsCentralAuthWriteLock_(function() {
    var table = getPmsCentralAuthWritableTable_(centralContext, tableName);
    if (table.headers.indexOf(idKey) === -1) throw new Error('CENTRAL_AUTH_ID_COLUMN_MISSING:' + idKey);
    var uniqueIds = ids.filter(function(id, index, all) { return all.indexOf(id) === index; });
    var matches = getPmsContextTableRecords_(table.context, tableName).filter(function(row) {
      return uniqueIds.indexOf(String(row[idKey] || '').trim()) !== -1;
    });
    matches.forEach(function(row) {
      var id = String(row[idKey] || '').trim();
      if (matches.filter(function(other) { return String(other[idKey] || '').trim() === id; }).length !== 1) {
        throw new Error('CENTRAL_AUTH_RECORD_ID_DUPLICATE:' + tableName + ':' + idKey);
      }
    });
    matches.sort(function(a, b) { return Number(b._rowIndex) - Number(a._rowIndex); })
      .forEach(function(row) { table.sheet.deleteRow(Number(row._rowIndex)); });
    return {
      deletedCount: matches.length,
      deletedIds: matches.map(function(row) { return String(row[idKey]).trim(); })
    };
  });
}

function writePmsCentralAuthenticationAudit_(centralContext, userContext, action, recordId, previousValue, updatedValue, reason) {
  var actorEmail = String(
    userContext && userContext.user && userContext.user.email ||
    userContext && userContext.email || 'unknown'
  ).trim();
  var actorName = String(
    userContext && userContext.user && userContext.user.fullName ||
    userContext && userContext.fullName || actorEmail
  ).trim();
  var safePrevious = previousValue !== undefined && previousValue !== null
    ? globalThis.redactAuditValue_(previousValue, 0) : '';
  var safeUpdated = updatedValue !== undefined && updatedValue !== null
    ? globalThis.redactAuditValue_(updatedValue, 0) : '';
  return globalThis.insertPmsCentralAuthRecord_(centralContext, 'Audit_Logs', {
    Timestamp: globalThis.getNowTimestamp_(),
    User_Email: actorEmail,
    User_Name: actorName,
    Action: String(action || ''),
    Module_Name: 'Authentication',
    Record_ID: recordId || '',
    Previous_Value: safePrevious !== '' ? JSON.stringify(safePrevious) : '',
    Updated_Value: safeUpdated !== '' ? JSON.stringify(safeUpdated) : '',
    Reason_For_Change: reason || ''
  }, { idColumn: 'Audit_ID', prefix: 'AUD', padLength: 5 });
}

function assertPmsPageAccess_(authenticatedUserContext, pageName) {
  var userContext = assertPmsAuthenticatedUserContext_(authenticatedUserContext);
  var pageKey = String(pageName || '').trim();
  if (!pageKey || !userContext.pageAccess ||
      userContext.pageAccess[pageKey] !== true) {
    throw new Error('CENTRAL_PAGE_ACCESS_DENIED');
  }
  return userContext;
}

function assertPmsAuthenticatedUserContext_(userContext) {
  if (!userContext || typeof userContext !== 'object' ||
      userContext.__pmsAuthenticatedUserBrand__ !== PMS_AUTHENTICATED_USER_BRAND_ ||
      !Object.isFrozen(userContext) || userContext.authenticated !== true ||
      !userContext.user || !userContext.user.userId) {
    throw new Error('CENTRAL_AUTH_CONTEXT_UNTRUSTED');
  }
  return userContext;
}

/**
 * Resolve the principal and role/assignment policy exclusively from CENTRAL.
 * A failed assignment/permission store read is an error, never an empty list.
 * token may be omitted by a trusted internal caller to use the active Google
 * identity; it must never be copied from an arbitrary request property.
 */
function getPmsCentralAuthenticatedUserContext_(centralContext, options) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var opts = options || {};
  var token = String(opts.token !== undefined ? opts.token :
    (typeof AUTH_CALL_TOKEN_ !== 'undefined' ? AUTH_CALL_TOKEN_ : '') || '').trim();
  var user;
  var identityEmail = '';
  var authMethod = 'GOOGLE_SESSION';

  var users;
  try {
    users = getPmsContextTableRecords_(central, 'Users');
  } catch (err) {
    throw new Error('CENTRAL_USERS_SOURCE_UNAVAILABLE');
  }

  if (token) {
    if (token.length > 4096) throw new Error('AUTH_TOKEN_INVALID');
    var sessions;
    try { sessions = getPmsContextTableRecords_(central, 'Auth_Sessions'); }
    catch (err) { throw new Error('CENTRAL_AUTH_SESSIONS_UNAVAILABLE'); }

    var tokenHash = hashPmsAuthBearerToken_(token);
    var session = findPmsUniqueCentralUser_(sessions, function(row) {
      return String(row.Token_Hash || '') === tokenHash;
    }, 'AUTH_SESSION_INVALID_OR_DUPLICATE');
    var expiry = session.Expires_At instanceof Date
      ? session.Expires_At.getTime()
      : new Date(session.Expires_At).getTime();
    if (session.Revoked_At || !Number.isFinite(expiry) || expiry <= Date.now()) {
      throw new Error('AUTH_SESSION_EXPIRED_OR_REVOKED');
    }

    user = findPmsUniqueCentralUser_(users, function(row) {
      return String(row.User_ID || '').trim() === String(session.User_ID || '').trim();
    }, 'CENTRAL_USER_MISSING_OR_DUPLICATE');
    authMethod = String(session.Auth_Method || '').trim().toUpperCase();
    identityEmail = String(session.Identity_Email || '').trim().toLowerCase();

    if (authMethod === 'GOOGLE_OAUTH') {
      if (!identityEmail || identityEmail !== String(user.Email || '').trim().toLowerCase()) {
        throw new Error('AUTH_GOOGLE_IDENTITY_MISMATCH');
      }
    } else if (authMethod === 'PASSWORD') {
      if (normalizeRoleName_(user.Role_Name || user.Role_ID) === 'Administrator') {
        throw new Error('AUTH_ADMIN_REQUIRES_TRUSTED_GOOGLE');
      }
      identityEmail = String(user.Email || ('username:' + session.Username)).trim().toLowerCase();
    } else {
      throw new Error('AUTH_METHOD_UNSUPPORTED');
    }
  } else {
    var activeEmail = '';
    try {
      activeEmail = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    } catch (err) {
      throw new Error('GOOGLE_ACTIVE_IDENTITY_UNAVAILABLE');
    }
    identityEmail = activeEmail;
    if (!identityEmail) throw new Error('GOOGLE_ACTIVE_IDENTITY_UNAVAILABLE');
    user = findPmsUniqueCentralUser_(users, function(row) {
      return String(row.Email || '').trim().toLowerCase() === identityEmail;
    }, 'CENTRAL_USER_MISSING_OR_DUPLICATE');
  }

  if (!isTruthySheetFlag_(user.Is_Active)) throw new Error('CENTRAL_USER_INACTIVE');
  var role = normalizeRoleName_(user.Role_Name || user.Role_ID);
  var isAdmin = role === 'Administrator' && isPmsTrustedAdminEmail_(identityEmail);
  if (role === 'Administrator' && !isAdmin) throw new Error('ADMINISTRATOR_NOT_TRUSTED');

  var permissionRows;
  try { permissionRows = getPmsContextTableRecords_(central, 'Role_Permissions'); }
  catch (err) { throw new Error('CENTRAL_ROLE_PERMISSIONS_UNAVAILABLE'); }
  if (typeof getEffectiveRolePermissions_ !== 'function' ||
      typeof getRolePageAccess_ !== 'function') {
    throw new Error('CENTRAL_AUTHORIZATION_POLICY_UNAVAILABLE');
  }
  var permissions = getEffectiveRolePermissions_(role, permissionRows);
  var pageAccess = getRolePageAccess_(role);

  var assignmentRows;
  try { assignmentRows = getPmsContextTableRecords_(central, 'Project_Assignments'); }
  catch (err) { throw new Error('CENTRAL_ASSIGNMENT_SOURCE_UNAVAILABLE'); }

  var userId = String(user.User_ID || '').trim();
  var email = String(user.Email || '').trim().toLowerCase();
  var assignedProjectIds = assignmentRows.filter(function(row) {
    var assignmentUserId = String(row.User_ID || '').trim();
    var sameUser = assignmentUserId
      ? assignmentUserId === userId
      : Boolean(email && String(row.User_Email || '').trim().toLowerCase() === email);
    return sameUser && isPmsCentralAssignmentActive_(row) && String(row.Project_ID || '').trim();
  }).map(function(row) {
    return String(row.Project_ID).trim();
  }).filter(function(id, index, all) {
    return id && all.indexOf(id) === index;
  });

  return createPmsAuthenticatedUserContext_({
    authenticated: true,
    email: identityEmail,
    fullName: String(user.Full_Name || identityEmail),
    role: role,
    isAdmin: isAdmin,
    isGlobalViewer: isAdmin,
    authMethod: authMethod,
    user: {
      userId: userId,
      email: email,
      fullName: String(user.Full_Name || identityEmail),
      position: String(user.Position || ''),
      department: String(user.Department || user.Department_Or_Team || ''),
      roleName: role
    },
    assignedProjectIds: assignedProjectIds,
    permissions: permissions,
    pageAccess: pageAccess
  });
}

function resolvePmsProjectPermissionModule_(moduleName) {
  var requested = String(moduleName || '').trim();
  var aliases = {
    'Procurement': 'Procurement_Logistics',
    'Procurement & Logistics': 'Procurement_Logistics',
    'Financials': 'Financial_Monitoring',
    'Financial Monitoring': 'Financial_Monitoring'
  };
  return aliases[requested] || requested;
}

/** Check module/action/assignment before any registry lookup or PROJECT open. */
function authorizePmsProjectOperation_(centralContext, authenticatedUserContext,
    projectId, moduleName, action) {
  assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var userContext = assertPmsAuthenticatedUserContext_(authenticatedUserContext);
  var pid = String(projectId || '').trim();
  var moduleKey = resolvePmsProjectPermissionModule_(moduleName);
  var actionKey = String(action || '').trim().toLowerCase();
  if (!pid) throw new Error('PROJECT_ID_REQUIRED');
  if (PMS_PROJECT_ACTIONS_.indexOf(actionKey) === -1 || !moduleKey) {
    throw new Error('PROJECT_PERMISSION_REQUEST_INVALID');
  }

  if (!userContext.isAdmin) {
    var modulePermissions = userContext.permissions &&
      (userContext.permissions[moduleKey] || userContext.permissions[String(moduleName || '').trim()]);
    if (!modulePermissions || modulePermissions[actionKey] !== true) {
      throw new Error('PROJECT_MODULE_ACTION_DENIED');
    }
    if (!Array.isArray(userContext.assignedProjectIds) ||
        userContext.assignedProjectIds.indexOf(pid) === -1) {
      throw new Error('PROJECT_ASSIGNMENT_DENIED');
    }
  }

  return createPmsProjectAuthorizationEvidence_({
    authenticated: true,
    permissionGranted: true,
    projectId: pid,
    moduleName: moduleKey,
    action: actionKey,
    actorUserId: String(userContext.user.userId || ''),
    actorEmail: String(userContext.email || ''),
    isAdmin: Boolean(userContext.isAdmin)
  });
}

function assertPmsUniqueProvisioningJournalEvidence_(journalRows, registry) {
  var operationId = String(registry.Provisioning_Operation_ID || '').trim();
  if (!operationId) throw new Error('PROJECT_PROVISIONING_OPERATION_MISSING');
  var operationRows = (journalRows || []).filter(function(row) {
    return String(row.Operation_ID || '').trim() === operationId;
  });
  if (!operationRows.length) throw new Error('PROJECT_PROVISIONING_JOURNAL_MISSING');

  var sequences = Object.create(null);
  var maxSequence = 0;
  var requestKey = '';
  var fingerprint = '';
  var operationType = '';
  var activated = [];
  var succeeded = [];

  operationRows.forEach(function(row) {
    var sequence = Number(row.Step_Sequence);
    if (!Number.isSafeInteger(sequence) || sequence < 1 || sequences[String(sequence)]) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_INVALID');
    }
    sequences[String(sequence)] = true;
    maxSequence = Math.max(maxSequence, sequence);

    var rowRequestKey = String(row.Request_Key || '').trim();
    var rowFingerprint = String(row.Request_Fingerprint || '').trim();
    var rowOperationType = String(row.Operation_Type || '').trim();
    if (!rowRequestKey || !rowFingerprint || !rowOperationType) throw new Error('PROJECT_PROVISIONING_JOURNAL_FINGERPRINT_MISSING');
    if (operationType && operationType !== rowOperationType) throw new Error('PROJECT_PROVISIONING_JOURNAL_OPERATION_TYPE_CONFLICT');
    operationType = rowOperationType;
    if (requestKey && requestKey !== rowRequestKey) throw new Error('PROJECT_PROVISIONING_JOURNAL_REQUEST_KEY_CONFLICT');
    if (fingerprint && fingerprint !== rowFingerprint) throw new Error('PROJECT_PROVISIONING_JOURNAL_FINGERPRINT_CONFLICT');
    requestKey = rowRequestKey;
    fingerprint = rowFingerprint;

    if (row.Project_ID && String(row.Project_ID).trim() !== String(registry.Project_ID || '').trim()) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_PROJECT_MISMATCH');
    }
    if (row.Project_Database_ID && String(row.Project_Database_ID).trim() !== String(registry.Project_Database_ID || '').trim()) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_DATABASE_MISMATCH');
    }
    if (row.Spreadsheet_ID && String(row.Spreadsheet_ID).trim() !== String(registry.Spreadsheet_ID || '').trim()) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_SPREADSHEET_MISMATCH');
    }
    if (row.Step_Name === 'REGISTRY_ACTIVATED') activated.push(row);
    if (row.Step_Name === 'PROVISIONING_SUCCEEDED') succeeded.push(row);
  });

  if (!activated.length || succeeded.length !== 1) {
    throw new Error('PROJECT_PROVISIONING_JOURNAL_TERMINAL_EVIDENCE_INVALID');
  }
  var terminal = succeeded[0];
  var terminalSequence = Number(terminal.Step_Sequence);
  var priorActivation = activated.filter(function(row) {
    return Number(row.Step_Sequence) < terminalSequence;
  }).sort(function(a, b) { return Number(b.Step_Sequence) - Number(a.Step_Sequence); })[0];
  if (terminalSequence !== maxSequence || !priorActivation ||
      String(terminal.Project_Database_ID || '').trim() !== String(registry.Project_Database_ID || '').trim() ||
      String(terminal.Spreadsheet_ID || '').trim() !== String(registry.Spreadsheet_ID || '').trim() ||
      !normalizePmsCentralTimestamp_(terminal.Completed_At)) {
    throw new Error('PROJECT_PROVISIONING_JOURNAL_TERMINAL_MISMATCH');
  }
  return terminal;
}

/**
 * Resolve one authorized project from CENTRAL. The only PROJECT openById call
 * occurs after permission/assignment, unique registry and terminal journal
 * proof pass. Every call freshly verifies physical role schema and local binding.
 */
function resolveProjectDatabaseContext_(centralContext, authenticatedUserContext,
    projectId, moduleName, action) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var authorization = authorizePmsProjectOperation_(
    central, authenticatedUserContext, projectId, moduleName, action
  );

  var registryRows;
  var journalRows;
  var projectRows;
  try {
    projectRows = getPmsContextTableRecords_(central, 'Projects');
    registryRows = getPmsContextTableRecords_(central, 'Project_Database_Registry');
    journalRows = getPmsContextTableRecords_(central, 'Database_Operation_Journal');
  } catch (err) {
    throw new Error('CENTRAL_PROJECT_BINDING_SOURCE_UNAVAILABLE');
  }

  var pid = String(projectId || '').trim();
  var projectMatches = projectRows.filter(function(row) {
    return String(row.Project_ID || '').trim() === pid;
  });
  if (projectMatches.length !== 1) throw new Error('CENTRAL_PROJECT_MISSING_OR_DUPLICATE');

  var matches = registryRows.filter(function(row) {
    return String(row.Project_ID || '').trim() === pid;
  });
  if (matches.length !== 1) throw new Error('PROJECT_REGISTRY_MISSING_OR_DUPLICATE');
  var registry = matches[0];

  if (String(registry.Lifecycle_State || '') !== 'ACTIVE' ||
      String(registry.Verification_Status || '') !== 'VERIFIED' ||
      String(registry.Last_Operation_Status || '') !== 'SUCCEEDED') {
    throw new Error('PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE');
  }
  if (!normalizePmsCentralTimestamp_(registry.Last_Verified_At)) {
    throw new Error('PROJECT_REGISTRY_VERIFICATION_TIMESTAMP_INVALID');
  }

  var expected = getPmsDatabaseRoleManifest_('PROJECT');
  if (String(registry.Schema_Family || '') !== expected.schemaFamily ||
      String(registry.Schema_Contract_Version || '') !== expected.contractVersion ||
      String(registry.Schema_Manifest_Hash || '') !== expected.manifestHash) {
    throw new Error('PROJECT_REGISTRY_SCHEMA_BINDING_MISMATCH');
  }
  var boundDatabaseId = String(registry.Project_Database_ID || '').trim();
  var boundSpreadsheetId = String(registry.Spreadsheet_ID || '').trim();
  if (!boundDatabaseId || !boundSpreadsheetId ||
      !String(registry.Provisioning_Operation_ID || '').trim() ||
      !String(registry.Last_Operation_ID || '').trim()) {
    throw new Error('PROJECT_REGISTRY_BINDING_INCOMPLETE');
  }
  if (registryRows.filter(function(row) {
    return String(row.Project_Database_ID || '').trim() === boundDatabaseId;
  }).length !== 1) throw new Error('PROJECT_REGISTRY_DATABASE_ID_COLLISION');
  if (registryRows.filter(function(row) {
    return String(row.Spreadsheet_ID || '').trim() === boundSpreadsheetId;
  }).length !== 1) throw new Error('PROJECT_REGISTRY_SPREADSHEET_ID_COLLISION');
  var provisioningOperationId = String(registry.Provisioning_Operation_ID || '').trim();
  if (registryRows.filter(function(row) {
    return String(row.Provisioning_Operation_ID || '').trim() === provisioningOperationId;
  }).length !== 1) throw new Error('PROJECT_REGISTRY_PROVISIONING_OPERATION_COLLISION');

  var terminalJournal = assertPmsUniqueProvisioningJournalEvidence_(journalRows, registry);

  var projectSpreadsheet;
  try {
    // SECURITY BOUNDARY: no PROJECT spreadsheet is opened before this point.
    projectSpreadsheet = SpreadsheetApp.openById(String(registry.Spreadsheet_ID).trim());
  } catch (err) {
    throw new Error('PROJECT_DATABASE_UNAVAILABLE');
  }
  if (!projectSpreadsheet || projectSpreadsheet.getId() !== String(registry.Spreadsheet_ID).trim()) {
    throw new Error('PROJECT_DATABASE_IDENTITY_MISMATCH');
  }

  var projectManifest = assertPmsSpreadsheetMatchesRoleManifest_(projectSpreadsheet, 'PROJECT');
  if (projectManifest.manifestHash !== expected.manifestHash) {
    throw new Error('PROJECT_PHYSICAL_MANIFEST_MISMATCH');
  }
  var metadataRows = getPmsSpreadsheetTableRecords_(projectSpreadsheet, 'PROJECT', 'Project_Database_Metadata');
  if (metadataRows.length !== 1) throw new Error('PROJECT_METADATA_MISSING_OR_DUPLICATE');
  var metadata = metadataRows[0];

  return createPmsProjectDatabaseContext_({
    centralContext: central,
    projectId: pid,
    authorizationEvidence: authorization,
    registryRecord: registry,
    metadataRecord: metadata,
    terminalProvisioningJournalEntry: terminalJournal,
    spreadsheet: projectSpreadsheet
  });
}

/** Read a manifest-owned table from a just-opened workbook before a context exists. */
function getPmsSpreadsheetTableRecords_(spreadsheet, databaseRole, tableName) {
  var role = String(databaseRole || '').trim().toUpperCase();
  var manifest = getPmsDatabaseRoleManifest_(role);
  var tab = manifest.tabs.find(function(item) { return item.name === String(tableName || '').trim(); });
  if (!tab) throw new Error('DATABASE_TABLE_NOT_OWNED_BY_ROLE:' + role + ':' + tableName);
  var sheet = spreadsheet && spreadsheet.getSheetByName(tab.name);
  if (!sheet) throw new Error('DATABASE_TABLE_UNAVAILABLE:' + tab.name);
  var lastColumn = sheet.getLastColumn();
  if (lastColumn !== tab.headers.length) throw new Error('DATABASE_TABLE_HEADER_COUNT_MISMATCH:' + tab.name);
  var headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0]
    .map(function(value) { return String(value == null ? '' : value).trim(); });
  if (JSON.stringify(headers) !== JSON.stringify(tab.headers)) throw new Error('DATABASE_TABLE_HEADER_MISMATCH:' + tab.name);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, lastColumn).getValues();
  var records = [];
  values.forEach(function(row, index) {
    if (row.every(function(value) { return value === '' || value === null; })) return;
    var record = { _rowIndex: index + 2 };
    tab.headers.forEach(function(header, col) { record[header] = row[col]; });
    records.push(record);
  });
  return records;
}
