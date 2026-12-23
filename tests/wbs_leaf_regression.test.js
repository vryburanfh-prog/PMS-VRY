'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..', 'SOURCE_CODE');
const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(root, 'ProgressMeasurement.gs'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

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

function loadDatabaseDependency(name, globals) {
  const sandbox = Object.assign({ isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()) }, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  new vm.Script(extractFunction(database, name) + '\n; globalThis.__tested = ' + name + ';').runInContext(sandbox);
  return sandbox.__tested;
}

function sourceFunction(source, name, globals) {
  const sandbox = Object.assign({ isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()) }, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  if (typeof sandbox.normalizeProgressMethod_ !== 'function') {
    sandbox.normalizeProgressMethod_ = loadDatabaseDependency('normalizeProgressMethod_');
  }
  if (typeof sandbox.getEffectiveProgressWeightBasis_ !== 'function') {
    sandbox.getEffectiveProgressWeightBasis_ = loadDatabaseDependency('getEffectiveProgressWeightBasis_', {
      normalizeProgressMethod_: sandbox.normalizeProgressMethod_
    });
  }
  if (typeof sandbox.getEffectiveTaskActualProgress_ !== 'function') {
    sandbox.getEffectiveTaskActualProgress_ = loadDatabaseDependency('getEffectiveTaskActualProgress_', {
      normalizeProgressMethod_: sandbox.normalizeProgressMethod_,
      hasApprovedProgressEvidenceForTask_: sandbox.hasApprovedProgressEvidenceForTask_
    });
  }
  if (typeof sandbox.getEffectiveActivityActualProgress_ !== 'function') {
    sandbox.getEffectiveActivityActualProgress_ = loadDatabaseDependency('getEffectiveActivityActualProgress_');
  }
  if (typeof sandbox.validateTaskParentChain_ !== 'function') {
    sandbox.validateTaskParentChain_ = loadDatabaseDependency('validateTaskParentChain_');
  }
  ['validateScheduleDateValue_', 'validateScheduleDatePair_', 'validateNonNegativeScheduleDuration_', 'assertProgressPercentInput_'].forEach(function(helper) {
    if (typeof sandbox[helper] !== 'function') {
      new vm.Script(extractFunction(code, helper), { filename: helper + '.gs' }).runInContext(sandbox);
    }
  });
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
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
  const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' };
  let tasks = [
    { Activity_ID: 'TSK-ARCH', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'TRUE' },
    { Activity_ID: 'TSK-OTHER', Project_ID: 'PRJ-2', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' }
  ];
  const tables = { Main_WBS: [module], Sub_WBS: [activity], Activities: tasks };
  const fn = sourceFunction(code, 'getActivityExecutionState_', {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    findRecordRowById_: () => activity,
    getTableRecords_: tab => tables[tab] || [],
    isTruthySheetFlag_: value => String(value).toUpperCase() === 'TRUE'
  });
  assert.equal(fn('PRJ-1', 'ACT-1').mode, 'LEAF_ACTIVITY');
  assert.equal(fn('PRJ-1', 'ACT-1').activeTaskCount, 0);
  tasks = tasks.concat([
    { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' }
  ]);
  tables.Activities = tasks;
  assert.equal(fn('PRJ-1', 'ACT-1').mode, 'TASK_BEARING');
  assert.equal(fn('PRJ-1', 'ACT-1').activeTaskCount, 1);
  assert.equal(fn('PRJ-1', 'ACT-1').activitySnapshot.Actual_Progress, 37);
  tables.Activities = tasks.concat([{ Activity_ID: 'TSK-ORPHAN', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-OTHER', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' }]);
  assert.equal(fn('PRJ-1', 'ACT-1').mode, 'INVALID_PARENT_CHAIN');
  assert.equal(fn('PRJ-1', 'ACT-1').orphanTaskCount, 1);
});

test('Activity execution mode rejects missing, archived and cross-project Activity targets', () => {
  let activity = null;
  const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' };
  const fn = sourceFunction(code, 'getActivityExecutionState_', {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    findRecordRowById_: () => activity,
    getTableRecords_: tab => tab === 'Main_WBS' ? [module] : tab === 'Sub_WBS' && activity ? [activity] : [],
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
  assert.match(body, /assertPermission_\('WBS_Schedule', 'approve', projectId\)/);
  assert.match(body, /const methodChanged = requestedMethod !== previousMethod/);
  assert.match(body, /recalculateProjectProgressEngine_\(/);
  assert.match(body, /ROLLBACK_PROGRESS_POLICY_CHANGE/);
});

test('dedicated weighted recalculation restores prior method when roll-up fails', () => {
  const body = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(body, /const previousMethod =/);
  assert.match(body, /try\s*\{\s*summary = recalculateProjectProgressEngine_\(/);
  assert.match(body, /Progress_Method: projectBefore\.Progress_Method/);
  assert.match(body, /ROLLBACK_PROGRESS_METHOD_CHANGE/);
  assert.match(body, /rollbackError/);
  assert.match(body, /rollbackAuditError/);
  assert.match(body, /auditProgressMethodRollbackFailure_/);
});

test('WBS weight revisions require approval and a controlled baseline checkpoint', () => {
  for (const name of ['apiSaveMainWbsLocked_', 'apiSaveSubWbsLocked_', 'apiSaveActivityLocked_']) {
    const body = extractFunction(code, name);
    assert.match(body, /weightChanged/);
    assert.match(body, /assertPermission_\('WBS_Schedule', 'approve'/);
    assert.match(body, /captureApprovedWbsWeightBaselineRevision_/);
  }
  const recalc = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(recalc, /assertPermission_\('WBS_Schedule', 'approve'/);
  assert.match(recalc, /captureWeightedRecalculationBaselineIfChanged_/);
});

test('manual WBS weighting validates each immediate-child allocation without normalization', () => {
  assert.match(database, /assert100\(mainWbsList, 'WBS_Weight', 'Module allocation', true\)/);
  assert.match(database, /Math\.abs\(subTotal - 100\)/);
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

test('Tasks without a valid Activity parent are classified as hierarchy orphans', () => {
  const validator = functionSegment(database, 'validateTaskParentChain_');
  assert.match(validator, /if \(!subId\)/);
  assert.match(validator, /MISSING_ACTIVITY_PARENT/);
  assert.match(validator, /!activeMainById\[mainId\]/);
  assert.match(validator, /!sub \|\| String\(sub\.Project_ID/);
  assert.match(validator, /orphanTaskIds\.push/);
  assert.doesNotMatch(validator, /directTasksByMainId/);
});test('Progress Log submission is evidence-only and protects reviewed logs from team-member edits', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');

  assert.match(save, /if \(isTeamMember && isUpdate\)/);
  assert.match(save, /ownerEmail\.toLowerCase\(\) !== String\(ctx\.email\)\.toLowerCase\(\)/);
  assert.match(save, /Reviewed Daily Progress Logs cannot be edited by Project Team Members/);
  assert.match(save, /const statusVal = 'Submitted';/);
  assert.match(save, /String\(existing\.Approval_Status \|\| 'Submitted'\) !== 'Submitted'/);
  assert.match(save, /Submission is evidence only/);
  assert.match(save, /rollupSummary: null/);
  assert.doesNotMatch(save, /applyApprovedProgressLogToExecutionTarget_/);
  assert.doesNotMatch(save, /recalculateProjectProgressEngine_/);

  assert.match(review, /assertPermission_\('Progress', 'approve'/);
  assert.match(review, /applyApprovedProgressLogToExecutionTarget_/);
});


test('Module hard-delete diagnostics enumerate child Activity, Task and all linked Progress Logs', () => {
  const collect = sourceFunction(code, 'buildWbsDeleteBlockers_');
  const blockers = collect('main', 'MOD-021', 'PRJ-BSCS', [
    { Project_ID: ' PRJ-BSCS ', Parent_Main_WBS_ID: ' MOD-021 ', Sub_WBS_ID: ' ACT-021 ', Activity_Name: 'Site Survey' },
    { Project_ID: 'PRJ-OTHER', Parent_Main_WBS_ID: 'MOD-021', Sub_WBS_ID: 'ACT-OTHER', Activity_Name: 'Other project' }
  ], [
    { Project_ID: 'PRJ-BSCS', Main_WBS_ID: 'MOD-021', Sub_WBS_ID: 'ACT-021', Activity_ID: 'TSK-045', Task_Name: 'Route Inspection' },
    { Project_ID: 'PRJ-OTHER', Main_WBS_ID: 'MOD-021', Sub_WBS_ID: 'ACT-021', Activity_ID: 'TSK-OTHER', Task_Name: 'Other project task' }
  ], [
    { Project_ID: 'PRJ-BSCS', Sub_WBS_ID: 'ACT-021', Activity_ID: '', Log_ID: 'LOG-018', Log_Date: '2026-12-21', Approval_Status: 'Rejected', Approved_By: 'reviewer@example.test', Status: 'Submitted' },
    { Project_ID: 'PRJ-BSCS', Sub_WBS_ID: '', Activity_ID: 'TSK-045', Log_ID: 'LOG-019', Log_Date: '2026-12-22', Approval_Status: 'Approved', Approved_By: 'approver@example.test', Status: 'Submitted' },
    { Project_ID: 'PRJ-BSCS', Main_WBS_ID: 'MOD-021', Log_ID: 'LOG-0020', Status: 'Submitted' },
    { Project_ID: 'PRJ-BSCS', Main_WBS_ID: 'MOD-021', Log_ID: 'LOG-0021', Approval_Status: 'Submitted' },
    { Project_ID: 'PRJ-OTHER', Main_WBS_ID: 'MOD-021', Log_ID: 'LOG-OTHER', Approval_Status: 'Rejected' }
  ], []);
  assert.deepEqual(Array.from(blockers, row => row.recordId), ['ACT-021', 'TSK-045', 'LOG-018', 'LOG-019', 'LOG-0020', 'LOG-0021']);
  assert.equal(blockers.some(row => row.recordId === 'ACT-OTHER' || row.recordId === 'TSK-OTHER' || row.recordId === 'LOG-OTHER'), false);
  const message = sourceFunction(code, 'formatWbsDeleteBlockers_')('main', 'MOD-021', blockers);
  assert.match(message, /Child Activity — Activity ACT-021 — Site Survey/);
  assert.match(message, /Child Task — Task TSK-045 — Route Inspection/);
  assert.match(message, /Progress Log History — Progress Log LOG-018 — 2026-12-21 · Rejected · Reviewed by reviewer@example\.test/);
  assert.match(message, /Progress Log History — Progress Log LOG-019 — 2026-12-22 · Approved · Reviewed by approver@example\.test/);
  assert.match(message, /Progress Log History — Progress Log LOG-0020 — Submitted/);
  assert.match(message, /Progress Log History — Progress Log LOG-0021 — Submitted/);
});

test('last active Task archive preserves the Activity leaf snapshot and audits the mode transition', () => {
  const archive = extractFunction(code, 'apiSetWbsRecordArchivedLocked_');
  assert.match(archive, /const beforeExecutionState = type === 'activity'/);
  assert.match(archive, /activeTasks\.length\) throw new Error\('Cannot archive this Activity while active Tasks remain/);
  assert.match(archive, /recalculateProjectProgressEngine_\(pid\)/);
  assert.match(archive, /const afterExecutionState = getActivityExecutionState_/);
  assert.match(archive, /auditActivityExecutionModeTransition_\(ctx, existing\.Sub_WBS_ID, beforeExecutionState, afterExecutionState/);
  assert.match(archive, /Task archived; Activity returned to leaf mode when no active Tasks remain/);
  assert.match(archive, /Task restored; Activity returned to Task-bearing mode/);
});

test('Activity reparent synchronizes child Task Module references with compensating recovery', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  assert.match(save, /assertRecordProjectOwnership_\(parentMain, payload\.Project_ID/);
  assert.match(save, /const isReparent = Boolean\(isUpdate && oldParentId !== newParentId\)/);
  assert.match(save, /child Task has an inconsistent Project or Module reference/);
  assert.match(save, /assertManualWbsWeightsAfterActivityReparent_/);
  assert.match(save, /batchUpdateRecordsById_\(DB_CONFIG\.TABS\.ACTIVITIES/);
  assert.match(save, /compensateActivityReparentTaskReferences_/);
  assert.match(extractFunction(code, 'compensateActivityReparentTaskReferences_'), /ACTIVITY_REPARENT_COMPENSATION_FAILED/);
  assert.match(save, /REPARENT_TASK_WITH_ACTIVITY/);
  assert.match(save, /REPARENT_SUB_WBS/);
  assert.match(save, /recalculateProjectProgressEngine_\(record\.Project_ID\)/);
});

test('weighted roll-up calculates Task-bearing Activity and retains its last calculated leaf snapshot after final Task archive', () => {
  const rollup = sourceFunction(database, 'recalculateProjectProgressEngine_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
    findRecordRowById_: (tab, idCol, id) => tab === 'Projects' ? project : null,
    getTableRecords_: tab => tables[tab] || [],
    isActiveDependencyRecord_: () => true,
    deriveWbsRollupStatus_: (items, previous) => items.every(item => item.Status === 'Completed') ? 'Completed' : 'In Progress',
    deriveEmptyWbsParentStatus_: previous => ['On Hold', 'Cancelled', 'Closed'].includes(previous) ? previous : 'Not Started',
    batchUpdateRecordsById_: (tab, idCol, updates) => {
      (tables[tab] || []).forEach(row => {
        const update = updates.find(item => String(item.id) === String(row[idCol]));
        if (update) Object.assign(row, update.updates);
      });
    },
    updateRecordById_: (tab, idCol, id, patch) => {
      const row = (tables[tab] || []).find(item => String(item[idCol]) === String(id));
      if (!row) throw new Error('Missing test row ' + id);
      Object.assign(row, patch);
      return { updated: row };
    },
    getNowTimestamp_: () => '2026-12-18T00:00:00Z'
  });
  const project = { Project_ID: 'PRJ-1', Progress_Method: 'Approved Activity Weights' };
  const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE', WBS_Weight: 100, Status: 'In Progress' };
  const activity = {
    Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1',
    Is_Archived: 'FALSE', WBS_Weight: 100, Planned_Progress: 12, Actual_Progress: 8,
    Status: 'Not Started', Actual_Start_Date: '2026-01-03', Actual_Finish_Date: ''
  };
  const task = {
    Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1',
    Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 70, Actual_Progress: 55,
    Status: 'In Progress'
  };
  const tables = { Projects: [project], Main_WBS: [module], Sub_WBS: [activity], Activities: [task], Dependencies: [] };

  rollup('PRJ-1');
  assert.equal(activity.Planned_Progress, 70);
  assert.equal(activity.Actual_Progress, 55);
  assert.equal(activity.Status, 'In Progress');

  task.Is_Archived = 'TRUE';
  rollup('PRJ-1');
  assert.equal(activity.Planned_Progress, 70);
  assert.equal(activity.Actual_Progress, 55);
  assert.equal(activity.Status, 'In Progress');
  assert.equal(activity.Actual_Start_Date, '2026-01-03');
  assert.equal(activity.Actual_Finish_Date, '');
  assert.equal(module.Actual_Progress, 55);

  // Repeat the same first/last Task lifecycle under strict manual sibling weights.
  project.Progress_Method = 'Manually Approved WBS Weights';
  activity.Planned_Progress = 12;
  activity.Actual_Progress = 8;
  activity.Status = 'Not Started';
  task.Is_Archived = 'FALSE';
  rollup('PRJ-1');
  assert.equal(activity.Planned_Progress, 70);
  assert.equal(activity.Actual_Progress, 55);
  task.Is_Archived = 'TRUE';
  rollup('PRJ-1');
  assert.equal(activity.Planned_Progress, 70);
  assert.equal(activity.Actual_Progress, 55);
  assert.equal(activity.Actual_Start_Date, '2026-01-03');
});


test('Executive portfolio Latest_Progress uses Project WBS roll-up rather than Progress Log snapshots', () => {
  const dashboard = extractFunction(code, 'apiGetExecutiveDashboardData');
  assert.match(dashboard, /buildProjectWbsProgressProjection_\(p, mains, activities, tasks\)/);
  assert.match(dashboard, /calculateProjectProgressSummaryFromProjection_\(p, mains, activities, tasks, projection\)/);
  assert.match(dashboard, /const latestProgress = progressSummary && progressSummary\.available \? progressSummary\.overallActual : null/);
  assert.match(dashboard, /const plannedProgress = progressSummary && progressSummary\.available \? progressSummary\.overallPlanned : null/);
  assert.match(dashboard, /Progress_Logs_Count: pProg\.length/);
  assert.match(dashboard, /Latest_Progress: latestProgress/);
  assert.doesNotMatch(dashboard, /pProg\[pProg\.length - 1\].(?:Completion_Pct|Progress_Pct)/);
});

test('Module saves recalculate non-manual Projects but preserve staged manual weight redistribution', () => {
  const save = extractFunction(code, 'apiSaveMainWbs');
  const body = extractFunction(code, 'apiSaveMainWbsLocked_');
  assert.match(save, /withWbsExecutionMutationLock_/);
  assert.match(body, /if \(!manualWeighting\)/);
  assert.match(body, /recalculateProjectProgressEngine_\(record\.Project_ID\)/);
  assert.match(body, /projectRollupStarted/);
  assert.match(body, /projectRollupCompleted/);
  const auditHelper = extractFunction(code, 'auditMainWbsSavePartialFailure_');
  assert.match(auditHelper, /Persisted_Module_Readable/);
  assert.match(database, /Module allocation/);
  assert.match(database, /They must total exactly 100%/);
  assert.match(body, /WBS_Weight: Number\(payload\.WBS_Weight\) \|\| 0/);
});


test('Module save triggers Project roll-up for standard weighting methods and skips staged manual weights', () => {
  const save = sourceFunction(code, 'apiSaveMainWbsLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS' } },
    assertPrivilegedWbsRole_: () => ({ email: 'pm@example.test' }),
    assertRecordProjectOwnership_: () => {},
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', WBS_Hierarchy_Depth: 2, Progress_Method: 'Approved Activity Weights' }),
    getTableRecords_: () => [],
    calculateDurationDays_: () => 0,
    generateNextId_: () => 'MOD-1',
    getNowTimestamp_: () => '2026-12-18T00:00:00Z',
    insertRecord_: () => {},
    writeAuditLog_: () => {},
    recalculateProjectProgressEngine_: () => { throw new Error('Unexpected roll-up'); },
    auditMainWbsSavePartialFailure_: () => {},
    isTruthySheetFlag_: () => false
  });
  assert.throws(() => save({ Project_ID: 'PRJ-1', Module_Name: 'Module A' }), /Unexpected roll-up/);

  let recalculations = 0;
  const manualSave = sourceFunction(code, 'apiSaveMainWbsLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS' } },
    assertPrivilegedWbsRole_: () => ({ email: 'pm@example.test' }),
    assertRecordProjectOwnership_: () => {},
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', WBS_Hierarchy_Depth: 2, Progress_Method: 'Manually Approved WBS Weights' }),
    getTableRecords_: () => [],
    calculateDurationDays_: () => 0,
    generateNextId_: () => 'MOD-1',
    getNowTimestamp_: () => '2026-12-18T00:00:00Z',
    insertRecord_: () => {},
    writeAuditLog_: () => {},
    recalculateProjectProgressEngine_: () => { recalculations++; },
    isTruthySheetFlag_: () => false
  });
  const result = manualSave({ Project_ID: 'PRJ-1', Module_Name: 'Module A' });
  assert.equal(result.success, true);
  assert.equal(recalculations, 0);
});

test('Module roll-up failure audit records persisted state and preserves the original error', () => {
  const helper = sourceFunction(code, 'auditMainWbsSavePartialFailure_', {
    writeAuditLog_: (...args) => { throw new Error('secondary audit failed'); }
  });
  assert.doesNotThrow(() => helper({}, 'MOD-1', 'PRJ-1', 'PROJECT_ROLLUP', {
    moduleSaveAttempted: true, moduleSaveCompleted: true, saveAuditCompleted: true,
    projectRollupStarted: true, projectRollupCompleted: false
  }, new Error('roll-up failed'), { Main_WBS_ID: 'MOD-1', _rowIndex: 4 },
  { Main_WBS_ID: 'MOD-1' }, { Main_WBS_ID: 'MOD-1', Module_Name: 'Module A', _rowIndex: 4 }, true));
  const audits = [];
  const working = sourceFunction(code, 'auditMainWbsSavePartialFailure_', {
    writeAuditLog_: (...args) => audits.push(args)
  });
  working({}, 'MOD-1', 'PRJ-1', 'PROJECT_ROLLUP', {
    moduleSaveAttempted: true, moduleSaveCompleted: true, saveAuditCompleted: true,
    projectRollupStarted: true, projectRollupCompleted: false
  }, new Error('roll-up failed'), null, { Main_WBS_ID: 'MOD-1' },
  { Main_WBS_ID: 'MOD-1', Module_Name: 'Module A', _rowIndex: 4 }, true);
  assert.equal(audits[0][1], 'MAIN_WBS_SAVE_PARTIAL_FAILURE');
  assert.equal(audits[0][5].Project_Rollup_Started, true);
  assert.equal(audits[0][5].Project_Rollup_Completed, false);
  assert.equal(audits[0][5].Persisted_Module._rowIndex, undefined);
});

test('approved Progress Log application failures are audited while preserving the original error', () => {
  const audits = [];
  const ctx = { user: { fullName: 'Approver', email: 'approver@example.test' } };
  const log = { Log_ID: 'LOG-1', Project_ID: 'PRJ-1', Approval_Status: 'Submitted' };
  const review = sourceFunction(code, 'apiReviewProgressLogLocked_', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
    assertPermission_: () => ctx,
    findRecordRowById_: () => log,
    updateRecordById_: (tab, idCol, id, patch) => ({ previous: log, updated: Object.assign({}, log, patch) }),
    writeAuditLog_: (...args) => audits.push(args),
    applyApprovedProgressLogToExecutionTarget_: () => { throw new Error('Invalid Progress Log Date'); }
  });

  assert.throws(() => review('PRJ-1', 'LOG-1', 'Approved', true), /Invalid Progress Log Date/);
  assert.equal(audits.some(entry => entry[1] === 'REVIEW_PROGRESS_LOG'), true);
  const failure = audits.find(entry => entry[1] === 'PROGRESS_LOG_APPLICATION_FAILED');
  assert.ok(failure);
  assert.equal(failure[5].Application_Requested, true);
  assert.equal(failure[5].Application_Applied, false);
  assert.equal(failure[5].Application_Error, 'Invalid Progress Log Date');
});


test('Project archive is serialized and blocked until every child WBS record is archived', () => {
  const wrapper = functionSegment(code, 'apiArchiveProject');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiArchiveProjectLocked_/);

  const tables = {
    Projects: [{ Project_ID: 'PRJ-1', Is_Archived: 'FALSE', Project_Status: 'Active' }],
    Main_WBS: [{ Project_ID: 'PRJ-1', Is_Archived: 'FALSE' }],
    Sub_WBS: [{ Project_ID: 'PRJ-1', Is_Archived: 'TRUE' }],
    Activities: [{ Project_ID: 'PRJ-1', Is_Archived: 'FALSE' }]
  };
  let writes = 0;
  const audits = [];
  const handler = sourceFunction(code, 'apiArchiveProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    assertPermission_: () => ({ user: { fullName: 'PM', email: 'pm@example.test' } }),
    findRecordRowById_: (tab, key, id) => (tables[tab] || []).find(row => row[key] === id) || null,
    getTableRecords_: tab => tables[tab] || [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    getProjectPreArchiveStatusFromAudit_: () => 'Active',
    updateRecordById_: (tab, key, id, patch) => {
      writes++;
      const row = tables[tab].find(item => item[key] === id);
      const previous = Object.assign({}, row);
      Object.assign(row, patch);
      return { previous, updated: Object.assign({}, row) };
    },
    getNowTimestamp_: () => '2026-12-18T00:00:00Z',
    writeAuditLog_: (...args) => audits.push(args)
  });

  assert.throws(() => handler('PRJ-1', true, 'close'), /all child WBS records are archived.*Modules: 1, Tasks: 1/);
  assert.equal(writes, 0);
  assert.equal(audits.length, 0);

  tables.Main_WBS[0].Is_Archived = 'TRUE';
  tables.Activities[0].Is_Archived = 'TRUE';
  const archived = handler('PRJ-1', true, 'close');
  assert.equal(archived.success, true);
  assert.equal(tables.Projects[0].Is_Archived, 'TRUE');
  assert.equal(writes, 1);
  assert.equal(audits.at(-1)[1], 'ARCHIVE_PROJECT');

  const restored = handler('PRJ-1', false, 'reopen');
  assert.equal(restored.success, true);
  assert.equal(tables.Projects[0].Is_Archived, 'FALSE');
  assert.equal(audits.at(-1)[1], 'RESTORE_PROJECT');
});


test('Task save records partial-persistence stage and preserves the original failure', () => {
  const save = extractFunction(code, 'apiSaveActivityLocked_');
  assert.match(save, /let persistenceStage = 'ACTIVITY_PERSISTENCE'/);
  assert.match(save, /persistenceStage = 'DEPENDENCY_SYNCHRONIZATION'/);
  assert.match(save, /persistenceStage = 'PROJECT_ROLLUP'/);
  assert.match(save, /auditActivitySavePartialFailure_\(ctx, actId, record\.Project_ID, persistenceStage/);
  assert.match(save, /throw saveError/);
  assert.match(save, /failureFlags\.dependencySyncCompleted = true/);

  const audits = [];
  const audit = sourceFunction(code, 'auditActivitySavePartialFailure_', {
    writeAuditLog_: (...args) => audits.push(args)
  });
  const error = new Error('Dependency insert failed');
  audit({ email: 'pm@example.test' }, 'TSK-1', 'PRJ-1', 'DEPENDENCY_SYNCHRONIZATION', {
    activitySaveAttempted: true, dependencySyncStarted: true,
    dependencySyncCompleted: false, rollupCompleted: false
  }, error, null, { Activity_ID: 'TSK-1' });

  assert.equal(audits.length, 1);
  assert.equal(audits[0][1], 'ACTIVITY_SAVE_PARTIAL_FAILURE');
  assert.equal(audits[0][5].Persistence_Stage, 'DEPENDENCY_SYNCHRONIZATION');
  assert.equal(audits[0][5].Activity_Save_Attempted, true);
  assert.equal(audits[0][5].Dependency_Sync_Started, true);
  assert.equal(audits[0][5].Dependency_Sync_Completed, false);
  assert.equal(audits[0][5].Error, 'Dependency insert failed');
});

test('partial Task save audit failure never masks the original persistence error', () => {
  const audit = sourceFunction(code, 'auditActivitySavePartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit sheet unavailable'); }
  });
  assert.doesNotThrow(() => audit({}, 'TSK-1', 'PRJ-1', 'PROJECT_ROLLUP', {}, new Error('Roll-up failed'), null, {}));
});


test('Gantt quick-update failure is audited after Task persistence and preserves the roll-up error', () => {
  const task = {
    Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1',
    Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE', Baseline_Start_Date: '2026-01-01',
    Baseline_Finish_Date: '2026-01-10', Forecast_Start_Date: '2026-01-01',
    Forecast_Finish_Date: '2026-01-10', Actual_Start_Date: '', Actual_Finish_Date: ''
  };
  const writes = [];
  const audits = [];
  const handler = sourceFunction(code, 'apiQuickUpdateGanttActivityLocked_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS' } },
    findRecordRowById_: (tab, key, id) => tab === 'Activities' ? task :
      (tab === 'Sub_WBS' ? { Sub_WBS_ID: 'ACT-1', Parent_Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' } :
      (tab === 'Main_WBS' ? { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' } : null)),
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    assertPermission_: () => ({ email: 'pm@example.test' }),
    assertRecordProjectOwnership_: () => true,
    calculateDurationDays_: () => 9,
    calculateScheduleVarianceDays_: () => 0,
    updateRecordById_: (tab, key, id, patch) => {
      const previous = Object.assign({}, task);
      Object.assign(task, patch);
      writes.push({ previous, updated: Object.assign({}, task) });
      return writes.at(-1);
    },
    recalculateProjectProgressEngine_: () => { throw new Error('Manual weights total 95%, expected 100%.'); },
    writeAuditLog_: (...args) => audits.push(args)
  });

  assert.throws(() => handler('TSK-1', { Actual_Progress: 45 }), /Manual weights total 95%/);
  assert.equal(writes.length, 1);
  const failure = audits.find(entry => entry[1] === 'GANTT_UPDATE_PARTIAL_FAILURE');
  assert.ok(failure);
  assert.equal(failure[5].Persistence_Stage, 'PROJECT_ROLLUP');
  assert.equal(failure[5].Task_Save_Attempted, true);
  assert.equal(failure[5].Rollup_Completed, false);
  assert.equal(failure[5].Error, 'Manual weights total 95%, expected 100%.');
  assert.equal(task.Actual_Progress, 45);
});


test('approved WBS weight baseline helper distinguishes success from uncertain failure', () => {
  const captureSuccess = sourceFunction(code, 'captureApprovedWbsWeightBaselineRevision_', {
    apiCreateProjectBaselineLocked_: (id, name) => ({ success: true, baseline: { Baseline_ID: 'BL-WGT', Baseline_Name: name } }),
    writeAuditLog_: () => {}
  });
  const success = captureSuccess({}, 'PRJ-1', 'Module', 'MOD-1', { WBS_Weight: 40 }, { WBS_Weight: 50 }, 'approved');
  assert.equal(success.success, true);
  assert.equal(success.baseline.Baseline_ID, 'BL-WGT');

  const audits = [];
  const captureFailure = sourceFunction(code, 'captureApprovedWbsWeightBaselineRevision_', {
    apiCreateProjectBaselineLocked_: () => { throw new Error('Baseline outcome uncertain'); },
    writeAuditLog_: (...args) => audits.push(args)
  });
  const failure = captureFailure({}, 'PRJ-1', 'Module', 'MOD-1', { WBS_Weight: 40 }, { WBS_Weight: 50 }, 'approved');
  assert.equal(failure.success, false);
  assert.equal(failure.uncertain, true);
  assert.match(failure.error, /Baseline outcome uncertain/);
  assert.equal(audits[0][1], 'WBS_WEIGHT_BASELINE_CAPTURE_FAILED');
});

test('baseline capture audits an insert failure and preserves the original error', () => {
  const handler = sourceFunction(code, 'apiCreateProjectBaselineLocked_', {
    DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Schedule_Dependencies' } },
    assertPermission_: () => ({ user: { fullName: 'PM', email: 'pm@example.test' } }),
    getTableRecords_: () => [],
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' }),
    generateNextId_: () => 'BL-001',
    Utilities: { formatDate: () => '2026-12-18' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getNowTimestamp_: () => '2026-12-18T00:00:00Z',
    isActiveDependencyRecord_: () => true,
    insertRecord_: () => { throw new Error('Baseline insert failed'); },
    writeAuditLog_: (...args) => audits.push(args),
    auditProjectBaselinePartialFailure_: sourceFunction(code, 'auditProjectBaselinePartialFailure_', {
      writeAuditLog_: (...args) => audits.push(args)
    })
  });
  const audits = [];
  assert.throws(() => handler('PRJ-1', 'Approved Baseline', ''), /Baseline insert failed/);
  const failure = audits.find(entry => entry[1] === 'BASELINE_CREATE_PARTIAL_FAILURE');
  assert.ok(failure);
  assert.equal(failure[5].Persistence_Stage, 'BASELINE_INSERT');
  assert.equal(failure[5].Baseline_Insert_Attempted, true);
  assert.equal(failure[5].Baseline_Insert_Completed, false);
  assert.equal(failure[5].Creation_Audit_Completed, false);
  assert.equal(failure[5].Error, 'Baseline insert failed');
});

test('baseline capture audits an audit-write failure after the baseline row is inserted', () => {
  const audits = [];
  const inserted = [];
  const handler = sourceFunction(code, 'apiCreateProjectBaselineLocked_', {
    DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Schedule_Dependencies' } },
    assertPermission_: () => ({ user: { fullName: 'PM', email: 'pm@example.test' } }),
    getTableRecords_: () => [],
    findRecordRowById_: (tab, key, id) => {
      if (key === 'Project_ID') return { Project_ID: 'PRJ-1', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' };
      return inserted.find(row => String(row.record[key] || '') === String(id || ''))?.record || null;
    },
    generateNextId_: () => 'BL-001',
    Utilities: { formatDate: () => '2026-12-18' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getNowTimestamp_: () => '2026-12-18T00:00:00Z',
    isActiveDependencyRecord_: () => true,
    insertRecord_: (tab, record) => inserted.push({ tab, record }),
    writeAuditLog_: (...args) => {
      audits.push(args);
      if (args[1] === 'CREATE_BASELINE') throw new Error('Creation audit unavailable');
    },
    auditProjectBaselinePartialFailure_: sourceFunction(code, 'auditProjectBaselinePartialFailure_', {
      writeAuditLog_: (...args) => {
        audits.push(args);
      }
    })
  });
  assert.throws(() => handler('PRJ-1', 'Approved Baseline', ''), /Creation audit unavailable/);
  assert.equal(inserted.length, 1);
  const failure = audits.find(entry => entry[1] === 'BASELINE_CREATE_PARTIAL_FAILURE');
  assert.ok(failure);
  assert.equal(failure[5].Persistence_Stage, 'BASELINE_AUDIT');
  assert.equal(failure[5].Baseline_Insert_Completed, true);
  assert.equal(failure[5].Creation_Audit_Completed, false);
  assert.equal(failure[5].Baseline_ID, 'BL-001');
  assert.match(failure[6], /inspect baseline ID and revision before retrying/);
});

test('baseline partial-failure audit cannot mask the original failure', () => {
  const audit = sourceFunction(code, 'auditProjectBaselinePartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit sheet unavailable'); }
  });
  assert.doesNotThrow(() => audit({}, 'BL-001', 'PRJ-1', 'BASELINE_AUDIT', {
    baselineInsertAttempted: true, baselineInsertCompleted: true, baselineAuditCompleted: false
  }, new Error('Creation audit unavailable'), { Revision_Number: 1 }));
});


test('leaf Activity progress preserves the original roll-up error if failure auditing also fails', () => {
  const handler = extractFunction(code, 'apiUpdateLeafActivityProgress');
  assert.match(handler, /catch \(err\) \{\s*try \{\s*writeAuditLog_\(ctx, 'LEAF_ACTIVITY_PROGRESS_ROLLUP_FAILED'/);
  assert.match(handler, /catch \(auditError\) \{[\s\S]*?throw err;/);
});


test('Module save partial persistence is audited and manual-weight staging remains roll-up-free', () => {
  const save = extractFunction(code, 'apiSaveMainWbsLocked_');
  assert.match(save, /persistenceStage = isUpdate \? 'MODULE_UPDATE' : 'MODULE_INSERT'/);
  assert.match(save, /auditMainWbsSavePartialFailure_\(ctx, record\.Main_WBS_ID, record\.Project_ID/);
  assert.match(save, /throw saveError/);
  assert.match(save, /if \(!manualWeighting\)/);

  const audits = [];
  const audit = sourceFunction(code, 'auditMainWbsSavePartialFailure_', {
    writeAuditLog_: (...args) => audits.push(args)
  });
  audit({ email: 'pm@example.test' }, 'MOD-1', 'PRJ-1', 'MODULE_AUDIT', {
    moduleSaveAttempted: true, moduleSaveCompleted: true, saveAuditCompleted: false
  }, new Error('Module audit failed'), null, { Main_WBS_ID: 'MOD-1' });
  assert.equal(audits.length, 1);
  assert.equal(audits[0][1], 'MAIN_WBS_SAVE_PARTIAL_FAILURE');
  assert.equal(audits[0][5].Persistence_Stage, 'MODULE_AUDIT');
  assert.equal(audits[0][5].Module_Save_Completed, true);
  assert.equal(audits[0][5].Save_Audit_Completed, false);
});

test('Activity roll-up audit failure does not mask the original roll-up error', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  assert.match(save, /catch \(rollupError\) \{\s*try \{\s*writeAuditLog_\(ctx, 'SUB_WBS_ROLLUP_FAILED'/);
  assert.match(save, /catch \(auditError\) \{[\s\S]*?throw rollupError;/);
});


test('Activity reparent compensates child Task references when pre-Activity audit fails', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  const taskAudit = save.indexOf("stage = 'CHILD_TASK_AUDIT'");
  const activityUpdate = save.indexOf("stage = 'ACTIVITY_UPDATE'");
  assert.ok(taskAudit >= 0 && activityUpdate > taskAudit);
  assert.match(save, /catch \(reparentError\)[\s\S]*?compensateActivityReparentTaskReferences_/);
  assert.match(save, /throw reparentError/);
});

test('Activity reparent checks persisted Activity parent before compensating an uncertain save', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  assert.match(save, /findRecordRowById_\(DB_CONFIG\.TABS\.SUB_WBS, 'Sub_WBS_ID', subWbsId\)/);
  assert.match(save, /parentReadSucceeded && persistedParentId !== newParentId/);
  assert.match(save, /else if \(!parentReadSucceeded\)[\s\S]*?were not changed again/);
  assert.match(extractFunction(code, 'auditActivityReparentPartialFailure_'), /ACTIVITY_REPARENT_PARTIAL_FAILURE/);
});

test('Activity reparent compensation verifies the restored child Task count', () => {
  let auditArgs;
  const compensate = sourceFunction(code, 'compensateActivityReparentTaskReferences_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities' } },
    batchUpdateRecordsById_: () => 1,
    writeAuditLog_: (...args) => { auditArgs = args; }
  });
  const result = compensate({}, 'ACT-1', 'PRJ-1', [
    { Activity_ID: 'TSK-1' }, { Activity_ID: 'TSK-2' }
  ], 'MOD-OLD', 'CHILD_TASK_AUDIT', new Error('Task audit failed'));
  assert.equal(result.attempted, true);
  assert.equal(result.completed, false);
  assert.equal(result.expectedCount, 2);
  assert.equal(result.changedCount, 1);
  assert.equal(auditArgs[1], 'ACTIVITY_REPARENT_COMPENSATION_FAILED');
});

test('Activity reparent compensation success is explicitly counted', () => {
  const compensate = sourceFunction(code, 'compensateActivityReparentTaskReferences_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities' } },
    batchUpdateRecordsById_: () => 2,
    writeAuditLog_: () => { throw new Error('Should not write compensation failure audit'); }
  });
  const result = compensate({}, 'ACT-1', 'PRJ-1', [
    { Activity_ID: 'TSK-1' }, { Activity_ID: 'TSK-2' }
  ], 'MOD-OLD', 'CHILD_TASK_AUDIT', new Error('Task audit failed'));
  assert.equal(result.attempted, true);
  assert.equal(result.completed, true);
  assert.equal(result.changedCount, 2);
});

test('Activity reparent failure audit cannot mask the original error', () => {
  const audit = sourceFunction(code, 'auditActivityReparentPartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit sheet unavailable'); }
  });
  assert.doesNotThrow(() => audit({}, 'ACT-1', 'PRJ-1', 'ACTIVITY_UPDATE', {}, new Error('Original update failure'), {}, 'MOD-OLD'));
});


test('weighted-method rollback failure is audited without masking the original roll-up failure', () => {
  const audit = sourceFunction(code, 'auditProgressMethodRollbackFailure_', {
    writeAuditLog_: () => { throw new Error('Audit service unavailable'); }
  });
  assert.doesNotThrow(() => audit({}, 'PRJ-1', 'Old Method', 'New Method', 'METHOD_ROLLBACK',
    new Error('Roll-up failed'), new Error('Rollback failed'), null));
  const body = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(body, /catch \(failure\) \{\s*rollbackError = failure/);
  assert.match(body, /catch \(failure\) \{\s*rollbackAuditError = failure/);
  assert.match(body, /Weighted recalculation failed and restoring the previous Progress_Method also failed/);
  assert.match(body, /The previous Progress_Method was restored, but its rollback audit failed/);
});

test('weighted-method rollback failure audit includes original and compensation errors', () => {
  let args;
  const audit = sourceFunction(code, 'auditProgressMethodRollbackFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  audit({}, 'PRJ-1', 'Old Method', 'New Method', 'ROLLBACK_AUDIT',
    new Error('Roll-up failed'), null, new Error('Rollback audit failed'));
  assert.equal(args[1], 'PROGRESS_METHOD_CHANGE_ROLLBACK_FAILED');
  assert.equal(args[5].Persistence_Stage, 'ROLLBACK_AUDIT');
  assert.equal(args[5].Original_Rollup_Error, 'Roll-up failed');
  assert.equal(args[5].Rollback_Audit_Error, 'Rollback audit failed');
});


test('WBS archive and restore audit partial persistence and preserve roll-up errors', () => {
  const archive = extractFunction(code, 'apiSetWbsRecordArchivedLocked_');
  assert.match(archive, /auditWbsMutationPartialFailure_/);
  assert.match(archive, /WBS_ARCHIVE_ROLLUP_FAILED/);
  assert.match(archive, /catch \(auditError\) \{[\s\S]*?Preserve the original roll-up failure/);
  assert.match(archive, /EXECUTION_MODE_TRANSITION_AUDIT/);
});

test('WBS delete partial failure and roll-up audit cannot mask original errors', () => {
  const remove = extractFunction(code, 'apiDeleteWbsRecordLocked_');
  assert.match(remove, /DELETE_RECORD/);
  assert.match(remove, /DELETE_AUDIT/);
  assert.match(remove, /auditWbsMutationPartialFailure_/);
  assert.match(remove, /catch \(auditError\) \{[\s\S]*?Preserve the original roll-up failure/);
  assert.match(remove, /throw rollupError/);
});

test('WBS mutation partial-failure helper records persistence stages and preserves original errors', () => {
  let args;
  const audit = sourceFunction(code, 'auditWbsMutationPartialFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  audit({}, 'ARCHIVE', 'activity', 'TSK-1', 'PRJ-1', 'PROJECT_ROLLUP', {
    recordWriteCompleted: true, primaryAuditCompleted: true, rollupCompleted: false, transitionAuditCompleted: false
  }, { Activity_ID: 'TSK-1' }, { Is_Archived: 'TRUE' }, new Error('Project roll-up failed'));
  assert.equal(args[1], 'WBS_MUTATION_PARTIAL_FAILURE');
  assert.equal(args[5].Persistence_Stage, 'PROJECT_ROLLUP');
  assert.equal(args[5].Record_Write_Completed, true);
  assert.equal(args[5].Rollup_Completed, false);
  assert.equal(args[5].Error, 'Project roll-up failed');
});

test('WBS mutation failure audit cannot mask the original archive/delete error', () => {
  const audit = sourceFunction(code, 'auditWbsMutationPartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit unavailable'); }
  });
  assert.doesNotThrow(() => audit({}, 'DELETE', 'activity', 'TSK-1', 'PRJ-1', 'DELETE_AUDIT', {},
    { Activity_ID: 'TSK-1' }, { deleted: true }, new Error('Delete audit failed')));
});


test('Activity create/update partial persistence is stage-audited without masking the original error', () => {
  let args;
  const audit = sourceFunction(code, 'auditSubWbsSavePartialFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  audit({ email: 'pm@example.test' }, 'CREATE', {
    Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1'
  }, 'ACTIVITY_AUDIT', {
    saveAttempted: true, saveCompleted: true, saveAuditCompleted: false
  }, null, new Error('Creation audit unavailable'));
  assert.equal(args[1], 'SUB_WBS_SAVE_PARTIAL_FAILURE');
  assert.equal(args[5].Persistence_Stage, 'ACTIVITY_AUDIT');
  assert.equal(args[5].Save_Completed, true);
  assert.equal(args[5].Save_Audit_Completed, false);
  assert.equal(args[5].Error, 'Creation audit unavailable');

  const bestEffort = sourceFunction(code, 'auditSubWbsSavePartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit sheet unavailable'); }
  });
  assert.doesNotThrow(() => bestEffort({}, 'UPDATE', { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1' },
    'ACTIVITY_AUDIT', { saveAttempted: true, saveCompleted: true }, { Sub_WBS_ID: 'ACT-1' },
    new Error('Original update audit failure')));
});

test('Activity non-reparent create/update paths audit row-write and primary-audit failures', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  assert.match(save, /const saveAction = isUpdate \? 'UPDATE' : 'CREATE'/);
  assert.match(save, /saveStage = isUpdate \? 'ACTIVITY_UPDATE' : 'ACTIVITY_INSERT'/);
  assert.match(save, /auditSubWbsSavePartialFailure_\(ctx, saveAction, record, saveStage, saveFlags, existing, saveError\)/);
  assert.match(save, /throw saveError/);
  assert.match(save, /saveFlags\.saveCompleted = true;[\s\S]*?saveStage = 'ACTIVITY_AUDIT'/);
});


test('Progress_Method write failure audit classifies reread state and never masks original error', () => {
  let args;
  const audit = sourceFunction(code, 'auditProgressMethodWriteFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  audit({}, 'PRJ-1', 'Old Method', 'New Method', 'New Method', true, new Error('Write timed out'));
  assert.equal(args[1], 'PROGRESS_METHOD_CHANGE_WRITE_FAILED');
  assert.equal(args[5].Write_Outcome, 'REQUESTED_METHOD_PERSISTED');
  assert.equal(args[5].Persistence_Stage, 'PROJECT_METHOD_WRITE_OUTCOME_READ');
  assert.equal(args[5].Original_Error, 'Write timed out');

  audit({}, 'PRJ-1', 'Old Method', 'New Method', 'Old Method', true, new Error('Write rejected'));
  assert.equal(args[5].Write_Outcome, 'PREVIOUS_METHOD_REMAINS');

  audit({}, 'PRJ-1', 'Old Method', 'New Method', null, false, new Error('Read unavailable'));
  assert.equal(args[5].Write_Outcome, 'UNKNOWN');
  assert.equal(args[5].Persistence_Stage, 'PROJECT_METHOD_WRITE_OUTCOME_UNKNOWN');
  const bestEffort = sourceFunction(code, 'auditProgressMethodWriteFailure_', {
    writeAuditLog_: () => { throw new Error('Audit unavailable'); }
  });
  assert.doesNotThrow(() => bestEffort({}, 'PRJ-1', 'Old', 'New', null, false, new Error('Original write failure')));
});

test('Progress_Method update failure rereads persisted state, audits outcome, and stops before roll-up', () => {
  const body = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(body, /catch \(methodWriteError\)[\s\S]*?findRecordRowById_\(DB_CONFIG\.TABS\.PROJECTS, 'Project_ID', pid\)/);
  assert.match(body, /auditProgressMethodWriteFailure_\(ctx, pid, previousMethod, requestedMethod,[\s\S]*?throw methodWriteError/);
  assert.ok(body.indexOf('throw methodWriteError') < body.indexOf('summary = recalculateProjectProgressEngine_(pid)'));
  assert.match(extractFunction(code, 'auditProgressMethodWriteFailure_'), /Weighted roll-up was not started/);
});


test('weighted recalculation final audit failure records completed roll-up without masking audit error', () => {
  let args;
  const audit = sourceFunction(code, 'auditWeightedRecalculationAuditFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  const summary = { actualProgress: 42 };
  audit({}, 'PRJ-1', summary, new Error('Primary recalculation audit failed'));
  assert.equal(args[1], 'WEIGHTED_RECALCULATION_AUDIT_FAILED');
  assert.equal(args[5].Persistence_Stage, 'PROJECT_ROLLUP_COMPLETED_PRIMARY_AUDIT_FAILED');
  assert.equal(args[5].Rollup_Completed, true);
  assert.deepEqual(args[5].Summary, summary);
  assert.equal(args[5].Error, 'Primary recalculation audit failed');
  const bestEffort = sourceFunction(code, 'auditWeightedRecalculationAuditFailure_', {
    writeAuditLog_: () => { throw new Error('Secondary audit failed'); }
  });
  assert.doesNotThrow(() => bestEffort({}, 'PRJ-1', summary, new Error('Original audit failure')));
});

test('weighted recalculation only returns success after primary audit and audits its failure', () => {
  const body = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  assert.match(body, /try \{\s*writeAuditLog_\(ctx, 'RECALCULATE_PROGRESS'/);
  assert.match(body, /catch \(recalculationAuditError\)[\s\S]*?auditWeightedRecalculationAuditFailure_\(ctx, pid, summary, recalculationAuditError\)[\s\S]*?throw recalculationAuditError/);
  assert.ok(body.indexOf('throw recalculationAuditError') < body.indexOf('return { success: true, summary: summary, baselineCapture: baselineCapture }'));
});


test('Project archive partial-failure audit classifies persisted state and preserves original errors', () => {
  let args;
  const audit = sourceFunction(code, 'auditProjectArchivePartialFailure_', {
    writeAuditLog_: (...values) => { args = values; }
  });
  audit({}, 'PRJ-1', 'ARCHIVE_PROJECT', true, 'PROJECT_WRITE_OUTCOME_READ', false, true, true,
    new Error('Project update timed out'));
  assert.equal(args[1], 'PROJECT_ARCHIVE_PARTIAL_FAILURE');
  assert.equal(args[5].Write_Outcome, 'REQUESTED_STATE_PERSISTED');
  assert.equal(args[5].Record_Write_Completed, false);
  assert.equal(args[5].Persisted_Is_Archived, true);
  audit({}, 'PRJ-1', 'RESTORE_PROJECT', false, 'PROJECT_WRITE_OUTCOME_READ', false, true, true,
    new Error('Restore rejected'));
  assert.equal(args[5].Write_Outcome, 'REQUESTED_STATE_NOT_PERSISTED');
  audit({}, 'PRJ-1', 'ARCHIVE_PROJECT', true, 'PROJECT_WRITE_OUTCOME_READ', false, null, false,
    new Error('Read failed'));
  assert.equal(args[5].Write_Outcome, 'UNKNOWN');
  const bestEffort = sourceFunction(code, 'auditProjectArchivePartialFailure_', {
    writeAuditLog_: () => { throw new Error('Audit unavailable'); }
  });
  assert.doesNotThrow(() => bestEffort({}, 'PRJ-1', 'ARCHIVE_PROJECT', true, 'PROJECT_PRIMARY_AUDIT',
    true, true, true, new Error('Original primary audit failure')));
});

test('Project archive and restore guard both row-write and primary-audit partial failures', () => {
  const body = extractFunction(code, 'apiArchiveProjectLocked_');
  assert.match(body, /catch \(projectWriteError\)[\s\S]*?findRecordRowById_\(DB_CONFIG\.TABS\.PROJECTS, 'Project_ID', pid\)/);
  assert.match(body, /auditProjectArchivePartialFailure_\(ctx, pid, action, archiveFlag, 'PROJECT_WRITE_OUTCOME_READ'/);
  assert.match(body, /catch \(projectAuditError\)[\s\S]*?auditProjectArchivePartialFailure_\(ctx, pid, action, archiveFlag, 'PROJECT_PRIMARY_AUDIT'/);
  assert.match(body, /throw projectWriteError/);
  assert.match(body, /throw projectAuditError/);
  assert.ok(body.indexOf('throw projectAuditError') < body.indexOf('return { success: true, project: result.updated }'));
});


test('Progress Log partial-failure audit preserves the original error and records stage state', () => {
  const helper = sourceFunction(code, 'auditProgressLogMutationPartialFailure_', {
    writeAuditLog_: (...args) => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => helper(
    {}, 'PROGRESS_LOG_SAVE_PARTIAL_FAILURE', 'LOG-1', 'PROGRESS_LOG_PRIMARY_AUDIT',
    true, true, false, { Log_ID: 'LOG-1', Approval_Status: 'Submitted' },
    { Log_ID: 'LOG-1', Approval_Status: 'Submitted', Notes: 'new note' },
    { Log_ID: 'LOG-1', Approval_Status: 'Submitted', _rowIndex: 4 }, true,
    new Error('primary audit failed')
  ));
  const entries = [];
  const recordingHelper = sourceFunction(code, 'auditProgressLogMutationPartialFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recordingHelper(
    {}, 'PROGRESS_LOG_REVIEW_PARTIAL_FAILURE', 'LOG-2', 'PROGRESS_LOG_REVIEW_WRITE',
    true, false, false, { Log_ID: 'LOG-2', Approval_Status: 'Submitted' },
    { Log_ID: 'LOG-2', Approval_Status: 'Approved' },
    { Log_ID: 'LOG-2', Approval_Status: 'Approved', _rowIndex: 8 }, true,
    new Error('review write uncertain')
  );
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'PROGRESS_LOG_REVIEW_PARTIAL_FAILURE');
  assert.equal(entries[0][5].Persistence_Stage, 'PROGRESS_LOG_REVIEW_WRITE');
  assert.equal(entries[0][5].Record_Write_Completed, false);
  assert.equal(entries[0][5].Persisted_Record.Approval_Status, 'Approved');
  assert.equal(entries[0][5].Original_Error, 'review write uncertain');
});

test('Progress Log save and review guard record/audit stages before returning success or applying', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');
  assert.match(save, /PROGRESS_LOG_RECORD_WRITE/);
  assert.match(save, /PROGRESS_LOG_PRIMARY_AUDIT/);
  assert.match(save, /PROGRESS_LOG_SAVE_PARTIAL_FAILURE/);
  assert.match(save, /findRecordRowById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId\)/);
  assert.match(review, /PROGRESS_LOG_REVIEW_WRITE/);
  assert.match(review, /PROGRESS_LOG_REVIEW_PRIMARY_AUDIT/);
  assert.match(review, /PROGRESS_LOG_REVIEW_PARTIAL_FAILURE/);
  assert.ok(review.indexOf('primaryAuditCompleted = true;') < review.indexOf('applyApprovedProgressLogToExecutionTarget_'));
  assert.match(review, /throw reviewError/);
});


test('Project Register weighting-method permission is checked before any Project write', () => {
  const body = extractFunction(code, 'apiUpdateProjectLocked_');
  assert.ok(body.indexOf("assertPermission_('WBS_Schedule', 'approve', projectId)") < body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROJECTS"));
  assert.match(body, /apiCreateProjectBaselineLocked_\(/);
  assert.match(body, /const projectBefore = findRecordRowById_/);
});

test('Project Register weighting-method rollback is limited to an actual roll-up failure', () => {
  const body = extractFunction(code, 'apiUpdateProjectLocked_');
  const rollupTry = body.indexOf('rollupSummary = recalculateProjectProgressEngine_');
  const rollback = body.indexOf("writeAuditLog_(ctx, 'ROLLBACK_PROGRESS_POLICY_CHANGE'");
  const recalcAudit = body.indexOf("writeAuditLog_(progressCtx, 'RECALCULATE_PROGRESS'");
  assert.ok(rollupTry >= 0 && rollback > rollupTry && recalcAudit > rollback);
  assert.ok(body.indexOf('catch (rollupError)') < recalcAudit);
  assert.match(body, /auditWeightedRecalculationAuditFailure_/);
  assert.match(body, /auditProjectUpdatePartialFailure_/);
  assert.match(body, /throw recalculationAuditError/);
});

test('Project update partial-failure audit is best-effort and records persisted state', () => {
  const helper = sourceFunction(code, 'auditProjectUpdatePartialFailure_', {
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.doesNotThrow(() => helper({}, 'PRJ-1', 'PROJECT_ROW_WRITE',
    { Project_ID: 'PRJ-1', Progress_Method: 'Manual' },
    { Progress_Method: 'Weighted' },
    { Project_ID: 'PRJ-1', Progress_Method: 'Weighted', _rowIndex: 2 },
    true, new Error('write uncertain'), false
  ));
  const entries = [];
  const recording = sourceFunction(code, 'auditProjectUpdatePartialFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recording({}, 'PRJ-1', 'WEIGHTED_ROLLUP_COMPLETED_AUDIT_FAILED',
    { Project_ID: 'PRJ-1' }, { Progress_Method: 'Weighted' },
    { Project_ID: 'PRJ-1', _rowIndex: 2 }, true, new Error('recalc audit failed'), true);
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'PROJECT_UPDATE_PARTIAL_FAILURE');
  assert.equal(entries[0][5].Weighted_Rollup_Completed, true);
  assert.equal(entries[0][5].Persisted_Record._rowIndex, undefined);
  assert.equal(entries[0][5].Original_Error, 'recalc audit failed');
});


test('Project creation partial-failure audit captures Project and creator-assignment persistence', () => {
  const helper = sourceFunction(code, 'auditProjectCreatePartialFailure_', {
    writeAuditLog_: () => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => helper({}, 'PRJ-2', 'PROJECT_ASSIGNMENT_WRITE',
    { Project_ID: 'PRJ-2' }, { Assignment_ID: 'ASG-2', Project_ID: 'PRJ-2' },
    { Project_ID: 'PRJ-2', _rowIndex: 2 }, true,
    null, true, new Error('assignment write uncertain')
  ));
  const entries = [];
  const recording = sourceFunction(code, 'auditProjectCreatePartialFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recording({}, 'PRJ-3', 'PROJECT_PRIMARY_AUDIT',
    { Project_ID: 'PRJ-3' }, { Assignment_ID: 'ASG-3' },
    { Project_ID: 'PRJ-3', _rowIndex: 1 }, true,
    { Assignment_ID: 'ASG-3', _rowIndex: 4 }, true, new Error('primary audit failed'));
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'PROJECT_CREATE_PARTIAL_FAILURE');
  assert.equal(entries[0][5].Persistence_Stage, 'PROJECT_PRIMARY_AUDIT');
  assert.equal(entries[0][5].Persisted_Project._rowIndex, undefined);
  assert.equal(entries[0][5].Persisted_Assignment.Assignment_ID, 'ASG-3');
});

test('Project creation guards Project row, creator assignment, and primary audit stages', () => {
  const create = extractFunction(code, 'apiCreateProjectLocked_');
  assert.ok(create.indexOf('generateNextId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS') < create.indexOf("insertRecord_(DB_CONFIG.TABS.PROJECTS"));
  assert.ok(create.indexOf("insertRecord_(DB_CONFIG.TABS.PROJECTS") < create.indexOf("insertRecord_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS"));
  assert.ok(create.indexOf("insertRecord_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS") < create.indexOf("writeAuditLog_(ctx, 'CREATE_PROJECT'"));
  assert.match(create, /PROJECT_ROW_WRITE/);
  assert.match(create, /PROJECT_ASSIGNMENT_WRITE/);
  assert.match(create, /PROJECT_PRIMARY_AUDIT/);
  assert.match(create, /auditProjectCreatePartialFailure_/);
  assert.match(create, /throw createError/);
});


test('Progress Log application partial-failure audit preserves the original error and records target state', () => {
  const helper = sourceFunction(code, 'auditProgressLogApplicationPartialFailure_', {
    writeAuditLog_: () => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => helper({}, 'PRJ-1', 'LOG-1', 'EXECUTION_TARGET_WRITE',
    'TASK', 'TSK-1', { Actual_Progress: 10 }, { Actual_Progress: 50 },
    { Actual_Progress: 50, _rowIndex: 9 }, true, false, new Error('target write uncertain')));
  const entries = [];
  const recording = sourceFunction(code, 'auditProgressLogApplicationPartialFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recording({}, 'PRJ-1', 'LOG-2', 'APPLICATION_PRIMARY_AUDIT',
    'ACTIVITY_LEAF', 'ACT-2', { Actual_Progress: 10 }, { Actual_Progress: 60 },
    { Actual_Progress: 60, _rowIndex: 5 }, true, true, new Error('application audit failed'));
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE');
  assert.equal(entries[0][5].Rollup_Completed, true);
  assert.equal(entries[0][5].Persisted_Target._rowIndex, undefined);
  assert.equal(entries[0][5].Persistence_Stage, 'APPLICATION_PRIMARY_AUDIT');
});

test('Progress Log application audits target-write, roll-up, and final-audit failures without masking originals', () => {
  const apply = extractFunction(code, 'applyApprovedProgressLogToExecutionTarget_');
  assert.match(apply, /EXECUTION_TARGET_WRITE/);
  assert.match(apply, /PROJECT_ROLLUP/);
  assert.match(apply, /APPLICATION_PRIMARY_AUDIT/);
  assert.match(apply, /auditProgressLogApplicationPartialFailure_/);
  assert.match(apply, /catch.*auditError/);
  assert.match(apply, /throw targetWriteError/);
  assert.match(apply, /throw err/);
  assert.match(apply, /throw applicationAuditError/);
});


test('Progress Log skipped-application audit failure is recorded without masking the original error', () => {
  const helper = sourceFunction(code, 'auditProgressLogSkippedApplicationAuditFailure_', {
    writeAuditLog_: () => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => helper({}, 'PRJ-4', 'LOG-4',
    { reason: 'older_than_latest_applied_log', stale: true, latestAppliedLogDate: '2026-12-18' },
    new Error('skip audit failed')));
  const entries = [];
  const recording = sourceFunction(code, 'auditProgressLogSkippedApplicationAuditFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recording({}, 'PRJ-5', 'LOG-5',
    { reason: 'activity_is_task_bearing_historical_log_only', targetType: 'ACTIVITY_LEAF', targetId: 'ACT-5' },
    new Error('primary skip audit failed'));
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'PROGRESS_LOG_SKIP_AUDIT_FAILED');
  assert.equal(entries[0][5].Application_Reason, 'activity_is_task_bearing_historical_log_only');
  assert.equal(entries[0][5].Target_ID, 'ACT-5');
  assert.equal(entries[0][5].Application_Applied, false);
});

test('Progress Log review preserves the original skipped-application audit error', () => {
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');
  assert.match(review, /SKIP_PROGRESS_LOG_APPLICATION/);
  assert.match(review, /auditProgressLogSkippedApplicationAuditFailure_/);
  assert.match(review, /throw skipAuditError/);
});


test('Leaf Activity progress partial-failure audit records persisted state and preserves original errors', () => {
  const helper = sourceFunction(code, 'auditLeafActivityProgressPartialFailure_', {
    writeAuditLog_: () => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => helper({}, 'PRJ-6', 'ACT-6', 'ACTIVITY_PROGRESS_WRITE',
    { Actual_Progress: 10 }, { Actual_Progress: 45 },
    { Actual_Progress: 45, _rowIndex: 8 }, true, false, new Error('write outcome uncertain')));
  const entries = [];
  const recording = sourceFunction(code, 'auditLeafActivityProgressPartialFailure_', {
    writeAuditLog_: (...args) => entries.push(args)
  });
  recording({}, 'PRJ-7', 'ACT-7', 'ACTIVITY_PROGRESS_PRIMARY_AUDIT',
    { Actual_Progress: 15 }, { Actual_Progress: 55 },
    { Actual_Progress: 55, _rowIndex: 3 }, true, false, new Error('primary audit failed'));
  assert.equal(entries.length, 1);
  assert.equal(entries[0][1], 'LEAF_ACTIVITY_PROGRESS_PARTIAL_FAILURE');
  assert.equal(entries[0][5].Persistence_Stage, 'ACTIVITY_PROGRESS_PRIMARY_AUDIT');
  assert.equal(entries[0][5].Persisted_Activity._rowIndex, undefined);
});

test('Leaf Activity progress guards write and primary-audit failures before roll-up', () => {
  const update = extractFunction(code, 'apiUpdateLeafActivityProgress');
  assert.match(update, /ACTIVITY_PROGRESS_WRITE/);
  assert.match(update, /ACTIVITY_PROGRESS_PRIMARY_AUDIT/);
  assert.match(update, /auditLeafActivityProgressPartialFailure_/);
  assert.ok(update.indexOf('ACTIVITY_PROGRESS_PRIMARY_AUDIT') < update.indexOf('recalculateProjectProgressEngine_'));
  assert.match(update, /throw activityWriteError/);
  assert.match(update, /throw activityAuditError/);
});


test('Task save failure audit distinguishes Task persistence and primary audit stages', () => {
  const helper = sourceFunction(code, 'auditActivitySavePartialFailure_', {
    writeAuditLog_: (...args) => {
      const details = args[5];
      assert.equal(details.Activity_Save_Completed, true);
      assert.equal(details.Activity_Primary_Audit_Completed, false);
      assert.equal(details.Persisted_Activity.Activity_ID, 'TSK-42');
      assert.equal(details.Persisted_Activity._rowIndex, undefined);
      assert.equal(details.Related_Dependencies.length, 2);
      assert.equal(details.Related_Dependencies[0]._rowIndex, undefined);
      assert.equal(details.Related_Dependencies_Readable, true);
    }
  });
  helper({}, 'TSK-42', 'PRJ-4', 'ACTIVITY_PRIMARY_AUDIT', {
    activitySaveAttempted: true, activitySaveCompleted: true,
    activityPrimaryAuditCompleted: false, dependencySyncStarted: false,
    dependencySyncCompleted: false, rollupCompleted: false
  }, new Error('primary audit failed'), null, { Activity_ID: 'TSK-42' },
  { Activity_ID: 'TSK-42', _rowIndex: 9 }, true,
  [{ Dependency_ID: 'DEP-1', _rowIndex: 10 }, { Dependency_ID: 'DEP-2', _rowIndex: 11 }], true);
});

test('Task save catch rereads Task and all related dependencies before partial-failure audit', () => {
  const fn = extractFunction(code, 'apiSaveActivityLocked_');
  assert.match(fn, /ACTIVITY_PRIMARY_AUDIT/);
  assert.match(fn, /activitySaveCompleted = true/);
  assert.match(fn, /activityPrimaryAuditCompleted = true/);
  assert.match(fn, /dependencySnapshot = \(getTableRecords_\(DB_CONFIG\.TABS\.DEPENDENCIES\)/);
  assert.match(fn, /persistedActivity = findRecordRowById_/);
  assert.match(fn, /auditActivitySavePartialFailure_/);
  const helper = extractFunction(code, 'auditActivitySavePartialFailure_');
  assert.match(helper, /Related_Dependencies/);
  assert.match(helper, /Persisted_Activity/);
  assert.match(fn, /throw saveError/);
});


test('Task save failure audit distinguishes roll-up from execution-mode transition audit failure', () => {
  const helper = sourceFunction(code, 'auditActivitySavePartialFailure_', {
    writeAuditLog_: (...args) => {
      assert.equal(args[5].Rollup_Completed, true);
      assert.equal(args[5].Execution_Mode_Transition_Audit_Started, true);
      assert.equal(args[5].Execution_Mode_Transition_Audit_Completed, false);
    }
  });
  helper({}, 'TSK-43', 'PRJ-4', 'EXECUTION_MODE_TRANSITION_AUDIT', {
    activitySaveAttempted: true, activitySaveCompleted: true,
    activityPrimaryAuditCompleted: true, dependencySyncStarted: true,
    dependencySyncCompleted: true, rollupCompleted: true,
    executionModeTransitionAuditStarted: true,
    executionModeTransitionAuditCompleted: false
  }, new Error('transition audit failed'), null, { Activity_ID: 'TSK-43' },
  { Activity_ID: 'TSK-43' }, true, [], true);
  const fn = extractFunction(code, 'apiSaveActivityLocked_');
  assert.match(fn, /persistenceStage = 'EXECUTION_MODE_TRANSITION_AUDIT'/);
  assert.match(fn, /executionModeTransitionAuditCompleted = true/);
});


test('Project Progress report exposes current WBS roll-up separately from historical Progress Log records', () => {
  const reportTables = {
    Progress_Updates: [{ Log_ID: 'LOG-1', Project_ID: 'PRJ-1', Reported_Progress_Pct: 30, Approval_Status: 'Submitted' }],
    Module: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE' }],
    Activity: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Parent_Main_WBS_ID: 'MOD-1', Planned_Progress: 62.5, Actual_Progress: 0, WBS_Weight: 100, Is_Archived: 'FALSE' }],
    Task: []
  };
  const report = sourceFunction(code, 'apiGetProjectModuleReportData', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', PROGRESS_UPDATES: 'Progress_Updates', MILESTONES: 'Milestones', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
    assertPermission_: () => ({ role: 'Administrator', email: 'admin@example.test' }),
    findRecordRowById_: () => ({
      Project_ID: 'PRJ-1', Project_Name: 'Test Project',
      Overall_Planned_Progress: 5, Overall_Actual_Progress: 10,
      Progress_Method: 'Duration-Based Weighting', Rollup_Weight_Basis: 'LEGACY_COMPATIBILITY'
    }),
    getTableRecords_: tab => reportTables[tab] || [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    buildProjectWbsProgressProjection_: () => ({
      rollupWeightBasis: 'LEGACY_COMPATIBILITY',
      mainWeightById: { 'MOD-1': 100 }, subWeightById: { 'ACT-1': 100 },
      subProgressById: { 'ACT-1': 48.25 }, activityWeightById: {}, activityProgressById: {}, orphanTasks: []
    }),
    normalizeRoleName_: role => role,
    Utilities: { formatDate: () => '2026-12-18 12:00' }
  });

  const result = report('PRJ-1', 'Project Progress');
  assert.equal(result.currentProgress.actual, 48.25);
  assert.equal(result.currentProgress.planned, 62.5);
  assert.equal(result.currentProgress.method, 'Duration-Based Weighting');
  assert.equal(result.currentProgress.source, 'Effective Project WBS leaf projection');
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].Reported_Progress_Pct, 30);
  assert.equal(result.records[0].Approval_Status, 'Submitted');

  const milestones = report('PRJ-1', 'Milestones');
  assert.equal(milestones.currentProgress, null);
});

test('Project Progress print report labels current WBS progress and identifies detailed rows as log history', () => {
  assert.match(html, /Current Project WBS Progress/);
  assert.match(html, /res\.currentProgress\.actual/);
  assert.match(html, /res\.currentProgress\.planned/);
  assert.match(html, /Progress Log history/);
  assert.match(html, /historical evidence/);
});


test('Task-bearing Activity save rejects direct progress/status/date/remarks changes but permits omitted legacy fields', () => {
  const guard = sourceFunction(code, 'assertActivityExecutionModeAllowsProgressEdit_');
  const existing = {
    Planned_Progress: 50, Actual_Progress: 40, Status: 'In Progress',
    Actual_Start_Date: '2026-01-01', Actual_Finish_Date: '', Remarks: 'Task-derived'
  };
  const state = { mode: 'TASK_BEARING' };
  assert.equal(guard({ Task_Name: 'Rename only' }, existing, state), true);
  assert.equal(guard({ Actual_Progress: '40.00', Status: 'In Progress' }, existing, state), true);
  assert.throws(() => guard({ Actual_Progress: 55 }, existing, state), /calculated\/read-only/);
  assert.throws(() => guard({ Status: 'Completed' }, existing, state), /calculated\/read-only/);
  assert.throws(() => guard({ Actual_Start_Date: '2026-02-01' }, existing, state), /calculated\/read-only/);
  assert.equal(guard({ Actual_Progress: 55 }, existing, { mode: 'LEAF_ACTIVITY' }), true);
});

test('Activity save applies the server execution-mode guard before merging legacy payloads', () => {
  const save = extractFunction(code, 'apiSaveSubWbsLocked_');
  assert.match(save, /const submittedPayload = Object\.assign\(\{\}, payload\)/);
  assert.match(save, /getActivityExecutionState_\(payload\.Project_ID, existing\.Sub_WBS_ID\)/);
  assert.match(save, /assertActivityExecutionModeAllowsProgressEdit_\(submittedPayload, existing, executionState\)/);
});

test('Activity editor exposes leaf progress controls and makes Task-bearing Activity values read-only', () => {
  for (const id of ['swbs-planned','swbs-actual','swbs-status','swbs-actual-start','swbs-actual-finish','swbs-remarks']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /setSubWbsExecutionModeUi_\(activeTasks\.length > 0, activeTasks\.length\)/);
  assert.match(html, /if \(!taskBearing\) Object\.assign\(payload/);
  assert.match(html, /Calculated from ' \+ Number\(taskCount/);
});

test('WBS task editor capability checks use the API permission property names', () => {
  assert.match(html, /res\.canCreateActivities/);
  assert.match(html, /data\.canEditActivities/);
  assert.doesNotMatch(html, /res\.canCreateTasks|data\.canEditTasks/);
  const editTask = extractFunction(html, 'editActivity');
  assert.match(editTask, /APP_STATE\.wbsData\.canEditActivities/);
  assert.doesNotMatch(editTask, /APP_STATE\.wbsData\.canEditTasks/);
});

test('System Readiness builds its inventory from the canonical schema manifest', () => {
  const readiness = extractFunction(code, 'apiGetSystemReadinessStatus');
  assert.match(readiness, /var tabChecks = schema\.tabs\.map\(function\(tab\)/);
  assert.match(readiness, /key: tab\.name/);
  assert.match(readiness, /tabName: tab\.name/);
  assert.match(readiness, /label: tab\.name/);
  assert.match(readiness, /critical: Boolean\(tab\.required\)/);
  assert.match(readiness, /headersMatch: present && !headerIssueTabs\[tab\.name\]/);
  assert.doesNotMatch(readiness, /Sub-WBS \/ Tasks/);
});


test('Daily Progress Log selector offers Activity-only scope only for leaf Activities', () => {
  assert.match(html, /const isLeafActivity = Boolean\(subId\) && activities\.length === 0/);
  assert.match(html, /Activity-level log \(leaf Activity; no Task\)/);
  assert.match(html, /This Activity has active Tasks\. Select the Task that owns the progress entry\./);
  assert.match(html, /actSel\.disabled = !isLeafActivity && activities\.length === 0/);
  assert.match(html, /p8-log-scope-note/);
});

test('Progress Log review refreshes source records after uncertain approval/application errors', () => {
  const review = extractFunction(html, 'reviewDailyLog');
  assert.match(review, /refreshAfterUncertainReview/);
  assert.match(review, /openProgressAndWeeklyReportsModule\('logs'\)/);
  assert.match(review, /outcome may be unknown/);
  assert.match(review, /inspect Progress_Logs, schedule progress and Audit_Logs before retrying/);
  assert.match(review, /the leaf Activity/);
});



test('Gantt is progress-monitoring only and Task quick edit is schedule-only', () => {
  assert.match(html, /canQuickEdit: false/);
  assert.match(html, /function getProjectProgressTargets_\(/);
  assert.doesNotMatch(extractFunction(html, 'renderInteractiveGantt'), /Update progress in Project Progress|Progress from Tasks/);
  assert.doesNotMatch(html, /openGanttLeafActivityQuickEdit/);
  assert.doesNotMatch(html, /id="btn-gantt-update-progress"/);
  assert.doesNotMatch(html, /id="gantt-progress-panel"/);
  const submit = extractFunction(html, 'submitGanttQuickEdit');
  assert.doesNotMatch(submit, /Actual_Progress|Planned_Progress/);
  assert.match(submit, /apiQuickUpdateGanttActivity\(actId, updates\)/);
  assert.match(submit, /Baseline_Start_Date/);
  assert.match(submit, /Forecast_Finish_Date/);
});

test('Task progress endpoint rejects direct Actual_Progress for legacy Tasks under quantity-based Project progress', () => {
  const update = extractFunction(code, 'apiQuickUpdateGanttActivityLocked_');
  assert.match(update, /directActualRequested/);
  assert.match(update, /normalizeProgressMethod_\(taskProject && taskProject\.Progress_Method\)/);
  assert.match(update, /Quantity-based Task progress is derived from approved quantities/);
});

test('Project Progress is the sole WBS progress editor for eligible childless Modules, Activities and Tasks', () => {
  const read = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  assert.match(read, /wbsStructureEdit/);
  assert.match(read, /wbsScheduleEdit/);
  assert.match(read, /measurementMethod/);
  assert.match(read, /isOrphan/);
  const targets = extractFunction(html, 'getProjectProgressTargets_');
  assert.match(targets, /childActivities\.length > 0 \|\| orphanTasks\.length > 0/);
  assert.doesNotMatch(targets, /directTasks/);
  assert.match(targets, /orphanTasks\.length > 0/);
  assert.match(targets, /children\.length===0/);
  assert.match(targets, /isOrphan/);
  assert.match(targets, /MANUAL_PERCENT/);
  const submit = extractFunction(html, 'submitProjectProgressUpdate_');
  assert.match(submit, /apiUpdateChildlessModuleProgress/);
  assert.match(submit, /apiUpdateLeafActivityProgress/);
  assert.match(submit, /apiQuickUpdateGanttActivity/);
});

test('Project Progress WBS updates verify target identity and preserve a switched Project view', () => {
  const state = { selectedProjectId: 'P1' };
  const elements = {
    'p8-progress-target-type': { value: 'MODULE' },
    'p8-progress-target-id': { value: 'MOD-1' },
    'p8-progress-actual': { value: '42' },
    'p8-progress-planned': { value: '45' },
    'p8-progress-remarks': { value: 'Field evidence checked' },
    'p8-progress-submit': { disabled: false, textContent: '' }
  };
  let successHandler = null, moduleArgs = null, opened = 0, refreshed = 0;
  const alerts = [];
  const rpc = {
    withSuccessHandler(fn) { successHandler = fn; return this; },
    withFailureHandler() { return this; },
    apiUpdateChildlessModuleProgress(...args) { moduleArgs = args; }
  };
  const handler = sourceFunction(html, 'submitProjectProgressUpdate_', {
    APP_STATE: state,
    document: { getElementById: id => elements[id] },
    PMS_SERVER_RUN: rpc,
    alert: message => alerts.push(String(message)),
    openProgressAndWeeklyReportsModule: () => { opened++; },
    refreshAll: () => { refreshed++; }
  });
  handler({ preventDefault() {} });
  assert.equal(moduleArgs[0], 'P1');
  assert.equal(moduleArgs[1], 'MOD-1');
  assert.equal(moduleArgs[2].Actual_Progress, '42');
  state.selectedProjectId = 'P2';
  successHandler({ success: true, module: { Main_WBS_ID: 'MOD-1', Project_ID: 'P1' }, rollupSummary: {} });
  assert.equal(opened, 0);
  assert.equal(refreshed, 0);
  assert.match(alerts[0], /confirmed in Project P1/i);
});

test('Activity-only Progress Logs remain leaf-only at submission and application time', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  const apply = extractFunction(code, 'applyApprovedProgressLogToExecutionTarget_');
  assert.match(save, /if \(!isUpdate && !payload\.Activity_ID && payload\.Sub_WBS_ID\)/);
  assert.match(save, /getActivityExecutionState_\(pid, payload\.Sub_WBS_ID\)/);
  assert.match(save, /submissionMode\.mode !== 'LEAF_ACTIVITY'/);
  assert.match(apply, /getActivityExecutionState_\(pid, subId\)/);
  assert.match(apply, /executionState\.mode !== 'LEAF_ACTIVITY'/);
  assert.match(apply, /activity_is_task_bearing_historical_log_only/);
  assert.match(apply, /targetType = 'ACTIVITY_LEAF'; targetId = subId; targetTable = DB_CONFIG\.TABS\.SUB_WBS/);
  assert.match(apply, /if \(measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_\.QUANTITY\) patch\.Actual_Quantity/);
  assert.match(apply, /task_parent_activity_missing/);
});


test('Project Progress exposes the execution-progress permissions while Gantt retains schedule controls', () => {
  const read = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  assert.match(read, /wbsStructureEdit/);
  assert.match(read, /wbsScheduleEdit/);
  assert.match(html, /id="p8-progress-target-select"/);
  assert.match(html, /id="p8-progress-form"/);
  assert.match(html, /enableProjectFormModal_\('p8-progress-form', 'Update WBS Progress'/);
  assert.doesNotMatch(html, /gantt-progress-controls|btn-gantt-update-progress/);
  assert.match(html, /id="gantt-rollup-controls"/);
});


test('Progress Log application rejects mismatched Module and Activity references before writing', () => {
  const makeApply = (task, main, sub, log) => {
    const writes = [];
    const lookups = {
      'Activities:Activity_ID:TSK-1': task,
      'Main_WBS:Main_WBS_ID:MAIN-1': main,
      'Main_WBS:Main_WBS_ID:MAIN-2': { Main_WBS_ID: 'MAIN-2', Project_ID: 'PRJ-1' },
      'Sub_WBS:Sub_WBS_ID:SUB-1': sub
    };
    const apply = sourceFunction(code, 'applyApprovedProgressLogToExecutionTarget_', {
      DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', PROGRESS_UPDATES: 'Progress_Updates' } },
      findRecordRowById_: (table, column, id) => lookups[table + ':' + column + ':' + id] || null,
      isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
      getActivityExecutionState_: () => ({ mode: 'LEAF_ACTIVITY' }),
      getProgressLogApplicationAuditState_: () => ({ alreadyApplied: false, latest: null }),
      updateRecordById_: (...args) => { writes.push(args); return { previous: task || sub, updated: task || sub }; },
      recalculateProjectProgressEngine_: () => ({}),
      writeAuditLog_: () => {}
    });
    return { result: apply({ user: { fullName: 'Approver', email: 'a@example.test' } }, 'PRJ-1', log), writes };
  };

  const nestedTask = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Status: 'In Progress' };
  const main = { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-1' };
  const sub = { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-1' };
  const missingSub = makeApply(nestedTask, main, sub, {
    Log_ID: 'LOG-1', Approval_Status: 'Approved', Log_Date: '2026-12-18',
    Activity_ID: 'TSK-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: '', Reported_Progress_Pct: 30
  });
  assert.equal(missingSub.result.reason, 'task_parent_activity_not_active');
  assert.equal(missingSub.writes.length, 0);

  const wrongMain = makeApply(nestedTask, main, sub, {
    Log_ID: 'LOG-2', Approval_Status: 'Approved', Log_Date: '2026-12-18',
    Activity_ID: 'TSK-1', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-1', Reported_Progress_Pct: 30
  });
  assert.equal(wrongMain.result.reason, 'task_parent_module_mismatch');
  assert.equal(wrongMain.writes.length, 0);
});

test('Progress Log application enforces exact direct-Module Task and leaf Activity parent references', () => {
  const apply = sourceFunction(code, 'applyApprovedProgressLogToExecutionTarget_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', PROGRESS_UPDATES: 'Progress_Updates' } },
    findRecordRowById_: (table, column, id) => {
      if (table === 'Activities' && id === 'TSK-1') return { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: '', Status: 'In Progress' };
      if (table === 'Main_WBS' && id === 'MAIN-1') return { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-1' };
      if (table === 'Sub_WBS' && id === 'SUB-1') return { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-1' };
      return null;
    },
    isTruthySheetFlag_: () => false,
    getActivityExecutionState_: () => ({ mode: 'LEAF_ACTIVITY' }),
    getProgressLogApplicationAuditState_: () => ({ alreadyApplied: false, latest: null }),
    updateRecordById_: () => { throw new Error('Unexpected write'); },
    recalculateProjectProgressEngine_: () => ({}),
    writeAuditLog_: () => {}
  });

  const directWrongMain = apply({ user: {} }, 'PRJ-1', {
    Log_ID: 'LOG-3', Approval_Status: 'Approved', Log_Date: '2026-12-18',
    Activity_ID: 'TSK-1', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: '', Reported_Progress_Pct: 20
  });
  assert.equal(directWrongMain.reason, 'task_parent_module_mismatch');

  const activityWrongMain = apply({ user: {} }, 'PRJ-1', {
    Log_ID: 'LOG-4', Approval_Status: 'Approved', Log_Date: '2026-12-18',
    Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-1', Reported_Progress_Pct: 20
  });
  assert.equal(activityWrongMain.reason, 'activity_parent_module_mismatch');
});


test('Progress Log application is idempotent and rejects older cumulative snapshots without writes', () => {
  const task = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Status: 'In Progress' };
  const main = { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-1' };
  const sub = { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-1', Is_Archived: 'FALSE' };
  const execute = (auditState, logId, logDate) => {
    const writes = [];
    const audits = [];
    let rollups = 0;
    const apply = sourceFunction(code, 'applyApprovedProgressLogToExecutionTarget_', {
      DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', PROGRESS_UPDATES: 'Progress_Updates' } },
      findRecordRowById_: (table, column, id) => table === 'Activities' ? task : (table === 'Main_WBS' ? main : (table === 'Sub_WBS' ? sub : null)),
      isTruthySheetFlag_: () => false,
      getProgressLogApplicationAuditState_: () => auditState,
      updateRecordById_: (...args) => { writes.push(args); return { previous: task, updated: task }; },
      recalculateProjectProgressEngine_: () => { rollups++; return {}; },
      writeAuditLog_: (...args) => audits.push(args)
    });
    const result = apply({}, 'PRJ-1', {
      Log_ID: logId, Approval_Status: 'Approved', Log_Date: logDate,
      Activity_ID: 'TSK-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Reported_Progress_Pct: 45
    });
    return { result, writes, audits, rollups };
  };

  const duplicate = execute({ alreadyApplied: true, latest: { logDate: '2026-12-18' } }, 'LOG-1', '2026-12-19');
  assert.equal(duplicate.result.reason, 'log_already_applied');
  assert.equal(duplicate.writes.length, 0);
  assert.equal(duplicate.rollups, 0);

  const stale = execute({ alreadyApplied: false, latest: { logDate: '2026-12-19' } }, 'LOG-2', '2026-12-18');
  assert.equal(stale.result.reason, 'older_than_latest_applied_log');
  assert.equal(stale.result.stale, true);
  assert.equal(stale.writes.length, 0);
  assert.equal(stale.rollups, 0);
});

test('Activity-only Progress Log application keeps quantity as evidence while Task application updates Task quantity', () => {
  const main = { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-1' };
  const sub = { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-1', Actual_Progress: 10 };
  const task = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Status: 'In Progress', Actual_Quantity: 2 };
  const execute = (targetType) => {
    const writes = [];
    const apply = sourceFunction(code, 'applyApprovedProgressLogToExecutionTarget_', {
      DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', PROGRESS_UPDATES: 'Progress_Updates' } },
      findRecordRowById_: (table, column, id) => {
        if (table === 'Main_WBS') return main;
        if (table === 'Sub_WBS') return sub;
        if (table === 'Activities') return task;
        return null;
      },
      isTruthySheetFlag_: () => false,
      getActivityExecutionState_: () => ({ mode: 'LEAF_ACTIVITY' }),
      getProgressLogApplicationAuditState_: () => ({ alreadyApplied: false, latest: null }),
      updateRecordById_: (table, idColumn, id, patch) => {
        writes.push({ table, idColumn, id, patch });
        return { previous: targetType === 'TASK' ? task : sub, updated: Object.assign({}, targetType === 'TASK' ? task : sub, patch) };
      },
      recalculateProjectProgressEngine_: () => ({}),
      writeAuditLog_: () => {}
    });
    const log = {
      Log_ID: 'LOG-' + targetType, Approval_Status: 'Approved', Log_Date: '2026-12-18',
      Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: targetType === 'TASK' ? 'SUB-1' : 'SUB-1',
      Activity_ID: targetType === 'TASK' ? 'TSK-1' : '',
      Quantity_Accomplished: 17, Reported_Progress_Pct: 60
    };
    const result = apply({}, 'PRJ-1', log);
    return { result, writes };
  };

  const activityResult = execute('ACTIVITY_LEAF');
  assert.equal(activityResult.result.applied, true);
  assert.equal(activityResult.writes[0].table, 'Sub_WBS');
  assert.equal(Object.prototype.hasOwnProperty.call(activityResult.writes[0].patch, 'Actual_Quantity'), false);

  const taskResult = execute('TASK');
  assert.equal(taskResult.result.applied, true);
  assert.equal(taskResult.writes[0].table, 'Activities');
  assert.equal(taskResult.writes[0].patch.Actual_Quantity, 17);
});


test('Project roll-up reconciles multiple Modules and excludes cross-Module orphan Tasks', () => {
  const project = { Project_ID: 'PRJ-1', Progress_Method: 'Approved Activity Weights' };
  const main1 = { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE', WBS_Weight: 50, Status: 'In Progress' };
  const main2 = { Main_WBS_ID: 'MAIN-2', Project_ID: 'PRJ-1', Is_Archived: 'FALSE', WBS_Weight: 50, Status: 'In Progress' };
  const sub1 = { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-1', Is_Archived: 'FALSE', WBS_Weight: 100, Status: 'In Progress' };
  const sub2 = { Sub_WBS_ID: 'SUB-2', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MAIN-2', Is_Archived: 'FALSE', WBS_Weight: 100, Status: 'In Progress' };
  const task1 = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 60, Actual_Progress: 40, Status: 'In Progress' };
  const task2 = { Activity_ID: 'TSK-2', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-2', Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 30, Actual_Progress: 20, Status: 'In Progress' };
  const crossModuleOrphan = { Activity_ID: 'TSK-3', Project_ID: 'PRJ-1', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-1', Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 100, Actual_Progress: 100, Status: 'Completed' };
  const tables = { Projects: [project], Main_WBS: [main1, main2], Sub_WBS: [sub1, sub2], Activities: [task1, task2, crossModuleOrphan], Dependencies: [] };
  const rollup = sourceFunction(database, 'recalculateProjectProgressEngine_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
    findRecordRowById_: (tab, idCol, id) => tab === 'Projects' ? project : null,
    getTableRecords_: tab => tables[tab] || [],
    deriveWbsRollupStatus_: (items, previous) => items.every(item => item.Status === 'Completed') ? 'Completed' : 'In Progress',
    deriveEmptyWbsParentStatus_: previous => previous || 'Not Started',
    batchUpdateRecordsById_: (tab, idCol, updates) => (tables[tab] || []).forEach(row => {
      const update = updates.find(item => String(item.id) === String(row[idCol]));
      if (update) Object.assign(row, update.updates);
    }),
    updateRecordById_: (tab, idCol, id, patch) => {
      const row = (tables[tab] || []).find(item => String(item[idCol]) === String(id));
      Object.assign(row, patch);
      return { updated: row };
    },
    getNowTimestamp_: () => '2026-12-19T00:00:00Z'
  });

  const result = rollup('PRJ-1');
  assert.equal(sub1.Actual_Progress, 40);
  assert.equal(main1.Actual_Progress, 40);
  assert.equal(main2.Actual_Progress, 20);
  assert.equal(project.Overall_Actual_Progress, 30);
  assert.equal(project.Overall_Planned_Progress, 45);
  assert.equal(result.orphanTaskCount, 1);
  assert.equal(Array.from(result.orphanTaskIds).join(','), 'TSK-3');
});


test('WBS archive and restore enforce active-child and parent restoration order before persistence', () => {
  const run = ({ type, archive, existing, rows }) => {
    const writes = [];
    const globals = {
      DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
      assertPrivilegedWbsRole_: () => ({ role: 'Administrator' }),
      findRecordRowById_: (table, idCol, id) => {
        if (table === 'Main_WBS') return rows.modules.find(x => x.Main_WBS_ID === id) || null;
        if (table === 'Sub_WBS') return rows.activities.find(x => x.Sub_WBS_ID === id) || null;
        if (table === 'Activities') return rows.tasks.find(x => x.Activity_ID === id) || null;
        return null;
      },
      assertRecordProjectOwnership_: (record) => { if (!record) throw new Error('Missing parent'); },
      isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
      getTableRecords_: table => table === 'Sub_WBS' ? rows.activities : rows.tasks,
      getActivityExecutionState_: () => ({ mode: 'TASKS', activeTaskCount: 1 }),
      updateRecordById_: (table, idCol, id, patch) => {
        const row = table === 'Activities' ? rows.tasks.find(x => x.Activity_ID === id) : (table === 'Sub_WBS' ? rows.activities.find(x => x.Sub_WBS_ID === id) : rows.modules.find(x => x.Main_WBS_ID === id));
        writes.push({ table, id, patch });
        const previous = Object.assign({}, row);
        Object.assign(row, patch);
        return { previous, updated: row };
      },
      writeAuditLog_: () => {},
      recalculateProjectProgressEngine_: () => ({}),
      auditActivityExecutionModeTransition_: () => {},
      withWbsExecutionMutationLock_: fn => fn()
    };
    const fn = sourceFunction(code, 'apiSetWbsRecordArchivedLocked_', globals);
    const recordId = type === 'main' ? existing.Main_WBS_ID : (type === 'sub' ? existing.Sub_WBS_ID : existing.Activity_ID);
    const result = fn(type, recordId, 'PRJ-1', archive, 'test');
    return { result, writes };
  };
  const activeTask = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' };
  const activeActivity = { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE' };
  const activeModule = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' };
  const archivedModule = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'TRUE' };
  const baseRows = () => ({ modules: [activeModule], activities: [activeActivity], tasks: [activeTask] });

  assert.throws(() => run({ type: 'main', archive: true, existing: activeModule, rows: baseRows() }), /Cannot archive this Module/);
  assert.throws(() => run({ type: 'sub', archive: true, existing: activeActivity, rows: baseRows() }), /Cannot archive this Activity/);

  const restoreActivity = Object.assign({}, activeActivity, { Is_Archived: 'TRUE' });
  assert.throws(() => run({ type: 'sub', archive: false, existing: restoreActivity, rows: { modules: [archivedModule], activities: [restoreActivity], tasks: [] } }), /Restore the parent Module/);

  const restoreTask = Object.assign({}, activeTask, { Is_Archived: 'TRUE' });
  const archivedActivity = Object.assign({}, activeActivity, { Is_Archived: 'TRUE' });
  assert.throws(() => run({ type: 'activity', archive: false, existing: restoreTask, rows: { modules: [activeModule], activities: [archivedActivity], tasks: [restoreTask] } }), /Restore the Task parent Activity/);
});

test('Task archive and restore recalculate the Project and audit the Activity execution-mode transition', () => {
  const task = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE' };
  const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' };
  const activity = { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE' };
  const rows = { modules: [module], activities: [activity], tasks: [task] };
  let rollups = 0;
  let transitions = 0;
  const globals = {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    assertPrivilegedWbsRole_: () => ({ role: 'Administrator' }),
    findRecordRowById_: (table, idCol, id) => table === 'Activities' ? rows.tasks.find(x => x.Activity_ID === id) :
      (table === 'Main_WBS' ? rows.modules.find(x => x.Main_WBS_ID === id) : rows.activities.find(x => x.Sub_WBS_ID === id)),
    assertRecordProjectOwnership_: record => { if (!record) throw new Error('Missing record'); },
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    getTableRecords_: table => table === 'Sub_WBS' ? rows.activities : rows.tasks,
    getActivityExecutionState_: () => ({ mode: 'TASKS', activeTaskCount: task.Is_Archived === 'TRUE' ? 0 : 1 }),
    updateRecordById_: (table, idCol, id, patch) => {
      const previous = Object.assign({}, rows.tasks[0]);
      Object.assign(rows.tasks[0], patch);
      return { previous, updated: rows.tasks[0] };
    },
    writeAuditLog_: () => {},
    recalculateProjectProgressEngine_: () => { rollups++; return {}; },
    auditActivityExecutionModeTransition_: () => { transitions++; },
    withWbsExecutionMutationLock_: fn => fn()
  };
  const archive = sourceFunction(code, 'apiSetWbsRecordArchivedLocked_', globals);
  archive('activity', 'TSK-1', 'PRJ-1', true, 'archive');
  assert.equal(rows.tasks[0].Is_Archived, 'TRUE');
  assert.equal(rollups, 1);
  assert.equal(transitions, 1);
  archive('activity', 'TSK-1', 'PRJ-1', false, 'restore');
  assert.equal(rows.tasks[0].Is_Archived, 'FALSE');
  assert.equal(rollups, 2);
  assert.equal(transitions, 2);
});

test('WBS status roll-up preserves On Hold, Cancelled and Closed for empty parents and excludes Cancelled children', () => {
  const derive = sourceFunction(database, 'deriveWbsRollupStatus_');
  const deriveEmpty = sourceFunction(database, 'deriveEmptyWbsParentStatus_');
  assert.equal(derive([], 'On Hold'), 'On Hold');
  assert.equal(deriveEmpty('Cancelled'), 'Cancelled');
  assert.equal(deriveEmpty('Closed'), 'Closed');
  assert.equal(deriveEmpty('Completed'), 'Not Started');
  assert.equal(derive([{ Status: 'Cancelled' }], 'On Hold'), 'On Hold');
  assert.equal(derive([{ Status: 'Completed' }, { Status: 'Closed' }], 'Not Started'), 'Completed');
  assert.equal(derive([{ Status: 'On Hold' }, { Status: 'Not Started' }], 'Not Started'), 'On Hold');
  assert.equal(derive([{ Status: 'On Hold' }, { Status: 'In Progress' }], 'On Hold'), 'In Progress');
});


test('Manual Activity sibling weights are validated against both Modules before an Activity reparent', () => {
  const helper = sourceFunction(code, 'assertManualWbsHierarchyAllocations_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', Progress_Method: 'Manually Approved WBS Weights' }),
    getTableRecords_: table => ({
      Main_WBS: [
        { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', WBS_Weight: 50, Is_Archived: 'FALSE' },
        { Main_WBS_ID: 'MOD-2', Project_ID: 'PRJ-1', WBS_Weight: 50, Is_Archived: 'FALSE' }
      ],
      Sub_WBS: [
        { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1', WBS_Weight: 60, Is_Archived: 'FALSE' },
        { Sub_WBS_ID: 'ACT-2', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1', WBS_Weight: 40, Is_Archived: 'FALSE' },
        { Sub_WBS_ID: 'ACT-3', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-2', WBS_Weight: 100, Is_Archived: 'FALSE' }
      ],
      Activities: [
        { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Activity_Weight: 100, Is_Archived: 'FALSE' }
      ]
    })[table] || [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE'
  });
  assert.throws(() => helper('PRJ-1', { id: 'ACT-1', mainId: 'MOD-2' }, null), /Activities under Module MOD-1.*40\.00%/);
});


test('automatic weighting methods preserve their distinct bases and legacy fallback behavior', () => {
  const execute = method => {
    const project = { Project_ID: 'PRJ-WEIGHT', Progress_Method: method };
    const module = {
      Main_WBS_ID: 'MOD-WEIGHT', Project_ID: 'PRJ-WEIGHT', Is_Archived: 'FALSE',
      WBS_Weight: 100, Status: 'In Progress'
    };
    const activity = {
      Sub_WBS_ID: 'ACT-WEIGHT', Project_ID: 'PRJ-WEIGHT',
      Parent_Main_WBS_ID: 'MOD-WEIGHT', Is_Archived: 'FALSE',
      WBS_Weight: 100, Status: 'In Progress'
    };
    const tasks = [
      { Activity_ID: 'TSK-A', Project_ID: 'PRJ-WEIGHT', Main_WBS_ID: 'MOD-WEIGHT', Sub_WBS_ID: 'ACT-WEIGHT',
        Is_Archived: 'FALSE', Activity_Weight: 20, Baseline_Duration: 10,
        Target_Quantity: 100, Actual_Quantity: 50, Planned_Progress: 20, Actual_Progress: 10, Status: 'In Progress' },
      { Activity_ID: 'TSK-B', Project_ID: 'PRJ-WEIGHT', Main_WBS_ID: 'MOD-WEIGHT', Sub_WBS_ID: 'ACT-WEIGHT',
        Is_Archived: 'FALSE', Activity_Weight: 80, Baseline_Duration: 30,
        Target_Quantity: 300, Actual_Quantity: 150, Planned_Progress: 60, Actual_Progress: 80, Status: 'In Progress' },
      { Activity_ID: 'TSK-C', Project_ID: 'PRJ-WEIGHT', Main_WBS_ID: 'MOD-WEIGHT', Sub_WBS_ID: 'ACT-WEIGHT',
        Is_Archived: 'FALSE', Activity_Weight: 0, Baseline_Duration: 0,
        Target_Quantity: 0, Actual_Quantity: 999, Planned_Progress: 40, Actual_Progress: 30, Status: 'In Progress' }
    ];
    const tables = { Projects: [project], Main_WBS: [module], Sub_WBS: [activity], Activities: tasks, Dependencies: [] };
    const rollup = sourceFunction(database, 'recalculateProjectProgressEngine_', {
      DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
      findRecordRowById_: (tab, idCol, id) => tab === 'Projects' ? project : null,
      getTableRecords_: tab => tables[tab] || [],
      deriveWbsRollupStatus_: (items, previous) => items.some(item => item.Status === 'In Progress') ? 'In Progress' : previous,
      deriveEmptyWbsParentStatus_: previous => previous || 'Not Started',
      batchUpdateRecordsById_: (tab, idCol, updates) => (tables[tab] || []).forEach(row => {
        const update = updates.find(item => String(item.id) === String(row[idCol]));
        if (update) Object.assign(row, update.updates);
      }),
      updateRecordById_: (tab, idCol, id, patch) => {
        const row = (tables[tab] || []).find(item => String(item[idCol]) === String(id));
        Object.assign(row, patch);
        return { updated: row };
      },
      getNowTimestamp_: () => '2026-12-19T00:00:00Z'
    });
    const result = rollup('PRJ-WEIGHT');
    return { result, project, module, activity, tasks };
  };

  const approved = execute('Approved Activity Weights');
  assert.equal(approved.result.overallActual, 65.64);
  assert.equal(approved.result.overallPlanned, 51.88);
  assert.equal(approved.activity.Actual_Progress, 65.64);

  const duration = execute('Duration-Based Weighting');
  assert.equal(duration.result.overallActual, 61.71);
  assert.equal(duration.result.overallPlanned, 49.76);
  assert.equal(duration.activity.Actual_Progress, 61.71);

  const quantity = execute('Quantity-Based Accomplishment');
  assert.equal(quantity.result.overallActual, 49.95);
  assert.equal(quantity.result.overallPlanned, 49.98);
  assert.equal(quantity.activity.Actual_Progress, 49.95);

  // Task C has zero quantity and duration: all three methods retain the
  // existing Activity_Weight fallback, then the existing minimum weight of 1.
  // Its nonzero Actual_Quantity must not override progress when Target_Quantity is zero.
  assert.equal(quantity.tasks[2].Actual_Quantity, 999);
  assert.equal(quantity.tasks[2].Actual_Progress, 30);
});


test('shared progress projection matches quantity roll-up, zero-basis fallback and parent-chain orphan rules', () => {
  const normalizer = sourceFunction(database, 'normalizeProgressMethod_', {});
  const weightBasis = sourceFunction(database, 'getEffectiveProgressWeightBasis_', { normalizeProgressMethod_: normalizer });
  const effectiveProgress = sourceFunction(database, 'getEffectiveTaskActualProgress_', { normalizeProgressMethod_: normalizer });
  const validator = sourceFunction(database, 'validateTaskParentChain_', {});
  const weight = sourceFunction(database, 'getWbsProgressWeight_', { getEffectiveProgressWeightBasis_: weightBasis });
  const project = sourceFunction(database, 'buildProjectWbsProgressProjection_', {
    normalizeProgressMethod_: normalizer,
    getWbsProgressWeight_: weight,
    getEffectiveTaskActualProgress_: effectiveProgress,
    getEffectiveProgressWeightBasis_: weightBasis,
    validateTaskParentChain_: validator
  });
  const recordProject = { Project_ID: 'PRJ-PROJECTION', Progress_Method: 'Quantity-Based Accomplishment' };
  const mains = [
    { Main_WBS_ID: 'MAIN-1', Project_ID: 'PRJ-PROJECTION', WBS_Weight: 50, Is_Archived: 'FALSE' },
    { Main_WBS_ID: 'MAIN-2', Project_ID: 'PRJ-PROJECTION', WBS_Weight: 50, Is_Archived: 'FALSE' }
  ];
  const subs = [
    { Sub_WBS_ID: 'SUB-1', Project_ID: 'PRJ-PROJECTION', Parent_Main_WBS_ID: 'MAIN-1', WBS_Weight: 100, Is_Archived: 'FALSE' },
    { Sub_WBS_ID: 'SUB-2', Project_ID: 'PRJ-PROJECTION', Parent_Main_WBS_ID: 'MAIN-2', WBS_Weight: 100, Is_Archived: 'FALSE' }
  ];
  const tasks = [
    { Activity_ID: 'TASK-1', Project_ID: 'PRJ-PROJECTION', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-1', Target_Quantity: 100, Actual_Quantity: 50, Activity_Weight: 0, Actual_Progress: 12, Status: 'In Progress', Is_Archived: 'FALSE' },
    { Activity_ID: 'TASK-2', Project_ID: 'PRJ-PROJECTION', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-2', Target_Quantity: 0, Actual_Quantity: 999, Activity_Weight: 0, Actual_Progress: 25, Status: 'In Progress', Is_Archived: 'FALSE' },
    { Activity_ID: 'TASK-ORPHAN', Project_ID: 'PRJ-PROJECTION', Main_WBS_ID: 'MAIN-2', Sub_WBS_ID: 'SUB-1', Target_Quantity: 100, Actual_Quantity: 100, Activity_Weight: 100, Actual_Progress: 100, Status: 'Completed', Is_Archived: 'FALSE' },
    { Activity_ID: 'TASK-ARCHIVED-PARENT', Project_ID: 'PRJ-PROJECTION', Main_WBS_ID: 'MAIN-1', Sub_WBS_ID: 'SUB-ARCH', Actual_Progress: 90, Is_Archived: 'FALSE' }
  ];
  const projection = project(recordProject, mains, subs, tasks);
  assert.equal(projection.activityProgressById['TASK-1'], 50);
  assert.equal(projection.activityProgressById['TASK-2'], 25);
  assert.equal(projection.activityWeightById['TASK-1'], 50);
  assert.equal(projection.activityWeightById['TASK-2'], 50);
  assert.equal(projection.activityWeightById['TASK-ORPHAN'], 0);
  assert.equal(projection.activityWeightById['TASK-ARCHIVED-PARENT'], 0);
  assert.deepEqual(Array.from(projection.orphanTaskIds), ['TASK-ORPHAN', 'TASK-ARCHIVED-PARENT']);
  assert.equal(projection.orphanTasks[0].reason, 'MISSING_INACTIVE_OR_MISMATCHED_SUB_WBS');
});

test('Project Overview omits the weighted WBS accomplishment disclaimer while retaining earned project weight', () => {
  const overviewUi = functionSegment(html, 'renderProjectOverview_');
  assert.match(overviewUi, /Earned Project Weight/);
  assert.match(overviewUi, /overview-earned-weight/);
  assert.doesNotMatch(overviewUi, /Weighted WBS accomplishment \(not monetary EV\)/);
});

test('Project Overview and Gantt consume server-assigned weights and surface invalid Task parents', () => {
  const overview = functionSegment(code, 'apiGetProjectOverviewData');
  const gantt = functionSegment(code, 'apiGetGanttAndBaselines');
  const overviewUi = functionSegment(html, 'getOverviewWeightedRows_');
  const ganttUi = functionSegment(html, 'renderInteractiveGantt');
  const ganttRow = functionSegment(html, 'buildActivityGanttRow');
  assert.match(overview, /assignedProjectWeight/);
  assert.match(overview, /effectiveActualProgress/);
  assert.match(overview, /orphanTaskCount/);
  assert.match(gantt, /Assigned_Project_Weight/);
  assert.match(gantt, /Effective_Actual_Progress/);
  assert.match(gantt, /progressIntegrity/);
  assert.match(overviewUi, /assignedProjectWeight/);
  assert.match(overviewUi, /effectiveActualProgress/);
  assert.match(ganttUi, /validActivities/);
  assert.match(ganttUi, /orphanActivities/);
  assert.match(ganttUi, /WBS integrity warning/);
  assert.match(ganttRow, /Effective_Actual_Progress/);
});

test('manual WBS weighting rolls up only Activity children and excludes direct Module Task orphans', () => {
  const project = { Project_ID: 'PRJ-MANUAL', Progress_Method: 'Manually Approved WBS Weights' };
  const modules = [
    { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-MANUAL', Is_Archived: 'FALSE', WBS_Weight: 60, Status: 'In Progress' },
    { Main_WBS_ID: 'MOD-2', Project_ID: 'PRJ-MANUAL', Is_Archived: 'FALSE', WBS_Weight: 40, Planned_Progress: 20, Actual_Progress: 10, Status: 'In Progress' }
  ];
  const activities = [
    { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-MANUAL', Parent_Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE',
      WBS_Weight: 100, Planned_Progress: 0, Actual_Progress: 0, Status: 'In Progress' }
  ];
  const tasks = [
    { Activity_ID: 'TSK-A', Project_ID: 'PRJ-MANUAL', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1',
      Is_Archived: 'FALSE', Activity_Weight: 25, Planned_Progress: 20, Actual_Progress: 40, Status: 'In Progress' },
    { Activity_ID: 'TSK-B', Project_ID: 'PRJ-MANUAL', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1',
      Is_Archived: 'FALSE', Activity_Weight: 75, Planned_Progress: 60, Actual_Progress: 80, Status: 'In Progress' },
    { Activity_ID: 'TSK-C', Project_ID: 'PRJ-MANUAL', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: '',
      Is_Archived: 'FALSE', Activity_Weight: 30, Planned_Progress: 100, Actual_Progress: 50, Status: 'In Progress' },
    { Activity_ID: 'TSK-D', Project_ID: 'PRJ-MANUAL', Main_WBS_ID: 'MOD-2', Sub_WBS_ID: '',
      Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 20, Actual_Progress: 10, Status: 'In Progress' }
  ];
  const tables = { Projects: [project], Main_WBS: modules, Sub_WBS: activities, Activities: tasks, Dependencies: [] };
  const rollup = sourceFunction(database, 'recalculateProjectProgressEngine_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
    findRecordRowById_: (tab, idCol, id) => tab === 'Projects' ? project : null,
    getTableRecords_: tab => tables[tab] || [],
    deriveWbsRollupStatus_: (items, previous) => items.some(item => item.Status === 'In Progress') ? 'In Progress' : previous,
    deriveEmptyWbsParentStatus_: previous => previous || 'Not Started',
    batchUpdateRecordsById_: (tab, idCol, updates) => (tables[tab] || []).forEach(row => {
      const update = updates.find(item => String(item.id) === String(row[idCol]));
      if (update) Object.assign(row, update.updates);
    }),
    updateRecordById_: (tab, idCol, id, patch) => {
      const row = (tables[tab] || []).find(item => String(item[idCol]) === String(id));
      Object.assign(row, patch);
      return { updated: row };
    },
    getNowTimestamp_: () => '2026-12-19T00:00:00Z'
  });

  const result = rollup('PRJ-MANUAL');
  assert.equal(activities[0].Actual_Progress, 70);
  assert.equal(activities[0].Planned_Progress, 50);
  assert.equal(modules[0].Actual_Progress, 70);
  assert.equal(modules[0].Planned_Progress, 50);
  assert.equal(modules[1].Actual_Progress, 10);
  assert.equal(modules[1].Planned_Progress, 20);
  assert.equal(result.overallActual, 46);
  assert.equal(result.overallPlanned, 38);
  assert.equal(result.orphanTaskCount, 2);
});test('WBS structure authorization requires a privileged role, project assignment and WBS permission', () => {
  const makeGuard = ctx => {
    const calls = [];
    const guard = sourceFunction(code, 'assertPrivilegedWbsRole_', {
      getCurrentUserContext_: () => ctx,
      assertProjectAssignment_: (user, projectId) => {
        calls.push(['assignment', projectId]);
        if (!user.isAdmin && !(user.assignedProjectIds || []).includes(projectId)) throw new Error('Project access denied');
      },
      isPrivilegedProjectRole_: role => ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager'].includes(role),
      assertPermission_: (moduleName, action, projectId) => {
        calls.push(['permission', moduleName, action, projectId]);
        if (!ctx.permissions || !ctx.permissions[moduleName] || ctx.permissions[moduleName][action] !== true) throw new Error('WBS permission denied');
        return ctx;
      }
    });
    return { guard, calls };
  };
  const manager = { authenticated: true, role: 'Project Manager', assignedProjectIds: ['PRJ-1'], permissions: { WBS_Structure: { edit: true, create: true } } };
  const allowed = makeGuard(manager);
  assert.equal(allowed.guard('PRJ-1', 'edit'), manager);
  assert.deepEqual(allowed.calls, [['assignment', 'PRJ-1'], ['permission', 'WBS_Structure', 'edit', 'PRJ-1']]);

  assert.throws(() => makeGuard(Object.assign({}, manager, { role: 'Management' })).guard('PRJ-1', 'edit'), /only Administrator/);
  assert.throws(() => makeGuard(Object.assign({}, manager, { assignedProjectIds: ['PRJ-2'] })).guard('PRJ-1', 'edit'), /Project access denied/);
  assert.throws(() => makeGuard(Object.assign({}, manager, { permissions: { WBS_Structure: { edit: false } } })).guard('PRJ-1', 'edit'), /WBS permission denied/);
  assert.throws(() => makeGuard({ authenticated: false, error: 'Authentication required.' }).guard('PRJ-1', 'edit'), /Authentication required/);
});

test('Task authorization allows only privileged roles or assigned Project Team Members editing their own Tasks', () => {
  const makeGuard = ctx => sourceFunction(code, 'assertScheduleActivityPermission_', {
    getCurrentUserContext_: () => ctx,
    assertProjectAssignment_: (user, projectId) => {
      if (!user.isAdmin && !(user.assignedProjectIds || []).includes(projectId)) throw new Error('Project access denied');
    },
    isPrivilegedProjectRole_: role => ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager'].includes(role),
    normalizeRoleName_: role => role,
    assertPermission_: (moduleName, action, projectId) => {
      if (!ctx.permissions || !ctx.permissions[moduleName] || ctx.permissions[moduleName][action] !== true) throw new Error('Schedule permission denied');
      return ctx;
    }
  });
  const member = {
    authenticated: true, role: 'Project Team Member', email: 'member@example.test',
    assignedProjectIds: ['PRJ-1'], permissions: { Task: { create: true, edit: true, delete: false } }
  };
  const ownTask = { Created_By_Email: 'MEMBER@example.test' };
  assert.equal(makeGuard(member)('PRJ-1', 'edit', ownTask), member);
  assert.equal(makeGuard(member)('PRJ-1', 'create', null), member);
  assert.throws(() => makeGuard(member)('PRJ-1', 'edit', { Created_By_Email: 'other@example.test' }), /Project Team Members may edit only activities assigned to or created by their own account/);
  assert.throws(() => makeGuard(member)('PRJ-1', 'edit', {}), /Project Team Members may edit only activities assigned to or created by their own account/);
  assert.throws(() => makeGuard(member)('PRJ-1', 'delete', ownTask), /Permission denied for Task operation/);
  assert.throws(() => makeGuard(Object.assign({}, member, { assignedProjectIds: [] }))('PRJ-1', 'create', null), /Project access denied/);
  assert.throws(() => makeGuard(Object.assign({}, member, { role: 'Management' }))('PRJ-1', 'create', null), /Permission denied for Task operation/);
});

test('central permission guard rejects missing project scope and unassigned projects before allowing module access', () => {
  const makeGuard = ctx => sourceFunction(security, 'assertPermission_', {
    getCurrentUserContext_: () => ctx,
    PERMISSION_ACTIONS_: ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'],
    assertProjectAssignment_: (user, projectId) => {
      if (!user.isAdmin && !(user.assignedProjectIds || []).includes(projectId)) throw new Error('Project access denied');
    }
  });
  const manager = {
    authenticated: true, isAdmin: false, assignedProjectIds: ['PRJ-1'],
    permissions: { WBS_Structure: { view: true, create: true, edit: true, delete: false } }
  };
  const guard = makeGuard(manager);
  assert.equal(guard('WBS_Structure', 'edit', 'PRJ-1'), manager);
  assert.throws(() => guard('WBS_Structure', 'edit', ''), /Project_ID is required/);
  assert.throws(() => guard('WBS_Structure', 'edit', 'PRJ-2'), /Project access denied/);
  assert.throws(() => guard('WBS_Structure', 'delete', 'PRJ-1'), /not authorized to delete/);
  assert.throws(() => guard('WBS_Structure', 'invalid', 'PRJ-1'), /Invalid permission request/);
  assert.throws(() => makeGuard({ authenticated: false, error: 'Authentication required.' })('WBS_Structure', 'view', 'PRJ-1'), /Authentication required/);
});


test('permanent WBS deletion protects archived children, Progress Log history and Task dependencies', () => {
  const invoke = ({ type, record, modules = [], activities = [], tasks = [], logs = [], dependencies = [] }) => {
    let deleted = 0, rollups = 0;
    const globals = {
      DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', PROGRESS_UPDATES: 'Progress_Updates', DEPENDENCIES: 'Dependencies' } },
      assertPrivilegedWbsRole_: () => ({ role: 'Administrator' }),
      findRecordRowById_: (table, idCol, id) => {
        const rows = table === 'Main_WBS' ? modules : table === 'Sub_WBS' ? activities : tasks;
        return rows.find(row => String(row[idCol]) === String(record[idCol])) || null;
      },
      assertRecordProjectOwnership_: found => { if (!found) throw new Error('Record not found'); },
      buildWbsDeleteBlockers_: sourceFunction(code, 'buildWbsDeleteBlockers_', {}),
      formatWbsDeleteBlockers_: sourceFunction(code, 'formatWbsDeleteBlockers_', {}),
      getTableRecords_: table => table === 'Main_WBS' ? modules : table === 'Sub_WBS' ? activities :
        table === 'Activities' ? tasks : table === 'Progress_Updates' ? logs : dependencies,
      deleteRecordById_: () => { deleted++; return record; },
      writeAuditLog_: () => {},
      recalculateProjectProgressEngine_: () => { rollups++; return {}; }
    };
    const remove = sourceFunction(code, 'apiDeleteWbsRecordLocked_', globals);
    try {
      const result = remove(type, record.Main_WBS_ID || record.Sub_WBS_ID || record.Activity_ID, 'PRJ-1', 'test');
      return { result, deleted, rollups };
    } catch (error) { return { error, deleted, rollups }; }
  };

  const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1' };
  const activity = { Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-1' };
  const task = { Activity_ID: 'TSK-1', Project_ID: 'PRJ-1' };
  const archivedActivity = { Sub_WBS_ID: 'ACT-OLD', Project_ID: 'PRJ-1', Parent_Main_WBS_ID: 'MOD-1', Is_Archived: 'TRUE' };
  const archivedTask = { Activity_ID: 'TSK-OLD', Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'TRUE' };

  const moduleWithArchivedChild = invoke({ type: 'main', record: module, modules: [module], activities: [archivedActivity] });
  assert.match(moduleWithArchivedChild.error.message, /child records or Progress Log history/);
  assert.equal(moduleWithArchivedChild.deleted, 0);

  const activityWithArchivedTask = invoke({ type: 'sub', record: activity, activities: [activity], tasks: [archivedTask] });
  assert.match(activityWithArchivedTask.error.message, /child Tasks or Progress Log history/);
  assert.equal(activityWithArchivedTask.deleted, 0);

  const taskWithLog = invoke({ type: 'activity', record: task, tasks: [task], logs: [{ Project_ID: 'PRJ-1', Activity_ID: 'TSK-1' }] });
  assert.match(taskWithLog.error.message, /Progress Log or schedule dependency history/);
  assert.equal(taskWithLog.deleted, 0);

  const taskWithDependency = invoke({ type: 'activity', record: task, tasks: [task],
    dependencies: [{ Project_ID: 'PRJ-1', Predecessor_ID: 'TSK-1', Successor_ID: 'TSK-2' }] });
  assert.match(taskWithDependency.error.message, /Progress Log or schedule dependency history/);
  assert.equal(taskWithDependency.deleted, 0);

  const safeTask = invoke({ type: 'activity', record: task, tasks: [task] });
  assert.equal(safeTask.result.success, true);
  assert.equal(safeTask.deleted, 1);
  assert.equal(safeTask.rollups, 1);
});


test('Gantt tick labels preserve the local calendar date in positive UTC offsets', () => {
  const format = sourceFunction(html, 'formatGanttDateLabel_');
  const localMidnight = {
    getFullYear: () => 2026,
    getMonth: () => 0,
    getDate: () => 1,
    // In a positive UTC offset, local midnight can serialize to the prior UTC date.
    toISOString: () => '2025-12-31T16:00:00.000Z'
  };
  assert.equal(format(localMidnight), '2026-01-01');
  assert.equal(format(null), '');
});


test('WBS schedule date and duration guards run before Module, Activity, Task and Gantt writes', () => {
  for (const name of ['apiSaveMainWbsLocked_', 'apiSaveSubWbsLocked_', 'apiSaveActivityLocked_']) {
    const body = extractFunction(code, name);
    const dateGuard = body.indexOf('validateScheduleDatePair_(');
    const firstWrite = Math.min(
      ...['updateRecordById_(', 'insertRecord_('].map(token => {
        const index = body.indexOf(token);
        return index < 0 ? Number.MAX_SAFE_INTEGER : index;
      })
    );
    assert.ok(dateGuard >= 0 && dateGuard < firstWrite, name + ' must validate schedule dates before persistence');
  }
  const quickUpdate = extractFunction(code, 'apiQuickUpdateGanttActivityLocked_');
  assert.ok(quickUpdate.indexOf('validateScheduleDatePair_(') < quickUpdate.indexOf('updateRecordById_('));
  const preflight = extractFunction(code, 'buildDatabaseImportPreflight_');
  assert.match(preflight, /DATE_RANGE_ORDER_INVALID/);
  assert.match(preflight, /NEGATIVE_DURATION/);
});


test('WBS weight baseline capture reports uncertain persistence and secondary audit failure', () => {
  const capture = sourceFunction(code, 'captureApprovedWbsWeightBaselineRevision_', {
    apiCreateProjectBaselineLocked_: () => { throw new Error('Baseline insert outcome unknown'); },
    writeAuditLog_: () => { throw new Error('Secondary audit unavailable'); }
  });
  const result = capture({}, 'PRJ-1', 'Task', 'TSK-1', { Activity_Weight: 20 }, { Activity_Weight: 30 }, 'approved');
  assert.equal(result.success, false);
  assert.equal(result.uncertain, true);
  assert.equal(result.auditUncertain, true);
  assert.match(result.error, /Baseline insert outcome unknown/);
});

test('Project progress policy baseline failure is returned as uncertain and is not silently retried', () => {
  const update = extractFunction(code, 'apiUpdateProjectLocked_');
  assert.match(update, /baselineCapture\.uncertain = true/);
  assert.match(update, /PROGRESS_POLICY_BASELINE_CAPTURE_FAILED/);
  assert.match(update, /baselineCapture\.auditUncertain = true/);
  assert.match(update, /return \{\s*success: true,[\s\S]*?baselineCapture: baselineCapture/);
  assert.match(extractFunction(code, 'captureApprovedWbsWeightBaselineRevision_'), /WBS_WEIGHT_BASELINE_CAPTURE_FAILED/);
});


test('persisted roll-up excludes direct Module Task orphans in manual and technical weighting modes', () => {
  const run = (basis) => {
    const manual = basis === 'MANUAL_WBS_WEIGHT';
    const project = { Project_ID: 'PRJ-STRICT', Progress_Method: manual ? 'Manually Approved WBS Weights' : 'Approved Activity Weights', Rollup_Weight_Basis: basis };
    const modules = [
      { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-STRICT', Is_Archived: 'FALSE', WBS_Weight: 60, Status: 'In Progress' },
      { Main_WBS_ID: 'MOD-2', Project_ID: 'PRJ-STRICT', Is_Archived: 'FALSE', WBS_Weight: 40, Planned_Progress: 0, Actual_Progress: 10, Status: 'In Progress' }
    ];
    const activities = [{ Sub_WBS_ID: 'ACT-1', Project_ID: 'PRJ-STRICT', Parent_Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE',
      WBS_Weight: 100, Planned_Progress: 0, Actual_Progress: 0, Status: 'In Progress' }];
    const tasks = [
      { Activity_ID: 'TSK-NESTED', Project_ID: 'PRJ-STRICT', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: 'ACT-1', Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 0, Actual_Progress: 40, Status: 'In Progress' },
      { Activity_ID: 'TSK-DIRECT-QTY', Project_ID: 'PRJ-STRICT', Main_WBS_ID: 'MOD-1', Sub_WBS_ID: '', Is_Archived: 'FALSE', Activity_Weight: 30, Planned_Progress: 0, Actual_Progress: 20, Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 100, Actual_Quantity: 80, Unit_Of_Measure: 'm', Status: 'In Progress' },
      { Activity_ID: 'TSK-DIRECT-2', Project_ID: 'PRJ-STRICT', Main_WBS_ID: 'MOD-2', Sub_WBS_ID: '', Is_Archived: 'FALSE', Activity_Weight: 100, Planned_Progress: 0, Actual_Progress: 10, Status: 'In Progress' }
    ];
    const tables = { Projects: [project], Main_WBS: modules, Sub_WBS: activities, Activities: tasks, Dependencies: [] };
    const rollup = sourceFunction(database, 'recalculateProjectProgressEngine_', {
      DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
      findRecordRowById_: tab => tab === 'Projects' ? project : null,
      getTableRecords_: tab => tables[tab] || [],
      deriveWbsRollupStatus_: (items, previous) => items.some(item => item.Status === 'In Progress') ? 'In Progress' : previous,
      deriveEmptyWbsParentStatus_: previous => previous || 'Not Started',
      batchUpdateRecordsById_: (tab, idCol, updates) => (tables[tab] || []).forEach(row => {
        const update = updates.find(item => String(item.id) === String(row[idCol]));
        if (update) Object.assign(row, update.updates);
      }),
      updateRecordById_: (tab, idCol, id, patch) => {
        const row = (tables[tab] || []).find(item => String(item[idCol]) === String(id));
        Object.assign(row, patch);
        return { updated: row };
      },
      getNowTimestamp_: () => '2026-12-20T00:00:00Z'
    });
    const result = rollup('PRJ-STRICT');
    assert.equal(modules[0].Actual_Progress, 40);
    assert.equal(modules[1].Actual_Progress, 10);
    assert.equal(result.overallActual, 28);
    assert.equal(result.orphanTaskCount, 2);
  };
  run('MANUAL_WBS_WEIGHT');
  run('TECHNICAL_WBS_WEIGHT');
});test('WBS save endpoints reject explicitly submitted planned or actual progress outside 0 to 100', () => {
  const validate = sourceFunction(code, 'assertProgressPercentInput_');
  assert.doesNotThrow(() => validate({ Planned_Progress: 0, Actual_Progress: 100 }));
  assert.doesNotThrow(() => validate({ Planned_Progress: '', Actual_Progress: '' }));
  assert.throws(() => validate({ Planned_Progress: -0.01 }), /Planned_Progress must be a finite number between 0 and 100/);
  assert.throws(() => validate({ Actual_Progress: 100.01 }), /Actual_Progress must be a finite number between 0 and 100/);
  assert.throws(() => validate({ Planned_Progress: 'not-a-number' }), /Planned_Progress must be a finite number between 0 and 100/);
  for (const name of ['apiSaveMainWbsLocked_', 'apiSaveSubWbsLocked_', 'apiSaveActivityLocked_']) {
    assert.match(extractFunction(code, name), /assertProgressPercentInput_\(/);
  }
});


test('effective Task progress distinguishes legacy completion, measured quantity and approved binary milestones', () => {
  const approvedEvidence = new Set(['TSK-MILESTONE-APPROVED']);
  const effective = sourceFunction(database, 'getEffectiveTaskActualProgress_', {
    hasApprovedProgressEvidenceForTask_: task => approvedEvidence.has(String(task.Activity_ID || ''))
  });
  assert.equal(effective({ Activity_ID: 'TSK-LEGACY', Actual_Progress: 0, Status: 'Completed' }, 'Approved Activity Weights'), 100);
  assert.equal(effective({ Activity_ID: 'TSK-QTY', Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 200, Actual_Quantity: 50, Unit_Of_Measure: 'm', Actual_Progress: 10 }, 'Approved Activity Weights'), 25);
  assert.throws(() => effective({ Activity_ID: 'TSK-MILESTONE-PENDING', Progress_Measurement_Method: 'MILESTONE_BINARY', Actual_Progress: 100 }, 'Approved Activity Weights'), /supporting evidence has been approved/);
  assert.equal(effective({ Activity_ID: 'TSK-MILESTONE-APPROVED', Progress_Measurement_Method: 'MILESTONE_BINARY', Actual_Progress: 100 }, 'Approved Activity Weights'), 100);
  assert.equal(effective({ Activity_ID: 'TSK-MANUAL', Progress_Measurement_Method: 'MANUAL_PERCENT', Actual_Progress: 37.5 }, 'Approved Activity Weights'), 37.5);
});

// WP-SI05 governance alignment: save-time Approval_Status is server-forced to Submitted.


test('WBS Module, Activity and Task forms use consistent labels, sections and modal sizing', () => {
  const forms = [
    { id: 'main-wbs-form', title: 'Module details', submit: 'handleSaveMainWbs(event)', label: "'mwbs-name':'Module name'" },
    { id: 'sub-wbs-form', title: 'Activity details', submit: 'handleSaveSubWbs(event)', label: "'swbs-parent':'Parent module'" },
    { id: 'activity-form', title: 'Task details & schedule', submit: 'handleSaveActivity(event)', label: "'act-main-wbs':'Parent module'" }
  ];
  for (const form of forms) {
    assert.match(html, new RegExp('id="' + form.id + '"'));
    assert.ok(html.includes(form.title));
    assert.ok(html.includes(form.submit));
    assert.ok(html.includes(form.label));
  }
  const sizeMap = extractFunction(html, 'enableProjectFormModal_');
  assert.match(sizeMap, /'main-wbs-form': 'standard'/);
  assert.match(sizeMap, /'sub-wbs-form': 'standard'/);
  assert.match(sizeMap, /'activity-form': 'standard'/);
  const standardizer = extractFunction(html, 'standardizeWbsProjectForm_');
  assert.match(standardizer, /form\.querySelectorAll\('textarea'\)/);
  assert.match(standardizer, /field\.classList\.add\('pmo-multiline-control'\)/);
  assert.match(standardizer, /--pmo-multiline-rows/);
  assert.match(standardizer, /form\.insertBefore\(wrapper, node\)/);
  assert.doesNotMatch(standardizer, /form\.replaceChild\(wrapper, node\)/);
  assert.match(html, /Progress & actual execution/);
  assert.match(html, /Baseline & forecast schedule/);
  assert.match(html, /Progress, status & actual dates/);
  assert.match(html, /progressPanel\.classList\.add\('wbs-progress-panel'\)/);
  assert.match(html, /progressPanel\.insertBefore\(heading, progressPanel\.firstChild\)/);
  assert.match(html, /\.wbs-progress-panel > label input/);
  assert.match(html, /\.wbs-progress-panel > label select/);
  assert.match(html, /\.wbs-progress-panel > label textarea/);
});


test('operational project forms use consistent sections, labels and responsive modal sizing', () => {
  const standardizer = extractFunction(html, 'standardizeOperationalProjectForm_');
  const modal = extractFunction(html, 'enableProjectFormModal_');
  assert.match(modal, /standardizeOperationalProjectForm_\(formId\)/);
  for (const id of ['controls-registry-form', 'p8-log-form', 'p8-wk-form', 'wl-form']) {
    assert.match(standardizer, new RegExp("'" + id + "'"));
  }
  for (const section of [
    'Log details', 'Work scope', 'Progress measurement', 'Work accomplished', 'Evidence reference', 'Correction reference',
    'Reporting details', 'Progress snapshot', 'Weekly performance', 'Risks, actions & management support',
    'Team member', 'Project assignment', 'Assignment period', 'Responsibilities & notes',
    'Record details', 'Dates & schedule', 'Assessment & status', 'Ownership', 'Supporting information'
  ]) assert.ok(standardizer.includes(section), 'Missing operational form section: ' + section);
  assert.match(standardizer, /form\.classList\.add\('wbs-standard-form'/);
  assert.match(standardizer, /node\.classList\.add\('wbs-field', 'min-w-0'\)/);
  assert.match(standardizer, /node\.classList\.add\('sm:col-span-2'\)/);
  assert.match(standardizer, /node\.querySelectorAll\('input, select, textarea'\)/);
  assert.match(standardizer, /node\.classList\.add\('wbs-form-actions'\)/);
  for (const key of ['Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository', 'Approvals']) {
    assert.ok(html.includes("'" + key + "': {"), 'Missing registry form schema: ' + key);
  }
  assert.match(html, /id="p8-log-form" onsubmit="submitDailyLogForm\(event\)/);
  const dailyLogStart = html.indexOf('<form id="p8-log-form"');
  const dailyLogEnd = html.indexOf('</form>', dailyLogStart);
  const dailyLogForm = html.slice(dailyLogStart, dailyLogEnd + 7);
  assert.match(dailyLogForm, /id="p8-log-date"/);
  assert.match(dailyLogForm, /id="p8-log-by"/);
  assert.match(dailyLogForm, /id="p8-log-main"/);
  assert.match(dailyLogForm, /id="p8-log-sub"/);
  assert.match(dailyLogForm, /id="p8-log-act"/);
  assert.match(dailyLogForm, /id="p8-log-qty"/);
  assert.match(dailyLogForm, /id="p8-log-pct"/);
  assert.match(dailyLogForm, /<textarea id="p8-log-notes"/);
  assert.match(dailyLogForm, /id="p8-log-evidence"/);
  assert.match(dailyLogForm, /id="p8-log-correction-of"/);
  assert.match(dailyLogForm, /id="btn-save-p8-log"/);
  assert.match(standardizer, /node\.id === 'p8-log-scope-note'/);
  assert.match(standardizer, /else if \(formId === 'p8-log-form'\) node\.remove\(\)/);
  assert.match(html, /\.wbs-standard-form \.wbs-scope-note/);
  assert.match(html, /id="p8-wk-form" onsubmit="submitWeeklyReportForm\(event\)/);
  assert.match(html, /id="wl-form" onsubmit="submitWorkloadForm\(event\)/);
  assert.match(html, /\(REGISTRY_SCHEMAS\[APP_STATE\.registryState\.key\]\?\.singular \|\| 'Record'\) \+ ' Details'/);
  const sizes = extractFunction(html, 'enableProjectFormModal_');
  assert.match(sizes, /'controls-registry-form': 'standard'/);
  assert.match(sizes, /'p8-log-form': 'standard'/);
  assert.match(sizes, /'p8-wk-form': 'wide'/);
  assert.match(sizes, /'wl-form': 'wide'/);
});


test('project-control narrative fields render as multiline controls without changing field contracts', () => {
  const standardizer = extractFunction(html, 'standardizeOperationalProjectForm_');
  const schemas = html.slice(html.indexOf('const REGISTRY_SCHEMAS ='), html.indexOf('function isConfirmedProjectControlRegistryResponse_'));
  const multilineFields = [
    'Description', 'Remarks', 'Deliverable_Description', 'Required_Documents', 'Pending_Requirements',
    'Risk_Description', 'Risk_Cause', 'Potential_Impact', 'Mitigation_Plan', 'Contingency_Plan',
    'Issue_Description', 'Impact', 'Course_Of_Action', 'Corrective_Action',
    'Approval_Description'
  ];
  multilineFields.forEach(name => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(schemas, new RegExp("name: '" + escaped + "'[^\\n]*type: 'textarea'"), name + ' must be configured as a textarea');
  });
  assert.match(schemas, /name: 'Description', label: 'Description', type: 'textarea', rows: 4/);
  const renderer = extractFunction(html, 'renderControlsRegistryShell');
  assert.match(renderer, /f\.type === 'textarea'/);
  assert.match(renderer, /<textarea id="reg-f-/);
  assert.match(renderer, /pmo-multiline-control/);
  assert.match(renderer, /--pmo-multiline-rows/);
  assert.match(html, /\.pmo-multiline-control[\s\S]*?height:\s*auto !important/);
  assert.match(standardizer, /field\.tagName === 'TEXTAREA'/);
  assert.match(standardizer, /field\.classList\.add\('pmo-multiline-control'\)/);
  const submit = extractFunction(html, 'submitControlsRegistryForm');
  assert.match(submit, /payload\[f\.name\] = el\.value/);
  assert.match(html, /<textarea id="p8-wk-(acc|ongoing|pending|issues|mit|next|support|remarks)"/);
  assert.match(html, /<textarea id="wl-(main-scope|sub-scope|remarks)"/);
  assert.match(html, /<textarea id="mwbs-remarks"/);
  assert.match(html, /<textarea id="p-desc" rows="3"[^>]*pmo-multiline-control/);
  assert.match(html, /<textarea id="p-remarks" rows="2"[^>]*pmo-multiline-control/);
  assert.match(html, /<textarea id="p8-log-notes"/);
  const weeklySubmit = extractFunction(html, 'submitWeeklyReportForm');
  const workloadSubmit = extractFunction(html, 'submitWorkloadForm');
  ['p8-wk-acc', 'p8-wk-ongoing', 'p8-wk-pending', 'p8-wk-issues', 'p8-wk-mit', 'p8-wk-next', 'p8-wk-support', 'p8-wk-remarks']
    .forEach(id => assert.ok(weeklySubmit.includes("getElementById('" + id + "').value"), id + ' must retain its payload mapping'));
  ['wl-main-scope', 'wl-sub-scope', 'wl-remarks']
    .forEach(id => assert.ok(workloadSubmit.includes("getElementById('" + id + "').value"), id + ' must retain its payload mapping'));
});


test('childless Module progress API is locked, validates active hierarchy and measurement method', () => {
  const api = extractFunction(code, 'apiUpdateChildlessModuleProgress');
  assert.match(api, /withWbsExecutionMutationLock_/);
  assert.match(api, /assertPrivilegedWbsRole_\(pid, 'edit'\)/);
  assert.match(api, /validateTaskParentChain_/);
  assert.match(api, /moduleOrphanTasks\.length/);
  assert.match(api, /if \(activeActivities\.length\)/);
  assert.match(api, /PMS_PROGRESS_MEASUREMENT_METHODS_\.QUANTITY/);
  assert.match(api, /requireEvidence: method === PMS_PROGRESS_MEASUREMENT_METHODS_\.MANUAL/);
  assert.match(api, /writeAuditLog_/);
  assert.match(api, /recalculateProjectProgressEngine_\(pid\)/);
});

test('childless Module contributes its own effective progress to both persisted roll-up modes', () => {
  const engine = extractFunction(database, 'recalculateProjectProgressEngine_');
  assert.match(engine, /getEffectiveExecutionProgress_\(main, 'MODULE', method\)/);
  assert.match(engine, /hasChildren \? earned : childlessActual\.progress/);
  assert.match(engine, /ownProgress\.progress\.toFixed\(2\)/);
  const summary = extractFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_');
  assert.match(summary, /isChildlessModule/);
  assert.match(summary, /actualEarned \+= mainWeight \* childlessModuleProgress\.progress/);
  assert.match(summary, /moduleActual = isChildlessModule \? childlessModuleProgress\.progress/);
});


test('Gantt is monitoring-only for progress; Project Progress owns the WBS editor', () => {
  assert.doesNotMatch(html, /id="btn-gantt-update-progress"/);
  assert.doesNotMatch(html, /id="gantt-progress-panel"/);
  assert.match(html, /function getProjectProgressTargets_\(/);
  assert.match(html, /id="p8-progress-target-select"/);
  assert.match(html, /getProjectProgressTargets_\(\)\.filter\(item=>item\.editable\)/);
  assert.match(html, /id="p8-progress-fields"/);
  assert.match(html, /enableProjectFormModal_\('p8-progress-form', 'Update WBS Progress'/);
  assert.match(html, /apiUpdateChildlessModuleProgress\(pid,id,payload\)/);
  assert.match(html, /apiUpdateLeafActivityProgress\(pid,id,payload\)/);
  assert.match(html, /apiQuickUpdateGanttActivity\(id,payload\)/);
  assert.match(html, /Progress is derived from active child Activities/);
  assert.match(html, /Progress is derived from active Tasks/);
  assert.doesNotMatch(html, /openGanttLeafActivityQuickEdit/);
});


test('childless Module update enforces edit authorization, active-child eligibility and manual evidence', () => {
  const makeApi = (module, hierarchy) => {
    const writes = [];
    const audits = [];
    const api = sourceFunction(code, 'apiUpdateChildlessModuleProgress', {
      DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
      withWbsExecutionMutationLock_: callback => callback(),
      assertPrivilegedWbsRole_: () => ({ email: 'pm@example.test' }),
      findRecordRowById_: () => module,
      assertRecordProjectOwnership_: () => true,
      isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
      validateTaskParentChain_: () => Object.assign({
        activeMainById: { 'MOD-1': module }, activeSubRows: [], 
      }, hierarchy || {}),
      getTableRecords_: () => [],
      getNowTimestamp_: () => '2026-12-22T00:00:00Z',
      updateRecordById_: (table, key, id, patch) => {
        const previous = Object.assign({}, module);
        Object.assign(module, patch);
        writes.push(patch);
        return { previous, updated: Object.assign({}, module) };
      },
      writeAuditLog_: (...args) => audits.push(args),
      recalculateProjectProgressEngine_: () => ({ projectId: 'PRJ-1', overallActual: module.Actual_Progress })
    });
    return { api, writes, audits };
  };
  const childless = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE', Actual_Progress: 20, Planned_Progress: 10 };
  const editable = makeApi(childless);
  const saved = editable.api('PRJ-1', 'MOD-1', { Actual_Progress: 45, Planned_Progress: 30, Remarks: 'Verified field progress' });
  assert.equal(saved.success, true);
  assert.equal(saved.module.Actual_Progress, 45);
  assert.equal(saved.rollupSummary.overallActual, 45);
  assert.equal(editable.writes.length, 1);
  assert.ok(editable.audits.some(entry => entry[1] === 'UPDATE_CHILDLESS_MODULE_PROGRESS'));

  const withActivity = makeApi({ Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' }, {
    activeSubRows: [{ Sub_WBS_ID: 'ACT-1', Parent_Main_WBS_ID: 'MOD-1' }]
  });
  assert.throws(() => withActivity.api('PRJ-1', 'MOD-1', { Actual_Progress: 50 }), /active child Activities/);
  assert.equal(withActivity.writes.length, 0);

  const withOrphanTask = makeApi({ Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE' }, {
    orphanTasks: [{ Activity_ID: 'TSK-1', Main_WBS_ID: 'MOD-1', Orphan_Reason: 'MISSING_ACTIVITY_PARENT' }]
  });
  assert.throws(() => withOrphanTask.api('PRJ-1', 'MOD-1', { Actual_Progress: 50 }), /invalid Activity parent references/);
  assert.equal(withOrphanTask.writes.length, 0);

  const manual = makeApi({ Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE',
    Progress_Measurement_Method: 'MANUAL_PERCENT', Actual_Progress: 0 });
  assert.throws(() => manual.api('PRJ-1', 'MOD-1', { Actual_Progress: 50 }), /evidence reference or notes/i);
  assert.equal(manual.writes.length, 0);
});

test('childless Module stored progress is preserved in manual and technical Project roll-ups', () => {
  ['MANUAL_WBS_WEIGHT', 'TECHNICAL_WBS_WEIGHT'].forEach(basis => {
    const project = { Project_ID: 'PRJ-1', Progress_Method: basis === 'MANUAL_WBS_WEIGHT'
      ? 'Manually Approved WBS Weights' : 'Approved Activity Weights', Rollup_Weight_Basis: basis };
    const module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: 'FALSE',
      WBS_Weight: 100, Planned_Progress: 30, Actual_Progress: 45, Status: 'In Progress' };
    const tables = { Main_WBS: [module], Sub_WBS: [], Activities: [] };
    const engine = sourceFunction(database, 'recalculateProjectProgressEngine_', {
      DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies' } },
      PMS_PROGRESS_ROLLUP_BASES_: { LEGACY: 'LEGACY_COMPATIBILITY', TECHNICAL: 'TECHNICAL_WBS_WEIGHT', MANUAL: 'MANUAL_WBS_WEIGHT' },
      findRecordRowById_: () => project,
      getTableRecords_: tab => tables[tab] || [],
      getProjectRollupWeightBasis_: () => basis,
      getProjectRollupWeight_: item => Number(item.WBS_Weight),
      validateTaskParentChain_: () => ({
        activeMainRows: [module], activeSubRows: [], activeMainById: { 'MOD-1': module },
        activeSubById: {}, validTasks: [], tasksBySubId: {}, orphanTasks: [], orphanTaskIds: []
      }),
      batchUpdateRecordsById_: (tab, key, updates) => (tables[tab] || []).forEach(row => {
        const patch = updates.find(item => String(item.id) === String(row[key]));
        if (patch) Object.assign(row, patch.updates);
      }),
      updateRecordById_: (tab, key, id, patch) => { Object.assign(project, patch); return { updated: project }; },
      getNowTimestamp_: () => '2026-12-22T00:00:00Z'
    });
    const result = engine('PRJ-1');
    assert.equal(module.Actual_Progress, 45, basis);
    assert.equal(module.Planned_Progress, 30, basis);
    assert.equal(result.overallActual, 45, basis);
    assert.equal(result.overallPlanned, 30, basis);
  });
});

test('Gantt progress summary reports a childless Module own progress without synthetic children', () => {
  const summarize = sourceFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_');
  const projection = {
    method: 'Approved Activity Weights', rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT',
    mainWeightById: { 'MOD-1': 100 }, subWeightById: {}, subProgressById: {},
    activityWeightById: {}, activityProgressById: {}, tasksBySubId: {},
    orphanTasks: []
  };
  const result = summarize({ Project_ID: 'PRJ-1' },
    [{ Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Actual_Progress: 45, Planned_Progress: 30, WBS_Weight: 100 }],
    [], [], projection);
  assert.equal(result.available, true);
  assert.equal(result.overallActual, 45);
  assert.equal(result.overallPlanned, 30);
  assert.equal(result.modules['MOD-1'].actual, 45);
});

test('WBS hierarchy display levels map to the correct collapsed parent states', () => {
  const appState = {
    wbsHierarchyDisplayLevel: '3',
    collapsedMainIds: {},
    collapsedSubIds: {},
    wbsData: {
      mainWbs: [{ Main_WBS_ID: 'MOD-1' }, { Main_WBS_ID: 'MOD-2' }],
      subWbs: [{ Sub_WBS_ID: 'ACT-1' }, { Sub_WBS_ID: 'ACT-2' }]
    }
  };
  const fn = sourceFunction(html, 'applyWbsHierarchyDisplayLevel_', {
    APP_STATE: appState,
    document: { getElementById: () => null }
  });

  fn('1');
  assert.equal(appState.wbsHierarchyDisplayLevel, '1');
  assert.deepEqual(appState.collapsedMainIds, { 'MOD-1': true, 'MOD-2': true });
  assert.deepEqual(appState.collapsedSubIds, { 'ACT-1': true, 'ACT-2': true });

  fn('2');
  assert.deepEqual(appState.collapsedMainIds, { 'MOD-1': false, 'MOD-2': false });
  assert.deepEqual(appState.collapsedSubIds, { 'ACT-1': true, 'ACT-2': true });

  fn('3');
  assert.deepEqual(appState.collapsedMainIds, { 'MOD-1': false, 'MOD-2': false });
  assert.deepEqual(appState.collapsedSubIds, { 'ACT-1': false, 'ACT-2': false });

  fn('custom');
  assert.equal(appState.wbsHierarchyDisplayLevel, 'custom');
  assert.match(html, /Level 1 — Modules/);
  assert.match(html, /Level 2 — Modules \+ Activities/);
  assert.match(html, /Level 3 — All Tasks/);
  assert.match(html, /Custom — Individual rows/);
  assert.match(html, /syncWbsHierarchyDisplayLevelToCustom_/);
});

test('Gantt weighting and baseline controls use balanced responsive cards and retain control contracts', () => {
  const skeleton = extractFunction(html, 'renderGanttWorkspaceSkeleton');
  assert.match(skeleton, /id="gantt-admin-controls"[^>]*grid grid-cols-1 xl:grid-cols-2/);
  assert.match(skeleton, /id="gantt-rollup-controls"[^>]*rounded-xl border border-slate-200 bg-white p-4/);
  assert.match(skeleton, /id="gantt-baseline-controls"[^>]*rounded-xl border border-slate-200 bg-white p-4/);
  assert.match(skeleton, /for="gantt-weight-method"/);
  assert.match(skeleton, /for="gantt-baseline-select"/);
  assert.match(skeleton, /onchange="onBaselineSelectChange\(this\.value\)"/);
  assert.match(skeleton, /onclick="runWeightedProgressRollup\(\)"/);
  assert.match(skeleton, /onclick="promptCreateBaseline\(\)"/);
  assert.match(skeleton, /id="gantt-capture-baseline-btn"/);
  const loader = extractFunction(html, 'loadGanttAndBaselines');
  assert.match(skeleton, /id="gantt-rollup-controls"[^>]*class="hidden/);
  assert.match(loader, /rollupControls\.classList\.toggle\('hidden', !canApprove\)/);
  assert.match(loader, /methodSel\.disabled = !canApprove/);
  assert.match(loader, /recalculateButton\.disabled = !canApprove/);
  assert.match(loader, /captureBaselineButton\.classList\.toggle\('hidden', !canApprove\)/);
  const baselineCard = skeleton.slice(skeleton.indexOf('id="gantt-baseline-controls"'), skeleton.indexOf('<!-- Rollup Summary Strip'));
  assert.ok(baselineCard.length > 0, 'Baseline comparison card must be present');
  assert.doesNotMatch(baselineCard, /class="[^"]*hidden/);
});

test('WBS numbering follows ordered Module, Activity and Task hierarchy without changing record IDs', () => {
  const build = sourceFunction(html, 'buildWbsNumberingMaps_');
  const result = build(
    [{ Main_WBS_ID: 'M1' }, { Main_WBS_ID: 'M2' }],
    [{ Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1' }, { Sub_WBS_ID: 'A2', Parent_Main_WBS_ID: 'M1' }],
    [
      { Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1' },
      { Activity_ID: 'T2', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1' },
      { Activity_ID: 'T3', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A2' }
    ]
  );
  assert.equal(result.moduleNumbers.get('M1'), '1.0');
  assert.equal(result.moduleNumbers.get('M2'), '2.0');
  assert.equal(result.activityNumbers.get('A1'), '1.1');
  assert.equal(result.activityNumbers.get('A2'), '1.2');
  assert.equal(result.taskNumbers.has('D1'), false);
  assert.equal(result.taskNumbers.get('T1'), '1.1.1');
  assert.equal(result.taskNumbers.get('T2'), '1.1.2');
  assert.equal(result.taskNumbers.get('T3'), '1.2.1');
  assert.match(html, /<th class="py-2 px-3">WBS No\.<\/th>/);
  const wbsHeader = html.slice(html.indexOf('<th class="py-2 px-3">WBS No.'), html.indexOf('<tbody id="wbs-tree-tbody"'));
  assert.doesNotMatch(wbsHeader, /Record ID/);
  assert.ok(html.includes('toggleMainWbsCollapse(${safeJsArg_(m.Main_WBS_ID)})'));
  assert.match(html, /title="WBS reference"/);
  const gantt = extractFunction(html, 'renderInteractiveGantt');
  assert.doesNotMatch(gantt, /activitiesByMain|directActivitiesByMain|direct Module Task/);
  assert.match(gantt, /activitiesBySub/);
});

test('Gantt uses name-first labels and an accessible adjustable WBS column', () => {
  const skeleton = extractFunction(html, 'renderInteractiveGantt');
  assert.match(html, /ganttNameColumnWidth: 288/);
  assert.match(html, /function applyGanttNameColumnWidth_\(/);
  assert.match(html, /Math\.max\(220, Math\.min\(560/);
  assert.match(html, /function startGanttNameColumnResize_\(/);
  assert.match(html, /pointermove/);
  assert.match(html, /function adjustGanttNameColumnWidth_\(/);
  assert.match(skeleton, /gantt-name-column[\s\S]*?WBS \/ Task/);
  assert.match(skeleton, /role="separator"/);
  assert.match(skeleton, /onpointerdown="startGanttNameColumnResize_\(event\)"/);
  assert.match(skeleton, /onkeydown="adjustGanttNameColumnWidth_\(event\)"/);
  assert.match(skeleton, /title="\$\{escapeHtmlSafe_\(r\.label\)\} \(ID: \$\{escapeHtmlSafe_\(r\.id\)\}\)"/);
  assert.doesNotMatch(skeleton, /font-mono text-\[10px\][\s\S]*?escapeHtmlSafe_\(r\.id\)/);
  assert.doesNotMatch(skeleton, /Progress from Tasks|Update progress in Project Progress|Progress updates are managed in Project Progress|Progress calculated from Tasks/);
});


test('strict four-level hierarchy is enforced by Task UI, mutation APIs, logs, imports and restore', () => {
  const taskForm = html.match(/<select id="act-sub-wbs"[\s\S]*?<\/select>/);
  assert.ok(taskForm, 'Task parent Activity selector must exist');
  assert.match(taskForm[0], /required/);
  assert.match(taskForm[0], /Parent activity/i);
  assert.doesNotMatch(taskForm[0], /optional|Module only/i);

  const saveTask = extractFunction(code, 'apiSaveActivityLocked_');
  assert.match(saveTask, /if \(!payload\.Sub_WBS_ID\)/);
  assert.match(saveTask, /Task parent Activity/);
  assert.match(saveTask, /activityParentModuleId/);

  const quickUpdate = extractFunction(code, 'apiQuickUpdateGanttActivityLocked_');
  assert.match(quickUpdate, /if \(!parentSubId\)/);
  const restore = extractFunction(code, 'apiSetWbsRecordArchivedLocked_');
  assert.match(restore, /if \(!parentSubId\)/);

  const progressLog = extractFunction(code, 'apiSaveProgressLogLocked_');
  assert.match(progressLog, /!payload\.Sub_WBS_ID && !payload\.Activity_ID/);
  assert.match(progressLog, /if \(!activitySubWbsId\)/);

  const importPreflight = extractFunction(code, 'buildDatabaseImportPreflight_');
  assert.match(importPreflight, /MISSING_TASK_ACTIVITY/);

  const numbering = extractFunction(html, 'buildWbsNumberingMaps_');
  assert.doesNotMatch(numbering, /directTasksByMain|\.0\.\'/);
  const tree = extractFunction(html, 'renderWbsTree');
  assert.doesNotMatch(tree, /directTasksByMain|directActivitiesByMain|Module only/);
  const overviewReport = extractFunction(html, 'generateProjectOverviewReport_');
  assert.doesNotMatch(overviewReport, /Direct Task/);
  assert.match(overviewReport, /Hierarchy Integrity Exceptions/);
});


// The shared dialog header supplies the title; the WBS message body must not duplicate it.
test('WBS deletion-blocked diagnostics omit the redundant notification heading', () => {
  assert.match(html, /const diagnosticMarker = 'WBS_DELETE_BLOCKED'/);
  assert.match(html, /alert\(diagnosticText\.trim\(\)\)/);
  assert.ok(!html.includes("alert('SYSTEM NOTIFICATION"));
  assert.doesNotMatch(html, /indexOf\\('WBS_DELETE_BLOCKED\\\\\\\\n'\\)/);
});
