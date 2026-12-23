'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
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

function loadFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

function makeScheduleRisk(rows) {
  const endpoint = loadFunction('apiGetScheduleRiskData', {
    Session: { getScriptTimeZone: () => 'UTC' },
    Utilities: { formatDate: date => new Date(date).toISOString().slice(0, 10) },
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ isGlobalViewer: true, assignedProjectIds: ['P1'] }),
    assertCompositeSourcePermissions_: () => true,
    resolvePhase15TabName_: kind => ({
      projects: 'Projects', sub_wbs: 'Activity', tasks: 'Task',
      milestones: 'Milestones', deliverables: 'Deliverables', permits: 'Permits'
    })[kind],
    safePhase15Rows_: tab => rows[tab] || [],
    parsePhase15Date_: loadFunction('parsePhase15Date_', {
      Session: { getScriptTimeZone: () => 'UTC' },
      Utilities: { formatDate: date => new Date(date).toISOString().slice(0, 10) }
    }),
    isPhase15CompletedStatus_: loadFunction('isPhase15CompletedStatus_', {})
  });
  return endpoint;
}

test('Schedule Risk reads schema-v2 Activity baseline and Task forecast dates, including direct Module Tasks', () => {
  const today = new Date();
  const due = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const rows = {
    Projects: [{ Project_ID: 'P1', Project_Name: 'Project One' }],
    Activity: [{ Project_ID: 'P1', Sub_WBS_ID: 'A1', Task_Name: 'Activity A', Baseline_Finish_Date: due, Status: 'In Progress' }],
    Task: [{ Project_ID: 'P1', Activity_ID: 'T1', Activity_Name: 'Direct Module Task', Main_WBS_ID: 'M1', Sub_WBS_ID: '', Forecast_Finish_Date: due, Status: 'In Progress' }],
    Milestones: [], Deliverables: [], Permits: []
  };
  const result = makeScheduleRisk(rows)('P1');
  assert.equal(result.success, true);
  assert.equal(result.counts.total, 2);
  assert.deepEqual(Array.from(result.items, item => item.source), ['Activity', 'Task']);
  assert.equal(result.items.find(item => item.recordId === 'T1').deadlineType, 'Forecast Finish');
});

test('Schedule Risk uses baseline fallback only when forecast is absent and preserves distinct deadlines', () => {
  const today = new Date();
  const due = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const result = makeScheduleRisk({
    Projects: [{ Project_ID: 'P1' }],
    Activity: [{ Project_ID: 'P1', Sub_WBS_ID: 'A1', Forecast_Finish_Date: '', Baseline_Finish_Date: due, Status: 'In Progress' }],
    Task: [],
    Milestones: [{ Project_ID: 'P1', Milestone_ID: 'M1', Forecast_Date: '', Baseline_Date: due, Milestone_Status: 'In Progress' }],
    Deliverables: [{ Project_ID: 'P1', Deliverable_ID: 'D1', Internal_Submission_Date: due, Client_Submission_Date: due, General_Status: 'In Progress', Approval_Status: 'Pending' }],
    Permits: [{ Project_ID: 'P1', Permit_ID: 'P1-1', Expected_Approval_Date: due, Expiration_Date: due, Permit_Status: 'Pending' }]
  })('P1');
  assert.deepEqual(Array.from(result.items, item => item.deadlineType), [
    'Baseline Finish', 'Baseline Date', 'Internal Submission', 'Client Submission', 'Expected Approval', 'Expiration'
  ]);
});

test('Schedule Risk suppresses completed actual finish/approval events but retains permit expiry', () => {
  const today = new Date();
  const due = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const result = makeScheduleRisk({
    Projects: [{ Project_ID: 'P1' }],
    Activity: [{ Project_ID: 'P1', Sub_WBS_ID: 'A1', Forecast_Finish_Date: due, Actual_Finish_Date: due, Status: 'In Progress' }],
    Task: [],
    Milestones: [{ Project_ID: 'P1', Milestone_ID: 'M1', Forecast_Date: due, Actual_Date: due, Milestone_Status: 'In Progress' }],
    Deliverables: [],
    Permits: [{ Project_ID: 'P1', Permit_ID: 'PR1', Expected_Approval_Date: due, Actual_Approval_Date: due, Expiration_Date: due, Permit_Status: 'Approved' }]
  })('P1');
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].deadlineType, 'Expiration');
});

test('Schedule Risk fails visibly for invalid populated dates and unavailable required source tabs', () => {
  const invalid = makeScheduleRisk({
    Projects: [{ Project_ID: 'P1' }],
    Activity: [{ Project_ID: 'P1', Sub_WBS_ID: 'A1', Task_Name: 'Invalid date', Baseline_Finish_Date: 'not-a-date', Status: 'In Progress' }],
    Task: [], Milestones: [], Deliverables: [], Permits: []
  });
  assert.throws(() => invalid('P1'), /invalid populated date.*Activity\.Baseline_Finish_Date/i);
  const unavailable = loadFunction('safePhase15Rows_', {
    getMasterSpreadsheet_: () => ({ getSheetByName: () => null }),
    getTableRecords_: () => []
  });
  assert.throws(() => unavailable('Task'), /Schedule Risk source unavailable.*Task/);
});

test('Schedule Risk endpoint includes Task source and actual schema-v2 field names', () => {
  const body = extractFunction(code, 'apiGetScheduleRiskData');
  assert.match(body, /resolvePhase15TabName_\('tasks'\)/);
  for (const field of [
    'Forecast_Finish_Date', 'Baseline_Finish_Date', 'Actual_Finish_Date',
    'Forecast_Date', 'Baseline_Date', 'Actual_Date',
    'Internal_Submission_Date', 'Client_Submission_Date',
    'Expected_Approval_Date', 'Actual_Approval_Date', 'Expiration_Date',
    'Milestone_Status', 'General_Status', 'Permit_Status'
  ]) assert.ok(body.includes(field), 'Missing schema-v2 field ' + field);
});
