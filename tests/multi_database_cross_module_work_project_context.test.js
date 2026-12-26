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
const endpointSource = extractFunction(code, 'apiGetCrossModuleWorkData');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const ctx = {
    role: opts.role || 'Project Manager',
    isGlobalViewer: opts.globalViewer === true,
    assignedProjectIds: opts.assignedProjectIds || ['PRJ-1', 'PRJ-2']
  };
  const projects = [
    { Project_ID: 'PRJ-1', Project_Name: 'Project One' },
    { Project_ID: 'PRJ-2', Project_Name: 'Project Two' }
  ];
  const contexts = {
    'PRJ-1': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' }),
    'PRJ-2': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-2' })
  };
  const data = {
    'PRJ-1': {
      Activity: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Task_Name: 'Activity One', Baseline_Start_Date: '2026-12-20', Baseline_Finish_Date: '2026-12-25', Assigned_To: 'Owner A', Completion_Pct: 40, Status: 'In Progress' }],
      Milestones: [{ Project_ID: 'PRJ-1', Milestone_ID: 'MS-1', Milestone_Name: 'Milestone One', Baseline_Date: '2026-12-26', Target_Date: '2026-12-28', Owner: 'Owner B', Progress_Pct: 20, Status: 'In Progress' }],
      Deliverables: [{ Project_ID: 'PRJ-1', Deliverable_ID: 'D-1', Deliverable_Name: 'Deliverable One', Start_Date: '2026-12-20', Due_Date: '2026-12-27', Owner: 'Owner C', Completion_Pct: 70, Status: 'In Progress' }],
      Permits: [{ Project_ID: 'PRJ-1', Permit_ID: 'PER-1', Permit_Name: 'Permit One', Submitted_Date: '2026-12-21', Expiry_Date: '2026-12-30', Owner: 'Owner D', Completion_Pct: 10, Status: 'In Progress' }]
    },
    'PRJ-2': {
      Activity: [{ Project_ID: 'PRJ-2', Sub_WBS_ID: 'ACT-2', Task_Name: 'Activity Two', Baseline_Start_Date: '2026-12-20', Baseline_Finish_Date: '2026-12-25', Assigned_To: 'Owner E', Completion_Pct: 0, Status: 'Completed' }],
      Milestones: [{ Project_ID: 'PRJ-2', Milestone_ID: 'MS-2', Milestone_Name: 'Milestone Two', Target_Date: '2026-12-28', Status: 'In Progress' }],
      Deliverables: [{ Project_ID: 'PRJ-2', Deliverable_ID: 'D-2', Deliverable_Name: 'Deliverable Two', Due_Date: '2026-12-29', Status: 'Approved' }],
      Permits: [{ Project_ID: 'PRJ-2', Permit_ID: 'PER-2', Permit_Name: 'Permit Two', Due_Date: '2026-12-30', Status: 'Cancelled' }]
    }
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: ctx };
    },
    resolveProjectDatabaseContext_(centralContext, authContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve', projectId, moduleName, action });
      if (opts.resolveErrorProject === projectId) throw new Error('RESOLVE_FAILED:' + projectId);
      assert.equal(centralContext, central);
      assert.equal(authContext, ctx);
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
        return opts.duplicateProject ? projects.concat([projects[0]]) : projects;
      }
      assert.equal(context.kind, 'PROJECT');
      return data[context.projectId][tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPrivilegedManagementRole_', 'assertPermission_',
    'assertCompositeSourcePermissions_', 'resolvePhase11TabName_', 'resolvePhase15TabName_',
    'isPhase20DoneStatus_', 'parsePhase20DateSafe_', 'formatPhase20DateIso_',
    endpointSource + '\nreturn apiGetCrossModuleWorkData;'
  )(
    host,
    { TABS: { PROJECTS: 'Projects', SUB_WBS: 'Activity', MILESTONES: 'Milestones', DELIVERABLES: 'Deliverables', PERMITS: 'Permits' } },
    projectId => {
      calls.push({ type: 'privileged', projectId });
      if (opts.privilegedError) throw new Error('PRIVILEGED_ROLE_DENIED');
      return ctx;
    },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError) throw new Error('PROJECT_VIEW_DENIED');
      return ctx;
    },
    (context, modules) => {
      calls.push({ type: 'composite-permission', modules });
      if (opts.compositePermissionError) throw new Error('SOURCE_VIEW_DENIED');
      return true;
    },
    kind => kind === 'projects' ? 'Projects' : kind,
    kind => ({ sub_wbs: 'Activity', milestones: 'Milestones', deliverables: 'Deliverables', permits: 'Permits' }[kind]),
    status => ['completed', 'complete', 'done', 'closed', 'approved', 'issued', 'delivered', 'resolved', 'cancelled'].includes(String(status || '').trim().toLowerCase()),
    value => {
      if (!value) return null;
      const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
    },
    date => date ? date.toISOString().slice(0, 10) : ''
  );
  return { endpoint, calls, contexts, central, projects, data, ctx };
}

test('Cross-Module Work reads CENTRAL Projects and each visible source from its own PROJECT context', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint('', { lookaheadDays: 7 });
  const reads = h.calls.filter(call => call.type === 'read');
  assert.equal(reads[0].tableName, 'Projects');
  assert.equal(reads[0].context, h.central);
  assert.equal(reads.length, 9);
  assert.equal(reads.slice(1).every(call => call.context.kind === 'PROJECT'), true);
  assert.equal(new Set(reads.slice(1).map(call => call.context.projectId)).size, 2);
  assert.equal(result.success, true);
});

test('assigned-project visibility limits PROJECT resolution', () => {
  const h = makeHarness({ assignedProjectIds: ['PRJ-1'] });
  h.endpoint('', {});
  assert.deepEqual(h.calls.filter(call => call.type === 'resolve').map(call => call.projectId), ['PRJ-1']);
});

test('activeProjectId remains a focus/scope input without bypassing visible-project resolution', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint('PRJ-1', { lookaheadDays: 7 });
  assert.equal(result.activeProjectId, 'PRJ-1');
  assert.equal(h.calls.filter(call => call.type === 'resolve').length, 2);
  assert.ok(result.items.some(item => item.projectId === 'PRJ-1'));
});

test('privileged management, Projects.view and composite source gates precede PROJECT resolution', () => {
  const a = makeHarness({ privilegedError: true });
  assert.throws(() => a.endpoint('', {}), /PRIVILEGED_ROLE_DENIED/);
  assert.equal(a.calls.some(call => call.type === 'resolve'), false);
  const b = makeHarness({ permissionError: true });
  assert.throws(() => b.endpoint('', {}), /PROJECT_VIEW_DENIED/);
  assert.equal(b.calls.some(call => call.type === 'resolve'), false);
  const c = makeHarness({ compositePermissionError: true });
  assert.throws(() => c.endpoint('', {}), /SOURCE_VIEW_DENIED/);
  assert.equal(c.calls.some(call => call.type === 'resolve'), false);
});

test('duplicate CENTRAL Project_ID records fail closed before PROJECT reads', () => {
  const h = makeHarness({ duplicateProject: true });
  assert.throws(() => h.endpoint('', {}), /CENTRAL_PROJECT_ID_DUPLICATE/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('required PROJECT source read failures propagate', () => {
  const h = makeHarness({ globalViewer: true, readErrorProject: 'PRJ-2', readErrorTable: 'Permits' });
  assert.throws(() => h.endpoint('', {}), /READ_FAILED:PRJ-2:Permits/);
});

test('lookahead days remain clamped to 1 through 90 with seven-day default', () => {
  const h = makeHarness({ globalViewer: true });
  assert.equal(h.endpoint('', { lookaheadDays: 0 }).lookaheadDays, 7);
  assert.equal(h.endpoint('', { lookaheadDays: 120 }).lookaheadDays, 90);
});

test('done statuses remain DONE and zero completion is promoted to 100 percent', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', {});
  const done = result.items.find(item => item.recordId === 'ACT-2');
  assert.equal(done.riskState, 'DONE');
  assert.equal(done.progressPct, 100);
});

test('date fields, owner, progress and status are retained in each cross-module item', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', {});
  const activity = result.items.find(item => item.recordId === 'ACT-1');
  assert.equal(activity.startDate, '2026-12-20');
  assert.equal(activity.endDate, '2026-12-25');
  assert.equal(activity.owner, 'Owner A');
  assert.equal(activity.progressPct, 40);
  assert.equal(activity.status, 'In Progress');
});

test('date fallback priority remains first valid configured field', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', {});
  const milestone = result.items.find(item => item.recordId === 'MS-1');
  assert.equal(milestone.startDate, '2026-12-26');
  assert.equal(milestone.endDate, '2026-12-28');
});

test('completed/approved/cancelled records retain DONE behavior', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', {});
  assert.equal(result.items.find(item => item.recordId === 'D-2').riskState, 'DONE');
  assert.equal(result.items.find(item => item.recordId === 'PER-2').riskState, 'DONE');
});

test('invalid dates remain null rather than producing invalid output dates', () => {
  const h = makeHarness({ globalViewer: true });
  h.data['PRJ-1'].Activity[0].Baseline_Finish_Date = 'not-a-date';
  const result = h.endpoint('', {});
  const activity = result.items.find(item => item.recordId === 'ACT-1');
  assert.equal(activity.endDate, '');
  assert.equal(activity.riskState, 'ON_TRACK');
});

test('Cross-Module Work no longer uses legacy active-workbook source helpers', () => {
  assert.doesNotMatch(endpointSource, /safePhase11Records_|safePhase15Rows_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
});
