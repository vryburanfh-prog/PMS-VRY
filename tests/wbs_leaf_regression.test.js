'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  assert.notEqual(open, -1, 'Missing function body: ' + name);
  let depth = 1;
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i];
    const n = source[i + 1];
    if (lineComment) {
      if (c === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (c === '*' && n === '/') { blockComment = false; i++; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function body: ' + name);
  return source.slice(start, i);
}

function sourceFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.__tested = ' + name + ';').runInContext(sandbox);
  return sandbox.__tested;
}

function functionSegment(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

test('all Apps Script source files parse without executing services', () => {
  assert.doesNotThrow(() => new vm.Script(code, { filename: 'Code.gs' }));
  assert.doesNotThrow(() => new vm.Script(database, { filename: 'Database.gs' }));
  assert.doesNotThrow(() => new vm.Script(security, { filename: 'Security.gs' }));
});

test('Activity execution mode ignores archived Tasks and counts active Tasks only', () => {
  const activity = {
    Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1',
    Planned_Progress: 42, Actual_Progress: 37, Status: 'In Progress',
    Actual_Start_Date: '2026-01-02', Actual_Finish_Date: ''
  };
  let tasks = [
    { Activity_ID: 'TSK-ARCH', Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'TRUE' },
    { Activity_ID: 'TSK-OTHER', Project_ID: 'PRJ-2', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' }
  ];
  const fn = sourceFunction(code, 'getActivityExecutionState_', {
    DB_CONFIG: { TABS: { SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    findRecordRowById_: () => activity,
    getTableRecords_: () => tasks,
    isTruthySheetFlag_: value => String(value).toUpperCase() === 'TRUE'
  });
  assert.equal(fn('PRJ-1', 'ACT-1').mode, 'LEAF_ACTIVITY');
  assert.equal(fn('PRJ-1', 'ACT-1').activeTaskCount, 0);
  tasks = tasks.concat([
    { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' }
  ]);
  assert.equal(fn('PRJ-1', 'ACT-1').mode, 'TASK_BEARING');
  assert.equal(fn('PRJ-1', 'ACT-1').activeTaskCount, 1);
  assert.equal(fn('PRJ-1', 'ACT-1').activitySnapshot.Actual_Progress, 37);
});

test('Activity execution mode rejects missing, archived and cross-project Activity targets', () => {
  let activity = null;
  const fn = sourceFunction(code, 'getActivityExecutionState_', {
    DB_CONFIG: { TABS: { SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    findRecordRowById_: () => activity,
    getTableRecords_: () => [],
    isTruthySheetFlag_: value => String(value).toUpperCase() === 'TRUE'
  });
  assert.equal(fn('PRJ-1', 'MISSING'), null);
  activity = { Project_ID: 'PRJ-1', Is_Archived: 'TRUE' };
  assert.equal(fn('PRJ-1', 'ACT-1'), null);
  activity = { Project_ID: 'PRJ-2', Is_Archived: 'FALSE' };
  assert.equal(fn('PRJ-1', 'ACT-1'), null);
});

test('parent status preserves existing completion and empty-parent semantics', () => {
  const derive = sourceFunction(database, 'deriveWbsRollupStatus_');
  const empty = sourceFunction(database, 'deriveEmptyWbsParentStatus_');
  assert.equal(derive([{ Status: 'Completed' }, { Status: 'Closed' }], 'In Progress'), 'Completed');
  assert.equal(derive([{ Status: 'Cancelled' }], 'On Hold'), 'On Hold');
  assert.equal(empty('On Hold'), 'On Hold');
  assert.equal(empty('Cancelled'), 'Cancelled');
  assert.equal(empty('Closed'), 'Closed');
  assert.equal(empty('Completed'), 'Not Started');
});

test('execution mutation and snapshot endpoints use the shared WBS lock', () => {
  [
    'apiSaveMainWbs', 'apiSaveSubWbs', 'apiSaveActivity',
    'apiUpdateLeafActivityProgress', 'apiSetWbsRecordArchived',
    'apiDeleteWbsRecord', 'apiQuickUpdateGanttActivity',
    'apiSaveProgressLog', 'apiReviewProgressLog',
    'apiRecalculateWeightedProgress', 'apiCreateProjectBaseline',
    'apiUpdateProject'
  ].forEach(name => {
    assert.match(extractFunction(code, name), /withWbsExecutionMutationLock_/,
      name + ' must use the shared execution lock');
  });
});

test('Project Register weighting-method changes require WBS edit and recalculate', () => {
  const body = extractFunction(code, 'apiUpdateProjectLocked_');
  assert.match(body, /assertPermission_\('Projects', 'edit', projectId\)/);
  assert.match(body, /assertPermission_\('WBS_Schedule', 'edit', projectId\)/);
  assert.match(body, /previousMethod !== updatedMethod/);
  assert.match(body, /recalculateProjectProgressEngine_\(/);
  assert.match(body, /ROLLBACK_PROGRESS_METHOD_CHANGE/);
});

test('dedicated weighted recalculation restores prior method when roll-up fails', () => {
  const body = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(body, /const previousMethod =/);
  assert.match(body, /try\s*\{\s*summary = recalculateProjectProgressEngine_\(/);
  assert.match(body, /Progress_Method: projectBefore\.Progress_Method/);
  assert.match(body, /ROLLBACK_PROGRESS_METHOD_CHANGE/);
});

test('manual WBS weighting validates each immediate-child allocation without normalization', () => {
  assert.match(database, /assert100\(mainWbsList, 'WBS_Weight', 'Module allocation', true\)/);
  assert.match(database, /directTotal \+ subTotal - 100/);
  assert.match(database, /assert100\(acts, 'Activity_Weight', 'Tasks under Activity/);
  assert.match(database, /No automatic normalization was applied/);
});

test('Progress Log review is approval-gated and non-applied outcomes are audited', () => {
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');
  const apply = functionSegment(code, 'applyApprovedProgressLogToExecutionTarget_');
  assert.match(review, /assertPermission_\('Progress', 'approve'/);
  assert.match(review, /applyApprovedProgressLogToExecutionTarget_/);
  assert.match(review, /SKIP_PROGRESS_LOG_APPLICATION/);
  assert.match(apply, /APPLY_PROGRESS_LOG/);
  assert.match(apply, /LEAF_ACTIVITY/);
});

test('Progress Log application retains duplicate and stale snapshot guards', () => {
  const auditState = functionSegment(code, 'getProgressLogApplicationAuditState_');
  const apply = extractFunction(code, 'applyApprovedProgressLogToExecutionTarget_');
  assert.match(auditState, /APPLY_PROGRESS_LOG/);
  assert.match(apply, /alreadyApplied|already applied|idempotent/i);
  assert.match(apply, /stale|older|Reported_Date|lastApplied/i);
});

test('invalid nonblank Activity references are treated as orphans, not direct Module Tasks', () => {
  assert.match(database, /A blank Sub_WBS_ID is a deliberate direct Module Task/);
  assert.match(database, /invalid, archived, or mismatched Activity reference/);
  assert.match(database, /orphanTaskIds\.push/);
});


test('Progress Log submission is evidence-only and protects reviewed logs from team-member edits', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');

  assert.match(save, /if \(isTeamMember && isUpdate\)/);
  assert.match(save, /ownerEmail\.toLowerCase\(\) !== String\(ctx\.email\)\.toLowerCase\(\)/);
  assert.match(save, /Reviewed Daily Progress Logs cannot be edited by Project Team Members/);
  assert.match(save, /const statusVal = isTeamMember \? \(existing \? String\(existing\.Approval_Status \|\| 'Submitted'\) : 'Submitted'\)/);
  assert.match(save, /Submission is evidence only/);
  assert.match(save, /rollupSummary: null/);
  assert.doesNotMatch(save, /applyApprovedProgressLogToExecutionTarget_/);
  assert.doesNotMatch(save, /recalculateProjectProgressEngine_/);

  assert.match(review, /assertPermission_\('Progress', 'approve'/);
  assert.match(review, /applyApprovedProgressLogToExecutionTarget_/);
});
