'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const codeSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractTopLevelFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetUsersList');

function createEndpointHarness(options) {
  const opts = options || {};
  const calls = [];
  const centralContext = Object.freeze({ kind: 'CENTRAL', testOnly: true });
  const actor = { user: { email: 'admin@example.com' } };
  const rows = {
    Auth_Credentials: [
      { User_ID: 'USR-A', Is_Active: true },
      { User_ID: 'USR-B', Is_Active: 'FALSE' }
    ],
    Project_Assignments: [
      { User_ID: 'USR-A', Project_ID: 'PRJ-A', Assignment_Status: 'Active' },
      { User_ID: 'USR-A', Project_ID: 'PRJ-A', Assignment_Status: 'Active' },
      { User_ID: 'USR-A', Project_ID: 'PRJ-B', Assignment_Status: 'Inactive' },
      { User_ID: 'USR-B', Project_ID: 'PRJ-B', Assignment_Status: 'Active' },
      { User_ID: '', Project_ID: 'PRJ-C', Assignment_Status: 'Active' }
    ],
    Users: [
      { User_ID: 'USR-A', Email: 'a@example.com', Full_Name: 'User A', Role_Name: 'Project Manager', Position: 'PM', Department: 'Delivery', Department_Or_Team: 'Team A', Is_Active: true, Created_At: '2026-01-01', Updated_At: '2026-12-01', Password_Hash: 'DO_NOT_RETURN' },
      { User_ID: 'USR-B', Email: 'b@example.com', Full_Name: 'User B', Role_Name: 'Member', Position: 'Engineer', Department: 'Ops', Department_Or_Team: 'Team B', Is_Active: true, Created_At: '2026-02-01', Updated_At: '2026-12-02', Secret_Token: 'DO_NOT_RETURN' }
    ]
  };

  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ step: 'central-context' });
      if (opts.contextError) throw opts.contextError;
      return { centralContext };
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'read', context, tableName });
      assert.equal(context, centralContext);
      if (opts.readError === tableName) throw new Error('CENTRAL_READ_FAILED:' + tableName);
      return rows[tableName] || [];
    }
  };

  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'isTruthySheetFlag_', 'isProjectAssignmentActive_',
    endpointSource + '\nreturn apiGetUsersList;'
  )(
    host,
    { TABS: { AUTH_CREDENTIALS: 'Auth_Credentials', PROJECT_ASSIGNMENTS: 'Project_Assignments', USERS: 'Users' } },
    (moduleName, action, projectId) => {
      calls.push({ step: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw opts.permissionError;
      assert.equal(moduleName, 'Users_Admin');
      assert.equal(action, 'view');
      assert.equal(projectId, null);
      return actor;
    },
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assignment => {
      const status = String(assignment.Assignment_Status || '').trim().toLowerCase();
      return status ? status === 'active' : true;
    }
  );

  return { endpoint, calls, rows, centralContext };
}

test('User Administration reads all three source tables through the same CENTRAL context', () => {
  const harness = createEndpointHarness();
  const result = harness.endpoint();
  assert.deepEqual(harness.calls.filter(call => call.step === 'read').map(call => call.tableName), [
    'Auth_Credentials', 'Project_Assignments', 'Users'
  ]);
  assert.equal(harness.calls.filter(call => call.step === 'read').every(call => call.context === harness.centralContext), true);
  assert.equal(result.success, true);
  assert.equal(result.actor, 'admin@example.com');
});

test('Users_Admin.view denial occurs before any CENTRAL table read', () => {
  const harness = createEndpointHarness({ permissionError: new Error('USERS_ADMIN_DENIED') });
  assert.throws(() => harness.endpoint(), /USERS_ADMIN_DENIED/);
  assert.equal(harness.calls.some(call => call.step === 'read'), false);
  assert.equal(harness.calls.some(call => call.step === 'central-context'), false);
});

test('active assignments are grouped by User_ID and duplicate Project_ID values are removed', () => {
  const harness = createEndpointHarness();
  const result = harness.endpoint();
  const userA = result.users.find(user => user.User_ID === 'USR-A');
  const userB = result.users.find(user => user.User_ID === 'USR-B');
  assert.deepEqual(userA.Assigned_Project_IDs, ['PRJ-A']);
  assert.deepEqual(userB.Assigned_Project_IDs, ['PRJ-B']);
});

test('password-login availability uses active CENTRAL Auth_Credentials only', () => {
  const result = createEndpointHarness().endpoint();
  assert.equal(result.users.find(user => user.User_ID === 'USR-A').Has_Password_Login, true);
  assert.equal(result.users.find(user => user.User_ID === 'USR-B').Has_Password_Login, false);
});

test('returned user records retain the explicit safe-field projection only', () => {
  const result = createEndpointHarness().endpoint();
  assert.equal(result.users[0].Password_Hash, undefined);
  assert.equal(result.users[1].Secret_Token, undefined);
  assert.equal(result.users[0].Full_Name, 'User A');
});

test('CENTRAL read failures propagate without a generic active-workbook fallback', () => {
  const harness = createEndpointHarness({ readError: 'Project_Assignments' });
  assert.throws(() => harness.endpoint(), /CENTRAL_READ_FAILED:Project_Assignments/);
  assert.doesNotMatch(endpointSource, /getTableRecords_|getCachedTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
});

test('endpoint remains a no-argument list API and caller arguments cannot select storage', () => {
  const harness = createEndpointHarness();
  const result = harness.endpoint('ATTACKER_SPREADSHEET_ID');
  assert.equal(result.success, true);
  assert.equal(harness.calls.some(call => call.step === 'read' && call.context !== harness.centralContext), false);
});
