'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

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

test('Digest dispatch ignores caller-supplied body and sends a fresh server-generated digest', () => {
  let sent = null, built = 0, audited = null;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ userEmail: 'manager@example.invalid' }),
    apiBuildUnifiedPmoDigest: (pid, options) => { built++; assert.equal(pid, 'P1'); assert.deepEqual(options, {}); return { digestText: 'SERVER DIGEST' }; },
    Utilities: { getUuid: () => 'fixed-id' },
    MailApp: { sendEmail: (to, subject, body) => { sent = { to, subject, body }; } },
    writeAuditLog_: (...args) => { audited = args; }
  });
  const result = dispatch('one@example.invalid,two@example.invalid', 'Weekly PMO', 'ATTACKER CONTROLLED BODY', 'P1');
  assert.equal(built, 1);
  assert.deepEqual(sent, { to: 'one@example.invalid,two@example.invalid', subject: 'Weekly PMO', body: 'SERVER DIGEST' });
  assert.equal(result.status, 'SENT');
  assert.equal(result.dispatchId, 'DIG-fixed-id');
  assert.equal(result.recipientsCount, 2);
  assert.equal(audited[5].Dispatch_ID, 'DIG-fixed-id');
  assert.equal(audited[5].Recipients_Count, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(audited[5], 'Body'), false);
});

test('Digest dispatch does not send when server-side source permission checks fail', () => {
  let sent = false;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => { throw new Error('Permission denied: Financial_Monitoring.view'); },
    Utilities: { getUuid: () => 'unused' },
    MailApp: { sendEmail: () => { sent = true; } },
    writeAuditLog_: () => {}
  });
  assert.throws(() => dispatch('manager@example.invalid', '', 'caller body', 'P1'), /Financial_Monitoring\.view/);
  assert.equal(sent, false);
});

test('Digest dispatch reports SENT_AUDIT_FAILED without suggesting resend after email succeeds', () => {
  let sent = false;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => ({ digestText: 'SERVER DIGEST' }),
    Utilities: { getUuid: () => 'audit-failure' },
    MailApp: { sendEmail: () => { sent = true; } },
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.throws(() => dispatch('manager@example.invalid', '', 'ignored', ''), /SENT_AUDIT_FAILED.*Do not resend/);
  assert.equal(sent, true);
});

test('Digest dispatch rejects invalid recipients before building or sending', () => {
  let built = 0, sent = 0;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => { built++; return { digestText: 'x' }; },
    Utilities: { getUuid: () => 'unused' },
    MailApp: { sendEmail: () => { sent++; } },
    writeAuditLog_: () => {}
  });
  assert.throws(() => dispatch('not-an-email', '', 'ignored', ''), /Invalid digest recipient/);
  assert.equal(built, 0);
  assert.equal(sent, 0);
});
