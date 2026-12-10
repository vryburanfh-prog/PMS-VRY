'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

test('Progress Log creation recovers the generated Log_ID when the insert helper throws after a partial write', () => {
  const body = extractFunction('apiSaveProgressLog');
  const insert = body.indexOf("logId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', 'LOG', 4, record)");
  const recovery = body.indexOf("if (!isUpdate) logId = logId || String(record.Log_ID || '').trim()");
  const deletion = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', [logId])");
  assert.ok(insert >= 0 && recovery > insert,
    'the generated Log_ID must be recovered from the mutated record in the catch path');
  assert.ok(deletion > recovery,
    'a partially inserted Progress Log must be removed using the recovered ID');
});

test('Progress Log create captures audit identity after Log_ID generation while update captures it before writes', () => {
  const body = extractFunction('apiSaveProgressLog');
  const updateSnapshot = body.indexOf("if (isUpdate) {\n    priorAuditIds =");
  const firstUpdate = body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, record)");
  const createInsert = body.indexOf("logId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES");
  const createSnapshot = body.indexOf("priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS)", createInsert);
  const createAudit = body.indexOf("writeAuditLog_(ctx, 'CREATE_PROGRESS_LOG'");
  assert.ok(updateSnapshot >= 0 && firstUpdate > updateSnapshot,
    'update audit history must be snapshotted before the first write');
  assert.ok(createInsert >= 0 && createSnapshot > createInsert && createAudit > createSnapshot,
    'create audit history must be snapshotted after the generated Log_ID is known');
  assert.match(body, /if \(!progressAuditSnapshotCaptured\) return/);
});

test('progress rollback refuses duplicate IDs and same-ID rows with foreign project ownership', () => {
  const vm = require('node:vm');
  const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = databaseSource.indexOf('function restoreProgressRowsIfUnchanged_(');
  const open = databaseSource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < databaseSource.length; i++) {
    if (databaseSource[i] === '{') depth++;
    if (databaseSource[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start);
  const helper = databaseSource.slice(start, end);
  function invoke(rows) {
    let invalidated = false, batchCalls = 0;
    const context = {
      invalidateTableCache_: () => { invalidated = true; },
      getTableRecords_: () => {
        assert.equal(invalidated, true, 'rollback must invalidate cache before reading current rows');
        return rows;
      },
      batchUpdateRecordsById_: (_tab, idField, updates) => {
        batchCalls++;
        updates.forEach(item => {
          const row = rows.find(value => String(value[idField]) === String(item.id));
          Object.assign(row, item.updates);
        });
      }
    };
    const restore = vm.runInNewContext('(' + helper + ')', context);
    return {
      run: () => restore('Activities', 'Activity_ID',
        [{ Activity_ID: 'A-1', Project_ID: 'P-1', Planned_Progress: 10, Actual_Progress: 20 }],
        { 'A-1': { Planned_Progress: 50, Actual_Progress: 60 } }, 'P-1'),
      batchCalls: () => batchCalls
    };
  }

  const validRows = [{ Activity_ID: 'A-1', Project_ID: 'P-1', Planned_Progress: 50, Actual_Progress: 60 }];
  const valid = invoke(validRows);
  assert.equal(valid.run(), 1);
  assert.equal(validRows[0].Planned_Progress, 10);
  assert.equal(validRows[0].Actual_Progress, 20);
  assert.equal(valid.batchCalls(), 1);

  const foreignRows = [{ Activity_ID: 'A-1', Project_ID: 'P-2', Planned_Progress: 50, Actual_Progress: 60 }];
  const foreign = invoke(foreignRows);
  assert.throws(() => foreign.run(), /changed project ownership/);
  assert.equal(foreign.batchCalls(), 0, 'foreign-owned same-ID rows must never receive rollback writes');

  const duplicateRows = [
    { Activity_ID: 'A-1', Project_ID: 'P-1', Planned_Progress: 50, Actual_Progress: 60 },
    { Activity_ID: 'A-1', Project_ID: 'P-1', Planned_Progress: 50, Actual_Progress: 60 }
  ];
  const duplicate = invoke(duplicateRows);
  assert.throws(() => duplicate.run(), /missing or duplicated/);
  assert.equal(duplicate.batchCalls(), 0, 'duplicate IDs must block rollback writes');
});


test('Progress Log create rollback deletes only the exact persisted after-image and verifies deletion', () => {
  const body = extractFunction('apiSaveProgressLog');
  assert.match(body, /progressLogAfterImage = findRecordRowById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId\)/);
  assert.match(body, /if \(!progressLogAfterImage \|\| String\(progressLogAfterImage\.Log_ID \|\| ''\)\.trim\(\) !== String\(logId\)\)/);
  const rollbackStart = body.indexOf("attemptRollback('new progress log'");
  const rollbackEnd = body.indexOf("if (activitySnapshot && record.Activity_ID)", rollbackStart);
  const rollback = body.slice(rollbackStart, rollbackEnd);
  assert.match(rollback, /const currentProgressLog = findRecordRowById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId\)/);
  assert.match(rollback, /if \(!progressLogAfterImage\)/);
  assert.match(rollback, /currentProgressLog\[key\] !== progressLogAfterImage\[key\]/);
  assert.match(rollback, /automatic deletion was refused/);
  assert.match(rollback, /findRecordRowById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId\)\)/);
  assert.match(rollback, /Created Progress Log remained after rollback deletion/);
});



test('Progress Log save verifies create/update and linked Activity after-images before audit or roll-up', () => {
  const body = extractFunction('apiSaveProgressLog');
  const updateWrite = body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, record)");
  const updateRead = body.indexOf("progressPersistedFieldsMatch_(persistedProgressLog, record, Object.keys(record))");
  const updateAudit = body.indexOf("writeAuditLog_(ctx, 'UPDATE_PROGRESS_LOG'");
  assert.ok(updateWrite >= 0 && updateRead > updateWrite && updateAudit > updateRead,
    'Progress Log update must verify its persisted after-image before audit append');
  const createRead = body.indexOf("progressPersistedFieldsMatch_(progressLogAfterImage, record, Object.keys(record))");
  const createAudit = body.indexOf("writeAuditLog_(ctx, 'CREATE_PROGRESS_LOG'");
  assert.ok(createRead >= 0 && createAudit > createRead,
    'Progress Log create must verify all intended fields before audit append');
  const activityWrite = body.indexOf("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', record.Activity_ID, actPatch)");
  const activityRead = body.indexOf("progressPersistedFieldsMatch_(persistedActivity, activityExpectedAfterImage, Object.keys(actPatch))");
  const rollup = body.indexOf("rollupSummary = recalculateProjectProgressEngine_(pid)", activityRead);
  assert.ok(activityWrite >= 0 && activityRead > activityWrite && rollup > activityRead,
    'linked Activity must be verified before progress roll-up');
});

test('Progress review uses compare-before-restore and verifies both persisted after-images', () => {
  const body = extractFunction('apiReviewProgressLog');
  assert.match(body, /progressPersistedFieldsMatch_\(persistedLog, expectedLogAfterImage, Object\.keys\(patch\)\)/);
  assert.match(body, /progressPersistedFieldsMatch_\(persistedActivity, expectedActivityAfterImage, Object\.keys\(actPatch\)\)/);
  assert.match(body, /restoreProgressLogIfUnchanged_\(logId, pid, prevClean, expectedLogAfterImage\)/);
  assert.match(body, /restoreProgressLogActivityIfUnchanged_\(existing\.Activity_ID, pid, activitySnapshot, expectedActivityAfterImage\)/);
  assert.match(body, /restored hierarchy progress/);
  assert.doesNotMatch(body, /updateRecordById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId, existing\)/,
    'review rollback must not blindly overwrite a Progress Log changed by another transaction');
  assert.doesNotMatch(body, /updateRecordById_\(DB_CONFIG\.TABS\.ACTIVITIES, 'Activity_ID', existing\.Activity_ID, \{/,
    'review rollback must use the compare-before-restore helper for Activity fields');
});

test('progress persisted-field comparison normalizes checkbox, numeric and date representations', () => {
  const vm = require('node:vm');
  const helper = extractFunction('progressPersistedFieldsMatch_');
  const context = {
    getMasterSpreadsheet_: () => ({ getSpreadsheetTimeZone: () => 'Asia/Shanghai' }),
    formatDatabaseCellValue_: value => value.toISOString().slice(0, 10)
  };
  const matches = vm.runInNewContext('(' + helper + ')', context);
  assert.equal(matches({
    Progress_Input_Initialized: true, Reported_Progress_Pct: 50, Log_Date: new Date('2026-12-10T00:00:00Z')
  }, {
    Progress_Input_Initialized: 'TRUE', Reported_Progress_Pct: '50.0', Log_Date: '2026-12-10'
  }, ['Progress_Input_Initialized', 'Reported_Progress_Pct', 'Log_Date']), true);
  assert.equal(matches({ Approval_Status: 'Approved' }, { Approval_Status: 'Rejected' }, ['Approval_Status']), false);
});

test('Progress Log update rollback restores only transaction fields and preserves unrelated edits', () => {
  const vm = require('node:vm');
  const start = source.indexOf('function restoreProgressLogIfUnchanged_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'Progress Log compare-before-restore helper must exist');
  const helper = source.slice(start, end);
  function invoke(currentRow) {
    let updates = [];
    const context = {
      DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
      invalidateTableCache_: () => {},
      findRecordRowById_: (_tab, field, id) => {
        const matches = currentRow.filter(row => String(row[field]) === String(id));
        if (matches.length > 1) throw new Error('Duplicate Log_ID');
        return matches[0] || null;
      },
      updateRecordById_: (_tab, field, id, patch) => {
        updates.push(patch);
        Object.assign(currentRow.find(row => String(row[field]) === String(id)), patch);
      }
    };
    return { run: () => vm.runInNewContext('(' + helper + ')', context)(
      'LOG-1', 'P-1',
      { Log_ID: 'LOG-1', Project_ID: 'P-1', Notes: 'before', Approval_Status: 'Submitted' },
      { Log_ID: 'LOG-1', Project_ID: 'P-1', Notes: 'after', Approval_Status: 'Submitted' }
    ), updates: () => updates };
  }
  const rows = [{ Log_ID: 'LOG-1', Project_ID: 'P-1', Notes: 'after', Approval_Status: 'Submitted', Manual_Note: 'keep me' }];
  const valid = invoke(rows);
  assert.equal(valid.run(), 1);
  assert.equal(rows[0].Notes, 'before');
  assert.equal(rows[0].Manual_Note, 'keep me');
  assert.equal(valid.updates().length, 1);

  const changedRows = [{ Log_ID: 'LOG-1', Project_ID: 'P-1', Notes: 'manual edit', Approval_Status: 'Submitted' }];
  const changed = invoke(changedRows);
  assert.throws(() => changed.run(), /changed outside this transaction/);
  assert.equal(changedRows[0].Notes, 'manual edit');
  assert.equal(changed.updates().length, 0);
});

test('Progress Log update API delegates rollback to the compare-before-restore helper', () => {
  const body = extractFunction('apiSaveProgressLog');
  assert.match(body, /restoreProgressLogIfUnchanged_\(logId, pid, prevClean, record\)/);
  assert.doesNotMatch(body, /attemptRollback\('progress log', function \(\) \{\s*updateRecordById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', logId, existing\)/);
});


test('Progress Log linked Activity rollback preserves unrelated edits and refuses unexpected patch-field changes', () => {
  const vm = require('node:vm');
  const start = source.indexOf('function restoreProgressLogActivityIfUnchanged_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'linked Activity compare-before-restore helper must exist');
  const helper = source.slice(start, end);
  function run(rows) {
    let updates = [];
    const context = {
      DB_CONFIG: { TABS: { ACTIVITIES: 'Activities' } },
      invalidateTableCache_: () => {},
      findRecordRowById_: (_tab, field, id) => {
        const matches = rows.filter(row => String(row[field]) === String(id));
        if (matches.length > 1) throw new Error('Duplicate Activity_ID');
        return matches[0] || null;
      },
      updateRecordById_: (_tab, field, id, patch) => {
        updates.push(patch);
        Object.assign(rows.find(row => String(row[field]) === String(id)), patch);
      }
    };
    const restore = vm.runInNewContext('(' + helper + ')', context);
    return { result: () => restore('A-1', 'P-1',
      { Activity_ID: 'A-1', Project_ID: 'P-1', Actual_Progress: 10, Status: 'In Progress' },
      { Actual_Progress: 50, Status: 'Completed' }), updates: () => updates };
  }
  const rows = [{ Activity_ID: 'A-1', Project_ID: 'P-1', Actual_Progress: 50, Status: 'Completed', Manual_Note: 'keep' }];
  const valid = run(rows);
  assert.equal(valid.result(), 2);
  assert.equal(rows[0].Actual_Progress, 10);
  assert.equal(rows[0].Status, 'In Progress');
  assert.equal(rows[0].Manual_Note, 'keep');

  const changedRows = [{ Activity_ID: 'A-1', Project_ID: 'P-1', Actual_Progress: 75, Status: 'Completed' }];
  const changed = run(changedRows);
  assert.throws(() => changed.result(), /changed outside the Progress Log transaction/);
  assert.equal(changedRows[0].Actual_Progress, 75);
  assert.equal(changed.updates().length, 0);
});

test('Progress Log API delegates linked Activity rollback to compare-before-restore', () => {
  const body = extractFunction('apiSaveProgressLog');
  assert.match(body, /activityExpectedAfterImage = Object\.assign\(\{\}, actPatch\)/);
  assert.match(body, /restoreProgressLogActivityIfUnchanged_\(record\.Activity_ID, pid, activitySnapshot, activityExpectedAfterImage\)/);
  assert.doesNotMatch(body, /attemptRollback\('linked activity', function \(\) \{\s*updateRecordById_\(DB_CONFIG\.TABS\.ACTIVITIES, 'Activity_ID', record\.Activity_ID/);
});
