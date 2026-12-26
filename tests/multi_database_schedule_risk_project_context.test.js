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
const endpointSource = extractFunction(code, 'apiGetScheduleRiskData');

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
      Activity: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Task_Name: 'Activity One', Baseline_Finish_Date: '2026-12-25', Status: 'In Progress' }],
      Task: [{ Project_ID: 'PRJ-1', Activity_ID: 'TASK-1', Activity_Name: 'Task One', Forecast_Finish_Date: '2026-12-27', Baseline_Finish_Date: '2026-12-29', Status: 'In Progress' }],
      Milestones: [{ Project_ID: 'PRJ-1', Milestone_ID: 'MS-1', Milestone_Name: 'Milestone One', Forecast_Date: '2027-01-10', Baseline_Date: '2026-12-28', Milestone_Status: 'In Progress' }],
      Deliverables: [{ Project_ID: 'PRJ-1', Deliverable_ID: 'D-1', Deliverable_Description: 'Deliverable One', Client_Submission_Date: '2026-12-26', General_Status: 'Pending' }],
      Permits: [{ Project_ID: 'PRJ-1', Permit_ID: 'PER-1', Permit_Name: 'Permit One', Expiration_Date: '2026-12-30', Permit_Status: 'Active' }]
    },
    'PRJ-2': {
      Activity: [{ Project_ID: 'PRJ-2', Sub_WBS_ID: 'ACT-2', Task_Name: 'Activity Two', Baseline_Finish_Date: '2027-03-01', Status: 'Completed' }],
      Task: [{ Project_ID: 'PRJ-2', Activity_ID: 'TASK-2', Activity_Name: 'Task Two', Forecast_Finish_Date: '2026-12-26', Actual_Finish_Date: '2026-12-25', Status: 'In Progress' }],
      Milestones: [{ Project_ID: 'PRJ-2', Milestone_ID: 'MS-2', Milestone_Name: 'Milestone Two', Forecast_Date: '2026-12-26', Milestone_Status: 'Completed' }],
      Deliverables: [{ Project_ID: 'PRJ-2', Deliverable_ID: 'D-2', Deliverable_Description: 'Deliverable Two', Internal_Submission_Date: '2026-12-27', General_Status: 'Pending' }],
      Permits: [{ Project_ID: 'PRJ-2', Permit_ID: 'PER-2', Permit_Name: 'Permit Two', Expected_Approval_Date: '2026-12-26', Expiration_Date: '2026-12-29', Permit_Status: 'Approved' }]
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
    'assertCompositeSourcePermissions_', 'resolvePhase15TabName_', 'parsePhase15Date_',
    'isPhase15CompletedStatus_', 'Session', 'Utilities',
    endpointSource + '\nreturn apiGetScheduleRiskData;'
  )(
    host,
    { TABS: { PROJECTS: 'Projects', SUB_WBS: 'Activity', ACTIVITIES: 'Task', MILESTONES: 'Milestones', DELIVERABLES: 'Deliverables', PERMITS: 'Permits' } },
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
    kind => ({ projects: 'Projects', sub_wbs: 'Activity', tasks: 'Task', milestones: 'Milestones', deliverables: 'Deliverables', permits: 'Permits' }[kind]),
    value => {
      if (!value) return null;
      const text = String(value).trim();
      const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) return null;
      return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    },
    status => ['completed', 'complete', 'done', 'closed', 'approved', 'issued', 'delivered', 'resolved', 'cancelled'].includes(String(status || '').trim().toLowerCase()),
    { getScriptTimeZone: () => 'Asia/Manila' },
    { formatDate: date => date.toISOString().slice(0, 10) }
  );
  return { endpoint, calls, contexts, central, projects, data, ctx };
}

test('Schedule Risk reads CENTRAL Projects and each visible Project source from its own PROJECT context', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint('', { lookaheadDays: 7 });
  const reads = h.calls.filter(call => call.type === 'read');
  assert.equal(reads[0].tableName, 'Projects');
  assert.equal(reads[0].context, h.central);
  assert.equal(reads.length, 11);
  assert.equal(reads.slice(1).every(call => call.context.kind === 'PROJECT'), true);
  assert.equal(new Set(reads.slice(1).map(call => call.context.projectId)).size, 2);
  assert.equal(result.success, true);
});

test('assigned-project visibility limits PROJECT database resolution', () => {
  const h = makeHarness({ assignedProjectIds: ['PRJ-1'] });
  h.endpoint('', {});
  assert.deepEqual(h.calls.filter(call => call.type === 'resolve').map(call => call.projectId), ['PRJ-1']);
});

test('activeProjectId marks focus items but preserves all visible portfolio items', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint('PRJ-1', { lookaheadDays: 7 });
  assert.equal(result.activeProjectId, 'PRJ-1');
  assert.ok(result.items.some(item => item.projectId === 'PRJ-1' && item.isFocus));
  assert.equal(h.calls.filter(call => call.type === 'resolve').length, 2);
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

test('required source read failures propagate instead of silently returning an empty scan', () => {
  const h = makeHarness({ globalViewer: true, readErrorProject: 'PRJ-2', readErrorTable: 'Permits' });
  assert.throws(() => h.endpoint('', {}), /READ_FAILED:PRJ-2:Permits/);
});

test('lookahead window remains clamped to the supported 1-to-90-day range', () => {
  const h = makeHarness({ globalViewer: true });
  assert.equal(h.endpoint('', { lookaheadDays: 0 }).lookaheadDays, 7);
  assert.equal(h.endpoint('', { lookaheadDays: 120 }).lookaheadDays, 90);
});

test('deadline events remain sorted overdue first then due soon with expected counts', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', { lookaheadDays: 7 });
  assert.equal(result.items[0].riskLevel, 'OVERDUE');
  assert.equal(result.items[0].source, 'Activity');
  assert.equal(result.counts.total, result.items.length);
  assert.equal(result.counts.overdue, result.items.filter(item => item.riskLevel === 'OVERDUE').length);
  assert.equal(result.counts.dueSoon, result.items.filter(item => item.riskLevel === 'DUE_SOON').length);
});

test('completed and closed source records remain excluded', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', { lookaheadDays: 7 });
  assert.equal(result.items.some(item => item.recordId === 'ACT-2'), false);
  assert.equal(result.items.some(item => item.recordId === 'MS-2'), false);
});

test('forecast/baseline fallback and actual-date suppression remain unchanged', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', { lookaheadDays: 7 });
  assert.equal(result.items.some(item => item.recordId === 'TASK-2'), false);
  assert.equal(result.items.some(item => item.recordId === 'MS-1' && item.deadlineType === 'Baseline Date'), false);
});

test('permit approval and expiration event rules remain unchanged', () => {
  const result = makeHarness({ globalViewer: true }).endpoint('', { lookaheadDays: 7 });
  assert.equal(result.items.some(item => item.recordId === 'PER-2' && item.deadlineType === 'Expected Approval'), false);
  assert.equal(result.items.some(item => item.recordId === 'PER-2' && item.deadlineType === 'Expiration'), true);
});

test('invalid populated deadline dates still fail closed', () => {
  const h = makeHarness({ globalViewer: true });
  h.data['PRJ-1'].Activity[0].Baseline_Finish_Date = 'not-a-date';
  assert.throws(() => h.endpoint('', { lookaheadDays: 7 }), /invalid populated date/);
});

test('Schedule Risk no longer uses legacy active-workbook source helpers', () => {
  assert.doesNotMatch(endpointSource, /safePhase15Rows_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
});
