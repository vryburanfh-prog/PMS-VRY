'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const schema = fs.readFileSync(path.join(__dirname, '..', 'DatabaseSchema.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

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

test('F11: snapshot capture is serialized and delegates to a lock-protected implementation', () => {
  const wrapper = extractFunction(code, 'apiCapturePmoSnapshot');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiCapturePmoSnapshotLocked_/);
});

test('F11: snapshot idempotency persists the exact raw request key and uses a collision-resistant ID', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  assert.match(body, /String\(p\.Idempotency_Key == null \? '' : p\.Idempotency_Key\)/);
  assert.match(body, /Request_Key: requestKey/);
  assert.match(body, /Utilities\.computeDigest\(Utilities\.DigestAlgorithm\.SHA_256, requestKey/);
  assert.match(body, /row\.Request_Key[\\s\\S]*=== requestKey/);
  assert.match(body, /IDEMPOTENCY_CONFLICT/);
  assert.doesNotMatch(body, /snapshotId = 'SNP-REQ-' \+ safeKey/);
});

test('F11: same-key retry resolves before recalculating metrics or appending a new row', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  const lookup = body.indexOf('existingSnapshot = priorRows.find');
  const retry = body.indexOf('return apiGetSnapshotsAndTemplatesData(activeProjectId)');
  const metrics = body.indexOf('computePhase19CurrentMetrics_(targetPid)');
  const append = body.indexOf('sheet.appendRow(rowValues)');
  assert.ok(lookup >= 0 && retry > lookup && metrics > retry && append > metrics);
});

test('F11: existing v6 PMO_Snapshots receives only the trailing Request_Key header migration', () => {
  const ensure = extractFunction(code, 'ensurePhase19Sheet_');
  assert.match(ensure, /PHASE19_HEADERS_\.slice\(0, PHASE19_HEADERS_\.length - 1\)/);
  assert.match(ensure, /JSON\.stringify\(actual\) === JSON\.stringify\(legacy\)/);
  assert.match(ensure, /insertColumnAfter\(actual\.length\)/);
  assert.match(ensure, /setValue\('Request_Key'\)/);
  assert.match(schema, /PMS_DATABASE_SCHEMA_VERSION_ = 7/);
  assert.match(schema, /"PMO_Snapshots": \[[^\\]]*"Request_Key"\]/);
});

test('F11: browser retains the same request key until a confirmed snapshot response', () => {
  const start = html.indexOf('function capturePhase19Snapshot_()');
  const end = html.indexOf('function copyPhase19TemplateText_()', start);
  const body = html.slice(start, end);
  assert.match(body, /if \(!phase19PendingRequestKey_\)/);
  assert.match(body, /Idempotency_Key: phase19PendingRequestKey_/);
  assert.match(body, /phase19PendingRequestKey_ = ''/);
});
