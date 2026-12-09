const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');

test('bulk database insert invalidates table cache after successful write', () => {
  const start = database.indexOf('function insertRecords_(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.notEqual(start, -1, 'insertRecords_ helper must exist');
  const helper = database.slice(start, end === -1 ? database.length : end);
  const writeIndex = helper.indexOf('.setValues(rows)');
  const invalidateIndex = helper.indexOf('invalidateTableCache_(tabName)');
  assert.notEqual(writeIndex, -1, 'bulk insert must write rows');
  assert.ok(invalidateIndex > writeIndex, 'cache invalidation must occur after successful write');
  assert.match(database, /DB_CACHEABLE_TABS_\s*=\s*\['Role_Permissions',\s*'System_Settings'\]/);
});


test('bulk database update invalidates table cache after successful writes', () => {
  const start = database.indexOf('function batchUpdateRecordsById_(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.notEqual(start, -1, 'batchUpdateRecordsById_ helper must exist');
  const helper = database.slice(start, end === -1 ? database.length : end);
  const writeIndex = helper.indexOf('.setValues([planned.run.map');
  const invalidateIndex = helper.indexOf('invalidateTableCache_(tabName)');
  const returnIndex = helper.indexOf('return updatedCount;');
  assert.notEqual(writeIndex, -1, 'bulk update must write changed columns');
  assert.ok(invalidateIndex > writeIndex && returnIndex > invalidateIndex,
    'cache invalidation must follow successful writes and precede the return');
  assert.match(helper, /if \(attemptedWrites\.length\) invalidateTableCache_\(tabName\)/);
});


function databaseHelper(name) {
  const start = database.indexOf('function ' + name + '(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0, name + ' must exist');
  return database.slice(start, end < 0 ? database.length : end);
}

test('shared database lookup and row mutation helpers reject duplicate IDs before acting', () => {
  const find = databaseHelper('findRecordRowById_');
  assert.match(find, /matchingRows\.length > 1/);
  assert.match(find, /Duplicate .* found in/);
  assert.ok(find.indexOf('matchingRows.length > 1') < find.indexOf('return record'));

  const update = databaseHelper('updateRecordById_');
  assert.match(update, /matchingRows\.length !== 1/);
  assert.ok(update.indexOf('matchingRows.length !== 1') < update.indexOf('.setValues('),
    'single-row updates must reject duplicate IDs before writing');

  const remove = databaseHelper('deleteRecordById_');
  assert.match(remove, /matchingRows\.length !== 1/);
  assert.ok(remove.indexOf('matchingRows.length !== 1') < remove.indexOf('sheet.deleteRow('),
    'single-row deletion must reject duplicate IDs before deleting');

  const bulkDelete = databaseHelper('deleteRecordsByIds_');
  assert.match(bulkDelete, /matchCounts\[rowId\] > 1/);
  assert.ok(bulkDelete.indexOf('matchCounts[rowId] > 1') < bulkDelete.indexOf('sheet.deleteRows('),
    'bulk deletion must preflight every requested identity before deleting');

  const bulkUpdate = databaseHelper('batchUpdateRecordsById_');
  assert.match(bulkUpdate, /Duplicate .* in bulk update request/);
  assert.match(bulkUpdate, /matchCounts\[rowId\] > 1/);
  assert.ok(bulkUpdate.indexOf('matchCounts[rowId] > 1') < bulkUpdate.indexOf('.setValues([planned.run.map'),
    'bulk updates must reject duplicate table identities before writing');
});


test('single-record update invalidates the table cache after a successful write', () => {
  const helper = databaseHelper('updateRecordById_');
  const grid = [['Record_ID', 'Value'], ['R-1', 'before']];
  const invalidated = [];
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows)
          .map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: tabName => invalidated.push(tabName)
  };
  vm.runInNewContext(helper, context);
  const result = context.updateRecordById_('Users', 'Record_ID', 'R-1', { Value: 'after' });
  assert.equal(grid[1][1], 'after');
  assert.deepEqual(invalidated, ['Users'], 'successful single-record updates must invalidate the affected table cache once');
  assert.equal(result.previous.Value, 'before');
  assert.equal(result.updated.Value, 'after');
});

test('single-record updates reject primary-key mutation before any sheet write', () => {
  const helper = databaseHelper('updateRecordById_');
  const grid = [['Record_ID', 'Value'], ['R-1', 'before']];
  let writes = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows)
          .map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          writes++;
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.updateRecordById_('Users', 'Record_ID', 'R-1',
    { Record_ID: 'R-2', Value: 'after' }), /Primary key column "Record_ID" is immutable/);
  assert.deepEqual(grid, [['Record_ID', 'Value'], ['R-1', 'before']]);
  assert.equal(writes, 0, 'primary-key mutation must be rejected before the first write');
});

test('single-record updates may pass the unchanged primary key without mutating identity', () => {
  const helper = databaseHelper('updateRecordById_');
  const grid = [['Record_ID', 'Value'], ['R-1', 'before']];
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows)
          .map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  context.updateRecordById_('Users', 'Record_ID', 'R-1',
    { Record_ID: 'R-1', Value: 'after' });
  assert.deepEqual(grid, [['Record_ID', 'Value'], ['R-1', 'after']]);
});

test('bulk record updates reject primary-key mutation during preflight before any write', () => {
  const helper = databaseHelper('batchUpdateRecordsById_');
  const grid = [['Record_ID', 'Value'], ['R-1', 'before'], ['R-2', 'keep']];
  let writes = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows)
          .map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          writes++;
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.batchUpdateRecordsById_('Users', 'Record_ID', [
    { id: 'R-1', updates: { Value: 'changed' } },
    { id: 'R-2', updates: { Record_ID: 'R-3', Value: 'must-not-write' } }
  ]), /Primary key column "Record_ID" is immutable/);
  assert.deepEqual(grid, [['Record_ID', 'Value'], ['R-1', 'before'], ['R-2', 'keep']]);
  assert.equal(writes, 0, 'the entire bulk request must be preflighted before any row write');
});

test('bulk record updates allow an unchanged primary key alongside ordinary field updates', () => {
  const helper = databaseHelper('batchUpdateRecordsById_');
  const grid = [['Record_ID', 'Value'], ['R-1', 'before']];
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows)
          .map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  context.batchUpdateRecordsById_('Users', 'Record_ID', [
    { id: 'R-1', updates: { Record_ID: 'R-1', Value: 'after' } }
  ]);
  assert.deepEqual(grid, [['Record_ID', 'Value'], ['R-1', 'after']]);
});

test('multi-sheet transaction ID preflight rejects missing, repeated, or ambiguous record IDs', () => {
  const start = database.indexOf('function assertUniqueRecordIdsForMutation_(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'assertUniqueRecordIdsForMutation_ must exist');
  const helper = database.slice(start, end);
  assert.match(helper, /if \(!id\)/);
  assert.match(helper, /if \(seen\[id\]\)/);
  assert.match(helper, /matches\.length !== 1/);
  assert.ok(helper.indexOf('matches.length !== 1') < helper.lastIndexOf('return true'));
});


test('single-record update compensates all attempted column runs when a later write persists then throws', () => {
  const helper = databaseHelper('updateRecordById_');
  const original = [
    ['Record_ID', 'A', 'B', 'C'],
    ['R-1', 'old-A', 'keep-B', 'old-C']
  ];
  const grid = original.map(row => row.slice());
  const writes = [];
  let injected = false;
  let invalidations = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          writes.push({ row, column, values: values.map(value => value.slice()) });
          for (let r = 0; r < values.length; r++) {
            for (let c = 0; c < values[r].length; c++) {
              grid[row - 1 + r][column - 1 + c] = values[r][c];
            }
          }
          if (column === 4 && !injected) {
            injected = true;
            throw new Error('simulated write persisted before transport failure');
          }
        }
      };
    }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => {} };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidations++; }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.updateRecordById_('Users', 'Record_ID', 'R-1', { A: 'new-A', C: 'new-C' }),
    /simulated write persisted before transport failure/);
  assert.deepEqual(grid, original, 'both the successful first run and persist-then-throw run must be restored');
  assert.deepEqual(JSON.parse(JSON.stringify(writes.map(write => [write.row, write.column, write.values[0]]))), [
    [2, 2, ['new-A']],
    [2, 4, ['new-C']],
    [2, 4, ['old-C']],
    [2, 2, ['old-A']]
  ], 'compensation must include the throwing run and restore runs in reverse order');
  assert.equal(invalidations, 1, 'cache must be invalidated after the compensated write failure');
});


test('bulk record update compensates earlier rows when a later row write persists then throws', () => {
  const helper = databaseHelper('batchUpdateRecordsById_');
  const original = [
    ['Record_ID', 'Value'],
    ['R-1', 'old-1'],
    ['R-2', 'old-2']
  ];
  const grid = original.map(row => row.slice());
  const writes = [];
  let injected = false;
  let invalidations = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          writes.push({ row, column, values: values.map(value => value.slice()) });
          for (let r = 0; r < values.length; r++) {
            for (let c = 0; c < values[r].length; c++) {
              grid[row - 1 + r][column - 1 + c] = values[r][c];
            }
          }
          if (row === 3 && !injected) {
            injected = true;
            throw new Error('simulated second-row write persisted before failure');
          }
        }
      };
    }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => {} };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidations++; }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.batchUpdateRecordsById_('Users', 'Record_ID', [
    { id: 'R-1', updates: { Value: 'new-1' } },
    { id: 'R-2', updates: { Value: 'new-2' } }
  ]), /simulated second-row write persisted before failure/);
  assert.deepEqual(grid, original, 'all rows written before or during the failed batch must be restored');
  assert.deepEqual(JSON.parse(JSON.stringify(writes.map(write => [write.row, write.column, write.values[0]]))), [
    [2, 2, ['new-1']],
    [3, 2, ['new-2']],
    [3, 2, ['old-2']],
    [2, 2, ['old-1']]
  ], 'bulk compensation must restore the throwing row and earlier rows in reverse order');
  assert.equal(invalidations, 1, 'cache must be invalidated after the compensated bulk failure');
});


test('bulk deletion restores earlier and persist-then-throw row groups with formulas intact', () => {
  const helper = databaseHelper('deleteRecordsByIds_');
  const original = [
    ['Record_ID', 'Value', 'Calculated'],
    ['R-1', 'keep-1', ''],
    ['D-1', 'delete-1', '=1+1'],
    ['R-2', 'keep-2', ''],
    ['D-2', 'delete-2', '=2+2']
  ];
  const grid = original.map(row => row.slice());
  const formulas = original.map(row => row.map(value => typeof value === 'string' && value.startsWith('=') ? value : ''));
  const events = [];
  let injected = false;
  let invalidations = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getMaxRows: () => 30,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        getFormulas() {
          return formulas.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        },
        setFormula(formula) { formulas[row - 1][column - 1] = formula; }
      };
    },
    deleteRows(start, count) {
      events.push('delete:' + start + ':' + count);
      grid.splice(start - 1, count);
      formulas.splice(start - 1, count);
      if (start === 3 && !injected) {
        injected = true;
        throw new Error('simulated delete persisted before transport failure');
      }
    },
    insertRowsBefore(start, count) {
      events.push('insert:' + start + ':' + count);
      for (let i = 0; i < count; i++) {
        grid.splice(start - 1, 0, Array(original[0].length).fill(''));
        formulas.splice(start - 1, 0, Array(original[0].length).fill(''));
      }
    }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => {} };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidations++; }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.deleteRecordsByIds_('Users', 'Record_ID', ['D-1', 'D-2']),
    /simulated delete persisted before transport failure/);
  assert.deepEqual(grid, original, 'all deleted rows must be restored at their original positions');
  assert.deepEqual(formulas, original.map(row => row.map(value =>
    typeof value === 'string' && value.startsWith('=') ? value : '')),
    'formula cells must be restored as formulas, not calculated values');
  assert.equal(invalidations, 1, 'cache must be invalidated after compensated deletion failure');
  assert.ok(events.includes('insert:3:1'));
  assert.ok(events.includes('insert:5:1'));
});


test('single-record deletion restores a row when delete persists and then throws', () => {
  const helper = databaseHelper('deleteRecordById_');
  const original = [
    ['Record_ID', 'Value', 'Calculated'],
    ['R-1', 'keep', ''],
    ['D-1', 'delete-me', '2']
  ];
  const originalFormulas = [
    ['', '', ''],
    ['', '', ''],
    ['', '', '=1+1']
  ];
  const grid = original.map(row => row.slice());
  const formulas = originalFormulas.map(row => row.slice());
  const events = [];
  let invalidations = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getMaxRows: () => 20,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        getFormulas() {
          return formulas.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
        },
        setFormula(formula) { formulas[row - 1][column - 1] = formula; }
      };
    },
    deleteRow(row) {
      events.push('delete:' + row);
      grid.splice(row - 1, 1);
      formulas.splice(row - 1, 1);
      throw new Error('simulated single delete persisted before transport failure');
    },
    insertRowsBefore(row, count) {
      events.push('insert:' + row + ':' + count);
      for (let i = 0; i < count; i++) {
        grid.splice(row - 1, 0, Array(original[0].length).fill(''));
        formulas.splice(row - 1, 0, Array(original[0].length).fill(''));
      }
    }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => events.push('unlock') };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidations++; }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.deleteRecordById_('Users', 'Record_ID', 'D-1'),
    /simulated single delete persisted before transport failure/);
  assert.deepEqual(grid, original, 'deleted row must be restored at its original position');
  assert.deepEqual(formulas, originalFormulas, 'formula must be restored as a formula');
  assert.equal(invalidations, 1);
  assert.ok(events.includes('insert:3:1'));
  assert.ok(events.includes('unlock'));
});


test('bulk database insert removes an appended range when setValues persists then throws', () => {
  const helper = databaseHelper('insertRecords_');
  const grid = [
    ['Record_ID', 'Value'],
    ['EXISTING', 'keep']
  ];
  let invalidations = 0;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          values.forEach(valuesRow => grid.push(valuesRow.slice()));
          throw new Error('simulated bulk append persisted before transport failure');
        }
      };
    },
    deleteRows(start, count) { grid.splice(start - 1, count); }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => {} };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidations++; }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.insertRecords_('Users', [
    { Record_ID: 'NEW-1', Value: 'one' },
    { Record_ID: 'NEW-2', Value: 'two' }
  ]), /simulated bulk append persisted before transport failure/);
  assert.deepEqual(grid, [
    ['Record_ID', 'Value'],
    ['EXISTING', 'keep']
  ], 'persisted bulk append must be removed without disturbing existing rows');
  assert.equal(invalidations, 1);
});

test('bulk update refuses to overwrite an intervening edit during compensation', () => {
  const helper = databaseHelper('batchUpdateRecordsById_');
  const original = [
    ['Record_ID', 'Value'],
    ['R-1', 'old-1'],
    ['R-2', 'old-2']
  ];
  const grid = original.map(row => row.slice());
  let injected = false;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
          if (row === 3 && !injected) {
            injected = true;
            grid[1][1] = 'external-edit';
            throw new Error('simulated later-row write failure');
          }
        }
      };
    }
  };
  const lock = { hasLock: () => false, waitLock: () => {}, releaseLock: () => {} };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.batchUpdateRecordsById_('Users', 'Record_ID', [
    { id: 'R-1', updates: { Value: 'new-1' } },
    { id: 'R-2', updates: { Value: 'new-2' } }
  ]), /rollback was incomplete.*Target cells changed after the attempted write/);
  assert.equal(grid[1][1], 'external-edit',
    'compensation must preserve the intervening edit rather than overwrite it with the old snapshot');
  assert.equal(grid[2][1], 'old-2',
    'the failed write whose cells still match the transaction output must be compensated');
});

test('progress snapshot compensation restores only fields still matching the expected recalculation image', () => {
  const helper = databaseHelper('restoreProgressRowsIfUnchanged_');
  const rows = {
    'P-1': { Project_ID: 'P-1', Overall_Actual_Progress: 10, Updated_At: 'before', Description: 'keep' }
  };
  const context = {
    invalidateTableCache_: () => true,
    getTableRecords_: () => Object.values(rows),
    batchUpdateRecordsById_: (tab, field, updates) => {
      updates.forEach(item => Object.assign(rows[item.id], item.updates));
      return updates.length;
    }
  };
  vm.runInNewContext(helper, context);
  const before = [{ Project_ID: 'P-1', Overall_Actual_Progress: 10, Updated_At: 'before', Description: 'keep' }];
  rows['P-1'].Overall_Actual_Progress = 65;
  rows['P-1'].Updated_At = 'after';
  rows['P-1'].Description = 'external description edit';
  const restored = context.restoreProgressRowsIfUnchanged_('Projects', 'Project_ID', before, {
    'P-1': { Overall_Actual_Progress: 65, Updated_At: 'after' }
  }, 'P-1');
  assert.equal(restored, 1);
  assert.equal(rows['P-1'].Overall_Actual_Progress, 10);
  assert.equal(rows['P-1'].Updated_At, 'before');
  assert.equal(rows['P-1'].Description, 'external description edit',
    'rollback must not touch fields outside the progress transaction');
});

test('progress snapshot compensation refuses to overwrite an intervening same-field edit', () => {
  const helper = databaseHelper('restoreProgressRowsIfUnchanged_');
  const rows = { 'P-1': { Project_ID: 'P-1', Overall_Actual_Progress: 72 } };
  const context = {
    invalidateTableCache_: () => true,
    getTableRecords_: () => Object.values(rows),
    batchUpdateRecordsById_: () => { throw new Error('must not write after conflict'); }
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.restoreProgressRowsIfUnchanged_('Projects', 'Project_ID',
    [{ Project_ID: 'P-1', Overall_Actual_Progress: 10 }],
    { 'P-1': { Overall_Actual_Progress: 65 } }, 'P-1'),
  /changed outside the recalculation; automatic restoration was refused/);
});

test('single-record compensation preserves an intervening edit to an attempted field', () => {
  const helper = databaseHelper('updateRecordById_');
  const grid = [
    ['Record_ID', 'A', 'B', 'C'],
    ['R-1', 'old-A', 'keep-B', 'old-C']
  ];
  let injected = false;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => grid[0].length,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues() {
          return grid.slice(row - 1, row - 1 + numRows)
            .map(values => values.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          values.forEach((valuesRow, r) => valuesRow.forEach((value, c) => {
            grid[row - 1 + r][column - 1 + c] = value;
          }));
          if (column === 4 && !injected) {
            injected = true;
            grid[1][3] = 'external-edit';
            throw new Error('simulated persist-then-throw with intervening edit');
          }
        }
      };
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.updateRecordById_('Users', 'Record_ID', 'R-1', { A: 'new-A', C: 'new-C' }),
    /rollback was incomplete.*Target cells changed after the attempted write/);
  assert.equal(grid[1][1], 'old-A', 'uncontested earlier write must still be restored');
  assert.equal(grid[1][3], 'external-edit', 'compensation must preserve the intervening same-field edit');
});


test('single-row deletion rollback reinserts a deleted final physical row after the remaining sheet rows', () => {
  const helper = databaseHelper('deleteRecordById_');
  const original = [['Record_ID', 'Value'], ['KEEP', 'keep'], ['DELETE-LAST', 'last']];
  const grid = original.map(row => row.slice());
  const formulas = original.map(row => row.map(() => ''));
  let maxRows = 3;
  const events = [];
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => 2,
    getMaxRows: () => maxRows,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows).map(values => values.slice(column - 1, column - 1 + numColumns)),
        getFormulas: () => formulas.slice(row - 1, row - 1 + numRows).map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues: values => values.forEach((valuesRow, ri) => valuesRow.forEach((value, ci) => { grid[row - 1 + ri][column - 1 + ci] = value; })),
        setFormula: formula => { formulas[row - 1][column - 1] = formula; }
      };
    },
    deleteRow(row) {
      grid.splice(row - 1, 1);
      formulas.splice(row - 1, 1);
      maxRows--;
      throw new Error('simulated final-row delete persisted before failure');
    },
    insertRowsBefore(row, count) {
      events.push('before:' + row);
      for (let i = 0; i < count; i++) { grid.splice(row - 1, 0, ['', '']); formulas.splice(row - 1, 0, ['', '']); maxRows++; }
    },
    insertRowsAfter(row, count) {
      events.push('after:' + row);
      for (let i = 0; i < count; i++) { grid.splice(row, 0, ['', '']); formulas.splice(row, 0, ['', '']); maxRows++; }
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.deleteRecordById_('Projects', 'Record_ID', 'DELETE-LAST'),
    /simulated final-row delete persisted before failure/);
  assert.deepEqual(grid, original, 'the deleted final row must return to its original bottom position');
  assert.deepEqual(events, ['after:2'], 'the compensation must append after the remaining final physical row');
});

test('bulk deletion rollback reinserts a deleted final physical row after the remaining sheet rows', () => {
  const helper = databaseHelper('deleteRecordsByIds_');
  const original = [['Record_ID', 'Value'], ['KEEP', 'keep'], ['DELETE-LAST', 'last']];
  const grid = original.map(row => row.slice());
  const formulas = original.map(row => row.map(() => ''));
  let maxRows = 3;
  const events = [];
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => 2,
    getMaxRows: () => maxRows,
    getRange(row, column, numRows, numColumns) {
      return {
        getValues: () => grid.slice(row - 1, row - 1 + numRows).map(values => values.slice(column - 1, column - 1 + numColumns)),
        getFormulas: () => formulas.slice(row - 1, row - 1 + numRows).map(values => values.slice(column - 1, column - 1 + numColumns)),
        setValues: values => values.forEach((valuesRow, ri) => valuesRow.forEach((value, ci) => { grid[row - 1 + ri][column - 1 + ci] = value; })),
        setFormula: formula => { formulas[row - 1][column - 1] = formula; }
      };
    },
    deleteRows(start, count) {
      grid.splice(start - 1, count);
      formulas.splice(start - 1, count);
      maxRows -= count;
      throw new Error('simulated final-row bulk delete persisted before failure');
    },
    insertRowsBefore(row, count) {
      events.push('before:' + row);
      for (let i = 0; i < count; i++) { grid.splice(row - 1, 0, ['', '']); formulas.splice(row - 1, 0, ['', '']); maxRows++; }
    },
    insertRowsAfter(row, count) {
      events.push('after:' + row);
      for (let i = 0; i < count; i++) { grid.splice(row, 0, ['', '']); formulas.splice(row, 0, ['', '']); maxRows++; }
    }
  };
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  };
  vm.runInNewContext(helper, context);
  assert.throws(() => context.deleteRecordsByIds_('Projects', 'Record_ID', ['DELETE-LAST']),
    /simulated final-row bulk delete persisted before failure/);
  assert.deepEqual(grid, original, 'the bulk-deleted final row must return to its original bottom position');
  assert.deepEqual(events, ['after:2'], 'bulk compensation must append after the remaining final physical row');
});


test('database row reads preserve time using the spreadsheet timezone while keeping date-only values', () => {
  const start = database.indexOf('function formatDatabaseCellValue_(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'formatDatabaseCellValue_ must exist');
  const helper = database.slice(start, end);
  const formatted = [];
  const context = {
    Date,
    Utilities: { formatDate: (value, timezone, pattern) => {
      formatted.push({ timezone, pattern });
      return timezone === 'Asia/Tokyo'
        ? (pattern === 'yyyy-MM-dd HH:mm:ss' ? '2026-12-10 15:35:20' : '2026-12-10')
        : 'wrong-timezone';
    } },
    Session: { getScriptTimeZone: () => 'Asia/Manila' }
  };
  vm.runInNewContext(helper, context);
  const timestamp = new context.Date('2026-12-10T06:35:20.000Z');
  const dateOnly = new context.Date('2026-12-10T00:00:00.000Z');
  assert.equal(context.formatDatabaseCellValue_(timestamp, 'Created_At', 'Asia/Tokyo'), '2026-12-10 15:35:20');
  assert.equal(context.formatDatabaseCellValue_(timestamp, 'Last_Updated', 'Asia/Tokyo'), '2026-12-10 15:35:20');
  assert.equal(context.formatDatabaseCellValue_(timestamp, 'Locked_Until', 'Asia/Tokyo'), '2026-12-10 15:35:20');
  assert.equal(context.formatDatabaseCellValue_(timestamp, 'Assignment_Date', 'Asia/Tokyo'), '2026-12-10 15:35:20');
  assert.equal(context.formatDatabaseCellValue_(dateOnly, 'Start_Date', 'Asia/Tokyo'), '2026-12-10');
  assert.equal(context.formatDatabaseCellValue_('2026-12-10 14:35:20', 'Created_At', 'Asia/Tokyo'), '2026-12-10 14:35:20',
    'string timestamps must remain unchanged');
  assert.deepEqual(formatted.map(item => item.timezone), [
    'Asia/Tokyo', 'Asia/Tokyo', 'Asia/Tokyo', 'Asia/Tokyo', 'Asia/Tokyo'
  ]);
  assert.deepEqual(formatted.map(item => item.pattern), [
    'yyyy-MM-dd HH:mm:ss', 'yyyy-MM-dd HH:mm:ss', 'yyyy-MM-dd HH:mm:ss',
    'yyyy-MM-dd HH:mm:ss', 'yyyy-MM-dd'
  ]);
});

test('getTableRecords_ supplies the spreadsheet timezone to Date-cell normalization', () => {
  const context = {
    Date,
    Utilities: { formatDate: (value, timezone, pattern) => {
      assert.equal(timezone, 'Asia/Tokyo');
      return pattern === 'yyyy-MM-dd HH:mm:ss' ? '2026-12-10 15:35:20' : '2026-12-10';
    } },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getMasterSpreadsheet_: () => ({
      getSpreadsheetTimeZone: () => 'Asia/Tokyo',
      getSheetByName: () => ({
        getLastRow: () => 2,
        getLastColumn: () => 2,
        getRange: () => ({
          getValues: () => [
            ['Created_At', 'Start_Date'],
            [new Date('2026-12-10T06:35:20.000Z'), new Date('2026-12-10T00:00:00.000Z')]
          ]
        })
      })
    })
  };
  vm.runInNewContext(databaseHelper('formatDatabaseCellValue_') + '\\n' +
    databaseHelper('getTableRecords_'), context);
  const rows = context.getTableRecords_('Users');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Created_At, '2026-12-10 15:35:20');
  assert.equal(rows[0].Start_Date, '2026-12-10');
});

