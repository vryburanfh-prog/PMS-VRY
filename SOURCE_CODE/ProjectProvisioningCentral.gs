/**
 * PMS-VRY Project provisioning — typed CENTRAL reservation and journal writes.
 * MDB07-06E2: append-only, lock-bounded CENTRAL reservation primitives.
 * No Drive/PROJECT creation, permission grant, activation or public API integration.
 */
var PMS_PROJECT_PROVISIONING_CENTRAL_OPERATION_TYPE_ = 'PROJECT_PROVISION';
var PMS_PROJECT_PROVISIONING_CENTRAL_TABLES_ = {
  Projects: true, Project_Assignments: true,
  Project_Database_Registry: true, Database_Operation_Journal: true
};

function withPmsProjectProvisioningCentralLock_(callback) {
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try { return callback(); }
  finally { if (ownsLock) lock.releaseLock(); }
}

function getPmsProjectProvisioningCentralTable_(centralContext, tableName) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var name = String(tableName || '').trim();
  if (!Object.prototype.hasOwnProperty.call(PMS_PROJECT_PROVISIONING_CENTRAL_TABLES_, name)) {
    throw new Error('PROJECT_PROVISIONING_CENTRAL_TABLE_NOT_ALLOWED:' + name);
  }
  var centralManifest = getPmsDatabaseRoleManifest_('CENTRAL');
  var projectManifest = getPmsDatabaseRoleManifest_('PROJECT');
  var tab = manifest.tabs.find(function(item) { return item.name === name; });
  if (!tab) throw new Error('PROJECT_PROVISIONING_CENTRAL_TABLE_NOT_IN_MANIFEST:' + name);
  var sheet = central.spreadsheet.getSheetByName(name);
  if (!sheet) throw new Error('PROJECT_PROVISIONING_CENTRAL_TABLE_UNAVAILABLE:' + name);
  var lastColumn = sheet.getLastColumn();
  if (lastColumn !== tab.headers.length) throw new Error('PROJECT_PROVISIONING_CENTRAL_HEADER_COUNT_MISMATCH:' + name);
  var headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0]
    .map(function(value) { return String(value == null ? '' : value).trim(); });
  if (JSON.stringify(headers) !== JSON.stringify(tab.headers)) {
    throw new Error('PROJECT_PROVISIONING_CENTRAL_HEADER_MISMATCH:' + name);
  }
  return { context: central, name: name, sheet: sheet, headers: headers };
}

function nextPmsProjectProvisioningCentralId_(rows, idColumn, prefix, padLength) {
  var max = 0;
  var pattern = new RegExp('^' + prefix + '-(\\d+)$');
  (rows || []).forEach(function(row) {
    var match = String(row[idColumn] || '').trim().match(pattern);
    if (match) max = Math.max(max, Number(match[1]));
  });
  return prefix + '-' + String(max + 1).padStart(padLength, '0');
}

function appendAndVerifyPmsProjectProvisioningCentralRecord_(centralContext, tableName, record, idColumn, expectedKeys) {
  var table = getPmsProjectProvisioningCentralTable_(centralContext, tableName);
  Object.keys(record).forEach(function(key) {
    if (table.headers.indexOf(key) === -1) {
      throw new Error('PROJECT_PROVISIONING_CENTRAL_FIELD_NOT_IN_SCHEMA:' + tableName + ':' + key);
    }
  });
  var existing = getPmsContextTableRecords_(table.context, tableName);
  var id = String(record[idColumn] || '').trim();
  if (!id || existing.some(function(row) { return String(row[idColumn] || '').trim() === id; })) {
    throw new Error('PROJECT_PROVISIONING_CENTRAL_RECORD_ID_DUPLICATE:' + tableName + ':' + idColumn);
  }
  var values = table.headers.map(function(header) {
    return record[header] === undefined || record[header] === null ? '' : record[header];
  });
  table.sheet.getRange(table.sheet.getLastRow() + 1, 1, 1, table.headers.length).setValues([values]);
  SpreadsheetApp.flush();
  var readBack = getPmsContextTableRecords_(table.context, tableName).filter(function(row) {
    return String(row[idColumn] || '').trim() === id;
  });
  if (readBack.length !== 1) throw new Error('PROJECT_PROVISIONING_CENTRAL_READBACK_CARDINALITY:' + tableName);
  (expectedKeys || Object.keys(record)).forEach(function(key) {
    var expected = record[key] === undefined || record[key] === null ? '' : record[key];
    var actual = readBack[0][key] === undefined || readBack[0][key] === null ? '' : readBack[0][key];
    if (String(actual) !== String(expected)) {
      throw new Error('PROJECT_PROVISIONING_CENTRAL_READBACK_MISMATCH:' + tableName + ':' + key);
    }
  });
  return readBack[0];
}

function appendPmsProjectProvisioningJournalStep_(centralContext, operation, stepName, sequence, timestamp) {
  var journalRows = getPmsContextTableRecords_(centralContext, 'Database_Operation_Journal');
  if (journalRows.some(function(row) {
    return String(row.Operation_ID || '').trim() === operation.operationId &&
      Number(row.Step_Sequence) === sequence;
  })) throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_DUPLICATE');
  var record = {
    Journal_Entry_ID: 'JRN-' + Utilities.getUuid(),
    Operation_ID: operation.operationId,
    Step_Sequence: sequence,
    Request_Key: operation.requestKey,
    Request_Fingerprint: operation.fingerprint,
    Operation_Type: PMS_PROJECT_PROVISIONING_CENTRAL_OPERATION_TYPE_,
    Project_ID: operation.projectId,
    Project_Database_ID: operation.projectDatabaseId,
    Spreadsheet_ID: '',
    Step_Name: stepName,
    Step_Status: 'COMPLETED',
    Attempt_Number: 1,
    Actor_User_ID: operation.actorUserId,
    Actor_Email: operation.actorEmail,
    Started_At: timestamp,
    Completed_At: timestamp,
    Correlation_ID: operation.operationId,
    Result_Code: 'OK',
    Error_Code: '',
    Error_Message_Redacted: '',
    Evidence_Reference: '',
    Reconciliation_Status: 'NOT_REQUIRED',
    Reconciled_By: '',
    Reconciled_At: ''
  };
  return appendAndVerifyPmsProjectProvisioningCentralRecord_(
    centralContext, 'Database_Operation_Journal', record, 'Journal_Entry_ID',
    Object.keys(record)
  );
}

function findPmsProjectProvisioningRequestOperation_(journalRows, requestKey) {
  var matches = (journalRows || []).filter(function(row) {
    return String(row.Request_Key || '').trim() === requestKey;
  });
  if (!matches.length) return null;
  var operationIds = matches.map(function(row) { return String(row.Operation_ID || '').trim(); })
    .filter(function(id, index, all) { return id && all.indexOf(id) === index; });
  if (operationIds.length !== 1) throw new Error('PROJECT_PROVISIONING_REQUEST_KEY_DUPLICATE');
  var rows = matches.filter(function(row) { return String(row.Operation_ID || '').trim() === operationIds[0]; });
  var fingerprints = rows.map(function(row) { return String(row.Request_Fingerprint || '').trim(); })
    .filter(function(value, index, all) { return value && all.indexOf(value) === index; });
  var types = rows.map(function(row) { return String(row.Operation_Type || '').trim(); })
    .filter(function(value, index, all) { return value && all.indexOf(value) === index; });
  var projectIds = rows.map(function(row) { return String(row.Project_ID || '').trim(); })
    .filter(function(value, index, all) { return value && all.indexOf(value) === index; });
  var databaseIds = rows.map(function(row) { return String(row.Project_Database_ID || '').trim(); })
    .filter(function(value, index, all) { return value && all.indexOf(value) === index; });
  if (fingerprints.length !== 1 || types.length !== 1 ||
      types[0] !== PMS_PROJECT_PROVISIONING_CENTRAL_OPERATION_TYPE_ ||
      projectIds.length !== 1 || databaseIds.length !== 1) {
    throw new Error('PROJECT_PROVISIONING_REQUEST_KEY_CONFLICT');
  }

  var seenSequences = Object.create(null);
  var sequences = rows.map(function(row) {
    var sequence = Number(row.Step_Sequence);
    if (!Number.isSafeInteger(sequence) || sequence < 1 || seenSequences[String(sequence)]) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_INVALID');
    }
    seenSequences[String(sequence)] = true;
    return sequence;
  }).sort(function(a, b) { return a - b; });
  sequences.forEach(function(sequence, index) {
    if (sequence !== index + 1) throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_GAP');
  });

  var latest = rows.slice().sort(function(a, b) {
    return Number(b.Step_Sequence) - Number(a.Step_Sequence);
  })[0];
  return {
    operationId: operationIds[0],
    projectId: projectIds[0],
    projectDatabaseId: databaseIds[0],
    fingerprint: fingerprints[0],
    lastStep: String(latest.Step_Name || ''),
    lastStepStatus: String(latest.Step_Status || ''),
    lastSequence: sequences.length ? sequences[sequences.length - 1] : 0
  };
}

function buildPmsProjectProvisioningCentralProjectRecord_(request, operation, timestamp) {
  return Object.assign({}, request, {
    Project_ID: operation.projectId,
    Overall_Planned_Progress: '',
    Overall_Actual_Progress: '',
    Project_Health: '',
    Is_Archived: 'FALSE',
    Created_At: timestamp,
    Updated_At: timestamp,
    Summary_Source_Database_ID: operation.projectDatabaseId,
    Summary_As_Of: '',
    Summary_Source_Watermark: '',
    Summary_Completeness_Status: 'UNAVAILABLE',
    Summary_Calculation_Version: ''
  });
}

function buildPmsProjectProvisioningCentralAssignmentRecord_(operation, userContext, timestamp, assignmentId) {
  var role = String(userContext.role || userContext.user.roleName || 'Project Lead').trim();
  return {
    Assignment_ID: assignmentId, Project_ID: operation.projectId,
    User_Email: operation.actorEmail, Project_Role: role, Assigned_At: timestamp,
    Is_Active: 'TRUE', User_ID: operation.actorUserId, Assigned_Role: role,
    Assignment_Status: 'Active', Assigned_By: operation.actorEmail,
    Assignment_Date: timestamp, Last_Updated: timestamp
  };
}

function buildPmsProjectProvisioningCentralRegistryRecord_(operation, timestamp, manifest) {
  return {
    Project_ID: operation.projectId, Project_Database_ID: operation.projectDatabaseId,
    Spreadsheet_ID: '', Lifecycle_State: 'REQUESTED',
    Schema_Family: manifest.schemaFamily, Schema_Contract_Version: manifest.contractVersion,
    Schema_Manifest_Hash: manifest.manifestHash, Verification_Status: 'PENDING',
    Last_Verified_At: '', Provisioning_Operation_ID: operation.operationId,
    Last_Operation_ID: operation.operationId, Last_Operation_Status: 'IN_PROGRESS',
    Created_At: timestamp, Created_By: operation.actorEmail, Updated_At: timestamp,
    Updated_By: operation.actorEmail, Suspended_Reason: '', Archived_At: ''
  };
}

/**
 * Reserve the central Project, creator assignment and REQUESTED registry binding
 * under one short CENTRAL lock. Existing Request_Key operations are returned
 * without writes; altered payloads are rejected. No Drive or PROJECT operation.
 */
function reservePmsProjectProvisioningCentral_(centralContext, authenticatedUserContext, payload) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var user = assertPmsAuthenticatedUserContext_(authenticatedUserContext);
  if (!user.isAdmin && !(user.permissions && user.permissions.Projects &&
      user.permissions.Projects.create === true)) {
    throw new Error('PROJECT_PROVISIONING_CREATE_PERMISSION_DENIED');
  }
  if (typeof normalizePmsProjectProvisioningRequest_ !== 'function' ||
      typeof fingerprintPmsProjectProvisioningRequest_ !== 'function') {
    throw new Error('PROJECT_PROVISIONING_REQUEST_CONTRACT_UNAVAILABLE');
  }
  var input = payload || {};
  var request = normalizePmsProjectProvisioningRequest_(input);
  if (typeof input.Request_Key !== 'string') throw new Error('PROJECT_PROVISIONING_REQUEST_KEY_INVALID');
  var requestKey = input.Request_Key.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/.test(requestKey)) {
    throw new Error('PROJECT_PROVISIONING_REQUEST_KEY_INVALID');
  }
  var fingerprint = fingerprintPmsProjectProvisioningRequest_(input);
  if (!/^[0-9a-f]{64}$/.test(fingerprint)) throw new Error('PROJECT_PROVISIONING_FINGERPRINT_INVALID');
  var manifest = getPmsDatabaseRoleManifest_('CENTRAL');

  return withPmsProjectProvisioningCentralLock_(function() {
    // Validate every target CENTRAL table before the first durable write.
    ['Projects', 'Project_Assignments', 'Project_Database_Registry',
     'Database_Operation_Journal'].forEach(function(tableName) {
      getPmsProjectProvisioningCentralTable_(central, tableName);
    });
    var journalRows = getPmsContextTableRecords_(central, 'Database_Operation_Journal');
    var existing = findPmsProjectProvisioningRequestOperation_(journalRows, requestKey);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw new Error('PROJECT_PROVISIONING_REQUEST_FINGERPRINT_CONFLICT');
      }
      var registryRows = getPmsContextTableRecords_(central, 'Project_Database_Registry');
      var registryMatches = registryRows.filter(function(row) {
        return String(row.Project_ID || '').trim() === existing.projectId;
      });
      if (registryMatches.length > 1) throw new Error('PROJECT_PROVISIONING_REGISTRY_DUPLICATE');
      var registry = registryMatches[0] || {};
      return {
        success: true, created: false, outcome: 'EXISTING', operationId: existing.operationId,
        projectId: existing.projectId, projectDatabaseId: existing.projectDatabaseId,
        requestKey: requestKey, fingerprint: fingerprint,
        lastCompletedStep: existing.lastStep, lastStepStatus: existing.lastStepStatus,
        lastSequence: existing.lastSequence,
        lifecycleState: String(registry.Lifecycle_State || 'UNKNOWN'),
        lastOperationStatus: String(registry.Last_Operation_Status || 'UNKNOWN')
      };
    }

    var projects = getPmsContextTableRecords_(central, 'Projects');
    var assignments = getPmsContextTableRecords_(central, 'Project_Assignments');
    var registryRows = getPmsContextTableRecords_(central, 'Project_Database_Registry');
    var operationId = 'OP-' + Utilities.getUuid();
    var projectDatabaseId = 'PDB-' + Utilities.getUuid();
    if (journalRows.some(function(row) { return String(row.Operation_ID || '').trim() === operationId; }) ||
        registryRows.some(function(row) { return String(row.Provisioning_Operation_ID || '').trim() === operationId; })) {
      throw new Error('PROJECT_PROVISIONING_OPERATION_ID_COLLISION');
    }
    if (registryRows.some(function(row) { return String(row.Project_Database_ID || '').trim() === projectDatabaseId; })) {
      throw new Error('PROJECT_PROVISIONING_DATABASE_ID_COLLISION');
    }
    var operation = {
      operationId: operationId,
      projectId: nextPmsProjectProvisioningCentralId_(projects.concat(registryRows), 'Project_ID', 'PRJ', 3),
      projectDatabaseId: projectDatabaseId,
      requestKey: requestKey, fingerprint: fingerprint,
      actorUserId: String(user.user.userId || '').trim(),
      actorEmail: String(user.user.email || user.email || '').trim().toLowerCase()
    };
    if (!operation.actorUserId || !operation.actorEmail) {
      throw new Error('PROJECT_PROVISIONING_ACTOR_INCOMPLETE');
    }
    var assignmentId = nextPmsProjectProvisioningCentralId_(assignments, 'Assignment_ID', 'ASG', 4);
    var timestamp = new Date().toISOString();

    appendPmsProjectProvisioningJournalStep_(central, operation, 'REQUEST_VALIDATED', 1, timestamp);
    appendPmsProjectProvisioningJournalStep_(central, operation, 'CENTRAL_RESERVATION_STARTED', 2, timestamp);

    var projectRecord = buildPmsProjectProvisioningCentralProjectRecord_(request, operation, timestamp);
    appendAndVerifyPmsProjectProvisioningCentralRecord_(
      central, 'Projects', projectRecord, 'Project_ID',
      Object.keys(projectRecord)
    );
    appendPmsProjectProvisioningJournalStep_(central, operation, 'PROJECT_RECORD_CREATED', 3, timestamp);

    var assignmentRecord = buildPmsProjectProvisioningCentralAssignmentRecord_(
      operation, user, timestamp, assignmentId
    );
    appendAndVerifyPmsProjectProvisioningCentralRecord_(
      central, 'Project_Assignments', assignmentRecord, 'Assignment_ID',
      Object.keys(assignmentRecord)
    );
    appendPmsProjectProvisioningJournalStep_(central, operation, 'CREATOR_ASSIGNMENT_CREATED', 4, timestamp);

    var registryRecord = buildPmsProjectProvisioningCentralRegistryRecord_(operation, timestamp, projectManifest);
    appendAndVerifyPmsProjectProvisioningCentralRecord_(
      central, 'Project_Database_Registry', registryRecord, 'Project_ID',
      Object.keys(registryRecord)
    );
    appendPmsProjectProvisioningJournalStep_(central, operation, 'REGISTRY_RESERVED', 5, timestamp);

    return {
      success: true, created: true, outcome: 'RESERVED', operationId: operation.operationId,
      projectId: operation.projectId, projectDatabaseId: operation.projectDatabaseId,
      requestKey: requestKey, fingerprint: fingerprint,
      lastCompletedStep: 'REGISTRY_RESERVED', lastSequence: 5,
      lifecycleState: 'REQUESTED'
    };
  });
}
