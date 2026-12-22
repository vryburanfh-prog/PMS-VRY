'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function functionBody(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function ' + name);
  const next = source.indexOf('\nfunction ', start + 1);
  return source.slice(start, next < 0 ? source.length : next);
}

test('backup verifier reopens the spreadsheet and compares copied structure', () => {
  const body = functionBody(code, 'verifyDatabaseBackupCopy_');
  assert.match(body, /SpreadsheetApp.openById/);
  assert.match(body, /sourceSheets.length !== backupSheets.length/);
  assert.match(body, /sourceName !== backupName/);
  assert.match(body, /sourceRows !== backupSheet.getLastRow/);
  assert.match(body, /JSON.stringify\(sourceHeaders\) !== JSON.stringify\(backupHeaders\)/);
  assert.match(body, /REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS/);
});

test('backup endpoint acquires the script lock and verifies the copy before audit', () => {
  const body = functionBody(code, 'apiCreateDatabaseBackupCopy');
  assert.ok(body.indexOf('lock.waitLock(30000)') < body.indexOf('makeCopy('));
  assert.ok(body.indexOf('makeCopy(') < body.indexOf('verifyDatabaseBackupCopy_('));
  assert.ok(body.indexOf('verifyDatabaseBackupCopy_(') < body.indexOf('writeAuditLog_('));
  assert.ok(body.includes('lock.releaseLock()'));
});

test('restore journal is independent and records lifecycle events', () => {
  const helper = functionBody(code, 'persistDatabaseRestoreJournal_');
  const restore = functionBody(code, 'apiRestoreDatabaseFromGoogleSheet');
  assert.match(helper, /PropertiesService.getScriptProperties/);
  assert.match(helper, /setProperty\(key, serialized\)/);
  for (const event of ['STARTED', 'TABLE_STARTED', 'TABLE_COMPLETED', 'COMPLETED', 'FAILED']) {
    assert.ok(restore.includes("persistDatabaseRestoreJournal_(operationId, '" + event + "'"), event);
  }
  assert.match(restore, /schemaMutationStarted: schemaMutationStarted/);
  assert.match(restore, /dataMutationStarted: dataMutationStarted/);
});

test('restore marks schema mutations uncertain before creating tabs or adding columns', () => {
  const restore = functionBody(code, 'apiRestoreDatabaseFromGoogleSheet');
  assert.ok(restore.indexOf('mutationStarted = true; schemaMutationStarted = true;') < restore.indexOf('target.insertSheet(item.tab)'));
  assert.ok(restore.indexOf('mutationStarted = true; schemaMutationStarted = true;') < restore.indexOf('item.dst.insertColumnAfter(item.cols - 1)'));
  assert.match(restore, /DO NOT RETRY/);
});

test('database transfer UI accurately names backup and discloses restore limitations', () => {
  assert.match(html, /Create Full Database Backup/);
  assert.match(html, /matching tab order, dimensions and headers/);
  assert.match(html, /Spreadsheet presentation settings .* are not restored/);
  assert.match(html, /Independent restore journal/);
});
