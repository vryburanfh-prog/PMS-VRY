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
const endpointSource = extractFunction(code, 'apiGetPortfolioData');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const projects = [
    { Project_ID: 'PRJ-1', Project_Name: 'Project One', Project_Status: 'Active', Project_Health: 'Green', Project_Manager: 'Manager A', Client: 'Client A', Priority: 'High', Progress_Method: 'Quantity-Based Accomplishment', Is_Archived: false },
    { Project_ID: 'PRJ-2', Project_Name: 'Project Two', Project_Status: 'Delayed', Project_Health: 'Red', Project_Manager: 'Manager B', Client: 'Client B', Priority: 'Medium', Progress_Method: 'Quantity-Based Accomplishment', Is_Archived: opts.archivedSecond === true }
  ];
  const ctx = {
    role: opts.role || 'Project Manager',
    isAdmin: opts.role === 'Administrator',
    isGlobalViewer: opts.globalViewer === true,
    assignedProjectIds: opts.assignedProjectIds || ['PRJ-1', 'PRJ-2']
  };
  const contexts = {
    'PRJ-1': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' }),
    'PRJ-2': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-2' })
  };
  const data = {
    'PRJ-1': {
      Module: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: false }],
      Activity: [], Task: [],
      Progress_Updates: [{ Project_ID: 'PRJ-1', Activity_ID: 'T1', Approval_Status: 'Approved' }],
      Milestones: [{ Project_ID: 'PRJ-1', Milestone_Status: 'In Progress', Forecast_Date: '2026-12-20' }],
      Risks: [{ Project_ID: 'PRJ-1', Current_Status: 'Open', Risk_Rating: 'Critical' }],
      Issues: [{ Project_ID: 'PRJ-1', Issue_Status: 'Open' }],
      Deliverables: [{ Project_ID: 'PRJ-1', General_Status: 'Pending' }]
    },
    'PRJ-2': {
      Module: [{ Project_ID: 'PRJ-2', Main_WBS_ID: 'M2', WBS_Weight: 100, Is_Archived: false }],
      Activity: [], Task: [],
      Progress_Updates: [{ Project_ID: 'PRJ-2', Activity_ID: 'T2', Approval_Status: 'Approved' }],
      Milestones: [{ Project_ID: 'PRJ-2', Milestone_Status: 'Completed', Forecast_Date: '2026-12-10' }],
      Risks: [{ Project_ID: 'PRJ-2', Current_Status: 'Closed', Risk_Rating: 'High' }],
      Issues: [{ Project_ID: 'PRJ-2', Issue_Status: 'Resolved' }],
      Deliverables: [{ Project_ID: 'PRJ-2', General_Status: 'Approved' }]
    }
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: ctx };
    },
    resolveProjectDatabaseContext_(centralContext, authenticatedUserContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve', projectId, moduleName, action });
      if (opts.resolveErrorProject === projectId) throw new Error('RESOLVE_FAILED:' + projectId);
      assert.equal(centralContext, central);
      assert.equal(authenticatedUserContext, ctx);
      assert.equal(moduleName, 'WBS_Schedule');
      assert.equal(action, 'view');
      return contexts[projectId];
    },
    assertPmsDatabaseContext_(context, kind) {
      assert.equal(context.kind, kind);
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ type: 'read', context, tableName });
      if (opts.readErrorProject === context.projectId && opts.readErrorTable === tableName) {
        throw new Error('READ_FAILED:' + context.projectId + ':' + tableName);
      }
      if (tableName === 'Projects') {
        assert.equal(context, central);
        return opts.duplicateProject ? projects.concat([Object.assign({}, projects[0])]) : projects;
      }
      assert.equal(context.kind, 'PROJECT');
      return data[context.projectId][tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'assertCompositeSourcePermissions_',
    'isTruthySheetFlag_', 'isPrivilegedProjectRole_', 'buildProjectWbsProgressProjection_',
    'calculateProjectProgressSummaryFromProjection_', 'getProjectRollupWeightBasis_',
    'Utilities', 'Session',
    endpointSource + '\nreturn apiGetPortfolioData;'
  )(
    host,
    { TABS: {
      PROJECTS: 'Projects', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task',
      PROGRESS_UPDATES: 'Progress_Updates', MILESTONES: 'Milestones', RISKS: 'Risks',
      ISSUES: 'Issues', DELIVERABLES: 'Deliverables'
    } },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw new Error('PORTFOLIO_PERMISSION_DENIED');
      return ctx;
    },
    (context, modules) => {
      calls.push({ type: 'composite-permission', modules });
      if (opts.compositePermissionError) throw new Error('COMPOSITE_PERMISSION_DENIED');
      return true;
    },
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase()),
    role => role === 'Administrator' || role === 'Project Manager',
    (project, main, activity, task, evidence) => {
      calls.push({ type: 'projection', projectId: project.Project_ID, evidence });
      return { rollupWeightBasis: 'TECHNICAL' };
    },
    project => {
      if (opts.progressUnavailableProject === project.Project_ID) return { available: false, reason: 'PROGRESS_UNAVAILABLE' };
      return { available: true, overallPlanned: 40, overallActual: project.Project_ID === 'PRJ-1' ? 50 : 30, rollupWeightBasis: 'TECHNICAL', orphanTaskCount: 0 };
    },
    () => 'TECHNICAL',
    { formatDate: value => value instanceof Date ? value.toISOString().slice(0, 10) : '2026-12-26' },
    { getScriptTimeZone: () => 'Asia/Manila' }
  );
  return { endpoint, calls, projects, data, contexts, central, ctx };
}

test('Portfolio reads Projects from CENTRAL and each visible Project source from its own PROJECT context', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint({});
  const resolves = h.calls.filter(call => call.type === 'resolve');
  assert.deepEqual(resolves.map(call => call.projectId), ['PRJ-1', 'PRJ-2']);
  const projectReads = h.calls.filter(call => call.type === 'read' && call.tableName !== 'Projects');
  assert.equal(projectReads.every(call => call.context.kind === 'PROJECT'), true);
  assert.equal(new Set(projectReads.map(call => call.context.projectId)).size, 2);
  assert.equal(result.projects.length, 2);
  assert.equal(result.kpis.totalProjects, 2);
});

test('user project assignments constrain visible projects and database resolution', () => {
  const h = makeHarness({ assignedProjectIds: ['PRJ-1'] });
  const result = h.endpoint({});
  assert.deepEqual(h.calls.filter(call => call.type === 'resolve').map(call => call.projectId), ['PRJ-1']);
  assert.deepEqual(result.projects.map(project => project.Project_ID), ['PRJ-1']);
  assert.equal(result.kpis.totalProjects, 1);
});

test('selected Project filter resolves only the selected visible Project', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint({ projectId: 'PRJ-2' });
  assert.deepEqual(h.calls.filter(call => call.type === 'resolve').map(call => call.projectId), ['PRJ-2']);
  assert.deepEqual(result.projects.map(project => project.Project_ID), ['PRJ-2']);
});

test('duplicate CENTRAL Project_ID records fail closed before PROJECT resolution', () => {
  const h = makeHarness({ duplicateProject: true });
  assert.throws(() => h.endpoint({}), /CENTRAL_PROJECT_ID_DUPLICATE/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('Portfolio permission denial prevents PROJECT resolution', () => {
  const h = makeHarness({ permissionError: true });
  assert.throws(() => h.endpoint({}), /PORTFOLIO_PERMISSION_DENIED/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('composite source permission denial prevents PROJECT resolution', () => {
  const h = makeHarness({ compositePermissionError: true });
  assert.throws(() => h.endpoint({}), /COMPOSITE_PERMISSION_DENIED/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('a visible Project source read failure aborts the portfolio response instead of understating KPIs', () => {
  const h = makeHarness({ globalViewer: true, readErrorProject: 'PRJ-2', readErrorTable: 'Risks' });
  assert.throws(() => h.endpoint({}), /READ_FAILED:PRJ-2:Risks/);
});

test('each Project progress projection receives its own local Progress_Updates evidence', () => {
  const h = makeHarness({ globalViewer: true });
  h.endpoint({});
  const projections = h.calls.filter(call => call.type === 'projection');
  assert.equal(projections.length, 2);
  assert.equal(projections.find(call => call.projectId === 'PRJ-1').evidence[0].Project_ID, 'PRJ-1');
  assert.equal(projections.find(call => call.projectId === 'PRJ-2').evidence[0].Project_ID, 'PRJ-2');
});

test('unavailable progress for any visible Project keeps average portfolio progress unavailable', () => {
  const h = makeHarness({ globalViewer: true, progressUnavailableProject: 'PRJ-2' });
  const result = h.endpoint({});
  assert.equal(result.kpis.progressUnavailableProjects, 1);
  assert.equal(result.kpis.avgPortfolioProgress, null);
  assert.equal(result.projects.find(project => project.Project_ID === 'PRJ-2').Progress_Data_Quality, 'UNAVAILABLE');
});

test('portfolio domain KPIs aggregate only the resolved visible Project records', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint({});
  assert.equal(result.kpis.delayedMilestones, 1);
  assert.equal(result.kpis.criticalRisks, 1);
  assert.equal(result.kpis.openIssues, 1);
  assert.equal(result.kpis.pendingDeliverables, 1);
});

test('archived Projects remain hidden by default', () => {
  const normal = makeHarness({ globalViewer: true, archivedSecond: true }).endpoint({});
  assert.equal(normal.projects.length, 1);
  assert.equal(normal.projects[0].Project_ID, 'PRJ-1');
});

test('string archive flags are normalized before privilege checks and filtering', () => {
  const falseFlag = makeHarness({ globalViewer: true, archivedSecond: true, role: 'Member' }).endpoint({ includeArchived: 'FALSE' });
  assert.deepEqual(falseFlag.projects.map(project => project.Project_ID), ['PRJ-1']);
  assert.throws(
    () => makeHarness({ globalViewer: true, archivedSecond: true, role: 'Member' }).endpoint({ includeArchived: 'TRUE' }),
    /archived Project Register records are restricted/
  );
});

test('manager/client/status/health/priority/search filters remain applied to visible Projects', () => {
  const result = makeHarness({ globalViewer: true }).endpoint({
    manager: 'Manager B', client: 'Client B', status: 'Delayed',
    health: 'Red', priority: 'Medium', search: 'Project Two'
  });
  assert.deepEqual(result.projects.map(project => project.Project_ID), ['PRJ-2']);
});

test('Date-valued CENTRAL project fields retain legacy yyyy-MM-dd serialization', () => {
  const h = makeHarness({ globalViewer: true });
  h.projects[0].Contract_Start_Date = new Date('2026-12-26T00:00:00Z');
  const result = h.endpoint({});
  assert.equal(result.projects[0].Contract_Start_Date, '2026-12-26');
});
