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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetClientProjectOptions');

function createEndpointHarness(options) {
  const opts = options || {};
  const calls = [];
  const projects = opts.projects || [];
  const assignedProjectIds = opts.assignedProjectIds || ['PRJ-A'];
  const centralContext = Object.freeze({ kind: 'CENTRAL', testOnly: true });
  const userContext = {
    authenticated: true,
    role: opts.role || 'Client',
    assignedProjectIds
  };

  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ step: 'central-context' });
      if (opts.contextError) throw opts.contextError;
      return { centralContext, authenticatedUserContext: { testOnly: true } };
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'central-read', context, tableName });
      assert.equal(context, centralContext);
      if (opts.readError) throw opts.readError;
      return projects;
    }
  };

  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'getCurrentUserContext_', 'assertPermission_',
    'assertProjectAssignment_', 'isTruthySheetFlag_',
    endpointSource + '\nreturn apiGetClientProjectOptions;'
  )(
    host,
    { TABS: { PROJECTS: 'Projects' } },
    () => { calls.push({ step: 'current-user' }); return userContext; },
    (moduleName, action, projectId) => {
      calls.push({ step: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw opts.permissionError;
      assert.equal(moduleName, 'Projects');
      assert.equal(action, 'view');
      assert.equal(projectId, null);
      return userContext;
    },
    (context, projectId) => {
      calls.push({ step: 'assignment', projectId });
      assert.equal(context, userContext);
      if (!assignedProjectIds.includes(projectId)) throw new Error('PROJECT_ASSIGNMENT_DENIED');
      return context;
    },
    value => value === true || String(value || '').trim().toLowerCase() === 'true'
  );

  return { endpoint, calls, centralContext };
}

test('Client project options use one trusted CENTRAL context and preserve the response contract', () => {
  const harness = createEndpointHarness({
    projects: [
      { Project_ID: 'PRJ-A', Project_Name: 'Alpha', Project_Status: 'Active' },
      { Project_ID: 'PRJ-B', Project_Name: 'Beta', Project_Status: 'Active' },
      { Project_ID: 'PRJ-A2', Project_Name: 'Archived', Is_Archived: true }
    ]
  });

  const result = harness.endpoint();
  assert.deepEqual(result, {
    success: true,
    projects: [{
      Project_ID: 'PRJ-A',
      Project_Name: 'Alpha',
      Project_Category: '',
      Client: '',
      Project_Manager: '',
      Project_Location: '',
      Project_Status: 'Active',
      Project_Health: ''
    }]
  });
  assert.deepEqual(harness.calls.map(call => call.step), [
    'central-context', 'current-user', 'permission', 'central-read', 'assignment'
  ]);
  assert.equal(harness.calls[3].tableName, 'Projects');
  assert.equal(harness.calls[3].context, harness.centralContext);
});

test('no assigned projects returns an empty result without opening or reading project data', () => {
  const harness = createEndpointHarness({ assignedProjectIds: [], projects: [{ Project_ID: 'PRJ-A' }] });
  assert.deepEqual(harness.endpoint(), { success: true, projects: [] });
  assert.equal(harness.calls.some(call => call.step === 'central-read'), false);
});

test('authentication or CENTRAL context failure occurs before any table read', () => {
  const harness = createEndpointHarness({ contextError: new Error('CENTRAL_AUTH_DENIED') });
  assert.throws(() => harness.endpoint(), /CENTRAL_AUTH_DENIED/);
  assert.equal(harness.calls.some(call => call.step === 'central-read'), false);
});

test('Projects.view denial occurs before the CENTRAL Projects read', () => {
  const harness = createEndpointHarness({ permissionError: new Error('PROJECTS_VIEW_DENIED') });
  assert.throws(() => harness.endpoint(), /PROJECTS_VIEW_DENIED/);
  assert.equal(harness.calls.some(call => call.step === 'central-read'), false);
});

test('non-Client roles remain denied before project-list reads', () => {
  const harness = createEndpointHarness({ role: 'Administrator', projects: [{ Project_ID: 'PRJ-A' }] });
  assert.throws(() => harness.endpoint(), /restricted to Client accounts/);
  assert.equal(harness.calls.some(call => call.step === 'central-read'), false);
});

test('CENTRAL read failures propagate without a legacy active-workbook fallback', () => {
  const harness = createEndpointHarness({ readError: new Error('CENTRAL_READ_FAILED') });
  assert.throws(() => harness.endpoint(), /CENTRAL_READ_FAILED/);
  assert.equal(harness.calls.some(call => call.step === 'central-read'), true);
  assert.doesNotMatch(endpointSource, /getTableRecords_|getCachedTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById|resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
});

test('caller-supplied arguments cannot select a spreadsheet or widen the assigned-project set', () => {
  const harness = createEndpointHarness({
    projects: [{ Project_ID: 'PRJ-A' }, { Project_ID: 'PRJ-B' }]
  });
  const result = harness.endpoint('ATTACKER_SPREADSHEET_ID', ['PRJ-B']);
  assert.deepEqual(result.projects.map(project => project.Project_ID), ['PRJ-A']);
  assert.equal(harness.calls.filter(call => call.step === 'central-read').length, 1);
});
