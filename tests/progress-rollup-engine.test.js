'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8').replace(/\r\n/g, '\n');
const engineMatch = databaseSource.match(/function recalculateProjectProgressEngine_\(projectId\) \{[\s\S]*?\n\}\n/);
const rollbackHelperMatch = databaseSource.match(/function restoreProgressRowsIfUnchanged_\(tabName, idField, snapshots, expectedById, projectId\) \{[\s\S]*?\n\}\n/);
assert.ok(engineMatch, 'expected the Apps Script project progress roll-up engine');
assert.ok(rollbackHelperMatch, 'expected guarded progress snapshot compensation helper');

function runRollup({ method = 'Approved Activity Weights', main = {}, sub = [], activities = [], failMainWriteOnce = false } = {}) {
  const tables = {
    Projects: [{ Project_ID: 'P-1', Progress_Method: method, Overall_Planned_Progress: 88, Overall_Actual_Progress: 77 }],
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1', WBS_Weight: 100, ...main }],
    Sub_WBS: sub.map(row => ({ Project_ID: 'P-1', ...row })),
    Activities: activities.map(row => ({ Project_ID: 'P-1', Main_WBS_ID: 'M-1', ...row }))
  };
  const ids = { Projects: 'Project_ID', Main_WBS: 'Main_WBS_ID', Sub_WBS: 'Sub_WBS_ID', Activities: 'Activity_ID' };
  let shouldFailMainWrite = failMainWriteOnce;
  const sandbox = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => true }),
    getOptionalTableRecords_: name => tables[name] || [],
    getTableRecords_: name => tables[name] || [],
    invalidateTableCache_: () => true,
    findRecordRowById_: (name, key, id) => (tables[name] || []).find(row => String(row[key]) === String(id)) || null,
    batchUpdateRecordsById_: (name, key, updates) => {
      (updates || []).forEach(change => {
        const row = (tables[name] || []).find(item => String(item[key]) === String(change.id));
        if (row) Object.assign(row, change.updates);
      });
      if (name === 'Main_WBS' && shouldFailMainWrite) {
        shouldFailMainWrite = false;
        throw new Error('simulated Main WBS batch-write failure');
      }
    },
    updateRecordById_: (name, key, id, updates) => {
      const row = (tables[name] || []).find(item => String(item[key]) === String(id));
      if (!row) throw new Error('missing row ' + name + ':' + id);
      const previous = { ...row };
      Object.assign(row, updates);
      return { previous, updated: row };
    },
    assertExecutionChildOwnership_: () => {},
    getNowTimestamp_: () => '2026-12-03T00:00:00Z'
  };
  vm.createContext(sandbox);
  vm.runInContext(rollbackHelperMatch[0] + '\n' + engineMatch[0] + '\nthis.runEngine = recalculateProjectProgressEngine_;', sandbox);
  let result = null;
  let error = null;
  try {
    result = sandbox.runEngine('P-1');
  } catch (caught) {
    error = caught;
  }
  return { result, error, tables };
}

test('unsupported progress methods fail closed without mutating stored progress', () => {
  const { result, error, tables } = runRollup({
    method: 'Unapproved Progress Formula',
    main: { Planned_Progress: 12, Actual_Progress: 13 },
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 50, Actual_Progress: 60 }]
  });
  assert.equal(result, null);
  assert.match(error && error.message, /Unsupported Progress_Method/);
  assert.equal(tables.Main_WBS[0].Planned_Progress, 12);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 13);
  assert.equal(tables.Projects[0].Overall_Planned_Progress, 88);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, 77);
});

test('referenced legacy hierarchy links fail closed while unreferenced sample rows are ignored', () => {
  const orphanActivity = runRollup({
    main: { Planned_Progress: 12, Actual_Progress: 13 },
    sub: [{ Sub_WBS_ID: 'S-1', Parent_Main_WBS_ID: 'M-OTHER', Planned_Progress: 14, Actual_Progress: 15 }],
    activities: [{ Activity_ID: 'A-1', Sub_WBS_ID: 'S-1',
      Activity_Weight: 100, Planned_Progress: 50, Actual_Progress: 60 }]
  });
  assert.match(orphanActivity.error && orphanActivity.error.message, /legacy Sub WBS with a missing or cross-project Main WBS parent/);
  assert.equal(orphanActivity.tables.Main_WBS[0].Planned_Progress, 12);
  assert.equal(orphanActivity.tables.Projects[0].Overall_Actual_Progress, 77);

  const unreferencedSample = runRollup({
    main: { Planned_Progress: 12, Actual_Progress: 13 },
    sub: [{ Sub_WBS_ID: 'S-OLD', Parent_Main_WBS_ID: 'M-OTHER', Planned_Progress: 14, Actual_Progress: 15 }],
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 50, Actual_Progress: 60 }]
  });
  assert.equal(unreferencedSample.error, null);
  assert.equal(unreferencedSample.result.overallActual, 60);
  assert.equal(unreferencedSample.tables.Sub_WBS[0].Actual_Progress, 15);
});

test('partial Main WBS write failure restores prior Main WBS and Project progress without mutating legacy Sub WBS', () => {
  const { error, tables } = runRollup({
    main: { Planned_Progress: 12, Actual_Progress: 13 },
    sub: [{ Sub_WBS_ID: 'S-1', Parent_Main_WBS_ID: 'M-1', WBS_Weight: 100,
      Planned_Progress: 14, Actual_Progress: 15 }],
    activities: [{ Activity_ID: 'A-1', Sub_WBS_ID: 'S-1', Activity_Weight: 100,
      Planned_Progress: 50, Actual_Progress: 60 }],
    failMainWriteOnce: true
  });
  assert.match(error && error.message, /simulated Main WBS batch-write failure/);
  assert.equal(tables.Sub_WBS[0].Planned_Progress, 14);
  assert.equal(tables.Sub_WBS[0].Actual_Progress, 15);
  assert.equal(tables.Main_WBS[0].Planned_Progress, 12);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 13);
  assert.equal(tables.Projects[0].Overall_Planned_Progress, 88);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, 77);
});

test('missing actual progress remains unavailable through activity, WBS and project roll-ups', () => {
  const { result, tables } = runRollup({
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 35, Actual_Progress: '' }]
  });
  assert.equal(result.overallPlanned, 35);
  assert.equal(result.overallActual, null);
  assert.equal(tables.Main_WBS[0].Planned_Progress, 35);
  assert.equal(tables.Main_WBS[0].Actual_Progress, null);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, null);
});

test('missing or invalid weight does not silently become a default weight of one', () => {
  for (const weight of ['', null, -1, 'not-a-number']) {
    const { result, tables } = runRollup({
      activities: [{ Activity_ID: 'A-1', Activity_Weight: weight, Planned_Progress: 50, Actual_Progress: 50 }]
    });
    assert.equal(result.overallPlanned, null);
    assert.equal(result.overallActual, null);
    assert.equal(tables.Projects[0].Overall_Actual_Progress, null);
  }
});

test('a genuine 0% remains zero, including when status is Completed', () => {
  const { result, tables } = runRollup({
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 0, Actual_Progress: 0, Status: 'Completed' }]
  });
  assert.equal(result.overallPlanned, 0);
  assert.equal(result.overallActual, 0);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 0);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, 0);
});

test('manually approved WBS weights preserve unavailable progress rather than clamping it to zero', () => {
  const { result, tables } = runRollup({
    method: 'Manually Approved WBS Weights',
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 42, Actual_Progress: '' }]
  });
  assert.equal(result.overallPlanned, 42);
  assert.equal(result.overallActual, null);
  assert.equal(tables.Main_WBS[0].Actual_Progress, null);
});

test('quantity-based progress is unavailable when actual quantity is missing', () => {
  const { result, tables } = runRollup({
    method: 'Quantity-Based Accomplishment',
    main: { Target_Quantity: 10 },
    sub: [{ Sub_WBS_ID: 'S-1', Parent_Main_WBS_ID: 'M-1', Target_Quantity: 10 }],
    activities: [{ Activity_ID: 'A-1', Sub_WBS_ID: 'S-1', Activity_Weight: 10, Target_Quantity: 10, Actual_Quantity: '', Planned_Progress: 20, Actual_Progress: 20 }]
  });
  assert.equal(result.overallPlanned, 20);
  assert.equal(result.overallActual, null);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, null);
});

test('quantity-based accomplishment measures direct Main WBS activities from actual quantity', () => {
  const { result, tables } = runRollup({
    method: 'Quantity-Based Accomplishment',
    main: { Target_Quantity: 10 },
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 10, Target_Quantity: 10, Actual_Quantity: 4, Planned_Progress: 20, Actual_Progress: 10 }]
  });
  assert.equal(result.overallActual, 40);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 40);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, 40);
});

test('duration-based weighting withholds results when a required duration is missing', () => {
  const { result, tables } = runRollup({
    method: 'Duration-Based Weighting',
    main: { Baseline_Duration: 2 },
    activities: [{ Activity_ID: 'A-1', Baseline_Duration: '', Planned_Progress: 20, Actual_Progress: 30 }]
  });
  assert.equal(result.overallPlanned, null);
  assert.equal(result.overallActual, null);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, null);
});

test('out-of-range progress remains unavailable instead of being clamped', () => {
  const { result, tables } = runRollup({
    activities: [{ Activity_ID: 'A-1', Activity_Weight: 100, Planned_Progress: 101, Actual_Progress: -1 }]
  });
  assert.equal(result.overallPlanned, null);
  assert.equal(result.overallActual, null);
  assert.equal(tables.Projects[0].Overall_Actual_Progress, null);
});


test('legacy Sub WBS rows are lookup-only and never receive progress roll-ups', () => {
  const { result, tables } = runRollup({
    sub: [{ Sub_WBS_ID: 'S-1', Parent_Main_WBS_ID: 'M-1', WBS_Weight: 100,
      Planned_Progress: 14, Actual_Progress: 15 }],
    activities: [{ Activity_ID: 'A-1', Sub_WBS_ID: 'S-1', Activity_Weight: 100,
      Planned_Progress: 50, Actual_Progress: 60 }]
  });
  assert.equal(result.overallPlanned, 50);
  assert.equal(result.overallActual, 60);
  assert.equal(result.subUpdated, 0);
  assert.equal(tables.Main_WBS[0].Actual_Progress, 60);
  assert.equal(tables.Sub_WBS[0].Planned_Progress, 14);
  assert.equal(tables.Sub_WBS[0].Actual_Progress, 15);
});
