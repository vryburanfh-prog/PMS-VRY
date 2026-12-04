'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'ExecutionHierarchyProgress.gs'), 'utf8');
const start = source.indexOf('function calculateExecutionHierarchyProgress_(');
assert.notEqual(start, -1);
const open = source.indexOf('{', start);
let depth = 0, end = -1;
for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
}
assert.notEqual(end, -1);
const calculate = vm.runInNewContext('(' + source.slice(start, end) + ')');

function fixture() {
  const mainWbs = [{ Project_ID: 'P1', Main_WBS_ID: 'M1', WBS_Weight: 100 }];
  const activities = [{ Project_ID: 'P1', Activity_ID: 'A1', Main_WBS_ID: 'M1', Activity_Weight: 60, Planned_Progress: 50, Actual_Progress: 40 }];
  const subActivities = [{ Project_ID: 'P1', Sub_Activity_ID: 'S1', Activity_ID: 'A1', Main_WBS_ID: 'M1', Activity_Weight: 50, Planned_Progress: 20, Actual_Progress: 10 }];
  const tasks = [
    { Project_ID: 'P1', Task_ID: 'T1', Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'S1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Sub_Activity_ID: 'S1', Task_Weight: 50, Planned_Progress: 100, Actual_Progress: 80 },
    { Project_ID: 'P1', Task_ID: 'T2', Parent_Type: 'ACTIVITY', Parent_ID: 'A1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Task_Weight: 50, Planned_Progress: 60, Actual_Progress: 40 },
    { Project_ID: 'P1', Task_ID: 'T3', Parent_Type: 'MAIN_WBS', Parent_ID: 'M1', Main_WBS_ID: 'M1', Task_Weight: 40, Planned_Progress: 0, Actual_Progress: 0 }
  ];
  return { mainWbs, activities, subActivities, tasks };
}

test('activity-only execution rolls Activity progress to Main WBS and Project without requiring Tasks', () => {
  const mainWbs = [{ Project_ID: 'P1', Main_WBS_ID: 'M1', WBS_Weight: 100 }];
  const activities = [
    { Project_ID: 'P1', Activity_ID: 'A1', Main_WBS_ID: 'M1', Activity_Weight: 25, Planned_Progress: 40, Actual_Progress: 20 },
    { Project_ID: 'P1', Activity_ID: 'A2', Main_WBS_ID: 'M1', Activity_Weight: 75, Planned_Progress: 80, Actual_Progress: 60 }
  ];
  const result = calculate('P1', 'Approved Activity Weights', mainWbs, activities, [], []);
  assert.equal(result.taskCount, 0);
  assert.equal(result.subActivityUpdated, 0);
  assert.deepEqual(result.activityUpdates.map(item => item.updates.Actual_Progress), [20, 60]);
  assert.equal(result.mainUpdates[0].updates.Actual_Progress, 50);
  assert.equal(result.overallActual, 50);
});

test('activity-only projects without Main WBS still roll up directly to Project', () => {
  const activities = [
    { Project_ID: 'P1', Activity_ID: 'A1', Activity_Weight: 1, Planned_Progress: 10, Actual_Progress: 0 },
    { Project_ID: 'P1', Activity_ID: 'A2', Activity_Weight: 3, Planned_Progress: 50, Actual_Progress: 40 }
  ];
  const result = calculate('P1', 'Approved Activity Weights', [], activities, [], []);
  assert.equal(result.taskCount, 0);
  assert.equal(result.overallPlanned, 40);
  assert.equal(result.overallActual, 30);
});

test('rolls Tasks to Sub-Activity, Activity, Main WBS and Project without double counting parents', () => {
  const x = fixture();
  const result = calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, 80);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, 60);
  assert.equal(result.mainUpdates[0].updates.Actual_Progress, 36);
  assert.equal(result.overallActual, 36);
});

test('supports direct Tasks under Main WBS and Activity alongside deeper branches', () => {
  const x = fixture();
  const result = calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(result.taskCount, 3);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, 60);
});

test('preserves valid zero progress and treats missing child progress as unavailable', () => {
  const x = fixture();
  x.tasks[0].Actual_Progress = 0;
  let result = calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, 0);
  x.tasks[0].Actual_Progress = '';
  result = calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, null);
});

test('rejects cross-project/orphan parent links and inconsistent ancestry', () => {
  const x = fixture();
  x.tasks[0].Parent_ID = 'MISSING';
  assert.throws(() => calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks), /invalid, missing, or cross-project/);
  const y = fixture();
  y.tasks[0].Main_WBS_ID = 'MISMATCH';
  assert.throws(() => calculate('P1', 'Approved Activity Weights', y.mainWbs, y.activities, y.subActivities, y.tasks), /inconsistent Main WBS ancestry/);
});

test('manual sibling weights must total 100 at every active parent level', () => {
  const x = fixture();
  x.tasks[0].Task_Weight = 45;
  assert.throws(() => calculate('P1', 'Manually Approved WBS Weights', x.mainWbs, x.activities, x.subActivities, x.tasks), /must total exactly 100/);
});

test('manual weights resolve Task and Activity weights correctly in mixed sibling groups', () => {
  const x = fixture();
  x.tasks[0].Task_Weight = 100; // sole Task under Sub-Activity
  x.tasks[1].Task_Weight = 50;  // shares Activity parent with Sub-Activity
  x.tasks[2].Task_Weight = 40;  // shares Main WBS parent with Activity
  const result = calculate('P1', 'Manually Approved WBS Weights', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, 80);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, 60);
  assert.equal(result.mainUpdates[0].updates.Actual_Progress, 36);
  assert.equal(result.overallActual, 36);
});

test('quantity and duration methods use each immediate child’s own quantity or duration basis', () => {
  const x = fixture();
  x.tasks[0].Target_Quantity = 10; x.tasks[0].Actual_Quantity = 5;
  x.tasks[1].Target_Quantity = 30; x.tasks[1].Actual_Quantity = 15;
  x.tasks[2].Target_Quantity = 10; x.tasks[2].Actual_Quantity = 0;
  const quantity = calculate('P1', 'Quantity-Based Accomplishment', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(quantity.subActivityUpdates[0].updates.Actual_Progress, 50);
  x.tasks.forEach(task => { task.Baseline_Duration = 10; });
  const duration = calculate('P1', 'Duration-Based Weighting', x.mainWbs, x.activities, x.subActivities, x.tasks);
  assert.equal(duration.subActivityUpdates[0].updates.Actual_Progress, 80);
});

test('accepted-quantity mode returns unavailable when a child has no accepted quantity or target', () => {
  const x = fixture();
  const result = calculate('P1', 'Accepted Quantity-Based Accomplishment', x.mainWbs, x.activities, x.subActivities, x.tasks, {});
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, null);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, null);
});


test('requires Parent_ID when a Task explicitly declares Parent_Type', () => {
  const x = fixture();
  x.tasks[0].Parent_ID = '';
  assert.throws(() => calculate('P1', 'Approved Activity Weights', x.mainWbs, x.activities, x.subActivities, x.tasks), /Parent_Type but no explicit Parent_ID/);
});


test('Apps Script progress engine integrates child roll-up with source-input preservation and rollback', () => {
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  assert.match(database, /function initializeExecutionProgressInputs_\(/);
  assert.match(database, /calculateExecutionHierarchyProgress_\(\s*pid, method, mainWbsList, activities, executionSubActivities, executionTasks/);
  assert.match(database, /Reported_Planned_Progress/);
  assert.match(database, /Reported_Actual_Progress/);
  assert.match(database, /progressSnapshots\.subActivities/);
  assert.match(database, /progressSnapshots\.tasks/);
  assert.match(code, /function rollbackExecutionMutationAndRecalculate_\(/);
  assert.match(code, /recalculateProjectProgressEngine_\(projectId\)/);
});


test('Apps Script engine persists multi-level roll-up, preserves reported inputs, and restores parent input when child is archived', () => {
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const extract = (source, name) => {
    const start = source.indexOf('function ' + name + '(');
    assert.notEqual(start, -1, 'missing function ' + name);
    const open = source.indexOf('{', start);
    let depth = 0, end = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') depth++;
      if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    assert.notEqual(end, -1, 'unterminated function ' + name);
    return source.slice(start, end);
  };
  const tables = {
    Projects: [{ Project_ID: 'P1', Progress_Method: 'Approved Activity Weights', Overall_Planned_Progress: 0, Overall_Actual_Progress: 0 }],
    Main_WBS: [{ Project_ID: 'P1', Main_WBS_ID: 'M1', WBS_Weight: 100 }],
    Sub_WBS: [],
    Activities: [{ Project_ID: 'P1', Activity_ID: 'A1', Main_WBS_ID: 'M1', Activity_Weight: 60, Planned_Progress: 50, Actual_Progress: 40 }],
    Sub_Activities: [{ Project_ID: 'P1', Sub_Activity_ID: 'S1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Activity_Weight: 50, Planned_Progress: 20, Actual_Progress: 10 }],
    Tasks: [
      { Project_ID: 'P1', Task_ID: 'T1', Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'S1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Sub_Activity_ID: 'S1', Task_Weight: 50, Planned_Progress: 100, Actual_Progress: 80 },
      { Project_ID: 'P1', Task_ID: 'T2', Parent_Type: 'ACTIVITY', Parent_ID: 'A1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Task_Weight: 50, Planned_Progress: 60, Actual_Progress: 40 },
      { Project_ID: 'P1', Task_ID: 'T3', Parent_Type: 'MAIN_WBS', Parent_ID: 'M1', Main_WBS_ID: 'M1', Task_Weight: 40, Planned_Progress: 0, Actual_Progress: 0 }
    ]
  };
  const headers = ['Reported_Planned_Progress', 'Reported_Actual_Progress', 'Progress_Input_Initialized'];
  const sandbox = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'Sub_Activities', TASKS: 'Tasks' } },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: name => name === 'Missing' ? null : ({ getLastColumn: () => headers.length, getRange: () => ({ getValues: () => [headers] }) }) }),
    getOptionalTableRecords_: name => tables[name] || [],
    getTableRecords_: name => tables[name] || [],
    findRecordRowById_: (name, key, id) => (tables[name] || []).find(row => String(row[key]) === String(id)) || null,
    batchUpdateRecordsById_: (name, key, updates) => {
      (updates || []).forEach(change => {
        const row = (tables[name] || []).find(item => String(item[key]) === String(change.id));
        if (row) Object.assign(row, change.updates);
      });
      return (updates || []).length;
    },
    updateRecordById_: (name, key, id, updates) => {
      const row = (tables[name] || []).find(item => String(item[key]) === String(id));
      if (!row) throw new Error('missing row ' + name + ':' + id);
      Object.assign(row, updates);
      return { updated: row };
    },
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    getNowTimestamp_: () => '2026-12-04T00:00:00Z'
  };
  vm.createContext(sandbox);
  const progressSource = fs.readFileSync(path.join(__dirname, '..', 'ExecutionHierarchyProgress.gs'), 'utf8');
  vm.runInContext([
    extract(database, 'assertExecutionChildOwnership_'),
    extract(database, 'initializeExecutionProgressInputs_'),
    extract(progressSource, 'calculateExecutionHierarchyProgress_'),
    extract(database, 'recalculateProjectProgressEngine_'),
    'this.runEngine = recalculateProjectProgressEngine_;'
  ].join('\n'), sandbox);
  const first = sandbox.runEngine('P1');
  assert.equal(first.overallActual, 36);
  assert.equal(tables.Sub_Activities[0].Actual_Progress, 80);
  assert.equal(tables.Activities[0].Actual_Progress, 60);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 36);
  assert.equal(tables.Activities[0].Reported_Actual_Progress, 40);
  assert.equal(tables.Sub_Activities[0].Reported_Actual_Progress, 10);
  assert.equal(tables.Tasks[0].Reported_Actual_Progress, 80);

  tables.Tasks[0].Reported_Actual_Progress = 0;
  const zero = sandbox.runEngine('P1');
  assert.equal(zero.overallActual, 12);
  assert.equal(tables.Sub_Activities[0].Actual_Progress, 0);

  tables.Tasks[0].Is_Archived = 'TRUE';
  const archived = sandbox.runEngine('P1');
  assert.equal(archived.overallActual, 15);
  assert.equal(tables.Sub_Activities[0].Actual_Progress, 10);
});

test('Accepted Quantity progress supports quality acceptance at Activity, Sub-Activity, and Task leaves', () => {
  const x = fixture();
  x.mainWbs[0].Target_Quantity = 10;
  x.activities[0].Target_Quantity = 60;
  x.subActivities[0].Target_Quantity = 20;
  x.tasks.forEach(task => { task.Target_Quantity = 10; });
  const accepted = {
    'ACTIVITY:A1': 25,
    'SUB_ACTIVITY:S1': 10,
    'TASK:T1': 5,
    'TASK:T2': 5,
    'TASK:T3': 10
  };
  const result = calculate('P1', 'Accepted Quantity-Based Accomplishment',
    x.mainWbs, x.activities, x.subActivities, x.tasks, accepted);
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, 50);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, 50);
  assert.equal(result.mainUpdates[0].updates.Actual_Progress, 57.14);
  assert.equal(result.overallActual, 57.14);
});

test('Accepted Quantity progress does not double count parent acceptance when child branches exist', () => {
  const x = fixture();
  x.activities[0].Target_Quantity = 100;
  x.subActivities[0].Target_Quantity = 20;
  x.tasks[0].Target_Quantity = 10;
  x.tasks[1].Target_Quantity = 10;
  x.tasks[2].Target_Quantity = 10;
  const result = calculate('P1', 'Accepted Quantity-Based Accomplishment',
    x.mainWbs, x.activities, x.subActivities, x.tasks, {
      'TASK:T1': 10, 'TASK:T2': 10, 'TASK:T3': 10
    });
  assert.equal(result.subActivityUpdates[0].updates.Actual_Progress, 100);
  assert.equal(result.activityUpdates[0].updates.Actual_Progress, 100);
  assert.equal(result.mainUpdates[0].updates.Actual_Progress, 100);
});
