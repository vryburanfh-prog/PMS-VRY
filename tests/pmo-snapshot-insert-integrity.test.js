const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sourcePath = path.join(__dirname, '..', 'Code.gs');
const source = fs.readFileSync(sourcePath, 'utf8');
const start = source.indexOf('function apiCapturePmoSnapshot(');
const end = source.indexOf('\nfunction ', start + 1);
assert.notEqual(start, -1, 'apiCapturePmoSnapshot must exist');
const capture = source.slice(start, end === -1 ? source.length : end);

test('snapshot capture serializes ID allocation and row insertion with script lock', () => {
  assert.match(capture, /LockService\.getScriptLock\(\)/);
  assert.match(capture, /snapshotLock\.waitLock\(30000\)/);
  assert.match(capture, /snapshotLock\.releaseLock\(\)/);
  assert.match(capture, /finally\s*\{[\s\S]*snapshotLock\.releaseLock\(\)/);
  assert.match(capture, /sheet\.appendRow\(headers\.map\(/);
  const lockAt = capture.indexOf('snapshotLock.waitLock');
  const appendAt = capture.indexOf('sheet.appendRow(headers.map(');
  const releaseAt = capture.indexOf('snapshotLock.releaseLock()');
  assert.ok(lockAt < appendAt, 'lock must be acquired before append');
  assert.ok(appendAt < releaseAt, 'append must occur before lock release');
});

test('snapshot IDs check the Snapshot_ID header column and use collision-resistant suffix', () => {
  assert.match(capture, /headers\.map\(function\(h\) \{ return String\(h\)\.trim\(\); \}\)\.indexOf\('Snapshot_ID'\) \+ 1/);
  assert.match(capture, /sheet\.getRange\(2, idColumn, lastRow - 1, 1\)/);
  assert.match(capture, /existingIds\.indexOf\(snapshotId\) !== -1/);
  assert.match(capture, /Math\.floor\(100000 \+ Math\.random\(\) \* 900000\)/);
  assert.match(capture, /record\.Snapshot_ID = snapshotId/);
});

test('snapshot row is mapped by header names and audited after insertion', () => {
  assert.match(capture, /headers\.map\(function\(h\)/);
  assert.match(capture, /writeAuditLog_\(ctx, action/);
  assert.ok(capture.indexOf('sheet.appendRow(headers.map(') < capture.indexOf('writeAuditLog_(ctx, action'));
});

test('Start Fresh preserves organization calendars and import validates tab coverage before backup or writes', () => {
  const resetStart = source.indexOf('function apiStartFreshDatabase(');
  const resetEnd = source.indexOf('\nfunction ', resetStart + 1);
  assert.notEqual(resetStart, -1, 'apiStartFreshDatabase must exist');
  const reset = source.slice(resetStart, resetEnd === -1 ? source.length : resetEnd);
  const baseReset = reset.slice(reset.indexOf('var resetTabs ='), reset.indexOf('var phase3ResetTabs ='));
  const phase3Reset = reset.slice(reset.indexOf('var phase3ResetTabs ='), reset.indexOf('var lock ='));
  assert.doesNotMatch(baseReset, /PROJECT_CALENDARS/);
  assert.match(phase3Reset, /PROJECT_CALENDAR_ASSIGNMENTS/);
  assert.match(phase3Reset, /SUB_ACTIVITIES/);
  assert.match(phase3Reset, /TASKS/);

  const importStart = source.indexOf('function apiImportDatabaseFromGoogleSheet(');
  const importEnd = source.indexOf('\nfunction ', importStart + 1);
  assert.notEqual(importStart, -1, 'apiImportDatabaseFromGoogleSheet must exist');
  const importSource = source.slice(importStart, importEnd === -1 ? source.length : importEnd);
  const coverageAt = importSource.indexOf('assertDatabaseImportCoverage_(source, target)');
  const backupAt = importSource.indexOf('makeCopy(');
  const firstWriteAt = importSource.indexOf('clearContent()');
  assert.ok(coverageAt >= 0 && backupAt > coverageAt && firstWriteAt > coverageAt,
    'Database import must validate full project-data tab coverage before backup and destination writes');
});
