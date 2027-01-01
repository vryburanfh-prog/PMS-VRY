/**
 * PMS-VRY PROJECT V2 provisioning initializer and independent verifier.
 * MDB07-06E3. Private server-side stage only: no Drive creation/movement,
 * public API integration, registry activation, repair, or replacement.
 */
var PMS_PROJECT_PROVISIONING_PROJECT_VERSION_ = 'MDB07-06E3_V1';
var PMS_PROJECT_PROVISIONING_PROJECT_DESCRIPTOR_SET_ = new WeakSet();
var PMS_PROJECT_PROVISIONING_PROJECT_OPERATION_TYPE_ = 'PROJECT_PROVISION';
var PMS_PROJECT_PROVISIONING_PROJECT_FOLDER_PROPERTY_ = 'PMS_PROJECT_DATABASE_FOLDER_ID';
var PMS_PROJECT_PROVISIONING_PROJECT_FOLDER_VERSION_PROPERTY_ = 'PMS_PROJECT_DATABASE_FOLDER_CONFIG_VERSION';
var PMS_PROJECT_PROVISIONING_PROJECT_MIME_TYPE_ = 'application/vnd.google-apps.spreadsheet';
var PMS_PROJECT_PROVISIONING_PROJECT_JOURNAL_STEPS_ = [
  'REQUEST_VALIDATED', 'CENTRAL_RESERVATION_STARTED', 'PROJECT_RECORD_CREATED',
  'CREATOR_ASSIGNMENT_CREATED', 'REGISTRY_RESERVED', 'DRIVE_CREATE_STARTED',
  'DRIVE_FILE_IDENTIFIED', 'DRIVE_FILE_PLACED_AND_MARKED'
];
var PMS_PROJECT_PROVISIONING_PROJECT_METADATA_HEADERS_ = [
  'Project_ID', 'Project_Database_ID', 'Schema_Family', 'Schema_Contract_Version',
  'Schema_Manifest_Hash', 'Initializer_Version', 'Initialized_At', 'Initialized_By',
  'Created_At', 'Created_By'
];

function freezePmsProjectProvisioningProjectManifest_(manifest) {
  var copy = {
    schemaFamily: manifest.schemaFamily, databaseRole: manifest.databaseRole,
    contractVersion: manifest.contractVersion, tabCount: manifest.tabCount,
    headerCount: manifest.headerCount, manifestHash: manifest.manifestHash,
    tabs: manifest.tabs.map(function(tab) {
      return Object.freeze({ name: tab.name, headers: Object.freeze(tab.headers.slice()), required: tab.required === true });
    })
  };
  Object.freeze(copy.tabs);
  return Object.freeze(copy);
}

function getPmsProjectProvisioningProjectUniqueRow_(rows, predicate, code) {
  var matches = (rows || []).filter(predicate);
  if (matches.length !== 1) throw new Error(code);
  return matches[0];
}

function getPmsProjectProvisioningProjectFolderConfig_() {
  var props;
  try { props = PropertiesService.getScriptProperties(); }
  catch (err) { throw new Error('PROJECT_PROVISIONING_FOLDER_CONFIG_UNAVAILABLE'); }
  if (!props || typeof props.getProperty !== 'function') {
    throw new Error('PROJECT_PROVISIONING_FOLDER_CONFIG_UNAVAILABLE');
  }
  var folderId = String(props.getProperty(PMS_PROJECT_PROVISIONING_PROJECT_FOLDER_PROPERTY_) || '').trim();
  var version = String(props.getProperty(PMS_PROJECT_PROVISIONING_PROJECT_FOLDER_VERSION_PROPERTY_) || '').trim();
  if (!folderId || !version) throw new Error('PROJECT_PROVISIONING_FOLDER_CONFIG_INVALID');
  return { folderId: folderId, version: version };
}

function parsePmsProjectProvisioningProjectMarker_(description) {
  var marker;
  try { marker = JSON.parse(String(description || '')); }
  catch (err) { throw new Error('PROJECT_PROVISIONING_DRIVE_MARKER_INVALID'); }
  if (!marker || marker.markerVersion !== 1) throw new Error('PROJECT_PROVISIONING_DRIVE_MARKER_INVALID');
  return marker;
}

function assertPmsProjectProvisioningProjectDriveEvidence_(registry, operation, manifest) {
  var folderConfig = getPmsProjectProvisioningProjectFolderConfig_();
  var spreadsheetId = String(registry.Spreadsheet_ID || '').trim();
  if (!spreadsheetId) throw new Error('PROJECT_PROVISIONING_SPREADSHEET_ID_MISSING');
  var file;
  var spreadsheet;
  var folder;
  try {
    file = DriveApp.getFileById(spreadsheetId);
    folder = DriveApp.getFolderById(folderConfig.folderId);
    spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  } catch (err) {
    throw new Error('PROJECT_PROVISIONING_DRIVE_RESOURCE_UNAVAILABLE');
  }
  if (!file || file.getId() !== spreadsheetId ||
      file.getMimeType() !== PMS_PROJECT_PROVISIONING_PROJECT_MIME_TYPE_) {
    throw new Error('PROJECT_PROVISIONING_DRIVE_FILE_TYPE_OR_ID_MISMATCH');
  }
  if (!spreadsheet || spreadsheet.getId() !== spreadsheetId) {
    throw new Error('PROJECT_PROVISIONING_SPREADSHEET_IDENTITY_MISMATCH');
  }
  var expectedName = 'PMS-VRY-PROJECT-DB__' + operation.projectId + '__' +
    operation.projectDatabaseId + '__' + operation.operationId;
  if (file.getName() !== expectedName) throw new Error('PROJECT_PROVISIONING_DRIVE_NAME_MISMATCH');
  var marker = parsePmsProjectProvisioningProjectMarker_(file.getDescription());
  var markerExpected = {
    markerVersion: 1,
    Project_ID: operation.projectId,
    Project_Database_ID: operation.projectDatabaseId,
    Operation_ID: operation.operationId,
    Schema_Family: manifest.schemaFamily,
    Schema_Contract_Version: manifest.contractVersion,
    Schema_Manifest_Hash: manifest.manifestHash
  };
  Object.keys(markerExpected).forEach(function(key) {
    if (String(marker[key] == null ? '' : marker[key]) !== String(markerExpected[key])) {
      throw new Error('PROJECT_PROVISIONING_DRIVE_MARKER_MISMATCH:' + key);
    }
  });
  var parents = file.getParents();
  var inFolder = false;
  while (parents.hasNext()) {
    var parent = parents.next();
    if (parent && parent.getId() === folder.getId()) inFolder = true;
  }
  if (!inFolder) throw new Error('PROJECT_PROVISIONING_DRIVE_FOLDER_MISMATCH');
  var effectiveEmail = '';
  try { effectiveEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); }
  catch (err) { throw new Error('PROJECT_PROVISIONING_EFFECTIVE_IDENTITY_UNAVAILABLE'); }
  if (!effectiveEmail) throw new Error('PROJECT_PROVISIONING_EFFECTIVE_IDENTITY_UNAVAILABLE');
  return { file: file, spreadsheet: spreadsheet, folderConfigVersion: folderConfig.version,
    effectiveEmail: effectiveEmail };
}

/** Internal factory; caller-supplied handles and serialized descriptors are rejected. */
function createPmsProjectProvisioningProjectDescriptor_(centralContext, authenticatedUserContext, operationId) {
  var central = assertPmsDatabaseContext_(centralContext, 'CENTRAL');
  var actor = assertPmsAuthenticatedUserContext_(authenticatedUserContext);
  if (!actor.isAdmin && !(actor.permissions && actor.permissions.Projects && actor.permissions.Projects.create === true)) {
    throw new Error('PROJECT_PROVISIONING_CREATE_PERMISSION_DENIED');
  }
  var opId = String(operationId || '').trim();
  if (!opId) throw new Error('PROJECT_PROVISIONING_OPERATION_REQUIRED');
  var manifest = getPmsDatabaseRoleManifest_('PROJECT');
  var validation = validatePmsDatabaseRoleManifest_(manifest);
  if (!validation.valid || validation.manifestHash !== manifest.manifestHash ||
      manifest.databaseRole !== 'PROJECT' || manifest.schemaFamily !== 'V9' ||
      manifest.contractVersion !== 'PMS_PROJECT_V2' || manifest.tabCount !== 21 ||
      manifest.headerCount !== 373 || manifest.manifestHash !== '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51') {
    throw new Error('PROJECT_PROVISIONING_PROJECT_V2_MANIFEST_INVALID');
  }
  var journalRows = getPmsContextTableRecords_(central, 'Database_Operation_Journal');
  var operationRows = journalRows.filter(function(row) {
    return String(row.Operation_ID || '').trim() === opId;
  }).sort(function(a, b) { return Number(a.Step_Sequence) - Number(b.Step_Sequence); });
  if (operationRows.length !== 8) throw new Error('PROJECT_PROVISIONING_JOURNAL_STEPS_1_TO_8_REQUIRED');
  var firstEight = operationRows;
  firstEight.forEach(function(row, index) {
    if (Number(row.Step_Sequence) !== index + 1 ||
        String(row.Step_Name || '') !== PMS_PROJECT_PROVISIONING_PROJECT_JOURNAL_STEPS_[index] ||
        String(row.Step_Status || '') !== 'COMPLETED' ||
        String(row.Operation_Type || '') !== PMS_PROJECT_PROVISIONING_PROJECT_OPERATION_TYPE_) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_STEPS_1_TO_8_INVALID');
    }
  });
  if (String(operationRows[6].Spreadsheet_ID || '').trim() !== String(operationRows[7].Spreadsheet_ID || '').trim() ||
      !String(operationRows[7].Spreadsheet_ID || '').trim()) {
    throw new Error('PROJECT_PROVISIONING_JOURNAL_LATEST_STEP_NOT_DRIVE_MARKED');
  }
  var first = firstEight[0];
  var identity = {
    operationId: opId,
    projectId: String(first.Project_ID || '').trim(),
    projectDatabaseId: String(first.Project_Database_ID || '').trim(),
    requestKey: String(first.Request_Key || '').trim(),
    fingerprint: String(first.Request_Fingerprint || '').trim(),
    actorUserId: String(first.Actor_User_ID || '').trim(),
    actorEmail: String(first.Actor_Email || '').trim().toLowerCase()
  };
  if (!identity.projectId || !identity.projectDatabaseId || !identity.requestKey ||
      !/^[0-9a-f]{64}$/.test(identity.fingerprint) || !identity.actorUserId || !identity.actorEmail) {
    throw new Error('PROJECT_PROVISIONING_JOURNAL_IDENTITY_INCOMPLETE');
  }
  firstEight.forEach(function(row) {
    ['Project_ID','Project_Database_ID','Request_Key','Request_Fingerprint','Actor_User_ID','Actor_Email'].forEach(function(key) {
      var expected = key === 'Project_ID' ? identity.projectId :
        key === 'Project_Database_ID' ? identity.projectDatabaseId :
        key === 'Request_Key' ? identity.requestKey :
        key === 'Request_Fingerprint' ? identity.fingerprint :
        key === 'Actor_User_ID' ? identity.actorUserId : identity.actorEmail;
      var actual = String(row[key] || '').trim();
      if (actual.toLowerCase() !== expected.toLowerCase()) {
        throw new Error('PROJECT_PROVISIONING_JOURNAL_IDENTITY_CONFLICT:' + key);
      }
    });
  });
  if (journalRows.some(function(row) {
    return String(row.Request_Key || '').trim() === identity.requestKey &&
      String(row.Operation_ID || '').trim() !== opId;
  })) throw new Error('PROJECT_PROVISIONING_REQUEST_KEY_DUPLICATE');

  var registryRows = getPmsContextTableRecords_(central, 'Project_Database_Registry');
  var registry = getPmsProjectProvisioningProjectUniqueRow_(registryRows, function(row) {
    return String(row.Project_ID || '').trim() === identity.projectId;
  }, 'PROJECT_PROVISIONING_REGISTRY_MISSING_OR_DUPLICATE');
  if (String(registry.Project_Database_ID || '') !== identity.projectDatabaseId ||
      String(registry.Provisioning_Operation_ID || '') !== opId ||
      String(registry.Last_Operation_ID || '') !== opId ||
      String(registry.Lifecycle_State || '') !== 'INITIALIZING' ||
      String(registry.Verification_Status || '') !== 'PENDING' ||
      String(registry.Last_Operation_Status || '') !== 'IN_PROGRESS' ||
      String(registry.Schema_Family || '') !== manifest.schemaFamily ||
      String(registry.Schema_Contract_Version || '') !== manifest.contractVersion ||
      String(registry.Schema_Manifest_Hash || '') !== manifest.manifestHash ||
      registryRows.filter(function(row) {
        return String(row.Project_Database_ID || '') === identity.projectDatabaseId ||
          String(row.Spreadsheet_ID || '') === String(registry.Spreadsheet_ID || '');
      }).length !== 1) {
    throw new Error('PROJECT_PROVISIONING_REGISTRY_PREINITIALIZATION_STATE_INVALID');
  }
  var project = getPmsProjectProvisioningProjectUniqueRow_(
    getPmsContextTableRecords_(central, 'Projects'),
    function(row) { return String(row.Project_ID || '').trim() === identity.projectId; },
    'PROJECT_PROVISIONING_PROJECT_RECORD_MISSING_OR_DUPLICATE'
  );
  var assignment = getPmsProjectProvisioningProjectUniqueRow_(
    getPmsContextTableRecords_(central, 'Project_Assignments'),
    function(row) {
      return String(row.Project_ID || '').trim() === identity.projectId &&
        String(row.User_ID || '').trim() === identity.actorUserId &&
        String(row.Assignment_Status || '').trim().toLowerCase() === 'active' &&
        String(row.Is_Active || '').trim().toUpperCase() === 'TRUE';
    }, 'PROJECT_PROVISIONING_CREATOR_ASSIGNMENT_MISSING_OR_DUPLICATE'
  );
  if (!String(project.Created_At || '').trim() ||
      String(assignment.User_Email || '').trim().toLowerCase() !== identity.actorEmail ||
      String(actor.user.userId || '').trim() !== identity.actorUserId ||
      String(actor.email || '').trim().toLowerCase() !== identity.actorEmail) {
    throw new Error('PROJECT_PROVISIONING_ACTOR_BINDING_MISMATCH');
  }
  var drive = assertPmsProjectProvisioningProjectDriveEvidence_(registry, identity, manifest);
  var descriptor = Object.freeze({
    centralContext: central, authenticatedUserContext: actor,
    operation: Object.freeze(identity), registry: Object.freeze(Object.assign({}, registry)),
    project: Object.freeze(Object.assign({}, project)), assignment: Object.freeze(Object.assign({}, assignment)),
    manifest: freezePmsProjectProvisioningProjectManifest_(manifest),
    spreadsheet: drive.spreadsheet, driveFile: drive.file,
    folderConfigVersion: drive.folderConfigVersion, effectiveEmail: drive.effectiveEmail
  });
  PMS_PROJECT_PROVISIONING_PROJECT_DESCRIPTOR_SET_.add(descriptor);
  return descriptor;
}

function assertPmsProjectProvisioningProjectDescriptor_(descriptor) {
  if (!descriptor || typeof descriptor !== 'object' ||
      !PMS_PROJECT_PROVISIONING_PROJECT_DESCRIPTOR_SET_.has(descriptor) ||
      !Object.isFrozen(descriptor) || !Object.isFrozen(descriptor.operation)) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_UNTRUSTED');
  }
  var central = assertPmsDatabaseContext_(descriptor.centralContext, 'CENTRAL');
  assertPmsAuthenticatedUserContext_(descriptor.authenticatedUserContext);
  var registryRows = getPmsContextTableRecords_(central, 'Project_Database_Registry');
  var registry = getPmsProjectProvisioningProjectUniqueRow_(registryRows, function(row) {
    return String(row.Project_ID || '').trim() === descriptor.operation.projectId;
  }, 'PROJECT_PROVISIONING_REGISTRY_MISSING_OR_DUPLICATE');
  if (String(registry.Project_Database_ID || '') !== descriptor.operation.projectDatabaseId ||
      String(registry.Spreadsheet_ID || '') !== String(descriptor.registry.Spreadsheet_ID || '') ||
      String(registry.Provisioning_Operation_ID || '') !== descriptor.operation.operationId ||
      String(registry.Last_Operation_ID || '') !== descriptor.operation.operationId ||
      String(registry.Lifecycle_State || '') !== 'INITIALIZING' ||
      String(registry.Verification_Status || '') !== 'PENDING' ||
      String(registry.Last_Operation_Status || '') !== 'IN_PROGRESS' ||
      String(registry.Schema_Family || '') !== descriptor.manifest.schemaFamily ||
      String(registry.Schema_Contract_Version || '') !== descriptor.manifest.contractVersion ||
      String(registry.Schema_Manifest_Hash || '') !== descriptor.manifest.manifestHash ||
      registryRows.filter(function(row) {
        return String(row.Project_Database_ID || '') === descriptor.operation.projectDatabaseId ||
          String(row.Spreadsheet_ID || '') === String(descriptor.registry.Spreadsheet_ID || '');
      }).length !== 1) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_CENTRAL_STATE_CHANGED');
  }
  var journal = getPmsContextTableRecords_(central, 'Database_Operation_Journal').filter(function(row) {
    return String(row.Operation_ID || '').trim() === descriptor.operation.operationId;
  }).sort(function(a, b) { return Number(a.Step_Sequence) - Number(b.Step_Sequence); });
  var expectedSteps = PMS_PROJECT_PROVISIONING_PROJECT_JOURNAL_STEPS_.concat([
    'PROJECT_MANIFEST_INITIALIZATION_STARTED', 'PROJECT_METADATA_WRITTEN', 'PROJECT_MANIFEST_INITIALIZED'
  ]);
  if (journal.length < 8 || journal.length > 11 || journal.length !== Number(journal[journal.length - 1].Step_Sequence)) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_JOURNAL_STATE_INVALID');
  }
  var operationIdentityFields = {
    Operation_ID: descriptor.operation.operationId,
    Request_Key: descriptor.operation.requestKey,
    Request_Fingerprint: descriptor.operation.fingerprint,
    Operation_Type: PMS_PROJECT_PROVISIONING_PROJECT_OPERATION_TYPE_,
    Project_ID: descriptor.operation.projectId,
    Project_Database_ID: descriptor.operation.projectDatabaseId,
    Actor_User_ID: descriptor.operation.actorUserId,
    Actor_Email: descriptor.operation.actorEmail
  };
  var seenSequences = Object.create(null);
  journal.forEach(function(row, index) {
    var sequence = Number(row.Step_Sequence);
    if (sequence !== index + 1 || seenSequences[sequence] ||
        row.Step_Name !== expectedSteps[index] || row.Step_Status !== 'COMPLETED') {
      throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_JOURNAL_STATE_INVALID');
    }
    seenSequences[sequence] = true;
    Object.keys(operationIdentityFields).forEach(function(field) {
      var actual = String(row[field] == null ? '' : row[field]).trim();
      var expected = String(operationIdentityFields[field] == null ? '' : operationIdentityFields[field]).trim();
      if ((field === 'Actor_Email' ? actual.toLowerCase() : actual) !==
          (field === 'Actor_Email' ? expected.toLowerCase() : expected)) {
        throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_JOURNAL_IDENTITY_MISMATCH:' + field);
      }
    });
    var expectedSpreadsheetId = index >= 6 ? String(registry.Spreadsheet_ID || '') : '';
    if (String(row.Spreadsheet_ID || '') !== expectedSpreadsheetId) {
      throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_JOURNAL_SPREADSHEET_MISMATCH');
    }
  });
  var project = getPmsProjectProvisioningProjectUniqueRow_(
    getPmsContextTableRecords_(central, 'Projects'),
    function(row) { return String(row.Project_ID || '').trim() === descriptor.operation.projectId; },
    'PROJECT_PROVISIONING_PROJECT_RECORD_MISSING_OR_DUPLICATE'
  );
  var assignment = getPmsProjectProvisioningProjectUniqueRow_(
    getPmsContextTableRecords_(central, 'Project_Assignments'),
    function(row) {
      return String(row.Project_ID || '').trim() === descriptor.operation.projectId &&
        String(row.User_ID || '').trim() === descriptor.operation.actorUserId &&
        String(row.Assignment_Status || '').trim().toLowerCase() === 'active' &&
        String(row.Is_Active || '').trim().toUpperCase() === 'TRUE';
    }, 'PROJECT_PROVISIONING_CREATOR_ASSIGNMENT_MISSING_OR_DUPLICATE'
  );
  if (String(project.Created_At || '') !== String(descriptor.project.Created_At || '') ||
      String(assignment.User_Email || '').trim().toLowerCase() !== descriptor.operation.actorEmail) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_ACTOR_OR_PROJECT_CHANGED');
  }
  var driveEvidence = assertPmsProjectProvisioningProjectDriveEvidence_(registry, descriptor.operation, descriptor.manifest);
  if (driveEvidence.folderConfigVersion !== descriptor.folderConfigVersion ||
      driveEvidence.effectiveEmail !== descriptor.effectiveEmail) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_DRIVE_CONFIGURATION_CHANGED');
  }
  if (!descriptor.spreadsheet || descriptor.spreadsheet.getId() !== descriptor.registry.Spreadsheet_ID ||
      descriptor.driveFile.getId() !== descriptor.registry.Spreadsheet_ID) {
    throw new Error('PROJECT_PROVISIONING_DESCRIPTOR_RESOURCE_MISMATCH');
  }
  return descriptor;
}

function getPmsProjectProvisioningProjectSheetDataState_(sheet) {
  if (!sheet || sheet.isSheetHidden()) return { safe: false, reason: 'HIDDEN_SHEET' };
  if (sheet.getName() !== 'Sheet1') return { safe: false, reason: 'UNEXPECTED_DEFAULT_SHEET_NAME' };
  var lastRow = sheet.getLastRow();
  var lastColumn = sheet.getLastColumn();
  if (lastRow > 1 || lastColumn > 1) return { safe: false, reason: 'NONBLANK_SHEET' };
  var values = sheet.getRange(1, 1, 1, 1).getValues()[0];
  var formulas = sheet.getRange(1, 1, 1, 1).getFormulas()[0];
  if (String(values[0] == null ? '' : values[0]) !== '' || String(formulas[0] || '') !== '') {
    return { safe: false, reason: 'NONBLANK_SHEET' };
  }
  var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET)
    .concat(sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE));
  if (protections.length) return { safe: false, reason: 'PROTECTED_SHEET' };
  return { safe: true };
}

function appendPmsProjectProvisioningProjectJournalStep_(descriptor, stepName, sequence, evidenceReference) {
  if (typeof withPmsProjectProvisioningCentralLock_ !== 'function') {
    throw new Error('PROJECT_PROVISIONING_CENTRAL_LOCK_UNAVAILABLE');
  }
  return withPmsProjectProvisioningCentralLock_(function() {
    var central = descriptor.centralContext;
    var operation = descriptor.operation;
    var rows = getPmsContextTableRecords_(central, 'Database_Operation_Journal');
    if (rows.some(function(row) {
      return String(row.Operation_ID || '').trim() === operation.operationId &&
        Number(row.Step_Sequence) === sequence;
    })) throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_DUPLICATE');
    var previous = rows.filter(function(row) {
      return String(row.Operation_ID || '').trim() === operation.operationId;
    }).sort(function(a, b) { return Number(b.Step_Sequence) - Number(a.Step_Sequence); })[0];
    if (!previous || Number(previous.Step_Sequence) !== sequence - 1) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_SEQUENCE_GAP');
    }
    var timestamp = new Date().toISOString();
    var record = {
      Journal_Entry_ID: 'JRN-' + Utilities.getUuid(), Operation_ID: operation.operationId,
      Step_Sequence: sequence, Request_Key: operation.requestKey,
      Request_Fingerprint: operation.fingerprint,
      Operation_Type: PMS_PROJECT_PROVISIONING_PROJECT_OPERATION_TYPE_,
      Project_ID: operation.projectId, Project_Database_ID: operation.projectDatabaseId,
      Spreadsheet_ID: String(descriptor.registry.Spreadsheet_ID), Step_Name: stepName,
      Step_Status: 'COMPLETED', Attempt_Number: 1, Actor_User_ID: operation.actorUserId,
      Actor_Email: operation.actorEmail, Started_At: timestamp, Completed_At: timestamp,
      Correlation_ID: operation.operationId, Result_Code: 'OK', Error_Code: '',
      Error_Message_Redacted: '', Evidence_Reference: String(evidenceReference || ''),
      Reconciliation_Status: 'NOT_REQUIRED', Reconciled_By: '', Reconciled_At: ''
    };
    var manifest = getPmsDatabaseRoleManifest_('CENTRAL');
    var tab = manifest.tabs.filter(function(item) { return item.name === 'Database_Operation_Journal'; })[0];
    var sheet = central.spreadsheet.getSheetByName('Database_Operation_Journal');
    if (!sheet || !tab) throw new Error('PROJECT_PROVISIONING_JOURNAL_UNAVAILABLE');
    var values = tab.headers.map(function(header) { return record[header] == null ? '' : record[header]; });
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, values.length).setValues([values]);
    SpreadsheetApp.flush();
    var readBack = getPmsContextTableRecords_(central, 'Database_Operation_Journal').filter(function(row) {
      return String(row.Journal_Entry_ID || '') === record.Journal_Entry_ID;
    });
    if (readBack.length !== 1) {
      throw new Error('PROJECT_PROVISIONING_JOURNAL_READBACK_MISMATCH');
    }
    tab.headers.forEach(function(header) {
      var expected = record[header] == null ? '' : record[header];
      var actual = readBack[0][header] == null ? '' : readBack[0][header];
      if (String(actual) !== String(expected)) {
        throw new Error('PROJECT_PROVISIONING_JOURNAL_READBACK_MISMATCH:' + header);
      }
    });
    return readBack[0];
  });
}

function initializePmsProjectProvisioningProjectDatabase_(descriptor) {
  var trusted = assertPmsProjectProvisioningProjectDescriptor_(descriptor);
  var operation = trusted.operation;
  var manifest = getPmsDatabaseRoleManifest_('PROJECT');
  if (manifest.manifestHash !== trusted.manifest.manifestHash ||
      manifest.manifestHash !== '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51') {
    throw new Error('PROJECT_PROVISIONING_MANIFEST_CHANGED');
  }
  var existingRows = getPmsContextTableRecords_(trusted.centralContext, 'Database_Operation_Journal').filter(function(row) {
    return String(row.Operation_ID || '').trim() === operation.operationId;
  });
  if (existingRows.some(function(row) { return Number(row.Step_Sequence) >= 9; })) {
    throw new Error('PROJECT_PROVISIONING_INITIALIZATION_ALREADY_ATTEMPTED');
  }
  var sheets = trusted.spreadsheet.getSheets();
  if (sheets.length !== 1) throw new Error('PROJECT_PROVISIONING_DEFAULT_SHEET_COUNT_INVALID');
  var blankState = getPmsProjectProvisioningProjectSheetDataState_(sheets[0]);
  if (!blankState.safe) throw new Error('PROJECT_PROVISIONING_DEFAULT_SHEET_UNSAFE:' + blankState.reason);
  appendPmsProjectProvisioningProjectJournalStep_(trusted,
    'PROJECT_MANIFEST_INITIALIZATION_STARTED', 9, 'PROJECT_V2_INITIALIZER:' + PMS_PROJECT_PROVISIONING_PROJECT_VERSION_);

  manifest.tabs.forEach(function(tab, index) {
    var sheet;
    if (index === 0) {
      sheet = sheets[0];
      sheet.setName(tab.name);
    } else {
      sheet = trusted.spreadsheet.insertSheet(tab.name);
    }
    if (!sheet || sheet.getName() !== tab.name) throw new Error('PROJECT_PROVISIONING_TAB_CREATE_FAILED:' + tab.name);
    sheet.getRange(1, 1, 1, tab.headers.length).setValues([tab.headers.slice()]);
    sheet.setFrozenRows(1);
  });

  var metadataTab = manifest.tabs.filter(function(tab) { return tab.name === 'Project_Database_Metadata'; })[0];
  if (!metadataTab || JSON.stringify(metadataTab.headers) !== JSON.stringify(PMS_PROJECT_PROVISIONING_PROJECT_METADATA_HEADERS_)) {
    throw new Error('PROJECT_PROVISIONING_METADATA_CONTRACT_MISMATCH');
  }
  var metadataSheet = trusted.spreadsheet.getSheetByName('Project_Database_Metadata');
  var metadata = {
    Project_ID: operation.projectId, Project_Database_ID: operation.projectDatabaseId,
    Schema_Family: manifest.schemaFamily, Schema_Contract_Version: manifest.contractVersion,
    Schema_Manifest_Hash: manifest.manifestHash, Initializer_Version: PMS_PROJECT_PROVISIONING_PROJECT_VERSION_,
    Initialized_At: new Date().toISOString(), Initialized_By: trusted.effectiveEmail,
    Created_At: trusted.project.Created_At, Created_By: operation.actorEmail
  };
  metadataSheet.getRange(2, 1, 1, metadataTab.headers.length).setValues([
    metadataTab.headers.map(function(header) { return metadata[header]; })
  ]);
  SpreadsheetApp.flush();
  var metadataReadBack = metadataSheet.getRange(2, 1, 1, metadataTab.headers.length).getValues()[0];
  metadataTab.headers.forEach(function(header, index) {
    if (String(metadataReadBack[index] == null ? '' : metadataReadBack[index]) !== String(metadata[header] == null ? '' : metadata[header])) {
      throw new Error('PROJECT_PROVISIONING_METADATA_READBACK_MISMATCH:' + header);
    }
  });
  appendPmsProjectProvisioningProjectJournalStep_(trusted,
    'PROJECT_METADATA_WRITTEN', 10, 'PROJECT_Database_Metadata:1');
  assertPmsProjectProvisioningProjectDescriptor_(trusted);
  var verified = verifyPmsProjectProvisioningProjectDatabaseCore_(trusted);
  if (!verified.valid) throw new Error('PROJECT_PROVISIONING_INITIALIZER_READBACK_FAILED:' + verified.errors.join(','));
  appendPmsProjectProvisioningProjectJournalStep_(trusted,
    'PROJECT_MANIFEST_INITIALIZED', 11, 'PROJECT_V2:' + manifest.manifestHash);
  return {
    success: true, outcome: 'INITIALIZED_PENDING_VERIFICATION',
    projectId: operation.projectId, projectDatabaseId: operation.projectDatabaseId,
    spreadsheetId: trusted.registry.Spreadsheet_ID, tabCount: manifest.tabCount,
    headerCount: manifest.headerCount, manifestHash: manifest.manifestHash,
    metadataRows: 1, lastCompletedStep: 'PROJECT_MANIFEST_INITIALIZED'
  };
}

/** Independent read-only check. No writes, repairs, activation or journal append. */
function verifyPmsProjectProvisioningProjectDatabase_(descriptor) {
  var trusted = assertPmsProjectProvisioningProjectDescriptor_(descriptor);
  return verifyPmsProjectProvisioningProjectDatabaseCore_(trusted);
}

function verifyPmsProjectProvisioningProjectDatabaseCore_(trusted) {
  var errors = [];
  var manifest = getPmsDatabaseRoleManifest_('PROJECT');
  var spreadsheet = trusted.spreadsheet;
  try {
    var driveEvidence = assertPmsProjectProvisioningProjectDriveEvidence_(trusted.registry, trusted.operation, manifest);
    spreadsheet = driveEvidence.spreadsheet;
    if (driveEvidence.effectiveEmail !== trusted.effectiveEmail) errors.push('EFFECTIVE_IDENTITY_CHANGED');
  } catch (driveError) {
    errors.push(String(driveError && driveError.message || 'DRIVE_EVIDENCE_INVALID'));
  }
  if (spreadsheet.getId() !== String(trusted.registry.Spreadsheet_ID)) errors.push('SPREADSHEET_ID_MISMATCH');
  var sheets = spreadsheet.getSheets();
  var actualNames = sheets.map(function(sheet) { return sheet.getName(); });
  var expectedNames = manifest.tabs.map(function(tab) { return tab.name; });
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) errors.push('TAB_ORDER_OR_MEMBERSHIP_MISMATCH');
  var headerTotal = 0;
  manifest.tabs.forEach(function(tab) {
    var sheet = spreadsheet.getSheetByName(tab.name);
    if (!sheet) { errors.push('TAB_MISSING:' + tab.name); return; }
    if (sheet.isSheetHidden()) errors.push('TAB_HIDDEN:' + tab.name);
    if (sheet.getLastColumn() !== tab.headers.length) errors.push('HEADER_COUNT_MISMATCH:' + tab.name);
    var headers = sheet.getRange(1, 1, 1, tab.headers.length).getDisplayValues()[0]
      .map(function(value) { return String(value == null ? '' : value); });
    if (JSON.stringify(headers) !== JSON.stringify(tab.headers)) errors.push('HEADER_ORDER_OR_VALUE_MISMATCH:' + tab.name);
    if (sheet.getFrozenRows() !== 1) errors.push('HEADER_ROW_NOT_FROZEN:' + tab.name);
    headerTotal += headers.length;
    var lastRow = Math.max(1, sheet.getLastRow());
    var formulaRange = sheet.getRange(1, 1, lastRow, tab.headers.length).getFormulas();
    if (formulaRange.some(function(row) { return row.some(function(formula) { return String(formula || '') !== ''; }); })) {
      errors.push('UNEXPECTED_FORMULA:' + tab.name);
    }
    lastRow = sheet.getLastRow();
    if (tab.name === 'Project_Database_Metadata') {
      if (lastRow !== 2) errors.push('METADATA_ROW_CARDINALITY_MISMATCH');
    } else if (lastRow !== 1) {
      errors.push('UNEXPECTED_BUSINESS_ROWS:' + tab.name);
    }
    if (tab.name !== 'Project_Database_Metadata' && tab.name !== 'Project_Event_Outbox' && lastRow > 1) {
      errors.push('UNEXPECTED_PROJECT_DATA:' + tab.name);
    }
    if (tab.name === 'Project_Event_Outbox' && lastRow > 1) errors.push('OUTBOX_NOT_EMPTY');
  });
  if (headerTotal !== 373 || manifest.tabCount !== 21 || manifest.headerCount !== 373 ||
      manifest.manifestHash !== '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51') {
    errors.push('PROJECT_V2_MANIFEST_COUNT_OR_HASH_MISMATCH');
  }
  var metadataTab = manifest.tabs.filter(function(tab) { return tab.name === 'Project_Database_Metadata'; })[0];
  var metadataSheet = spreadsheet.getSheetByName('Project_Database_Metadata');
  if (metadataSheet && metadataTab) {
    var values = metadataSheet.getRange(2, 1, 1, metadataTab.headers.length).getValues()[0];
    var actual = {};
    metadataTab.headers.forEach(function(header, index) { actual[header] = values[index]; });
    var expected = {
      Project_ID: trusted.operation.projectId,
      Project_Database_ID: trusted.operation.projectDatabaseId,
      Schema_Family: manifest.schemaFamily,
      Schema_Contract_Version: manifest.contractVersion,
      Schema_Manifest_Hash: manifest.manifestHash,
      Initializer_Version: PMS_PROJECT_PROVISIONING_PROJECT_VERSION_,
      Initialized_By: trusted.effectiveEmail,
      Created_At: trusted.project.Created_At,
      Created_By: trusted.operation.actorEmail
    };
    Object.keys(expected).forEach(function(key) {
      if (String(actual[key] == null ? '' : actual[key]) !== String(expected[key] == null ? '' : expected[key])) {
        errors.push('METADATA_BINDING_MISMATCH:' + key);
      }
    });
    if (!actual.Initialized_At || !Number.isFinite(new Date(actual.Initialized_At).getTime())) {
      errors.push('METADATA_INITIALIZED_AT_INVALID');
    }
  }
  return {
    valid: errors.length === 0, errors: errors, spreadsheetId: spreadsheet.getId(),
    tabCount: actualNames.length, headerCount: headerTotal, manifestHash: manifest.manifestHash,
    metadataRows: metadataSheet ? Math.max(0, metadataSheet.getLastRow() - 1) : 0,
    readOnly: true
  };
}
