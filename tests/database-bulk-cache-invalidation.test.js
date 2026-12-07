const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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
  const writeIndex = helper.indexOf('.setValues([run.map');
  const invalidateIndex = helper.indexOf('invalidateTableCache_(tabName)');
  const returnIndex = helper.indexOf('return updatedCount;');
  assert.notEqual(writeIndex, -1, 'bulk update must write changed columns');
  assert.ok(invalidateIndex > writeIndex && returnIndex > invalidateIndex,
    'cache invalidation must follow successful writes and precede the return');
  assert.match(helper, /if \(updatedCount\) invalidateTableCache_\(tabName\)/);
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
  assert.ok(bulkUpdate.indexOf('matchCounts[rowId] > 1') < bulkUpdate.indexOf('.setValues([run.map'),
    'bulk updates must reject duplicate table identities before writing');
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
