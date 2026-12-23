'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseBackupIntegrity.gs'), 'utf8');
function load() { const sandbox = {}; vm.createContext(sandbox); new vm.Script(source).runInContext(sandbox); return sandbox; }
function snapshot() { return { tabs: [{ name: 'Projects', lastRow: 3, lastColumn: 3,
  values: [['Project_ID','Project_Name','Budget'], ['P-1','Alpha',100], ['P-2','Beta',200]],
  formulas: [['','',''], ['','',''], ['','','']] }] }; }

test('backup snapshot comparator matches typed static values and formula text', () => {
  const s = load(), a = snapshot(), b = snapshot();
  const result = s.comparePMSDatabaseBackupSnapshots_(a, b);
  assert.equal(result.status, 'MATCHED'); assert.equal(result.verified, true);
  assert.equal(result.comparedCellCount, 9); assert.equal(result.staticCellCount, 9);
});

test('backup snapshot comparator identifies a static cell difference without exposing cell contents', () => {
  const s = load(), a = snapshot(), b = snapshot(); b.tabs[0].values[2][2] = 201;
  const result = s.comparePMSDatabaseBackupSnapshots_(a, b);
  assert.equal(result.status, 'MISMATCH');
  assert.deepEqual(Array.from(result.mismatches, x => [x.type,x.tab,x.row,x.column]), [['STATIC_VALUE','Projects',3,3]]);
  assert.equal(JSON.stringify(result).includes('201'), false);
});

test('formula cells compare formula text rather than volatile calculated results', () => {
  const s = load(), a = snapshot(), b = snapshot();
  a.tabs[0].formulas[1][2] = '=NOW()'; b.tabs[0].formulas[1][2] = '=NOW()';
  a.tabs[0].values[1][2] = new Date('2026-01-01T00:00:00Z'); b.tabs[0].values[1][2] = new Date('2026-01-02T00:00:00Z');
  const result = s.comparePMSDatabaseBackupSnapshots_(a, b);
  assert.equal(result.status, 'MATCHED'); assert.equal(result.formulaCellCount, 1);
});

test('formula text changes are detected', () => {
  const s = load(), a = snapshot(), b = snapshot();
  a.tabs[0].formulas[1][2] = '=SUM(A1:A2)'; b.tabs[0].formulas[1][2] = '=SUM(A1:A3)';
  const result = s.comparePMSDatabaseBackupSnapshots_(a, b);
  assert.equal(result.status, 'MISMATCH'); assert.equal(result.mismatches[0].type, 'FORMULA');
});

test('tab order, dimensions, and metadata differences fail verification', () => {
  const s = load(), a = snapshot(), b = snapshot();
  b.tabs[0].lastColumn = 4;
  assert.equal(s.comparePMSDatabaseBackupSnapshots_(a,b).status, 'MISMATCH');
  b.tabs[0].lastColumn = 3; b.workbookMetadata = { namedRanges: ['x'] };
  assert.equal(s.comparePMSDatabaseBackupSnapshots_(a,b).metadataComparison, 'MISMATCHED');
  const c = snapshot(); c.tabs[0].name = 'Activity';
  assert.equal(s.comparePMSDatabaseBackupSnapshots_(a,c).status, 'MISMATCH');
});

test('missing snapshots block verification and missing metadata is not claimed as verified', () => {
  const s = load();
  assert.equal(s.comparePMSDatabaseBackupSnapshots_(null, null).status, 'BLOCKED');
  const result = s.comparePMSDatabaseBackupSnapshots_(snapshot(), snapshot());
  assert.equal(result.metadataComparison, 'NOT_SUPPLIED');
});

test('metadata inventory comparator requires both inventories and detects changes', () => {
  const s = load();
  assert.equal(s.comparePMSDatabaseBackupMetadata_(undefined, {}).status, 'NOT_VERIFIABLE');
  assert.equal(s.comparePMSDatabaseBackupMetadata_({ filters: 1 }, { filters: 1 }).status, 'MATCHED');
  assert.equal(s.comparePMSDatabaseBackupMetadata_({ filters: 1 }, { filters: 2 }).status, 'MISMATCH');
});

test('backup integrity comparator has no direct Apps Script or Drive dependency', () => {
  assert.doesNotMatch(source, /SpreadsheetApp|DriveApp|LockService|PropertiesService/);
});
test('incomplete cell arrays are reported as snapshot-shape mismatches', () => {
  const s = load(), a = snapshot(), b = snapshot();
  b.tabs[0].values[1] = ['P-1'];
  const result = s.comparePMSDatabaseBackupSnapshots_(a,b);
  assert.equal(result.status, 'MISMATCH');
  assert.equal(result.mismatches[0].type, 'SNAPSHOT_SHAPE');
});

test('metadata comparison is key-order independent', () => {
  const s = load();
  const left = { workbookMetadata: { filters: { b: 2, a: 1 }, frozenRows: 1 }, tabs: snapshot().tabs };
  const right = { workbookMetadata: { frozenRows: 1, filters: { a: 1, b: 2 } }, tabs: snapshot().tabs };
  assert.equal(s.comparePMSDatabaseBackupSnapshots_(left,right).metadataComparison, 'MATCHED');
  assert.equal(s.comparePMSDatabaseBackupMetadata_(left.workbookMetadata,right.workbookMetadata).status, 'MATCHED');
});

test('backup snapshot comparator rejects extra rows outside declared used dimensions', () => {
  const s = load(), a = snapshot(), b = snapshot();
  a.tabs[0].values.push(['UNDECLARED','EXTRA','ROW']);
  const result = s.comparePMSDatabaseBackupSnapshots_(a,b);
  assert.equal(result.status, 'MISMATCH');
  assert.equal(result.mismatches[0].type, 'SNAPSHOT_SHAPE');
});

test('backup snapshot comparator rejects extra columns outside declared used dimensions', () => {
  const s = load(), a = snapshot(), b = snapshot();
  b.tabs[0].values.forEach(row => row.push('UNDECLARED'));
  const result = s.comparePMSDatabaseBackupSnapshots_(a,b);
  assert.equal(result.status, 'MISMATCH');
  assert.equal(result.mismatches[0].type, 'SNAPSHOT_SHAPE');
});

test('backup snapshot comparator rejects non-integer dimensions', () => {
  const s = load(), a = snapshot(), b = snapshot();
  a.tabs[0].lastRow = 2.5;
  b.tabs[0].lastRow = 2.5;
  const result = s.comparePMSDatabaseBackupSnapshots_(a,b);
  assert.equal(result.status, 'MISMATCH');
  assert.equal(result.mismatches[0].type, 'SNAPSHOT_SHAPE');
});


const applicationSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
test('backup creation returns the created copy ID and URL when structural verification fails', () => {
  const match = applicationSource.match(/function apiCreateDatabaseBackupCopy\(\) \{[\s\S]*?\n\}/);
  assert.ok(match, 'backup API source is available');
  const sandbox = {
    assertDatabaseTransferAdmin_: () => ({ role: 'Administrator' }),
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() { sandbox.released = true; } }) },
    getMasterSpreadsheet_: () => ({ getSheets: () => [] }),
    getMasterSpreadsheetId_: () => 'source-spreadsheet-id',
    DriveApp: { getFileById: () => ({ makeCopy: () => ({
      getId: () => 'created-backup-id', getName: () => 'PMO_DATABASE_BACKUP_TEST',
      getUrl: () => 'https://docs.google.com/spreadsheets/d/created-backup-id/edit'
    }) }) },
    Utilities: { formatDate: () => '20261223_120000' },
    Session: { getScriptTimeZone: () => 'UTC' },
    verifyDatabaseBackupCopy_: () => { throw new Error('header mismatch'); },
    writeAuditLog_: (...args) => { sandbox.auditArgs = args; }
  };
  vm.createContext(sandbox);
  new vm.Script(match[0] + '\nglobalThis.runBackup = apiCreateDatabaseBackupCopy;').runInContext(sandbox);
  const result = sandbox.runBackup();
  assert.equal(result.success, false);
  assert.equal(result.backupCreated, true);
  assert.equal(result.verificationStatus, 'FAILED');
  assert.equal(result.id, 'created-backup-id');
  assert.match(result.url, /created-backup-id/);
  assert.match(result.message, /Do not create another backup/);
  assert.equal(sandbox.auditArgs[1], 'DATABASE_BACKUP_VERIFICATION_FAILED');
  assert.equal(sandbox.auditArgs[3], 'created-backup-id');
  assert.equal(sandbox.released, true);
});


test('backup UI presents failed-verification copy references and audit warning', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(ui, /backupCreated===true&&r\.verificationStatus==='FAILED'/);
  assert.match(ui, /Backup ID:/);
  assert.match(ui, /Do not retry/);
  assert.match(ui, /r\.auditWarning/);
});
