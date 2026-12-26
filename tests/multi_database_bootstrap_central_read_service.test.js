'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const codeSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractTopLevelFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetBootstrapData');

function createBootstrapHarness(options) {
  const opts = options || {};
  const centralContext = { kind: 'CENTRAL', spreadsheetId: 'CENTRAL-DB-TEST' };
  const reads = [];
  let contextRequests = 0;
  const userContext = opts.userContext || {
    authenticated: true,
    email: 'admin@example.com',
    fullName: 'Admin User',
    role: 'Administrator',
    isAdmin: true,
    isGlobalViewer: true,
    assignedProjectIds: ['PRJ-001'],
    permissions: { Users_Admin: { view: true } },
    pageAccess: { Users_Permissions: true },
    user: { userId: 'USR-001', email: 'admin@example.com', fullName: 'Admin User' }
  };
  const rows = opts.rows || {};
  const globalHost = {
    getOrCreatePmsCentralRequestContext_() {
      contextRequests++;
      return { centralContext, authenticatedUserContext: userContext };
    },
    getPmsContextTableRecords_(context, tableName) {
      assert.equal(context, centralContext, 'every bootstrap table read must use the trusted CENTRAL context');
      reads.push(tableName);
      if (opts.readErrorTable === tableName) {
        throw new Error('CENTRAL_READ_FAILED:' + tableName);
      }
      return (rows[tableName] || []).map(row => Object.assign({}, row));
    }
  };

  const DB_CONFIG = {
    TABS: {
      SYSTEM_SETTINGS: 'System_Settings',
      USERS: 'Users',
      PROJECT_ASSIGNMENTS: 'Project_Assignments',
      AUTH_CREDENTIALS: 'Auth_Credentials'
    }
  };
  const endpoint = new Function(
    'DB_CONFIG',
    'getCurrentUserContext_',
    'isTruthySheetFlag_',
    'globalThis',
    endpointSource + '\nreturn apiGetBootstrapData;'
  )(
    DB_CONFIG,
    () => userContext,
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    globalHost
  );

  return { endpoint, reads, centralContext, getContextRequestCount: () => contextRequests };
}

test('bootstrap reads every CENTRAL-owned display/auth table through one request-scoped CENTRAL context', () => {
  const harness = createBootstrapHarness({
    rows: {
      System_Settings: [
        { Setting_Key: 'enable_financial_module', Setting_Value: 'TRUE' },
        { Setting_Key: 'private_internal_setting', Setting_Value: 'DO_NOT_EXPOSE' }
      ],
      Users: [{
        User_ID: 'USR-001', Email: 'admin@example.com', Full_Name: 'Admin User',
        Position: 'PMO Lead', Department: 'PMO', Department_Or_Team: 'PMO',
        Role_Name: 'Administrator', Role_ID: 'ADMIN', Is_Active: 'TRUE',
        Created_At: '2026-01-01', Updated_At: '2026-12-26',
        Password_Hash: 'SHOULD_NOT_LEAK', Private_Notes: 'SHOULD_NOT_LEAK'
      }],
      Project_Assignments: [
        { User_ID: 'USR-001', Project_ID: 'PRJ-001', Assignment_Status: 'Active', Is_Active: 'TRUE' },
        { User_ID: 'USR-001', Project_ID: 'PRJ-002', Assignment_Status: 'Inactive', Is_Active: 'TRUE' },
        { User_ID: 'USR-002', Project_ID: 'PRJ-003', Assignment_Status: 'Active', Is_Active: 'TRUE' }
      ],
      Auth_Credentials: [
        { User_ID: 'USR-001', Is_Active: 'TRUE', Password_Hash: 'PRIVATE_HASH' },
        { User_ID: 'USR-002', Is_Active: 'FALSE', Password_Hash: 'PRIVATE_HASH_2' }
      ]
    }
  });

  const result = harness.endpoint();
  assert.equal(result.success, true);
  assert.deepEqual(result.settings, { enable_financial_module: 'TRUE' });
  assert.equal(result.scope.isGlobalViewer, true);
  assert.deepEqual(result.scope.assignedProjectIds, ['PRJ-001']);
  assert.deepEqual(result.users, [{
    User_ID: 'USR-001', Email: 'admin@example.com', Full_Name: 'Admin User',
    Position: 'PMO Lead', Department: 'PMO', Department_Or_Team: 'PMO',
    Role_Name: 'Administrator', Role_ID: 'ADMIN', Assigned_Project_IDs: ['PRJ-001'],
    Has_Password_Login: true, Is_Active: 'TRUE',
    Created_At: '2026-01-01', Updated_At: '2026-12-26'
  }]);
  assert.deepEqual(harness.reads, [
    'System_Settings', 'Users', 'Project_Assignments', 'Auth_Credentials'
  ]);
  assert.equal(harness.getContextRequestCount(), 1);
  const serialized = JSON.stringify(result);
  assert.doesNotMatch(serialized, /SHOULD_NOT_LEAK|PRIVATE_HASH|DO_NOT_EXPOSE/);
});

test('Users, assignments and credentials are not read when Users_Admin.view is unavailable', () => {
  const userContext = {
    authenticated: true, role: 'Project Manager', isAdmin: false, isGlobalViewer: false,
    assignedProjectIds: ['PRJ-001'], permissions: { Users_Admin: { view: false } },
    pageAccess: { Project_Register: true }, user: { userId: 'USR-001' }
  };
  const harness = createBootstrapHarness({
    userContext,
    rows: { System_Settings: [{ Setting_Key: 'enable_financial_module', Setting_Value: 'FALSE' }] }
  });

  const result = harness.endpoint();
  assert.equal(result.success, true);
  assert.deepEqual(result.users, []);
  assert.deepEqual(harness.reads, ['System_Settings']);
  assert.equal(harness.getContextRequestCount(), 1);
});

test('unauthenticated bootstrap returns before creating a CENTRAL request context or reading tables', () => {
  const harness = createBootstrapHarness({
    userContext: { authenticated: false, error: 'AUTH_REQUIRED', email: '' }
  });

  const result = harness.endpoint();
  assert.deepEqual(result, { success: false, error: 'AUTH_REQUIRED', email: '' });
  assert.deepEqual(harness.reads, []);
  assert.equal(harness.getContextRequestCount(), 0);
});

test('CENTRAL table read failure propagates and never falls back to a generic workbook reader', () => {
  const harness = createBootstrapHarness({
    readErrorTable: 'Project_Assignments',
    rows: {
      System_Settings: [],
      Users: [{ User_ID: 'USR-001', Is_Active: 'TRUE' }]
    }
  });

  assert.throws(() => harness.endpoint(), /CENTRAL_READ_FAILED:Project_Assignments/);
  assert.deepEqual(harness.reads, ['System_Settings', 'Users', 'Project_Assignments']);
  assert.equal(harness.getContextRequestCount(), 1);
});

test('bootstrap source contains only explicit CENTRAL context reads for its owned tables', () => {
  assert.match(endpointSource, /getOrCreatePmsCentralRequestContext_\(\)\.centralContext/);
  [
    'DB_CONFIG.TABS.SYSTEM_SETTINGS',
    'DB_CONFIG.TABS.USERS',
    'DB_CONFIG.TABS.PROJECT_ASSIGNMENTS',
    'DB_CONFIG.TABS.AUTH_CREDENTIALS'
  ].forEach(constant => assert.ok(endpointSource.includes(constant), constant));
  assert.equal((endpointSource.match(/getPmsContextTableRecords_/g) || []).length, 4);
  assert.doesNotMatch(endpointSource, /getTableRecords_\(|getCachedTableRecords_\(/);
});
