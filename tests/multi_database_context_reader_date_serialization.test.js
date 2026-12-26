'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'MultiDatabaseAuthorization.gs'), 'utf8');
function extractFunction(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Missing function: ' + name);
  const next = text.indexOf('\nfunction ', start + 10);
  return text.slice(start, next < 0 ? text.length : next);
}
const readerSource = extractFunction(source, 'getPmsContextTableRecords_');

function makeHarness(options) {
  const opts = options || {};
  const headers = opts.headers || ['Project_ID', 'Created_At', 'Amount'];
  const rows = opts.rows || [];
  const calls = [];
  const sheet = {
    getLastColumn() { return opts.lastColumn === undefined ? headers.length : opts.lastColumn; },
    getLastRow() { return rows.length + 1; },
    getRange(row, column, rowCount, columnCount) {
      calls.push({ row, column, rowCount, columnCount });
      if (row === 1) return { getDisplayValues: () => [opts.actualHeaders || headers] };
      return { getValues: () => rows };
    }
  };
  const spreadsheet = {
    getSheetByName(name) {
      calls.push({ sheet: name });
      return opts.missingSheet ? null : sheet;
    }
  };
  const context = { kind: opts.role || 'PROJECT', spreadsheet };
  const manifest = { tabs: [{ name: 'Module', headers }] };
  const reader = new Function(
    'assertPmsDatabaseContext_', 'getPmsDatabaseRoleManifest_', 'Utilities', 'Session',
    readerSource + '\nreturn getPmsContextTableRecords_;'
  )(
    value => {
      calls.push({ type: 'assert-context', value });
      assert.equal(value, context);
      return value;
    },
    role => {
      calls.push({ type: 'manifest', role });
      if (opts.manifestError) throw opts.manifestError;
      return manifest;
    },
    { formatDate: (date, timezone, pattern) => {
      calls.push({ type: 'format-date', timezone, pattern });
      return date.toISOString().slice(0, 10);
    } },
    { getScriptTimeZone: () => 'Asia/Manila' }
  );
  return { reader, context, calls };
}

test('typed reader converts Date cells to the legacy yyyy-MM-dd string representation', () => {
  const h = makeHarness({ rows: [['PRJ-1', new Date('2026-12-26T00:00:00Z'), 125]] });
  const rows = h.reader(h.context, 'Module');
  assert.equal(rows[0].Created_At, '2026-12-26');
  assert.equal(rows[0].Project_ID, 'PRJ-1');
  assert.equal(rows[0].Amount, 125);
  assert.ok(h.calls.some(call => call.type === 'format-date' && call.timezone === 'Asia/Manila' && call.pattern === 'yyyy-MM-dd'));
});

test('typed reader preserves non-Date values and row indexes', () => {
  const h = makeHarness({ rows: [['PRJ-1', '2026-12-26', 0], ['PRJ-2', '', false]] });
  const rows = h.reader(h.context, 'Module');
  assert.equal(rows[0]._rowIndex, 2);
  assert.equal(rows[1]._rowIndex, 3);
  assert.equal(rows[0].Created_At, '2026-12-26');
  assert.equal(rows[1].Created_At, '');
  assert.equal(rows[1].Amount, false);
});

test('blank data rows are omitted without changing physical row indexes', () => {
  const h = makeHarness({ rows: [['', '', ''], ['PRJ-2', new Date('2026-12-27T00:00:00Z'), 5]] });
  const rows = h.reader(h.context, 'Module');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]._rowIndex, 3);
  assert.equal(rows[0].Created_At, '2026-12-27');
});

test('empty sheets return an empty record array after validating headers', () => {
  const h = makeHarness({ rows: [] });
  assert.deepEqual(h.reader(h.context, 'Module'), []);
});

test('table ownership remains enforced by the role manifest', () => {
  const h = makeHarness();
  assert.throws(() => h.reader(h.context, 'Users'), /DATABASE_TABLE_NOT_OWNED_BY_ROLE:PROJECT:Users/);
});

test('missing physical sheet fails closed', () => {
  const h = makeHarness({ missingSheet: true });
  assert.throws(() => h.reader(h.context, 'Module'), /DATABASE_TABLE_UNAVAILABLE:Module/);
});

test('physical header count mismatch fails closed', () => {
  const h = makeHarness({ lastColumn: 2 });
  assert.throws(() => h.reader(h.context, 'Module'), /DATABASE_TABLE_HEADER_COUNT_MISMATCH:Module/);
});

test('physical header name/order mismatch fails closed', () => {
  const h = makeHarness({ actualHeaders: ['Project_ID', 'Amount', 'Created_At'] });
  assert.throws(() => h.reader(h.context, 'Module'), /DATABASE_TABLE_HEADER_MISMATCH:Module/);
});
