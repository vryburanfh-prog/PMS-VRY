'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.join(__dirname, '..', 'SOURCE_CODE');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = [fs.readFileSync(path.join(root, 'Code.gs'), 'utf8'), fs.readFileSync(path.join(root, 'ProjectControlsRegistry.gs'), 'utf8'), fs.readFileSync(path.join(root, 'PmoDigestTriggers.gs'), 'utf8'), fs.readFileSync(path.join(root, 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(root, 'PmoSnapshots.gs'), 'utf8'), fs.readFileSync(path.join(root, 'ClientPresentation.gs'), 'utf8')].join('\n');
const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(root, 'ProgressMeasurement.gs'), 'utf8');
const digestLedger = fs.readFileSync(path.join(root, 'DigestDispatchLedger.gs'), 'utf8');
const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');

function extractFunction(source, name) {
  const asyncMarker = 'async function ' + name + '(';
  const marker = source.includes(asyncMarker) ? asyncMarker : 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  if (typeof sandbox.showSystemConfirmation_ !== 'function') {
    sandbox.showSystemConfirmation_ = message => Promise.resolve(
      typeof sandbox.confirm === 'function' ? sandbox.confirm(message) : true
    );
  }
  if (typeof sandbox.showSystemInput_ !== 'function') {
    sandbox.showSystemInput_ = (message, defaultValue) => Promise.resolve(
      typeof sandbox.prompt === 'function' ? sandbox.prompt(message, defaultValue) :
        (defaultValue === undefined ? 'test reason' : defaultValue)
    );
  }
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('SYSTEM NOTIFICATION: application alerts use the accessible in-app dialog instead of the Apps Script origin alert', () => {
  const state = { message: '', hidden: true, ariaHidden: 'true', focused: false };
  const nodes = {
    'pmo-system-notification': {
      classList: {
        remove(name) { if (name === 'hidden') state.hidden = false; },
        add(name) { if (name === 'hidden') state.hidden = true; }
      },
      setAttribute(name, value) { if (name === 'aria-hidden') state.ariaHidden = value; }
    },
    'pmo-system-notification-message': {
      set textContent(value) { state.message = value; }
    },
    'pmo-system-notification-ok': {
      focus() { state.focused = true; }
    }
  };
  const notify = loadFunction(html, 'showSystemNotification_', {
    document: { getElementById: id => nodes[id] },
    console: { error() {} }
  });
  notify('Project save outcome requires verification.\\nInspect Audit_Logs before retrying.');
  assert.equal(state.message, 'Project save outcome requires verification.\\nInspect Audit_Logs before retrying.');
  assert.equal(state.hidden, false);
  assert.equal(state.ariaHidden, 'false');
  assert.equal(state.focused, true);
  assert.match(html, /id="pmo-system-notification-title"[^>]*>SYSTEM NOTIFICATION</);
  assert.match(html, /role="alertdialog" aria-modal="true"/);
  assert.ok(html.includes('window.alert = function (message)'));
  assert.ok(html.includes('messageElement.textContent = String('));
});

test('SYSTEM NOTIFICATION: dismissing the dialog hides it and updates its accessible state', () => {
  const state = { hidden: false, ariaHidden: 'false' };
  const dialog = {
    classList: { add(name) { if (name === 'hidden') state.hidden = true; } },
    setAttribute(name, value) { if (name === 'aria-hidden') state.ariaHidden = value; }
  };
  const close = loadFunction(html, 'closeSystemNotification_', {
    document: { getElementById: id => id === 'pmo-system-notification' ? dialog : null }
  });
  close();
  assert.equal(state.hidden, true);
  assert.equal(state.ariaHidden, 'true');
});

test('F01: cancelling either Progress Log review confirmation makes no review API call', async () => {
  const review = loadFunction(html, 'reviewDailyLog', {
    APP_STATE: { selectedProjectId: 'P1', phase8State: { activeSubTab: 'logs', logs: [{ Log_ID: 'LOG-1', Activity_ID: 'TASK-1' }] } },
    showSystemConfirmation_: () => Promise.resolve(false),
    alert() {},
    PMS_SERVER_RUN: {
      withSuccessHandler() { throw new Error('Review RPC must not be configured after cancellation'); },
      withFailureHandler() { throw new Error('Review RPC must not be configured after cancellation'); }
    }
  });
  await assert.doesNotReject(() => review('LOG-1', 'Approved'));
  await assert.doesNotReject(() => review('LOG-1', 'Rejected'));
});

test('F04: Gantt measured-progress authorization uses initialized permission context', () => {
  let checkedRole = '';
  const quickUpdate = loadFunction(code, 'apiQuickUpdateGanttActivityLocked_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities_Schedule' } },
    findRecordRowById_: () => ({
      Activity_ID: 'TASK-1', Project_ID: 'P1', Is_Archived: false,
      Progress_Measurement_Method: 'MANUAL_PERCENT'
    }),
    isTruthySheetFlag_: () => false,
    assertPermission_: () => ({ role: 'Project Coordinator', email: 'user@example.invalid' }),
    isPrivilegedProjectRole_: role => { checkedRole = role; return false; }
  });
  assert.throws(
    () => quickUpdate('TASK-1', { Actual_Progress: 35 }),
    /privileged manual progress correction requires a documented reason/
  );
  assert.equal(checkedRole, 'Project Coordinator');
});

test('F05: mutation response confirmation requires explicit success and matching record identity/scope', () => {
  const confirmResponse = loadFunction(html, 'isConfirmedMutationResponse_');
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), true);
  assert.equal(confirmResponse({
    success: false,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-002', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P2' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse(null, 'item', 'Procurement_ID', '', 'P1'), false);
});

test('F05: all audited save forms validate the returned entity before reset or success navigation', () => {
  const requiredContracts = [
    /isConfirmedMutationResponse_\(res, 'project', 'Project_ID', editingId/,
    /isConfirmedMutationResponse_\(res, 'mainWbs', 'Main_WBS_ID', payload\.Main_WBS_ID/,
    /isConfirmedMutationResponse_\(res, 'subWbs', 'Sub_WBS_ID', payload\.Sub_WBS_ID/,
    /isConfirmedMutationResponse_\(res, 'activity', 'Activity_ID', payload\.Activity_ID/,
    /isConfirmedMutationResponse_\(res, 'log', 'Log_ID', payload\.Log_ID/,
    /isConfirmedMutationResponse_\(res, 'report', 'Report_ID', payload\.Report_ID/,
    /isConfirmedMutationResponse_\(res, 'record', recordIdField, editingId/,
    /isConfirmedMutationResponse_\(res, 'item', 'Procurement_ID', payload\.Procurement_ID/,
    /isConfirmedMutationResponse_\(res, 'item', 'Financial_ID', payload\.Financial_ID/
  ];
  for (const contract of requiredContracts) assert.match(html, contract);
  assert.match(html, /function mutationConfirmationFailureMessage_\(/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'project'/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'mainWbs'/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'subWbs'/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'activity'/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'log'/);
  assert.match(html, /mutationConfirmationFailureMessage_\(res, 'report'/);
});



test('F05: Project Controls registry saves use the server-provided identity field for all seven registries', () => {
  const handler = extractFunction(html, 'submitControlsRegistryForm');
  const expected = {
    Milestones: 'Milestone_ID',
    Deliverables: 'Deliverable_ID',
    Permits: 'Permit_ID',
    Risks: 'Risk_ID',
    Issues: 'Issue_ID',
    Repository: 'Repository_ID',
    Approvals: 'Approval_ID'
  };
  assert.match(handler, /const recordIdField = String\(APP_STATE\.registryState && APP_STATE\.registryState\.idCol \|\| ''\)\.trim\(\)/);
  assert.match(handler, /if \(!recordIdField\)[\s\S]{0,220}No save request was sent/);
  assert.match(handler, /if \(editingId\) payload\[recordIdField\] = editingId/);
  assert.match(handler, /isConfirmedMutationResponse_\(res, 'record', recordIdField, editingId, requestedProjectId\)/);
  assert.match(handler, /mutationConfirmationFailureMessage_\(res, 'record', recordIdField, editingId, requestedProjectId/);
  assert.doesNotMatch(handler, /schema\.idCol|payload\[undefined\]/);
  const config = extractFunction(code, 'getControlsRegistryConfig_');
  assert.match(config, /return\s+\{/);
  assert.doesNotMatch(code, /^const CONTROLS_REGISTRY_CONFIG\s*=/m);
  Object.entries(expected).forEach(([registry, idField]) => {
    assert.match(config, new RegExp("'" + registry + "'\\s*:\\s*\\{[\\s\\S]{0,180}idCol:\\s*'" + idField + "'"));
  });
});

test('F09: Project Controls and Team Workload deletes require typed identity-bound confirmations', () => {
  const projectDelete = extractFunction(code, 'apiDeleteProjectControlRecordLocked_');
  const workloadDelete = extractFunction(code, 'apiDeleteTeamWorkloadAssignmentLocked_');
  assert.match(projectDelete, /status:\s*'DELETED'/);
  assert.match(projectDelete, /entityType:\s*registryKey/);
  assert.match(projectDelete, /recordId:\s*String\(recordId\)/);
  assert.match(projectDelete, /projectId:\s*pid/);
  assert.match(workloadDelete, /status:\s*'DELETED'/);
  assert.match(workloadDelete, /entityType:\s*'Team_Workload'/);
  assert.match(workloadDelete, /recordId:\s*String\(assignmentId\)/);
  assert.match(workloadDelete, /projectId:\s*pid/);
  assert.match(html, /res\.success === true[\s\S]{0,100}res\.status === 'DELETED'/);
  assert.match(html, /String\(res\.recordId \|\| ''\) === String\(recordId\)/);
  assert.match(html, /String\(res\.entityType \|\| ''\) === requestedRegistryKey/);
  assert.match(html, /String\(res\.recordId \|\| ''\) === String\(assignmentId\)/);
  assert.match(html, /String\(res\.entityType \|\| ''\) === 'Team_Workload'/);
});

test('F10: all four Project Controls and Team Workload mutations use the shared lock boundary', () => {
  for (const name of [
    'apiSaveProjectControlRecord',
    'apiDeleteProjectControlRecord',
    'apiSaveTeamWorkloadAssignment',
    'apiDeleteTeamWorkloadAssignment'
  ]) {
    const wrapper = extractFunction(code, name);
    assert.match(wrapper, /withWbsExecutionMutationLock_/);
    assert.match(wrapper, /Locked_/);
  }
  assert.match(code, /function withWbsExecutionMutationLock_\(callback\)/);
  assert.match(code, /const ownsLock = !lock\.hasLock\(\)/);
});


test('F12: escalation upsert executes inside the shared mutation lock', () => {
  const wrapper = extractFunction(code, 'apiUpsertEscalationItem');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiUpsertEscalationItemLocked_/);
  assert.match(code, /function apiUpsertEscalationItemLocked_\(payload, activeProjectId\)/);
});


test('F05/F11: snapshot UI requires matching request key, project scope and snapshot identity', () => {
  const validate = loadFunction(html, 'isConfirmedSnapshotMutation_');
  const row = { Snapshot_ID: 'SNP-1', Request_Key: 'req-1', Project_ID: 'P1' };
  const valid = {
    success: true,
    activeProjectId: 'P1',
    snapshots: [row],
    mutation: { success: true, status: 'CAPTURED', snapshotId: 'SNP-1', requestKey: 'req-1', projectId: 'P1' }
  };
  assert.equal(validate(valid, 'req-1', 'P1'), true);
  assert.equal(validate(valid, 'wrong-key', 'P1'), false);
  assert.equal(validate(valid, 'req-1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'req-1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { snapshots: [] }), 'req-1', 'P1'), false);
  const replay = {
    success: true,
    activeProjectId: 'P1',
    snapshots: [],
    mutation: { success: true, status: 'ALREADY_CAPTURED', snapshotId: 'SNP-OLD', requestKey: 'req-1', projectId: 'P1' }
  };
  assert.equal(validate(replay, 'req-1', 'P1'), true);
});

test('F05/F13: escalation UI requires matching identity, scope, status and linked projects', () => {
  const validate = loadFunction(html, 'isConfirmedEscalationMutation_');
  const row = { Escalation_ID: 'ESC-1', Scope_Type: 'PORTFOLIO', Project_ID: '', Status: 'RESOLVED', Linked_Project_IDs: ['P1', 'P2'] };
  const valid = {
    success: true,
    activeProjectId: 'P1',
    escalations: [row],
    mutation: { success: true, status: 'UPDATED', escalationId: 'ESC-1', scopeType: 'PORTFOLIO', projectId: '', linkedProjectIds: ['P1', 'P2'] }
  };
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P2', 'P1'], 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P1', 'P2'], 'P1'), false);
  assert.equal(validate(valid, 'ESC-2', 'PORTFOLIO', '', 'RESOLVED', ['P1', 'P2'], 'P1'), false);
  assert.equal(validate(valid, 'ESC-1', 'PROJECT', 'P1', 'RESOLVED', [], 'P1'), false);
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'OPEN', ['P1', 'P2'], 'P1'), false);
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P1'], 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { escalations: [] }), 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P1', 'P2'], 'P1'), false);
});

test('F05: snapshot and escalation mutation callers require their identity-bound confirmation helpers', () => {
  assert.match(html, /isConfirmedSnapshotMutation_\(res, payload\.Idempotency_Key, requestedProjectId\)/);
  assert.match(html, /isConfirmedEscalationMutation_\(res, row\.Escalation_ID[\s\S]{0,260}requestedActiveProjectId/);
  assert.match(html, /isConfirmedEscalationMutation_\(res, payload\.Escalation_ID[\s\S]{0,260}requestedActiveProjectId/);
});


test('F05: password reset confirmation must match the requested User_ID', () => {
  const body = extractFunction(html, 'resetPasswordForUser_');
  assert.match(body, /res\.success !== true \|\| String\(res\.userId \|\| ''\) !== String\(userId\)/);
  assert.match(html, /Do not share the entered temporary password unless a later verified reset confirms it/);
});


test('F05: Team Workload, Finance, Procurement and Weekly Report mutations verify typed identity and Project scope', () => {
  assert.match(html, /String\(res\.assignment\.Assigned_Project_ID \|\| ''\) === requestedProjectId/);
  assert.match(html, /res\.success === true[\s\S]{0,120}res\.status === 'DELETED'[\s\S]{0,180}String\(res\.entityType \|\| ''\) === 'Procurement'[\s\S]{0,180}res\.recordId[\s\S]{0,140}res\.projectId/);
  assert.match(html, /res\.success === true[\s\S]{0,120}res\.status === 'DELETED'[\s\S]{0,180}String\(res\.entityType \|\| ''\) === 'Financial_Monitoring'[\s\S]{0,180}res\.recordId[\s\S]{0,140}res\.projectId/);
  assert.match(html, /res\.status === expectedStatus[\s\S]{0,180}res\.reportId[\s\S]{0,180}res\.projectId/);
  assert.match(html, /expectedStatus !== 'VOIDED'[\s\S]{0,160}res\.report\.Report_Status/);
  assert.match(code, /status: 'DELETED', entityType: 'Procurement', recordId: String\(procurementId\), projectId: pid/);
  assert.match(code, /status: 'DELETED', entityType: 'Financial_Monitoring', recordId: String\(financialId\), projectId: pid/);
  assert.match(code, /status: 'DELETED', reportId: String\(reportId\), projectId: pid/);
  assert.match(code, /status: 'VOIDED', reportId: String\(reportId\), projectId: pid, report: attempted/);
});


test('F36: Cross-Module Work uses canonical Activity baseline dates and actual finish fallback', () => {
  const api = loadFunction(code, 'apiGetCrossModuleWorkData', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ isGlobalViewer: true, assignedProjectIds: [] }),
    assertCompositeSourcePermissions_: () => true,
    safePhase11Records_: () => [{ Project_ID: 'P1', Project_Name: 'Project One' }],
    resolvePhase11TabName_: kind => kind,
    resolvePhase15TabName_: kind => kind,
    safePhase15Rows_: () => [
      {
        Sub_WBS_ID: 'ACT-OVERDUE', Project_ID: 'P1', Task_Name: 'Baseline overdue',
        Baseline_Start_Date: '2026-12-01', Baseline_Finish_Date: '2026-12-20',
        Status: 'In Progress'
      },
      {
        Sub_WBS_ID: 'ACT-SOON', Project_ID: 'P1', Task_Name: 'Baseline due soon',
        Baseline_Start_Date: '2026-12-15', Baseline_Finish_Date: '2026-12-25',
        Status: 'In Progress'
      },
      {
        Sub_WBS_ID: 'ACT-ACTUAL', Project_ID: 'P1', Task_Name: 'Actual finish fallback',
        Actual_Finish_Date: '2026-12-26', Status: 'In Progress'
      }
    ],
    isPhase20DoneStatus_: status => String(status).toLowerCase() === 'completed',
    parsePhase20DateSafe_: value => {
      if (!value) return null;
      const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) return null;
      return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    },
    formatPhase20DateIso_: date => date ? date.toISOString().slice(0, 10) : '',
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : ['2026-12-21T12:00:00Z'])); }
    }
  });
  const result = api('', { lookaheadDays: 7 });
  assert.equal(result.success, true);
  const overdue = result.items.find(item => item.recordId === 'ACT-OVERDUE');
  assert.equal(overdue.startDate, '2026-12-01');
  assert.equal(overdue.endDate, '2026-12-20');
  assert.equal(overdue.riskState, 'OVERDUE');
  assert.equal(overdue.daysDelta, -1);
  const dueSoon = result.items.find(item => item.recordId === 'ACT-SOON');
  assert.equal(dueSoon.startDate, '2026-12-15');
  assert.equal(dueSoon.endDate, '2026-12-25');
  assert.equal(dueSoon.riskState, 'DUE_SOON');
  const actualFallback = result.items.find(item => item.recordId === 'ACT-ACTUAL');
  assert.equal(actualFallback.endDate, '2026-12-26');
  assert.equal(actualFallback.riskState, 'DUE_SOON');
});

test('F36: Activity date candidates retain legacy aliases after canonical baseline fields', () => {
  const body = extractFunction(code, 'apiGetCrossModuleWorkData');
  assert.match(body, /startFields:\s*\['Baseline_Start_Date', 'Planned_Start_Date', 'Start_Date', 'Actual_Start_Date'\]/);
  assert.match(body, /endFields:\s*\['Baseline_Finish_Date', 'Planned_Finish_Date', 'Target_End_Date', 'End_Date', 'Finish_Date', 'Due_Date', 'Actual_Finish_Date'\]/);
});

test('F37: Project Overview preserves unavailable Module progress and earned weight as null', () => {
  const body = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(body, /const effectiveActual = progressSummary\.available && moduleSummary \? Number\(moduleSummary\.actual\) : null;/);
  assert.match(body, /Earned_Weight: effectiveActual === null \? null : mainAssignedShare\(w\) \* effectiveActual \/ 100/);
  assert.match(body, /Overall_Actual_Progress: progressSummary\.available \? progressSummary\.overallActual : null/);
});

test('F37: Project Overview formats unavailable progress as N/A while preserving valid zero', () => {
  const formatter = extractFunction(html, 'formatProjectProgress_');
  const valueParser = extractFunction(html, 'portfolioProgressValue_');
  assert.match(valueParser, /value === null \|\| value === undefined \|\| value === ''\) return null/);
  assert.match(valueParser, /Number\.isFinite\(numeric\) \? numeric : null/);
  assert.ok(formatter.includes("numeric === null ? 'N/A' : numeric.toFixed(1) + '%'"));
  const renderer = extractFunction(html, 'renderProjectOverview_');
  assert.match(renderer, /formatProjectProgress_\(r\.Actual_Progress\)/);
  assert.match(renderer, /\$\{formatProjectProgress_\(r\.Earned_Weight\)\} \/ \$\{formatProjectProgress_\(r\.Assigned_Weight\)\}/);
});

test('F38: Portfolio API exposes the unavailable progress count in its KPI contract', () => {
  const body = extractFunction(code, 'apiGetPortfolioData');
  assert.match(body, /let progressUnavailableCount = 0;/);
  assert.match(body, /progressUnavailableCount\+\+/);
  assert.match(body, /progressUnavailableProjects: progressUnavailableCount/);
  assert.match(body, /Filter projects by user access scope first/);
  assert.match(body, /visibleProjects = visibleProjects\.map\(function\(project\)/);
});

test('F38: Portfolio KPI renderer consumes the unavailable progress count', () => {
  const renderer = extractFunction(html, 'renderKPIs');
  assert.match(renderer, /label: 'Progress Unavailable', val: formatPortfolioKpiValue_\(k\.progressUnavailableProjects, \{ maximumFractionDigits: 0 \}\)/);
});

test('F39: Gantt excludes archived Module, Activity and Task rows using shared archive semantics', () => {
  const body = extractFunction(code, 'apiGetGanttAndBaselines');
  assert.equal((body.match(/!isTruthySheetFlag_\(r\.Is_Archived\)/g) || []).length, 3);
  assert.doesNotMatch(body, /String\(r\.Is_Archived \|\| ''\)\.toUpperCase\(\) !== 'TRUE'/);
});

test('F39: WBS/Schedule and Gantt use the same archive flag helper for hierarchy rows', () => {
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  const schedule = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  assert.equal((gantt.match(/!isTruthySheetFlag_\(r\.Is_Archived\)/g) || []).length, 3);
  assert.equal((schedule.match(/!isTruthySheetFlag_\(r\.Is_Archived\)/g) || []).length, 3);
});

test('F40: Progress, Team Workload, Controls Registry and Procurement read models share archive semantics', () => {
  const expected = {
    apiGetProgressAndWeeklyReports: 3,
    apiGetTeamWorkloadData: 2,
    apiGetProjectControlRegistry: 2,
    apiGetProcurementFinancialData: 1
  };
  Object.entries(expected).forEach(([name, count]) => {
    const body = extractFunction(code, name);
    assert.equal((body.match(/!isTruthySheetFlag_\([msa]\.Is_Archived\)/g) || []).length, count, name);
    assert.doesNotMatch(body, /String\([msa]\.Is_Archived \|\| ''\)\.toUpperCase\(\) !== 'TRUE'/, name);
  });
});

test('F41: Portfolio hides archived Projects using shared archive flag semantics', () => {
  const body = extractFunction(code, 'apiGetPortfolioData');
  assert.match(body, /if \(!filters\.includeArchived\)\s*\{\s*visibleProjects = visibleProjects\.filter\(p => !isTruthySheetFlag_\(p\.Is_Archived\)\);/);
  assert.match(body, /if \(filters\.includeArchived && !isPrivilegedProjectRole_\(ctx\.role\)\)/);
});

test('F42: Database import preflight uses shared archive semantics for active hierarchy validation', () => {
  const body = extractFunction(code, 'buildDatabaseImportPreflight_');
  assert.equal((body.match(/isTruthySheetFlag_\(/g) || []).length, 9);
  assert.doesNotMatch(body, /Is_Archived[^\n]*(?:toUpperCase\(\)|trim\(\)\.toUpperCase\(\))/);
});

test('F43: Project Controls scope, WBS projection, parent validation and progress summary share archive semantics', () => {
  const controls = extractFunction(code, 'assertProjectControlWbsScope_');
  const projection = extractFunction(database, 'buildProjectWbsProgressProjection_');
  const parents = extractFunction(database, 'validateTaskParentChain_');
  const summary = extractFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_');
  assert.equal((controls.match(/isTruthySheetFlag_\(/g) || []).length, 2);
  assert.equal((projection.match(/isTruthySheetFlag_\(/g) || []).length, 1);
  assert.equal((parents.match(/isTruthySheetFlag_\(/g) || []).length, 3);
  assert.equal((summary.match(/isTruthySheetFlag_\(/g) || []).length, 2);
});

test('F44: Frontend WBS, Gantt and Project Register share TRUE/YES/1 archive semantics', () => {
  const helper = extractFunction(html, 'isArchivedFlag_');
  assert.match(helper, /value === true/);
  assert.match(helper, /normalized === 'TRUE' \|\| normalized === 'YES' \|\| normalized === '1'/);
  assert.equal((html.match(/!isArchivedFlag_\((?:x|task)\.Is_Archived\)/g) || []).length, 2);
  assert.match(html, /const archived = isArchivedFlag_\(p\.Is_Archived\)/);
  assert.match(html, /const archived = project && isArchivedFlag_\(project\.Is_Archived\)/);
});

test('B39: WBS Schedule response fields are consumed by the active hierarchy and dependency UI', () => {
  const api = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  const loader = extractFunction(html, 'loadProjectWbsSchedule');
  const dropdowns = extractFunction(html, 'populateWbsDropdowns');
  const activityFilter = extractFunction(html, 'onActivityMainWbsChange');
  const tree = extractFunction(html, 'renderWbsTree');
  const dependencies = extractFunction(html, 'renderDependenciesTable');
  const editGate = extractFunction(html, 'canEditScheduleActivity_');
  [
    /success: true/, /mainWbs: responseMainWbs/,
    /subWbs: responseSubWbs/, /activities: responseActivities/,
    /progressIntegrity:/, /dependencies: responseDependencies/, /dependencyIntegrity:/,
    /canManageWbs:/, /canCreateActivities:/, /canEditActivities:/
  ].forEach(pattern => assert.match(api, pattern));
  assert.match(loader, /APP_STATE\.wbsData = res/);
  assert.match(loader, /populateWbsDropdowns\(\)/);
  assert.match(loader, /renderWbsTree\(\)/);
  assert.match(loader, /renderDependenciesTable\(\)/);
  assert.match(dropdowns, /mainWbs\.map/);
  assert.match(dropdowns, /actSubSel\.disabled = true/);
  assert.match(activityFilter, /subWbs \|\| \[\]\)\.filter\(x => String\(x\.Parent_Main_WBS_ID\) === String\(mainId\)\)/);
  assert.match(activityFilter, /rows\.map/);
  assert.match(activityFilter, /subSel\.disabled = !mainId \|\| rows\.length === 0/);
  assert.match(tree, /const \{ mainWbs, subWbs, activities \} = APP_STATE\.wbsData/);
  assert.match(tree, /APP_STATE\.wbsData\.canManageWbs/);
  assert.match(dependencies, /APP_STATE\.wbsData\.dependencies/);
  assert.match(dependencies, /APP_STATE\.wbsData\.dependencyIntegrity/);
  assert.match(editGate, /data\.canEditActivities/);
});

test('B39: Gantt response fields are consumed by the Gantt loader, integrity panels and edit gates', () => {
  const api = extractFunction(code, 'apiGetGanttAndBaselines');
  const loader = extractFunction(html, 'loadGanttAndBaselines');
  const renderer = extractFunction(html, 'renderInteractiveGantt');
  [
    /responseProject = stripInternalSheetRowIndex_/, /mainWbs: responseMainWbs/, /subWbs: responseSubWbs/,
    /activities: responseActivities/, /progressIntegrity:/, /orphanTaskCount:/,
    /dependencies: responseDependencies/, /dependencyIntegrity:/, /baselines: responseBaselines/,
    /canEdit:/, /canManageControls:/, /canApprove:/
  ].forEach(pattern => assert.match(api, pattern));
  assert.match(loader, /APP_STATE\.ganttData = res/);
  assert.match(loader, /res\.canApprove/);
  assert.doesNotMatch(loader, /res\.canManageControls/);
  assert.match(loader, /res\.project\.Progress_Data_Quality/);
  assert.match(loader, /res\.baselines/);
  assert.match(renderer, /APP_STATE\.ganttData\.orphanTaskCount/);
  assert.match(renderer, /APP_STATE\.ganttData\.orphanTasks/);
  assert.match(renderer, /APP_STATE\.ganttData\.dependencyIntegrity/);
  assert.match(renderer, /const \{ mainWbs, subWbs, activities, dependencies, baselines \} = APP_STATE\.ganttData/);
  assert.doesNotMatch(renderer, /canEditLeafActivity/);
});

test('F118: Gantt view-only roles see Baseline Comparison only; Weighted Progress waits for approval permission', () => {
  const loader = extractFunction(html, 'loadGanttAndBaselines');
  assert.match(html, /<section id="gantt-rollup-controls"[^>]*class="hidden /,
    'Weighted Progress must be hidden before the asynchronous permission response');
  assert.match(html, /<section id="gantt-baseline-controls"/,
    'Baseline Comparison remains part of the initial Gantt workspace');
  assert.match(loader, /const canApprove = Boolean\(res\.canApprove\)/);
  assert.match(loader, /rollupControls\.classList\.toggle\('hidden', !canApprove\)/);
  assert.match(loader, /methodSel\.disabled = !canApprove/);
  assert.match(loader, /recalculateButton\.disabled = !canApprove/);
  assert.match(loader, /captureBaselineButton\.classList\.toggle\('hidden', !canApprove\)/);
  assert.match(html, /id="gantt-rollup-controls"/);
  assert.match(html, /data-gantt-weighting-description/);
});

test('F107: Gantt loader ignores responses after a Project switch', () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let failureHandler = null;
  const alerts = [];
  const container = { innerHTML: '' };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiGetGanttAndBaselines(projectId) { assert.equal(projectId, 'P1'); }
  };
  const load = loadFunction(html, 'loadGanttAndBaselines', {
    APP_STATE: state,
    document: { getElementById: id => id === 'ws-tab-content' ? container : null },
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message))
  });

  load();
  state.selectedProjectId = 'P2';
  successHandler({ success: true, project: { Project_ID: 'P1' } });
  failureHandler({ message: 'late failure' });

  assert.equal(state.ganttData, undefined, 'A stale P1 response must not replace P2 Gantt state');
  assert.equal(container.innerHTML, '', 'A stale response must not alter the current workspace');
  assert.equal(alerts.length, 0, 'A stale failure must not alert in the new Project');
});

test('F107: Gantt loader rejects superseded and mismatched Project responses', () => {
  const state = { selectedProjectId: 'P1' };
  const successHandlers = [];
  const container = { innerHTML: '' };
  const rpc = {
    withSuccessHandler(fn) { successHandlers.push(fn); return this; },
    withFailureHandler() { return this; },
    apiGetGanttAndBaselines(projectId) { assert.equal(projectId, 'P1'); }
  };
  const load = loadFunction(html, 'loadGanttAndBaselines', {
    APP_STATE: state,
    document: { getElementById: id => id === 'ws-tab-content' ? container : null },
    PMS_SERVER_RUN: rpc,
    alert() {}
  });

  load();
  load();
  successHandlers[0]({ success: true, project: { Project_ID: 'P1' } });
  assert.equal(state.ganttData, undefined, 'An older overlapping response must be ignored');

  successHandlers[1]({ success: true, project: { Project_ID: 'P2' } });
  assert.equal(state.ganttData, undefined, 'A current response for a different Project must not be applied');
  assert.match(container.innerHTML, /requested Project/i, 'The current mismatched response must show an explicit warning');
});

test('F45: Project Overview weighted rows preserve unavailable progress separately from numeric zero', () => {
  const rows = extractFunction(html, 'getOverviewWeightedRows_');
  const chart = extractFunction(html, 'updateProjectMainWbsChart_');
  const overview = extractFunction(html, 'renderProjectOverview_');
  assert.match(rows, /progress === null \|\| progress === undefined \|\| progress === '' \? null/);
  assert.match(rows, /rawProgress === null \|\| rawProgress === undefined \|\| rawProgress === '' \? null/);
  assert.match(chart, /x\.progress === null \|\| x\.progress === undefined \? null : Number\(x\.progress\)/);
  assert.match(chart, /x\.earned === null \|\| x\.earned === undefined \? null : Number\(x\.earned\)/);
  assert.match(chart, /displayPercent\(row\.progress, 1\)/);
  assert.match(chart, /displayPercent\(row\.earned, 2\)/);
  assert.match(overview, /earnedTotalAvailable = earnedRows\.length > 0 && earnedRows\.every\(row => row\.earned !== null && row\.earned !== undefined/);
  assert.match(overview, /earnedTotal === null \? 'N\/A' : earnedTotal\.toFixed\(2\)/);
});

test('F46: Gantt progress and earned-weight indicators preserve unavailable values', () => {
  const renderer = extractFunction(html, 'renderInteractiveGantt');
  const rowBuilder = extractFunction(html, 'buildActivityGanttRow');
  const formatter = extractFunction(html, 'formatGanttNullablePercent_');
  assert.match(renderer, /actualPct: m\.Effective_Actual_Progress \?\? m\.Actual_Progress \?\? null/);
  assert.match(renderer, /actualPct: s\.Effective_Actual_Progress \?\? s\.Actual_Progress \?\? null/);
  assert.match(renderer, /progressValue !== null && Number\.isFinite\(progressValue\)/);
  assert.match(renderer, /r\.earnedWeight = r\.equivalentProgress === null \? null/);
  assert.match(renderer, /earnedAvailable = mainRows\.length > 0 && mainRows\.every\(row => row\.earnedWeight !== null/);
  assert.match(renderer, /earnedAvailable[\s\S]*?\?\s*mainRows\.reduce[\s\S]*?:\s*'N\/A'/);
  assert.match(renderer, /formatGanttNullablePercent_\(r\.earnedWeight, 2\)/);
  assert.match(renderer, /formatGanttNullablePercent_\(r\.equivalentProgress, 1\)/);
  assert.match(rowBuilder, /actualPct: a\.Effective_Actual_Progress \?\? a\.Actual_Progress \?\? null/);
  assert.match(formatter, /value === null \|\| value === undefined \|\| value === ''/);
  assert.match(formatter, /Number\.isFinite\(numeric\)/);
});

test('F47: Progress Log form does not prefill unavailable Task progress as zero', () => {
  const handler = extractFunction(html, 'onLogActivityChange');
  assert.match(handler, /hasCurrentProgress = act\.actualPct !== null && act\.actualPct !== undefined && act\.actualPct !== ''/);
  assert.match(handler, /progressInput\.value = act\.measurementMethod === 'QUANTITY' \|\| !hasCurrentProgress \? '' : act\.actualPct/);
  assert.match(handler, /Current progress is unavailable; do not assume 0%/);
  assert.doesNotMatch(handler, /act\.actualPct \|\| 0/);
});

test('F48: Portfolio API returns only KPIs consumed by the current dashboard', () => {
  const api = extractFunction(code, 'apiGetPortfolioData');
  const renderer = extractFunction(html, 'renderKPIs');
  const activeKeys = [
    'totalProjects', 'activeProjects', 'completedProjects', 'onHoldProjects', 'delayedProjects',
    'projectsAhead', 'projectsBehind', 'avgPortfolioProgress', 'progressUnavailableProjects',
    'delayedMilestones', 'criticalRisks', 'openIssues', 'pendingDeliverables'
  ];
  activeKeys.forEach(key => {
    assert.match(api, new RegExp(key + ':'));
    assert.match(renderer, new RegExp('k\\.' + key + '\\b'));
  });
  [
    'pendingPermitsAndApprovals', 'avgResourceUtilization', 'totalProcurementItems',
    'delayedProcurementItems', 'totalBudget', 'totalActualSpend', 'moduleVisibility'
  ].forEach(key => assert.doesNotMatch(api, new RegExp(key)));
  assert.doesNotMatch(api, /DB_CONFIG\.TABS\.(?:PERMITS|APPROVALS|TEAM_WORKLOAD|PROCUREMENT|FINANCIAL)/);
  assert.match(api, /assertCompositeSourcePermissions_\(ctx, \['WBS_Schedule', 'Milestones', 'Risks', 'Issues', 'Deliverables'\]\)/);
});

test('B40: Project Overview response summary fields align with overview renderer and weighted chart', () => {
  const api = extractFunction(code, 'apiGetProjectOverviewData');
  const renderer = extractFunction(html, 'renderProjectOverview_');
  const rows = extractFunction(html, 'getOverviewWeightedRows_');
  const chart = extractFunction(html, 'updateProjectMainWbsChart_');
  [
    /project:\s*\{/, /mainWbs:/, /subWbs:/, /activities:/,
    /deliverables:/, /risks:/, /issues:/, /milestoneSummary:/,
    /weeklyNarratives:/, /currentReportingWeek:/,
    /orphanTaskCount:/, /orphanTasks:/
  ].forEach(pattern => assert.match(api, pattern));
  [
    /data\.project/, /data\.deliverables/, /data\.risks/, /data\.issues/,
    /data\.milestoneSummary/, /data\.weeklyNarratives/, /data\.currentReportingWeek/,
    /data\.milestoneSummary/, /data\.orphanTaskCount/, /data\.orphanTasks/
  ].forEach(pattern => assert.match(renderer, pattern));
  assert.match(rows, /data\.mainWbs/);
  assert.match(rows, /data\.subWbs/);
  assert.match(rows, /data\.activities/);
  assert.match(chart, /getOverviewWeightedRows_\(selected\)/);
  assert.match(renderer, /getOverviewWeightedRows_\('ALL_MAIN'\)/);
});

test('F49: Progress API supplies all active Tasks to the edit-log consumer while filtering new-log choices', () => {
  const api = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  const loader = extractFunction(html, 'openProgressAndWeeklyReportsModule');
  const editHandler = extractFunction(html, 'editDailyLog');
  assert.match(api, /const allActivities = taskRows\.map/);
  assert.match(api, /const activities = allActivities\.filter/);
  assert.match(api, /activities: activities,[\s\S]*?allActivities: allActivities/);
  assert.match(loader, /activities: res\.activities,/);
  assert.match(loader, /allActivities: res\.allActivities,/);
  assert.match(loader, /isConfirmedProgressWeeklyResponse_\(res, requestedProjectId, activeProjectId\)/);
  assert.match(html, /allActivities: \[\]/);
  assert.match(editHandler, /APP_STATE\.phase8State\.allActivities \|\| APP_STATE\.phase8State\.activities/);
});

test('B41: Team Workload response fields align with assignment, resource-rollup and WBS UI', () => {
  const api = extractFunction(code, 'apiGetTeamWorkloadData');
  const loader = extractFunction(html, 'openTeamWorkloadModule');
  const renderer = extractFunction(html, 'renderTeamWorkloadView');
  const activityFilter = extractFunction(html, 'onWorkloadModuleChange_');
  [
    /success: true/, /projectId: pid/, /assignments: projectAssignments/,
    /resourceRollup: resourceRollup/, /mainWbs: mainWbs/, /subWbs: subWbs/,
    /permissions: \{[\s\S]*?create: Boolean\(perms\.create\)/,
    /edit: Boolean\(perms\.edit\)/, /delete: Boolean\(perms\.delete\)/,
    /export: Boolean\(perms\.export\)/
  ].forEach(pattern => assert.match(api, pattern));
  assert.match(loader, /APP_STATE\.workloadState = \{/);
  assert.match(loader, /assignments: res\.assignments,/);
  assert.match(loader, /resourceRollup: res\.resourceRollup,/);
  assert.match(loader, /mainWbs: res\.mainWbs,/);
  assert.match(loader, /subWbs: res\.subWbs,/);
  assert.match(loader, /permissions: res\.permissions/);
  assert.match(loader, /isConfirmedTeamWorkloadResponse_\(res, requestedProjectId, activeProjectId\)/);
  assert.match(renderer, /st\.resourceRollup\.forEach/);
  assert.match(renderer, /st\.assignments\.length/);
  assert.match(renderer, /st\.mainWbs\.map/);
  assert.match(renderer, /-- Select Module first --/);
  assert.match(activityFilter, /st\.subWbs \|\| \[\]\)\.filter\(item =>/);
  assert.match(activityFilter, /String\(item\.parentId \|\| ''\) === moduleId/);
  assert.match(activityFilter, /children\.map/);
  assert.match(activityFilter, /activityEl\.disabled = !moduleId \|\| children\.length === 0/);
});

test('F50: Project Controls Registry API strips internal sheet row indexes from records', () => {
  const api = extractFunction(code, 'apiGetProjectControlRegistry');
  assert.match(api, /const copy = Object\.assign\(\{\}, r\)/);
  assert.match(api, /delete copy\._rowIndex/);
  assert.match(api, /records: records/);
  assert.equal((html.match(/_rowIndex/g) || []).length, 0);
});

test('F51: Project Overview detail records omit internal sheet row indexes', () => {
  const api = extractFunction(code, 'apiGetProjectOverviewData');
  ['deliverables', 'risks', 'issues'].forEach(name => {
    assert.match(api, new RegExp('const ' + name + ' = getTableRecords_\\([\\s\\S]*?delete copy\\._rowIndex'));
  });
  assert.match(api, /deliverableRecords: deliverables/);
  assert.match(api, /riskRecords: risks/);
  assert.match(api, /issueRecords: issues/);
});

test('F52: Portfolio response omits unused context and admin assignment payload and strips project row indexes', () => {
  const api = extractFunction(code, 'apiGetPortfolioData');
  assert.match(api, /const responseProjects = visibleProjects\.map/);
  assert.match(api, /delete copy\._rowIndex/);
  assert.match(api, /projects: responseProjects/);
  assert.doesNotMatch(api, /context: \{ email: ctx\.email/);
  assert.doesNotMatch(api, /assignments: ctx\.isAdmin/);
  assert.doesNotMatch(api, /PROJECT_ASSIGNMENTS/);
  assert.equal((html.match(/portfolioData\.assignments|portfolioData\.context/g) || []).length, 0);
});

test('F53-F55: shared API row-locator sanitizer clones records without mutating source data', () => {
  const sanitize = loadFunction(code, 'stripInternalSheetRowIndex_');
  const source = Object.freeze({
    Project_ID: 'P-001',
    Project_Name: 'Example project',
    Effective_Actual_Progress: 0,
    _rowIndex: 17
  });
  const result = sanitize(source);
  assert.notEqual(result, source, 'API projection must be a distinct object');
  assert.deepEqual(
    Object.assign({}, result),
    {
      Project_ID: 'P-001',
      Project_Name: 'Example project',
      Effective_Actual_Progress: 0
    }
  );
  assert.equal(source._rowIndex, 17, 'server-side source locator must remain available');
  assert.equal(sanitize(null), null);
  assert.equal(sanitize(undefined), undefined);
  assert.equal(sanitize('unchanged'), 'unchanged');
});

test('F53: Project Register API strips internal sheet row indexes from project records', () => {
  const api = extractFunction(code, 'apiGetProjectRegisterData');
  assert.match(api, /\.map\(stripInternalSheetRowIndex_\)/);
  assert.match(code, /function stripInternalSheetRowIndex_\(record\)/);
  assert.match(code, /delete copy\._rowIndex/);
  assert.match(api, /projects: projects/);
});

test('F54: Gantt/Baselines API strips internal sheet row indexes from every returned sheet record collection', () => {
  const api = extractFunction(code, 'apiGetGanttAndBaselines');
  [
    /responseProject = stripInternalSheetRowIndex_/,
    /effectiveMainWbs\.map\(stripInternalSheetRowIndex_\)/,
    /effectiveSubWbs\.map\(stripInternalSheetRowIndex_\)/,
    /effectiveActivities\.map\(stripInternalSheetRowIndex_\)/,
    /dependencies\.map\(stripInternalSheetRowIndex_\)/,
    /baselines\.map\(stripInternalSheetRowIndex_\)/
  ].forEach(pattern => assert.match(api, pattern));
  ['project: responseProject','mainWbs: responseMainWbs','subWbs: responseSubWbs',
   'activities: responseActivities','dependencies: responseDependencies','baselines: responseBaselines']
    .forEach(field => assert.ok(api.includes(field), field));
  assert.equal((html.match(/_rowIndex/g) || []).length, 0);
});

test('F55: WBS/Schedule API strips internal sheet row indexes from hierarchy and dependency records', () => {
  const api = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  [
    /effectiveMainWbs\.map\(stripInternalSheetRowIndex_\)/,
    /effectiveSubWbs\.map\(stripInternalSheetRowIndex_\)/,
    /effectiveActivities\.map\(stripInternalSheetRowIndex_\)/,
    /dependencies\.map\(stripInternalSheetRowIndex_\)/
  ].forEach(pattern => assert.match(api, pattern));
  ['mainWbs: responseMainWbs','subWbs: responseSubWbs',
   'activities: responseActivities','dependencies: responseDependencies']
    .forEach(field => assert.ok(api.includes(field), field));
});
test('F56: Add User confirmation requires matching normalized email and stable User_ID', () => {
  const confirm = loadFunction(html, 'isConfirmedCreatedUserResponse_');
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: ' Person@Example.com ' } }, 'person@example.com'), true);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: 'other@example.com' } }, 'person@example.com'), false);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: '' } }, ''), true);
  assert.equal(confirm({ success: true, user: { User_ID: '', Email: 'person@example.com' } }, 'person@example.com'), false);
  assert.equal(confirm({ success: false, user: { User_ID: 'USR-001', Email: 'person@example.com' } }, 'person@example.com'), false);
  assert.equal(confirm({ success: true, user: null }, 'person@example.com'), false);
});
test('F57: Edit User confirmation requires matching User_ID and normalized email', () => {
  const confirm = loadFunction(html, 'isConfirmedUpdatedUserResponse_');
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: ' Person@Example.com ' } }, 'USR-001', 'person@example.com'), true);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-002', Email: 'person@example.com' } }, 'USR-001', 'person@example.com'), false);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: 'other@example.com' } }, 'USR-001', 'person@example.com'), false);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Email: '' } }, 'USR-001', ''), true);
  assert.equal(confirm({ success: false, user: { User_ID: 'USR-001', Email: 'person@example.com' } }, 'USR-001', 'person@example.com'), false);
  assert.equal(confirm({ success: true, user: null }, 'USR-001', 'person@example.com'), false);
});
test('F58: User deletion confirmation requires exact identity and retained audit-history flag', () => {
  const confirm = loadFunction(html, 'isConfirmedDeletedUserResponse_');
  assert.equal(confirm({ success: true, deletedUserId: 'USR-001', retainedAuditHistory: true }, 'USR-001'), true);
  assert.equal(confirm({ success: true, deletedUserId: ' USR-001 ', retainedAuditHistory: true }, 'USR-001'), true);
  assert.equal(confirm({ success: true, deletedUserId: 'USR-002', retainedAuditHistory: true }, 'USR-001'), false);
  assert.equal(confirm({ success: true, deletedUserId: 'USR-001', retainedAuditHistory: false }, 'USR-001'), false);
  assert.equal(confirm({ success: true, deletedUserId: 'USR-001' }, 'USR-001'), false);
  assert.equal(confirm({ success: false, deletedUserId: 'USR-001', retainedAuditHistory: true }, 'USR-001'), false);
});

test('F58: User status confirmation requires exact identity and requested active state', () => {
  const confirm = loadFunction(html, 'isConfirmedUserStatusResponse_');
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Is_Active: 'TRUE' } }, 'USR-001', true), true);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Is_Active: true } }, 'USR-001', true), true);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Is_Active: 'FALSE' } }, 'USR-001', false), true);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-002', Is_Active: 'TRUE' } }, 'USR-001', true), false);
  assert.equal(confirm({ success: true, user: { User_ID: 'USR-001', Is_Active: 'FALSE' } }, 'USR-001', true), false);
  assert.equal(confirm({ success: false, user: { User_ID: 'USR-001', Is_Active: 'TRUE' } }, 'USR-001', true), false);
  assert.equal(confirm({ success: true, user: null }, 'USR-001', true), false);
});
test('F59: Role Access Admin read response requires a complete typed envelope', () => {
  const validate = loadFunction(html, 'isConfirmedRoleAccessAdminResponse_');
  const validAdmin = { success: true, isAdmin: true, currentUser: 'admin@example.test', currentRole: 'Administrator', rolePermissions: [{ Role_Name: 'Administrator' }], userAssignments: [] };
  const validMember = { success: true, isAdmin: false, currentUser: 'member@example.test', currentRole: 'Project Team Member', rolePermissions: [], userAssignments: [] };
  assert.equal(validate(validAdmin), true);
  assert.equal(validate(validMember), true);
  assert.equal(validate(Object.assign({}, validAdmin, { success: 'true' })), false);
  assert.equal(validate(Object.assign({}, validAdmin, { isAdmin: 'true' })), false);
  assert.equal(validate(Object.assign({}, validAdmin, { rolePermissions: {} })), false);
  assert.equal(validate(Object.assign({}, validAdmin, { userAssignments: null })), false);
  assert.equal(validate(Object.assign({}, validAdmin, { currentUser: null })), false);
  assert.equal(validate(null), false);
});

test('F60: bootstrap User Admin rows expose the same active password-login capability as the dedicated user list', () => {
  const api = loadFunction(code, 'apiGetBootstrapData', {
    DB_CONFIG: { TABS: {
      SYSTEM_SETTINGS: 'System_Settings',
      USERS: 'Users',
      PROJECT_ASSIGNMENTS: 'Project_Assignments',
      AUTH_CREDENTIALS: 'Auth_Credentials'
    } },
    getCurrentUserContext_: () => ({
      authenticated: true,
      role: 'Administrator',
      isAdmin: true,
      permissions: { Users_Admin: { view: true } },
      assignedProjectIds: [],
      user: { fullName: 'Admin', roleName: 'Administrator' }
    }),
    getCachedTableRecords_: () => [],
    getTableRecords_: tab => {
      if (tab === 'Users') return [
        { User_ID: 'U-PASSWORD', Email: 'password@example.invalid', Full_Name: 'Password User' },
        { User_ID: 'U-GOOGLE', Email: 'google@example.invalid', Full_Name: 'Google User' },
        { User_ID: 'U-INACTIVE', Email: 'inactive@example.invalid', Full_Name: 'Inactive Credential User' }
      ];
      if (tab === 'Project_Assignments') return [];
      if (tab === 'Auth_Credentials') return [
        { User_ID: 'U-PASSWORD', Is_Active: true, Password_Hash: 'must-not-leak' },
        { User_ID: 'U-INACTIVE', Is_Active: false, Password_Hash: 'must-not-leak' }
      ];
      return [];
    },
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value).trim().toUpperCase())
  });
  const result = api();
  assert.equal(result.success, true);
  const users = Object.fromEntries(result.users.map(user => [user.User_ID, user]));
  assert.equal(users['U-PASSWORD'].Has_Password_Login, true);
  assert.equal(users['U-GOOGLE'].Has_Password_Login, false);
  assert.equal(users['U-INACTIVE'].Has_Password_Login, false);
  for (const user of result.users) {
    assert.equal(Object.prototype.hasOwnProperty.call(user, 'Password_Hash'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(user, 'Auth_Credentials'), false);
  }
});

test('F61: Project Employee Directory requires an identity-bound typed response', () => {
  const validate = loadFunction(html, 'isConfirmedProjectEmployeeDirectoryResponse_');
  assert.equal(validate({
    success: true,
    employees: [{ name: 'A. Engineer', employeeId: 'EMP-1', position: 'Engineer' }]
  }, 'P1', 'P1'), true);
  assert.equal(validate({ success: true, employees: [] }, 'P1', 'P1'), true);
  assert.equal(validate({ success: false, employees: [] }, 'P1', 'P1'), false);
  assert.equal(validate({ success: 'true', employees: [] }, 'P1', 'P1'), false);
  assert.equal(validate({ success: true }, 'P1', 'P1'), false);
  assert.equal(validate({
    success: true,
    employees: [{ name: '', employeeId: 'EMP-1', position: 'Engineer' }]
  }, 'P1', 'P1'), false);
  assert.equal(validate({
    success: true,
    employees: [{ name: 'A. Engineer', employeeId: null, position: 'Engineer' }]
  }, 'P1', 'P1'), false);
  assert.equal(validate({ success: true, employees: [] }, 'P1', 'P2'), false);
});

test('F61: late employee-directory responses cannot overwrite another Project workspace', () => {
  let successHandler = null;
  let requestedProjectId = '';
  const list = { innerHTML: 'previous-project-options' };
  const appState = { selectedProjectId: 'P1' };
  const sandbox = {
    APP_STATE: appState,
    RESPONSIBLE_EMPLOYEE_OPTIONS_LOADED_FOR: '',
    applyResponsibleEmployeeDatalist_: () => {},
    isConfirmedProjectEmployeeDirectoryResponse_: loadFunction(html, 'isConfirmedProjectEmployeeDirectoryResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetProjectEmployeeDirectory(pid) { requestedProjectId = pid; return this; }
    },
    document: {
      getElementById: () => list,
      createElement: () => { throw new Error('Stale response must not create a datalist'); },
      body: { appendChild: () => { throw new Error('Stale response must not append a datalist'); } }
    },
    console: { warn: () => {} }
  };
  const load = loadFunction(html, 'loadResponsibleEmployeeOptions_', sandbox);
  load({});
  assert.equal(requestedProjectId, 'P1');
  appState.selectedProjectId = 'P2';
  successHandler({
    success: true,
    employees: [{ name: 'Old Project Employee', employeeId: 'EMP-OLD', position: 'Engineer' }]
  });
  assert.equal(list.innerHTML, 'previous-project-options');
  load({});
  assert.equal(requestedProjectId, 'P2', 'the new Project must trigger its own directory request');
});

test('F61: malformed employee-directory envelope clears stale suggestions and permits retry', () => {
  let successHandler = null;
  const list = { innerHTML: 'stale-options' };
  const requests = [];
  const sandbox = {
    APP_STATE: { selectedProjectId: 'P1' },
    RESPONSIBLE_EMPLOYEE_OPTIONS_LOADED_FOR: '',
    applyResponsibleEmployeeDatalist_: () => {},
    isConfirmedProjectEmployeeDirectoryResponse_: loadFunction(html, 'isConfirmedProjectEmployeeDirectoryResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetProjectEmployeeDirectory(pid) { requests.push(pid); return this; }
    },
    document: {
      getElementById: () => list,
      createElement: () => ({ id: '', innerHTML: '' }),
      body: { appendChild: () => {} }
    },
    console: { warn: () => {} }
  };
  const load = loadFunction(html, 'loadResponsibleEmployeeOptions_', sandbox);
  load({});
  successHandler({ success: false, employees: [] });
  assert.equal(list.innerHTML, '');
  load({});
  assert.equal(requests.length, 2, 'malformed response must not poison the Project cache');
});

test('F62: Project Reference Names requires a complete response bound to the active Project', () => {
  const validate = loadFunction(html, 'isConfirmedProjectReferenceNamesResponse_');
  const valid = {
    success: true,
    projectId: 'P1',
    project: { P1: 'Project One' },
    mainWbs: { MOD1: 'Module One' },
    subWbs: { ACT1: 'Activity One' },
    activities: { TASK1: 'Task One' },
    employees: { EMP1: 'Employee One' }
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, { projectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { success: false }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { employees: [] }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activities: null }), 'P1', 'P1'), false);
  assert.equal(validate(valid, 'P1', 'P2'), false);
  assert.equal(validate(valid, '', ''), false);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F62: Project Reference Names API returns an explicit Project-bound envelope', () => {
  const api = loadFunction(code, 'apiGetProjectReferenceNames', {
    DB_CONFIG: { TABS: {
      MAIN_WBS: 'Module',
      SUB_WBS: 'Activity',
      ACTIVITIES: 'Task',
      TEAM_WORKLOAD: 'Team_Workload',
      PROJECTS: 'Projects'
    } },
    getCurrentUserContext_: () => ({ authenticated: true }),
    assertProjectAssignment_: (ctx, pid) => assert.equal(pid, 'P1'),
    assertCompositeSourcePermissions_: () => true,
    isTruthySheetFlag_: value => value === true || String(value).toUpperCase() === 'TRUE',
    getTableRecords_: tab => {
      if (tab === 'Projects') return [{ Project_ID: 'P1', Project_Name: 'Project One' }];
      if (tab === 'Module') return [{ Project_ID: 'P1', Main_WBS_ID: 'MOD1', Module_Name: 'Module One' }];
      if (tab === 'Activity') return [{ Project_ID: 'P1', Sub_WBS_ID: 'ACT1', Task_Name: 'Activity One' }];
      if (tab === 'Task') return [{ Project_ID: 'P1', Activity_ID: 'TASK1', Activity_Name: 'Task One' }];
      if (tab === 'Team_Workload') return [{ Assigned_Project_ID: 'P1', Employee_ID: 'EMP1', Employee_Name: 'Employee One' }];
      return [];
    }
  });
  const result = api(' P1 ');
  assert.equal(result.success, true);
  assert.equal(result.projectId, 'P1');
  assert.equal(result.project.P1, 'Project One');
  assert.equal(result.mainWbs.MOD1, 'Module One');
  assert.equal(result.subWbs.ACT1, 'Activity One');
  assert.equal(result.employees.EMP1, 'Employee One');
  assert.throws(() => api(' '), /Project_ID is required/);
});

test('F63: PMO Alert Thresholds requires a complete typed response for the active Project', () => {
  const validate = loadFunction(html, 'isConfirmedAlertThresholdsResponse_');
  const valid = {
    success: true,
    activeProjectId: 'P1',
    thresholds: { maxAllocPct: 100, budgetWarnPct: 85 },
    alerts: [{
      severity: 'HIGH', category: 'Budget Overrun', projectId: 'P1',
      isFocus: true, title: 'Budget exceeded', detail: 'Project P1'
    }],
    counts: {
      total: 1, high: 1, medium: 0, openProcurement: null,
      deliveryStatusAvailable: false, manufacturingDelay: 0, logisticsDelay: 0
    },
    digestText: 'PMO ALERTS'
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(valid, 'P1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { alerts: {} }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { counts: null }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { total: '1' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    alerts: [{ severity: 'HIGH', category: 'Budget', projectId: 'P1', isFocus: 'true', title: 'x', detail: 'y' }]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { digestText: null }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: '' }), '', ''), true);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F64: Schedule Risk requires a complete response for the active Project and lookahead window', () => {
  const validate = loadFunction(html, 'isConfirmedScheduleRiskResponse_');
  const valid = {
    success: true,
    activeProjectId: 'P1',
    lookaheadDays: 14,
    items: [{
      riskLevel: 'DUE_SOON', source: 'Activity', label: 'Activity',
      deadlineType: 'Baseline Finish', dateField: 'Baseline_Finish_Date',
      projectId: 'P1', projectName: 'Project One', isFocus: true,
      recordId: 'ACT-1', title: 'ACT-1: Activity One', dueDate: '2026-12-30',
      daysDelta: 9, status: 'In Progress', approvalStatus: ''
    }],
    counts: { total: 1, overdue: 0, dueSoon: 1 },
    digestText: 'SCHEDULE RISK'
  };
  assert.equal(validate(valid, 'P1', 'P1', 14, 14), true);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(valid, 'P1', 'P2', 14, 14), false);
  assert.equal(validate(valid, 'P1', 'P1', 14, 7), false);
  assert.equal(validate(Object.assign({}, valid, { lookaheadDays: 7 }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, { items: {} }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, {
    items: [Object.assign({}, valid.items[0], { daysDelta: '9' })]
  }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, { counts: null }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: { total: 1, overdue: 0, dueSoon: '1' }
  }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, { digestText: null }), 'P1', 'P1', 14, 14), false);
  assert.equal(validate(null, 'P1', 'P1', 14, 14), false);
});

test('F65: Project Overview requires a complete response for the active Project and ignores stale scope', () => {
  const validate = loadFunction(html, 'isConfirmedProjectOverviewResponse_');
  const valid = {
    success: true,
    project: { Project_ID: 'P1' },
    mainWbs: [], subWbs: [], activities: [],
    orphanTaskCount: 0, orphanTaskIds: [], orphanTasks: [],
    deliverables: { total: 0, pending: 0, statuses: {} },
    milestoneSummary: { total: 0, achieved: 0, delayed: 0, ongoing: 0 },
    risks: { open: 0, statuses: {} },
    issues: { open: 0, statuses: {} },
    deliverableRecords: [], riskRecords: [], issueRecords: [], milestoneRecords: [], approvalRecords: null,
    currentReportingWeek: '2026-W52', weeklyNarratives: []
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, {
    project: { Project_ID: 'P2' }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activities: {} }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    milestoneSummary: { total: 0, achieved: 0, delayed: 0, ongoing: '0' }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    deliverables: { total: 0, pending: 0, statuses: [] }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    risks: { open: '0', statuses: {} }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { orphanTaskCount: -1 }), 'P1', 'P1'), false);
  assert.equal(validate(null, 'P1', 'P1'), false);
  assert.equal(validate(valid, '', ''), false);
});

test('F66: Executive Dashboard validates the complete typed response and exact Project scope', () => {
  const validate = loadFunction(html, 'isConfirmedExecutiveDashboardResponse_');
  const valid = {
    success: true,
    activeProjectId: 'P1',
    projectRows: [{
      Project_ID: 'P1', Project_Name: 'Project One', Status: 'Active',
      Budget_Amount: 100, Committed_Amount: 20, Committed_Available: true,
      Committed_Unavailable_Reason: '', Actual_Spend: 10, Variance_Amount: 90,
      Burn_Pct: 10, Procurement_Count: 2, Progress_Logs_Count: 3,
      Weekly_Reports_Count: 1, Latest_Progress: 25, Planned_Progress: 30,
      Progress_Data_Quality: 'VALID', Progress_Unavailable_Reason: '',
      Rollup_Weight_Basis: 'MANUAL', Overallocated_Resources: 0
    }],
    overallocatedPeople: [{ employeeName: 'Engineer One', totalPct: 120, projects: ['P1'] }],
    auditLogs: [{ Action: 'UPDATE', Project_ID: 'P1' }],
    reportText: 'Executive summary',
    moduleVisibility: {
      workload: true, progress: true, weeklyReports: true,
      financials: true, committed: true, procurement: true
    },
    summary: {
      visibleProjectsCount: 1, portfolioBudget: 100, portfolioCommitted: 20,
      committedAvailable: true, committedUnavailableReason: '',
      portfolioActual: 10, portfolioVariance: 90,
      overallocatedCount: 1, auditEventsCount: 1
    }
  };
  assert.equal(validate(valid, 'P1'), true);
  assert.equal(validate(valid, 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { projectRows: {} }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    projectRows: [Object.assign({}, valid.projectRows[0], { Project_ID: '' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    projectRows: [valid.projectRows[0], valid.projectRows[0]]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    projectRows: [Object.assign({}, valid.projectRows[0], { Budget_Amount: '100' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { visibleProjectsCount: 2 })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    moduleVisibility: Object.assign({}, valid.moduleVisibility, { financials: 'true' })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { reportText: null }), 'P1'), false);
  assert.equal(validate(null, 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1'), false);
  const portfolio = Object.assign({}, valid, { activeProjectId: 'P1' });
  assert.equal(validate(portfolio, ''), true);
  assert.equal(validate(Object.assign({}, portfolio, { activeProjectId: '' }), ''), false);
});

test('F66: late Executive Dashboard response cannot replace another Project workspace', () => {
  let successHandler = null;
  let requestedProjectId = '';
  let rendered = false;
  const body = { innerHTML: '', textContent: '' };
  const appState = { selectedProjectId: 'P1', execDashState: { activeTab: 'portfolio', data: null } };
  const sandbox = {
    APP_STATE: appState,
    ensureExecutiveDashboardModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedExecutiveDashboardResponse_: loadFunction(html, 'isConfirmedExecutiveDashboardResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetExecutiveDashboardData(pid) { requestedProjectId = pid; return this; }
    },
    renderExecutiveDashboardContent_: () => { rendered = true; }
  };
  const open = loadFunction(html, 'openExecutiveDashboardModal', sandbox);
  open('portfolio');
  assert.equal(requestedProjectId, 'P1');
  appState.selectedProjectId = 'P2';
  successHandler({ success: true });
  assert.equal(appState.execDashState.data, null);
  assert.equal(rendered, false);
  assert.match(body.innerHTML, /Loading executive portfolio/);
});

test('F67: Escalations response validates typed records, candidate projections, summary counts and exact active Project scope', () => {
  const validate = loadFunction(html, 'isConfirmedEscalationsResponse_');
  const valid = {
    success: true,
    activeProjectId: 'P1',
    escalations: [{
      Escalation_ID: 'ESC-1', Project_ID: 'P1', Scope_Type: 'PROJECT',
      Source_Type: 'BUDGET', Severity: 'HIGH', Title: 'Budget alert',
      Status: 'OPEN', Linked_Project_IDs: [], Linked_Project_Count: 0
    }, {
      Escalation_ID: 'ESC-2', Project_ID: 'PORTFOLIO', Scope_Type: 'PORTFOLIO',
      Source_Type: 'RESOURCE', Severity: 'CRITICAL', Title: 'Resource overload',
      Status: 'RESOLVED', Linked_Project_IDs: ['P1', 'P2'],
      Linked_Project_Count: 2, Can_Manage: false
    }],
    candidates: [{
      projectId: 'P1', projectIds: ['P1'], scopeType: 'PROJECT',
      sourceType: 'SCHEDULE', severity: 'HIGH', title: 'Task overdue', notes: 'Due date passed'
    }],
    counts: { total: 2, open: 1, criticalOrHigh: 1, suggested: 3 }
  };
  assert.equal(validate(valid, 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { escalations: {} }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    escalations: [Object.assign({}, valid.escalations[0], { Linked_Project_Count: 1 }), valid.escalations[1]]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    escalations: [valid.escalations[0], Object.assign({}, valid.escalations[1], { Can_Manage: 'false' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    escalations: [valid.escalations[0], Object.assign({}, valid.escalations[0])]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    candidates: [Object.assign({}, valid.candidates[0], { severity: 'LOW' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { open: 2 })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { criticalOrHigh: 0 })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { suggested: 0 })
  }), 'P1'), false);
  assert.equal(validate(null, 'P1'), false);
});

test('F67: late Escalations response cannot render into a different Project workspace', () => {
  let successHandler = null;
  let requestedProjectId = '';
  let rendered = false;
  const body = { innerHTML: '', textContent: '' };
  const appState = { selectedProjectId: 'P1' };
  const sandbox = {
    APP_STATE: appState,
    ensureEscalationsModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedEscalationsResponse_: loadFunction(html, 'isConfirmedEscalationsResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetEscalationsData(pid) { requestedProjectId = pid; return this; }
    },
    renderEscalationsContent_: () => { rendered = true; }
  };
  const open = loadFunction(html, 'openEscalationsModal', sandbox);
  open();
  assert.equal(requestedProjectId, 'P1');
  appState.selectedProjectId = 'P2';
  successHandler({ success: true, activeProjectId: 'P1' });
  assert.equal(rendered, false);
  assert.match(body.innerHTML, /Loading escalations/);
});

test('F68: Portfolio response validates Project rows, filter options and KPI consistency', () => {
  const validate = loadFunction(html, 'isConfirmedPortfolioResponse_');
  const valid = {
    success: true,
    projects: [{
      Project_ID: 'P1', Project_Name: 'Project One', Client: 'Client One',
      Project_Manager: 'Manager One', Project_Location: 'Site One',
      Project_Status: 'Active', Project_Health: 'Healthy', Priority: 'High',
      Effective_Overall_Planned_Progress: 30, Effective_Overall_Actual_Progress: 25,
      Progress_Data_Quality: 'VALID', Progress_Unavailable_Reason: '',
      Rollup_Weight_Basis: 'MANUAL'
    }],
    filterOptions: { managers: ['Manager One'], clients: ['Client One'] },
    kpis: {
      totalProjects: 1, activeProjects: 1, completedProjects: 0,
      onHoldProjects: 0, delayedProjects: 0, projectsAhead: 0,
      projectsBehind: 1, avgPortfolioProgress: 25, progressUnavailableProjects: 0,
      delayedMilestones: 0, criticalRisks: 0, openIssues: 0, pendingDeliverables: 0
    }
  };
  assert.equal(validate(valid), true);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' })), false);
  assert.equal(validate(Object.assign({}, valid, { projects: {} })), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [valid.projects[0], valid.projects[0]]
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [Object.assign({}, valid.projects[0], { Effective_Overall_Actual_Progress: '25' })]
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [Object.assign({}, valid.projects[0], { Progress_Data_Quality: 'UNKNOWN' })]
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    filterOptions: { managers: 'Manager One', clients: [] }
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    kpis: Object.assign({}, valid.kpis, { totalProjects: 2 })
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [Object.assign({}, valid.projects[0], { Progress_Data_Quality: 'UNAVAILABLE' })]
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    kpis: Object.assign({}, valid.kpis, { avgPortfolioProgress: 101 })
  })), false);
  const empty = Object.assign({}, valid, {
    projects: [],
    filterOptions: { managers: [], clients: [] },
    kpis: Object.assign({}, valid.kpis, {
      totalProjects: 0, activeProjects: 0, completedProjects: 0, onHoldProjects: 0,
      delayedProjects: 0, projectsAhead: 0, projectsBehind: 0,
      avgPortfolioProgress: null, progressUnavailableProjects: 0
    })
  });
  assert.equal(validate(empty), true);
  assert.equal(validate(null), false);
});

test('F68: stale Portfolio refresh cannot overwrite a newer request', () => {
  let successHandler = null;
  let requestedFilters = null;
  const appState = { portfolioRequestSequence: 0, allProjects: [{ Project_ID: 'OLD' }], filteredProjects: [] };
  const sandbox = {
    APP_STATE: appState,
    canManageProject_: () => false,
    isClientWorkspaceRole_: () => false,
    document: { getElementById: id => id === 'include-archived-chk' ? null : null },
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetPortfolioData(filters) { requestedFilters = filters; return this; }
    },
    isConfirmedPortfolioResponse_: loadFunction(html, 'isConfirmedPortfolioResponse_'),
    showPortfolioLoadError_: () => { throw new Error('Stale response must not clear current Portfolio state'); },
    alert: () => { throw new Error('Stale response must not alert'); }
  };
  const refresh = loadFunction(html, 'refreshAll', sandbox);
  refresh();
  assert.equal(requestedFilters.includeArchived, false);
  appState.portfolioRequestSequence++;
  successHandler({ success: true });
  assert.deepEqual(appState.allProjects, [{ Project_ID: 'OLD' }]);
});

test('F69: Project Register response validates identity, progress state and archive-filter echo', () => {
  const validate = loadFunction(html, 'isConfirmedProjectRegisterResponse_');
  const valid = {
    success: true,
    includeArchived: false,
    projects: [{
      Project_ID: 'P1', Project_Name: 'Project One', Client: 'Client One',
      Project_Manager: 'Manager One', Project_Location: 'Site One',
      Project_Status: 'Active', Project_Health: 'Healthy', Priority: 'High',
      Effective_Overall_Planned_Progress: null, Effective_Overall_Actual_Progress: null,
      Progress_Data_Quality: 'PERMISSION_DENIED', Progress_Unavailable_Reason: 'Permission Denied',
      Progress_Method: 'MANUAL', Rollup_Weight_Basis: 'MANUAL'
    }]
  };
  assert.equal(validate(valid, false), true);
  assert.equal(validate(valid, true), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), false), false);
  assert.equal(validate(Object.assign({}, valid, { projects: {} }), false), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [valid.projects[0], valid.projects[0]]
  }), false), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [Object.assign({}, valid.projects[0], { Effective_Overall_Actual_Progress: '0' })]
  }), false), false);
  assert.equal(validate(Object.assign({}, valid, {
    projects: [Object.assign({}, valid.projects[0], { Progress_Data_Quality: 'UNKNOWN' })]
  }), false), false);
  assert.equal(validate(null, false), false);
});

test('F69: Project Register reloads when archive filter changes during an in-flight request', () => {
  let successHandler = null;
  const filters = [];
  const checkbox = { checked: false };
  const tbody = { innerHTML: '' };
  const sandbox = {
    APP_STATE: { projectRegisterRequestInFlight_: false, projectRegisterRefreshPending_: false },
    document: {
      getElementById: id => id === 'include-archived-chk' ? checkbox : (id === 'register-table-body' ? tbody : null)
    },
    isConfirmedProjectRegisterResponse_: loadFunction(html, 'isConfirmedProjectRegisterResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetProjectRegisterData(options) { filters.push(options); return this; }
    },
    renderRegisterTable: () => { throw new Error('Old archive-filter response must not render'); },
    escapeHtmlSafe_: value => String(value)
  };
  const load = loadFunction(html, 'loadProjectRegister_', sandbox);
  load();
  assert.equal(filters.length, 1);
  checkbox.checked = true;
  load(); // Queue the new filter while the previous request is still in flight.
  successHandler({ success: true, includeArchived: false, projects: [] });
  assert.equal(filters.length, 2);
  assert.equal(filters[1].includeArchived, true);
  assert.equal(sandbox.APP_STATE.projectRegisterRequestInFlight_, true);
});

test('F70: Snapshot archive response validates current metrics, snapshot rows and exact Project scope', () => {
  const validate = loadFunction(html, 'isConfirmedSnapshotsAndTemplatesResponse_');
  const valid = {
    success: true, activeProjectId: 'P1',
    current: {
      totalBudget: 1000, totalCommitted: null, totalActual: 200,
      budgetVariance: 800, openEscalations: 1, overdueItems: 2, highAlerts: 1
    },
    snapshots: [{
      Snapshot_ID: 'S1', Project_ID: 'P1', Label: 'Baseline',
      Budget_Variance: 800, Total_Committed: null,
      Open_Escalations: 1, Overdue_Items: 2, Captured_At: '2026-12-21'
    }]
  };
  assert.equal(validate(valid, 'P1'), true);
  assert.equal(validate(valid, 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    current: Object.assign({}, valid.current, { totalActual: '200' })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    current: Object.assign({}, valid.current, { overdueItems: -1 })
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    snapshots: [valid.snapshots[0], valid.snapshots[0]]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    snapshots: [Object.assign({}, valid.snapshots[0], { Snapshot_ID: '' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    snapshots: [Object.assign({}, valid.snapshots[0], { Budget_Variance: 'invalid' })]
  }), 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    snapshots: [Object.assign({}, valid.snapshots[0], {
      Project_ID: '', Budget_Variance: '', Open_Escalations: '', Overdue_Items: ''
    })]
  }), 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, { snapshots: new Array(31).fill(valid.snapshots[0]) }), 'P1'), false);
  assert.equal(validate(null, 'P1'), false);
});

test('F70: late Snapshot archive response cannot replace another Project and GET preserves pending idempotency key', () => {
  let successHandler = null;
  let requestedProjectId = '';
  let rendered = false;
  const body = { innerHTML: '', textContent: '' };
  const appState = { selectedProjectId: 'P1', snapshotPhase19Data: { old: true } };
  const sandbox = {
    APP_STATE: appState,
    ensureSnapshotsTemplatesModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedSnapshotsAndTemplatesResponse_: loadFunction(html, 'isConfirmedSnapshotsAndTemplatesResponse_'),
    phase19PendingRequestKey_: 'REQ-PENDING',
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiGetSnapshotsAndTemplatesData(pid) { requestedProjectId = pid; return this; }
    },
    renderSnapshotsAndTemplatesContent_: () => { rendered = true; }
  };
  const open = loadFunction(html, 'openSnapshotsAndTemplatesModal', sandbox);
  open();
  assert.equal(requestedProjectId, 'P1');
  appState.selectedProjectId = 'P2';
  successHandler({ success: true });
  assert.equal(rendered, false);
  assert.deepEqual(appState.snapshotPhase19Data, { old: true });
  const loaderStart = html.indexOf('function openSnapshotsAndTemplatesModal()');
  const loaderEnd = html.indexOf('function closeSnapshotsTemplatesModal()', loaderStart);
  const loaderSource = html.slice(loaderStart, loaderEnd);
  assert.doesNotMatch(loaderSource, /phase19PendingRequestKey_\s*=\s*''/);
});

test('F71: Cross-Module Work response validates Project/lookahead identity, item fields and count consistency', () => {
  const validate = loadFunction(html, 'isConfirmedCrossModuleWorkResponse_');
  const valid = {
    success: true, activeProjectId: 'P1', lookaheadDays: 7,
    items: [{
      module: 'Activity', label: 'WBS Task', projectId: 'P1', projectName: 'Project One',
      recordId: 'ACT-1', title: 'ACT-1: Prepare site', startDate: '2026-12-01',
      endDate: '2026-12-20', daysDelta: -1, owner: 'Owner One', progressPct: 50,
      status: 'In Progress', riskState: 'OVERDUE'
    }],
    counts: { total: 1, overdue: 1, dueSoon: 0, done: 0 }
  };
  assert.equal(validate(valid, 'P1', 'P1', 7, 7), true);
  assert.equal(validate(valid, 'P2', 'P2', 7, 7), false);
  assert.equal(validate(valid, 'P1', 'P1', 14, 14), false);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' }), 'P1', 'P1', 7, 7), false);
  assert.equal(validate(Object.assign({}, valid, { items: [Object.assign({}, valid.items[0], { riskState: 'UNKNOWN' })] }), 'P1', 'P1', 7, 7), false);
  assert.equal(validate(Object.assign({}, valid, { items: [Object.assign({}, valid.items[0], { progressPct: '50' })] }), 'P1', 'P1', 7, 7), false);
  assert.equal(validate(Object.assign({}, valid, { counts: Object.assign({}, valid.counts, { overdue: 0 }) }), 'P1', 'P1', 7, 7), false);
  assert.equal(validate(Object.assign({}, valid, { counts: Object.assign({}, valid.counts, { total: 2 }) }), 'P1', 'P1', 7, 7), false);
  assert.equal(validate(Object.assign({}, valid, { items: [Object.assign({}, valid.items[0], { recordId: '' })] }), 'P1', 'P1', 7, 7), false);
  const empty = Object.assign({}, valid, { items: [], counts: { total: 0, overdue: 0, dueSoon: 0, done: 0 } });
  assert.equal(validate(empty, 'P1', 'P1', 7, 7), true);
  assert.equal(validate(null, 'P1', 'P1', 7, 7), false);
});

test('F71: Cross-Module Work ignores superseded requests and Project/lookahead scope changes', () => {
  const successHandlers = [];
  const requests = [];
  const rendered = [];
  const body = { innerHTML: '' };
  const appState = {
    selectedProjectId: 'P1',
    scheduleRiskState: { lookaheadDays: 7 },
    crossWorkState: { moduleFilter: 'ALL', riskFilter: 'ALL', onlyActiveProject: false, searchQuery: '', data: null }
  };
  const sandbox = {
    APP_STATE: appState,
    ensureCrossWorkModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { successHandlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetCrossModuleWorkData(pid, options) { requests.push({ pid, options }); return this; }
    },
    renderCrossWorkContent_: () => rendered.push(appState.crossWorkState.data)
  };
  const open = loadFunction(html, 'openCrossWorkModal', sandbox);
  open();
  open();
  assert.equal(requests.length, 2);
  assert.equal(requests[0].pid, 'P1');
  assert.equal(requests[0].options.lookaheadDays, 7);
  successHandlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  successHandlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(body.innerHTML, /Project or lookahead window changed/);
});

test('F72: Project Module Report response validates requested identity, module and progress quality', () => {
  const validate = loadFunction(html, 'isConfirmedProjectModuleReportResponse_');
  const progress = {
    planned: 60, actual: 55, method: 'QUANTITY', rollupWeightBasis: 'TECHNICAL',
    dataQuality: 'VALID', unavailableReason: '', source: 'Effective Project WBS leaf projection'
  };
  const valid = {
    success: true, project: { id: 'P1', name: 'Project One' },
    module: 'Project Progress', generatedAt: '2026-12-21 10:00',
    currentProgress: progress, records: [{ Log_ID: 'LOG-1', Status: 'Approved' }]
  };
  assert.equal(validate(valid, 'P1', 'Project Progress'), true);
  assert.equal(validate(Object.assign({}, valid, { project: { id: 'P2', name: 'Project Two' } }), 'P1', 'Project Progress'), false);
  assert.equal(validate(Object.assign({}, valid, { module: 'Milestones' }), 'P1', 'Project Progress'), false);
  assert.equal(validate(Object.assign({}, valid, { records: {} }), 'P1', 'Project Progress'), false);
  assert.equal(validate(Object.assign({}, valid, {
    currentProgress: Object.assign({}, progress, { dataQuality: 'UNKNOWN' })
  }), 'P1', 'Project Progress'), false);
  assert.equal(validate(Object.assign({}, valid, {
    currentProgress: Object.assign({}, progress, { actual: null })
  }), 'P1', 'Project Progress'), false);
  const unavailable = Object.assign({}, valid, {
    currentProgress: Object.assign({}, progress, {
      planned: null, actual: null, dataQuality: 'UNAVAILABLE',
      unavailableReason: 'PROJECT_PROGRESS_UNAVAILABLE'
    })
  });
  assert.equal(validate(unavailable, 'P1', 'Project Progress'), true);
  assert.equal(validate(Object.assign({}, unavailable, {
    currentProgress: Object.assign({}, unavailable.currentProgress, { actual: 0 })
  }), 'P1', 'Project Progress'), false);
  const milestones = Object.assign({}, valid, {
    module: 'Milestones', currentProgress: null, records: []
  });
  assert.equal(validate(milestones, 'P1', 'Milestones'), true);
  assert.equal(validate(Object.assign({}, milestones, { currentProgress: progress }), 'P1', 'Milestones'), false);
  assert.equal(validate(null, 'P1', 'Project Progress'), false);
});

test('F72A: Project Overview and Gantt Chart suppress the shared Export Report for every role', () => {
  const tabLogic = html.slice(html.indexOf("const moduleExportBtn = document.getElementById('btn-export-module-report')"),
    html.indexOf("if (tabName === 'Project Overview')", html.indexOf("const moduleExportBtn = document.getElementById('btn-export-module-report')")));
  assert.match(tabLogic, /tabName === 'Project Overview' \|\| tabName === 'Gantt Chart'/);
  assert.doesNotMatch(extractFunction(html, 'getProjectTabExportPermissionModule_'), /'Gantt Chart': 'Gantt_Chart'/);
  assert.match(tabLogic, /suppressModuleExport \|\| !exportModule \|\| !hasProjectExportPermission_\(exportModule\)/);
  assert.match(tabLogic, /overviewExportBtn\.classList\.toggle\('hidden', tabName !== 'Project Overview' \|\| !hasProjectExportPermission_\('Projects'\)\)/);
  const exporter = extractFunction(html, 'exportCurrentModuleReport_');
  assert.match(exporter, /tab === 'Project Overview' \|\| tab === 'Gantt Chart'/);
  assert.match(exporter, /Export Report is not available on this tab/);
  assert.doesNotMatch(exporter, /openPrintDocument_\('Gantt Chart'/);
});

test('F72B: shared Export Report remains permission-gated for other tabs and Client Deck remains wired', () => {
  const exporter = extractFunction(html, 'exportCurrentModuleReport_');
  assert.match(exporter, /hasProjectExportPermission_\(exportModule\)/);
  assert.match(exporter, /exportHierarchicalWbsTree_\(\)/);
  assert.match(html, /id="btn-client-deck" onclick="openClientDeckModal\(\)"/);
  assert.match(html, /function syncClientDeckAction_\(\)/);
  assert.match(html, /function openClientDeckModal\(\)/);
  assert.match(html, /apiGenerateClientPresentation/);
  assert.match(html, /btn-export-project-overview" onclick="openProjectOverviewReportBuilder_\(\)"/);
});

test('F72: Project Module Report export uses the strict response contract before printing', () => {
  const exporter = extractFunction(html, 'exportCurrentModuleReport_');
  assert.match(exporter, /isConfirmedProjectModuleReportResponse_\(res,pid,tab\)/);
  assert.match(exporter, /reportWindow\.close\(\)/);
  assert.match(exporter, /apiGetProjectModuleReportData\(pid,tab\)/);
});

test('F73: Presentation Scope Options response validates Project identity, WBS, progress, counts and deck rows', () => {
  const validate = loadFunction(html, 'isConfirmedPresentationScopeOptionsResponse_');
  const valid = {
    success: true, projectId: 'P1',
    mainWbs: [{ id: 'MOD-1', name: 'Module One', status: 'Active', progress: 0,
      plannedProgress: 25, assignedProjectWeight: 50 }],
    subWbs: [{ id: 'ACT-1', parentId: 'MOD-1', name: 'Activity One', status: 'Active',
      progress: null, plannedProgress: null, assignedProjectWeight: 0 }],
    progressSummary: { available: true, overallActual: 0, overallPlanned: 25,
      dataQuality: 'VALID', unavailableReason: '' },
    counts: { permits: 0, milestones: 1, deliverables: 2, risks: 0 },
    decks: [{ deckId: 'DECK-1', deckTitle: 'Published Deck', focusScope: 'OVERALL',
      audienceTone: 'CLIENT', shareToken: 'TOKEN-1', shareUrl: 'https://example.test/deck',
      createdAt: '2026-12-21', createdBy: 'Owner' }]
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { projectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    mainWbs: [Object.assign({}, valid.mainWbs[0], { progress: '0' })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    subWbs: [Object.assign({}, valid.subWbs[0], { id: 'MOD-1' })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    progressSummary: Object.assign({}, valid.progressSummary, { overallActual: null })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { permits: -1 })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    decks: [Object.assign({}, valid.decks[0], { shareUrl: null })]
  }), 'P1', 'P1'), false);
  const unavailable = Object.assign({}, valid, {
    progressSummary: { available: false, overallActual: null, overallPlanned: null,
      dataQuality: 'UNAVAILABLE', unavailableReason: 'PROJECT_PROGRESS_UNAVAILABLE' }
  });
  assert.equal(validate(unavailable, 'P1', 'P1'), true);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F73: Client Deck loader ignores superseded requests and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  let rendered = 0;
  const history = { innerHTML: '' };
  const appState = {
    selectedProjectId: 'P1',
    clientDeckScopeRequestSequence: 0,
    ctx: { role: 'Administrator', permissions: { Client_Presentation_Export: { view: true, export: true } } }
  };
  const sandbox = {
    APP_STATE: appState,
    isPrivilegedClientDeckRole_: () => true,
    alert: () => {},
    DECK_SCOPE_CACHE_: { old: true },
    ensureClientDeckModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    onDeckFocusScopeChange: () => {},
    document: { getElementById: () => history },
    isConfirmedPresentationScopeOptionsResponse_: loadFunction(html, 'isConfirmedPresentationScopeOptionsResponse_'),
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetPresentationScopeOptions(pid) { requests.push(pid); return this; }
    },
    renderDeckWbsCheckboxes_: () => { rendered++; },
    renderDeckHistoryList_: () => { rendered++; }
  };
  const open = loadFunction(html, 'openClientDeckModal', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered, 0);
  assert.match(history.innerHTML, /Project changed/);
  assert.match(extractFunction(html, 'openClientDeckModal'), /DECK_SCOPE_CACHE_ = null/);
});

test('F74: System Readiness response validates complete tab inventory and summary counts', () => {
  const validate = loadFunction(html, 'isConfirmedSystemReadinessResponse_');
  const valid = {
    success: true, spreadsheetName: 'PMS Database', spreadsheetId: 'SHEET-1',
    userEmail: 'admin@example.test', role: 'Administrator', isGlobalViewer: true,
    assignedProjectsCount: 2, totalSheetsInWorkbook: 30,
    schemaVersion: 8, totalSchemaTabs: 3, schemaValid: false,
    missingCriticalTabs: 1, missingRequiredTabNames: ['Activity'],
    missingOptionalTabs: 1, missingOptionalTabNames: ['PMO_Snapshots'],
    headerIssueTabs: 0, headerMismatchDetails: [], duplicateHeaderDetails: [], blankHeaderDetails: [],
    extraWorkbookTabs: 0, extraWorkbookTabNames: [],
    triggerCheckAvailable: true, activeProjectTriggers: 1,
    digestScheduleStatus: {
      configStatus: 'NOT_CONFIGURED', enabled: false,
      triggerInventoryAvailable: true, triggerInventoryScope: 'CURRENT_USER',
      configuredTriggerVisibleToCurrentUser: null, staleTriggerCount: 0
    },
    operationalStatus: 'NOT_CONFIGURED',
    overallStatus: 'BLOCKED_DATABASE_STRUCTURE',
    manualAcceptanceStatus: 'PENDING',
    cutoverAuthorized: false,
    tabChecks: [
      { key: 'Projects', tabName: 'Projects', label: 'Projects Register', critical: true, present: true, headersMatch: true },
      { key: 'Activity', tabName: 'Activity', label: 'Activity', critical: true, present: false, headersMatch: false },
      { key: 'PMO_Snapshots', tabName: 'PMO_Snapshots', label: 'Snapshot Archive', critical: false, present: false, headersMatch: false }
    ]
  };
  assert.equal(validate(valid), true);
  assert.equal(validate(Object.assign({}, valid, { success: 'true' })), false);
  assert.equal(validate(Object.assign({}, valid, { missingCriticalTabs: 0 })), false);
  assert.equal(validate(Object.assign({}, valid, {
    tabChecks: [valid.tabChecks[0], valid.tabChecks[0]]
  })), false);
  assert.equal(validate(Object.assign({}, valid, {
    tabChecks: [Object.assign({}, valid.tabChecks[0], { present: 'true' }), valid.tabChecks[1]]
  })), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectTriggers: -1 })), false);
  assert.equal(validate(Object.assign({}, valid, { tabChecks: [] })), false);
  assert.equal(validate(null), false);
});

test('F74: System Readiness loader ignores superseded requests and Project-scope changes', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const body = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', cutoverReadinessRequestSequence: 0 };
  const sandbox = {
    APP_STATE: appState,
    ensureCutoverReadinessModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedSystemReadinessResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiAuditDatabaseCompleteness(pid) { requests.push(pid); return this; }
    },
    renderCutoverReadinessContent_: res => rendered.push(res)
  };
  const open = loadFunction(html, 'openCutoverReadinessModal', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(body.innerHTML, /Project changed/);
});

test('F75: Project Controls Registry response validates registry identity, records, lookups and permissions', () => {
  const validate = loadFunction(html, 'isConfirmedProjectControlRegistryResponse_');
  const valid = {
    success: true, registryKey: 'Risks', idCol: 'Risk_ID',
    records: [{ Risk_ID: 'RISK-1', Project_ID: 'P1', Risk_Title: 'Supply delay' }],
    mainWbs: [{ id: 'MOD-1', name: 'Module One' }],
    subWbs: [{ id: 'ACT-1', parentId: 'MOD-1', name: 'Activity One' }],
    permissions: { create: true, edit: true, delete: false, approve: true }
  };
  assert.equal(validate(valid, 'P1', 'Risks'), true);
  assert.equal(validate(valid, 'P2', 'Risks'), false);
  assert.equal(validate(valid, 'P1', 'Issues'), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [Object.assign({}, valid.records[0], { Project_ID: 'P2' })]
  }), 'P1', 'Risks'), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [valid.records[0], valid.records[0]]
  }), 'P1', 'Risks'), false);
  assert.equal(validate(Object.assign({}, valid, {
    mainWbs: [valid.mainWbs[0], valid.mainWbs[0]]
  }), 'P1', 'Risks'), false);
  assert.equal(validate(Object.assign({}, valid, {
    permissions: Object.assign({}, valid.permissions, { edit: 'true' })
  }), 'P1', 'Risks'), false);
  assert.equal(validate(Object.assign({}, valid, { idCol: '' }), 'P1', 'Risks'), false);
  assert.equal(validate(null, 'P1', 'Risks'), false);
});

test('F75: Project Controls Registry loader ignores superseded module and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const container = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', registryRequestSequence: 0 };
  const sandbox = {
    APP_STATE: appState,
    document: { getElementById: () => container },
    isConfirmedProjectControlRegistryResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetProjectControlRegistry(pid, key) { requests.push({ pid, key }); return this; }
    },
    renderControlsRegistryShell: () => rendered.push('shell'),
    renderControlsRegistryTable: () => rendered.push('table')
  };
  const open = loadFunction(html, 'openControlsRegistryModule', sandbox);
  open('Risks');
  open('Issues');
  assert.deepEqual(requests, [{ pid: 'P1', key: 'Risks' }, { pid: 'P1', key: 'Issues' }]);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(container.innerHTML, /Project changed/);
});

test('F76: Procurement/Financial response validates exact Project, schema compatibility, diagnostics and permissions', () => {
  const validate = loadFunction(html, 'isConfirmedProcurementFinancialResponse_');
  const compatibility = { canWrite: true, unsupportedFields: [], identityColumn: 'Record_ID',
    availableHeaders: ['Project_ID', 'Record_ID'] };
  const diagnostics = { projectId: 'P1', aliasConflictCount: 0, identityConflictCount: 0,
    duplicateIdentityCount: 0, aliasConflicts: [], identityConflicts: [],
    duplicateIdentities: [], truncated: false };
  const valid = {
    success: true, projectId: 'P1',
    procurementItems: [{ Project_ID: 'P1', Procurement_ID: 'PROC-1' }],
    financialItems: [{ Project_ID: 'P1', Financial_ID: 'FIN-1', Committed_Amount: 10 }],
    mainWbs: [{ id: 'MOD-1', name: 'Module One' }],
    summary: {
      procurementCount: 1, deliveryStatusFieldAvailable: true, openShipmentsCount: 1,
      unclassifiedDeliveryStatusCount: 0, delayedLogisticsCount: 0, totalProcurementValue: 100,
      totalBudget: 1000, totalCommitted: 10, committedAvailable: true,
      committedUnavailableReason: '', totalActual: 100, totalVariance: 900, overallBurnPct: 10
    },
    schemaCompatibility: { procurement: compatibility, financials: compatibility },
    schemaDiagnostics: { procurement: diagnostics, financials: diagnostics },
    permissions: {
      procurement: { create: true, edit: true, delete: false },
      financials: { create: true, edit: false, delete: false }
    }
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P2', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { projectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    procurementItems: [Object.assign({}, valid.procurementItems[0], { Project_ID: 'P2' })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { procurementCount: 2 })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    schemaCompatibility: { procurement: compatibility, financials: { canWrite: true } }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    schemaDiagnostics: { procurement: diagnostics, financials: Object.assign({}, diagnostics, { projectId: 'P2' }) }
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    permissions: { procurement: { create: true, edit: true, delete: 'false' }, financials: valid.permissions.financials }
  }), 'P1', 'P1'), false);
  const unavailableCommitments = Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, {
      totalCommitted: null, committedAvailable: false, committedUnavailableReason: 'COMMITTED_FIELD_UNAVAILABLE'
    })
  });
  assert.equal(validate(unavailableCommitments, 'P1', 'P1'), true);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F76: Procurement/Financial loader ignores superseded and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const container = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', procFinRequestSequence: 0, procFinState: { subtab: 'financials' } };
  const sandbox = {
    APP_STATE: appState,
    document: { getElementById: () => container },
    isConfirmedProcurementFinancialResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetProcurementFinancialData(pid) { requests.push(pid); return this; }
    },
    renderProcurementAndFinancialsView: () => rendered.push(appState.procFinState)
  };
  const open = loadFunction(html, 'openProcurementAndFinancialsModule', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(container.innerHTML, /Project changed/);
});

test('F77: Progress/Weekly response validates Project progress, logs, WBS options, Tasks and permissions', () => {
  const validate = loadFunction(html, 'isConfirmedProgressWeeklyResponse_');
  const valid = {
    success: true,
    project: {
      Project_ID: 'P1', Project_Name: 'Project One',
      Overall_Planned_Progress: 50, Overall_Actual_Progress: 40,
      Progress_Data_Quality: 'VALID', Progress_Unavailable_Reason: '',
      Progress_Method: 'QUANTITY', Rollup_Weight_Basis: 'TECHNICAL'
    },
    logs: [{ Log_ID: 'LOG-1', Project_ID: 'P1', Approval_Status: 'Submitted' }],
    weeklyReports: [{ Report_ID: 'WR-1', Project_ID: 'P1', Report_Status: 'Draft' }],
    mainWbs: [{ id: 'MOD-1', name: 'Module One' }],
    subWbs: [{ id: 'ACT-1', parentId: 'MOD-1', name: 'Activity One',
      measurementMethod: 'QUANTITY', targetQty: 10, actualQty: 4, uom: 'km', actualPct: 40 }],
    activities: [{ id: 'TASK-1', name: 'Task One', mainWbsId: 'MOD-1', subWbsId: 'ACT-1',
      targetQty: 10, actualQty: 4, uom: 'km', measurementMethod: 'QUANTITY', actualPct: 40, status: 'In Progress' }],
    allActivities: [{ id: 'TASK-1', name: 'Task One', mainWbsId: 'MOD-1', subWbsId: 'ACT-1',
      targetQty: 10, actualQty: 4, uom: 'km', measurementMethod: 'QUANTITY', actualPct: 40, status: 'In Progress' }],
    wbsHierarchyDepth: 2,
    permissions: { progressCreate: true, progressEdit: true, progressApprove: false, progressExport: true,
      weeklyView: true, weeklyCreate: true, weeklyEdit: true, weeklyDelete: false, weeklyExport: true }
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P2', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { project: Object.assign({}, valid.project, { Project_ID: 'P2' }) }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { logs: [Object.assign({}, valid.logs[0], { Project_ID: 'P2' })] }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { wbsHierarchyDepth: 3 }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { permissions: Object.assign({}, valid.permissions, { weeklyView: 'true' }) }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { activities: [Object.assign({}, valid.activities[0], { id: 'TASK-2' })] }), 'P1', 'P1'), false);
  const unavailable = Object.assign({}, valid, {
    project: Object.assign({}, valid.project, {
      Overall_Planned_Progress: null, Overall_Actual_Progress: null,
      Progress_Data_Quality: 'UNAVAILABLE', Progress_Unavailable_Reason: 'PROJECT_PROGRESS_UNAVAILABLE'
    })
  });
  assert.equal(validate(unavailable, 'P1', 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, {
    permissions: Object.assign({}, valid.permissions, { weeklyView: false })
  }), 'P1', 'P1'), false);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F77: Progress/Weekly loader ignores superseded requests and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const container = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', phase8RequestSequence: 0, phase8State: { activeSubTab: 'logs' } };
  const sandbox = {
    APP_STATE: appState,
    document: { getElementById: () => container },
    isConfirmedProgressWeeklyResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetProgressAndWeeklyReports(pid) { requests.push(pid); return this; }
    },
    renderPhase8Shell: () => rendered.push(appState.phase8State)
  };
  const open = loadFunction(html, 'openProgressAndWeeklyReportsModule', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(container.innerHTML, /Project changed/);
});

test('F78: Team Workload response validates Project assignments, resource rollups and permissions', () => {
  const validate = loadFunction(html, 'isConfirmedTeamWorkloadResponse_');
  const valid = {
    success: true, projectId: 'P1',
    assignments: [{ Assignment_ID: 'AS-1', Assigned_Project_ID: 'P1' }],
    resourceRollup: [{
      employeeId: 'E1', employeeName: 'Employee One', position: 'Engineer', department: 'Operations',
      activeProjectsCount: 1, activeProjectsSummary: 'P1 (Project One)', activeAssignmentsCount: 1,
      totalActiveAllocationPct: 60, isOverallocated: false,
      assignments: [{ Assignment_ID: 'AS-1', Project_ID: 'P1', Project_Name: 'Project One',
        Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Main_Scope: 'Module One',
        Allocation_Pct: 60, Status: 'Active', Start_Date: '2026-01-01', End_Date: '' }]
    }],
    mainWbs: [{ id: 'MOD-1', name: 'Module One' }],
    subWbs: [{ id: 'ACT-1', parentId: 'MOD-1', name: 'Activity One' }],
    permissions: { create: true, edit: true, delete: false, export: true }
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P2', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { projectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    assignments: [Object.assign({}, valid.assignments[0], { Assigned_Project_ID: 'P2' })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    resourceRollup: [Object.assign({}, valid.resourceRollup[0], { totalActiveAllocationPct: 20 })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    resourceRollup: [Object.assign({}, valid.resourceRollup[0], { assignments: [] })]
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    permissions: Object.assign({}, valid.permissions, { export: 'true' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F78: Team Workload loader ignores superseded and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const container = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', workloadRequestSequence: 0 };
  const sandbox = {
    APP_STATE: appState,
    document: { getElementById: () => container },
    isConfirmedTeamWorkloadResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetTeamWorkloadData(pid) { requests.push(pid); return this; }
    },
    renderTeamWorkloadView: () => rendered.push(true)
  };
  const open = loadFunction(html, 'openTeamWorkloadModule', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(container.innerHTML, /Project changed/);
});

test('F79: Digest Trigger Status validates scope, trigger config, history and admin redaction', () => {
  const validate = loadFunction(html, 'isConfirmedDigestTriggerStatusResponse_');
  const valid = {
    success: true, activeProjectId: 'P1', isAdmin: true,
    triggerInventoryAvailable: true, triggerInventoryScope: 'CURRENT_USER',
    configStatus: 'VALID', configError: '',
    config: { enabled: true, frequency: 'WEEKLY', hourOfDay: 8,
      recipients: 'pm@example.test', projectId: 'P1' },
    activeTriggerCount: 1, staleTriggerCount: 0, cleanupWarning: '',
    history: [{ Timestamp: '2026-12-21 08:00', Actor_Email: 'admin@example.test',
      Project_ID: 'P1', Summary: 'Digest sent' }]
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(valid, 'P2', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    config: Object.assign({}, valid.config, { hourOfDay: 24 })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    config: Object.assign({}, valid.config, { frequency: 'MONTHLY' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, { history: new Array(31).fill(valid.history[0]) }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    isAdmin: false, config: Object.assign({}, valid.config, { recipients: 'secret@example.test' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    isAdmin: false, config: Object.assign({}, valid.config, { recipients: '' })
  }), 'P1', 'P1'), true);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F79: Digest Trigger Status loader ignores superseded and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const body = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', digestScheduleRequestSequence: 0 };
  const sandbox = {
    APP_STATE: appState,
    ensureDigestScheduleModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedDigestTriggerStatusResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetDigestTriggerStatus(pid) { requests.push(pid); return this; }
    },
    renderDigestScheduleContent_: res => rendered.push(res)
  };
  const open = loadFunction(html, 'openDigestScheduleModal', sandbox);
  open();
  open();
  assert.deepEqual(requests, ['P1', 'P1']);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(body.innerHTML, /Project changed/);
});

test('F80: Unified PMO Digest response validates scope, options, digest text and counts', () => {
  const validate = loadFunction(html, 'isConfirmedPmoDigestResponse_');
  const options = { maxAllocPct: 100, budgetWarnPct: 85, lookaheadDays: 7 };
  const valid = {
    success: true, activeProjectId: 'P1',
    digestText: 'UNIFIED PMO HEALTH & ESCALATION DIGEST',
    counts: { projects: 3, alerts: 5, highAlerts: 2, overdue: 1, dueSoon: 2 },
    options: { maxAllocPct: 100, budgetWarnPct: 85, lookaheadDays: 7 }
  };
  assert.equal(validate(valid, 'P1', 'P1', options), true);
  assert.equal(validate(valid, 'P2', 'P2', options), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1', 'P1', options), false);
  assert.equal(validate(Object.assign({}, valid, { digestText: '' }), 'P1', 'P1', options), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { highAlerts: 6 })
  }), 'P1', 'P1', options), false);
  assert.equal(validate(Object.assign({}, valid, {
    counts: Object.assign({}, valid.counts, { overdue: -1 })
  }), 'P1', 'P1', options), false);
  assert.equal(validate(Object.assign({}, valid, {
    options: Object.assign({}, valid.options, { lookaheadDays: 14 })
  }), 'P1', 'P1', options), false);
  assert.equal(validate(valid, 'P1', 'P1', { maxAllocPct: 2000, budgetWarnPct: 0, lookaheadDays: 91 }), false);
  const boundedOptions = Object.assign({}, valid, {
    options: { maxAllocPct: 1000, budgetWarnPct: 1, lookaheadDays: 90 }
  });
  assert.equal(validate(boundedOptions, 'P1', 'P1', { maxAllocPct: 2000, budgetWarnPct: 0, lookaheadDays: 91 }), true);
  assert.equal(validate(null, 'P1', 'P1', options), false);
});

test('F80: Unified PMO Digest loader ignores superseded and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const body = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', pmoDigestRequestSequence: 0,
    alertsState: { maxAllocPct: 100, budgetWarnPct: 85 }, scheduleRiskState: { lookaheadDays: 7 } };
  const sandbox = {
    APP_STATE: appState,
    ensurePmoDigestModal_: () => ({}),
    openAuxiliaryModal_: () => {},
    document: { getElementById: () => body },
    isConfirmedPmoDigestResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiBuildUnifiedPmoDigest(pid, options) { requests.push({ pid, options }); return this; }
    },
    renderPmoDigestContent_: (res, options) => rendered.push({ res, options })
  };
  const open = loadFunction(html, 'openPmoDigestModal', sandbox);
  open();
  open();
  assert.equal(requests.length, 2);
  assert.equal(requests[0].pid, 'P1');
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(body.innerHTML, /Project changed/);
});

test('F81: Digest Dispatch Ledger response validates scope, state identities, bounds and fingerprint redaction', () => {
  const validate = loadFunction(html, 'isConfirmedPmoDigestLedgerResponse_');
  const valid = {
    success: true, activeProjectId: 'P1', ledgerInitialized: true,
    records: [{
      Request_Key: '123e4567-e89b-42d3-a456-426614174000',
      Dispatch_ID: 'DIG-123e4567-e89b-42d3-a456-426614174001',
      Dispatch_Type: 'MANUAL', Project_ID: 'P1', Status: 'UNKNOWN',
      Recipients_Count: 2, Subject: 'Weekly PMO Digest', Actor_Identity: 'admin@example.test',
      Trigger_UID: '', Scheduled_Occurrence: '', Created_At: '2026-12-21',
      Updated_At: '2026-12-21', Send_Started_At: '2026-12-21', Sent_At: '',
      Error_Code: 'MAIL_SERVICE_OUTCOME_UNKNOWN', Reconciled_By: '',
      Reconciled_At: '', Reconciliation_Notes: ''
    }]
  };
  assert.equal(validate(valid, 'P1', 'P1', 50), true);
  assert.equal(validate(valid, 'P2', 'P2', 50), false);
  assert.equal(validate(Object.assign({}, valid, { activeProjectId: 'P2' }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [Object.assign({}, valid.records[0], { Status: 'FAILED' })]
  }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [Object.assign({}, valid.records[0], { Recipients_Fingerprint: 'hash' })]
  }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [Object.assign({}, valid.records[0], { Request_Key: 'not-a-uuid' })]
  }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, {
    records: [valid.records[0], valid.records[0]]
  }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, { ledgerInitialized: false }), 'P1', 'P1', 50), false);
  assert.equal(validate(Object.assign({}, valid, { records: new Array(51).fill(valid.records[0]) }), 'P1', 'P1', 50), false);
  assert.equal(validate({ success: true, activeProjectId: 'P1', ledgerInitialized: false, records: [] }, 'P1', 'P1', 50), true);
  assert.equal(validate(null, 'P1', 'P1', 50), false);
});

test('F81: Digest Dispatch Ledger loader ignores superseded and stale Project responses', () => {
  const handlers = [];
  const requests = [];
  const rendered = [];
  const list = { innerHTML: '' };
  const appState = { selectedProjectId: 'P1', pmoDigestLedgerRequestSequence: 0 };
  const sandbox = {
    APP_STATE: appState,
    document: { getElementById: () => list },
    isConfirmedPmoDigestLedgerResponse_: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler(fn) { handlers.push(fn); return this; },
      withFailureHandler() { return this; },
      apiGetPmoDigestDispatchLedger(pid, limit) { requests.push({ pid, limit }); return this; }
    },
    renderPmoDigestDispatchLedger_: res => rendered.push(res)
  };
  const load = loadFunction(html, 'loadPmoDigestDispatchLedger_', sandbox);
  load();
  load();
  assert.deepEqual(requests, [{ pid: 'P1', limit: 50 }, { pid: 'P1', limit: 50 }]);
  handlers[0]({ success: true });
  assert.equal(rendered.length, 0);
  appState.selectedProjectId = 'P2';
  handlers[1]({ success: true });
  assert.equal(rendered.length, 0);
  assert.match(list.innerHTML, /Project changed/);
});

test('F81: Digest Dispatch Ledger API returns Project context and redacts recipient fingerprints', () => {
  const api = extractFunction(digestLedger, 'apiGetPmoDigestDispatchLedger');
  assert.match(api, /activeProjectId:pid/);
  assert.match(api, /delete r\.Recipients_Fingerprint/);
  assert.match(api, /ledgerInitialized:false/);
  assert.match(api, /ledgerInitialized:true/);
});

test('F82: Digest Trigger save response must match the submitted schedule and verified trigger state', () => {
  const validate = loadFunction(html, 'isConfirmedDigestTriggerSaveResponse_', {
    isConfirmedDigestTriggerStatusResponse_: loadFunction(html, 'isConfirmedDigestTriggerStatusResponse_')
  });
  const payload = { enabled: true, frequency: 'DAILY', hourOfDay: 9,
    projectId: 'P2', recipients: 'pm@example.test' };
  const valid = {
    success: true, activeProjectId: 'P1', isAdmin: true,
    triggerInventoryAvailable: true, triggerInventoryScope: 'CURRENT_USER',
    configStatus: 'VALID', configError: '',
    config: { enabled: true, frequency: 'DAILY', hourOfDay: 9,
      recipients: 'pm@example.test', projectId: 'P2' },
    activeTriggerCount: 1, staleTriggerCount: 1, cleanupWarning: 'Old trigger cleanup pending',
    history: []
  };
  assert.equal(validate(valid, 'P1', 'P1', payload), true);
  assert.equal(validate(Object.assign({}, valid, {
    config: Object.assign({}, valid.config, { projectId: 'P3' })
  }), 'P1', 'P1', payload), false);
  assert.equal(validate(Object.assign({}, valid, {
    config: Object.assign({}, valid.config, { recipients: 'other@example.test' })
  }), 'P1', 'P1', payload), false);
  assert.equal(validate(Object.assign({}, valid, { activeTriggerCount: 2 }), 'P1', 'P1', payload), false);
  assert.equal(validate(Object.assign({}, valid, { cleanupWarning: '' }), 'P1', 'P1', payload), false);
  assert.equal(validate(Object.assign({}, valid, { isAdmin: false }), 'P1', 'P1', payload), false);
  const disabled = Object.assign({}, valid, {
    config: Object.assign({}, valid.config, { enabled: false }),
    activeTriggerCount: 0, staleTriggerCount: 0, cleanupWarning: ''
  });
  assert.equal(validate(disabled, 'P1', 'P1', Object.assign({}, payload, { enabled: false })), true);
  assert.equal(validate(null, 'P1', 'P1', payload), false);
});

test('F82: Digest Trigger save binds its mutation to the submitted Project context', () => {
  const save = extractFunction(html, 'saveDigestScheduleConfig_');
  assert.match(save, /requestedProjectId = String\(APP_STATE\.selectedProjectId/);
  assert.match(save, /isConfirmedDigestTriggerSaveResponse_\(res, requestedProjectId, activeProjectId, payload\)/);
  assert.match(save, /apiSaveDigestTriggerConfig\(payload, requestedProjectId\)/);
  assert.match(save, /verify the saved configuration before any further changes/);
});

test('F83: Digest dispatch response binds exact request key, Project and terminal/uncertain state', () => {
  const validate = loadFunction(html, 'isConfirmedPmoDigestDispatchResponse_');
  const key = '123e4567-e89b-42d3-a456-426614174000';
  const sent = {
    success: true, requestKey: key, projectId: 'P1', status: 'SENT',
    dispatchId: 'DIG-123e4567-e89b-42d3-a456-426614174001',
    recipientsCount: 2, duplicate: false, requiresReconciliation: false
  };
  assert.equal(validate(sent, key, 'P1'), true);
  assert.equal(validate(Object.assign({}, sent, { requestKey: '123e4567-e89b-42d3-a456-426614174002' }), key, 'P1'), false);
  assert.equal(validate(Object.assign({}, sent, { projectId: 'P2' }), key, 'P1'), false);
  assert.equal(validate(Object.assign({}, sent, { recipientsCount: 51 }), key, 'P1'), false);
  assert.equal(validate(Object.assign({}, sent, { duplicate: true }), key, 'P1'), false);
  const alreadySent = Object.assign({}, sent, { status: 'ALREADY_SENT', duplicate: true });
  assert.equal(validate(alreadySent, key, 'P1'), true);
  const pending = Object.assign({}, sent, {
    status: 'PENDING', duplicate: true, requiresReconciliation: true
  });
  assert.equal(validate(pending, key, 'P1'), true);
  assert.equal(validate(Object.assign({}, pending, { requiresReconciliation: false }), key, 'P1'), false);
  const notSent = Object.assign({}, sent, {
    status: 'RECONCILED_NOT_SENT', duplicate: true
  });
  assert.equal(validate(notSent, key, 'P1'), true);
  const portfolio = Object.assign({}, sent, { projectId: 'PORTFOLIO' });
  assert.equal(validate(portfolio, key, ''), true);
  assert.equal(validate(null, key, 'P1'), false);
});

test('F83: Digest dispatch ledger helper echoes request and Project identity on fresh and duplicate outcomes', () => {
  const helper = extractFunction(digestLedger, 'dispatchPmoDigestWithLedger_');
  assert.match(helper, /requestKey:String\(q\.requestKey\|\|''\)/);
  assert.match(helper, /projectId:String\(p\.Project_ID\|\|''\)/);
  assert.match(helper, /projectId:String\(q\.projectId\|\|''\)/);
  assert.match(helper, /duplicate:false,requiresReconciliation:false/);
  assert.match(helper, /duplicate:true,requiresReconciliation:/);
});

test('F83: Manual digest sender verifies the exact request key and Project before interpreting status', () => {
  const sender = extractFunction(html, 'sendUnifiedDigestEmail_');
  assert.match(sender, /isConfirmedPmoDigestDispatchResponse_\(res, requestKey, requestedProjectId\)/);
  assert.match(sender, /apiDispatchPmoDigestEmail\(toVal, subjVal, '', requestedProjectId, digestOptions, requestKey\)/);
  assert.match(sender, /The request key has been retained/);
});


test('F84: weighted recalculation response must match the requested active Project and finite progress summary', () => {
  const validate = loadFunction(html, 'isConfirmedWeightedProgressRecalculationResponse_');
  const valid = {
    success: true,
    summary: {
      projectId: 'P1',
      method: 'Approved Activity Weights',
      overallPlanned: 42.5,
      overallActual: 37.25
    }
  };
  assert.equal(validate(valid, 'P1', 'P1'), true);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { projectId: 'P2' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(valid, 'P1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { success: false }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { method: '' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { overallPlanned: NaN })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { overallActual: 100.01 })
  }), 'P1', 'P1'), false);
  assert.equal(validate(Object.assign({}, valid, {
    summary: Object.assign({}, valid.summary, { overallActual: '37.25' })
  }), 'P1', 'P1'), false);
  assert.equal(validate(valid, '', ''), false);
  assert.equal(validate(null, 'P1', 'P1'), false);
});

test('F84: weighted recalculation UI captures Project identity and guards before rendering', () => {
  const handler = extractFunction(html, 'runWeightedProgressRollup');
  assert.match(handler, /requestedProjectId = String\(APP_STATE\.selectedProjectId \|\| ''\)\.trim\(\)/);
  assert.match(handler, /apiRecalculateWeightedProgress\(requestedProjectId, method\)/);
  assert.match(handler, /activeProjectId !== requestedProjectId/);
  assert.match(handler, /result was not applied to the active Project view/);
  const contextGuard = handler.indexOf('activeProjectId !== requestedProjectId');
  const responseValidator = handler.indexOf('isConfirmedWeightedProgressRecalculationResponse_');
  const render = handler.indexOf("getElementById('gantt-planned-val')");
  assert.ok(contextGuard >= 0 && responseValidator > contextGuard && render > responseValidator,
    'Project and response identity must be checked before Gantt values are rendered');
});


test('F84: delayed weighted recalculation cannot render into a different Project workspace', () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let requestArgs = null;
  let baselineShown = 0;
  let ganttReloads = 0;
  let fullRefreshes = 0;
  const alerts = [];
  const elements = {
    'btn-recalc-progress': { disabled: false, textContent: '' },
    'gantt-weight-method': { value: 'Approved Activity Weights' },
    'gantt-planned-val': { textContent: '' },
    'gantt-actual-val': { textContent: '' }
  };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiRecalculateWeightedProgress(projectId, method) { requestArgs = [projectId, method]; }
  };
  const run = loadFunction(html, 'runWeightedProgressRollup', {
    APP_STATE: state,
    document: { getElementById: id => elements[id] || null },
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    showBaselineRevisionResult_: () => { baselineShown++; },
    loadGanttAndBaselines: () => { ganttReloads++; },
    refreshAll: () => { fullRefreshes++; }
  });
  run();
  assert.deepEqual(Array.from(requestArgs), ['P1', 'Approved Activity Weights']);
  state.selectedProjectId = 'P2';
  successHandler({
    success: true,
    summary: {
      projectId: 'P1',
      method: 'Approved Activity Weights',
      overallPlanned: 42,
      overallActual: 37
    }
  });
  assert.equal(elements['gantt-planned-val'].textContent, '');
  assert.equal(elements['gantt-actual-val'].textContent, '');
  assert.equal(baselineShown, 0);
  assert.equal(ganttReloads, 0);
  assert.equal(fullRefreshes, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /workspace changed/i);
});


test('F85: snapshot mutation confirmation requires the returned read-model Project scope', () => {
  const validate = loadFunction(html, 'isConfirmedSnapshotMutation_');
  const row = { Snapshot_ID: 'SNP-1', Request_Key: 'req-1', Project_ID: 'P1' };
  const response = {
    success: true,
    activeProjectId: 'P1',
    snapshots: [row],
    mutation: { success: true, status: 'CAPTURED', snapshotId: 'SNP-1', requestKey: 'req-1', projectId: 'P1' }
  };
  assert.equal(validate(response, 'req-1', 'P1'), true);
  assert.equal(validate(Object.assign({}, response, { activeProjectId: 'P2' }), 'req-1', 'P1'), false);
  assert.equal(validate(Object.assign({}, response, { activeProjectId: '' }), 'req-1', 'P1'), false);
  const portfolioReplay = {
    success: true,
    activeProjectId: '',
    snapshots: [],
    mutation: { success: true, status: 'ALREADY_CAPTURED', snapshotId: 'SNP-OLD', requestKey: 'req-2', projectId: 'PORTFOLIO' }
  };
  assert.equal(validate(portfolioReplay, 'req-2', ''), true);
});

test('F85: delayed snapshot confirmation cannot render a previous Project into the active workspace', () => {
  const state = { selectedProjectId: 'P1', snapshotPhase19Data: null };
  let successHandler = null;
  let requestArgs = null;
  let renders = 0;
  const alerts = [];
  const button = { disabled: false, textContent: '' };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiCapturePmoSnapshot(payload, activeProjectId) { requestArgs = [payload, activeProjectId]; }
  };
  const capture = loadFunction(html, 'capturePhase19Snapshot_', {
    APP_STATE: state,
    phase19PendingRequestKey_: 'req-1',
    phase19PendingRequestProjectId_: 'P1',
    document: {
      getElementById(id) {
        if (id === 'btn-capture-snapshot') return button;
        if (id === 'snp-label-input' || id === 'snp-notes-input') return { value: '' };
        return null;
      }
    },
    PMS_SERVER_RUN: rpc,
    isConfirmedSnapshotMutation_: loadFunction(html, 'isConfirmedSnapshotMutation_'),
    alert: message => alerts.push(String(message)),
    renderSnapshotsAndTemplatesContent_: () => { renders++; }
  });
  capture();
  assert.equal(requestArgs[0].Idempotency_Key, 'req-1');
  assert.equal(requestArgs[0].Project_ID, 'P1');
  assert.equal(requestArgs[1], 'P1');
  state.selectedProjectId = 'P2';
  successHandler({
    success: true,
    activeProjectId: 'P1',
    snapshots: [{ Snapshot_ID: 'SNP-1', Request_Key: 'req-1', Project_ID: 'P1' }],
    mutation: { success: true, status: 'CAPTURED', snapshotId: 'SNP-1', requestKey: 'req-1', projectId: 'P1' }
  });
  assert.equal(state.snapshotPhase19Data, null);
  assert.equal(renders, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /workspace changed/i);
});

test('F85: an unresolved snapshot idempotency key cannot be reused in a different Project scope', () => {
  const alerts = [];
  let apiCalls = 0;
  const capture = loadFunction(html, 'capturePhase19Snapshot_', {
    APP_STATE: { selectedProjectId: 'P2' },
    phase19PendingRequestKey_: 'req-1',
    phase19PendingRequestProjectId_: 'P1',
    document: { getElementById: id => id === 'btn-capture-snapshot' ? { disabled: false, textContent: '' } : null },
    PMS_SERVER_RUN: { withSuccessHandler() { return this; }, withFailureHandler() { return this; }, apiCapturePmoSnapshot() { apiCalls++; } },
    alert: message => alerts.push(String(message))
  });
  capture();
  assert.equal(apiCalls, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /still awaiting confirmation/i);
});


test('F86: Escalations read API returns the exact requested active Project scope', () => {
  const api = extractFunction(code, 'apiGetEscalationsDataLocked_');
  assert.match(api, /var pid = activeProjectId \? String\(activeProjectId\)\.trim\(\) : ''/);
  assert.match(api, /activeProjectId: pid/);
  const validator = extractFunction(html, 'isConfirmedEscalationsResponse_');
  assert.match(validator, /res\.activeProjectId[\s\S]{0,120}requestedProjectId/);
});

test('F86: stale escalation save response is confirmed for its origin but never rendered into the new Project', () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let requestArgs = null;
  let renders = 0;
  const alerts = [];
  const values = {
    'btn-save-escalation': { disabled: false, textContent: '' },
    'esc-id-input': { value: '' },
    'esc-scope-input': { value: 'PROJECT' },
    'esc-pid-input': { value: 'P1' },
    'esc-project-links-input': { selectedOptions: [] },
    'esc-source-input': { value: 'MANUAL' },
    'esc-sev-input': { value: 'HIGH' },
    'esc-status-input': { value: 'OPEN' },
    'esc-title-input': { value: 'Test escalation' },
    'esc-owner-input': { value: '' },
    'esc-notes-input': { value: '' }
  };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiUpsertEscalationItem(payload, activeProjectId) { requestArgs = [payload, activeProjectId]; }
  };
  const save = loadFunction(html, 'saveEscalationForm_', {
    APP_STATE: state,
    document: { getElementById: id => values[id] || null },
    PMS_SERVER_RUN: rpc,
    isConfirmedEscalationMutation_: loadFunction(html, 'isConfirmedEscalationMutation_'),
    alert: message => alerts.push(String(message)),
    renderEscalationsContent_: () => { renders++; }
  });
  save();
  assert.equal(requestArgs[1], 'P1');
  state.selectedProjectId = 'P2';
  successHandler({
    success: true,
    activeProjectId: 'P1',
    escalations: [{
      Escalation_ID: 'ESC-1', Project_ID: 'P1', Scope_Type: 'PROJECT',
      Source_Type: 'MANUAL', Severity: 'HIGH', Title: 'Test escalation',
      Status: 'OPEN', Linked_Project_IDs: []
    }],
    mutation: {
      success: true, status: 'CREATED', escalationId: 'ESC-1',
      scopeType: 'PROJECT', projectId: 'P1', linkedProjectIds: []
    }
  });
  assert.equal(renders, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Project selection changed/i);
});

test('F86: escalation resolution callback captures and guards its originating workspace', () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let requestArgs = null;
  let renders = 0;
  const alerts = [];
  const row = { Escalation_ID: 'ESC-1', Scope_Type: 'PROJECT', Project_ID: 'P1', Status: 'OPEN', Linked_Project_IDs: [] };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiUpsertEscalationItem(payload, activeProjectId) { requestArgs = [payload, activeProjectId]; }
  };
  const resolve = loadFunction(html, 'resolveEscalationRow_', {
    APP_STATE: state,
    PMS_SERVER_RUN: rpc,
    isConfirmedEscalationMutation_: loadFunction(html, 'isConfirmedEscalationMutation_'),
    alert: message => alerts.push(String(message)),
    renderEscalationsContent_: () => { renders++; }
  });
  resolve(row);
  assert.equal(requestArgs[1], 'P1');
  state.selectedProjectId = 'P2';
  successHandler({
    success: true,
    activeProjectId: 'P1',
    escalations: [Object.assign({}, row, { Status: 'RESOLVED' })],
    mutation: {
      success: true, status: 'UPDATED', escalationId: 'ESC-1',
      scopeType: 'PROJECT', projectId: 'P1', linkedProjectIds: []
    }
  });
  assert.equal(renders, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Project selection changed/i);
});


test('F87: delayed Module, Activity and Task saves cannot reset or refresh a different Project workspace', () => {
  const cases = [
    { name: 'handleSaveMainWbs', button: 'mwbs-submit', api: 'apiSaveMainWbs', recordKey: 'mainWbs', idField: 'Main_WBS_ID', id: 'MOD-1', reset: 'resetMainWbsForm' },
    { name: 'handleSaveSubWbs', button: 'swbs-submit', api: 'apiSaveSubWbs', recordKey: 'subWbs', idField: 'Sub_WBS_ID', id: 'ACT-1', reset: 'resetSubWbsForm' },
    { name: 'handleSaveActivity', button: 'act-submit', api: 'apiSaveActivity', recordKey: 'activity', idField: 'Activity_ID', id: 'TASK-1', reset: 'resetActivityForm' }
  ];
  for (const item of cases) {
    const state = { selectedProjectId: 'P1', wbsData: { activities: [] } };
    let successHandler = null;
    let request = null;
    let baselineCalls = 0;
    let resetCalls = 0;
    let loadCalls = 0;
    const alerts = [];
    const elements = {};
    elements[item.button] = { disabled: false, textContent: '' };
    const rpc = {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; }
    };
    rpc[item.api] = payload => { request = payload; };
    const sandbox = {
      APP_STATE: state,
      document: { getElementById: id => elements[id] || (elements[id] = { value: '', checked: false, disabled: false, textContent: '' }) },
      PMS_SERVER_RUN: rpc,
      isConfirmedMutationResponse_: loadFunction(html, 'isConfirmedMutationResponse_'),
      alert: message => alerts.push(String(message)),
      showBaselineRevisionResult_: () => { baselineCalls++; },
      loadProjectWbsSchedule: () => { loadCalls++; }
    };
    sandbox[item.reset] = () => { resetCalls++; };
    const handler = loadFunction(html, item.name, sandbox);
    handler({ preventDefault() {} });
    assert.equal(request.Project_ID, 'P1', item.name + ' must submit its captured Project');
    state.selectedProjectId = 'P2';
    successHandler({
      success: true,
      [item.recordKey]: { [item.idField]: item.id, Project_ID: 'P1' }
    });
    assert.equal(baselineCalls, 0, item.name + ' must not show an old Project baseline result');
    assert.equal(resetCalls, 0, item.name + ' must preserve the current Project form');
    assert.equal(loadCalls, 0, item.name + ' must not refresh the new Project from the stale callback');
    assert.equal(alerts.length, 1, item.name + ' must explain the stale confirmation');
    assert.match(alerts[0], /Project selection changed/i);
  }
});


test('F88: delayed WBS archive and restore callbacks cannot refresh another Project workspace', async () => {
  for (const archiveFlag of [true, false]) {
    const state = { selectedProjectId: 'P1' };
    let successHandler = null;
    let requestArgs = null;
    let reloads = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiSetWbsRecordArchived(...args) { requestArgs = args; }
    };
    const handler = loadFunction(html, 'archiveWbsRecord_', {
      APP_STATE: state,
      prompt: () => 'Approved maintenance reason',
      confirm: () => true,
      PMS_SERVER_RUN: rpc,
      alert: message => alerts.push(String(message)),
      loadProjectWbsSchedule: () => { reloads++; }
    });
    await handler('main', 'MOD-1', archiveFlag);
    assert.deepEqual(Array.from(requestArgs), ['main', 'MOD-1', 'P1', archiveFlag, 'Approved maintenance reason']);
    state.selectedProjectId = 'P2';
    successHandler({
      success: true,
      recordType: 'main',
      recordId: 'MOD-1',
      projectId: 'P1',
      isArchived: archiveFlag
    });
    assert.equal(reloads, 0, 'A stale archive/restore response must not reload the new Project');
    assert.equal(alerts.length, 1, 'A stale archive/restore response must be explained');
    assert.match(alerts[0], /Project selection changed/i);
    assert.match(alerts[0], archiveFlag ? /archived in Project P1/i : /restored in Project P1/i);
  }
});

test('F88: WBS archive/restore refuses to dispatch without a selected Project', async () => {
  let apiCalls = 0;
  const alerts = [];
  const handler = loadFunction(html, 'archiveWbsRecord_', {
    APP_STATE: { selectedProjectId: '' },
    prompt: () => 'reason',
    confirm: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler() { return this; },
      apiSetWbsRecordArchived() { apiCalls++; }
    },
    alert: message => alerts.push(String(message))
  });
  await handler('main', 'MOD-1', true);
  assert.equal(apiCalls, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Select a Project/i);
});


test('F89: delayed Project Controls Registry deletion cannot hijack another Project or registry module', async () => {
  for (const switchTarget of [
    { projectId: 'P2', registryKey: 'Risks' },
    { projectId: 'P1', registryKey: 'Issues' }
  ]) {
    const state = { selectedProjectId: 'P1', registryState: { key: 'Decisions' } };
    let successHandler = null;
    let requestArgs = null;
    let opened = 0;
    let refreshed = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiDeleteProjectControlRecord(...args) { requestArgs = args; }
    };
    const handler = loadFunction(html, 'deleteControlsRegistryRecord', {
      APP_STATE: state,
      confirm: () => true,
      PMS_SERVER_RUN: rpc,
      alert: message => alerts.push(String(message)),
      openControlsRegistryModule: () => { opened++; },
      refreshAll: () => { refreshed++; }
    });
    await handler('DEC-1');
    assert.deepEqual(Array.from(requestArgs), ['P1', 'Decisions', 'DEC-1']);
    state.selectedProjectId = switchTarget.projectId;
    state.registryState = { key: switchTarget.registryKey };
    successHandler({
      success: true, status: 'DELETED', recordId: 'DEC-1',
      projectId: 'P1', entityType: 'Decisions'
    });
    assert.equal(opened, 0, 'A stale deletion must not open the original module over the current workspace');
    assert.equal(refreshed, 0, 'A stale deletion must not refresh the current workspace');
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /workspace changed/i);
    assert.match(alerts[0], /Reopen the original Project/i);
  }
});

test('F89: uncertain registry deletion failure does not refresh a changed workspace', async () => {
  const state = { selectedProjectId: 'P1', registryState: { key: 'Decisions' } };
  let failureHandler = null;
  let requestArgs = null;
  let opened = 0;
  let refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler() { return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiDeleteProjectControlRecord(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'deleteControlsRegistryRecord', {
    APP_STATE: state,
    confirm: () => true,
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    openControlsRegistryModule: () => { opened++; },
    refreshAll: () => { refreshed++; }
  });
  await handler('DEC-1');
  assert.deepEqual(Array.from(requestArgs), ['P1', 'Decisions', 'DEC-1']);
  state.selectedProjectId = 'P2';
  state.registryState = { key: 'Risks' };
  failureHandler(new Error('Audit write uncertain'));
  assert.equal(opened, 0);
  assert.equal(refreshed, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /workspace was not refreshed because it has changed/i);
});


test('F90: delayed Team Workload deletion cannot refresh another Project workspace', async () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let requestArgs = null;
  let opened = 0;
  let refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiDeleteTeamWorkloadAssignment(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'deleteWorkloadAssignment', {
    APP_STATE: state,
    confirm: () => true,
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    openTeamWorkloadModule: () => { opened++; },
    refreshAll: () => { refreshed++; }
  });
  await handler('WLA-1');
  assert.deepEqual(Array.from(requestArgs), ['P1', 'WLA-1']);
  state.selectedProjectId = 'P2';
  successHandler({
    success: true, status: 'DELETED', recordId: 'WLA-1',
    projectId: 'P1', entityType: 'Team_Workload'
  });
  assert.equal(opened, 0);
  assert.equal(refreshed, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Project selection changed/i);
  assert.match(alerts[0], /Reopen Team Workload in the original Project/i);
});

test('F90: uncertain Team Workload deletion failure does not refresh a changed Project', async () => {
  const state = { selectedProjectId: 'P1' };
  let failureHandler = null;
  let requestArgs = null;
  let opened = 0;
  let refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler() { return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiDeleteTeamWorkloadAssignment(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'deleteWorkloadAssignment', {
    APP_STATE: state,
    confirm: () => true,
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    openTeamWorkloadModule: () => { opened++; },
    refreshAll: () => { refreshed++; }
  });
  await handler('WLA-1');
  assert.deepEqual(Array.from(requestArgs), ['P1', 'WLA-1']);
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Audit write uncertain'));
  assert.equal(opened, 0);
  assert.equal(refreshed, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project selection changed/i);
});


test('F91: delayed Procurement and Financial deletions cannot refresh a changed Project or subtab', async () => {
  for (const item of [
    { name: 'deleteProcurementItem', api: 'apiDeleteProcurementItem', id: 'PR-1', subtab: 'procurement', entityType: 'Procurement' },
    { name: 'deleteFinancialItem', api: 'apiDeleteFinancialItem', id: 'FIN-1', subtab: 'financials', entityType: 'Financial_Monitoring' }
  ]) {
    for (const change of [
      { selectedProjectId: 'P2', subtab: item.subtab },
      { selectedProjectId: 'P1', subtab: item.subtab === 'procurement' ? 'financials' : 'procurement' }
    ]) {
      const state = { selectedProjectId: 'P1', procFinState: { subtab: item.subtab } };
      let successHandler = null;
      let requestArgs = null;
      let opened = 0;
      let refreshed = 0;
      const alerts = [];
      const rpc = {
        withSuccessHandler(fn) { successHandler = fn; return this; },
        withFailureHandler() { return this; }
      };
      rpc[item.api] = (...args) => { requestArgs = args; };
      const handler = loadFunction(html, item.name, {
        APP_STATE: state,
        confirm: () => true,
        PMS_SERVER_RUN: rpc,
        alert: message => alerts.push(String(message)),
        openProcurementAndFinancialsModule: () => { opened++; },
        refreshAll: () => { refreshed++; }
      });
      await handler(item.id);
      assert.deepEqual(Array.from(requestArgs), ['P1', item.id]);
      state.selectedProjectId = change.selectedProjectId;
      state.procFinState.subtab = change.subtab;
      successHandler({
        success: true, status: 'DELETED', recordId: item.id,
        projectId: 'P1', entityType: item.entityType
      });
      assert.equal(opened, 0, item.name + ' must not reopen a stale workspace');
      assert.equal(refreshed, 0, item.name + ' must not refresh a stale workspace');
      assert.equal(alerts.length, 1);
      assert.match(alerts[0], /workspace changed/i);
      assert.match(alerts[0], /original Project/i);
    }
  }
});

test('F91: uncertain Procurement and Financial deletion failures preserve a changed workspace', async () => {
  for (const item of [
    { name: 'deleteProcurementItem', api: 'apiDeleteProcurementItem', id: 'PR-1', subtab: 'procurement' },
    { name: 'deleteFinancialItem', api: 'apiDeleteFinancialItem', id: 'FIN-1', subtab: 'financials' }
  ]) {
    const state = { selectedProjectId: 'P1', procFinState: { subtab: item.subtab } };
    let failureHandler = null;
    let requestArgs = null;
    let opened = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; }
    };
    rpc[item.api] = (...args) => { requestArgs = args; };
    const handler = loadFunction(html, item.name, {
      APP_STATE: state,
      confirm: () => true,
      PMS_SERVER_RUN: rpc,
      alert: message => alerts.push(String(message)),
      openProcurementAndFinancialsModule: () => { opened++; },
      refreshAll: () => {}
    });
    await handler(item.id);
    assert.deepEqual(Array.from(requestArgs), ['P1', item.id]);
    state.selectedProjectId = 'P2';
    failureHandler(new Error('Audit write uncertain'));
    assert.equal(opened, 0, item.name + ' must not reopen another Project');
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /outcome may be unknown/i);
    assert.match(alerts[0], /workspace was not refreshed because it has changed/i);
    assert.match(alerts[0], /Project P1/i);
  }
});


test('F92: Procurement and Financial saves remain bound to their originating Project and subtab', () => {
  for (const item of [
    {
      name: 'submitProcurementForm', api: 'apiSaveProcurementItem', id: 'PR-2',
      subtab: 'procurement', idField: 'proc-id', button: 'btn-save-proc',
      fields: ['proc-po','proc-desc','proc-wbs','proc-vendor','proc-qty','proc-unit-cost','proc-total-cost','proc-eta','proc-status','proc-remarks'],
      buttonText: 'Save Procurement Item'
    },
    {
      name: 'submitFinancialForm', api: 'apiSaveFinancialItem', id: 'FIN-2',
      subtab: 'financials', idField: 'fin-id', button: 'btn-save-fin',
      fields: ['fin-cat','fin-desc','fin-wbs','fin-budget','fin-committed','fin-actual','fin-status','fin-remarks'],
      buttonText: 'Save Financial Item'
    }
  ]) {
    for (const switchContext of [
      { projectId: 'P2', subtab: item.subtab },
      { projectId: 'P1', subtab: item.subtab === 'procurement' ? 'financials' : 'procurement' }
    ]) {
      const state = { selectedProjectId: 'P1', procFinState: { subtab: item.subtab } };
      const elements = {};
      elements[item.idField] = { value: item.id };
      elements[item.button] = { disabled: false, textContent: '' };
      for (const field of item.fields) elements[field] = { value: 'test-value' };
      let successHandler = null;
      let failureHandler = null;
      let requestArgs = null;
      let expectedProject = '';
      let opened = 0;
      let refreshed = 0;
      const alerts = [];
      const rpc = {
        withSuccessHandler(fn) { successHandler = fn; return this; },
        withFailureHandler(fn) { failureHandler = fn; return this; }
      };
      rpc[item.api] = (...args) => { requestArgs = args; };
      const handler = loadFunction(html, item.name, {
        APP_STATE: state,
        document: { getElementById: id => elements[id] || (elements[id] = { value: '', disabled: false, textContent: '' }) },
        PMS_SERVER_RUN: rpc,
        isConfirmedMutationResponse_: (res, type, idField, id, projectId) => {
          expectedProject = projectId;
          return !!res && res.success === true && res.item && String(res.item[idField]) === String(id) && String(res.item.Project_ID) === String(projectId);
        },
        alert: message => alerts.push(String(message)),
        openProcurementAndFinancialsModule: () => { opened++; },
        refreshAll: () => { refreshed++; }
      });
      handler({ preventDefault() {} });
      assert.equal(requestArgs[0], 'P1', item.name + ' must send the captured Project');
      assert.equal(expectedProject, '', 'The confirmation callback must not run before a response');
      state.selectedProjectId = switchContext.projectId;
      state.procFinState.subtab = switchContext.subtab;
      successHandler({ success: true, item: { [item.idField === 'proc-id' ? 'Procurement_ID' : 'Financial_ID']: item.id, Project_ID: 'P1' } });
      assert.equal(expectedProject, 'P1', item.name + ' must validate against the initiating Project');
      assert.equal(opened, 0, item.name + ' must not reopen a stale workspace');
      assert.equal(refreshed, 0, item.name + ' must not refresh a stale workspace');
      assert.equal(alerts.length, 1);
      assert.match(alerts[0], /workspace changed/i);
    }
  }
});

test('F92: uncertain Procurement and Financial save failures preserve a changed workspace', () => {
  for (const item of [
    { name: 'submitProcurementForm', api: 'apiSaveProcurementItem', idField: 'proc-id', button: 'btn-save-proc', fields: ['proc-po','proc-desc','proc-wbs','proc-vendor','proc-qty','proc-unit-cost','proc-total-cost','proc-eta','proc-status','proc-remarks'] },
    { name: 'submitFinancialForm', api: 'apiSaveFinancialItem', idField: 'fin-id', button: 'btn-save-fin', fields: ['fin-cat','fin-desc','fin-wbs','fin-budget','fin-committed','fin-actual','fin-status','fin-remarks'] }
  ]) {
    const elements = {};
    elements[item.idField] = { value: 'RECORD-2' };
    elements[item.button] = { disabled: false, textContent: '' };
    for (const field of item.fields) elements[field] = { value: 'test-value' };
    let failureHandler = null;
    let opened = 0;
    let refreshed = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; }
    };
    rpc[item.api] = () => {};
    const handler = loadFunction(html, item.name, {
      APP_STATE: { selectedProjectId: 'P1', procFinState: { subtab: item.name === 'submitProcurementForm' ? 'procurement' : 'financials' } },
      document: { getElementById: id => elements[id] || (elements[id] = { value: '', disabled: false, textContent: '' }) },
      PMS_SERVER_RUN: rpc,
      isConfirmedMutationResponse_: () => false,
      alert: message => alerts.push(String(message)),
      openProcurementAndFinancialsModule: () => { opened++; },
      refreshAll: () => { refreshed++; }
    });
    const state = { selectedProjectId: 'P1', procFinState: { subtab: item.name === 'submitProcurementForm' ? 'procurement' : 'financials' } };
    // The function closes over the supplied state object, so mutate it after dispatch.
    // Rebuild with the same object to exercise the delayed failure callback.
    const scopedHandler = loadFunction(html, item.name, {
      APP_STATE: state,
      document: { getElementById: id => elements[id] || (elements[id] = { value: '', disabled: false, textContent: '' }) },
      PMS_SERVER_RUN: rpc,
      isConfirmedMutationResponse_: () => false,
      alert: message => alerts.push(String(message)),
      openProcurementAndFinancialsModule: () => { opened++; },
      refreshAll: () => { refreshed++; }
    });
    scopedHandler({ preventDefault() {} });
    state.selectedProjectId = 'P2';
    failureHandler(new Error('Audit write uncertain'));
    assert.equal(opened, 0, item.name + ' must not reopen another Project');
    assert.equal(refreshed, 0, item.name + ' must not refresh another Project');
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /outcome may be unknown/i);
    assert.match(alerts[0], /workspace was not refreshed because it has changed/i);
  }
});


test('F93: delayed WBS deletion cannot confirm against or refresh another Project', async () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null;
  let requestArgs = null;
  let loads = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiDeleteWbsRecord(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'deleteWbsRecord_', {
    APP_STATE: state,
    prompt: () => 'Approved structural cleanup',
    confirm: () => true,
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    loadProjectWbsSchedule: () => { loads++; }
  });
  await handler('sub', 'ACT-1');
  assert.deepEqual(Array.from(requestArgs), ['sub', 'ACT-1', 'P1', 'Approved structural cleanup']);
  state.selectedProjectId = 'P2';
  successHandler({ success: true, recordId: 'ACT-1', recordType: 'sub', projectId: 'P1' });
  assert.equal(loads, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /deleted in Project P1/i);
  assert.match(alerts[0], /current hierarchy was not refreshed/i);
});

test('F93: uncertain WBS deletion failure does not refresh a changed Project', async () => {
  const state = { selectedProjectId: 'P1' };
  let failureHandler = null;
  let requestArgs = null;
  let loads = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler() { return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiDeleteWbsRecord(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'deleteWbsRecord_', {
    APP_STATE: state,
    prompt: () => 'Approved structural cleanup',
    confirm: () => true,
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    loadProjectWbsSchedule: () => { loads++; }
  });
  await handler('main', 'MOD-1');
  assert.deepEqual(Array.from(requestArgs), ['main', 'MOD-1', 'P1', 'Approved structural cleanup']);
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Audit write uncertain'));
  assert.equal(loads, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project selection changed/i);
  assert.match(alerts[0], /Audit_Logs/i);
});

test('F93: WBS deletion refuses to dispatch without a selected Project', async () => {
  let apiCalls = 0;
  const alerts = [];
  const handler = loadFunction(html, 'deleteWbsRecord_', {
    APP_STATE: { selectedProjectId: '' },
    prompt: () => { throw new Error('Prompt must not open without a Project'); },
    confirm: () => true,
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler() { return this; },
      apiDeleteWbsRecord() { apiCalls++; }
    },
    alert: message => alerts.push(String(message))
  });
  await handler('main', 'MOD-1');
  assert.equal(apiCalls, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0], /Select a Project/i);
});


test('F94: Progress Log save remains bound to initiating Project and Logs subtab', () => {
  const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'logs' } };
  const elements = {};
  for (const id of ['p8-log-id','p8-log-date','p8-log-main','p8-log-sub','p8-log-act','p8-log-qty','p8-log-pct','p8-log-notes','p8-log-evidence','p8-log-correction-of']) elements[id] = { value: id === 'p8-log-id' ? 'LOG-94' : '' };
  elements['btn-save-p8-log'] = { disabled: false, textContent: '' };
  let successHandler = null, failureHandler = null, requestArgs = null, expectedProject = '';
  let opened = 0, refreshed = 0; const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiSaveProgressLog(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'submitDailyLogForm', {
    APP_STATE: state, document: { getElementById: id => elements[id] || (elements[id] = { value: '' }) },
    PMS_SERVER_RUN: rpc,
    isConfirmedMutationResponse_: (res, type, key, id, projectId) => { expectedProject = projectId; return res.success === true && res.log && res.log.Log_ID === id && res.log.Project_ID === projectId; },
    openProgressAndWeeklyReportsModule: () => { opened++; }, refreshAll: () => { refreshed++; },
    alert: m => alerts.push(String(m))
  });
  handler({ preventDefault() {} });
  assert.equal(requestArgs[0], 'P1');
  assert.equal(requestArgs[1].Log_ID, 'LOG-94');
  state.selectedProjectId = 'P2';
  successHandler({ success: true, log: { Log_ID: 'LOG-94', Project_ID: 'P1' } });
  assert.equal(expectedProject, 'P1');
  assert.equal(opened, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /saved in Project P1/i);
});

test('F94: Progress Log review does not reopen or refresh a changed Project', async () => {
  const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'logs', logs: [{ Log_ID: 'LOG-95', Project_ID: 'P1', Activity_ID: 'TASK-1' }] } };
  let successHandler = null, requestArgs = null, opened = 0, refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiReviewProgressLog(...args) { requestArgs = args; }
  };
  const handler = loadFunction(html, 'reviewDailyLog', {
    APP_STATE: state, confirm: () => true, PMS_SERVER_RUN: rpc,
    openProgressAndWeeklyReportsModule: () => { opened++; }, refreshAll: () => { refreshed++; },
    alert: m => alerts.push(String(m))
  });
  await handler('LOG-95', 'Approved');
  assert.deepEqual(Array.from(requestArgs), ['P1', 'LOG-95', 'Approved', true]);
  state.phase8State.activeSubTab = 'weekly';
  successHandler({ success: true, log: { Log_ID: 'LOG-95', Project_ID: 'P1' }, application: { applied: true, targetType: 'Activity', targetId: 'TASK-1' } });
  assert.equal(opened, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /review was confirmed in Project P1/i);
});

test('F94: uncertain Progress Log review failure preserves a switched Project', async () => {
  const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'logs', logs: [{ Log_ID: 'LOG-96', Project_ID: 'P1' }] } };
  let failureHandler = null, opened = 0, refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler() { return this; },
    withFailureHandler(fn) { failureHandler = fn; return this; },
    apiReviewProgressLog() {}
  };
  const handler = loadFunction(html, 'reviewDailyLog', {
    APP_STATE: state, confirm: () => true, PMS_SERVER_RUN: rpc,
    openProgressAndWeeklyReportsModule: () => { opened++; }, refreshAll: () => { refreshed++; },
    alert: m => alerts.push(String(m))
  });
  await handler('LOG-96', 'Rejected');
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Uncertain server outcome'));
  assert.equal(opened, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /workspace was not refreshed/i);
});


test('F95: Weekly Report save is bound to the initiating Project and Weekly subtab', () => {
  const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'weekly' } };
  const ids = ['p8-wk-id','p8-wk-corrects','p8-wk-week','p8-wk-period','p8-wk-main','p8-wk-lead','p8-wk-snapshot-source','p8-wk-planned','p8-wk-actual','p8-wk-acc','p8-wk-ongoing','p8-wk-pending','p8-wk-issues','p8-wk-mit','p8-wk-next','p8-wk-support','p8-wk-remarks'];
  const elements = Object.fromEntries(ids.map(id => [id, { value: id === 'p8-wk-id' ? 'WR-95' : '' }]));
  elements['btn-save-p8-wk'] = { disabled: false, textContent: '' };
  let successHandler = null, requestArgs = null, opened = 0;
  const alerts = [];
  const rpc = { withSuccessHandler(fn) { successHandler = fn; return this; }, withFailureHandler() { return this; }, apiSaveWeeklyReport(...args) { requestArgs = args; } };
  const handler = loadFunction(html, 'submitWeeklyReportForm', {
    APP_STATE: state, document: { getElementById: id => elements[id] || (elements[id] = { value: '' }) },
    PMS_SERVER_RUN: rpc,
    isConfirmedMutationResponse_: (res, type, key, id, projectId) => res.success === true && res.report && res.report.Report_ID === id && res.report.Project_ID === projectId,
    openProgressAndWeeklyReportsModule: () => { opened++; }, alert: m => alerts.push(String(m))
  });
  handler({ preventDefault() {} });
  assert.equal(requestArgs[0], 'P1'); assert.equal(requestArgs[1].Report_ID, 'WR-95');
  state.phase8State.activeSubTab = 'logs';
  successHandler({ success: true, report: { Report_ID: 'WR-95', Project_ID: 'P1' } });
  assert.equal(opened, 0); assert.match(alerts[0], /saved in Project P1/i);
});

test('F95: Weekly Report delete and void callbacks do not hijack a changed workspace', async () => {
  for (const status of ['Draft', 'Submitted']) {
    const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'weekly', weeklyReports: [{ Report_ID: 'WR-95-' + status, Report_Status: status }] } };
    let successHandler = null, requestArgs = null, apiName = '', opened = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler() { return this; },
      apiDeleteWeeklyReport(...args) { apiName = 'delete'; requestArgs = args; },
      apiVoidWeeklyReport(...args) { apiName = 'void'; requestArgs = args; }
    };
    const handler = loadFunction(html, 'manageWeeklyReportRetention', {
      APP_STATE: state, confirm: () => true, prompt: () => 'Reason for historical void',
      PMS_SERVER_RUN: rpc, openProgressAndWeeklyReportsModule: () => { opened++; },
      alert: m => alerts.push(String(m))
    });
    const id = 'WR-95-' + status;
    await handler(id);
    assert.equal(apiName, status === 'Draft' ? 'delete' : 'void');
    assert.equal(requestArgs[0], 'P1'); assert.equal(requestArgs[1], id);
    state.selectedProjectId = 'P2';
    successHandler(status === 'Draft'
      ? { success: true, status: 'DELETED', reportId: id, projectId: 'P1' }
      : { success: true, status: 'VOIDED', reportId: id, projectId: 'P1', report: { Report_Status: 'Voided' } });
    assert.equal(opened, 0); assert.match(alerts[0], /workspace changed/i);
  }
});

test('F95: uncertain Weekly Report mutation failure preserves switched workspace', async () => {
  const state = { selectedProjectId: 'P1', phase8State: { activeSubTab: 'weekly', weeklyReports: [{ Report_ID: 'WR-96', Report_Status: 'Draft' }] } };
  let failureHandler = null, opened = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler() { return this; }, withFailureHandler(fn) { failureHandler = fn; return this; },
    apiDeleteWeeklyReport() {}
  };
  const handler = loadFunction(html, 'manageWeeklyReportRetention', {
    APP_STATE: state, confirm: () => true, PMS_SERVER_RUN: rpc,
    openProgressAndWeeklyReportsModule: () => { opened++; }, alert: m => alerts.push(String(m))
  });
  await handler('WR-96');
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Audit write uncertain'));
  assert.equal(opened, 0);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /workspace was not refreshed/i);
});


test('F96: Module, Activity and Task saves preserve switched Project after uncertain transport failure', () => {
  const cases = [
    { name: 'handleSaveMainWbs', api: 'apiSaveMainWbs', button: 'mwbs-submit', fields: ['mwbs-id','mwbs-name','mwbs-lead','mwbs-weight','mwbs-b-start','mwbs-b-end','mwbs-status','mwbs-remarks'] },
    { name: 'handleSaveSubWbs', api: 'apiSaveSubWbs', button: 'swbs-submit', fields: ['swbs-id','swbs-parent','swbs-name','swbs-owner','swbs-weight','swbs-measurement-method','swbs-target-qty','swbs-actual-qty','swbs-uom','swbs-b-start','swbs-b-end','swbs-dep-type','swbs-lag','swbs-planned','swbs-status','swbs-actual-start','swbs-actual-finish','swbs-remarks','swbs-actual'] },
    { name: 'handleSaveActivity', api: 'apiSaveActivity', button: 'act-submit', fields: ['act-id','act-main-wbs','act-sub-wbs','act-name','act-owner','act-weight','act-measurement-method','act-actual-qty','act-target-qty','act-uom','act-b-start','act-b-end','act-f-start','act-f-end','act-pred','act-dep-type','act-lag','act-status','act-critical'] }
  ];
  for (const item of cases) {
    const state = { selectedProjectId: 'P1', wbsData: { activities: [] } };
    const elements = Object.fromEntries(item.fields.map(id => [id, { value: id.endsWith('-id') ? item.name + '-ID' : '', checked: false }]));
    elements[item.button] = { disabled: false, textContent: '' };
    let failureHandler = null, requestArgs = null, loads = 0;
    const alerts = [];
    const rpc = { withSuccessHandler() { return this; }, withFailureHandler(fn) { failureHandler = fn; return this; } };
    rpc[item.api] = (...args) => { requestArgs = args; };
    const handler = loadFunction(html, item.name, {
      APP_STATE: state, document: { getElementById: id => elements[id] || (elements[id] = { value: '', checked: false }) },
      isArchivedFlag_: () => false, PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m)),
      loadProjectWbsSchedule: () => { loads++; }
    });
    handler({ preventDefault() {} });
    if (item.api === 'apiSaveMainWbs' || item.api === 'apiSaveSubWbs') assert.equal(requestArgs[0].Project_ID, 'P1');
    else assert.equal(requestArgs[0].Project_ID, 'P1');
    state.selectedProjectId = 'P2';
    failureHandler(new Error('Write outcome uncertain'));
    assert.equal(loads, 0, item.name + ' must not refresh the switched Project');
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /write outcome may be unknown/i);
    assert.match(alerts[0], /Audit_Logs/i);
    assert.match(alerts[0], /current WBS view was not refreshed/i);
  }
});

test('F96: Module, Activity and Task saves reject a missing Project before dispatch', () => {
  const cases = [
    { name: 'handleSaveMainWbs', button: 'mwbs-submit' },
    { name: 'handleSaveSubWbs', button: 'swbs-submit' },
    { name: 'handleSaveActivity', button: 'act-submit' }
  ];
  for (const item of cases) {
    let apiCalls = 0; const alerts = [];
    const handler = loadFunction(html, item.name, {
      APP_STATE: { selectedProjectId: '', wbsData: { activities: [] } },
      document: { getElementById: () => ({ disabled: false, value: '', checked: false, textContent: '' }) },
      isArchivedFlag_: () => false,
      PMS_SERVER_RUN: { withSuccessHandler() { return this; }, withFailureHandler() { return this; }, apiSaveMainWbs() { apiCalls++; }, apiSaveSubWbs() { apiCalls++; }, apiSaveActivity() { apiCalls++; } },
      alert: m => alerts.push(String(m))
    });
    handler({ preventDefault() {} });
    assert.equal(apiCalls, 0, item.name + ' must not send a write without a Project');
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /Select a Project/i);
  }
});


test('F97: uncertain WBS archive and restore failures preserve a switched Project', async () => {
  for (const archiveFlag of [true, false]) {
    const state = { selectedProjectId: 'P1' };
    let failureHandler = null, requestArgs = null, loads = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiSetWbsRecordArchived(...args) { requestArgs = args; }
    };
    const handler = loadFunction(html, 'archiveWbsRecord_', {
      APP_STATE: state, prompt: () => 'Approved lifecycle correction', confirm: () => true,
      PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m)), loadProjectWbsSchedule: () => { loads++; }
    });
    await handler('sub', 'ACT-97', archiveFlag);
    assert.deepEqual(Array.from(requestArgs), ['sub', 'ACT-97', 'P1', archiveFlag, 'Approved lifecycle correction']);
    state.selectedProjectId = 'P2';
    failureHandler(new Error('Audit write uncertain'));
    assert.equal(loads, 0);
    assert.equal(alerts.length, 1);
    assert.match(alerts[0], /outcome may be unknown/i);
    assert.match(alerts[0], /Audit_Logs/i);
    assert.match(alerts[0], /current WBS view was not refreshed/i);
  }
});


test('F98: Controls Registry save remains bound to the initiating Project and registry key', () => {
  const state = { selectedProjectId: 'P1', registryState: { key: 'Risks', idCol: 'Risk_ID' } };
  const schema = { singular: 'Risk', fields: [{ name: 'Risk_Title' }] };
  const elements = { 'reg-editing-id': { value: 'R-98' }, 'reg-f-Risk_Title': { value: 'Test risk' }, 'btn-save-reg': { disabled: false, textContent: '' } };
  let successHandler = null, requestArgs = null, opened = 0, refreshed = 0;
  const alerts = [];
  const rpc = { withSuccessHandler(fn) { successHandler = fn; return this; }, withFailureHandler() { return this; }, apiSaveProjectControlRecord(...args) { requestArgs = args; } };
  const handler = loadFunction(html, 'submitControlsRegistryForm', {
    APP_STATE: state, REGISTRY_SCHEMAS: { Risks: schema },
    document: { getElementById: id => elements[id] || null }, PMS_SERVER_RUN: rpc,
    isConfirmedMutationResponse_: (res, type, idCol, id, projectId) => res.success === true && res.record && res.record.Project_ID === projectId,
    openControlsRegistryModule: () => { opened++; }, refreshAll: () => { refreshed++; }, alert: m => alerts.push(String(m))
  });
  handler({ preventDefault() {} });
  assert.equal(requestArgs[0], 'P1'); assert.equal(requestArgs[1], 'Risks'); assert.equal(requestArgs[2].Risk_ID, 'R-98'); assert.equal(requestArgs[2].Risk_Title, 'Test risk');
  state.registryState.key = 'Issues';
  successHandler({ success: true, record: { Risk_ID: 'R-98', Project_ID: 'P1' } });
  assert.equal(opened, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /workspace changed/i);
});

test('F98: Team Workload save preserves switched Project after uncertain transport failure', () => {
  const state = { selectedProjectId: 'P1' };
  const ids = ['wl-id','wl-emp-id','wl-emp-name','wl-pos','wl-dept','wl-main-wbs','wl-sub-wbs','wl-alloc','wl-status','wl-start','wl-end','wl-main-scope','wl-sub-scope','wl-remarks'];
  const elements = Object.fromEntries(ids.map(id => [id, { value: id === 'wl-id' ? 'WL-98' : '' }]));
  elements['btn-save-wl'] = { disabled: false, textContent: '' };
  let failureHandler = null, requestArgs = null, opened = 0, refreshed = 0;
  const alerts = [];
  const rpc = { withSuccessHandler() { return this; }, withFailureHandler(fn) { failureHandler = fn; return this; }, apiSaveTeamWorkloadAssignment(...args) { requestArgs = args; } };
  const handler = loadFunction(html, 'submitWorkloadForm', {
    APP_STATE: state, document: { getElementById: id => elements[id] || (elements[id] = { value: '' }) },
    PMS_SERVER_RUN: rpc, openTeamWorkloadModule: () => { opened++; }, refreshAll: () => { refreshed++; },
    alert: m => alerts.push(String(m))
  });
  handler({ preventDefault() {} });
  assert.equal(requestArgs[0], 'P1'); assert.equal(requestArgs[1].Assignment_ID, 'WL-98');
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Write outcome uncertain'));
  assert.equal(opened, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project selection changed/i);
  assert.match(alerts[0], /Audit_Logs/i);
});

test('F98: Controls Registry and Team Workload saves reject missing Project before dispatch', () => {
  let calls = 0; const alerts = [];
  const schemas = { Risks: { idCol: 'Risk_ID', singular: 'Risk', fields: [] } };
  const rpc = { withSuccessHandler() { return this; }, withFailureHandler() { return this; }, apiSaveProjectControlRecord() { calls++; }, apiSaveTeamWorkloadAssignment() { calls++; } };
  const registry = loadFunction(html, 'submitControlsRegistryForm', {
    APP_STATE: { selectedProjectId: '', registryState: { key: 'Risks' } }, REGISTRY_SCHEMAS: schemas,
    document: { getElementById: () => ({ value: '', disabled: false }) }, PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m))
  });
  const workload = loadFunction(html, 'submitWorkloadForm', {
    APP_STATE: { selectedProjectId: '' }, document: { getElementById: () => ({ value: '', disabled: false }) },
    PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m))
  });
  registry({ preventDefault() {} }); workload({ preventDefault() {} });
  assert.equal(calls, 0); assert.equal(alerts.length, 2);
  assert.match(alerts[0], /Select a Project/i); assert.match(alerts[1], /Select a Project/i);
});


test('F99: Gantt Task schedule quick edit validates the initiating Project and preserves switched views', () => {
  const state = { selectedProjectId: 'P1' };
  const elements = Object.fromEntries(['ge-id','ge-b-start','ge-b-end','ge-f-start','ge-f-end','ge-critical'].map(id => [id, { value: id === 'ge-id' ? 'GANTT-99' : '', checked: false }]));
  elements['ge-submit'] = { disabled: false, textContent: '' };
  let successHandler = null, activityArgs = null, closed = 0, loaded = 0, refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiQuickUpdateGanttActivity(...args) { activityArgs = args; }
  };
  const handler = loadFunction(html, 'submitGanttQuickEdit', {
    APP_STATE: state,
    document: { getElementById: id => elements[id] || (elements[id] = { value: '', checked: false }) },
    PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m)),
    closeGanttQuickEdit_: () => { closed++; }, loadGanttAndBaselines: () => { loaded++; }, refreshAll: () => { refreshed++; }
  });
  handler({ preventDefault() {} });
  assert.equal(activityArgs[0], 'GANTT-99');
  assert.equal(Object.prototype.hasOwnProperty.call(activityArgs[1], 'Actual_Progress'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(activityArgs[1], 'Planned_Progress'), false);
  state.selectedProjectId = 'P2';
  successHandler({ success: true, activity: { Activity_ID: 'GANTT-99', Project_ID: 'P1' }, rollSummary: {} });
  assert.equal(closed, 0); assert.equal(loaded, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /confirmed in Project P1/i);
});

test('F99: uncertain Gantt quick-edit failure does not refresh a switched Project', () => {
  const state = { selectedProjectId: 'P1' };
  const elements = Object.fromEntries(['ge-id','ge-planned','ge-b-start','ge-b-end','ge-f-start','ge-f-end','ge-critical','ge-actual'].map(id => [id, { value: id === 'ge-id' ? 'GANTT-FAIL' : '', checked: false }]));
  elements['ge-submit'] = { disabled: false, textContent: '' };
  let failureHandler = null, loaded = 0;
  const alerts = [];
  const rpc = { withSuccessHandler() { return this; }, withFailureHandler(fn) { failureHandler = fn; return this; }, apiQuickUpdateGanttActivity() {} };
  const handler = loadFunction(html, 'submitGanttQuickEdit', {
    APP_STATE: state, GANTT_QUICK_EDIT_RECORD_TYPE_: 'ACTIVITY', GANTT_QUICK_EDIT_MEASURED_: false,
    document: { getElementById: id => elements[id] || (elements[id] = { value: '', checked: false }) },
    PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m)), closeGanttQuickEdit_: () => {},
    loadGanttAndBaselines: () => { loaded++; }, refreshAll: () => {}
  });
  handler({ preventDefault() {} });
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Transport uncertain'));
  assert.equal(loaded, 0);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project selection changed/i);
});


test('F100: baseline capture validates the initiating Project and preserves a switched Gantt view', async () => {
  const state = { selectedProjectId: 'P1' };
  let successHandler = null, requestArgs = null, loaded = 0;
  const alerts = []; let prompts = 0;
  const rpc = { withSuccessHandler(fn) { successHandler = fn; return this; }, withFailureHandler() { return this; }, apiCreateProjectBaseline(...args) { requestArgs = args; } };
  const handler = loadFunction(html, 'promptCreateBaseline', {
    APP_STATE: state, prompt: () => (++prompts === 1 ? 'Approved Baseline' : 'Approval reference'),
    PMS_SERVER_RUN: rpc, alert: m => alerts.push(String(m)), loadGanttAndBaselines: () => { loaded++; }
  });
  await handler();
  assert.deepEqual(Array.from(requestArgs), ['P1', 'Approved Baseline', 'Approval reference']);
  state.selectedProjectId = 'P2';
  successHandler({ success: true, baseline: { Baseline_ID: 'BASE-100', Project_ID: 'P1' } });
  assert.equal(loaded, 0);
  assert.match(alerts[0], /baseline was captured in Project P1/i);
  assert.match(alerts[0], /current Gantt view was not refreshed/i);
});

test('F100: uncertain weighted-progress failure preserves a switched Project', () => {
  const state = { selectedProjectId: 'P1' };
  const elements = {
    'btn-recalc-progress': { disabled: false, textContent: '' },
    'gantt-weight-method': { value: 'Approved Activity Weights' }
  };
  let failureHandler = null, loaded = 0, refreshed = 0;
  const alerts = [];
  const rpc = { withSuccessHandler() { return this; }, withFailureHandler(fn) { failureHandler = fn; return this; }, apiRecalculateWeightedProgress() {} };
  const handler = loadFunction(html, 'runWeightedProgressRollup', {
    APP_STATE: state, document: { getElementById: id => elements[id] || null }, PMS_SERVER_RUN: rpc,
    alert: m => alerts.push(String(m)), loadGanttAndBaselines: () => { loaded++; }, refreshAll: () => { refreshed++; }
  });
  handler();
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Rollup outcome uncertain'));
  assert.equal(loaded, 0); assert.equal(refreshed, 0);
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project selection changed/i);
});


test('F102: Project archive and restore confirmations do not refresh a switched workspace', async () => {
  for (const archiveFlag of [true, false]) {
    const state = { selectedProjectId: 'P1' };
    let successHandler = null, failureHandler = null, requestArgs = null, refreshed = 0, prompts = 0;
    const alerts = [];
    const rpc = {
      withSuccessHandler(fn) { successHandler = fn; return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiArchiveProject(...args) { requestArgs = args; }
    };
    const handler = loadFunction(html, 'archiveProject', {
      APP_STATE: state, prompt: () => (++prompts === 1 ? 'Approved lifecycle reason' : 'Should not prompt after switch'),
      PMS_SERVER_RUN: rpc, refreshAll: () => { refreshed++; }, alert: message => alerts.push(String(message)),
      isArchivedFlag_: value => value === true || String(value).toUpperCase() === 'TRUE'
    });
    await handler('P102', archiveFlag);
    assert.deepEqual(Array.from(requestArgs), ['P102', archiveFlag, 'Approved lifecycle reason', '']);
    state.selectedProjectId = 'P2';
    if (archiveFlag) {
      successHandler({ success: true, project: { Project_ID: 'P102', Is_Archived: true, Project_Status: 'Archived' } });
    } else {
      failureHandler(new Error('RESTORE_STATUS_REQUIRED: no recorded status'));
    }
    assert.equal(refreshed, 0);
    assert.equal(prompts, 1, 'stale restore response must not launch a second status prompt');
    assert.match(alerts[0], /workspace was not refreshed|workspace was not refreshed because it has changed/i);
  }
});

test('F102: Project Register save callbacks preserve a changed workspace and unsaved form', () => {
  const block = html.slice(
    html.indexOf("document.getElementById('project-form').addEventListener"),
    html.indexOf('function badge(flag)')
  );
  assert.match(block, /const requestedWorkspaceProjectId = String\(APP_STATE\.selectedProjectId \|\| ''\)\.trim\(\)/);
  assert.match(block, /const isCurrentWorkspace = \(\) =>/);
  assert.match(block, /if \(!isCurrentWorkspace\(\)\)/);
  const staleGuard = block.indexOf('if (!isCurrentWorkspace())');
  const nextOutcomeBranch = block.indexOf('if (!confirmed)', staleGuard);
  assert.ok(staleGuard >= 0 && nextOutcomeBranch > staleGuard);
  const staleBranch = block.slice(staleGuard, nextOutcomeBranch);
  assert.match(staleBranch, /return;/);
  assert.doesNotMatch(staleBranch, /resetProjectForm\(\)|refreshAll\(\)/,
    'the stale callback branch must return without resetting or refreshing the current workspace');
  assert.match(staleBranch, /The current form and workspace were preserved/);
});


test('F103: delayed User edit confirmation cannot close a different User editor', () => {
  const elements = {
    'edit-user-id': { value: 'USR-103-A' },
    'edit-user-email': { value: 'a@example.invalid' },
    'edit-user-name': { value: 'User A' },
    'edit-user-role': { value: 'Project Manager' },
    'edit-user-dept': { value: 'PMO' },
    'edit-user-position': { value: 'Manager' },
    'edit-user-projects': { selectedOptions: [] },
    'btn-save-user-edit': { disabled: false, textContent: '' }
  };
  let successHandler = null, closed = 0, reloaded = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiUpdateUser() {}
  };
  const handler = loadFunction(html, 'handleEditUserSubmit', {
    canManageUsers_: () => true,
    document: { getElementById: id => elements[id] },
    PMS_SERVER_RUN: rpc,
    isConfirmedUpdatedUserResponse_: (res, id, email) => res.success === true && res.user.User_ID === id && res.user.Email === email,
    userAdminMutationFailureMessage_: () => 'Update failed',
    closeEditUserModal_: () => { closed++; },
    reloadAdminUsersList_: () => { reloaded++; },
    alert: message => alerts.push(String(message))
  });
  handler({ preventDefault() {} });
  elements['edit-user-id'].value = 'USR-103-B';
  successHandler({ success: true, user: { User_ID: 'USR-103-A', Email: 'a@example.invalid' } });
  assert.equal(closed, 0);
  assert.equal(reloaded, 1);
  assert.match(alerts[0], /USR-103-A was updated/i);
  assert.match(alerts[0], /current editor was left open/i);
});

test('F103: delayed User creation confirmation preserves a changed Add User draft', () => {
  let resetCount = 0, successHandler = null, reloaded = 0, requestPayload = null;
  const elements = {
    'btn-add-user': { disabled: false, textContent: '' },
    'admin-user-status-msg': { className: '', textContent: '' },
    'new-user-email': { value: 'first@example.invalid' },
    'new-user-username': { value: 'first.user' },
    'new-user-password': { value: 'temporary-password-103' },
    'new-user-name': { value: 'First User' },
    'new-user-role': { value: 'Project Manager' },
    'new-user-position': { value: 'Manager' },
    'new-user-dept': { value: 'PMO' },
    'new-user-projects': { selectedOptions: [{ value: 'P1' }] },
    'add-user-form': { reset() { resetCount++; } }
  };
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiCreateUser(payload) { requestPayload = payload; }
  };
  const handler = loadFunction(html, 'handleAddUserSubmit', {
    document: { getElementById: id => elements[id] },
    PMS_SERVER_RUN: rpc,
    isConfirmedCreatedUserResponse_: (res, email) => res.success === true && res.user.Email === email,
    userAdminMutationFailureMessage_: () => 'Create failed',
    reloadAdminUsersList_: () => { reloaded++; }
  });
  handler({ preventDefault() {} });
  assert.equal(requestPayload.email, 'first@example.invalid');
  elements['new-user-email'].value = 'second@example.invalid';
  elements['new-user-name'].value = 'Second User';
  successHandler({ success: true, user: { User_ID: 'USR-103-A', Email: 'first@example.invalid' } });
  assert.equal(resetCount, 0);
  assert.equal(reloaded, 1);
  assert.match(elements['admin-user-status-msg'].textContent, /Added first@example\.invalid/);
  assert.match(elements['admin-user-status-msg'].textContent, /current draft was preserved/i);
});


test('F104: out-of-order User list responses cannot overwrite the newest Admin list', () => {
  const callbacks = [];
  const rendered = [];
  const messages = [];
  const elements = { 'admin-user-status-msg': { className: '', textContent: '' } };
  const rpc = {
    withSuccessHandler(fn) { this.success = fn; return this; },
    withFailureHandler(fn) { this.failure = fn; return this; },
    apiGetUsersList() { callbacks.push({ success: this.success, failure: this.failure }); }
  };
  const handler = loadFunction(html, 'reloadAdminUsersList_', {
    PMS_SERVER_RUN: rpc,
    document: { getElementById: id => elements[id] },
    renderAdminUsersTable: users => rendered.push(users.map(user => user.User_ID))
  });
  handler(false);
  handler(false);
  callbacks[1].success({ success: true, users: [{ User_ID: 'NEWEST' }] });
  callbacks[0].success({ success: true, users: [{ User_ID: 'STALE' }] });
  assert.deepEqual(rendered, [['NEWEST']]);
});

test('F104: delayed User edit-load response cannot replace the most recently requested editor', () => {
  const callbacks = [];
  const elements = {
    'edit-user-id': { value: '' },
    'edit-user-email': { value: '', dataset: {}, setAttribute() {} },
    'edit-user-name': { value: '' },
    'edit-user-role': { value: '' },
    'edit-user-dept': { value: '' },
    'edit-user-position': { value: '' },
    'edit-user-projects': { options: [] }
  };
  let opened = 0;
  const rpc = {
    withSuccessHandler(fn) { this.success = fn; return this; },
    withFailureHandler(fn) { this.failure = fn; return this; },
    apiGetUsersList() { callbacks.push({ success: this.success, failure: this.failure }); }
  };
  const handler = loadFunction(html, 'openEditUserModal_', {
    canManageUsers_: () => true,
    PMS_SERVER_RUN: rpc,
    populateUserProjectOptions_: () => {},
    updateEditUserEmailRequirement_: () => {},
    document: { getElementById: id => elements[id] },
    openAuxiliaryModal_: () => { opened++; },
    alert: () => assert.fail('A stale response must not alert or change the active editor.')
  });
  handler('USR-104-A');
  handler('USR-104-B');
  callbacks[1].success({ success: true, users: [
    { User_ID: 'USR-104-A', Email: 'a@example.invalid', Full_Name: 'User A', Assigned_Project_IDs: [] },
    { User_ID: 'USR-104-B', Email: 'b@example.invalid', Full_Name: 'User B', Assigned_Project_IDs: [] }
  ] });
  assert.equal(elements['edit-user-id'].value, 'USR-104-B');
  assert.equal(elements['edit-user-email'].value, 'b@example.invalid');
  callbacks[0].success({ success: true, users: [
    { User_ID: 'USR-104-A', Email: 'a@example.invalid', Full_Name: 'User A', Assigned_Project_IDs: [] }
  ] });
  assert.equal(elements['edit-user-id'].value, 'USR-104-B');
  assert.equal(elements['edit-user-email'].value, 'b@example.invalid');
  assert.equal(opened, 1);
});


test('F105: out-of-order session refresh responses cannot replace the newest authenticated context', () => {
  const callbacks = [];
  const store = { pmo_auth_token: 'session-A', pmo_explicit_signout: '0' };
  const elements = {
    'error-box': { classList: { remove() {} } },
    'error-text': { textContent: '' },
    'admin-users-card': { classList: { toggle() {} }, style: {} },
    'user-badge': { innerHTML: '' }
  };
  const rpc = {
    withSuccessHandler(fn) { this.success = fn; return this; },
    withFailureHandler(fn) { this.failure = fn; return this; },
    apiGetSessionContext() { callbacks.push({ success: this.success, failure: this.failure }); }
  };
  const state = { ctx: { role: 'Newest', assignedProjectIds: [] } };
  let applied = 0, refreshed = 0;
  const handler = loadFunction(html, 'refreshSessionContext_', {
    document: { visibilityState: 'visible', getElementById: id => elements[id] },
    sessionStorage: { getItem: key => store[key] || null },
    PMS_SERVER_RUN: rpc,
    APP_STATE: state,
    applyRoleNavigation_: () => { applied++; },
    escapeHtmlSafe_: value => String(value),
    refreshAll: () => { refreshed++; }
  });
  handler();
  handler();
  callbacks[1].success({ success: true, context: { role: 'Newest', user: { fullName: 'Newest User' }, isAdmin: false, assignedProjectIds: [] } });
  callbacks[0].success({ success: true, context: { role: 'Stale', user: { fullName: 'Stale User' }, isAdmin: true, assignedProjectIds: ['OLD'] } });
  assert.equal(state.ctx.role, 'Newest');
  assert.match(elements['user-badge'].innerHTML, /Newest User/);
  assert.equal(applied, 1);
  assert.equal(refreshed, 0);
});

test('F105: pending session refresh cannot repopulate context after explicit sign-out', () => {
  let success = null;
  const store = { pmo_auth_token: 'session-A', pmo_explicit_signout: '0' };
  const rpc = {
    withSuccessHandler(fn) { success = fn; return this; },
    withFailureHandler() { return this; },
    apiGetSessionContext() {}
  };
  const state = { ctx: null };
  let applied = 0;
  const handler = loadFunction(html, 'refreshSessionContext_', {
    document: { visibilityState: 'visible', getElementById: () => ({ classList: { remove() {} }, style: {}, set innerHTML(value) {} }) },
    sessionStorage: { getItem: key => store[key] || null },
    PMS_SERVER_RUN: rpc,
    APP_STATE: state,
    applyRoleNavigation_: () => { applied++; },
    escapeHtmlSafe_: value => String(value),
    refreshAll: () => {}
  });
  handler();
  store.pmo_auth_token = '';
  store.pmo_explicit_signout = '1';
  success({ success: true, context: { role: 'Administrator', user: { fullName: 'Signed Out User' }, isAdmin: true, assignedProjectIds: [] } });
  assert.equal(state.ctx, null);
  assert.equal(applied, 0);
});

test('F105: logout and fresh bootstrap invalidate pending session refresh callbacks', () => {
  const logout = extractFunction(html, 'logoutPmo_');
  const bootstrap = extractFunction(html, 'initApp');
  assert.match(logout, /refreshSessionContext_\._requestSequence = \(refreshSessionContext_\._requestSequence \|\| 0\) \+ 1/);
  assert.match(bootstrap, /refreshSessionContext_\._requestSequence = \(refreshSessionContext_\._requestSequence \|\| 0\) \+ 1/);
  const refresh = extractFunction(html, 'refreshSessionContext_');
  assert.match(refresh, /pmo_explicit_signout/);
  assert.match(refresh, /requestedAuthToken/);
  assert.match(refresh, /isCurrentRequest/);
});


test('F106: bootstrap success arriving after explicit sign-out cannot restore the authenticated shell', () => {
  let success = null, failure = null, domReads = 0, loginPanels = 0;
  const store = { pmo_auth_token: 'session-A', pmo_explicit_signout: '0' };
  const rpc = {
    withSuccessHandler(fn) { success = fn; return this; },
    withFailureHandler(fn) { failure = fn; return this; },
    apiGetBootstrapData() {}
  };
  const handler = loadFunction(html, 'initApp', {
    sessionStorage: { getItem: key => store[key] || null },
    PMS_SERVER_RUN: rpc,
    document: { getElementById() { domReads++; throw new Error('stale bootstrap must not touch the UI'); } },
    showLoginPanel_: () => { loginPanels++; }
  });
  handler();
  store.pmo_auth_token = '';
  store.pmo_explicit_signout = '1';
  success({ success: false, error: 'Session expired' });
  assert.equal(domReads, 0);
  assert.equal(loginPanels, 0);
});

test('F106: bootstrap failure arriving after sign-out is ignored', () => {
  let failure = null, domReads = 0, loginPanels = 0;
  const store = { pmo_auth_token: 'session-A', pmo_explicit_signout: '0' };
  const rpc = {
    withSuccessHandler() { return this; },
    withFailureHandler(fn) { failure = fn; return this; },
    apiGetBootstrapData() {}
  };
  const handler = loadFunction(html, 'initApp', {
    sessionStorage: { getItem: key => store[key] || null },
    PMS_SERVER_RUN: rpc,
    document: { getElementById() { domReads++; throw new Error('stale bootstrap must not touch the UI'); } },
    showLoginPanel_: () => { loginPanels++; }
  });
  handler();
  store.pmo_auth_token = '';
  store.pmo_explicit_signout = '1';
  failure(new Error('late transport failure'));
  assert.equal(domReads, 0);
  assert.equal(loginPanels, 0);
});

test('F106: a newer bootstrap invalidates an older pending bootstrap response', () => {
  const successes = [];
  let loginPanels = 0, domReads = 0;
  const store = { pmo_auth_token: 'session-A', pmo_explicit_signout: '0' };
  const rpc = {
    withSuccessHandler(fn) { this.success = fn; return this; },
    withFailureHandler() { return this; },
    apiGetBootstrapData() { successes.push(this.success); }
  };
  const handler = loadFunction(html, 'initApp', {
    sessionStorage: {
      getItem: key => store[key] || null,
      removeItem: key => { delete store[key]; }
    },
    PMS_SERVER_RUN: rpc,
    document: { getElementById: id => { domReads++; return { classList: { add() {} } }; } },
    showLoginPanel_: () => { loginPanels++; }
  });
  handler();
  handler();
  successes[0]({ success: false, error: 'stale bootstrap' });
  assert.equal(domReads, 0);
  assert.equal(loginPanels, 0);
  successes[1]({ success: false, error: 'current bootstrap' });
  assert.equal(domReads, 1);
  assert.equal(loginPanels, 1);
});


test('F108: digest trigger save failure reloads authoritative status before retry', () => {
  const elements = {
    'btn-save-digest-trig': { disabled: false, textContent: '' },
    'sched-trig-enabled': { checked: true },
    'sched-trig-freq': { value: 'WEEKLY' },
    'sched-trig-hour': { value: '8' },
    'sched-trig-pid': { value: '' },
    'sched-trig-recipients': { value: 'pm@example.com' }
  };
  let failureHandler = null, reloads = 0;
  const alerts = [];
  const save = loadFunction(html, 'saveDigestScheduleConfig_', {
    APP_STATE: { selectedProjectId: 'P1', digestTriggerSaveSequence: 0 },
    document: { getElementById: id => elements[id] || null },
    alert: message => alerts.push(String(message)),
    openDigestScheduleModal: () => { reloads++; },
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiSaveDigestTriggerConfig() {}
    }
  });
  save();
  failureHandler(new Error('CONFIG_SAVED_AUDIT_FAILED: Trigger configuration was saved.'));
  assert.equal(reloads, 1, 'same-Project failure must reload the authoritative trigger status');
  assert.match(alerts[0], /configuration was saved/i);
  assert.match(alerts[0], /audit record failed/i);
  assert.match(alerts[0], /Do not retry/i);
});

test('F108: digest trigger save failure after Project switch does not hijack the new workspace', () => {
  const elements = {
    'btn-save-digest-trig': { disabled: false, textContent: '' },
    'sched-trig-enabled': { checked: true },
    'sched-trig-freq': { value: 'DAILY' },
    'sched-trig-hour': { value: '9' },
    'sched-trig-pid': { value: 'P1' },
    'sched-trig-recipients': { value: 'pm@example.com' }
  };
  let failureHandler = null, reloads = 0;
  const alerts = [];
  const state = { selectedProjectId: 'P1', digestTriggerSaveSequence: 0 };
  const save = loadFunction(html, 'saveDigestScheduleConfig_', {
    APP_STATE: state,
    document: { getElementById: id => elements[id] || null },
    alert: message => alerts.push(String(message)),
    openDigestScheduleModal: () => { reloads++; },
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiSaveDigestTriggerConfig() {}
    }
  });
  save();
  state.selectedProjectId = 'P2';
  failureHandler(new Error('CONFIG_SAVED_AUDIT_FAILED: Trigger configuration was saved.'));
  assert.equal(reloads, 0, 'stale Project failure must not reload the current workspace');
  assert.match(alerts[0], /configuration was saved/i);
  assert.match(alerts[0], /Project P1/i);
  assert.match(alerts[0], /current Project view was not refreshed/i);
});


test('F109: snapshot rolled-back failure reloads archive and retains idempotency key', () => {
  const elements = { 'btn-capture-snapshot': { disabled: false, textContent: '' }, 'snp-label-input': { value: 'Checkpoint' }, 'snp-notes-input': { value: 'Notes' } };
  let failureHandler = null, reloads = 0, alerts = [], uuidCalls = 0, sentKeys = [];
  const state = { selectedProjectId: 'P1' };
  const capture = loadFunction(html, 'capturePhase19Snapshot_', {
    APP_STATE: state,
    phase19PendingRequestKey_: '',
    phase19PendingRequestProjectId_: '',
    window: { crypto: { randomUUID: () => { uuidCalls++; return 'snapshot-request-109'; } } },
    document: { getElementById: id => elements[id] || null },
    alert: message => alerts.push(String(message)),
    openSnapshotsAndTemplatesModal: () => { reloads++; },
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiCapturePmoSnapshot(payload) { sentKeys.push(payload.Idempotency_Key); }
    }
  });
  capture();
  failureHandler(new Error('WRITE_ROLLED_BACK: Snapshot save/audit did not complete cleanly.'));
  assert.equal(reloads, 1);
  assert.match(alerts[0], /rolled back/i);
  assert.match(alerts[0], /same request key is retained/i);
  capture();
  assert.deepEqual(sentKeys, ['snapshot-request-109', 'snapshot-request-109']);
  assert.equal(uuidCalls, 1, 'retry must reuse the original idempotency key');
});

test('F109: unknown snapshot failure never refreshes a different Project workspace', () => {
  const elements = { 'btn-capture-snapshot': { disabled: false, textContent: '' }, 'snp-label-input': { value: 'Checkpoint' }, 'snp-notes-input': { value: 'Notes' } };
  let failureHandler = null, reloads = 0, alerts = [], uuidCalls = 0;
  const state = { selectedProjectId: 'P1' };
  const capture = loadFunction(html, 'capturePhase19Snapshot_', {
    APP_STATE: state,
    phase19PendingRequestKey_: '',
    phase19PendingRequestProjectId_: '',
    window: { crypto: { randomUUID: () => { uuidCalls++; return 'snapshot-request-109'; } } },
    document: { getElementById: id => elements[id] || null },
    alert: message => alerts.push(String(message)),
    openSnapshotsAndTemplatesModal: () => { reloads++; },
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiCapturePmoSnapshot() {}
    }
  });
  capture();
  state.selectedProjectId = 'P2';
  failureHandler(new Error('UNKNOWN_DO_NOT_RETRY: rollback could not be confirmed.'));
  assert.equal(reloads, 0);
  assert.match(alerts[0], /Do not retry/i);
  assert.match(alerts[0], /P1/);
  assert.match(alerts[0], /current workspace was not refreshed/i);
  assert.equal(uuidCalls, 1, 'unknown outcome retains the original request key without generating a replacement');
});


test('F110: Project archive audit/transport failure refreshes only the original active workspace', async () => {
  const state = { selectedProjectId: 'P1' };
  let failureHandler = null, refreshed = 0;
  const alerts = [];
  const handler = loadFunction(html, 'archiveProject', {
    APP_STATE: state,
    prompt: () => 'Approved lifecycle reason',
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiArchiveProject() {}
    },
    refreshAll: () => { refreshed++; },
    alert: message => alerts.push(String(message))
  });
  await handler('P1', true);
  failureHandler(new Error('Primary audit write failed after Project state update.'));
  assert.equal(refreshed, 1, 'same-workspace uncertain archive must reload authoritative Project state');
  assert.match(alerts[0], /outcome may be unknown/i);
  assert.match(alerts[0], /Project Register is refreshing/i);
});

test('F110: Project archive failure after workspace switch never refreshes the new workspace', async () => {
  const state = { selectedProjectId: 'P1' };
  let failureHandler = null, refreshed = 0;
  const alerts = [];
  const handler = loadFunction(html, 'archiveProject', {
    APP_STATE: state,
    prompt: () => 'Approved lifecycle reason',
    PMS_SERVER_RUN: {
      withSuccessHandler() { return this; },
      withFailureHandler(fn) { failureHandler = fn; return this; },
      apiArchiveProject() {}
    },
    refreshAll: () => { refreshed++; },
    alert: message => alerts.push(String(message))
  });
  await handler('P1', true);
  state.selectedProjectId = 'P2';
  failureHandler(new Error('Primary audit write failed.'));
  assert.equal(refreshed, 0);
  assert.match(alerts[0], /workspace was not refreshed because it has changed/i);
});


test('F111: Project form transport failure refreshes same-workspace register for reconciliation', () => {
  const block = html.slice(
    html.indexOf("document.getElementById('project-form').addEventListener"),
    html.indexOf('function badge(flag)')
  );
  assert.match(block, /Project save outcome may be unknown/);
  assert.match(block, /inspect the saved Project and Audit_Logs before retrying/);
  assert.match(block, /refreshAll\(\);/);
  const errorHandler = block.slice(block.indexOf('const onErr = err =>'), block.indexOf("if (editingId)"));
  const staleBranch = errorHandler.slice(errorHandler.indexOf("if (!isCurrentWorkspace())"), errorHandler.indexOf("alert('Project save outcome may be unknown"));
  assert.doesNotMatch(staleBranch, /refreshAll\(\)/, 'stale workspace must not refresh the newly selected Project');
});


test('LIVE-UI-001: edit email is optional only for active password-login non-Administrators', () => {
  const email = {
    dataset: { passwordLogin: 'true' },
    required: true,
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; }
  };
  const role = { value: 'Project Team Member' };
  const hint = { textContent: '' };
  const update = loadFunction(html, 'updateEditUserEmailRequirement_', {
    document: { getElementById(id) {
      return id === 'edit-user-email' ? email : id === 'edit-user-role' ? role : id === 'edit-user-email-hint' ? hint : null;
    } }
  });

  update();
  assert.equal(email.required, false);
  assert.equal(email.attributes['aria-required'], 'false');
  assert.match(hint.textContent, /Optional for this active username\/password account/);

  role.value = 'Administrator';
  update();
  assert.equal(email.required, true);
  assert.equal(email.attributes['aria-required'], 'true');

  role.value = 'Project Manager';
  email.dataset.passwordLogin = 'false';
  update();
  assert.equal(email.required, true);
  assert.match(hint.textContent, /Required for Google-authenticated and Administrator accounts/);

  assert.match(html, /edit-user-role" required onchange="updateEditUserEmailRequirement_\(\)"/);
  assert.doesNotMatch(html, /id="edit-user-email" type="email" required/);
  assert.match(extractFunction(html, 'openEditUserModal_'), /user\.Has_Password_Login === true/);
  assert.match(extractFunction(html, 'openEditUserModal_'), /updateEditUserEmailRequirement_\(\)/);
});


test('SYSTEM interaction dialogs replace native confirm and prompt calls throughout the application', () => {
  assert.match(html, /function showSystemConfirmation_\(message, options\)/);
  assert.match(html, /function showSystemInput_\(message, defaultValue, options\)/);
  assert.match(html, /id="pmo-system-interaction"/);
  assert.match(html, /id="pmo-system-interaction-input"/);
  assert.match(html, /window\.alert = function \(message\)/);
  assert.doesNotMatch(html, /\b(?:confirm|prompt)\s*\(/);
  for (const name of ['archiveWbsRecord_', 'deleteWbsRecord_', 'deleteDailyLog', 'reviewDailyLog',
    'manageWeeklyReportRetention', 'startFreshDatabase_', 'deleteUserAccount_']) {
    assert.match(html, new RegExp('async function ' + name + '\\('));
  }
});

test('SYSTEM interaction dialogs preserve cancellation and sensitive password entry', () => {
  assert.match(html, /closeSystemInteraction_\(null\)/);
  assert.match(html, /inputType === 'password' \? 'password' : 'text'/);
  assert.match(html, /input\.value = config\.defaultValue/);
  assert.match(html, /await showSystemInput_\('Enter a new temporary password[^\n]*\{ inputType: 'password' \}/);
});


test('WBS delete diagnostics identify exact Module child records and linked Progress Logs', () => {
  const helper = extractFunction(code, 'buildWbsDeleteBlockers_');
  const format = extractFunction(code, 'formatWbsDeleteBlockers_');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(helper + '\n' + format, sandbox);
  const blockers = sandbox.buildWbsDeleteBlockers_('main', 'MOD-021', 'PRJ-BSCS',
    [{ Project_ID: 'PRJ-BSCS', Sub_WBS_ID: 'ACT-1', Parent_Main_WBS_ID: 'MOD-021', Task_Name: 'Site Survey' }],
    [{ Project_ID: 'PRJ-BSCS', Activity_ID: 'TSK-1', Main_WBS_ID: 'MOD-021', Sub_WBS_ID: 'ACT-1', Activity_Name: 'Measure route' }],
    [
      { Project_ID: 'PRJ-BSCS', Log_ID: 'LOG-1', Main_WBS_ID: 'MOD-021', Log_Date: '2026-12-20', Status: 'Submitted' },
      { Project_ID: 'OTHER', Log_ID: 'LOG-OTHER', Main_WBS_ID: 'MOD-021' }
    ], []);
  assert.deepEqual(JSON.parse(JSON.stringify(blockers)).map(x => [x.category, x.recordId]), [
    ['Child Activity', 'ACT-1'], ['Child Task', 'TSK-1'], ['Progress Log History', 'LOG-1']
  ]);
  const message = sandbox.formatWbsDeleteBlockers_('main', 'MOD-021', blockers);
  assert.match(message, /WBS_DELETE_BLOCKED/);
  assert.match(message, /ACT-1/);
  assert.match(message, /TSK-1/);
  assert.match(message, /LOG-1/);
  assert.match(message, /No deletion was performed/);
});

test('WBS delete diagnostics identify Activity Task, Task Progress Log and schedule dependency blockers', () => {
  const helper = extractFunction(code, 'buildWbsDeleteBlockers_');
  const format = extractFunction(code, 'formatWbsDeleteBlockers_');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(helper + '\n' + format, sandbox);
  const taskBlockers = sandbox.buildWbsDeleteBlockers_('sub', 'ACT-9', 'P1', [],
    [{ Project_ID: 'P1', Activity_ID: 'TSK-9', Sub_WBS_ID: 'ACT-9', Activity_Name: 'Cable pulling' }],
    [{ Project_ID: 'P1', Log_ID: 'LOG-9', Activity_ID: 'TSK-9', Status: 'Approved' }], []);
  assert.deepEqual(JSON.parse(JSON.stringify(taskBlockers)).map(x => [x.category, x.recordId]), [
    ['Child Task', 'TSK-9'], ['Progress Log History', 'LOG-9']
  ]);
  const leafBlockers = sandbox.buildWbsDeleteBlockers_('activity', 'TSK-9', 'P1', [], [],
    [{ Project_ID: 'P1', Log_ID: 'LOG-10', Activity_ID: 'TSK-9' }], [
      { Project_ID: 'P1', Dependency_ID: 'DEP-1', Predecessor_ID: 'TSK-9', Successor_ID: 'TSK-10', Dependency_Type: 'FS' }
    ]);
  assert.deepEqual(JSON.parse(JSON.stringify(leafBlockers)).map(x => [x.category, x.recordId]), [
    ['Progress Log History', 'LOG-10'], ['Schedule Dependency', 'DEP-1']
  ]);
});


test('Client role export authorization is enforced on backend report generation', () => {
  const endpoint = extractFunction(code, 'apiGetProjectModuleReportData');
  assert.match(endpoint, /assertPermission_\(spec\[0\], 'view', pid\)/);
  assert.match(endpoint, /assertPermission_\(spec\[0\], 'export', pid\)/);
  assert.match(endpoint, /if \(key === 'Project Progress'\) assertPermission_\('WBS_Schedule', 'view', pid\)/);
});

test('Client Team Workload resource rollup is restricted to the active assigned Project', () => {
  const endpoint = extractFunction(code, 'apiGetTeamWorkloadData');
  assert.match(endpoint, /normalizeRoleName_\(ctx\.role\) !== 'Client' \|\| String\(w\.Assigned_Project_ID \|\| ''\)\.trim\(\) === pid/);
  assert.match(endpoint, /const projectAssignments = allWorkload\.filter\(/);
});

test('Frontend report export controls and handlers require effective module export permission', () => {
  const moduleMap = extractFunction(html, 'getProjectTabExportPermissionModule_');
  const permission = extractFunction(html, 'hasProjectExportPermission_');
  const report = extractFunction(html, 'exportCurrentModuleReport_');
  const overview = extractFunction(html, 'openProjectOverviewReportBuilder_');
  assert.match(moduleMap, /'Project Overview': 'Projects'/);
  assert.match(permission, /permissions\[moduleName\]\.export === true/);
  assert.match(html, /suppressModuleExport \|\| !exportModule \|\| !hasProjectExportPermission_\(exportModule\)/);
  assert.match(report, /if \(!hasProjectExportPermission_\(exportModule\)\)/);
  assert.match(overview, /if \(!hasProjectExportPermission_\('Projects'\)\)/);
});


test('Client workspace is project-first, hides PMO navigation and excludes non-client modules', () => {
  const isClient = loadFunction(html, 'isClientWorkspaceRole_', {
    APP_STATE: { ctx: { role: 'Client' } }
  });
  const isManager = loadFunction(html, 'isClientWorkspaceRole_', {
    APP_STATE: { ctx: { role: 'Project Manager' } }
  });
  assert.equal(isClient(), true);
  assert.equal(isManager(), false);

  const navigation = extractFunction(html, 'applyRoleNavigation_');
  assert.match(html, /id="portfolio-nav-section"/);
  assert.match(navigation, /portfolioSection\.classList\.toggle\('hidden', isClient\)/);
  assert.match(html, /#sidebar \.nav-btn\.hidden, #sidebar \.proj-tab\.hidden \{ display: none !important; \}/);
  assert.match(navigation, /isClient \|\| access\.Portfolio !== true/);
  assert.match(navigation, /isClient \|\| access\.Project_Register !== true/);
  assert.match(navigation, /isClient \|\| access\.Users_Permissions !== true/);
  assert.match(navigation, /Team Workload.*Procurement and Logistics.*Financial Monitoring/s);
  assert.match(html, /id="view-client-home"/);
  assert.match(html, /Please select an assigned project from the project selector above to continue/);
  assert.match(extractFunction(html, 'switchView'), /viewName === 'client-home'/);
  assert.match(extractFunction(html, 'selectProjectWorkspace'), /switchView\('client-home'\)/);
});

test('Client WBS and Schedule interface hides all three creation forms and triggers', () => {
  const modal = extractFunction(html, 'enableProjectFormModal_');
  const sync = extractFunction(html, 'syncProjectFormTriggers_');
  const loader = extractFunction(html, 'loadProjectWbsSchedule');
  assert.match(modal, /syncProjectFormTriggers_\(\)/);
  assert.match(sync, /isClientWorkspaceRole_\(\)/);
  assert.match(sync, /canShowProjectFormTrigger_\(formId\)/);
  assert.match(sync, /!meta\.tabKey \|\| meta\.tabKey !== APP_STATE\.selectedProjectTab/);
  assert.match(modal, /tabKey: APP_STATE\.selectedProjectTab/);
  assert.match(loader, /syncProjectFormTriggers_\(\)/);
  assert.match(loader, /clientReadOnly \|\| !res\.canManageWbs/);
  assert.match(loader, /clientReadOnly \|\| !res\.canCreateActivities/);
  assert.match(html, /enableProjectFormModal_\('main-wbs-form', '\+ Add Module'/);
  assert.match(html, /enableProjectFormModal_\('sub-wbs-form', '\+ Add Activity'/);
  assert.match(html, /enableProjectFormModal_\('activity-form', '\+ Add Task'/);
});

test('Client Deck action is restored for privileged roles only and remains explicitly permission-gated', () => {
  const isClient = loadFunction(html, 'isPrivilegedClientDeckRole_', {
    APP_STATE: { ctx: { role: 'Client' } }
  });
  const isAdmin = loadFunction(html, 'isPrivilegedClientDeckRole_', {
    APP_STATE: { ctx: { role: 'Administrator' } }
  });
  const isManager = loadFunction(html, 'isPrivilegedClientDeckRole_', {
    APP_STATE: { ctx: { role: 'Project Manager' } }
  });
  const isManagement = loadFunction(html, 'isPrivilegedClientDeckRole_', {
    APP_STATE: { ctx: { role: 'Management' } }
  });
  assert.equal(isClient(), false);
  assert.equal(isAdmin(), true);
  assert.equal(isManager(), true);
  assert.equal(isManagement(), false);
  assert.match(html, /id="btn-client-deck" onclick="openClientDeckModal\(\)"/);
  assert.match(extractFunction(html, 'syncClientDeckAction_'), /!APP_STATE\.selectedProjectId \|\| !isPrivilegedClientDeckRole_\(\)/);
  const handler = extractFunction(html, 'openClientDeckModal');
  assert.match(handler, /!isPrivilegedClientDeckRole_\(\)/);
  assert.match(handler, /deckPermission\.view !== true \|\| deckPermission\.export !== true/);
  assert.match(handler, /An Administrator must explicitly grant Client_Presentation_Export view and export permissions/);
  const scopeEndpoint = extractFunction(code, 'apiGetPresentationScopeOptions');
  const generateEndpoint = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(scopeEndpoint, /assertPermission_\('Client_Presentation_Export', 'view', pid\)/);
  assert.match(generateEndpoint, /assertPermission_\('Client_Presentation_Export', 'export', pid\)/);
});

test('Client shell keeps Client Deck action hidden and clears stale project selector after list failure', () => {
  const isClient = loadFunction(html, 'isPrivilegedClientDeckRole_', {
    APP_STATE: { ctx: { role: 'Client' } }
  });
  assert.equal(isClient(), false);
  assert.match(extractFunction(html, 'syncClientDeckAction_'), /!isPrivilegedClientDeckRole_\(\)/);
  const failure = extractFunction(html, 'showPortfolioLoadError_');
  assert.match(failure, /active-project-select/);
  assert.match(failure, /projectSelect\.innerHTML/);
  assert.match(failure, /switchView\('client-home'\)/);
});


test('Client cannot directly switch to hidden PMO pages or excluded project modules', () => {
  const switchView = extractFunction(html, 'switchView');
  const selectTab = extractFunction(html, 'selectProjectTab');
  assert.match(switchView, /viewName === 'register' && \(isClientWorkspaceRole_\(\) \|\| access\.Project_Register !== true\)/);
  assert.match(switchView, /viewName === 'users' && \(isClientWorkspaceRole_\(\) \|\| access\.Users_Permissions !== true\)/);
  assert.match(selectTab, /clientExcludedTab/);
  assert.match(selectTab, /\|\| clientExcludedTab/);
});


test('AUTH STARTUP: unauthenticated visitors see the PPCS login panel without automatic Google identity lookup', () => {
  const calls = [];
  const startup = loadFunction(html, 'initializePpcsStartup_', {
    initializeTheme() { calls.push('theme'); },
    sessionStorage: { getItem(key) { return key === 'pmo_explicit_signout' ? null : ''; }, removeItem() {} },
    showLoginPanel_(message) { calls.push(['login', message]); },
    restoreAuthenticatedShell_() { calls.push('restore-shell'); },
    initApp() { calls.push('init-app'); }
  });
  startup();
  assert.deepEqual(calls, ['theme', ['login', '']]);
  assert.match(html, /<body class="pmo-auth-logged-out/);
  assert.match(html, /function initializePpcsStartup_\(\)[\s\S]*?if \(!sessionStorage\.getItem\('pmo_auth_token'\)\)[\s\S]*?showLoginPanel_\(''\)/);
  assert.match(html, /google\.accounts\.id\.renderButton/);
  assert.doesNotMatch(html, /google\.accounts\.id\.prompt\s*\(/);
});

test('AUTH STARTUP: an existing PPCS token restores the shell and validates the session', () => {
  const calls = [];
  const startup = loadFunction(html, 'initializePpcsStartup_', {
    initializeTheme() { calls.push('theme'); },
    sessionStorage: { getItem(key) { return key === 'pmo_auth_token' ? 'existing-token' : null; }, removeItem() {} },
    showLoginPanel_() { calls.push('login'); },
    restoreAuthenticatedShell_() { calls.push('restore-shell'); },
    initApp() { calls.push('init-app'); }
  });
  startup();
  assert.deepEqual(calls, ['theme', 'restore-shell', 'init-app']);
});

test('AUTH STARTUP: explicit sign-out clears any stale token and remains on the PPCS login panel', () => {
  const calls = [];
  const startup = loadFunction(html, 'initializePpcsStartup_', {
    initializeTheme() { calls.push('theme'); },
    sessionStorage: {
      getItem(key) { return key === 'pmo_explicit_signout' ? '1' : 'stale-token'; },
      removeItem(key) { calls.push(['remove', key]); }
    },
    showLoginPanel_(message) { calls.push(['login', message]); },
    restoreAuthenticatedShell_() { calls.push('restore-shell'); },
    initApp() { calls.push('init-app'); }
  });
  startup();
  assert.deepEqual(calls, [
    'theme', ['remove', 'pmo_auth_token'],
    ['login', 'You have been signed out. Sign in to continue.']
  ]);
});

test('AUTH STARTUP: rejected or expired PPCS tokens are discarded before returning to login', () => {
  const init = extractFunction(html, 'initApp');
  assert.match(init, /if \(!res\.success\) \{\s*sessionStorage\.removeItem\('pmo_auth_token'\);\s*showLoginPanel_/);
  assert.match(init, /\.withFailureHandler\(err => \{[\s\S]*?sessionStorage\.removeItem\('pmo_auth_token'\)/);
});


test('AUTH STARTUP: Google login control uses requested Continue with Google label', () => {
  assert.match(html, /<div id="google-signin-button" class="flex justify-center"><\/div>/);
  assert.match(html, /onclick="retryGoogleAuthentication_\(\)"[^>]*>Continue with Google<\/button>/);
  assert.match(html, /function retryGoogleAuthentication_\(\)[\s\S]*?apiDispatch\('apiGetSessionContext'/);
  assert.match(html, /google\.accounts\.id\.renderButton/);
  assert.doesNotMatch(html, /google\.accounts\.id\.prompt\s*\(/);
});


test('PROJECT OVERVIEW KPI: record-based KPI cards open project-scoped drill-down lists', () => {
  ['deliverables', 'risks', 'issues', 'approvals', 'milestones'].forEach(kind => {
    assert.ok(html.includes("openProjectOverviewKpiDrilldown_('" + kind + "')"), 'Missing clickable KPI: ' + kind);
  });
  assert.ok(html.includes('function ensureProjectOverviewKpiDrawer_()'));
  assert.ok(html.includes('function openProjectOverviewKpiRecord_(index)'));
  assert.ok(html.includes('openRecordDetailsModal(titles[kind] || \'Record Details\', record)'));
  assert.ok(html.includes('projectOverviewKpiDrilldownProjectId'));
  assert.ok(html.includes('isArray(res.milestoneRecords)'));
  assert.ok(html.includes('res.approvalRecords === null || isArray(res.approvalRecords)'));
});

test('PROJECT OVERVIEW KPI: drill-down lists apply the same open/closed status rules as KPI counts', () => {
  const getRecords = loadFunction(html, 'getProjectOverviewKpiRecords_');
  const data = {
    deliverableRecords: [{ Deliverable_ID: 'D-OPEN', General_Status: 'Submitted' }, { Deliverable_ID: 'D-DONE', General_Status: 'Approved' }],
    riskRecords: [{ Risk_ID: 'R-OPEN', Current_Status: 'Open' }, { Risk_ID: 'R-CLOSED', Current_Status: 'Resolved' }],
    issueRecords: [{ Issue_ID: 'I-OPEN', Issue_Status: 'In Progress' }, { Issue_ID: 'I-CLOSED', Issue_Status: 'Closed' }],
    approvalRecords: [{ Approval_ID: 'A-OPEN', Approval_Status: 'Under Review' }, { Approval_ID: 'A-DONE', Approval_Status: 'Approved with Comments' }],
    milestoneRecords: [{ Milestone_ID: 'M-1' }, { Milestone_ID: 'M-2' }]
  };
  assert.deepEqual(Array.from(getRecords('deliverables', data), r => r.Deliverable_ID), ['D-OPEN']);
  assert.deepEqual(Array.from(getRecords('risks', data), r => r.Risk_ID), ['R-OPEN']);
  assert.deepEqual(Array.from(getRecords('issues', data), r => r.Issue_ID), ['I-OPEN']);
  assert.deepEqual(Array.from(getRecords('approvals', data), r => r.Approval_ID), ['A-OPEN']);
  assert.equal(getRecords('milestones', data).length, 2);
  assert.equal(getRecords('approvals', Object.assign({}, data, { approvalRecords: null })).length, 0);
});

test('PROJECT OVERVIEW KPI: approval details are returned only with approval-view permission', () => {
  const api = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(api, /const canViewApprovals = ctx\.isAdmin === true \|\| Boolean\(ctx\.permissions && ctx\.permissions\.Approvals && ctx\.permissions\.Approvals\.view === true\)/);
  assert.match(api, /const approvalRecords = canViewApprovals[\s\S]*?: null;/);
  assert.match(api, /delete copy\._rowIndex/);
  assert.match(api, /approvalRecords: approvalRecords/);
  assert.match(api, /milestoneRecords: milestoneRecords/);
});


test('F89: schedule-overdue escalation candidates satisfy the frontend response contract', () => {
  const api = extractFunction(code, 'apiGetEscalationsDataLocked_');
  assert.match(api, /var scheduleProjectId = String\(it\.projectId \|\| ''\)\.trim\(\)/);
  assert.match(api, /projectIds: scheduleProjectId \? \[scheduleProjectId\] : \[\]/);
  assert.match(api, /scopeType: 'PROJECT',[\s\S]{0,100}sourceType: 'SCHEDULE'/);

  const validate = loadFunction(html, 'isConfirmedEscalationsResponse_');
  const valid = {
    success: true,
    activeProjectId: 'P1',
    escalations: [],
    candidates: [{
      projectId: 'P1', projectIds: ['P1'], scopeType: 'PROJECT',
      sourceType: 'SCHEDULE', severity: 'HIGH',
      title: 'TASK-1: Overdue task (2d overdue)', notes: 'Source: Task | Target Date: 2026-12-21 | Status: In Progress'
    }],
    counts: { total: 0, open: 0, criticalOrHigh: 0, suggested: 1 }
  };
  assert.equal(validate(valid, 'P1'), true);
  const malformed = structuredClone(valid);
  delete malformed.candidates[0].scopeType;
  assert.equal(validate(malformed, 'P1'), false);
});


test('LIVE-F126: Project Progress uses a view-only notice and hides the editor trigger without editable targets', () => {
  const modal = extractFunction(html, 'enableProjectFormModal_');
  const renderer = extractFunction(html, 'renderDailyLogsSection');
  assert.ok(modal.includes('function enableProjectFormModal_(formId, buttonLabel, modalTitle, showTrigger = true)'));
  assert.ok(modal.includes('PROJECT_FORM_TRIGGER_META_[formId]'));
  assert.ok(modal.includes('syncProjectFormTriggers_()'));
  assert.ok(renderer.includes('${canWrite ? `'));
  assert.ok(renderer.includes('View-only mode: your role does not have create/edit permissions for <strong>WBS Progress</strong>.'));
  assert.ok(renderer.includes("enableProjectFormModal_('p8-progress-form', 'Update WBS Progress', 'Update WBS Progress', editableProgressTargets>0)"));
  assert.ok(renderer.includes('Always move the form panel into its modal container'));
  assert.doesNotMatch(renderer, /if\s*\(editableProgressTargets\s*>\s*0\)\s*\{\s*enableProjectFormModal_/);
});


test('PRM-134–155: Project Team Member effective ceiling follows the approved module-level grants', () => {
  const body = extractFunction(security, 'getRolePermissionCeiling_');
  assert.match(body, /\['Portfolio', 'Projects', 'WBS_Schedule', 'Gantt_Chart', 'Team_Workload', 'Milestones'\].*return view/);
  assert.match(body, /\['Progress', 'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository', 'Weekly_Reports', 'Approvals'\]/);
  assert.match(body, /if \(mod === 'Procurement_Logistics' \|\| mod === 'Excel_Import_Export'\) return view/);
  assert.match(body, /if \(mod === 'Task'\).*create: false, edit: true, delete: false/);
  assert.match(body, /if \(mod === 'Dependencies'\).*create: true, edit: true, delete: false/);
  assert.match(body, /if \(mod === 'Financial_Monitoring'\).*return no|return no;/);
});

test('PRM-155 / PRM-153: WBS form triggers distinguish WBS structure from Task creation', () => {
  const triggerPermission = loadFunction(html, 'canShowProjectFormTrigger_', {
    APP_STATE: { wbsData: { canCreateWbsStructures: false, canCreateActivities: false } }
  });
  assert.equal(triggerPermission('main-wbs-form'), false);
  assert.equal(triggerPermission('sub-wbs-form'), false);
  assert.equal(triggerPermission('activity-form'), false);

  const response = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  assert.match(response, /canCreateWbsStructures:[\s\S]*WBS_Structure[\s\S]*create/);
  assert.match(response, /canCreateActivities:[\s\S]*ctx\.permissions\.Task[\s\S]*create/);
  assert.match(response, /canEditActivities:[\s\S]*ctx\.permissions\.Task[\s\S]*edit/);
});

test('PRM-139: Deliverables create and edit actions use their separate effective permissions', () => {
  const triggerPermission = loadFunction(html, 'canShowProjectFormTrigger_', {
    APP_STATE: { registryState: { permissions: { create: true, edit: true } } }
  });
  assert.equal(triggerPermission('controls-registry-form'), true);
  const renderer = extractFunction(html, 'renderControlsRegistryTable');
  assert.match(renderer, /const editBtn = st\.permissions\.edit/);
  const shell = extractFunction(html, 'renderControlsRegistryShell');
  assert.match(shell, /const canWrite = st\.permissions\.create \|\| st\.permissions\.edit/);
  const policy = extractFunction(security, 'getRolePermissionCeiling_');
  assert.match(policy, /'Progress', 'Deliverables', 'Permits'/);
});

test('Chart.js is deferred and active chart surfaces recover after the library loads', () => {
  assert.match(html, /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js" defer onload="window\.dispatchEvent\(new Event\('pmo-chartjs-loaded'\)\)"><\/script>/);
  assert.doesNotMatch(html, /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js"><\/script>/);
  const updateWbsChart = extractFunction(html, 'updateProjectMainWbsChart_');
  assert.match(updateWbsChart, /if \(canvas && window\.Chart\)/, 'WBS chart creation remains guarded while its accessible summary is rendered');
  assert.match(html, /window\.addEventListener\('pmo-chartjs-loaded'[\s\S]*?renderCharts\(APP_STATE\.filteredProjects\)[\s\S]*?renderProjectOverview_\(APP_STATE\.projectOverviewData\)/);
  assert.match(html, /function updatePortfolioChart_\([\s\S]*?if \(!canvas \|\| !window\.Chart\)/);
});

test('F baseline: unreadable latest approved snapshot fails closed and records a dedicated audit event', () => {
  const body = extractFunction(code, 'captureWeightedRecalculationBaselineIfChanged_');
  const auditEvents = [];
  let replacementCalls = 0;
  const sandbox = {
    DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines' } },
    getTableRecords_: () => [{ Project_ID: 'P1', Baseline_ID: 'BL-007', Revision_Number: 7, Snapshot_JSON: '' }],
    writeAuditLog_: (...args) => auditEvents.push(args),
    captureApprovedWbsWeightBaselineRevision_: () => { replacementCalls++; throw new Error('must not create a replacement'); }
  };
  vm.createContext(sandbox);
  vm.runInContext(body, sandbox);
  const result = sandbox.captureWeightedRecalculationBaselineIfChanged_({ user: {} }, 'P1', {}, {}, 'test');
  assert.equal(result.success, false);
  assert.equal(result.uncertain, true);
  assert.equal(result.baseline.Baseline_ID, 'BL-007');
  assert.match(result.error, /no older revision was substituted/i);
  assert.equal(replacementCalls, 0);
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0][1], 'BASELINE_SNAPSHOT_UNREADABLE');
  assert.equal(auditEvents[0][5].Revision_Number, 7);
});

test('F baseline: oversized serialized snapshot is rejected before any baseline insert', () => {
  const body = extractFunction(code, 'apiCreateProjectBaselineLocked_');
  let inserts = 0;
  const sandbox = {
    DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines', PROJECTS: 'Projects', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', DEPENDENCIES: 'Schedule_Dependencies' } },
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'test@example.invalid' } }),
    findRecordRowById_: () => ({ Project_ID: 'P1', Progress_Method: 'Approved Activity Weights' }),
    getTableRecords_: tab => tab === 'Module' ? [{ Project_ID: 'P1', Oversized_Field: 'x'.repeat(51000) }] : [],
    generateNextId_: () => 'BL-999',
    Utilities: { formatDate: () => '2026-12-24' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getNowTimestamp_: () => '2026-12-24T00:00:00Z',
    getProjectRollupWeightBasis_: () => 'MODULE',
    isActiveDependencyRecord_: () => true,
    insertRecord_: () => { inserts++; }
  };
  vm.createContext(sandbox);
  vm.runInContext(body, sandbox);
  assert.throws(() => sandbox.apiCreateProjectBaselineLocked_('P1', 'Test', 'Test'), /50,000-character cell limit/i);
  assert.equal(inserts, 0);
});

test('F baseline: inserted snapshot is read back and validated before CREATE_BASELINE audit success', () => {
  const body = extractFunction(code, 'apiCreateProjectBaselineLocked_');
  let lookups = 0, inserts = 0;
  const partialFailures = [];
  const sandbox = {
    DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines', PROJECTS: 'Projects', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', DEPENDENCIES: 'Schedule_Dependencies' } },
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'test@example.invalid' } }),
    findRecordRowById_: () => { lookups++; return lookups === 1 ? { Project_ID: 'P1', Progress_Method: 'Approved Activity Weights' } : null; },
    getTableRecords_: () => [],
    generateNextId_: () => 'BL-999',
    Utilities: { formatDate: () => '2026-12-24' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getNowTimestamp_: () => '2026-12-24T00:00:00Z',
    getProjectRollupWeightBasis_: () => 'MODULE',
    isActiveDependencyRecord_: () => true,
    insertRecord_: () => { inserts++; },
    auditProjectBaselinePartialFailure_: (...args) => partialFailures.push(args),
    writeAuditLog_: () => { throw new Error('CREATE_BASELINE audit must not run before verified read-back'); }
  };
  vm.createContext(sandbox);
  vm.runInContext(body, sandbox);
  assert.throws(() => sandbox.apiCreateProjectBaselineLocked_('P1', 'Test', 'Test'), /read-back did not match/i);
  assert.equal(inserts, 1);
  assert.equal(partialFailures.length, 1);
  assert.equal(partialFailures[0][4].baselineInsertCompleted, true);
  assert.equal(partialFailures[0][3], 'BASELINE_READ_BACK');
});
