'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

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

test('Start Fresh uses the complete schema-v8 manifest and fails closed on unknown or mismatched tabs', () => {
  const body = extractFunction(code, 'apiStartFreshDatabase');
  const schemaSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
  assert.match(schemaSource, /PMS_DATABASE_SCHEMA_VERSION_ = 8/);
  assert.match(schemaSource, /PMS_DATABASE_SCHEMA_HEADERS_/);
  assert.match(body, /PMS_DATABASE_START_FRESH_ENABLED_ !== true/);
  assert.match(body, /schema\.tabs\.length !== 30/);
  assert.match(body, /schema\.tabs\.forEach/);
  assert.match(body, /PMS_DATABASE_SCHEMA_OPTIONAL_TABS_/);
  assert.match(body, /ordered headers mismatch/);
  assert.match(body, /Unclassified workbook tabs prevent a safe Start Fresh/);
  assert.match(body, /Roles/);
  assert.match(body, /Import_Export_History/);
  assert.doesNotMatch(body, /legacyHeaderMigration|migrationHeader/);
});

test('Start Fresh verifies its pre-reset backup and journals before the first data mutation', () => {
  const body = extractFunction(code, 'apiStartFreshDatabase');
  const backupIndex = body.indexOf('makeCopy(');
  const verifyIndex = body.indexOf('verifyDatabaseBackupCopy_(ss, backupId)');
  const journalIndex = body.indexOf("setProperty(journalKey");
  const clearIndex = body.indexOf('clearContent()');
  assert.ok(backupIndex >= 0 && verifyIndex > backupIndex && journalIndex > verifyIndex && clearIndex > journalIndex);
  assert.match(body, /backupCheck\.verified !== true/);
  assert.match(body, /PARTIAL_UNKNOWN/);
  assert.match(body, /START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY/);
  assert.match(body, /START_FRESH_POSTCONDITION_FAILED_DO_NOT_RETRY/);
  assert.match(body, /START_FRESH_JOURNAL_NOT_STARTED_NO_CHANGE/);
  assert.match(body, /verifyStartFreshPostconditions_/);
});

test('Start Fresh UI explains preserved login data, session revocation and live acceptance gate', () => {
  assert.match(html, /retain only Authentication \/ LOGIN audit rows/);
  assert.match(html, /revoke every active session/);
  assert.match(html, /pending final Apps Script runtime and live-database acceptance/i);
});

test('Import preflight validates exact Progress target modes and Task parent chain', () => {
  const body = extractFunction(code, 'buildDatabaseImportPreflight_');
  assert.match(body, /INVALID_PROGRESS_TARGET_MODE/);
  assert.match(body, /Every Task progress log must identify its parent Activity/);
  assert.match(body, /Task must belong to the selected Activity/);
  assert.match(body, /MISSING_PROGRESS_MODULE/);
});

test('Import preflight validates workload, weekly report, Project Controls and assignment mirror semantics', () => {
  const body = extractFunction(code, 'buildDatabaseImportPreflight_');
  for (const token of [
    'INVALID_WORKLOAD_ALLOCATION', 'INVALID_WORKLOAD_STATUS', 'WORKLOAD_DATE_ORDER',
    'INVALID_WORKLOAD_MODULE', 'INVALID_WORKLOAD_ACTIVITY',
    'MISSING_WEEKLY_REPORT_PERIOD', 'INVALID_WEEKLY_PLANNED_PROGRESS', 'INVALID_WEEKLY_ACTUAL_PROGRESS',
    'MISSING_REQUIRED_FIELD', 'INVALID_ENUM_VALUE', 'INVALID_DATE_VALUE',
    'ASSIGNMENT_ROLE_MIRROR_CONFLICT', 'ASSIGNMENT_DATE_MIRROR_CONFLICT',
    'ASSIGNMENT_STATUS_FLAG_CONFLICT', 'ASSIGNMENT_USER_ID_EMAIL_CONFLICT'
  ]) assert.ok(body.includes(token), 'Missing import validation ' + token);
});

test('Database Management UI clearly identifies the full 30-tab schema-v8 restore', () => {
  assert.match(html, /4\. Restore from Previous Database/);
  assert.match(html, /Full 30-tab schema-v8 application restore/);
  assert.match(html, /all 469 ordered headers/);
  assert.match(html, /destination state is uncertain; do not retry/i);
});
