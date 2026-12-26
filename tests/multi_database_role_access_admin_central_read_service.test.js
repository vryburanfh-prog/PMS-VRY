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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetRoleAccessAdminData');

function createEndpointHarness(options) {
  const opts = options || {};
  const calls = [];
  const centralContext = Object.freeze({ kind: 'CENTRAL', testOnly: true });
  const ctx = {
    isAdmin: opts.isAdmin === true,
    isGlobalViewer: opts.isGlobalViewer === true,
    role: opts.role || (opts.isAdmin ? 'Administrator' : 'Project Manager'),
    email: 'user@example.com',
    userEmail: 'user@example.com',
    userRole: opts.role || (opts.isAdmin ? 'Administrator' : 'Project Manager')
  };
  const rows = {
    Role_Permissions: [{ Role_Name: 'Project Manager', Module: 'Projects', View: true }],
    Users: [{
      User_ID: 'USR-A', Email: 'a@example.com', Full_Name: 'User A',
      Password_Hash: 'SECRET', Auth_Token: 'SECRET', Department: 'Delivery'
    }]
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
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'isPhase12AdminCtx_', 'resolvePhase12TabName_',
    endpointSource + '\nreturn apiGetRoleAccessAdminData;'
  )(
    host,
    { TABS: { ROLE_PERMISSIONS: 'Role_Permissions', USERS: 'Users' } },
    (moduleName, action, projectId) => {
      calls.push({ step: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw opts.permissionError;
      assert.equal(moduleName, 'Projects');
      assert.equal(action, 'view');
      return ctx;
    },
    value => value.isGlobalViewer || String(value.role || '').toLowerCase() === 'administrator',
    kind => kind === 'roles' ? 'Role_Permissions' : (kind === 'users' ? 'Users' : kind)
  );
  return { endpoint, calls, centralContext };
}

test('Role Access endpoint reads Role_Permissions and Users through the same CENTRAL context', () => {
  const harness = createEndpointHarness({ isAdmin: true });
  const result = harness.endpoint();
  assert.deepEqual(harness.calls.filter(call => call.step === 'read').map(call => call.tableName), [
    'Role_Permissions', 'Users'
  ]);
  assert.equal(harness.calls.filter(call => call.step === 'read').every(call => call.context === harness.centralContext), true);
  assert.equal(result.isAdmin, true);
  assert.equal(result.rolePermissions.length, 1);
  assert.equal(result.userAssignments.length, 1);
});

test('non-Administrator users retain empty privileged arrays and safe current-user metadata', () => {
  const result = createEndpointHarness({ isAdmin: false }).endpoint();
  assert.equal(result.isAdmin, false);
  assert.deepEqual(result.rolePermissions, []);
  assert.deepEqual(result.userAssignments, []);
  assert.equal(result.currentUser, 'user@example.com');
});

test('Administrator user rows continue to omit password, secret, token and hash fields', () => {
  const result = createEndpointHarness({ isAdmin: true }).endpoint();
  const user = result.userAssignments[0];
  assert.equal(user.Password_Hash, undefined);
  assert.equal(user.Auth_Token, undefined);
  assert.equal(user.Full_Name, 'User A');
});

test('Projects.view denial occurs before CENTRAL context creation or table reads', () => {
  const harness = createEndpointHarness({ permissionError: new Error('PROJECTS_VIEW_DENIED') });
  assert.throws(() => harness.endpoint(), /PROJECTS_VIEW_DENIED/);
  assert.equal(harness.calls.some(call => call.step === 'central-context' || call.step === 'read'), false);
});

test('CENTRAL table read failures propagate without a legacy fallback', () => {
  const harness = createEndpointHarness({ isAdmin: true, readError: 'Users' });
  assert.throws(() => harness.endpoint(), /CENTRAL_READ_FAILED:Users/);
  assert.doesNotMatch(endpointSource, /safePhase12Rows_|getTableRecords_|getCachedTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
});

test('optional Project_ID remains a permission scope and cannot select storage', () => {
  const harness = createEndpointHarness({ isAdmin: true });
  const result = harness.endpoint('PRJ-A');
  const permission = harness.calls.find(call => call.step === 'permission');
  assert.equal(permission.projectId, 'PRJ-A');
  assert.equal(result.success, true);
  assert.equal(harness.calls.some(call => call.step === 'read' && call.context !== harness.centralContext), false);
});
