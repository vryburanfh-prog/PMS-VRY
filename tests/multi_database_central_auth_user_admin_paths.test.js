'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');
const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

function assertNoLegacyAuthStoreAccess(body) {
  assert.doesNotMatch(body, /getTableRecords_\([^)]*Auth_(?:Credentials|Sessions)/);
  assert.doesNotMatch(body, /insertRecord_\([^)]*Auth_(?:Credentials|Sessions)/);
  assert.doesNotMatch(body, /updateRecordById_\([^)]*Auth_(?:Credentials|Sessions)/);
  assert.doesNotMatch(body, /deleteRecordsByIds_\([^)]*Auth_(?:Credentials|Sessions)/);
  assert.doesNotMatch(body, /ensureHybridAuthTables_\(/);
}

test('password and Google login use CENTRAL repositories and do not repair schema at runtime', () => {
  ['apiLoginWithPassword', 'apiLoginWithGoogleCredential', 'apiLogout', 'findValidAuthSession_', 'createPasswordCredential_', 'revokeUserAuthSessions_']
    .forEach(name => assertNoLegacyAuthStoreAccess(extractFunction(security, name)));

  const passwordLogin = extractFunction(security, 'apiLoginWithPassword');
  const googleLogin = extractFunction(security, 'apiLoginWithGoogleCredential');
  const logout = extractFunction(security, 'apiLogout');
  assert.match(passwordLogin, /resolveCentralDatabaseContext_/);
  assert.match(passwordLogin, /getPmsContextTableRecords_/);
  assert.match(passwordLogin, /updatePmsCentralAuthRecordById_/);
  assert.match(passwordLogin, /issuePmsCentralAuthSession_/);
  assert.match(googleLogin, /getPmsContextTableRecords_/);
  assert.match(googleLogin, /issuePmsCentralAuthSession_/);
  assert.match(logout, /findValidAuthSession_\(token, centralContext\)/);
});

test('login session creation audits centrally and compensates an audit failure by revoking the new session', () => {
  const issue = extractFunction(security, 'issuePmsCentralAuthSession_');
  assert.match(issue, /insertPmsCentralAuthRecord_/);
  assert.match(issue, /writePmsCentralAuthenticationAudit_/);
  assert.match(issue, /updatePmsCentralAuthRecordById_/);
  assert.match(issue, /CENTRAL_AUTH_LOGIN_AUDIT_FAILED/);
  assert.match(issue, /CENTRAL_AUTH_SESSION_AUDIT_COMPENSATION_UNCERTAIN/);
});

test('bootstrap and User Admin credential/session paths use CENTRAL auth table helpers', () => {
  [
    'apiGetBootstrapData',
    'apiCreateUserLocked_',
    'apiUpdateUserLocked_',
    'apiAdminResetPasswordLocked_',
    'apiAdminDeleteUserLocked_',
    'apiGetUsersList'
  ].forEach(name => assertNoLegacyAuthStoreAccess(extractFunction(code, name)));

  const bootstrap = extractFunction(code, 'apiGetBootstrapData');
  const create = extractFunction(code, 'apiCreateUserLocked_');
  const update = extractFunction(code, 'apiUpdateUserLocked_');
  const reset = extractFunction(code, 'apiAdminResetPasswordLocked_');
  const remove = extractFunction(code, 'apiAdminDeleteUserLocked_');
  const list = extractFunction(code, 'apiGetUsersList');

  assert.match(bootstrap, /getPmsContextTableRecords_\(\s*centralAuthContext,\s*DB_CONFIG\.TABS\.SYSTEM_SETTINGS\s*\)/);
  assert.match(bootstrap, /getPmsContextTableRecords_\(\s*centralAuthContext,\s*DB_CONFIG\.TABS\.USERS\s*\)/);
  assert.match(bootstrap, /getPmsContextTableRecords_\(\s*centralAuthContext,\s*DB_CONFIG\.TABS\.PROJECT_ASSIGNMENTS\s*\)/);
  assert.match(bootstrap, /getPmsContextTableRecords_\(\s*centralAuthContext,\s*DB_CONFIG\.TABS\.AUTH_CREDENTIALS\s*\)/);
  assert.doesNotMatch(bootstrap, /getTableRecords_\(|getCachedTableRecords_\(/);
  assert.match(create, /getPmsContextTableRecords_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_CREDENTIALS\)/);
  assert.match(update, /updatePmsCentralAuthRecordById_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_CREDENTIALS/);
  assert.match(reset, /updatePmsCentralAuthRecordById_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_CREDENTIALS/);
  assert.match(remove, /deletePmsCentralAuthRecordsByIds_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_SESSIONS/);
  assert.match(remove, /deletePmsCentralAuthRecordsByIds_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_CREDENTIALS/);
  assert.match(list, /getPmsContextTableRecords_\(centralAuthContext, DB_CONFIG\.TABS\.AUTH_CREDENTIALS\)/);
});

test('remaining generic auth-table references are confined to explicit Start Fresh maintenance and import preflight', () => {
  const allowed = new Set([
    'captureStartFreshSecuritySnapshot_',
    'verifyStartFreshPostconditions_',
    'apiStartFreshDatabase',
    'buildDatabaseImportPreflight_'
  ]);
  const functionBlocks = [...code.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(match => {
    const body = extractFunction(code, match[1]);
    return { name: match[1], body };
  });
  const unexpected = functionBlocks.filter(item =>
    !allowed.has(item.name) &&
    /getTableRecords_\(['"]Auth_(?:Credentials|Sessions)['"]\)/.test(item.body)
  ).map(item => item.name);
  assert.deepEqual(unexpected, []);
  assert.match(extractFunction(code, 'apiStartFreshDatabase'), /requiredSecurityTabs/);
  assert.match(extractFunction(code, 'buildDatabaseImportPreflight_'), /sensitiveTables/);
});
