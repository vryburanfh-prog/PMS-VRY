'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const securitySource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = securitySource.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = securitySource.indexOf('\nfunction ', start + 10);
  return securitySource.slice(start, next < 0 ? securitySource.length : next);
}

const functionNames = [
  'createPasswordCredential_',
  'findValidAuthSession_',
  'issuePmsCentralAuthSession_',
  'apiLoginWithPassword',
  'apiLoginWithGoogleCredential',
  'apiLogout',
  'revokeUserAuthSessions_'
];
const source = functionNames.map(extractFunction).join('\n');

function createLifecycleHarness(options) {
  const opts = options || {};
  const centralContext = { kind: 'CENTRAL', spreadsheetId: 'CENTRAL-DB' };
  const records = {
    Auth_Credentials: (opts.credentials || []).map(row => Object.assign({}, row)),
    Auth_Sessions: (opts.sessions || []).map(row => Object.assign({}, row)),
    Users: (opts.users || []).map(row => Object.assign({}, row))
  };
  const calls = [];
  let tokenCounter = 0;
  const globalThis = {
    AUTH_CALL_TOKEN_: opts.requestToken || '',
    resolveCentralDatabaseContext_() {
      calls.push('resolve-central');
      if (opts.centralError) throw opts.centralError;
      return centralContext;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push('read:' + tableName);
      assert.equal(context, centralContext);
      if (opts.readErrorTable === tableName) throw new Error('CENTRAL_TABLE_UNAVAILABLE:' + tableName);
      return (records[tableName] || []).map(row => Object.assign({}, row));
    },
    insertPmsCentralAuthRecord_(context, tableName, record, idSpec) {
      calls.push('insert:' + tableName);
      assert.equal(context, centralContext);
      if (opts.insertErrorTable === tableName) throw new Error('CENTRAL_APPEND_FAILED:' + tableName);
      const saved = Object.assign({}, record);
      if (idSpec) {
        const ids = records[tableName].map(row => {
          const match = String(row[idSpec.idColumn] || '').match(new RegExp('^' + idSpec.prefix + '-(\\d+)$'));
          return match ? Number(match[1]) : 0;
        });
        saved[idSpec.idColumn] = idSpec.prefix + '-' + String(Math.max(0, ...ids) + 1).padStart(idSpec.padLength, '0');
      }
      records[tableName].push(saved);
      return Object.assign({}, saved);
    },
    updatePmsCentralAuthRecordById_(context, tableName, idColumn, recordId, updates) {
      calls.push('update:' + tableName + ':' + String(recordId));
      assert.equal(context, centralContext);
      if (opts.updateErrorTable === tableName) throw new Error('CENTRAL_UPDATE_FAILED:' + tableName);
      const matches = records[tableName].filter(row => String(row[idColumn] || '') === String(recordId));
      if (matches.length !== 1) throw new Error('CENTRAL_AUTH_RECORD_MISSING_OR_DUPLICATE');
      const previous = Object.assign({}, matches[0]);
      Object.assign(matches[0], updates);
      return { previous, updated: Object.assign({}, matches[0]) };
    },
    writePmsCentralAuthenticationAudit_(context, user, action, recordId, previous, updated, reason) {
      calls.push('audit:' + action);
      assert.equal(context, centralContext);
      if (opts.auditError) throw new Error('CENTRAL_AUDIT_APPEND_FAILED');
      return { Audit_ID: 'AUD-00001', Action: action };
    },
    getOrCreatePmsCentralRequestContext_() {
      calls.push('get-request-context');
      return { centralContext, authenticatedUserContext: { user: { userId: 'ADMIN-001' } } };
    }
  };

  const dependencies = {
    DB_CONFIG: { TABS: { AUTH_CREDENTIALS: 'Auth_Credentials', AUTH_SESSIONS: 'Auth_Sessions', USERS: 'Users' } },
    AUTH_SESSION_HOURS_: 8,
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      sleep() { calls.push('sleep'); },
      computeDigest() { return [1, 2, 3, 4]; },
      base64EncodeWebSafe() { return 'TEST-SALT'; }
    },
    PropertiesService: {
      getScriptProperties() {
        return { getProperty(name) { return name === 'GOOGLE_OAUTH_CLIENT_ID' ? 'OAUTH-CLIENT-ID' : null; } };
      }
    },
    UrlFetchApp: {
      fetch(url, options) {
        calls.push('google-tokeninfo');
        if (opts.fetchError) throw opts.fetchError;
        return {
          getResponseCode() { return opts.googleStatus === undefined ? 200 : opts.googleStatus; },
          getContentText() { return JSON.stringify(opts.googleClaims || {
            aud: 'OAUTH-CLIENT-ID',
            iss: 'https://accounts.google.com',
            email: 'user@example.com',
            email_verified: 'true',
            exp: Math.floor(Date.now() / 1000) + 300
          }); }
        };
      }
    },
    isTruthySheetFlag_(value) {
      return value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase());
    },
    normalizeRoleName_(value) { return String(value || '').trim(); },
    hashPassword_(password, salt) { calls.push('hash-password'); return opts.passwordHash === undefined ? 'password-hash' : opts.passwordHash; },
    hashToken_(token) { return 'TOKEN-HASH:' + String(token); },
    authRandomToken_() { tokenCounter++; return 'RAW-BEARER-' + tokenCounter; },
    getNowTimestamp_() { return '2026-12-26 23:20:00'; },
    isTrustedAdministratorEmail_(email) { return email === 'admin@example.com'; }
  };
  const api = new Function(
    'globalThis', 'DB_CONFIG', 'AUTH_SESSION_HOURS_', 'Utilities', 'PropertiesService',
    'UrlFetchApp', 'isTruthySheetFlag_', 'normalizeRoleName_', 'hashPassword_',
    'hashToken_', 'authRandomToken_', 'getNowTimestamp_', 'isTrustedAdministratorEmail_',
    source + '\nreturn {' + functionNames.map(name => name + ':' + name).join(',') + '};'
  )(
    globalThis, dependencies.DB_CONFIG, dependencies.AUTH_SESSION_HOURS_, dependencies.Utilities,
    dependencies.PropertiesService, dependencies.UrlFetchApp, dependencies.isTruthySheetFlag_,
    dependencies.normalizeRoleName_, dependencies.hashPassword_, dependencies.hashToken_,
    dependencies.authRandomToken_, dependencies.getNowTimestamp_, dependencies.isTrustedAdministratorEmail_
  );
  return { api, calls, records, globalThis, centralContext };
}

function activeUser(overrides) {
  return Object.assign({
    User_ID: 'USR-001', Email: 'user@example.com', Full_Name: 'User One',
    Role_Name: 'Project Manager', Is_Active: 'TRUE'
  }, overrides || {});
}
function activeCredential(overrides) {
  return Object.assign({
    Credential_ID: 'CRD-00001', User_ID: 'USR-001', Username: 'user.one',
    Password_Salt: 'salt-1', Password_Hash: 'password-hash', Is_Active: 'TRUE',
    Failed_Attempts: 0, Locked_Until: ''
  }, overrides || {});
}

test('password login reads only CENTRAL records and creates a CENTRAL session plus redacted audit', () => {
  const harness = createLifecycleHarness({
    credentials: [activeCredential()],
    users: [activeUser()]
  });
  const result = harness.api.apiLoginWithPassword(' USER.ONE ', 'correct-password');
  assert.equal(result.success, true);
  assert.equal(result.token, 'RAW-BEARER-1');
  assert.equal(result.user.fullName, 'User One');
  assert.equal(harness.records.Auth_Sessions.length, 1);
  assert.equal(harness.records.Auth_Sessions[0].Token_Hash, 'TOKEN-HASH:RAW-BEARER-1');
  assert.equal(harness.records.Auth_Sessions[0].Auth_Method, 'PASSWORD');
  assert.equal(harness.calls.includes('read:Auth_Credentials'), true);
  assert.equal(harness.calls.includes('read:Users'), true);
  assert.equal(harness.calls.includes('insert:Auth_Sessions'), true);
  assert.equal(harness.calls.includes('audit:LOGIN'), true);
  assert.equal(harness.calls.some(call => /getTableRecords_|insertRecord_|updateRecordById_|ensureHybridAuthTables_/.test(call)), false);
});

test('password login increments failed attempts and applies the existing five-attempt lockout threshold', () => {
  const harness = createLifecycleHarness({
    credentials: [activeCredential({ Failed_Attempts: 4 })],
    users: [activeUser()],
    passwordHash: 'wrong-password-hash'
  });
  const result = harness.api.apiLoginWithPassword('user.one', 'wrong-password');
  assert.equal(result.success, false);
  assert.equal(result.error, 'Invalid username or password.');
  assert.equal(harness.records.Auth_Credentials[0].Failed_Attempts, 5);
  assert.ok(new Date(harness.records.Auth_Credentials[0].Locked_Until).getTime() > Date.now());
  assert.equal(harness.records.Auth_Sessions.length, 0);
  assert.equal(harness.calls.some(call => call === 'audit:LOGIN'), false);
});

test('password login rejects duplicate usernames, locked credentials, inactive users and Administrator password login', () => {
  const duplicate = createLifecycleHarness({
    credentials: [activeCredential(), activeCredential({ Credential_ID: 'CRD-00002', User_ID: 'USR-002' })],
    users: [activeUser()]
  });
  assert.equal(duplicate.api.apiLoginWithPassword('user.one', 'correct-password').success, false);
  assert.equal(duplicate.calls.includes('hash-password'), false);

  const locked = createLifecycleHarness({
    credentials: [activeCredential({ Locked_Until: new Date(Date.now() + 60000).toISOString() })],
    users: [activeUser()]
  });
  assert.match(locked.api.apiLoginWithPassword('user.one', 'correct-password').error, /temporarily locked/);
  assert.equal(locked.calls.includes('hash-password'), false);

  const inactive = createLifecycleHarness({
    credentials: [activeCredential()],
    users: [activeUser({ Is_Active: 'FALSE' })]
  });
  assert.equal(inactive.api.apiLoginWithPassword('user.one', 'correct-password').success, false);

  const administrator = createLifecycleHarness({
    credentials: [activeCredential()],
    users: [activeUser({ Role_Name: 'Administrator' })]
  });
  assert.equal(administrator.api.apiLoginWithPassword('user.one', 'correct-password').success, false);
  assert.equal(administrator.records.Auth_Sessions.length, 0);
});

test('password login fails closed when CENTRAL credentials or Users cannot be read', () => {
  const credentialsUnavailable = createLifecycleHarness({
    readErrorTable: 'Auth_Credentials', credentials: [activeCredential()], users: [activeUser()]
  });
  assert.throws(() => credentialsUnavailable.api.apiLoginWithPassword('user.one', 'correct-password'), /CENTRAL_TABLE_UNAVAILABLE/);

  const usersUnavailable = createLifecycleHarness({
    readErrorTable: 'Users', credentials: [activeCredential()], users: [activeUser()]
  });
  assert.throws(() => usersUnavailable.api.apiLoginWithPassword('user.one', 'correct-password'), /CENTRAL_TABLE_UNAVAILABLE/);
});

test('Google login preserves issuer, audience, email verification and expiry checks before CENTRAL session creation', () => {
  const success = createLifecycleHarness({ users: [activeUser()] });
  const result = success.api.apiLoginWithGoogleCredential('verified-id-token');
  assert.equal(result.success, true);
  assert.equal(result.token, 'RAW-BEARER-1');
  assert.equal(success.records.Auth_Sessions[0].Auth_Method, 'GOOGLE_OAUTH');
  assert.equal(success.records.Auth_Sessions[0].Identity_Email, 'user@example.com');
  assert.equal(success.calls.includes('audit:LOGIN'), true);

  const invalidAudience = createLifecycleHarness({
    users: [activeUser()],
    googleClaims: {
      aud: 'WRONG', iss: 'https://accounts.google.com',
      email: 'user@example.com', email_verified: 'true',
      exp: Math.floor(Date.now() / 1000) + 300
    }
  });
  assert.equal(invalidAudience.api.apiLoginWithGoogleCredential('id-token').success, false);
  assert.equal(invalidAudience.calls.includes('resolve-central'), false);
  assert.equal(invalidAudience.records.Auth_Sessions.length, 0);
});

test('Google login preserves trusted Administrator restriction and rejects duplicate CENTRAL email identity', () => {
  const untrustedAdmin = createLifecycleHarness({
    users: [activeUser({ Role_Name: 'Administrator', Email: 'not-trusted@example.com' })],
    googleClaims: {
      aud: 'OAUTH-CLIENT-ID', iss: 'https://accounts.google.com',
      email: 'not-trusted@example.com', email_verified: 'true',
      exp: Math.floor(Date.now() / 1000) + 300
    }
  });
  assert.match(untrustedAdmin.api.apiLoginWithGoogleCredential('id-token').error, /trusted Google account/);
  assert.equal(untrustedAdmin.records.Auth_Sessions.length, 0);

  const duplicateEmail = createLifecycleHarness({
    users: [activeUser(), activeUser({ User_ID: 'USR-002' })]
  });
  assert.equal(duplicateEmail.api.apiLoginWithGoogleCredential('id-token').success, false);
  assert.equal(duplicateEmail.records.Auth_Sessions.length, 0);
});

test('logout revokes one unique, unexpired CENTRAL session and remains idempotent for absent or expired sessions', () => {
  const session = {
    Session_ID: 'SES-000001', Token_Hash: 'TOKEN-HASH:logout-token',
    User_ID: 'USR-001', Expires_At: new Date(Date.now() + 60000).toISOString(), Revoked_At: ''
  };
  const harness = createLifecycleHarness({ sessions: [session] });
  harness.globalThis.AUTH_CALL_TOKEN_ = 'logout-token';
  assert.deepEqual(harness.api.apiLogout(), { success: true });
  assert.ok(harness.records.Auth_Sessions[0].Revoked_At);
  assert.equal(harness.calls.some(call => call === 'read:Auth_Sessions'), true);

  const expired = createLifecycleHarness({
    sessions: [Object.assign({}, session, { Expires_At: new Date(Date.now() - 60000).toISOString() })]
  });
  expired.globalThis.AUTH_CALL_TOKEN_ = 'logout-token';
  assert.deepEqual(expired.api.apiLogout(), { success: true });
  assert.equal(expired.records.Auth_Sessions[0].Revoked_At, '');
});

test('logout fails closed on duplicate CENTRAL Token_Hash matches', () => {
  const base = {
    Session_ID: 'SES-000001', Token_Hash: 'TOKEN-HASH:logout-token',
    User_ID: 'USR-001', Expires_At: new Date(Date.now() + 60000).toISOString(), Revoked_At: ''
  };
  const harness = createLifecycleHarness({
    sessions: [base, Object.assign({}, base, { Session_ID: 'SES-000002', User_ID: 'USR-002' })]
  });
  harness.globalThis.AUTH_CALL_TOKEN_ = 'logout-token';
  assert.throws(() => harness.api.apiLogout(), /AUTH_SESSION_DUPLICATE_TOKEN_HASH/);
  assert.equal(harness.records.Auth_Sessions.every(row => !row.Revoked_At), true);
});

test('session audit failure revokes the new CENTRAL session before failing login', () => {
  const harness = createLifecycleHarness({
    credentials: [activeCredential()],
    users: [activeUser()],
    auditError: true
  });
  assert.throws(
    () => harness.api.apiLoginWithPassword('user.one', 'correct-password'),
    /CENTRAL_AUTH_LOGIN_AUDIT_FAILED/
  );
  assert.equal(harness.records.Auth_Sessions.length, 1);
  assert.ok(harness.records.Auth_Sessions[0].Revoked_At);
});

test('User Admin password credential creation and session revocation use request-scoped CENTRAL context', () => {
  const harness = createLifecycleHarness({
    credentials: [],
    sessions: [
      { Session_ID: 'SES-000001', User_ID: 'USR-001', Revoked_At: '' },
      { Session_ID: 'SES-000002', User_ID: 'USR-002', Revoked_At: '' },
      { Session_ID: 'SES-000003', User_ID: 'USR-001', Revoked_At: 'already-revoked' }
    ]
  });
  const credential = harness.api.createPasswordCredential_('USR-001', 'new.user', 'a-long-initial-password');
  assert.equal(credential.User_ID, 'USR-001');
  assert.equal(credential.Username, 'new.user');
  assert.equal(credential.Credential_ID, 'CRD-00001');
  harness.api.revokeUserAuthSessions_('USR-001');
  assert.equal(Boolean(harness.records.Auth_Sessions[0].Revoked_At), true);
  assert.equal(harness.records.Auth_Sessions[1].Revoked_At, '');
});
