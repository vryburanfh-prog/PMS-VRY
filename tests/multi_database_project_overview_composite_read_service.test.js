'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Missing function: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}
const endpointSource = extractFunction(code, 'apiGetProjectOverviewData');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const project = Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' });
  const ctx = {
    role: opts.role || 'Project Manager',
    isAdmin: opts.isAdmin === true,
    email: 'pm@example.com',
    permissions: opts.approvals === true ? { Approvals: { view: true } } : {}
  };
  const main = {
    Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Module_Name: 'Module One',
    WBS_Weight: 100, Status: 'In Progress', Is_Archived: false
  };
  const rows = {
    Projects: [{ Project_ID: 'PRJ-1', Project_Name: 'Project One', Project_Status: 'Active', Progress_Method: 'Quantity-Based Accomplishment', Is_Archived: false }],
    Module: [main],
    Activity: [],
    Task: [],
    Progress_Updates: [{ Project_ID: 'PRJ-1', Activity_ID: 'TASK-1', Approval_Status: 'Approved', Evidence_Reference: 'evidence', Reported_Progress_Pct: 100 }],
    Deliverables: [{ Project_ID: 'PRJ-1', Deliverable_ID: 'D-1', General_Status: 'Pending' }],
    Risks: [{ Project_ID: 'PRJ-1', Risk_ID: 'R-1', Current_Status: 'Open' }],
    Issues: [{ Project_ID: 'PRJ-1', Issue_ID: 'I-1', Issue_Status: 'Open' }],
    Milestones: [{ Project_ID: 'PRJ-1', Milestone_ID: 'M-1', Milestone_Status: 'Completed' }],
    Weekly_Reports: [],
    Approvals: [{ Project_ID: 'PRJ-1', Approval_ID: 'A-1', Approval_Status: 'Approved' }]
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: { user: { userId: 'U-1' } } };
    },
    resolveProjectDatabaseContext_(centralContext, authContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve-project', centralContext, authContext, projectId, moduleName, action });
      if (opts.resolveError) throw opts.resolveError;
      assert.equal(centralContext, central);
      assert.equal(projectId, 'PRJ-1');
      assert.equal(moduleName, 'WBS_Schedule');
      assert.equal(action, 'view');
      return project;
    },
    assertPmsDatabaseContext_(context, kind) {
      calls.push({ type: 'assert-context', context, kind });
      assert.equal(context, project);
      assert.equal(kind, 'PROJECT');
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ type: 'read', context, tableName });
      if (opts.readError === tableName) throw new Error('READ_FAILED:' + tableName);
      if (tableName === 'Projects') assert.equal(context, central);
      else assert.equal(context, project);
      if (tableName === 'Projects' && opts.duplicateProject) return rows.Projects.concat(rows.Projects);
      return rows[tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'assertCompositeSourcePermissions_',
    'isTruthySheetFlag_', 'isPrivilegedProjectRole_', 'normalizeProgressMethod_',
    'validateTaskParentChain_', 'buildProjectWbsProgressProjection_',
    'calculateProjectProgressSummaryFromProjection_', 'getProjectRollupWeight_',
    'getProjectRollupWeightBasis_', 'normalizeWeeklyReportRecord_',
    'isWeeklyReportLaterSubmission_', 'summarizeProjectApprovals_',
    'getEffectiveTaskActualProgress_', 'Utilities', 'Session',
    endpointSource + '\nreturn apiGetProjectOverviewData;'
  )(
    host,
    { TABS: {
      PROJECTS: 'Projects', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task',
      PROGRESS_UPDATES: 'Progress_Updates', DELIVERABLES: 'Deliverables', RISKS: 'Risks',
      ISSUES: 'Issues', MILESTONES: 'Milestones', WEEKLY_REPORTS: 'Weekly_Reports', APPROVALS: 'Approvals'
    } },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw opts.permissionError;
      return ctx;
    },
    (context, modules) => {
      calls.push({ type: 'composite-permissions', modules });
      if (opts.compositePermissionError) throw opts.compositePermissionError;
      assert.equal(context, ctx);
      return true;
    },
    value => value === true || String(value || '').toUpperCase() === 'TRUE',
    () => false,
    value => value || 'Quantity-Based Accomplishment',
    () => ({ activeMainRows: [main], activeSubRows: [], validTasks: [], orphanTasks: [], orphanTaskIds: [] }),
    (projectRow, mainRows, subRows, taskRows, evidenceRows) => {
      calls.push({ type: 'build-projection', evidenceRows });
      return { rollupWeightBasis: 'TECHNICAL', method: 'Quantity-Based Accomplishment',
        mainWeightById: { 'MOD-1': 100 }, subWeightById: {}, activityWeightById: {},
        activityProgressById: {}, subProgressById: {}, orphanTasks: [] };
    },
    () => ({ available: true, overallActual: 40, overallPlanned: 50,
      modules: { 'MOD-1': { actual: 40, planned: 50 } }, activities: {}, orphanTaskCount: 0 }),
    () => 1,
    () => 'TECHNICAL',
    record => Object.assign({ Report_Status: 'Submitted' }, record),
    (candidate, current) => !current,
    (records, projectId) => ({ total: records.length, open: 0, closed: records.length }),
    () => 0,
    { formatDate: date => date instanceof Date ? date.toISOString().slice(0, 10) : '2026-12-26' },
    { getScriptTimeZone: () => 'Asia/Manila' }
  );
  return { endpoint, calls, central, project, ctx, rows };
}

test('Project Overview reads Projects from CENTRAL and all operational domains from the selected PROJECT context', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1');
  const reads = h.calls.filter(call => call.type === 'read');
  assert.deepEqual(reads.map(call => call.tableName), [
    'Projects', 'Progress_Updates', 'Module', 'Activity', 'Task',
    'Deliverables', 'Risks', 'Issues', 'Milestones', 'Weekly_Reports'
  ]);
  assert.equal(reads[0].context, h.central);
  assert.equal(reads.slice(1).every(call => call.context === h.project), true);
  assert.equal(result.project.Project_ID, 'PRJ-1');
  assert.equal(result.project.Overall_Actual_Progress, 40);
});

test('blank Project_ID is rejected before CENTRAL context creation', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint('   '), /Project_ID is required/);
  assert.equal(h.calls.length, 0);
});

test('Projects.view denial prevents PROJECT registry resolution and PROJECT reads', () => {
  const h = makeHarness({ permissionError: new Error('PROJECT_VIEW_DENIED') });
  assert.throws(() => h.endpoint('PRJ-1'), /PROJECT_VIEW_DENIED/);
  assert.equal(h.calls.some(call => call.type === 'resolve-project'), false);
  assert.equal(h.calls.some(call => call.type === 'read' && call.context === h.project), false);
});

test('composite source permission denial prevents PROJECT database resolution', () => {
  const h = makeHarness({ compositePermissionError: new Error('SOURCE_VIEW_DENIED') });
  assert.throws(() => h.endpoint('PRJ-1'), /SOURCE_VIEW_DENIED/);
  assert.equal(h.calls.some(call => call.type === 'resolve-project'), false);
});

test('duplicate CENTRAL Projects records fail closed', () => {
  const h = makeHarness({ duplicateProject: true });
  assert.throws(() => h.endpoint('PRJ-1'), /Project record is duplicated/);
  assert.equal(h.calls.some(call => call.type === 'read' && call.tableName === 'Module'), false);
});

test('PROJECT Progress_Updates snapshot is passed explicitly into WBS progress projection', () => {
  const h = makeHarness();
  h.endpoint('PRJ-1');
  const evidence = h.calls.find(call => call.type === 'read' && call.tableName === 'Progress_Updates');
  const projection = h.calls.find(call => call.type === 'build-projection');
  assert.ok(evidence);
  assert.deepEqual(projection.evidenceRows, h.rows.Progress_Updates);
  assert.match(endpointSource, /buildProjectWbsProgressProjection_\(project, mainWbs, rawSubWbs, rawActivities, progressEvidenceRows\)/);
});

test('Approvals are not read when the caller lacks Approvals.view and is not Administrator', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1');
  assert.equal(h.calls.some(call => call.type === 'read' && call.tableName === 'Approvals'), false);
  assert.equal(result.approvals, null);
  assert.equal(result.approvalRecords, null);
});

test('Approvals are read from the same PROJECT context when the caller has Approvals.view', () => {
  const h = makeHarness({ approvals: true });
  const result = h.endpoint('PRJ-1');
  const approvalRead = h.calls.find(call => call.type === 'read' && call.tableName === 'Approvals');
  assert.equal(approvalRead.context, h.project);
  assert.equal(result.approvals.total, 1);
  assert.equal(result.approvalRecords.length, 1);
});

test('Administrator approval visibility remains supported without changing source module gates', () => {
  const h = makeHarness({ isAdmin: true });
  const result = h.endpoint('PRJ-1');
  assert.ok(h.calls.some(call => call.type === 'read' && call.tableName === 'Approvals'));
  assert.equal(result.approvalRecords.length, 1);
});

test('PROJECT read failures propagate without a legacy active-workbook fallback', () => {
  const h = makeHarness({ readError: 'Risks' });
  assert.throws(() => h.endpoint('PRJ-1'), /READ_FAILED:Risks/);
  assert.doesNotMatch(endpointSource, /getTableRecords_|findRecordRowById_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
});

test('typed source Date values retain legacy yyyy-MM-dd serialization', () => {
  const h = makeHarness();
  h.rows.Projects[0].Contract_Start_Date = new Date('2026-12-26T00:00:00Z');
  h.rows.Deliverables[0].Due_Date = new Date('2026-12-27T00:00:00Z');
  const result = h.endpoint('PRJ-1');
  assert.equal(result.project.Contract_Start_Date, '2026-12-26');
  assert.equal(result.deliverableRecords[0].Due_Date, '2026-12-27');
});

test('the original response keeps WBS, deliverable, risk, issue and milestone summaries', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.equal(result.mainWbs.length, 1);
  assert.equal(result.mainWbs[0].progress, 40);
  assert.equal(result.deliverables.total, 1);
  assert.equal(result.deliverables.pending, 1);
  assert.equal(result.risks.open, 1);
  assert.equal(result.issues.open, 1);
  assert.equal(result.milestoneSummary.achieved, 1);
  assert.ok(Array.isArray(result.weeklyNarratives));
});
