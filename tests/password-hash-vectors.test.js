const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const hashStart = security.indexOf('function hashPassword_(');
const hashEnd = security.indexOf('\nfunction ', hashStart + 10);
assert.ok(hashStart >= 0 && hashEnd > hashStart, 'hashPassword_ function boundaries must exist');
const hashFunctionSource = security.slice(hashStart, hashEnd);

function signedBytes(buffer) {
  return Array.from(buffer, byte => byte > 127 ? byte - 256 : byte);
}

function webSafeBase64(buffer) {
  return Buffer.from(buffer).toString('base64')
    .replace(/=/g, '')
    .replace(/\\+/g, '-')
    .replace(/\\//g, '_');
}

function createHashHarness(iterations) {
  const Utilities = {
    newBlob(value) {
      return { getBytes: () => signedBytes(Buffer.from(String(value), 'utf8')) };
    },
    base64DecodeWebSafe(value) {
      const normalized = String(value).replace(/-/g, '+').replace(/_/g, '/');
      return signedBytes(Buffer.from(normalized, 'base64'));
    },
    computeHmacSha256Signature(value, key) {
      const keyBytes = Buffer.from(key.map(byte => byte & 255));
      const valueBytes = Buffer.from(value.map(byte => byte & 255));
      return signedBytes(crypto.createHmac('sha256', keyBytes).update(valueBytes).digest());
    },
    base64EncodeWebSafe(value) {
      return webSafeBase64(value.map(byte => byte & 255));
    }
  };
  const context = { Utilities, AUTH_PBKDF2_ITERATIONS_: iterations };
  vm.createContext(context);
  vm.runInContext(hashFunctionSource, context);
  return context.hashPassword_;
}

test('hashPassword_ matches PBKDF2-HMAC-SHA256 known-answer vectors', () => {
  const salt = webSafeBase64(Buffer.from('salt', 'utf8'));
  const vectors = [
    { iterations: 1, expected: '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b' },
    { iterations: 2, expected: 'ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43' }
  ];

  for (const vector of vectors) {
    const encoded = createHashHarness(vector.iterations)('password', salt);
    assert.equal(Buffer.from(encoded, 'base64url').toString('hex'), vector.expected);
  }
});

test('configured 120000-iteration password hash matches Node PBKDF2-HMAC-SHA256', () => {
  const match = security.match(/var AUTH_PBKDF2_ITERATIONS_\\s*=\\s*(\\d+)/);
  assert.ok(match, 'configured PBKDF2 iteration count must be declared');
  const iterations = Number(match[1]);
  assert.equal(iterations, 120000, 'configured work factor must remain explicit and reviewed');

  const password = 'PMS-VRY Phase 1 test password';
  const saltBytes = Buffer.from('PMS-VRY deterministic test salt', 'utf8');
  const salt = webSafeBase64(saltBytes);
  const actual = createHashHarness(iterations)(password, salt);
  const expected = crypto.pbkdf2Sync(password, saltBytes, iterations, 32, 'sha256').toString('base64url');
  assert.equal(actual, expected);
});
