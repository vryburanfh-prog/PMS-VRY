'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ClientPresentation.gs'), 'utf8')].join('\n');
const database = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProgressMeasurement.gs'), 'utf8');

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

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({ isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()) }, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  if (source === code) {
    if (typeof sandbox.stripInternalSheetRowIndex_ !== 'function') {
      new vm.Script(extractFunction(code, 'stripInternalSheetRowIndex_')).runInContext(sandbox);
    }
    ['validateScheduleDateValue_', 'validateScheduleDatePair_', 'validateNonNegativeScheduleDuration_'].forEach(function(helper) {
      if (typeof sandbox[helper] !== 'function') new vm.Script(extractFunction(code, helper)).runInContext(sandbox);
    });
  }
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const normalize = loadFunction(database, 'normalizeProgressMethod_', {});
const effectiveProgress = loadFunction(database, 'getEffectiveTaskActualProgress_', { normalizeProgressMethod_: normalize });
const weightBasis = loadFunction(database, 'getEffectiveProgressWeightBasis_', { normalizeProgressMethod_: normalize });
const validateParents = loadFunction(database, 'validateTaskParentChain_', {});
const getWbsWeight = loadFunction(database, 'getWbsProgressWeight_', { getEffectiveProgressWeightBasis_: weightBasis });
const buildProjection = loadFunction(database, 'buildProjectWbsProgressProjection_', {
  normalizeProgressMethod_: normalize,
  validateTaskParentChain_: validateParents,
  getWbsProgressWeight_: getWbsWeight,
  getEffectiveProgressWeightBasis_: weightBasis,
  getEffectiveTaskActualProgress_: effectiveProgress
});

function fixture() {
  const project = { Project_ID: 'P1', Progress_Method: 'Approved Activity Weights' };
  const mainWbs = [
    { Project_ID: 'P1', Main_WBS_ID: 'M1', WBS_Weight: 0, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Main_WBS_ID: 'M2', WBS_Weight: 0, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Main_WBS_ID: 'M3', WBS_Weight: 100, Is_Archived: 'TRUE' },
    { Project_ID: 'P2', Main_WBS_ID: 'M4', WBS_Weight: 100, Is_Archived: 'FALSE' }
  ];
  const subWbs = [
    { Project_ID: 'P1', Sub_WBS_ID: 'S1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 0, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Sub_WBS_ID: 'S2', Parent_Main_WBS_ID: 'M1', WBS_Weight: 30, Is_Archived: 'TRUE' },
    { Project_ID: 'P1', Sub_WBS_ID: 'S3', Parent_Main_WBS_ID: 'M3', WBS_Weight: 20, Is_Archived: 'FALSE' },
    { Project_ID: 'P2', Sub_WBS_ID: 'S4', Parent_Main_WBS_ID: 'M4', WBS_Weight: 20, Is_Archived: 'FALSE' }
  ];
  const activities = [
    { Project_ID: 'P1', Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'S1', Activity_Weight: 0, Actual_Progress: 20, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T2', Main_WBS_ID: 'M1', Sub_WBS_ID: '', Activity_Weight: 0, Actual_Progress: 40, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T3', Main_WBS_ID: 'M1', Sub_WBS_ID: 'S-MISSING', Activity_Weight: 100, Actual_Progress: 50, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T4', Main_WBS_ID: 'M1', Sub_WBS_ID: 'S2', Activity_Weight: 100, Actual_Progress: 60, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T5', Main_WBS_ID: 'M3', Sub_WBS_ID: '', Activity_Weight: 100, Actual_Progress: 70, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T6', Main_WBS_ID: '', Sub_WBS_ID: 'S1', Activity_Weight: 100, Actual_Progress: 80, Is_Archived: 'FALSE' },
    { Project_ID: 'P1', Activity_ID: 'T7', Main_WBS_ID: 'M1', Sub_WBS_ID: '', Activity_Weight: 100, Actual_Progress: 90, Is_Archived: 'TRUE' },
    { Project_ID: 'P2', Activity_ID: 'T8', Main_WBS_ID: 'M4', Sub_WBS_ID: 'S4', Activity_Weight: 100, Actual_Progress: 90, Is_Archived: 'FALSE' }
  ];
  return { project, mainWbs, subWbs, activities };
}

test('effective Task progress matches the server roll-up contract without mutating raw values', () => {
  const quantityTask = { Actual_Progress: 12, Target_Quantity: 200, Actual_Quantity: 100, Status: 'In Progress' };
  assert.equal(effectiveProgress(quantityTask, 'Quantity-Based Accomplishment'), 50);
  assert.equal(quantityTask.Actual_Progress, 12);
  assert.equal(effectiveProgress({ Actual_Progress: 27, Target_Quantity: 200, Actual_Quantity: 0 }, 'Quantity-Based Accomplishment'), 27);
  assert.equal(effectiveProgress({ Actual_Progress: 0, Status: 'Completed' }, 'Approved Activity Weights'), 100);
  assert.equal(effectiveProgress({ Actual_Progress: 0, Status: 'Completed' }, 'Manually Approved WBS Weights'), 0);
  assert.equal(effectiveProgress({ Actual_Progress: 150 }, 'Approved Activity Weights'), 100);
});

test('effective weight basis retains the engine minimum weight of one except in manual mode', () => {
  assert.equal(weightBasis({ WBS_Weight: 0 }, false, 'Approved Activity Weights'), 1);
  assert.equal(weightBasis({ Target_Quantity: 0, WBS_Weight: 0 }, false, 'Quantity-Based Accomplishment'), 1);
  assert.equal(weightBasis({ Target_Quantity: 12, WBS_Weight: 0 }, false, 'Quantity-Based Accomplishment'), 12);
  assert.equal(weightBasis({ Baseline_Duration: 0, WBS_Weight: 0 }, false, 'Duration-Based Weighting'), 1);
  assert.equal(weightBasis({ WBS_Weight: 0 }, false, 'Manually Approved WBS Weights'), 0);
  assert.equal(weightBasis({ Activity_Weight: 25 }, true, 'Manually Approved WBS Weights'), 25);
});

test('strict parent validator treats every Task without a valid Activity parent as an orphan', () => {
  const f = fixture();
  const result = validateParents('P1', f.mainWbs, f.subWbs, f.activities);
  assert.deepEqual(Array.from(result.validTasks, task => task.Activity_ID), ['T1']);
  assert.deepEqual(Array.from(result.orphanTaskIds), ['T2', 'T3', 'T4', 'T5', 'T6']);
  assert.equal(result.activeSubRows.length, 1);
  assert.equal(result.tasksBySubId.S1.length, 1);
  assert.equal(result.orphanTasks.find(task => task.Activity_ID === 'T2').Orphan_Reason, 'MISSING_ACTIVITY_PARENT');
  assert.equal(result.orphanTasks.find(task => task.Activity_ID === 'T3').Orphan_Reason, 'MISSING_INACTIVE_OR_MISMATCHED_SUB_WBS');
  assert.equal(result.orphanTasks.find(task => task.Activity_ID === 'T5').Orphan_Reason, 'MISSING_OR_INACTIVE_MAIN_WBS');
});

test('shared projection assigns minimum weights and excludes orphan Tasks from earned/assigned weight', () => {
  const f = fixture();
  const result = buildProjection(f.project, f.mainWbs, f.subWbs, f.activities);
  assert.equal(result.mainWeightById.M1, 50);
  assert.equal(result.mainWeightById.M2, 50);
  assert.equal(result.subWeightById.S1, 50);
  assert.equal(result.activityWeightById.T1, 50);
  assert.equal(result.activityWeightById.T2, 0);
  assert.equal(result.activityWeightById.T3, 0);
  assert.deepEqual(Array.from(result.validActivities, task => task.Activity_ID), ['T1']);
  assert.deepEqual(Array.from(result.orphanTaskIds), ['T2', 'T3', 'T4', 'T5', 'T6']);
});

test('quantity-derived progress and effective weight are shared with the projection', () => {
  const project = { Project_ID: 'P1', Progress_Method: 'Quantity-Based Accomplishment' };
  const mains = [{ Project_ID: 'P1', Main_WBS_ID: 'M1', Target_Quantity: 0, WBS_Weight: 0 }];
  const subs = [{ Project_ID: 'P1', Sub_WBS_ID: 'S1', Parent_Main_WBS_ID: 'M1', Target_Quantity: 0, WBS_Weight: 0 }];
  const tasks = [{ Project_ID: 'P1', Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'S1', Target_Quantity: 200, Actual_Quantity: 100, Actual_Progress: 12, Activity_Weight: 0 }];
  const result = buildProjection(project, mains, subs, tasks);
  assert.equal(result.activityProgressById.T1, 50);
  assert.equal(result.mainWeightById.M1, 100);
  assert.equal(result.subWeightById.S1, 100);
  assert.equal(result.activityWeightById.T1, 100);
  assert.equal(tasks[0].Actual_Progress, 12);
});

test('Gantt API returns effective values and full orphan diagnostic state', () => {
  const f = fixture();
  const dbConfig = { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies', BASELINES: 'Project_Baselines' } };
  const tables = {
    Main_WBS: f.mainWbs,
    Sub_WBS: f.subWbs,
    Activities: f.activities,
    Dependencies: [],
    Project_Baselines: []
  };
  const projection = loadFunction(database, 'buildProjectWbsProgressProjection_', {
    normalizeProgressMethod_: normalize,
    validateTaskParentChain_: validateParents,
    getWbsProgressWeight_: getWbsWeight,
    getEffectiveTaskActualProgress_: effectiveProgress
  });
  const dependencyProjection = loadFunction(code, 'buildScheduleDependencyProjection_', {
    isTruthySheetFlag_: value => ['TRUE', '1', 'YES', 'Y'].includes(String(value || '').trim().toUpperCase()),
    isActiveDependencyRecord_: row => row.Is_Active === undefined || row.Is_Active === '' ||
      ['TRUE', '1', 'YES', 'Y'].includes(String(row.Is_Active || '').trim().toUpperCase())
  });
  const endpoint = loadFunction(code, 'apiGetGanttAndBaselines', {
    DB_CONFIG: dbConfig,
    buildScheduleDependencyProjection_: dependencyProjection,
    assertPermission_: () => ({ role: 'Project Manager', permissions: { WBS_Schedule: { edit: true, approve: true }, WBS_Structure: { edit: true } } }),
    findRecordRowById_: () => f.project,
    getTableRecords_: tab => tables[tab] || [],
    normalizeProgressMethod_: normalize,
    buildProjectWbsProgressProjection_: projection,
    getEffectiveProgressWeightBasis_: weightBasis,
    getEffectiveTaskActualProgress_: effectiveProgress,
    isActiveDependencyRecord_: () => true,
    isTruthySheetFlag_: value => ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    isPrivilegedProjectRole_: () => true
  });
  const result = endpoint('P1');
  assert.equal(result.progressIntegrity.orphanTaskCount, 5);
  assert.equal(result.activities.find(task => task.Activity_ID === 'T1').Effective_Actual_Progress, 20);
  assert.equal(result.activities.find(task => task.Activity_ID === 'T1').Assigned_Project_Weight, 50);
  assert.equal(result.activities.find(task => task.Activity_ID === 'T3').Is_Orphan, true);
  assert.equal(result.activities.find(task => task.Activity_ID === 'T3').Assigned_Project_Weight, 0);
  assert.equal(result.progressIntegrity.orphanTasks.find(task => task.Activity_ID === 'T3').Reason, 'MISSING_INACTIVE_OR_MISMATCHED_SUB_WBS');
});

test('Overview and Gantt UI consume the same effective progress, weights and orphan diagnostics', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  const overviewRows = extractFunction(html, 'getOverviewWeightedRows_');
  const ganttRows = extractFunction(html, 'renderInteractiveGantt');
  const ganttTaskRow = extractFunction(html, 'buildActivityGanttRow');
  assert.match(overview, /buildProjectWbsProgressProjection_/);
  assert.match(overview, /effectiveActualProgress/);
  assert.match(overview, /orphanTaskCount/);
  assert.match(gantt, /progressIntegrity/);
  assert.match(gantt, /Is_Orphan/);
  assert.match(ganttRows, /activity.Is_Orphan/);
  assert.match(ganttRows, /orphanActivities/);
  assert.match(ganttTaskRow, /Effective_Actual_Progress/);
  assert.match(overviewRows, /effectiveActualProgress/);
  assert.match(html, /Task progress in this overview uses the same quantity-derived roll-up calculation/);
  assert.match(html, /Task progress is displayed using the same quantity-derived roll-up calculation as the server/);
});


test('Project Overview weekly narrative uses effective Module WBS progress', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overview, /const moduleSummary = progressSummary\.modules\[id\] \|\| null/);
  assert.match(overview, /Actual_Progress: effectiveActual/);
  assert.match(overview, /Planned_Progress: effectivePlanned/);
  assert.match(overview, /Earned_Weight: effectiveActual === null \? null : mainAssignedShare\(w\) \* effectiveActual \/ 100/);
});

test('WBS hierarchy print/export consumes effective Module, Activity and Task progress', () => {
  const exportBody = extractFunction(html, 'exportHierarchicalWbsTree_');
  assert.match(exportBody, /module\.Effective_Actual_Progress \?\? module\.Actual_Progress/);
  assert.match(exportBody, /activity\.Effective_Actual_Progress \?\? activity\.Actual_Progress/);
  assert.match(exportBody, /task\.Effective_Actual_Progress \?\? task\.Actual_Progress/);
});

test('Overview and Gantt renderer functions remain valid JavaScript', () => {
  for (const name of ['loadProjectOverview_', 'renderProjectOverview_', 'updateProjectMainWbsChart_', 'getOverviewWeightedRows_', 'renderInteractiveGantt', 'buildActivityGanttRow']) {
    assert.doesNotThrow(() => new vm.Script(extractFunction(html, name), { filename: name + '.js' }));
  }
});

test('Project Overview background refresh coalesces requests and ignores stale or unchanged responses', () => {
  const load = extractFunction(html, 'loadProjectOverview_');
  assert.match(load, /inFlightProjectId === requestedProjectId/);
  assert.match(load, /requestState\.sequence === requestSequence/);
  assert.match(load, /APP_STATE\.selectedProjectTab === 'Project Overview'/);
  assert.match(load, /APP_STATE\.projectOverviewFingerprint === fingerprint/);
  assert.match(load, /if \(!silent\) body\.innerHTML/);
  assert.match(load, /background refresh failure must not replace a usable dashboard/);
});

test('Project Overview retains chart instances and user-selected metric/filter state on data refresh', () => {
  const render = extractFunction(html, 'renderProjectOverview_');
  const update = extractFunction(html, 'updateProjectMainWbsChart_');
  assert.match(render, /existingWbsCanvas/);
  assert.match(render, /nextWbsCanvas\.replaceWith\(existingWbsCanvas\)/);
  assert.match(render, /existingOverallCanvas/);
  assert.match(render, /nextOverallCanvas\.replaceWith\(existingOverallCanvas\)/);
  assert.match(render, /projectOverviewMetricMode === 'actual' \? 'checked'/);
  assert.match(render, /APP_STATE\.projectOverviewFilter \|\| 'ALL_MAIN'/);
  assert.match(update, /APP_STATE\.projectOverviewMetricMode = actualMode \? 'actual' : 'weighted'/);
  assert.match(update, /existingChart\.update\('none'\)/);
  assert.doesNotMatch(render, /if \(APP_STATE\.projectOverviewWbsChart\) APP_STATE\.projectOverviewWbsChart\.destroy\(\)/);
  assert.doesNotMatch(render, /if \(APP_STATE\.projectOverviewOverallChart\) APP_STATE\.projectOverviewOverallChart\.destroy\(\)/);
});


test('Task forecast dates remain independent from baseline dates across editor and Gantt quick edit', () => {
  const saveTask = extractFunction(code, 'apiSaveActivityLocked_');
  const openQuickEdit = extractFunction(html, 'openGanttQuickEdit');
  const submitQuickEdit = extractFunction(html, 'submitGanttQuickEdit');
  const saveTaskUi = extractFunction(html, 'handleSaveActivity');
  assert.match(saveTask, /Forecast_Start_Date: String\(payload\.Forecast_Start_Date \|\| ''\)\.trim\(\)/);
  assert.match(saveTask, /Forecast_Finish_Date: String\(payload\.Forecast_Finish_Date \|\| ''\)\.trim\(\)/);
  assert.doesNotMatch(saveTask, /Forecast_(?:Start|Finish)_Date: String\(payload\.Forecast_(?:Start|Finish)_Date \|\| payload\.Baseline_/);
  assert.match(openQuickEdit, /ge-f-start.*Forecast_Start_Date/s);
  assert.match(openQuickEdit, /ge-f-end.*Forecast_Finish_Date \|\| ''/);
  assert.doesNotMatch(openQuickEdit, /Forecast_Finish_Date \|\| act\.Baseline_Finish_Date/);
  assert.match(saveTaskUi, /Forecast_Start_Date: document\.getElementById\('act-f-start'\)\.value/);
  assert.match(submitQuickEdit, /Forecast_Start_Date: document\.getElementById\('ge-f-start'\)\.value/);
  assert.match(html, /id="act-f-start"/);
  assert.match(html, /id="ge-f-start"/);
});


test('Schedule Risk parses date-only values without browser or runtime timezone day shifts', () => {
  const parseDate = loadFunction(code, 'parsePhase15Date_', {
    Session: { getScriptTimeZone: () => 'Asia/Hong_Kong' },
    Utilities: {
      formatDate: (date, timeZone) => {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(date);
        const part = type => parts.find(item => item.type === type).value;
        return part('year') + '-' + part('month') + '-' + part('day');
      }
    }
  });
  const dateOnly = parseDate('2026-01-01');
  assert.equal(dateOnly.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(parseDate('2026-02-29'), null);
  assert.equal(parseDate('2024-02-29').toISOString(), '2024-02-29T00:00:00.000Z');
  const hongKongMidnight = parseDate(new Date('2025-12-31T16:30:00.000Z'));
  assert.equal(hongKongMidnight.toISOString(), '2026-01-01T00:00:00.000Z');
});

test('Project Overview and Schedule Risk use the configured Apps Script timezone for business dates', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const scheduleRisk = extractFunction(code, 'apiGetScheduleRiskData');
  assert.match(overview, /Session\.getScriptTimeZone\(\) \|\| 'Asia\/Manila'/);
  assert.match(scheduleRisk, /Utilities\.formatDate\(now, businessTimeZone, 'yyyy-MM-dd'\)/);
  assert.match(scheduleRisk, /parsePhase15Date_\(todayText\)/);
});


test('Dependency lag/lead uses signed whole calendar days consistently on write and read', () => {
  const normalizeDependency = loadFunction(code, 'normalizeTaskDependencyPayload_', {});
  const lead = normalizeDependency({
    Dependency_Relation: { Predecessor_ID: 'TSK-0001', Dependency_Type: 'FS', Lag_Or_Lead_Days: '-2' }
  }, null, []);
  assert.equal(lead.lagDays, -2);
  assert.equal(lead.shouldSync, true);
  assert.throws(() => normalizeDependency({
    Dependency_Relation: { Predecessor_ID: 'TSK-0001', Dependency_Type: 'FS', Lag_Or_Lead_Days: '0.5' }
  }, null, []), /whole calendar-day/);
  assert.throws(() => normalizeDependency({
    Dependency_Relation: { Predecessor_ID: 'TSK-0001', Dependency_Type: 'FS', Lag_Or_Lead_Days: '9007199254740992' }
  }, null, []), /whole calendar-day/);
  assert.match(code, /Number\.isSafeInteger\(lag\)/);
  assert.match(code, /field === 'Lag_Or_Lead_Days' && !Number\.isSafeInteger\(numeric\)/);
});


test('Schedule variance distinguishes unavailable dates from true zero variance', () => {
  const calculateVariance = loadFunction(database, 'calculateScheduleVarianceDays_', {
    Session: { getScriptTimeZone: () => 'Asia/Hong_Kong' },
    Utilities: {
      formatDate: (date, timeZone) => {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(date);
        const part = type => parts.find(item => item.type === type).value;
        return part('year') + '-' + part('month') + '-' + part('day');
      }
    }
  });
  assert.equal(calculateVariance('2026-01-10', '2026-01-10'), 0);
  assert.equal(calculateVariance('2026-01-10', '2026-01-12'), 2);
  assert.equal(calculateVariance('2026-01-10', '2026-01-09'), -1);
  assert.equal(calculateVariance('', '2026-01-12'), null);
  assert.equal(calculateVariance('2026-01-10', ''), null);
  assert.equal(calculateVariance('2026-02-29', '2026-03-01'), null);
  assert.equal(calculateVariance('2026-01-10', '2026-02-30'), null);
  assert.equal(calculateVariance('2026-01-10', new Date('2026-01-11T16:30:00.000Z')), 2);
});

test('WBS schedule variance cells show unavailable rather than falsely reporting zero days', () => {
  assert.match(html, /Schedule_Variance_Days === null \|\| a\.Schedule_Variance_Days === undefined/);
  assert.doesNotMatch(html, /a\.Schedule_Variance_Days \|\| 0\}d/);
});


test('WBS schedule save validation rejects invalid date pairs and negative durations', () => {
  const globals = {
    Session: { getScriptTimeZone: () => 'Asia/Hong_Kong' },
    Utilities: {
      formatDate: (date, timeZone) => {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(date);
        const part = type => parts.find(item => item.type === type).value;
        return part('year') + '-' + part('month') + '-' + part('day');
      }
    }
  };
  const validateDate = loadFunction(code, 'validateScheduleDateValue_', globals);
  const validatePair = loadFunction(code, 'validateScheduleDatePair_', Object.assign({}, globals, {
    validateScheduleDateValue_: validateDate
  }));
  const validateDuration = loadFunction(code, 'validateNonNegativeScheduleDuration_', {});
  assert.equal(validateDate('2024-02-29', 'Baseline_Start_Date'), Date.UTC(2024, 1, 29));
  assert.throws(() => validateDate('2026-02-29', 'Baseline_Start_Date'), /real calendar date/);
  assert.doesNotThrow(() => validatePair('2026-01-01', '2026-01-01', 'Baseline_Start_Date', 'Baseline_Finish_Date'));
  assert.doesNotThrow(() => validatePair('', '2026-01-01', 'Baseline_Start_Date', 'Baseline_Finish_Date'));
  assert.throws(() => validatePair('2026-01-02', '2026-01-01', 'Baseline_Start_Date', 'Baseline_Finish_Date'), /on or after/);
  assert.doesNotThrow(() => validateDuration(0, 'Baseline_Duration'));
  assert.doesNotThrow(() => validateDuration('2.5', 'Baseline_Duration'));
  assert.throws(() => validateDuration(-1, 'Baseline_Duration'), /non-negative/);
  assert.throws(() => validateDuration('NaN', 'Baseline_Duration'), /non-negative/);
});

test('Module, Activity, Task and import/restore preflight apply schedule date and duration validation', () => {
  const moduleSave = extractFunction(code, 'apiSaveMainWbsLocked_');
  const activitySave = extractFunction(code, 'apiSaveSubWbsLocked_');
  const taskSave = extractFunction(code, 'apiSaveActivityLocked_');
  const quickUpdate = extractFunction(code, 'apiQuickUpdateGanttActivityLocked_');
  assert.match(moduleSave, /validateScheduleDatePair_\(payload\.Baseline_Start_Date/);
  assert.match(moduleSave, /validateNonNegativeScheduleDuration_\(payload\.Baseline_Duration/);
  assert.match(activitySave, /validateScheduleDatePair_\(payload\.Actual_Start_Date/);
  assert.match(taskSave, /validateScheduleDatePair_\(payload\.Forecast_Start_Date/);
  assert.match(taskSave, /validateNonNegativeScheduleDuration_\(payload\.Baseline_Duration/);
  assert.match(quickUpdate, /validateScheduleDatePair_\(fStart, fEnd/);
  assert.match(code, /scheduleDatePairsByTab/);
  assert.match(code, /DATE_RANGE_ORDER_INVALID/);
  assert.match(code, /NEGATIVE_DURATION/);
});


test('Project Overview, Client Presentation and WBS export expose Project and WBS actual schedule dates', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const presentation = extractFunction(code, 'apiGenerateClientPresentation');
  const exportBody = extractFunction(html, 'exportHierarchicalWbsTree_');
  assert.match(overview, /Actual_Start_Date: project\.Actual_Start_Date/);
  assert.match(overview, /Actual_Completion_Date: project\.Actual_Completion_Date/);
  assert.match(presentation, /actualStart: project\.Actual_Start_Date/);
  assert.match(presentation, /actualFinish: project\.Actual_Completion_Date/);
  assert.match(presentation, /actualStart: m\.Actual_Start_Date/);
  assert.match(presentation, /actualFinish: m\.Actual_Finish_Date/);
  for (const field of ['Forecast Start', 'Forecast Finish', 'Actual Start', 'Actual Finish']) {
    assert.ok(exportBody.includes("'" + field + "'"), 'Missing WBS export field: ' + field);
  }
  assert.match(exportBody, /Duration \(calendar days\)/);
  assert.match(exportBody, /Variance \(calendar days\)/);
});


test('Project forecast completion remains independent from contract completion and actual dates are reported', () => {
  const createProject = extractFunction(code, 'apiCreateProjectLocked_');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const overviewUi = extractFunction(html, 'renderProjectOverview_');
  assert.match(createProject, /Forecast_Completion_Date: String\(payload\.Forecast_Completion_Date \|\| ''\)/);
  assert.doesNotMatch(createProject, /Forecast_Completion_Date: String\(payload\.Forecast_Completion_Date \|\| payload\.Contract_Completion_Date/);
  assert.match(overview, /Actual_Start_Date: project\.Actual_Start_Date/);
  assert.match(overview, /Actual_Completion_Date: project\.Actual_Completion_Date/);
  assert.match(overviewUi, /p\.Actual_Start_Date/);
  assert.match(overviewUi, /p\.Actual_Completion_Date/);
});


test('baseline capture uncertainty is explicitly surfaced to the user without retrying', () => {
  const baselineNotice = extractFunction(html, 'showBaselineRevisionResult_');
  assert.match(baselineNotice, /deferredUntilRecalculation/);
  assert.match(baselineNotice, /DO NOT RETRY/);
  assert.match(baselineNotice, /Inspect Project_Baselines and Audit_Logs/);
  const projectSaveHandler = html.slice(html.indexOf('const onDone = res =>'), html.indexOf('const onErr = err =>'));
  assert.match(projectSaveHandler, /baselineCapture\.success/);
  assert.match(projectSaveHandler, /DO NOT RETRY the policy change/);
});


test('technical roll-up projection uses the configured WBS weight basis instead of legacy measurement weights', () => {
  const project = { Project_ID: 'P-TECH', Progress_Method: 'Quantity-Based Accomplishment', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' };
  const modules = [
    { Project_ID: 'P-TECH', Main_WBS_ID: 'M1', WBS_Weight: 70, Is_Archived: 'FALSE' },
    { Project_ID: 'P-TECH', Main_WBS_ID: 'M2', WBS_Weight: 30, Is_Archived: 'FALSE' }
  ];
  const activities = [
    { Project_ID: 'P-TECH', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 25, Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 100, Actual_Quantity: 25, Unit_Of_Measure: 'm', Is_Archived: 'FALSE' },
    { Project_ID: 'P-TECH', Sub_WBS_ID: 'A2', Parent_Main_WBS_ID: 'M2', WBS_Weight: 100, Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 100, Actual_Quantity: 0, Unit_Of_Measure: 'm', Is_Archived: 'FALSE' }
  ];
  const tasks = [
    { Project_ID: 'P-TECH', Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1', Activity_Weight: 75, Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 100, Actual_Quantity: 50, Unit_Of_Measure: 'm', Is_Archived: 'FALSE' },
    { Project_ID: 'P-TECH', Activity_ID: 'T2', Main_WBS_ID: 'M2', Sub_WBS_ID: 'A2', Activity_Weight: 100, Progress_Measurement_Method: 'QUANTITY', Target_Quantity: 100, Actual_Quantity: 0, Unit_Of_Measure: 'm', Is_Archived: 'FALSE' }
  ];
  const result = buildProjection(project, modules, activities, tasks);
  assert.equal(result.mainWeightById.M1, 70);
  assert.equal(result.mainWeightById.M2, 30);
  assert.equal(result.subWeightById.A1, 70);
  assert.equal(result.activityWeightById.T1, 70);
  assert.equal(result.subWeightById.A2, 30);
  assert.equal(result.activityWeightById.T2, 30);
});


test('read-side planned progress is clamped to the same 0-to-100 range as persisted roll-up', () => {
  const summarize = loadFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_', {});
  const project = { Project_ID: 'P-PLAN' };
  const modules = [{ Project_ID: 'P-PLAN', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' }];
  const activities = [
    { Project_ID: 'P-PLAN', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 50, Planned_Progress: 150, Actual_Progress: 50, Is_Archived: 'FALSE' },
    { Project_ID: 'P-PLAN', Sub_WBS_ID: 'A2', Parent_Main_WBS_ID: 'M1', WBS_Weight: 50, Planned_Progress: -20, Actual_Progress: 50, Is_Archived: 'FALSE' }
  ];
  const tasks = [];
  const projection = { mainWeightById: { M1: 100 }, subWeightById: { A1: 50, A2: 50 }, subProgressById: { A1: 50, A2: 50 }, activityWeightById: {}, activityProgressById: {}, tasksBySubId: {}, rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT', orphanTasks: [] };
  const result = summarize(project, modules, activities, tasks, projection);
  assert.equal(result.activities.A1.planned, 100);
  assert.equal(result.modules.M1.planned, 50);
  assert.equal(result.overallPlanned, 50);
});


test('zero-weight Modules retain their local progress while contributing zero to Project progress', () => {
  const summarize = loadFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_', {});
  for (const basis of ['MANUAL_WBS_WEIGHT', 'TECHNICAL_WBS_WEIGHT']) {
    const project = { Project_ID: 'P-ZERO-MODULE', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: basis };
    const modules = [
      { Project_ID: 'P-ZERO-MODULE', Main_WBS_ID: 'M-ZERO', WBS_Weight: 0, Is_Archived: 'FALSE' },
      { Project_ID: 'P-ZERO-MODULE', Main_WBS_ID: 'M-WEIGHTED', WBS_Weight: 100, Is_Archived: 'FALSE' }
    ];
    const activities = [{ Project_ID: 'P-ZERO-MODULE', Sub_WBS_ID: 'A-ZERO', Parent_Main_WBS_ID: 'M-ZERO', WBS_Weight: 100, Planned_Progress: 60, Actual_Progress: 75, Is_Archived: 'FALSE' }];
    const projection = {
      mainWeightById: { 'M-ZERO': 0, 'M-WEIGHTED': 100 },
      subWeightById: { 'A-ZERO': 0 }, subProgressById: { 'A-ZERO': 75 },
      activityWeightById: {}, activityProgressById: {}, tasksBySubId: {},
      rollupWeightBasis: basis, method: 'Approved Activity Weights', orphanTasks: []
    };
    const result = summarize(project, modules, activities, [], projection);
    assert.equal(result.modules['M-ZERO'].assignedWeight, 0);
    assert.equal(result.modules['M-ZERO'].actual, 75, basis + ' Module local actual progress');
    assert.equal(result.modules['M-ZERO'].planned, 60, basis + ' Module local planned progress');
    assert.equal(result.overallActual, 0, basis + ' zero-weight Module must not earn Project progress');
  }
});


test('orphan Task with a reused Activity parent ID cannot override a valid Activity leaf', () => {
  const summarize = loadFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_', {});
  const project = { Project_ID: 'P-ORPHAN-LEAF', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' };
  const modules = [
    { Project_ID: 'P-ORPHAN-LEAF', Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: 'FALSE' },
    { Project_ID: 'P-ORPHAN-LEAF', Main_WBS_ID: 'M2', WBS_Weight: 0, Is_Archived: 'FALSE' }
  ];
  const activities = [{
    Project_ID: 'P-ORPHAN-LEAF', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1',
    WBS_Weight: 100, Planned_Progress: 60, Actual_Progress: 75, Is_Archived: 'FALSE'
  }];
  const tasks = [{
    Project_ID: 'P-ORPHAN-LEAF', Activity_ID: 'T-ORPHAN', Main_WBS_ID: 'M2', Sub_WBS_ID: 'A1',
    Activity_Weight: 100, Planned_Progress: 100, Actual_Progress: 100, Is_Archived: 'FALSE'
  }];
  const projection = buildProjection(project, modules, activities, tasks);
  assert.deepEqual(Array.from(projection.orphanTaskIds), ['T-ORPHAN']);
  assert.equal((projection.tasksBySubId.A1 || []).length, 0);
  const result = summarize(project, modules, activities, tasks, projection);
  assert.equal(result.activities.A1.actual, 75);
  assert.equal(result.activities.A1.planned, 60);
  assert.equal(result.modules.M1.actual, 75);
  assert.equal(result.overallActual, 75);
  assert.equal(result.orphanTaskCount, 1);
});


test('Task-bearing Activity rounding matches persisted Module and Project roll-up stages', () => {
  const summarize = loadFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_', {});
  const project = { Project_ID: 'P-ROUND', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' };
  const modules = [{ Project_ID: 'P-ROUND', Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: 'FALSE' }];
  const activities = [
    { Project_ID: 'P-ROUND', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 50, Planned_Progress: 0, Actual_Progress: 0, Is_Archived: 'FALSE' },
    { Project_ID: 'P-ROUND', Sub_WBS_ID: 'A2', Parent_Main_WBS_ID: 'M1', WBS_Weight: 50, Planned_Progress: 0, Actual_Progress: 0, Is_Archived: 'FALSE' }
  ];
  const tasks = [
    { Project_ID: 'P-ROUND', Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1', Activity_Weight: 50, Progress_Measurement_Method: 'MANUAL_PERCENT', Actual_Progress: 0.009, Planned_Progress: 0.009, Is_Archived: 'FALSE' },
    { Project_ID: 'P-ROUND', Activity_ID: 'T2', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1', Activity_Weight: 50, Progress_Measurement_Method: 'MANUAL_PERCENT', Actual_Progress: 0.009, Planned_Progress: 0.009, Is_Archived: 'FALSE' }
  ];
  const projection = buildProjection(project, modules, activities, tasks);
  const result = summarize(project, modules, activities, tasks, projection);
  // The persisted Activity roll-up rounds 0.009% to 0.01% before its parent consumes it.
  assert.equal(result.activities.A1.actual, 0.01);
  assert.equal(result.activities.A1.planned, 0.01);
  assert.equal(result.modules.M1.actual, 0.01);
  assert.equal(result.modules.M1.planned, 0.01);
  assert.equal(result.overallActual, 0.01);
  assert.equal(result.overallPlanned, 0.01);
});


test('empty Project scope is unavailable while empty Modules and zero technical denominators are explicit', () => {
  const summarize = loadFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_', {});
  const project = { Project_ID: 'P-EMPTY', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT' };

  const emptyProjection = buildProjection(project, [], [], []);
  const emptyProject = summarize(project, [], [], [], emptyProjection);
  assert.equal(emptyProject.available, false);
  assert.equal(emptyProject.reason, 'NO_ACTIVE_MODULES');
  assert.equal(emptyProject.overallActual, null);
  assert.equal(emptyProject.overallPlanned, null);

  const emptyModules = [{ Project_ID: 'P-EMPTY', Main_WBS_ID: 'M-EMPTY', WBS_Weight: 100, Is_Archived: 'FALSE' }];
  const emptyModuleProjection = buildProjection(project, emptyModules, [], []);
  const emptyModule = summarize(project, emptyModules, [], [], emptyModuleProjection);
  assert.equal(emptyModule.available, true);
  assert.equal(emptyModule.overallActual, 0);
  assert.equal(emptyModule.overallPlanned, 0);
  assert.equal(emptyModule.modules['M-EMPTY'].actual, 0);
  assert.equal(emptyModule.modules['M-EMPTY'].planned, 0);

  assert.throws(() => buildProjection(project, [
    { Project_ID: 'P-EMPTY', Main_WBS_ID: 'M-ZERO', WBS_Weight: 0, Is_Archived: 'FALSE' }
  ], [], []), /no positive total technical Module weight/);

  assert.throws(() => buildProjection(project, [
    { Project_ID: 'P-EMPTY', Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: 'FALSE' }
  ], [
    { Project_ID: 'P-EMPTY', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 0, Is_Archived: 'FALSE' }
  ], []), /Module M1 has no positive total technical WBS weight/);

  assert.throws(() => buildProjection(project, [
    { Project_ID: 'P-EMPTY', Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: 'FALSE' }
  ], [
    { Project_ID: 'P-EMPTY', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 100, Is_Archived: 'FALSE' }
  ], [
    { Project_ID: 'P-EMPTY', Activity_ID: 'T1', Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1', Activity_Weight: 0, Is_Archived: 'FALSE' }
  ]), /Activity A1 has no positive total technical Task weight/);
});


test('Project Overview separates current WBS progress from the submitted Weekly Report snapshot', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overview, /Actual_Progress: effectiveActual/);
  assert.match(overview, /Reported_Snapshot_Actual_Progress: r \? r\.Overall_Actual_Progress : null/);
  assert.match(overview, /Reported_Snapshot_Planned_Progress: r \? r\.Overall_Planned_Progress : null/);
  assert.match(overview, /Report_Snapshot_Submission_Date: r \? \(r\.Submission_Date \|\| r\.Created_At \|\| ''\) : ''/);
  assert.match(html, /Current WBS Actual/);
  assert.match(html, /Submitted Snapshot/);
  assert.match(html, /Reported_Snapshot_Actual_Progress/);
  assert.match(html, /Reported_Snapshot_Planned_Progress/);
});


test('Project Overview omits the redundant weighted WBS disclaimer while retaining the Earned Project Weight card', () => {
  assert.match(html, /Earned Project Weight/);
  assert.doesNotMatch(html, /Weighted WBS accomplishment \(not monetary EV\)/);
  assert.doesNotMatch(html, /Earned Value Management|\bCPI\b|\bSPI\b|\bEAC\b/);
});


test('Activity and Task WBS reparenting requires approval and captures a baseline revision', () => {
  const saveActivity = extractFunction(code, 'apiSaveSubWbsLocked_');
  const saveTask = extractFunction(code, 'apiSaveActivityLocked_');

  assert.match(saveActivity, /const activityReparented = Boolean\(isUpdate/);
  assert.match(saveActivity, /activityReparented \? assertPermission_\('WBS_Schedule', 'approve', payload\.Project_ID\)/);
  assert.ok(saveActivity.indexOf('reparentApprovalCtx =') < saveActivity.indexOf('updateRecordById_'));
  assert.match(saveActivity, /weightChanged \|\| activityReparented/);
  assert.match(saveActivity, /captureApprovedWbsWeightBaselineRevision_\(baselineApprovalCtx/);
  assert.match(saveActivity, /Approved Activity WBS reparent revision/);

  assert.match(saveTask, /const taskReparented = Boolean\(isUpdate/);
  assert.match(saveTask, /taskReparented\s*\?\s*assertPermission_\('WBS_Schedule', 'approve', payload\.Project_ID\)/);
  assert.ok(saveTask.indexOf('reparentApprovalCtx =') < saveTask.indexOf('updateRecordById_'));
  assert.match(saveTask, /weightChanged \|\| taskReparented/);
  assert.match(saveTask, /captureApprovedWbsWeightBaselineRevision_\(baselineApprovalCtx/);
  assert.match(saveTask, /Approved Task WBS reparent revision/);
});

test('manual WBS weight changes retain the approved-recalculation baseline deferral', () => {
  const saveActivity = extractFunction(code, 'apiSaveSubWbsLocked_');
  const saveTask = extractFunction(code, 'apiSaveActivityLocked_');
  assert.match(saveActivity, /weightChanged && manualWeighting && !activityReparented/);
  assert.match(saveActivity, /deferredUntilRecalculation: true/);
  assert.match(saveTask, /weightChanged && manualWeighting && !taskReparented/);
  assert.match(saveTask, /deferredUntilRecalculation: true/);
});


test('structural reparent forces roll-up and baseline even when manual weights also change', () => {
  const saveActivity = extractFunction(code, 'apiSaveSubWbsLocked_');
  const saveTask = extractFunction(code, 'apiSaveActivityLocked_');
  const taskPreflight = extractFunction(code, 'assertManualWbsWeightsAfterTaskReparent_');
  const sharedPreflight = extractFunction(code, 'assertManualWbsHierarchyAllocations_');
  assert.match(saveActivity, /weightChanged && manualWeighting && !activityReparented/);
  assert.match(saveActivity, /weightChanged \|\| activityReparented/);
  assert.match(saveTask, /weightChanged && manualWeighting && !taskReparented/);
  assert.match(saveTask, /weightChanged \|\| taskReparented/);
  assert.match(saveTask, /assertManualWbsWeightsAfterTaskReparent_/);
  assert.match(taskPreflight, /assertManualWbsHierarchyAllocations_/);
  assert.match(sharedPreflight, /Module allocation/);
  assert.match(sharedPreflight, /Activities under Module/);
  assert.match(sharedPreflight, /Tasks under Activity/);
  assert.match(saveActivity, /captureApprovedWbsWeightBaselineRevision_\(baselineApprovalCtx/);
  assert.match(saveTask, /captureApprovedWbsWeightBaselineRevision_\(baselineApprovalCtx/);
});


test('Client Presentation scope and deck facts use effective progress and preserve unavailable states', () => {
  const scope = extractFunction(code, 'apiGetPresentationScopeOptions');
  const deck = extractFunction(code, 'apiGenerateClientPresentation');
  const csv = extractFunction(code, 'apiExportScopedDatasetCsv');
  const moduleReport = extractFunction(code, 'apiGetProjectModuleReportData');

  assert.match(scope, /findRecordRowById_\(DB_CONFIG\.TABS\.PROJECTS/);
  assert.match(scope, /readSheetObjectsSafe_\('Task'\)/);
  assert.match(scope, /calculateProjectProgressSummaryFromProjection_/);
  assert.match(scope, /progress: summary \? summary\.actual : null/);
  assert.match(scope, /dataQuality: progressAvailable/);
  assert.doesNotMatch(scope, /Number\(row\.Actual_Progress\) \|\| 0/);

  assert.match(deck, /Progress_Data_Quality: progressSummary\.available/);
  assert.match(deck, /Effective_Actual_Progress: summary \? summary\.actual : null/);
  assert.match(deck, /actualPct: progressSummary\.available[\s\S]*?: null/);
  assert.match(deck, /Actual_Progress: progressSummary\.available \? row\.Actual_Progress : null/);

  assert.match(csv, /Effective_Overall_Actual_Progress: summary\.overallActual/);
  assert.match(csv, /Effective_Overall_Actual_Progress: ''/);
  assert.match(csv, /Progress_Data_Quality: 'UNAVAILABLE'/);

  assert.match(moduleReport, /planned: summary\.available \? summary\.overallPlanned : null/);
  assert.match(moduleReport, /unavailableReason: summary\.available \? ''/);
  assert.match(html, /Current WBS progress unavailable/);
  assert.doesNotMatch(html, /Number\(res\.currentProgress\.actual\|\|0\)\.toFixed/);
  assert.match(moduleReport, /actual: summary\.available \? summary\.overallActual : null/);
  assert.match(html, /Progress unavailable/);
  assert.match(html, /progressLabel\(m\.progress\)/);
});


test('WBS, Gantt, Overview and Progress Log consumers do not substitute raw progress when summary is unavailable', () => {
  const wbs = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const progressLog = extractFunction(code, 'apiGetProgressAndWeeklyReports');

  assert.match(wbs, /Actual_Progress: progressSummary\.available \? row\.Actual_Progress : null/);
  assert.match(wbs, /Effective_Actual_Progress: progressSummary\.available && progressSummary\.modules\[id\]/);
  assert.match(wbs, /Effective_Actual_Progress: progressSummary\.available \? getEffectiveTaskActualProgress_/);

  assert.match(gantt, /Actual_Progress: progressSummary\.available \? item\.Actual_Progress : null/);
  assert.match(gantt, /Effective_Actual_Progress: progressSummary\.available && progressSummary\.modules\[id\]/);
  assert.match(gantt, /Effective_Actual_Progress: progressSummary\.available \? Number\(progressProjection\.activityProgressById/);
  assert.match(gantt, /Progress_Data_Quality: progressSummary\.available/);

  assert.match(overview, /const moduleSummary = progressSummary\.available \? progressSummary\.modules\[id\] : null/);
  assert.match(overview, /earnedProjectWeight: progress === null \? null/);
  assert.match(overview, /const effectiveActual = progressSummary\.available && moduleSummary/);
  assert.match(overview, /planned: planned/);

  assert.match(progressLog, /actualPct: progressSummary\.available/);
  assert.match(progressLog, /Progress_Unavailable_Reason: progressSummary\.available/);
  assert.match(html, /Project progress unavailable/);
  assert.match(html, /gantt-progress-quality-note/);
});


test('weighted recalculation creates baseline revisions only for baseline-defining changes', () => {
  const normalizeBaseline = loadFunction(code, 'normalizeProjectBaselineDefiningValue_', {});
  const buildBaselineState = loadFunction(code, 'buildProjectBaselineDefiningState_', {
    normalizeProjectBaselineDefiningValue_: normalizeBaseline,
    getProjectRollupWeightBasis_: project => project.Rollup_Weight_Basis || 'MANUAL'
  });
  const project = {
    Project_ID: 'P1', Progress_Method: 'Manually Approved WBS Weights',
    Rollup_Weight_Basis: 'MANUAL', Baseline_Start_Date: '2026-01-01',
    Baseline_Finish_Date: '2026-12-31'
  };
  const baseSnapshot = {
    progressConfiguration: {
      Progress_Method: project.Progress_Method,
      Rollup_Weight_Basis: project.Rollup_Weight_Basis
    },
    projectSchedule: {
      Baseline_Start_Date: project.Baseline_Start_Date,
      Baseline_Finish_Date: project.Baseline_Finish_Date
    },
    mainWbs: [{ Main_WBS_ID: 'M1', WBS_Weight: 100, Parent_Main_WBS_ID: '', Actual_Progress: 20, Updated_At: 'old' }],
    subWbs: [],
    activities: [{ Activity_ID: 'T1', Main_WBS_ID: 'M1', Activity_Weight: 100, Target_Quantity: 50, Actual_Progress: 20 }],
    dependencies: [{ Dependency_ID: 'D1', Predecessor_Activity_ID: 'T1', Successor_Activity_ID: 'T2', Dependency_Type: 'FS', Lag_Days: 0 }]
  };

  const normalized = normalizeBaseline([
    { Activity_ID: 'T1', Activity_Weight: 40, Actual_Progress: 10, Updated_At: 'one' },
    { Activity_ID: 'T2', Activity_Weight: 60, Actual_Progress: 90, Updated_At: 'two' }
  ]);
  assert.deepEqual(normalized.map(row => row.Activity_ID), ['T1', 'T2']);
  assert.equal(normalized[0].Actual_Progress, undefined);
  assert.equal(normalized[0].Updated_At, undefined);
  assert.equal(normalized[0].Activity_Weight, 40);

  const baselineState = buildBaselineState(project, baseSnapshot);
  const actualOnlyChange = JSON.parse(JSON.stringify(baseSnapshot));
  actualOnlyChange.mainWbs[0].Actual_Progress = 88;
  actualOnlyChange.activities[0].Actual_Progress = 99;
  actualOnlyChange.mainWbs[0].Updated_At = 'new';
  assert.deepEqual(buildBaselineState(project, actualOnlyChange), baselineState);

  const weightChange = JSON.parse(JSON.stringify(baseSnapshot));
  weightChange.activities[0].Activity_Weight = 75;
  assert.notDeepEqual(buildBaselineState(project, weightChange), baselineState);

  const parentChange = JSON.parse(JSON.stringify(baseSnapshot));
  parentChange.activities[0].Main_WBS_ID = 'M2';
  assert.notDeepEqual(buildBaselineState(project, parentChange), baselineState);

  const scheduleChange = JSON.parse(JSON.stringify(baseSnapshot));
  scheduleChange.projectSchedule.Baseline_Finish_Date = '2027-01-31';
  assert.notDeepEqual(buildBaselineState(project, scheduleChange), baselineState);

  const plannedScheduleChange = JSON.parse(JSON.stringify(baseSnapshot));
  plannedScheduleChange.projectSchedule.Planned_Start_Date = '2026-01-15';
  assert.notDeepEqual(buildBaselineState(project, plannedScheduleChange), baselineState);

  const methodChange = JSON.parse(JSON.stringify(baseSnapshot));
  methodChange.progressConfiguration.Progress_Method = 'Quantity-Based Accomplishment';
  assert.notDeepEqual(buildBaselineState(project, methodChange), baselineState);

  const dependencyChange = JSON.parse(JSON.stringify(baseSnapshot));
  dependencyChange.dependencies[0].Lag_Days = 3;
  assert.notDeepEqual(buildBaselineState(project, dependencyChange), baselineState);

  const measurementChange = JSON.parse(JSON.stringify(baseSnapshot));
  measurementChange.activities[0].Progress_Measurement_Method = 'QUANTITY';
  measurementChange.activities[0].Target_Quantity = 75;
  assert.notDeepEqual(buildBaselineState(project, measurementChange), baselineState);

  const rollupBasisChange = JSON.parse(JSON.stringify(baseSnapshot));
  rollupBasisChange.progressConfiguration.Rollup_Weight_Basis = 'TECHNICAL_WBS_WEIGHT';
  assert.notDeepEqual(buildBaselineState(project, rollupBasisChange), baselineState);

  const reordered = {
    ...baseSnapshot,
    mainWbs: baseSnapshot.mainWbs.slice().reverse(),
    activities: baseSnapshot.activities.slice().reverse()
  };
  assert.deepEqual(buildBaselineState(project, reordered), baselineState);
});

test('weighted recalculation skips unchanged revisions, captures changed state and bootstraps a missing baseline', () => {
  const project = {
    Project_ID: 'P1', Progress_Method: 'Manually Approved WBS Weights',
    Rollup_Weight_Basis: 'MANUAL', Baseline_Start_Date: '2026-01-01',
    Baseline_Finish_Date: '2026-12-31'
  };
  const snapshot = {
    progressConfiguration: { Progress_Method: project.Progress_Method, Rollup_Weight_Basis: project.Rollup_Weight_Basis },
    projectSchedule: {
      Baseline_Start_Date: project.Baseline_Start_Date, Baseline_Finish_Date: project.Baseline_Finish_Date,
      Baseline_Duration: '', Planned_Start_Date: '', Planned_Finish_Date: '', Planned_Duration: ''
    },
    mainWbs: [{ Project_ID: 'P1', Main_WBS_ID: 'M1', WBS_Weight: 100 }],
    subWbs: [], activities: [{ Project_ID: 'P1', Activity_ID: 'T1', Main_WBS_ID: 'M1', Activity_Weight: 100 }],
    dependencies: []
  };
  const baseline = { Project_ID: 'P1', Revision_Number: 2, Snapshot_JSON: JSON.stringify(snapshot) };
  let tables = { BASELINES: [baseline], MAIN_WBS: snapshot.mainWbs, SUB_WBS: [], ACTIVITIES: snapshot.activities, DEPENDENCIES: [] };
  let captured = 0;
  const normalizeBaseline = loadFunction(code, 'normalizeProjectBaselineDefiningValue_', {});
  const buildBaselineState = loadFunction(code, 'buildProjectBaselineDefiningState_', {
    normalizeProjectBaselineDefiningValue_: normalizeBaseline,
    getProjectRollupWeightBasis_: row => row.Rollup_Weight_Basis
  });
  const helper = loadFunction(code, 'captureWeightedRecalculationBaselineIfChanged_', {
    DB_CONFIG: { TABS: { BASELINES: 'BASELINES', MAIN_WBS: 'MAIN_WBS', SUB_WBS: 'SUB_WBS', ACTIVITIES: 'ACTIVITIES', DEPENDENCIES: 'DEPENDENCIES', PROJECTS: 'PROJECTS' } },
    getTableRecords_: key => tables[key] || [],
    findRecordRowById_: () => project,
    normalizeProjectBaselineDefiningValue_: normalizeBaseline,
    buildProjectBaselineDefiningState_: buildBaselineState,
    getProjectRollupWeightBasis_: row => row.Rollup_Weight_Basis,
    isActiveDependencyRecord_: () => true,
    captureApprovedWbsWeightBaselineRevision_: () => { captured++; return { required: true, success: true, baseline: { Revision_Number: 3 } }; }
  });
  const unchanged = helper({}, 'P1', {}, project, 'test');
  assert.equal(unchanged.success, true);
  assert.equal(unchanged.unchanged, true);
  assert.equal(captured, 0);

  tables.ACTIVITIES = [{ Project_ID: 'P1', Activity_ID: 'T1', Main_WBS_ID: 'M1', Activity_Weight: 80 }];
  const changed = helper({}, 'P1', {}, project, 'test');
  assert.equal(changed.success, true);
  assert.equal(captured, 1);

  tables.BASELINES = [];
  const initial = helper({}, 'P1', {}, project, 'test');
  assert.equal(initial.success, true);
  assert.equal(captured, 2);

  tables.BASELINES = [{ Project_ID: 'P1', Revision_Number: 3, Snapshot_JSON: '{invalid json' }];
  const malformed = helper({}, 'P1', {}, project, 'test');
  assert.equal(malformed.success, false);
  assert.equal(malformed.uncertain, true);
  assert.equal(captured, 2);
});


test('Project Overview KPI cards retain eight-column layout with uniform fixed-height structure', () => {
  const overview = extractFunction(html, 'renderProjectOverview_');
  assert.match(overview, /grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-8 gap-3 items-stretch/);
  assert.equal((overview.match(/h-\[120px\] flex flex-col p-3 rounded-xl/g) || []).length, 8,
    'all eight KPI cards use the same fixed height, padding and flex layout');
  assert.equal((overview.match(/min-h-\[32px\] text-\[11px\] leading-4 font-semibold uppercase tracking-wide/g) || []).length, 8,
    'all KPI labels reserve the same two-line label area');
  assert.equal((overview.match(/min-h-\[28px\]/g) || []).length, 8,
    'all KPI cards reserve the same supporting-text area');
  assert.match(overview, /id="overview-earned-weight"/);
  assert.match(overview, /Open Approvals/);
  assert.match(overview, /data\.approvals\.open/);
  assert.match(overview, /data\.approvals\.closed/);
  assert.match(overview, /line-clamp-2/);
});


test('Project Overview Approval summary classifies final decisions as closed and scopes by Project', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, 'summarizeProjectApprovals_')).runInContext(sandbox);
  const summary = sandbox.summarizeProjectApprovals_([
    { Project_ID: 'P1', Approval_Status: 'Not Submitted' },
    { Project_ID: 'P1', Approval_Status: 'Under Internal Review' },
    { Project_ID: 'P1', Approval_Status: 'Submitted to Client' },
    { Project_ID: 'P1', Approval_Status: 'Approved' },
    { Project_ID: 'P1', Approval_Status: 'Approved with Comments' },
    { Project_ID: 'P1', Approval_Status: 'Approved with Conditions' },
    { Project_ID: 'P1', Approval_Status: 'Rejected' },
    { Project_ID: 'P2', Approval_Status: 'Approved' }
  ], 'P1');
  assert.deepEqual(JSON.parse(JSON.stringify(summary)), { total: 7, open: 3, closed: 4 });
  const overviewApi = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overviewApi, /ctx\.permissions && ctx\.permissions\.Approvals && ctx\.permissions\.Approvals\.view === true/);
  assert.match(overviewApi, /approvals: approvalSummary/);
});


test('WBS tree removes the redundant Record ID column and keeps WBS numbers flush', () => {
  const tree = extractFunction(html, 'renderWbsTree');
  assert.doesNotMatch(html.slice(html.indexOf('WBS No.'), html.indexOf('WBS No.') + 180), /Record ID/);
  assert.match(tree, /colspan="9"/);
  assert.match(tree, /toggleMainWbsCollapse\(\$\{safeJsArg_\(m\.Main_WBS_ID\)\}\).*Module_Name/s);
  assert.match(tree, /toggleSubWbsCollapse\(\$\{safeJsArg_\(s\.Sub_WBS_ID\)\}\).*Task_Name/s);
  assert.match(tree, /numbering\.taskNumbers\.get\(String\(a\.Activity_ID\)\)/);
  assert.doesNotMatch(tree, /pl-14|Record ID:/);
});

test('Gantt hierarchy uses restrained indentation for Activity and Task rows', () => {
  const gantt = extractFunction(html, 'renderInteractiveGantt');
  assert.match(gantt, /r\.type === 'SUB' \? 'pl-2 font-medium text-slate-800'/);
  assert.match(gantt, /: 'pl-4 text-slate-700'/);
  assert.doesNotMatch(gantt, /r\.type === 'SUB' \? 'pl-4|: 'pl-12 text-slate-700'/);
});

test('Gantt WBS identity and progress columns remain frozen during horizontal scrolling', () => {
  const gantt = extractFunction(html, 'renderInteractiveGantt');
  assert.match(gantt, /sticky left-0 z-40 w-\[76px\]/);
  assert.match(gantt, /position:sticky;left:76px/);
  assert.match(gantt, /position:sticky;left:\$\{76 \+ nameColumnWidth\}px/);
  assert.match(gantt, /position:sticky;left:\$\{140 \+ nameColumnWidth\}px/);
  assert.match(gantt, /position:sticky;left:\$\{204 \+ nameColumnWidth\}px;box-shadow/);
  assert.match(gantt, /sticky top-0 z-30/);
  assert.match(gantt, /gantt-name-column sticky z-40/);
  assert.match(gantt, /\$\{rowBg\} text-right font-semibold/);
  assert.match(gantt, /const rowBg = r\.type === 'MAIN' \? 'bg-slate-50' : r\.type === 'ORPHAN' \? 'bg-amber-50' : r\.type === 'SUBSUB' \? 'bg-indigo-50' : 'bg-white'/);
  assert.match(gantt, /\$\{rowBg\} text-right font-semibold text-slate-700/);
  assert.doesNotMatch(gantt, /bg-slate-50\/80|bg-amber-50\/70|bg-indigo-50\/20/);
});


test('Project-control registry Module and Activity selectors are parent-filtered and preserve only valid edit selections', () => {
  const render = extractFunction(html, 'renderControlsRegistryShell');
  const change = extractFunction(html, 'onRegistryModuleChange_');
  const edit = extractFunction(html, 'editControlsRegistryRecord');
  const reset = extractFunction(html, 'resetControlsRegistryForm');
  assert.match(render, /onRegistryModuleChange_/);
  assert.match(change, /item\.parentId/);
  assert.match(change, /No Activities under this Module/);
  assert.match(change, /activityEl\.value = ''/);
  assert.match(edit, /onRegistryModuleChange_\(moduleField\.name\)/);
  assert.match(edit, /validActivity/);
  assert.match(reset, /onRegistryModuleChange_\(moduleField\.name\)/);
  for (const key of ['Deliverables', 'Permits', 'Risks', 'Issues', 'Approvals']) {
    assert.ok(html.includes("'" + key + "': {"), key + ' registry schema exists');
  }
});

test('Team Workload Activity selector is filtered by Module and stale edit values are cleared', () => {
  const render = extractFunction(html, 'renderTeamWorkloadView');
  const change = extractFunction(html, 'onWorkloadModuleChange_');
  const edit = extractFunction(html, 'editWorkloadAssignment');
  const reset = extractFunction(html, 'resetWorkloadForm');
  assert.match(render, /onWorkloadModuleChange_/);
  assert.match(change, /item\.parentId/);
  assert.match(change, /No Activities under this Module/);
  assert.match(change, /activityEl\.value = ''/);
  assert.match(edit, /onWorkloadModuleChange_\(\)/);
  assert.match(edit, /validActivity/);
  assert.match(reset, /onWorkloadModuleChange_\(\)/);
});


test('portfolio WBS project index preserves active row order and excludes archived or unscoped rows', () => {
  const indexActiveRows = loadFunction(code, 'indexActiveWbsRowsByProjectId_', {});
  const p1a = { Project_ID: ' P1 ', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' };
  const p2a = { Project_ID: 'P2', Main_WBS_ID: 'M2', Is_Archived: false };
  const p1Archived = { Project_ID: 'P1', Main_WBS_ID: 'M3', Is_Archived: 'TRUE' };
  const p1b = { Project_ID: 'P1', Main_WBS_ID: 'M4', Is_Archived: '' };
  const blankProject = { Project_ID: '  ', Main_WBS_ID: 'M5', Is_Archived: false };
  const rows = [p1a, p2a, p1Archived, p1b, null, blankProject];
  const indexed = indexActiveRows(rows);
  assert.deepEqual(Array.from(indexed.P1), [p1a, p1b]);
  assert.deepEqual(Array.from(indexed.P2), [p2a]);
  assert.deepEqual(Object.keys(indexed), ['P1', 'P2']);
  assert.equal(indexed.__proto__, undefined);
  assert.deepEqual(rows, [p1a, p2a, p1Archived, p1b, null, blankProject]);
});

test('portfolio API uses one-pass active WBS project indexes instead of per-project full-array filters', () => {
  const portfolio = extractFunction(code, 'apiGetPortfolioData');
  assert.equal((portfolio.match(/indexActiveWbsRowsByProjectId_\s*\(/g) || []).length, 3);
  assert.match(portfolio, /portfolioMainWbsByProjectId\[pid\]/);
  assert.match(portfolio, /portfolioActivitiesByProjectId\[pid\]/);
  assert.match(portfolio, /portfolioTasksByProjectId\[pid\]/);
  assert.doesNotMatch(portfolio, /portfolio(?:MainWbs|Activities|Tasks)\.filter\s*\(/);
});
