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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetGanttAndBaselines');

function createProjectRows(projectId, suffix, progress) {
  const moduleId = 'MOD-001';
  const activityId = 'ACT-001';
  const taskId = 'TSK-001';
  return {
    Module: [{
      Project_ID: projectId, Main_WBS_ID: moduleId, Module_Name: 'Module ' + suffix,
      WBS_Weight: 100, Planned_Progress: progress + 5, Actual_Progress: progress, Status: 'In Progress',
      Is_Archived: 'FALSE', _rowIndex: 2
    }],
    Activity: [{
      Project_ID: projectId, Sub_WBS_ID: activityId, Parent_Main_WBS_ID: moduleId,
      Task_Name: 'Activity ' + suffix, WBS_Weight: 100, Planned_Progress: progress + 5,
      Actual_Progress: progress, Status: 'In Progress', Is_Archived: 'FALSE', _rowIndex: 2
    }],
    Task: [{
      Project_ID: projectId, Activity_ID: taskId, Main_WBS_ID: moduleId, Sub_WBS_ID: activityId,
      Activity_Name: 'Task ' + suffix, Activity_Weight: 100, Planned_Progress: progress + 5,
      Actual_Progress: progress, Status: 'In Progress', Is_Archived: 'FALSE',
      Predecessor_ID: '', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, _rowIndex: 2
    }],
    Progress_Updates: [{
      Project_ID: projectId, Activity_ID: taskId, Approval_Status: 'Approved',
      Evidence_Reference: 'EVIDENCE-' + suffix, Reported_Progress_Pct: 100
    }],
    Schedule_Dependencies: [{
      Project_ID: projectId, Dependency_ID: 'DEP-001', Predecessor_ID: 'TSK-PRE-' + suffix,
      Successor_ID: taskId, Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE'
    }],
    Project_Baselines: [{
      Project_ID: projectId, Baseline_ID: 'BASE-001', Revision_Number: 1,
      Baseline_Name: 'Baseline ' + suffix, _rowIndex: 2
    }]
  };
}

function createGanttHarness(options) {
  const opts = options || {};
  const calls = [];
  const rowsByProject = opts.rowsByProject || {};
  const projectsById = opts.projectsById || {};
  const contexts = opts.contexts || {};
  const centralContext = { kind: 'CENTRAL' };
  const userContext = {
    authenticated: true,
    role: 'Project Manager',
    permissions: { WBS_Schedule: { edit: true, approve: false } }
  };

  const host = {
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
    normalizeProgressMethod_(value) {
      return String(value || 'Approved Activity Weights');
    },
    buildProjectWbsProgressProjection_(project, modules, activities, tasks, progressEvidenceRows) {
      calls.push({
        step: 'progress-projection',
        projectId: project.Project_ID,
        progressEvidenceCount: progressEvidenceRows.length,
        evidenceIds: progressEvidenceRows.map(row => row.Evidence_Reference)
      });
      const module = modules[0];
      const activity = activities[0];
      const task = tasks[0];
      return {
        method: 'Approved Activity Weights',
        rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT',
        mainWbs: modules,
        subWbs: activities,
        activities: tasks,
        orphanTasks: [],
        orphanTaskIds: [],
        mainWeightById: module ? { [module.Main_WBS_ID]: 100 } : {},
        subWeightById: activity ? { [activity.Sub_WBS_ID]: 100 } : {},
        activityWeightById: task ? { [task.Activity_ID]: 100 } : {},
        activityProgressById: task ? { [task.Activity_ID]: Number(task.Actual_Progress) || 0 } : {}
      };
    },
    calculateProjectProgressSummaryFromProjection_(project, modules, activities, tasks, projection) {
      const mid = modules[0] && modules[0].Main_WBS_ID;
      const aid = activities[0] && activities[0].Sub_WBS_ID;
      return {
        available: true,
        overallPlanned: Number(project.Overall_Planned_Progress) || 0,
        overallActual: Number(project.Overall_Actual_Progress) || 0,
        orphanTaskCount: 0,
        modules: mid ? { [mid]: { actual: Number(project.Overall_Actual_Progress) || 0, planned: Number(project.Overall_Planned_Progress) || 0 } } : {},
        activities: aid ? { [aid]: { actual: Number(project.Overall_Actual_Progress) || 0, planned: Number(project.Overall_Planned_Progress) || 0 } } : {}
      };
    },
    getProjectRollupWeight_(record, isTask) {
      return Number(record[isTask ? 'Activity_Weight' : 'WBS_Weight']) || 0;
    },
    buildScheduleDependencyProjection_(projectId, tasks, dependencies) {
      const active = dependencies.filter(row => row.Project_ID === projectId && row.Is_Active === 'TRUE');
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
        issueCount: 0, conflictCount: 0, diagnostics: [], readOnly: true
      };
    },
    isActiveDependencyRecord_(row) { return row.Is_Active !== 'FALSE'; },
    isTruthySheetFlag_(value) { return value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()); },
    stripInternalSheetRowIndex_(row) {
      const copy = Object.assign({}, row);
      delete copy._rowIndex;
      return copy;
    },
    isPrivilegedProjectRole_() { return false; }
  };

  const parameterNames = ['globalThis'].concat(Object.keys(host));
  const parameterValues = [host].concat(Object.keys(host).map(key => host[key]));
  const endpoint = new Function(...parameterNames, endpointSource + '\nreturn apiGetGanttAndBaselines;')(...parameterValues);
  return { endpoint, calls, host, contexts };
}

test('Gantt read resolves CENTRAL authorization and Gantt_Chart.view before project-local table reads', () => {
  const rows = createProjectRows('PRJ-A', 'A', 45);
  const harness = createGanttHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 50, Overall_Actual_Progress: 45, _rowIndex: 2 }
    },
    rowsByProject: { 'PRJ-A': rows }
  });

  const result = harness.endpoint('PRJ-A');
  assert.equal(result.success, true);
  assert.equal(result.project.Project_ID, 'PRJ-A');
  assert.deepEqual(result.mainWbs.map(row => row.Main_WBS_ID), ['MOD-001']);
  assert.deepEqual(result.subWbs.map(row => row.Sub_WBS_ID), ['ACT-001']);
  assert.deepEqual(result.activities.map(row => row.Activity_ID), ['TSK-001']);
  assert.deepEqual(result.baselines.map(row => row.Baseline_ID), ['BASE-001']);

  const resolution = harness.calls.find(call => call.step === 'resolve-project');
  assert.equal(resolution.moduleName, 'Gantt_Chart');
  assert.equal(resolution.action, 'view');
  assert.equal(harness.calls.some(call => call.step === 'read-table' && call.contextKind === 'CENTRAL' && call.tableName === 'Projects'), true);
  assert.deepEqual(
    harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT').map(call => call.tableName),
    ['Module', 'Activity', 'Task', 'Progress_Updates', 'Schedule_Dependencies', 'Project_Baselines']
  );
  assert.deepEqual(harness.calls.filter(call => call.step === 'progress-projection')[0].evidenceIds, ['EVIDENCE-A']);
});

test('identical local WBS, Task, Dependency and Baseline IDs remain isolated between PROJECT databases', () => {
  const harness = createGanttHarness({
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
  assert.equal(first.project.Project_Name, 'Project A');
  assert.equal(second.project.Project_Name, 'Project B');
  assert.deepEqual(first.mainWbs.map(row => row.Module_Name), ['Module A']);
  assert.deepEqual(second.mainWbs.map(row => row.Module_Name), ['Module B']);
  assert.deepEqual(first.activities.map(row => row.Activity_Name), ['Task A']);
  assert.deepEqual(second.activities.map(row => row.Activity_Name), ['Task B']);
  assert.deepEqual(first.baselines.map(row => row.Baseline_Name), ['Baseline A']);
  assert.deepEqual(second.baselines.map(row => row.Baseline_Name), ['Baseline B']);

  const projectReads = harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT');
  assert.deepEqual(projectReads.map(call => call.projectId), [
    'PRJ-A', 'PRJ-A', 'PRJ-A', 'PRJ-A', 'PRJ-A', 'PRJ-A',
    'PRJ-B', 'PRJ-B', 'PRJ-B', 'PRJ-B', 'PRJ-B', 'PRJ-B'
  ]);
  assert.equal(projectReads.every(call => ['Module','Activity','Task','Progress_Updates','Schedule_Dependencies','Project_Baselines'].includes(call.tableName)), true);
});

test('authentication or registry authorization failure happens before CENTRAL or PROJECT detail reads', () => {
  const authFailure = createGanttHarness({ authError: new Error('CENTRAL_AUTH_DENIED') });
  assert.throws(() => authFailure.endpoint('PRJ-A'), /CENTRAL_AUTH_DENIED/);
  assert.equal(authFailure.calls.some(call => call.step === 'read-table'), false);

  const resolverFailure = createGanttHarness({
    projectResolveError: new Error('PROJECT_ASSIGNMENT_DENIED'),
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } }
  });
  assert.throws(() => resolverFailure.endpoint('PRJ-A'), /PROJECT_ASSIGNMENT_DENIED/);
  assert.equal(resolverFailure.calls.some(call => call.step === 'read-table'), false);
});

test('missing Project_ID fails before CENTRAL context resolution', () => {
  const harness = createGanttHarness();
  assert.throws(() => harness.endpoint('  '), /Project_ID is required/);
  assert.equal(harness.calls.length, 0);
});

test('Gantt service preserves its response surface and progress evidence injection', () => {
  const harness = createGanttHarness({
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    projectsById: {
      'PRJ-A': { Project_ID: 'PRJ-A', Project_Name: 'Project A', Progress_Method: 'Approved Activity Weights',
        Overall_Planned_Progress: 52, Overall_Actual_Progress: 42 }
    },
    rowsByProject: { 'PRJ-A': createProjectRows('PRJ-A', 'A', 42) }
  });
  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(Object.keys(result).sort(), [
    'activities','baselines','canApprove','canEdit','canManageControls','dependencies',
    'dependencyIntegrity','mainWbs','orphanTaskCount','orphanTaskIds','orphanTasks',
    'progressIntegrity','project','subWbs','success'
  ].sort());
  assert.equal(result.dependencyIntegrity.readOnly, true);
  assert.equal(result.canEdit, true);
  assert.equal(result.canApprove, false);
  assert.equal(result.canManageControls, false);
  assert.equal(harness.calls.some(call => call.step === 'progress-projection' && call.progressEvidenceCount === 1), true);
});

test('converted Gantt endpoint has no legacy generic database or active-workbook access', () => {
  assert.doesNotMatch(endpointSource, /assertPermission_|findRecordRowById_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /'Progress_Updates'/);
});
