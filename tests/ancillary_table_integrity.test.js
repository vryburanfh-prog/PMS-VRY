'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8')].join('\n');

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

function loadFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Ancillary table header validator accepts exact ordered schema and rejects order, missing and duplicate columns', () => {
  const validate = loadFunction('assertAncillarySheetHeaders_', {});
  const expected = ['Snapshot_ID', 'Project_ID', 'Label'];
  const sheet = headers => ({
    getLastColumn: () => headers.length,
    getLastRow: () => 1,
    getRange: () => ({ getValues: () => [headers] })
  });
  assert.equal(validate(sheet(expected), expected, 'PMO_Snapshots'), true);
  assert.throws(() => validate(sheet(['Project_ID', 'Snapshot_ID', 'Label']), expected, 'PMO_Snapshots'), /ordered headers/);
  assert.throws(() => validate(sheet(['Snapshot_ID', 'Project_ID', 'Project_ID']), expected, 'PMO_Snapshots'), /duplicate header/);
  assert.throws(() => validate(sheet(['Snapshot_ID', 'Project_ID']), expected, 'PMO_Snapshots'), /exactly 3 ordered columns/);
});

test('Escalation and Snapshot ensure/read paths validate existing headers', () => {
  for (const name of ['ensurePhase18Sheet_', 'ensurePhase19Sheet_', 'readPhase18RowsSafe_', 'readPhase19RowsSafe_']) {
    assert.match(extractFunction(code, name), /assertAncillarySheetHeaders_/);
  }
});

test('Escalation update checks Project ownership and compensates failed writes or audits', () => {
  const body = extractFunction(code, 'apiUpsertEscalationItemLocked_');
  assert.match(body, /Escalation does not belong to the selected Project scope/);
  assert.match(body, /WRITE_ROLLED_BACK/);
  assert.match(body, /UNKNOWN_DO_NOT_RETRY/);
  assert.match(body, /sheet\.deleteRow/);
  assert.match(body, /setValues\(\[existingRowValues\]\)/);
});

test('Snapshot capture supports request-key idempotency and explicit uncertain outcomes', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  assert.match(body, /p\.Idempotency_Key/);
  assert.match(body, /IDEMPOTENCY_CONFLICT/);
  assert.match(body, /existingSnapshot/);
  assert.match(body, /WRITE_ROLLED_BACK/);
  assert.match(body, /UNKNOWN_DO_NOT_RETRY/);
  assert.match(body, /SAVED_AUDITED_REFRESH_FAILED/);
});

test('Snapshot UI reuses its request key after failure and clears it only after confirmed success', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const start = html.indexOf('function capturePhase19Snapshot_()');
  const end = html.indexOf('function copyPhase19TemplateText_()', start);
  const body = html.slice(start, end);
  assert.match(body, /phase19PendingRequestKey_/);
  assert.match(body, /Idempotency_Key: phase19PendingRequestKey_/);
  assert.match(body, /phase19PendingRequestKey_ = ''/);
  assert.ok(body.indexOf("phase19PendingRequestKey_ = ''") < body.indexOf('renderSnapshotsAndTemplatesContent_'));
});
