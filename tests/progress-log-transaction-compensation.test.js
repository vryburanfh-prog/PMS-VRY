'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

test('Progress Log creation recovers the generated Log_ID when the insert helper throws after a partial write', () => {
  const body = extractFunction('apiSaveProgressLog');
  const insert = body.indexOf("logId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', 'LOG', 4, record)");
  const recovery = body.indexOf("if (!isUpdate) logId = logId || String(record.Log_ID || '').trim()");
  const deletion = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', [logId])");
  assert.ok(insert >= 0 && recovery > insert,
    'the generated Log_ID must be recovered from the mutated record in the catch path');
  assert.ok(deletion > recovery,
    'a partially inserted Progress Log must be removed using the recovered ID');
});

test('Progress Log create captures audit identity after Log_ID generation while update captures it before writes', () => {
  const body = extractFunction('apiSaveProgressLog');
  const updateSnapshot = body.indexOf("if (isUpdate) {\n    priorAuditIds =");
  const firstUpdate = body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, record)");
  const createInsert = body.indexOf("logId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES");
  const createSnapshot = body.indexOf("priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS)", createInsert);
  const createAudit = body.indexOf("writeAuditLog_(ctx, 'CREATE_PROGRESS_LOG'");
  assert.ok(updateSnapshot >= 0 && firstUpdate > updateSnapshot,
    'update audit history must be snapshotted before the first write');
  assert.ok(createInsert >= 0 && createSnapshot > createInsert && createAudit > createSnapshot,
    'create audit history must be snapshotted after the generated Log_ID is known');
  assert.match(body, /if \(!progressAuditSnapshotCaptured\) return/);
});
