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

test('escalation response readback remains inside record and audit compensation boundary', () => {
  const body = extractFunction('apiUpsertEscalationItem');
  const audit = body.indexOf("writeAuditLog_(ctx, action, 'Escalations'");
  const readback = body.indexOf('return apiGetEscalationsData(activeProjectId)');
  const rollback = body.indexOf('} catch (error) {', audit);
  assert.ok(audit >= 0 && readback > audit && rollback > readback,
    'response readback must execute inside the transaction try block');
  assert.ok(body.indexOf("attempt('escalation record'") > rollback);
  assert.ok(body.indexOf("attempt('failed escalation audit'") > rollback);
  assert.equal(body.indexOf('return apiGetEscalationsData(activeProjectId)', rollback), -1,
    'there must not be an unprotected post-transaction readback');
});
