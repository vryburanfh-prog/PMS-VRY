'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const codeSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const htmlSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function extractTopLevelFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetProjectReferenceNames');

function projectRows(projectId, suffix) {
  return {
    Module: [{
      Project_ID: projectId, Main_WBS_ID: 'MOD-001', Module_Name: 'Module ' + suffix,
      Is_Archived: 'FALSE'
    }],
    Activity: [{
      Project_ID: projectId, Sub_WBS_ID: 'ACT-001', Task_Name: 'Activity ' + suffix,
      Is_Archived: 'FALSE'
    }],
    Task: [{
      Project_ID: projectId, Activity_ID: 'TSK-001', Activity_Name: 'Task ' + suffix,
      Is_Archived: 'FALSE'
    }],
    Team_Workload: [{
      Project_ID: projectId, Assigned_Project_ID: projectId,
      Employee_ID: 'EMP-001', Employee_Name: 'Employee ' + suffix
    }]
  };
}

function createReferenceHarness(options) {
  const opts = options || {};
  const calls = [];
  const contexts = opts.contexts || {};
  const rowsByProject = opts.rowsByProject || {};
  const projectsById = opts.projectsById || {};
  const centralContext = { kind: 'CENTRAL', spreadsheetId: 'CENTRAL-DB' };
  const authenticatedUserContext = {
    authenticated: true,
    isAdmin: false,
    user: { userId: 'USR-001' },
    email: 'user@example.com',
    assignedProjectIds: ['PRJ-A', 'PRJ-B'],
    permissions: {
      WBS_Schedule: { view: true },
      Team_Workload: { view: true }
    }
  };

  const globalHost = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ step: 'request-context' });
      if (opts.contextError) throw opts.contextError;
      return { centralContext, authenticatedUserContext };
    },
    authorizePmsProjectOperation_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'authorize', projectId, moduleName, action });
      assert.equal(central, centralContext);
      assert.equal(user, authenticatedUserContext);
      if (opts.deniedModule === moduleName) throw new Error('PROJECT_MODULE_ACTION_DENIED:' + moduleName);
      return { permissionGranted: true, projectId, moduleName, action };
    },
    resolveProjectDatabaseContext_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'resolve-project', projectId, moduleName, action });
      assert.equal(central, centralContext);
      assert.equal(user, authenticatedUserContext);
      if (opts.resolveError) throw opts.resolveError;
      if (!contexts[projectId]) throw new Error('PROJECT_CONTEXT_NOT_FOUND:' + projectId);
      return contexts[projectId];
    },
    assertPmsDatabaseContext_(context, role) {
      calls.push({ step: 'assert-context', projectId: context.projectId, role });
      assert.equal(context.kind, role);
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({
        step: 'read-table',
        contextKind: context.kind,
        projectId: context.projectId || '',
        tableName
      });
      if (context.kind === 'CENTRAL') {
        if (tableName === 'Projects') return Object.values(projectsById);
        throw new Error('UNEXPECTED_CENTRAL_TABLE:' + tableName);
      }
      return (rowsByProject[context.projectId] || {})[tableName] || [];
    }
  };

  const endpoint = new Function(
    'globalThis',
    'isTruthySheetFlag_',
    endpointSource + '\nreturn apiGetProjectReferenceNames;'
  )(
    globalHost,
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase())
  );

  return { endpoint, calls, centralContext, authenticatedUserContext };
}

test('reference-name service authorizes both source modules before resolving and reading PROJECT data', () => {
  const harness = createReferenceHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A' }
    },
    rowsByProject: { 'PRJ-A': projectRows('PRJ-A', 'A') }
  });

  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(Object.keys(result).sort(), [
    'success', 'projectId', 'project', 'mainWbs', 'subWbs', 'activities', 'employees'
  ].sort());
  assert.equal(result.success, true);
  assert.equal(result.projectId, 'PRJ-A');
  assert.deepEqual(result.project, { 'PRJ-A': 'Project A' });
  assert.deepEqual(result.mainWbs, { 'MOD-001': 'Module A' });
  assert.deepEqual(result.subWbs, { 'ACT-001': 'Activity A' });
  assert.deepEqual(result.activities, { 'TSK-001': 'Task A' });
  assert.deepEqual(result.employees, { 'EMP-001': 'Employee A' });

  assert.deepEqual(
    harness.calls.filter(call => call.step === 'authorize').map(call => [call.moduleName, call.action]),
    [['Team_Workload', 'view']]
  );
  const resolver = harness.calls.find(call => call.step === 'resolve-project');
  assert.deepEqual(
    [resolver.moduleName, resolver.action, resolver.projectId],
    ['WBS_Schedule', 'view', 'PRJ-A']
  );
  assert.deepEqual(
    harness.calls.filter(call => call.step === 'read-table').map(call => [call.contextKind, call.projectId, call.tableName]),
    [
      ['PROJECT', 'PRJ-A', 'Module'],
      ['PROJECT', 'PRJ-A', 'Activity'],
      ['PROJECT', 'PRJ-A', 'Task'],
      ['PROJECT', 'PRJ-A', 'Team_Workload'],
      ['CENTRAL', '', 'Projects']
    ]
  );
});

test('identical local Module, Activity, Task and Employee_ID values remain isolated across projects', () => {
  const harness = createReferenceHarness({
    contexts: {
      'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' },
      'PRJ-B': { kind: 'PROJECT', projectId: 'PRJ-B' }
    },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A' },
      'PRJ-B': { Project_ID: 'PRJ-B', Project_Name: 'Project B' }
    },
    rowsByProject: {
      'PRJ-A': projectRows('PRJ-A', 'A'),
      'PRJ-B': projectRows('PRJ-B', 'B')
    }
  });

  const first = harness.endpoint('PRJ-A');
  const second = harness.endpoint('PRJ-B');
  assert.deepEqual(first.mainWbs, { 'MOD-001': 'Module A' });
  assert.deepEqual(second.mainWbs, { 'MOD-001': 'Module B' });
  assert.deepEqual(first.subWbs, { 'ACT-001': 'Activity A' });
  assert.deepEqual(second.subWbs, { 'ACT-001': 'Activity B' });
  assert.deepEqual(first.activities, { 'TSK-001': 'Task A' });
  assert.deepEqual(second.activities, { 'TSK-001': 'Task B' });
  assert.deepEqual(first.employees, { 'EMP-001': 'Employee A' });
  assert.deepEqual(second.employees, { 'EMP-001': 'Employee B' });

  const reads = harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT');
  assert.deepEqual(reads.map(call => call.projectId), [
    'PRJ-A', 'PRJ-A', 'PRJ-A', 'PRJ-A',
    'PRJ-B', 'PRJ-B', 'PRJ-B', 'PRJ-B'
  ]);
});

test('Team_Workload permission denial happens before the PROJECT resolver or any table read', () => {
  const harness = createReferenceHarness({
    deniedModule: 'Team_Workload',
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } }
  });

  assert.throws(() => harness.endpoint('PRJ-A'), /PROJECT_MODULE_ACTION_DENIED:Team_Workload/);
  assert.equal(harness.calls.some(call => call.step === 'resolve-project'), false);
  assert.equal(harness.calls.some(call => call.step === 'read-table'), false);
});

test('PROJECT registry resolution failure happens before any project or project-profile detail read', () => {
  const harness = createReferenceHarness({
    resolveError: new Error('PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE'),
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } }
  });

  assert.throws(() => harness.endpoint('PRJ-A'), /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/);
  assert.equal(harness.calls.some(call => call.step === 'read-table'), false);
});

test('blank Project_ID fails before creating a CENTRAL request context', () => {
  const harness = createReferenceHarness();
  assert.throws(() => harness.endpoint('  '), /Project_ID is required/);
  assert.equal(harness.calls.length, 0);
});

test('converted reference-name service contains no legacy readers and retains its existing UI caller', () => {
  assert.doesNotMatch(endpointSource, /getCurrentUserContext_|assertProjectAssignment_|assertCompositeSourcePermissions_|getTableRecords_|getCachedTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /authorizePmsProjectOperation_/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(htmlSource, /apiGetProjectReferenceNames\(pid\)/);
});
