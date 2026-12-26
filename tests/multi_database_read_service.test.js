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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetProjectEmployeeDirectory');

function createEndpointHarness(options) {
  const opts = options || {};
  const calls = [];
  const contexts = opts.contexts || {};
  const rowsByProject = opts.rowsByProject || {};
  const centralContext = { kind: 'CENTRAL', testOnly: true };
  const userContext = { authenticated: true, user: { userId: 'USR-001' } };

  const host = {
    AUTH_CALL_TOKEN_: 'test-bearer-token',
    getOrCreatePmsCentralRequestContext_() {
      const centralContext = this.resolveCentralDatabaseContext_();
      const authenticatedUserContext = this.getPmsCentralAuthenticatedUserContext_(
        centralContext, { token: String(this.AUTH_CALL_TOKEN_ || '') }
      );
      return { centralContext, authenticatedUserContext };
    },
    resolveCentralDatabaseContext_() {
      calls.push({ step: 'central' });
      return centralContext;
    },
    getPmsCentralAuthenticatedUserContext_(central, authOptions) {
      calls.push({ step: 'authenticate', central, token: authOptions.token });
      if (opts.authenticationError) throw opts.authenticationError;
      return userContext;
    },
    resolveProjectDatabaseContext_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'resolve-project', projectId, moduleName, action });
      if (opts.authorizationError) throw opts.authorizationError;
      const context = contexts[projectId];
      if (!context) throw new Error('PROJECT_CONTEXT_NOT_FOUND');
      return context;
    },
    assertPmsDatabaseContext_(context, role) {
      calls.push({ step: 'assert-context', projectId: context.projectId, role });
      assert.equal(context.kind, role);
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'read-project-table', projectId: context.projectId, tableName });
      return rowsByProject[context.projectId] || [];
    }
  };

  const endpoint = new Function('globalThis', endpointSource + '\nreturn apiGetProjectEmployeeDirectory;')(host);
  return { endpoint, calls, host, centralContext, userContext };
}

test('read-only employee directory resolves the project context before reading Team_Workload', () => {
  const harness = createEndpointHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    rowsByProject: {
      'PRJ-A': [
        {
          Assignment_ID: 'ASG-001',
          Employee_ID: 'EMP-001',
          Employee_Name: 'Alex Rivera',
          Position: 'Project Engineer',
          Assigned_Project_ID: 'PRJ-A',
          Assignment_Status: 'Active'
        },
        {
          Assignment_ID: 'ASG-002',
          Employee_ID: 'EMP-002',
          Employee_Name: 'Inactive Person',
          Position: 'Planner',
          Assigned_Project_ID: 'PRJ-A',
          Assignment_Status: 'Inactive'
        },
        {
          Assignment_ID: 'ASG-003',
          Employee_ID: 'EMP-003',
          Employee_Name: 'Other Project Person',
          Position: 'Planner',
          Assigned_Project_ID: 'PRJ-B',
          Assignment_Status: 'Active'
        }
      ]
    }
  });

  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(result, {
    success: true,
    employees: [{ name: 'Alex Rivera', employeeId: 'EMP-001', position: 'Project Engineer' }]
  });
  assert.deepEqual(harness.calls.map(call => call.step), [
    'central', 'authenticate', 'resolve-project', 'assert-context', 'read-project-table'
  ]);
  assert.equal(harness.calls[2].moduleName, 'Team_Workload');
  assert.equal(harness.calls[2].action, 'view');
  assert.equal(harness.calls[4].projectId, 'PRJ-A');
  assert.equal(harness.calls[4].tableName, 'Team_Workload');
});

test('identical local Assignment_ID and Employee_ID values remain isolated across two PROJECT databases', () => {
  const harness = createEndpointHarness({
    contexts: {
      'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' },
      'PRJ-B': { kind: 'PROJECT', projectId: 'PRJ-B' }
    },
    rowsByProject: {
      'PRJ-A': [{
        Assignment_ID: 'ASG-0001',
        Employee_ID: 'EMP-0001',
        Employee_Name: 'Alex Rivera',
        Position: 'Project Engineer',
        Assigned_Project_ID: 'PRJ-A',
        Assignment_Status: 'Active'
      }],
      'PRJ-B': [{
        Assignment_ID: 'ASG-0001',
        Employee_ID: 'EMP-0001',
        Employee_Name: 'Jamie Santos',
        Position: 'Site Supervisor',
        Assigned_Project_ID: 'PRJ-B',
        Assignment_Status: 'Active'
      }]
    }
  });

  const first = harness.endpoint('PRJ-A');
  const second = harness.endpoint('PRJ-B');

  assert.deepEqual(first.employees, [{
    name: 'Alex Rivera', employeeId: 'EMP-0001', position: 'Project Engineer'
  }]);
  assert.deepEqual(second.employees, [{
    name: 'Jamie Santos', employeeId: 'EMP-0001', position: 'Site Supervisor'
  }]);
  const reads = harness.calls.filter(call => call.step === 'read-project-table');
  assert.deepEqual(reads.map(call => call.projectId), ['PRJ-A', 'PRJ-B']);
  assert.equal(reads.every(call => call.tableName === 'Team_Workload'), true);
});

test('authentication or project authorization failure occurs before any PROJECT table read', () => {
  const authenticationFailure = createEndpointHarness({
    authenticationError: new Error('CENTRAL_AUTH_DENIED')
  });
  assert.throws(() => authenticationFailure.endpoint('PRJ-A'), /CENTRAL_AUTH_DENIED/);
  assert.equal(authenticationFailure.calls.some(call => call.step === 'read-project-table'), false);

  const authorizationFailure = createEndpointHarness({
    authorizationError: new Error('PROJECT_ASSIGNMENT_DENIED')
  });
  assert.throws(() => authorizationFailure.endpoint('PRJ-A'), /PROJECT_ASSIGNMENT_DENIED/);
  assert.equal(authorizationFailure.calls.some(call => call.step === 'read-project-table'), false);
});

test('missing Project_ID fails before CENTRAL lookup', () => {
  const harness = createEndpointHarness();
  assert.throws(() => harness.endpoint('  '), /Project_ID is required/);
  assert.equal(harness.calls.length, 0);
});

test('caller-supplied extra arguments cannot select the PROJECT database', () => {
  const harness = createEndpointHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    rowsByProject: { 'PRJ-A': [] }
  });
  harness.endpoint('PRJ-A', 'ATTACKER_SPREADSHEET_ID');
  const resolved = harness.calls.find(call => call.step === 'resolve-project');
  assert.equal(resolved.projectId, 'PRJ-A');
  assert.equal(resolved.spreadsheetId, undefined);
  assert.equal(harness.calls.some(call => call.step === 'read-project-table' && call.projectId !== 'PRJ-A'), false);
});

test('endpoint contains no legacy active-workbook or generic-table access path', () => {
  assert.doesNotMatch(endpointSource, /getMasterSpreadsheet_|getTableRecords_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
});
