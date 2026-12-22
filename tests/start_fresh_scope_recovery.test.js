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

test('Start Fresh covers 19 core reset tables plus all four optional application tabs', () => {
  const body = extractFunction(code, 'apiStartFreshDatabase');
  for (const tab of ['Escalations', 'Escalation_Project_Links', 'PMO_Snapshots', 'Client_Presentations']) assert.ok(body.includes("'" + tab + "'"));
  assert.match(body, /PMS_DATABASE_SCHEMA_HEADERS_/);
  assert.match(body, /ordered headers do not match/);
  assert.match(body, /publicPresentationTokensRevoked/);
  assert.match(body, /legacyHeaderMigration/);
  assert.match(body, /migrationHeader/);
  assert.match(body, /Roles/);
  assert.match(body, /Import_Export_History/);
});

test('Start Fresh creates a full backup and persistent journal before clearing any table', () => {
  const body = extractFunction(code, 'apiStartFreshDatabase');
  const backupIndex = body.indexOf('makeCopy(');
  const journalIndex = body.indexOf("setProperty(journalKey");
  const migrationIndex = body.indexOf('item.sheet.insertColumnAfter(item.lastCol)');
  const clearIndex = body.indexOf('dataRange.clearContent()');
  assert.ok(backupIndex >= 0 && journalIndex > backupIndex && migrationIndex > journalIndex && clearIndex > migrationIndex);
  assert.match(body, /PARTIAL_UNKNOWN/);
  assert.match(body, /START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY/);
  assert.match(body, /DATABASE_START_FRESH_PARTIAL_FAILURE/);
});

test('Start Fresh UI explains optional tabs, token revocation and no-retry recovery', () => {
  assert.match(html, /Escalations, Escalation_Project_Links, PMO_Snapshots and Client_Presentations/);
  assert.match(html, /public presentation tokens will be revoked/i);
  assert.match(html, /do not retry/i);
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

test('Database transfer UI clearly identifies the full 30-tab application restore', () => {
  assert.match(html, /Full 30-Tab Application Restore from Google Sheets/);
  assert.match(html, /Restore covers all 30 schema-v7 application-owned tabs and 462 ordered headers/i);
  assert.match(html, /Escalation_Project_Links may be absent in a schema-v6 source or destination/i);
  assert.match(html, /RESTORE STATE UNCERTAIN — DO NOT RETRY/);
});
