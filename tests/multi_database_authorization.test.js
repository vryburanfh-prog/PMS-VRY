'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const sourceRoot = path.join(__dirname, '..', 'SOURCE_CODE');
const schemaSource = fs.readFileSync(path.join(sourceRoot, 'DatabaseSchema.gs'), 'utf8');
const manifestSource = fs.readFileSync(path.join(sourceRoot, 'MultiDatabaseManifest.gs'), 'utf8');
const contextSource = fs.readFileSync(path.join(sourceRoot, 'MultiDatabaseContext.gs'), 'utf8');
const securitySource = fs.readFileSync(path.join(sourceRoot, 'Security.gs'), 'utf8')
  .replace(/\ninstallApiAuthenticationGuards_\(\);\s*$/, '\n');
const authorizationSource = fs.readFileSync(path.join(sourceRoot, 'MultiDatabaseAuthorization.gs'), 'utf8');

const CENTRAL_ID = 'CENTRAL_1234567890abcdefghijklmnop';
const PROJECT_ID = 'PRJ-001';
const PROJECT_SPREADSHEET_ID = 'PROJECT_1234567890abcdefghijklmnop';
const TOKEN = 'test-bearer-token-0001';

function sheetFromHeaders(headers, rows) {
  const tableRows = [headers.slice()].concat((rows || []).map(row =>
    headers.map(header => row[header] === undefined ? '' : row[header])
  ));
  return {
    getLastColumn: () => headers.length,
    getLastRow: () => tableRows.length,
    getRange(row, column, numRows, numColumns) {
      const values = tableRows.slice(row - 1, row - 1 + numRows)
        .map(line => line.slice(column - 1, column - 1 + numColumns));
      return {
        getDisplayValues: () => values.map(line => line.map(value =>
          value === null || value === undefined ? '' : String(value)
        )),
        getValues: () => values.map(line => line.slice())
      };
    }
  };
}

function spreadsheetFromManifest(manifest, id, data, options) {
  const specs = manifest.tabs.map(tab => ({
    name: tab.name,
    headers: tab.headers.slice(),
    rows: (data && data[tab.name]) || []
  }));
  if (options && options.extraTab) specs.push({
    name: options.extraTab, headers: ['Unexpected_ID'], rows: []
  });
  if (options && options.badHeader) {
    const target = specs.find(tab => tab.name === options.badHeader.tab);
    target.headers[options.badHeader.index] = options.badHeader.value;
  }
  const sheets = specs.map(spec => ({
    getName: () => spec.name,
    getLastColumn: () => spec.headers.length,
    getLastRow: () => spec.rows.length + 1,
    getRange(row, column, numRows, numColumns) {
      const body = [spec.headers].concat(spec.rows.map(record =>
        spec.headers.map(header => record[header] === undefined ? '' : record[header])
      ));
      const values = body.slice(row - 1, row - 1 + numRows)
        .map(line => line.slice(column - 1, column - 1 + numColumns));
      return {
        getDisplayValues: () => values.map(line => line.map(value =>
          value === null || value === undefined ? '' : String(value)
        )),
        getValues: () => values.map(line => line.slice())
      };
    }
  }));
  return {
    getId: () => id,
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
}

function defaultCentralData(sandbox, options) {
  const tokenHash = sandbox.hashPmsAuthBearerToken_(TOKEN);
  const user = {
    User_ID: 'USR-001',
    Email: 'pm@example.com',
    Full_Name: 'Project Manager',
    Position: 'PM',
    Department: 'Delivery',
    Role_Name: 'Project Manager',
    Is_Active: 'TRUE'
  };
  const session = {
    Session_ID: 'SES-0001',
    Token_Hash: tokenHash,
    User_ID: 'USR-001',
    Username: '',
    Identity_Email: 'pm@example.com',
    Auth_Method: 'GOOGLE_OAUTH',
    Created_At: '2026-12-26T00:00:00.000Z',
    Expires_At: '2099-12-31T23:59:59.000Z',
    Revoked_At: ''
  };
  const assignments = options && options.assignments !== undefined ? options.assignments : [{
    Assignment_ID: 'ASG-0001',
    Project_ID: PROJECT_ID,
    User_ID: 'USR-001',
    User_Email: 'pm@example.com',
    Assignment_Status: 'Active',
    Is_Active: 'FALSE'
  }];
  const journal = options && options.journal !== undefined ? options.journal : [
    { Journal_Entry_ID: 'JRN-0001', Operation_ID: 'OP-001', Step_Sequence: 1,
      Request_Key: 'REQ-001', Request_Fingerprint: 'FINGERPRINT-001',
      Operation_Type: 'PROJECT_PROVISION', Project_ID: PROJECT_ID,
      Step_Name: 'CENTRAL_RESERVATION_STARTED', Completed_At: '2026-12-26T12:00:00.000Z' },
    { Journal_Entry_ID: 'JRN-0002', Operation_ID: 'OP-001', Step_Sequence: 2,
      Request_Key: 'REQ-001', Request_Fingerprint: 'FINGERPRINT-001',
      Operation_Type: 'PROJECT_PROVISION', Project_ID: PROJECT_ID,
      Project_Database_ID: 'PDB-001', Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
      Step_Name: 'REGISTRY_ACTIVATED', Completed_At: '2026-12-26T12:01:00.000Z' },
    { Journal_Entry_ID: 'JRN-0003', Operation_ID: 'OP-001', Step_Sequence: 3,
      Request_Key: 'REQ-001', Request_Fingerprint: 'FINGERPRINT-001',
      Operation_Type: 'PROJECT_PROVISION', Project_ID: PROJECT_ID,
      Project_Database_ID: 'PDB-001', Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
      Step_Name: 'PROVISIONING_SUCCEEDED', Completed_At: '2026-12-26T12:02:00.000Z' }
  ];
  const registry = options && options.registry !== undefined ? options.registry : [{
    Project_ID: PROJECT_ID,
    Project_Database_ID: 'PDB-001',
    Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
    Lifecycle_State: 'ACTIVE',
    Schema_Family: 'V9',
    Schema_Contract_Version: 'PMS_PROJECT_V2',
    Schema_Manifest_Hash: sandbox.getPmsDatabaseRoleManifest_('PROJECT').manifestHash,
    Verification_Status: 'VERIFIED',
    Last_Verified_At: '2026-12-26T12:03:00.000Z',
    Provisioning_Operation_ID: 'OP-001',
    Last_Operation_ID: 'OP-002',
    Last_Operation_Status: 'SUCCEEDED'
  }];
  return {
    Projects: options && options.projects !== undefined ? options.projects : [{ Project_ID: PROJECT_ID, Is_Archived: 'FALSE' }],
    Users: options && options.users !== undefined ? options.users : [user],
    Auth_Sessions: options && options.sessions !== undefined ? options.sessions : [session],
    Role_Permissions: options && options.permissions !== undefined ? options.permissions : [],
    Project_Assignments: assignments,
    Project_Database_Registry: registry,
    Database_Operation_Journal: journal
  };
}

function loadSystem(options) {
  const opts = options || {};
  const propertyValues = {
    PMS_CENTRAL_SPREADSHEET_ID: Object.prototype.hasOwnProperty.call(opts, 'centralId') ? opts.centralId : CENTRAL_ID,
    PM_ADMIN_EMAILS: JSON.stringify(['admin@example.com'])
  };
  let centralSpreadsheet = null;
  let projectSpreadsheet = null;
  const openCalls = [];
  const properties = {
    getProperty: name => propertyValues[name] === undefined ? null : propertyValues[name],
    setProperty: (name, value) => { propertyValues[name] = value; }
  };
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      },
      base64EncodeWebSafe(value) {
        const bytes = Array.from(value || []).map(byte => byte < 0 ? byte + 256 : byte);
        return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
      }
    },
    PropertiesService: { getScriptProperties: () => properties },
    Session: { getActiveUser: () => ({ getEmail: () => opts.activeEmail || '' }) },
    SpreadsheetApp: {
      openById(id) {
        openCalls.push(id);
        if (id === CENTRAL_ID) {
          if (opts.centralUnavailable) throw new Error('CENTRAL unavailable');
          return centralSpreadsheet;
        }
        if (id === PROJECT_SPREADSHEET_ID) {
          if (opts.projectUnavailable) throw new Error('PROJECT unavailable');
          return projectSpreadsheet;
        }
        throw new Error('Unexpected spreadsheet ID: ' + id);
      }
    },
    Logger: { log() {} }
  };
  vm.createContext(sandbox);
  [
    ['DatabaseSchema.gs', schemaSource],
    ['MultiDatabaseManifest.gs', manifestSource],
    ['Security.gs', securitySource],
    ['MultiDatabaseContext.gs', contextSource],
    ['MultiDatabaseAuthorization.gs', authorizationSource]
  ].forEach(([name, source]) => new vm.Script(source, { filename: name }).runInContext(sandbox));

  const centralManifest = sandbox.getPmsDatabaseRoleManifest_('CENTRAL');
  const projectManifest = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const centralData = defaultCentralData(sandbox, opts);
  centralSpreadsheet = spreadsheetFromManifest(
    centralManifest, CENTRAL_ID, centralData, opts.centralSchemaOptions
  );
  const projectMetadata = {
    Project_ID: PROJECT_ID,
    Project_Database_ID: 'PDB-001',
    Schema_Family: 'V9',
    Schema_Contract_Version: 'PMS_PROJECT_V2',
    Schema_Manifest_Hash: projectManifest.manifestHash,
    Initializer_Version: 'MDB07-TEST',
    Initialized_At: '2026-12-26T12:00:00.000Z',
    Initialized_By: 'deployer@example.com',
    Created_At: '2026-12-26T11:59:00.000Z',
    Created_By: 'pm@example.com'
  };
  const projectData = { Project_Database_Metadata: [projectMetadata] };
  projectSpreadsheet = spreadsheetFromManifest(
    projectManifest, PROJECT_SPREADSHEET_ID, projectData, opts.projectSchemaOptions
  );
  const centralContext = sandbox.resolveCentralDatabaseContext_();
  openCalls.length = 0;
  return { sandbox, centralContext, openCalls, centralSpreadsheet, projectSpreadsheet };
}

function authenticate(system, token) {
  return system.sandbox.getPmsCentralAuthenticatedUserContext_(
    system.centralContext, { token: token === undefined ? TOKEN : token }
  );
}

test('central authentication resolves token, role permissions and canonical assignment status', () => {
  const system = loadSystem();
  const user = authenticate(system);
  assert.equal(user.authenticated, true);
  assert.equal(user.user.userId, 'USR-001');
  assert.equal(user.role, 'Project Manager');
  assert.deepEqual(Array.from(user.assignedProjectIds), [PROJECT_ID]);
  assert.equal(system.openCalls.length, 0);
});


test('new resolver reuses the legacy bearer-token hash and canonical User_ID assignment precedence', () => {
  const system = loadSystem();
  assert.equal(system.sandbox.hashPmsAuthBearerToken_(TOKEN), system.sandbox.hashToken_(TOKEN));

  const conflictingId = loadSystem({ assignments: [{
    Assignment_ID: 'ASG-CONFLICT',
    Project_ID: PROJECT_ID,
    User_ID: 'USR-OTHER',
    User_Email: 'pm@example.com',
    Assignment_Status: 'Active',
    Is_Active: 'TRUE'
  }] });
  const conflictingUser = authenticate(conflictingId);
  assert.throws(() => conflictingId.sandbox.resolveProjectDatabaseContext_(
    conflictingId.centralContext, conflictingUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_ASSIGNMENT_DENIED/);
  assert.equal(conflictingId.openCalls.length, 0);

  const legacyEmailOnly = loadSystem({ assignments: [{
    Assignment_ID: 'ASG-LEGACY',
    Project_ID: PROJECT_ID,
    User_ID: '',
    User_Email: 'PM@EXAMPLE.COM',
    Assignment_Status: 'Active',
    Is_Active: 'FALSE'
  }] });
  const legacyUser = authenticate(legacyEmailOnly);
  const project = legacyEmailOnly.sandbox.resolveProjectDatabaseContext_(
    legacyEmailOnly.centralContext, legacyUser, PROJECT_ID, 'WBS_Schedule', 'view'
  );
  assert.equal(project.projectId, PROJECT_ID);
  assert.deepEqual(legacyEmailOnly.openCalls, [PROJECT_SPREADSHEET_ID]);
});

test('assignment source failure is not converted into an empty assignment list', () => {
  const system = loadSystem();
  const sheet = system.centralSpreadsheet.getSheetByName('Project_Assignments');
  sheet.getRange = () => { throw new Error('assignment store unavailable'); };
  assert.throws(() => authenticate(system), /CENTRAL_ASSIGNMENT_SOURCE_UNAVAILABLE/);
});

test('module permission denial happens before registry read and PROJECT open', () => {
  const system = loadSystem({
    permissions: [{
      Permission_ID: 'PRM-0001', Role_Name: 'Project Manager',
      Module_Name: 'WBS_Schedule', Can_View: 'FALSE'
    }]
  });
  const user = authenticate(system);
  system.centralSpreadsheet.getSheetByName('Project_Database_Registry').getRange = () => {
    throw new Error('registry must not be read before authorization');
  };
  assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_MODULE_ACTION_DENIED/);
  assert.equal(system.openCalls.length, 0);
});

test('non-admin without canonical active assignment is denied before registry and PROJECT open', () => {
  const system = loadSystem({ assignments: [{
    Assignment_ID: 'ASG-0001', Project_ID: PROJECT_ID, User_ID: 'USR-001',
    User_Email: 'pm@example.com', Assignment_Status: 'Inactive', Is_Active: 'TRUE'
  }] });
  const user = authenticate(system);
  system.centralSpreadsheet.getSheetByName('Project_Database_Registry').getRange = () => {
    throw new Error('registry must not be read before assignment authorization');
  };
  assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_ASSIGNMENT_DENIED/);
  assert.equal(system.openCalls.length, 0);
});

test('duplicate registry bindings block before any PROJECT open', () => {
  const system = loadSystem({ registry: [
    defaultRegistry(systemPlaceholderManifest(), 'PRJ-001'),
    defaultRegistry(systemPlaceholderManifest(), 'PRJ-001')
  ] });
  const user = authenticate(system);
  assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_REGISTRY_MISSING_OR_DUPLICATE/);
  assert.equal(system.openCalls.length, 0);
});

function systemPlaceholderManifest() {
  return { manifestHash: '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51' };
}
function defaultRegistry(manifest, id) {
  return {
    Project_ID: id,
    Project_Database_ID: 'PDB-001',
    Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
    Lifecycle_State: 'ACTIVE',
    Schema_Family: 'V9',
    Schema_Contract_Version: 'PMS_PROJECT_V2',
    Schema_Manifest_Hash: manifest.manifestHash,
    Verification_Status: 'VERIFIED',
    Last_Verified_At: '2026-12-26T12:03:00.000Z',
    Provisioning_Operation_ID: 'OP-001',
    Last_Operation_ID: 'OP-002',
    Last_Operation_Status: 'SUCCEEDED'
  };
}


test('registry collisions on database ID or Spreadsheet_ID and missing CENTRAL Project records block before open', () => {
  const duplicateDatabase = loadSystem({
    registry: [
      defaultRegistry(systemPlaceholderManifest(), PROJECT_ID),
      defaultRegistry(systemPlaceholderManifest(), 'PRJ-OTHER')
    ]
  });
  const duplicateDatabaseUser = authenticate(duplicateDatabase);
  assert.throws(() => duplicateDatabase.sandbox.resolveProjectDatabaseContext_(
    duplicateDatabase.centralContext, duplicateDatabaseUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_REGISTRY_DATABASE_ID_COLLISION/);
  assert.equal(duplicateDatabase.openCalls.length, 0);

  const duplicateSpreadsheet = loadSystem({
    registry: [
      defaultRegistry(systemPlaceholderManifest(), PROJECT_ID),
      Object.assign(defaultRegistry(systemPlaceholderManifest(), 'PRJ-OTHER'), {
        Project_Database_ID: 'PDB-OTHER'
      })
    ]
  });
  const duplicateSpreadsheetUser = authenticate(duplicateSpreadsheet);
  assert.throws(() => duplicateSpreadsheet.sandbox.resolveProjectDatabaseContext_(
    duplicateSpreadsheet.centralContext, duplicateSpreadsheetUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_REGISTRY_SPREADSHEET_ID_COLLISION/);
  assert.equal(duplicateSpreadsheet.openCalls.length, 0);

  const missingProject = loadSystem({ projects: [] });
  const missingProjectUser = authenticate(missingProject);
  assert.throws(() => missingProject.sandbox.resolveProjectDatabaseContext_(
    missingProject.centralContext, missingProjectUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /CENTRAL_PROJECT_MISSING_OR_DUPLICATE/);
  assert.equal(missingProject.openCalls.length, 0);
});


test('duplicate provisioning operation binding blocks before PROJECT open', () => {
  const system = loadSystem({
    registry: [
      defaultRegistry(systemPlaceholderManifest(), PROJECT_ID),
      Object.assign(defaultRegistry(systemPlaceholderManifest(), 'PRJ-OTHER'), {
        Project_Database_ID: 'PDB-OTHER',
        Spreadsheet_ID: 'PROJECT_OTHER_1234567890abcdefghijklmnop'
      })
    ]
  });
  const user = authenticate(system);
  assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_REGISTRY_PROVISIONING_OPERATION_COLLISION/);
  assert.equal(system.openCalls.length, 0);
});

test('non-ACTIVE, stale-verification-state and incompatible registry entries block before PROJECT open', () => {
  const cases = [
    [{ Lifecycle_State: 'SUSPENDED' }, /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/],
    [{ Lifecycle_State: 'ACTIVE', Verification_Status: 'PENDING' }, /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/],
    [{ Lifecycle_State: 'ACTIVE', Last_Operation_Status: 'ACTIVATING' }, /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/],
    [{ Schema_Manifest_Hash: 'wrong' }, /PROJECT_REGISTRY_SCHEMA_BINDING_MISMATCH/],
    [{ Last_Verified_At: '' }, /PROJECT_REGISTRY_VERIFICATION_TIMESTAMP_INVALID/]
  ];
  for (const [patch, error] of cases) {
    const system = loadSystem({ registry: [Object.assign(defaultRegistry(systemPlaceholderManifest(), PROJECT_ID), patch)] });
    const user = authenticate(system);
    assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
      system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
    ), error);
    assert.equal(system.openCalls.length, 0);
  }
});

test('missing terminal provisioning evidence or conflicting fingerprint blocks before PROJECT open', () => {
  const missing = loadSystem({ journal: [] });
  const missingUser = authenticate(missing);
  assert.throws(() => missing.sandbox.resolveProjectDatabaseContext_(
    missing.centralContext, missingUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_PROVISIONING_JOURNAL_MISSING/);
  assert.equal(missing.openCalls.length, 0);

  const conflicting = loadSystem({
    journal: defaultCentralDataPlaceholderJournal().map((row, index) =>
      Object.assign({}, row, index === 1 ? { Request_Fingerprint: 'DIFFERENT' } : {})
    )
  });
  const conflictingUser = authenticate(conflicting);
  assert.throws(() => conflicting.sandbox.resolveProjectDatabaseContext_(
    conflicting.centralContext, conflictingUser, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_PROVISIONING_JOURNAL_FINGERPRINT_CONFLICT/);
  assert.equal(conflicting.openCalls.length, 0);
});

function defaultCentralDataPlaceholderJournal() {
  return [
    { Operation_ID: 'OP-001', Operation_Type: 'PROJECT_PROVISION', Step_Sequence: 1, Request_Key: 'REQ-001',
      Request_Fingerprint: 'FINGERPRINT-001', Project_ID: PROJECT_ID,
      Step_Name: 'CENTRAL_RESERVATION_STARTED' },
    { Operation_ID: 'OP-001', Operation_Type: 'PROJECT_PROVISION', Step_Sequence: 2, Request_Key: 'REQ-001',
      Request_Fingerprint: 'FINGERPRINT-001', Project_ID: PROJECT_ID,
      Project_Database_ID: 'PDB-001', Spreadsheet_ID: PROJECT_SPREADSHEET_ID, Step_Name: 'REGISTRY_ACTIVATED' },
    { Operation_ID: 'OP-001', Operation_Type: 'PROJECT_PROVISION', Step_Sequence: 3, Request_Key: 'REQ-001',
      Request_Fingerprint: 'FINGERPRINT-001', Project_ID: PROJECT_ID,
      Project_Database_ID: 'PDB-001', Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
      Step_Name: 'PROVISIONING_SUCCEEDED', Completed_At: '2026-12-26T12:02:00.000Z' }
  ];
}

test('Administrator may use established global access policy but cannot bypass registry lifecycle', () => {
  const adminUser = {
    User_ID: 'USR-ADMIN', Email: 'admin@example.com', Full_Name: 'Admin',
    Position: 'Admin', Department: 'PMO', Role_Name: 'Administrator', Is_Active: 'TRUE'
  };
  const adminSession = {
    Session_ID: 'SES-ADMIN', Token_Hash: crypto.createHash('sha256').update('admin-token', 'utf8').digest('base64').replace(/\+/g, '-').replace(/\//g, '_'), User_ID: 'USR-ADMIN',
    Username: '', Identity_Email: 'admin@example.com', Auth_Method: 'GOOGLE_OAUTH',
    Created_At: '2026-12-26T00:00:00.000Z', Expires_At: '2099-12-31T23:59:59.000Z', Revoked_At: ''
  };
  const active = loadSystem({
    users: [adminUser], sessions: [adminSession], assignments: []
  });
  const admin = active.sandbox.getPmsCentralAuthenticatedUserContext_(active.centralContext, {
    token: 'admin-token'
  });
  assert.equal(admin.isAdmin, true);
  const project = active.sandbox.resolveProjectDatabaseContext_(
    active.centralContext, admin, PROJECT_ID, 'WBS_Schedule', 'view'
  );
  assert.equal(project.projectId, PROJECT_ID);
  assert.deepEqual(active.openCalls, [PROJECT_SPREADSHEET_ID]);

  const suspended = loadSystem({
    users: [adminUser], sessions: [adminSession], assignments: [],
    registry: [Object.assign(defaultRegistry(systemPlaceholderManifest(), PROJECT_ID), { Lifecycle_State: 'SUSPENDED' })]
  });
  const suspendedAdmin = suspended.sandbox.getPmsCentralAuthenticatedUserContext_(suspended.centralContext, {
    token: 'admin-token'
  });
  assert.throws(() => suspended.sandbox.resolveProjectDatabaseContext_(
    suspended.centralContext, suspendedAdmin, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/);
  assert.equal(suspended.openCalls.length, 0);
});

test('successful resolution opens exactly the central registry-selected Spreadsheet_ID and verifies local metadata', () => {
  const system = loadSystem();
  const user = authenticate(system);
  const project = system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view', 'ATTACKER_SPREADSHEET_ID'
  );
  assert.equal(project.kind, 'PROJECT');
  assert.equal(project.projectId, PROJECT_ID);
  assert.equal(project.projectDatabaseId, 'PDB-001');
  assert.equal(project.spreadsheetId, PROJECT_SPREADSHEET_ID);
  assert.equal(project.operationId, 'OP-001');
  assert.deepEqual(system.openCalls, [PROJECT_SPREADSHEET_ID]);
});

test('wrong local metadata or physical project schema fails after opening only the registry-bound file', () => {
  const system = loadSystem();
  const user = authenticate(system);
  const metadataSheet = system.projectSpreadsheet.getSheetByName('Project_Database_Metadata');
  metadataSheet.getRange = () => ({
    getDisplayValues: () => [['Project_ID','Project_Database_ID','Schema_Family','Schema_Contract_Version','Schema_Manifest_Hash','Initializer_Version','Initialized_At','Initialized_By','Created_At','Created_By']],
    getValues: () => [['PRJ-001','PDB-OTHER','V9','PMS_PROJECT_V2','984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51','','','','','']]
  });
  assert.throws(() => system.sandbox.resolveProjectDatabaseContext_(
    system.centralContext, user, PROJECT_ID, 'WBS_Schedule', 'view'
  ), /PROJECT_METADATA_BINDING_MISMATCH/);
  assert.deepEqual(system.openCalls, [PROJECT_SPREADSHEET_ID]);
});


test('legacy current-user view is centrally authenticated and exposes no private workbook handle or bearer token', () => {
  const system = loadSystem();
  system.sandbox.apiGetProjectEmployeeDirectory = function() {
    const user = system.sandbox.getCurrentUserContext_();
    const requestContext = system.sandbox.getPmsCurrentCentralRequestContext_();
    return {
      authenticated: user.authenticated,
      userId: user.user.userId,
      centralKind: requestContext.centralContext.kind,
      privateContextEnumerableKeys: Object.keys(requestContext),
      privateContextJson: JSON.stringify(requestContext),
      publicUserJson: JSON.stringify(user)
    };
  };
  const result = system.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN);
  assert.equal(result.authenticated, true);
  assert.equal(result.userId, 'USR-001');
  assert.equal(result.centralKind, 'CENTRAL');
  assert.deepEqual(result.privateContextEnumerableKeys, []);
  assert.equal(result.privateContextJson, '{}');
  assert.equal(result.publicUserJson.includes(TOKEN), false);
  assert.deepEqual(system.openCalls, [CENTRAL_ID]);
  assert.equal(system.sandbox.getPmsCurrentCentralRequestContext_(), null);
});


test('central current-user authentication rejects duplicate bearer Token_Hash records', () => {
  const seed = loadSystem();
  const sessions = seed.sandbox.getPmsContextTableRecords_(seed.centralContext, 'Auth_Sessions');
  const duplicate = loadSystem({ sessions: sessions.concat([Object.assign({}, sessions[0])]) });
  duplicate.sandbox.apiGetProjectEmployeeDirectory = () => {
    throw new Error('AUTHENTICATED_ENDPOINT_MUST_NOT_RUN');
  };
  assert.throws(
    () => duplicate.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN),
    /session has expired or is invalid/i
  );
  assert.equal(duplicate.sandbox.getPmsCurrentCentralRequestContext_(), null);
  assert.deepEqual(duplicate.openCalls, [CENTRAL_ID]);
});


test('central current-user authentication fails closed when Project_Assignments is unavailable', () => {
  const system = loadSystem();
  system.centralSpreadsheet.getSheetByName('Project_Assignments').getRange = () => {
    throw new Error('assignment source unavailable');
  };
  system.sandbox.apiGetProjectEmployeeDirectory = () => {
    throw new Error('AUTHENTICATED_ENDPOINT_MUST_NOT_RUN');
  };
  assert.throws(
    () => system.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN),
    /Authentication could not be verified/i
  );
  assert.equal(system.sandbox.getPmsCurrentCentralRequestContext_(), null);
  assert.deepEqual(system.openCalls, [CENTRAL_ID]);
});


test('current-user central authentication is cached once per bearer-token request', () => {
  const system = loadSystem();
  system.sandbox.apiGetProjectEmployeeDirectory = function() {
    const first = system.sandbox.getCurrentUserContext_();
    const second = system.sandbox.getCurrentUserContext_();
    const context = system.sandbox.getPmsCurrentCentralRequestContext_();
    return {
      firstAuthenticated: first.authenticated,
      secondAuthenticated: second.authenticated,
      firstUserId: first.user.userId,
      secondUserId: second.user.userId,
      privateUserId: context.authenticatedUserContext.user.userId
    };
  };
  const result = system.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN);
  assert.equal(result.firstAuthenticated, true);
  assert.equal(result.secondAuthenticated, true);
  assert.equal(result.firstUserId, 'USR-001');
  assert.equal(result.secondUserId, 'USR-001');
  assert.equal(result.privateUserId, 'USR-001');
  assert.deepEqual(system.openCalls, [CENTRAL_ID]);
});


test('apiDispatch creates one central request context and clears token/cache/context after success', () => {
  const system = loadSystem();
  assert.ok(system.sandbox.PMS_API_ALLOWLIST_.includes('apiGetProjectEmployeeDirectory'));
  system.sandbox.apiGetProjectEmployeeDirectory = function(projectId) {
    const current = system.sandbox.getCurrentUserContext_();
    const privateContext = system.sandbox.getPmsCurrentCentralRequestContext_();
    return {
      success: true,
      projectId: projectId,
      userId: current.user.userId,
      centralId: privateContext.centralContext.spreadsheetId
    };
  };

  const result = system.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN);
  assert.deepEqual(result, {
    success: true, projectId: PROJECT_ID, userId: 'USR-001', centralId: CENTRAL_ID
  });
  assert.deepEqual(system.openCalls, [CENTRAL_ID]);
  assert.equal(system.sandbox.AUTH_CALL_TOKEN_, '');
  assert.equal(system.sandbox.AUTH_CONTEXT_CACHE_, null);
  assert.equal(system.sandbox.getPmsCurrentCentralRequestContext_(), null);
});

test('apiDispatch clears private central request context after endpoint exceptions', () => {
  const system = loadSystem();
  system.sandbox.apiGetProjectEmployeeDirectory = function() {
    assert.ok(system.sandbox.getPmsCurrentCentralRequestContext_());
    throw new Error('SIMULATED_ENDPOINT_FAILURE');
  };

  assert.throws(
    () => system.sandbox.apiDispatch('apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN),
    /SIMULATED_ENDPOINT_FAILURE/
  );
  assert.equal(system.sandbox.AUTH_CALL_TOKEN_, '');
  assert.equal(system.sandbox.AUTH_CONTEXT_CACHE_, null);
  assert.equal(system.sandbox.getPmsCurrentCentralRequestContext_(), null);
});


test('trusted CENTRAL page access helper allows assigned role pages and rejects unavailable or denied pages', () => {
  const system = loadSystem();
  const user = authenticate(system);
  assert.equal(system.sandbox.assertPmsPageAccess_(user, 'Project_Register'), user);
  assert.throws(
    () => system.sandbox.assertPmsPageAccess_(user, 'Users_Permissions'),
    /CENTRAL_PAGE_ACCESS_DENIED/
  );
  assert.throws(
    () => system.sandbox.assertPmsPageAccess_({ authenticated: true, pageAccess: { Project_Register: true } }, 'Project_Register'),
    /CENTRAL_AUTH_CONTEXT_UNTRUSTED/
  );
});


test('context-bound endpoint reuses apiDispatch CENTRAL principal without a duplicate workbook resolution', () => {
  const system = loadSystem();
  system.sandbox.apiGetProjectEmployeeDirectory = function(projectId) {
    const dispatcherContext = system.sandbox.getPmsCurrentCentralRequestContext_();
    const endpointContext = system.sandbox.getOrCreatePmsCentralRequestContext_();
    return {
      projectId: projectId,
      sameContext: endpointContext === dispatcherContext,
      userId: endpointContext.authenticatedUserContext.user.userId,
      centralId: endpointContext.centralContext.spreadsheetId
    };
  };

  const result = system.sandbox.apiDispatch(
    'apiGetProjectEmployeeDirectory', [PROJECT_ID], TOKEN
  );
  assert.deepEqual(result, {
    projectId: PROJECT_ID,
    sameContext: true,
    userId: 'USR-001',
    centralId: CENTRAL_ID
  });
  assert.deepEqual(system.openCalls, [CENTRAL_ID]);
  assert.equal(system.sandbox.getPmsCurrentCentralRequestContext_(), null);
  assert.equal(system.sandbox.AUTH_CALL_TOKEN_, '');
  assert.equal(system.sandbox.AUTH_CONTEXT_CACHE_, null);
});
