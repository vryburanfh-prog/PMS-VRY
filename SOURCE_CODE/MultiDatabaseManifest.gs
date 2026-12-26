/**
 * PMS-VRY multi-database role manifests.
 *
 * MDB07-01: deterministic, side-effect-free V9 CENTRAL/PROJECT manifests.
 * The existing V8 single-workbook schema remains the source of legacy field
 * definitions. These role manifests select only the accepted V2 target fields.
 *
 * This file deliberately performs no SpreadsheetApp, DriveApp, PropertiesService,
 * CacheService, LockService or network operations.
 */

var PMS_MULTI_DATABASE_ROLE_MANIFEST_SPECS_ = {
  CENTRAL: {
    contractVersion: 'PMS_CENTRAL_V2',
    expectedTabCount: 15,
    expectedHeaderCount: 222,
    expectedManifestHash: 'e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7',
    tabs: [
      { name: 'Projects', appendHeaders: [
        'Summary_Source_Database_ID', 'Summary_As_Of', 'Summary_Source_Watermark',
        'Summary_Completeness_Status', 'Summary_Calculation_Version'
      ] },
      { name: 'Users' },
      { name: 'Auth_Credentials' },
      { name: 'Auth_Sessions' },
      { name: 'Role_Permissions' },
      { name: 'Project_Assignments' },
      { name: 'System_Settings' },
      { name: 'Audit_Logs', appendHeaders: [
        'Project_ID', 'Project_Database_ID', 'Entity_Type', 'Operation_ID',
        'Event_ID', 'Outcome', 'Correlation_ID'
      ] },
      { name: 'Escalations' },
      { name: 'Escalation_Project_Links' },
      { name: 'PMO_Snapshots', appendHeaders: [
        'Source_Coverage_JSON', 'Source_Watermarks_JSON',
        'Completeness_Status', 'Calculation_Version'
      ] },
      { name: 'PMO_Digest_Dispatches' },
      { name: 'Project_Database_Registry', headers: [
        'Project_ID', 'Project_Database_ID', 'Spreadsheet_ID', 'Lifecycle_State',
        'Schema_Family', 'Schema_Contract_Version', 'Schema_Manifest_Hash',
        'Verification_Status', 'Last_Verified_At', 'Provisioning_Operation_ID',
        'Last_Operation_ID', 'Last_Operation_Status', 'Created_At', 'Created_By',
        'Updated_At', 'Updated_By', 'Suspended_Reason', 'Archived_At'
      ] },
      { name: 'Database_Operation_Journal', headers: [
        'Journal_Entry_ID', 'Operation_ID', 'Step_Sequence', 'Request_Key',
        'Request_Fingerprint', 'Operation_Type', 'Project_ID',
        'Project_Database_ID', 'Spreadsheet_ID', 'Step_Name', 'Step_Status',
        'Attempt_Number', 'Actor_User_ID', 'Actor_Email', 'Started_At',
        'Completed_At', 'Correlation_ID', 'Result_Code', 'Error_Code',
        'Error_Message_Redacted', 'Evidence_Reference', 'Reconciliation_Status',
        'Reconciled_By', 'Reconciled_At'
      ] },
      { name: 'PMO_Digest_Configurations', headers: [
        'Schedule_ID', 'Project_ID', 'Enabled', 'Frequency', 'Hour_Of_Day',
        'Time_Zone', 'Recipients_JSON', 'Recipients_Fingerprint', 'Next_Run_At',
        'Last_Run_At', 'Last_Dispatch_ID', 'Config_Version', 'Config_Status',
        'Config_Error_Code', 'Created_At', 'Created_By', 'Updated_At', 'Updated_By'
      ] }
    ]
  },
  PROJECT: {
    contractVersion: 'PMS_PROJECT_V2',
    expectedTabCount: 21,
    expectedHeaderCount: 373,
    expectedManifestHash: '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51',
    tabs: [
      { name: 'Escalations' },
      { name: 'Module' },
      { name: 'Activity' },
      { name: 'Task' },
      { name: 'Schedule_Dependencies' },
      { name: 'Project_Baselines' },
      { name: 'Progress_Updates' },
      { name: 'Milestones' },
      { name: 'Deliverables' },
      { name: 'Permits' },
      { name: 'Risks' },
      { name: 'Issues' },
      { name: 'Repository_Links' },
      { name: 'Weekly_Reports' },
      { name: 'Team_Workload' },
      { name: 'Approvals' },
      { name: 'Procurement_Logistics' },
      { name: 'Financial_Monitoring' },
      { name: 'PMO_Snapshots' },
      { name: 'Project_Database_Metadata', headers: [
        'Project_ID', 'Project_Database_ID', 'Schema_Family',
        'Schema_Contract_Version', 'Schema_Manifest_Hash', 'Initializer_Version',
        'Initialized_At', 'Initialized_By', 'Created_At', 'Created_By'
      ] },
      { name: 'Project_Event_Outbox', headers: [
        'Event_ID', 'Operation_ID', 'Event_Sequence', 'Project_ID',
        'Project_Database_ID', 'Entity_Type', 'Record_ID', 'Event_Type',
        'Event_Version', 'Actor_User_ID', 'Actor_Email', 'Occurred_At',
        'Previous_Value_JSON', 'Updated_Value_JSON', 'Reason', 'Event_Hash',
        'Mutation_Status', 'Prepared_At', 'Committed_At', 'Aborted_At',
        'Delivery_Status', 'Delivery_Attempts', 'Last_Attempt_At', 'Delivered_At',
        'Central_Audit_ID', 'Last_Error_Code', 'Last_Error_At'
      ] }
    ]
  }
};

var PMS_MULTI_DATABASE_RETIRED_TABLE_NAMES_ = [
  'Client_Presentations',
  'Client_Presentation_Publications'
];

/**
 * Hash exactly the accepted role-manifest payload. Property and array order
 * are explicit and match the MDB04/MDB05 canonical JSON definition.
 */
function computePmsDatabaseRoleManifestHash_(manifest) {
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.tabs)) {
    throw new Error('ROLE_MANIFEST_INVALID_INPUT');
  }

  var canonicalPayload = {
    schemaFamily: String(manifest.schemaFamily || ''),
    databaseRole: String(manifest.databaseRole || ''),
    contractVersion: String(manifest.contractVersion || ''),
    tabs: manifest.tabs.map(function(tab) {
      if (!tab || typeof tab.name !== 'string' || !Array.isArray(tab.headers)) {
        throw new Error('ROLE_MANIFEST_INVALID_TAB');
      }
      return {
        name: tab.name,
        headers: tab.headers.map(function(header) { return String(header); }),
        required: tab.required === true
      };
    })
  };

  var serialized = JSON.stringify(canonicalPayload);
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    serialized,
    Utilities.Charset.UTF_8
  );
  return digest.map(function(byte) {
    return ('0' + (byte & 255).toString(16)).slice(-2);
  }).join('');
}

/** Validate exact V2 role identity, membership, ordering, requiredness and hash. */
function validatePmsDatabaseRoleManifest_(manifest) {
  var errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['ROLE_MANIFEST_REQUIRED'] };
  }

  var role = String(manifest.databaseRole || '').trim().toUpperCase();
  var spec = PMS_MULTI_DATABASE_ROLE_MANIFEST_SPECS_[role];
  if (!spec) errors.push('UNSUPPORTED_DATABASE_ROLE');
  if (String(manifest.schemaFamily || '') !== 'V9') errors.push('SCHEMA_FAMILY_MISMATCH');
  if (spec && String(manifest.contractVersion || '') !== spec.contractVersion) {
    errors.push('CONTRACT_VERSION_MISMATCH');
  }
  if (!Array.isArray(manifest.tabs)) {
    errors.push('ROLE_TABS_REQUIRED');
    return { valid: false, errors: errors };
  }

  var names = manifest.tabs.map(function(tab) { return String(tab && tab.name || ''); });
  var seenNames = Object.create(null);
  names.forEach(function(name) {
    if (!name) errors.push('BLANK_TAB_NAME');
    if (seenNames[name]) errors.push('DUPLICATE_TAB:' + name);
    seenNames[name] = true;
    if (PMS_MULTI_DATABASE_RETIRED_TABLE_NAMES_.indexOf(name) !== -1) {
      errors.push('RETIRED_TAB_PRESENT:' + name);
    }
  });

  if (spec) {
    var expectedNames = spec.tabs.map(function(tab) { return tab.name; });
    if (JSON.stringify(names) !== JSON.stringify(expectedNames)) {
      errors.push('ROLE_TAB_ORDER_OR_MEMBERSHIP_MISMATCH');
    }
    if (manifest.tabs.length !== spec.expectedTabCount) errors.push('ROLE_TAB_COUNT_MISMATCH');
  }

  var headerCount = 0;
  manifest.tabs.forEach(function(tab) {
    if (!tab || !Array.isArray(tab.headers) || !tab.headers.length) {
      errors.push('INVALID_HEADERS:' + String(tab && tab.name || 'UNKNOWN'));
      return;
    }
    if (tab.required !== true) errors.push('ROLE_TAB_NOT_REQUIRED:' + String(tab.name || 'UNKNOWN'));
    var seenHeaders = Object.create(null);
    tab.headers.forEach(function(header) {
      var value = String(header == null ? '' : header);
      if (!value.trim()) errors.push('BLANK_HEADER:' + String(tab.name || 'UNKNOWN'));
      if (seenHeaders[value]) errors.push('DUPLICATE_HEADER:' + String(tab.name || 'UNKNOWN') + ':' + value);
      seenHeaders[value] = true;
      headerCount++;
    });
  });

  if (spec && headerCount !== spec.expectedHeaderCount) errors.push('ROLE_HEADER_COUNT_MISMATCH');

  var actualHash = '';
  try {
    actualHash = computePmsDatabaseRoleManifestHash_(manifest);
  } catch (err) {
    errors.push('ROLE_HASH_COMPUTE_FAILED');
  }
  if (spec && actualHash !== spec.expectedManifestHash) errors.push('ROLE_MANIFEST_HASH_MISMATCH');

  return {
    valid: errors.length === 0,
    errors: errors,
    databaseRole: role,
    schemaFamily: String(manifest.schemaFamily || ''),
    contractVersion: String(manifest.contractVersion || ''),
    tabCount: manifest.tabs.length,
    headerCount: headerCount,
    manifestHash: actualHash,
    expectedManifestHash: spec ? spec.expectedManifestHash : ''
  };
}

/**
 * Build a fresh V9 role manifest from immutable V8 source header definitions
 * plus accepted role-specific infrastructure/extensions. No workbook is read.
 */
function getPmsDatabaseRoleManifest_(databaseRole) {
  var role = String(databaseRole || '').trim().toUpperCase();
  var spec = PMS_MULTI_DATABASE_ROLE_MANIFEST_SPECS_[role];
  if (!spec) throw new Error('UNSUPPORTED_DATABASE_ROLE:' + role);

  var sourceSchema = getPMSDatabaseSchema_();
  if (!sourceSchema || Number(sourceSchema.version) !== 8 || !Array.isArray(sourceSchema.tabs)) {
    throw new Error('V8_SOURCE_SCHEMA_REQUIRED');
  }

  var sourceByName = Object.create(null);
  sourceSchema.tabs.forEach(function(tab) {
    if (!tab || !tab.name || !Array.isArray(tab.headers)) throw new Error('INVALID_V8_SOURCE_TAB');
    if (sourceByName[tab.name]) throw new Error('DUPLICATE_V8_SOURCE_TAB:' + tab.name);
    sourceByName[tab.name] = tab;
  });

  var tabs = spec.tabs.map(function(tabSpec) {
    var headers;
    if (Array.isArray(tabSpec.headers)) {
      headers = tabSpec.headers.slice();
    } else {
      var sourceTab = sourceByName[tabSpec.name];
      if (!sourceTab) throw new Error('V8_SOURCE_TAB_MISSING:' + tabSpec.name);
      headers = sourceTab.headers.slice();
      (tabSpec.appendHeaders || []).forEach(function(header) {
        if (headers.indexOf(header) !== -1) throw new Error('DUPLICATE_ROLE_EXTENSION:' + tabSpec.name + ':' + header);
        headers.push(header);
      });
    }
    return { name: tabSpec.name, headers: headers, required: true };
  });

  var manifest = {
    schemaFamily: 'V9',
    databaseRole: role,
    contractVersion: spec.contractVersion,
    tabs: tabs
  };
  var validation = validatePmsDatabaseRoleManifest_(manifest);
  if (!validation.valid) {
    throw new Error('ROLE_MANIFEST_VALIDATION_FAILED:' + validation.errors.join(','));
  }

  manifest.tabCount = validation.tabCount;
  manifest.headerCount = validation.headerCount;
  manifest.manifestHash = validation.manifestHash;
  return manifest;
}
