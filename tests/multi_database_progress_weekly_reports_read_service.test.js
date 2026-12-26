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

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetProgressAndWeeklyReports');

function createEndpointHarness(options) {
  const opts = options || {};
  const calls = [];
  const centralContext = Object.freeze({ kind: 'CENTRAL', testOnly: true });
  const projectContext = Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-A', testOnly: true });
  const userContext = {
    authenticated: true,
    role: opts.role || 'Project Manager',
    email: 'pm@example.com',
    assignedProjectIds: ['PRJ-A'],
    permissions: {
      Progress: { view: true, create: true, edit: true, delete: false, approve: false, export: true },
      WBS_Schedule: { view: true, edit: true },
      Weekly_Reports: { view: opts.weekly === true, create: true, edit: false, delete: false, export: true },
      WBS_Structure: { edit: true }
    }
  };
  const rows = {
    Projects: opts.projects || [{
      Project_ID: 'PRJ-A', Project_Name: 'Alpha', Client: 'Client A',
      Project_Manager: 'PM A', Progress_Method: 'Quantity-Based Accomplishment',
      Project_Status: 'Active', Project_Health: 'On Track'
    }],
    Progress_Updates: [
      { Log_ID: 'LOG-A', Project_ID: 'PRJ-A', Submitted_By_Email: 'pm@example.com', Log_Date: '2026-12-26' },
      { Log_ID: 'LOG-B', Project_ID: 'PRJ-A', Submitted_By_Email: 'other@example.com', Log_Date: '2026-12-25' }
    ],
    Weekly_Reports: [{ Project_ID: 'PRJ-A', Report_ID: 'WR-A', Reporting_Week: '2026-W52' }],
    Module: [{ Project_ID: 'PRJ-A', Main_WBS_ID: 'MOD-A', Module_Name: 'Module A' }],
    Activity: [{ Project_ID: 'PRJ-A', Sub_WBS_ID: 'ACT-A', Parent_Main_WBS_ID: 'MOD-A', Task_Name: 'Activity A' }],
    Task: [{ Project_ID: 'PRJ-A', Activity_ID: 'TASK-A', Activity_Name: 'Task A', Sub_WBS_ID: 'ACT-A', Status: 'In Progress' }]
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ step: 'central-context' });
      if (opts.contextError) throw opts.contextError;
      return { centralContext, authenticatedUserContext: userContext };
    },
    resolveProjectDatabaseContext_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'resolve-project', central, projectId, moduleName, action });
      if (opts.resolverError) throw opts.resolverError;
      assert.equal(central, centralContext);
      assert.equal(user, userContext);
      return projectContext;
    },
    assertPmsDatabaseContext_(context, role) {
      calls.push({ step: 'assert-context', role });
      assert.equal(context, projectContext);
      assert.equal(role, 'PROJECT');
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'read', role: context.kind, tableName });
      if (opts.readError === tableName) throw new Error('READ_FAILED:' + tableName);
      if (context === centralContext) {
        assert.equal(tableName, 'Projects');
        return rows.Projects;
      }
      assert.equal(context, projectContext);
      return rows[tableName] || [];
    }
  };

  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'assertCompositeSourcePermissions_',
    'normalizeRoleName_', 'normalizeWeeklyReportRecord_', 'isTruthySheetFlag_',
    'buildProjectWbsProgressProjection_', 'calculateProjectProgressSummaryFromProjection_',
    'getEffectiveTaskActualProgress_', 'normalizeProgressMethod_', 'getProjectRollupWeightBasis_',
    'isPrivilegedProjectRole_', endpointSource + '\nreturn apiGetProgressAndWeeklyReports;'
  )(
    host,
    { TABS: {
      PROJECTS: 'Projects', PROGRESS_UPDATES: 'Progress_Updates', WEEKLY_REPORTS: 'Weekly_Reports',
      MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task'
    } },
    (moduleName, action, projectId) => {
      calls.push({ step: 'permission', moduleName, action, projectId });
      if (opts.progressDenied) throw new Error('PROGRESS_DENIED');
      assert.equal(moduleName, 'Progress');
      assert.equal(action, 'view');
      assert.equal(projectId, 'PRJ-A');
      return userContext;
    },
    (context, modules) => {
      calls.push({ step: 'composite-permission', modules });
      if (opts.wbsDenied || context.permissions.WBS_Schedule.view !== true) throw new Error('WBS_DENIED');
    },
    role => role,
    report => Object.assign({}, report, { normalized: true }),
    value => value === true || String(value || '').trim().toLowerCase() === 'true',
    (project, modules, activities, tasks, evidenceRows) => {
      calls.push({ step: 'projection', evidenceRows });
      return { subProgressById: { 'ACT-A': 40 }, orphanTaskIds: [] };
    },
    () => ({
      available: true, overallActual: 40, overallPlanned: 50, orphanTaskCount: 0,
      orphanTaskIds: [], modules: { 'MOD-A': { actual: 40, planned: 50 } },
      activities: { 'ACT-A': { actual: 40, planned: 50 } }
    }),
    (task, method, evidenceRows) => {
      calls.push({ step: 'task-progress', evidenceRows });
      return 40;
    },
    value => value || 'Quantity-Based Accomplishment',
    () => 'LEGACY',
    () => true
  );

  return { endpoint, calls, centralContext, projectContext, rows };
}

test('blank and whitespace Project_ID values fail before CENTRAL context creation', () => {
  const harness = createEndpointHarness();
  assert.throws(() => harness.endpoint('   '), /Project_ID is required/);
  assert.equal(harness.calls.some(call => call.step === 'central-context'), false);
});

test('Progress and WBS permissions precede PROJECT resolution and detail reads', () => {
  const progressDenied = createEndpointHarness({ progressDenied: true });
  assert.throws(() => progressDenied.endpoint('PRJ-A'), /PROGRESS_DENIED/);
  assert.equal(progressDenied.calls.some(call => call.step === 'resolve-project'), false);
  assert.equal(progressDenied.calls.some(call => call.step === 'read' && call.role === 'PROJECT'), false);

  const wbsDenied = createEndpointHarness({ wbsDenied: true });
  assert.throws(() => wbsDenied.endpoint('PRJ-A'), /WBS_DENIED/);
  assert.equal(wbsDenied.calls.some(call => call.step === 'resolve-project'), false);
  assert.equal(wbsDenied.calls.some(call => call.step === 'read' && call.role === 'PROJECT'), false);
});

test('registry resolver failure occurs before PROJECT table reads', () => {
  const harness = createEndpointHarness({ resolverError: new Error('REGISTRY_DENIED') });
  assert.throws(() => harness.endpoint('PRJ-A'), /REGISTRY_DENIED/);
  assert.equal(harness.calls.some(call => call.step === 'read' && call.role === 'PROJECT'), false);
});

test('only CENTRAL Projects and the selected PROJECT-owned tables are read', () => {
  const harness = createEndpointHarness();
  const result = harness.endpoint('PRJ-A');
  const reads = harness.calls.filter(call => call.step === 'read');
  assert.deepEqual(reads.map(call => [call.role, call.tableName]), [
    ['PROJECT', 'Progress_Updates'],
    ['CENTRAL', 'Projects'],
    ['PROJECT', 'Module'],
    ['PROJECT', 'Activity'],
    ['PROJECT', 'Task']
  ]);
  assert.equal(result.success, true);
  assert.equal(result.project.Project_ID, 'PRJ-A');
  assert.equal(result.allActivities.length, 1);
  assert.equal(result.activities.length, 1);
  assert.deepEqual(Object.keys(result).sort(), [
    'activities', 'allActivities', 'logs', 'mainWbs', 'permissions', 'project',
    'subWbs', 'success', 'weeklyReports', 'wbsHierarchyDepth'
  ].sort());
});

test('Weekly_Reports is read only when its existing view permission is granted', () => {
  const denied = createEndpointHarness({ weekly: false });
  assert.deepEqual(denied.endpoint('PRJ-A').weeklyReports, []);
  assert.equal(denied.calls.some(call => call.step === 'read' && call.tableName === 'Weekly_Reports'), false);

  const allowed = createEndpointHarness({ weekly: true });
  const result = allowed.endpoint('PRJ-A');
  assert.equal(allowed.calls.some(call => call.step === 'read' && call.tableName === 'Weekly_Reports'), true);
  assert.equal(result.weeklyReports[0].normalized, true);
});

test('Project Team Member log filtering remains restricted to the authenticated submitter', () => {
  const harness = createEndpointHarness({ role: 'Project Team Member' });
  const result = harness.endpoint('PRJ-A');
  assert.deepEqual(result.logs.map(log => log.Log_ID), ['LOG-A']);
});

test('explicit PROJECT progress evidence is passed to WBS projection and Task progress calculation', () => {
  const harness = createEndpointHarness();
  harness.endpoint('PRJ-A');
  const projection = harness.calls.find(call => call.step === 'projection');
  const taskProgress = harness.calls.find(call => call.step === 'task-progress');
  assert.equal(projection.evidenceRows.length, 2);
  assert.equal(taskProgress.evidenceRows, projection.evidenceRows);
});

test('duplicate CENTRAL Project_ID records fail closed', () => {
  const harness = createEndpointHarness({
    projects: [
      { Project_ID: 'PRJ-A', Project_Name: 'First' },
      { Project_ID: 'PRJ-A', Project_Name: 'Duplicate' }
    ]
  });
  assert.throws(() => harness.endpoint('PRJ-A'), /duplicated/);
});

test('endpoint contains no legacy active-workbook, generic-table or row-locator path', () => {
  assert.doesNotMatch(endpointSource, /getTableRecords_|getCachedTableRecords_|findRecordRowById_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /progressEvidenceRows/);
});
