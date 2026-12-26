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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetProjectWbsAndSchedule');

function createProjectRows(projectId, suffix, actual) {
  const moduleId = 'MOD-001';
  const activityId = 'ACT-001';
  const taskId = 'TSK-001';
  return {
    Module: [{
      Project_ID: projectId, Main_WBS_ID: moduleId, Module_Name: 'Module ' + suffix,
      WBS_Weight: 100, Planned_Progress: actual + 5, Actual_Progress: actual,
      Is_Archived: 'FALSE', _rowIndex: 2
    }],
    Activity: [{
      Project_ID: projectId, Sub_WBS_ID: activityId, Parent_Main_WBS_ID: moduleId,
      Task_Name: 'Activity ' + suffix, WBS_Weight: 100,
      Planned_Progress: actual + 5, Actual_Progress: actual, Is_Archived: 'FALSE', _rowIndex: 2
    }],
    Task: [{
      Project_ID: projectId, Activity_ID: taskId, Main_WBS_ID: moduleId, Sub_WBS_ID: activityId,
      Activity_Name: 'Task ' + suffix, Activity_Weight: 100,
      Planned_Progress: actual + 5, Actual_Progress: actual,
      Progress_Measurement_Method: 'MANUAL_PERCENT',
      Is_Archived: 'FALSE', Predecessor_ID: '', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0,
      _rowIndex: 2
    }],
    Schedule_Dependencies: [{
      Project_ID: projectId, Dependency_ID: 'DEP-001', Predecessor_ID: 'TSK-PRE-' + suffix,
      Successor_ID: taskId, Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE'
    }],
    Progress_Updates: [{
      Project_ID: projectId, Activity_ID: taskId, Approval_Status: 'Approved',
      Evidence_Reference: 'EVIDENCE-' + suffix, Reported_Progress_Pct: 100
    }]
  };
}

function createWbsHarness(options) {
  const opts = options || {};
  const calls = [];
  const rowsByProject = opts.rowsByProject || {};
  const projectsById = opts.projectsById || {};
  const contexts = opts.contexts || {};
  const centralContext = { kind: 'CENTRAL' };
  const userContext = {
    authenticated: true, role: 'Project Manager',
    permissions: {
      WBS_Schedule: { view: true, edit: true, approve: false },
      WBS_Structure: { create: true, edit: true, delete: false },
      Task: { create: true, edit: true }
    }
  };

  const host = {
    PMS_PROGRESS_ROLLUP_BASES_: { TECHNICAL: 'TECHNICAL_WBS_WEIGHT', MANUAL: 'MANUAL_WBS_WEIGHT', LEGACY: 'LEGACY_COMPATIBILITY' },
    AUTH_CALL_TOKEN_: 'active-rpc-token',
    getOrCreatePmsCentralRequestContext_() {
      const centralContext = this.resolveCentralDatabaseContext_();
      const authenticatedUserContext = this.getPmsCentralAuthenticatedUserContext_(
        centralContext, { token: String(this.AUTH_CALL_TOKEN_ || '') }
      );
      return { centralContext, authenticatedUserContext };
    },
    resolveCentralDatabaseContext_() {
      calls.push({ step: 'central-context' });
      if (opts.centralError) throw opts.centralError;
      return centralContext;
    },
    getPmsCentralAuthenticatedUserContext_(central, authOptions) {
      calls.push({ step: 'authenticate', token: authOptions.token, central });
      if (opts.authError) throw opts.authError;
      return userContext;
    },
    resolveProjectDatabaseContext_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'resolve-project', projectId, moduleName, action, central, user });
      if (opts.projectResolveError) throw opts.projectResolveError;
      if (!contexts[projectId]) throw new Error('PROJECT_CONTEXT_NOT_FOUND');
      return contexts[projectId];
    },
    assertPmsDatabaseContext_(context, role) {
      calls.push({ step: 'assert-context', projectId: context.projectId, role });
      assert.equal(context.kind, role);
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'read-table', contextKind: context.kind, projectId: context.projectId || '', tableName });
      if (context.kind === 'CENTRAL') {
        if (tableName === 'Projects') return Object.values(projectsById);
        throw new Error('UNEXPECTED_CENTRAL_TABLE:' + tableName);
      }
      return (rowsByProject[context.projectId] || {})[tableName] || [];
    },
    isTruthySheetFlag_(value) {
      return value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase());
    },
    isActiveDependencyRecord_(row) { return row.Is_Active !== 'FALSE'; },
    normalizeProgressMethod_(value) { return String(value || 'Approved Activity Weights'); },
    validateTaskParentChain_(projectId, modules, activities, tasks) {
      calls.push({ step: 'validate-parent-chain', projectId });
      return {
        activeMainRows: modules, activeSubRows: activities, validTasks: tasks,
        orphanTasks: [], orphanTaskIds: [], tasksBySubId: { 'ACT-001': tasks }
      };
    },
    buildScheduleDependencyProjection_(projectId, tasks, allDependencies) {
      calls.push({ step: 'dependency-projection', projectId });
      const active = allDependencies.filter(row => row.Project_ID === projectId && row.Is_Active === 'TRUE');
      const relationBySuccessor = {};
      const statusBySuccessor = {};
      const reasonBySuccessor = {};
      const conflictBySuccessor = {};
      tasks.forEach(task => {
        const edge = active.find(row => row.Successor_ID === task.Activity_ID);
        if (edge) relationBySuccessor[task.Activity_ID] = edge;
        statusBySuccessor[task.Activity_ID] = 'OK';
        reasonBySuccessor[task.Activity_ID] = '';
        conflictBySuccessor[task.Activity_ID] = false;
      });
      return {
        relationBySuccessor, statusBySuccessor, reasonBySuccessor, conflictBySuccessor,
        issueCount: 0, conflictCount: 0, diagnostics: []
      };
    },
    buildProjectWbsProgressProjection_(project, modules, activities, tasks, evidenceRows) {
      calls.push({
        step: 'progress-projection', projectId: project.Project_ID,
        evidenceCount: evidenceRows.length,
        evidenceRefs: evidenceRows.map(row => row.Evidence_Reference)
      });
      const actuals = {};
      tasks.forEach(task => { actuals[task.Activity_ID] = Number(task.Actual_Progress) || 0; });
      return {
        rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT',
        mainWbs: modules, subWbs: activities, activities: tasks,
        orphanTasks: [], orphanTaskIds: [],
        mainWeightById: Object.fromEntries(modules.map(row => [row.Main_WBS_ID, 100])),
        subWeightById: Object.fromEntries(activities.map(row => [row.Sub_WBS_ID, 100])),
        activityWeightById: Object.fromEntries(tasks.map(row => [row.Activity_ID, 100])),
        activityProgressById: actuals
      };
    },
    calculateProjectProgressSummaryFromProjection_(project, modules, activities, tasks, projection) {
      const mid = modules[0] && modules[0].Main_WBS_ID;
      const aid = activities[0] && activities[0].Sub_WBS_ID;
      return {
        available: true, overallPlanned: Number(project.Overall_Planned_Progress) || 0,
        overallActual: Number(project.Overall_Actual_Progress) || 0,
        orphanTaskCount: 0, rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT',
        modules: mid ? { [mid]: { actual: project.Overall_Actual_Progress, planned: project.Overall_Planned_Progress } } : {},
        activities: aid ? { [aid]: { actual: project.Overall_Actual_Progress, planned: project.Overall_Planned_Progress } } : {}
      };
    },
    getProjectRollupWeight_(row, isTask) { return Number(row[isTask ? 'Activity_Weight' : 'WBS_Weight']) || 0; },
    stripInternalSheetRowIndex_(row) {
      const copy = Object.assign({}, row);
      delete copy._rowIndex;
      return copy;
    }
  };

  const parameterNames = ['globalThis'].concat(Object.keys(host));
  const parameterValues = [host].concat(Object.keys(host).map(key => host[key]));
  const endpoint = new Function(...parameterNames, endpointSource + '\nreturn apiGetProjectWbsAndSchedule;')(...parameterValues);
  return { endpoint, calls, host, contexts };
}

test('WBS schedule read resolves CENTRAL auth and WBS_Schedule.view before project-local table reads', () => {
  const rows = createProjectRows('PRJ-A', 'A', 45);
  const harness = createWbsHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 50, Overall_Actual_Progress: 45 }
    },
    rowsByProject: { 'PRJ-A': rows }
  });
  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(result.mainWbs.map(row => row.Main_WBS_ID), ['MOD-001']);
  assert.deepEqual(result.subWbs.map(row => row.Sub_WBS_ID), ['ACT-001']);
  assert.deepEqual(result.activities.map(row => row.Activity_ID), ['TSK-001']);
  assert.equal(result.wbsHierarchyDepth, 2);
  const resolver = harness.calls.find(call => call.step === 'resolve-project');
  assert.equal(resolver.moduleName, 'WBS_Schedule');
  assert.equal(resolver.action, 'view');
  assert.deepEqual(
    harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT').map(call => call.tableName),
    ['Module', 'Activity', 'Task', 'Schedule_Dependencies', 'Progress_Updates']
  );
  assert.equal(harness.calls.find(call => call.step === 'progress-projection').evidenceRefs[0], 'EVIDENCE-A');
});

test('identical local WBS, Task and Dependency IDs remain isolated between PROJECT databases', () => {
  const harness = createWbsHarness({
    contexts: {
      'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' },
      'PRJ-B': { kind: 'PROJECT', projectId: 'PRJ-B' }
    },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 50, Overall_Actual_Progress: 45 },
      'PRJ-B': { Project_ID: 'PRJ-B', Project_Name: 'Project B', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 80, Overall_Actual_Progress: 75 }
    },
    rowsByProject: {
      'PRJ-A': createProjectRows('PRJ-A', 'A', 45),
      'PRJ-B': createProjectRows('PRJ-B', 'B', 75)
    }
  });
  const first = harness.endpoint('PRJ-A');
  const second = harness.endpoint('PRJ-B');
  assert.deepEqual(first.mainWbs.map(row => row.Module_Name), ['Module A']);
  assert.deepEqual(second.mainWbs.map(row => row.Module_Name), ['Module B']);
  assert.deepEqual(first.activities.map(row => row.Activity_Name), ['Task A']);
  assert.deepEqual(second.activities.map(row => row.Activity_Name), ['Task B']);
  const projectReads = harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT');
  assert.equal(projectReads.length, 10);
  assert.deepEqual(projectReads.map(row => row.projectId), Array(5).fill('PRJ-A').concat(Array(5).fill('PRJ-B')));
});

test('authentication or registry authorization failure happens before central/project detail reads', () => {
  const auth = createWbsHarness({ authError: new Error('CENTRAL_AUTH_DENIED') });
  assert.throws(() => auth.endpoint('PRJ-A'), /CENTRAL_AUTH_DENIED/);
  assert.equal(auth.calls.some(call => call.step === 'read-table'), false);

  const denied = createWbsHarness({
    projectResolveError: new Error('PROJECT_ASSIGNMENT_DENIED'),
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } }
  });
  assert.throws(() => denied.endpoint('PRJ-A'), /PROJECT_ASSIGNMENT_DENIED/);
  assert.equal(denied.calls.some(call => call.step === 'read-table'), false);
});

test('blank Project_ID is rejected before CENTRAL context resolution', () => {
  const harness = createWbsHarness();
  assert.throws(() => harness.endpoint('  '), /Project_ID is required/);
  assert.equal(harness.calls.length, 0);
});

test('response surface and role-specific UI permission flags remain available', () => {
  const harness = createWbsHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 52, Overall_Actual_Progress: 42 }
    },
    rowsByProject: { 'PRJ-A': createProjectRows('PRJ-A', 'A', 42) }
  });
  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(Object.keys(result).sort(), [
    'success','progressSummary','rollupWeightBasis','legacyProgressMethod',
    'mainWbs','subWbs','activities','progressIntegrity','dependencies','dependencyIntegrity',
    'wbsHierarchyDepth','canManageWbs','canCreateWbsStructures','canEditWbsStructures',
    'canCreateActivities','canEditActivities','canCreate','canEdit'
  ].sort());
  assert.equal(result.canManageWbs, true);
  assert.equal(result.canCreateWbsStructures, true);
  assert.equal(result.canEditActivities, true);
});

test('converted WBS endpoint contains no legacy readers or duplicate milestone-evidence helper calls', () => {
  assert.doesNotMatch(endpointSource, /assertPermission_|findRecordRowById_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById|getEffectiveTaskActualProgress_/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /buildProjectWbsProgressProjection_\(project, mainWbs, subWbs, activities, progressEvidenceRows\)/);
  assert.match(endpointSource, /progressProjection\.activityProgressById\[id\]/);
});
