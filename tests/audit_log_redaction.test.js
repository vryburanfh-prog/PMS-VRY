'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');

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
  new vm.Script(extractFunction(security, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Audit value redaction recursively removes password, hash, token, secret and credential fields', () => {
  const redact = loadFunction('redactAuditValue_', {});
  const result = redact({
    User_ID: 'USR-1',
    Password_Hash: 'password-hash',
    Password_Salt: 'salt',
    nested: {
      Share_Token: 'bearer-token',
      Token_Hash: 'token-hash',
      Api_Key: 'api-key',
      safe: 'visible'
    },
    history: [{ Authorization: 'Bearer secret', Credential_ID: 'CRED-1', label: 'safe' }]
  }, 0);
  assert.equal(result.User_ID, 'USR-1');
  assert.equal(result.Password_Hash, '[REDACTED]');
  assert.equal(result.Password_Salt, '[REDACTED]');
  assert.equal(result.nested.Share_Token, '[REDACTED]');
  assert.equal(result.nested.Token_Hash, '[REDACTED]');
  assert.equal(result.nested.Api_Key, '[REDACTED]');
  assert.equal(result.nested.safe, 'visible');
  assert.equal(result.history[0].Authorization, '[REDACTED]');
  assert.equal(result.history[0].Credential_ID, '[REDACTED]');
});

test('Audit redaction also inspects JSON strings containing nested secrets', () => {
  const redact = loadFunction('redactAuditValue_', {});
  const result = redact('{"Share_Token":"abc","metadata":{"Password_Hash":"xyz","name":"public"}}', 0);
  const parsed = JSON.parse(result);
  assert.equal(parsed.Share_Token, '[REDACTED]');
  assert.equal(parsed.metadata.Password_Hash, '[REDACTED]');
  assert.equal(parsed.metadata.name, 'public');
});

test('writeAuditLog_ serializes redacted snapshots rather than raw credentials or bearer tokens', () => {
  let inserted = null;
  const write = loadFunction('writeAuditLog_', {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => 'actor@example.invalid' }) },
    generateNextId_: () => 'AUD-00001',
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    insertRecord_: (_tab, row) => { inserted = row; },
    redactAuditValue_: loadFunction('redactAuditValue_', {})
  });
  write({ user: { email: 'actor@example.invalid', fullName: 'Actor' } }, 'UPDATE_USER', 'Users_Admin', 'USR-1',
    { Email: 'person@example.invalid', Password_Hash: 'old-hash' },
    { Email: 'person@example.invalid', Auth_Sessions: [{ Token_Hash: 'new-token-hash' }], Share_Token: 'raw-share-token' },
    'Updated account');
  const previous = JSON.parse(inserted.Previous_Value);
  const updated = JSON.parse(inserted.Updated_Value);
  assert.equal(previous.Password_Hash, '[REDACTED]');
  assert.equal(updated.Auth_Sessions[0].Token_Hash, '[REDACTED]');
  assert.equal(updated.Share_Token, '[REDACTED]');
  assert.equal(updated.Email, 'person@example.invalid');
});
