'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

test('session context endpoint fails closed for unauthenticated requests', () => {
  const fn = extract('apiGetSessionContext');
  const result = vm.runInNewContext('(' + fn + ')', {
    getCurrentUserContext_: () => ({ authenticated: false, error: 'Session expired' })
  })();
  assert.equal(result.success, false);
  assert.equal(result.error, 'Session expired');
});

test('bootstrap exposes only allowlisted settings and omits user data without Users Admin view', () => {
  const fn = extract('apiGetBootstrapData');
  let userReads = 0;
  const result = vm.runInNewContext('(' + fn + ')', {
    DB_CONFIG: { TABS: { SYSTEM_SETTINGS: 'Settings', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Assignments' } },
    getCurrentUserContext_: () => ({
      authenticated: true, email: 'pm@example.test', role: 'Project Manager',
      isAdmin: false, isGlobalViewer: false, assignedProjectIds: [' P-1 '],
      permissions: { Users_Admin: { view: false } }
    }),
    getCachedTableRecords_: () => [
      { Setting_Key: 'enable_financial_module', Setting_Value: 'true' },
      { Setting_Key: 'GOOGLE_OAUTH_CLIENT_ID', Setting_Value: 'secret-client-id' },
      { Setting_Key: 'PM_ADMIN_EMAILS', Setting_Value: 'admin@example.test' }
    ],
    getTableRecords_: () => { userReads++; return []; },
    isTruthySheetFlag_: value => value === true || String(value).toLowerCase() === 'true'
  })();
  assert.equal(result.success, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.settings)), { enable_financial_module: 'true' });
  assert.deepEqual(JSON.parse(JSON.stringify(result.users)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.scope.assignedProjectIds)), ['P-1']);
  assert.equal(userReads, 0);
  assert.equal(JSON.stringify(result).includes('secret-client-id'), false);
  assert.equal(JSON.stringify(result).includes('admin@example.test'), false);
});

test('bootstrap redacts credential fields and returns only active project assignments to authorized user administrators', () => {
  const fn = extract('apiGetBootstrapData');
  const result = vm.runInNewContext('(' + fn + ')', {
    DB_CONFIG: { TABS: { SYSTEM_SETTINGS: 'Settings', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Assignments' } },
    getCurrentUserContext_: () => ({
      authenticated: true, email: 'admin@example.test', role: 'Administrator',
      isAdmin: true, assignedProjectIds: [],
      permissions: { Users_Admin: { view: true } }
    }),
    getCachedTableRecords_: () => [],
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-1', Email: 'user@example.test', Full_Name: 'Project User', Password_Hash: 'hash-secret', Reset_Token: 'reset-secret' }
    ] : [
      { User_ID: 'U-1', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true },
      { User_ID: 'U-1', Project_ID: 'P-2', Assignment_Status: 'Revoked', Is_Active: true },
      { User_ID: 'U-1', Project_ID: 'P-3', Assignment_Status: 'Active', Is_Active: false }
    ],
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value).toLowerCase()),
    isProjectAssignmentActive_: assignment => {
      const status = String(assignment && assignment.Assignment_Status || '').trim().toLowerCase();
      const flagActive = !assignment || assignment.Is_Active === undefined || assignment.Is_Active === ''
        ? true : (assignment.Is_Active === true || ['true', 'yes', '1'].includes(String(assignment.Is_Active).trim().toLowerCase()));
      return (!status || status === 'active') && flagActive;
    }
  })();
  assert.equal(result.success, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.users[0].Assigned_Project_IDs)), ['P-1']);
  assert.equal(Object.hasOwn(result.users[0], 'Password_Hash'), false);
  assert.equal(Object.hasOwn(result.users[0], 'Reset_Token'), false);
  assert.equal(JSON.stringify(result).includes('hash-secret'), false);
  assert.equal(JSON.stringify(result).includes('reset-secret'), false);
});

test('legacy WBS depth endpoint remains read-only and requires the privileged WBS guard', () => {
  const fn = extract('apiSaveProjectWbsDepth');
  let guard = null, lookup = null;
  const result = vm.runInNewContext('(' + fn + ')', {
    assertPrivilegedWbsRole_: (...args) => { guard = args; },
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    findRecordRowById_: (...args) => { lookup = args; return { Project_ID: 'P-1' }; }
  })('P-1', 3);
  assert.deepEqual(guard, ['P-1', 'edit']);
  assert.deepEqual(lookup, ['Projects', 'Project_ID', 'P-1']);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { success: true, depth: 2, fixed: true });
});

test('portfolio controls delegates project scope to the portfolio authorization path', () => {
  const fn = extract('apiGetPortfolioControlsSummary');
  let portfolioArgs = null;
  const result = vm.runInNewContext('(' + fn + ')', {
    apiGetPortfolioData: filters => {
      portfolioArgs = filters;
      return { context: { isAdmin: false, permissions: {} }, projects: [] };
    },
    Utilities: { formatDate: () => '2026-12-04' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    DB_CONFIG: { TABS: {} },
    getTableRecords_: () => { throw new Error('No module data should be read for an empty authorized portfolio'); }
  })({ status: 'Active' });
  assert.deepEqual(JSON.parse(JSON.stringify(portfolioArgs)), { status: 'Active' });
  assert.equal(result.success, true);
  assert.equal(result.projectCount, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(result.projects)), []);
});


test('trigger, escalation mutation and snapshot capture authorize before delegated reads', () => {
  const cases = [
    ['apiSaveDigestTriggerConfig', 'apiGetDigestTriggerStatus', "assertPermission_('Projects', 'view'", 'isPhase17Admin_'],
    ['apiUpsertEscalationItem', 'apiGetEscalationsData', "assertPermission_('Projects', 'edit'", 'assertPrivilegedManagementRole_'],
    ['apiCapturePmoSnapshot', 'apiGetSnapshotsAndTemplatesData', "assertPermission_('Projects', 'edit'", 'assertPrivilegedManagementRole_']
  ];
  for (const [name, delegated, permission, role] of cases) {
    const body = extract(name);
    const roleGuard = body.indexOf(role + '(');
    const permissionGuard = body.indexOf(permission);
    const delegatedCall = body.indexOf(delegated + '(');
    assert.ok(roleGuard >= 0, name + ' must establish its privileged role before delegation');
    assert.ok(permissionGuard >= 0, name + ' must establish project permission before delegation');
    assert.ok(delegatedCall > Math.max(roleGuard, permissionGuard),
      name + ' must complete both authorization checks before delegating to ' + delegated);
  }
});

test('delegated PMO digest and escalation readers authorize scope before invoking module APIs', () => {
  for (const name of ['apiBuildUnifiedPmoDigest', 'apiGetEscalationsData']) {
    const body = extract(name);
    const roleGuard = body.indexOf('assertPrivilegedManagementRole_(');
    const permissionGuard = body.indexOf("assertPermission_('Projects', 'view'");
    assert.ok(roleGuard >= 0, name + ' must enforce the privileged management role');
    assert.ok(permissionGuard > roleGuard, name + ' must establish project view permission after role validation');
    for (const delegated of ['apiGetExecutiveDashboardData', 'apiGetAlertThresholdsData', 'apiGetScheduleRiskData']) {
      const call = body.indexOf(delegated + '(');
      if (call >= 0) assert.ok(call > permissionGuard, name + ' must authorize before delegating to ' + delegated);
    }
  }
});


test('direct API-to-API delegation map is explicit and fully reviewed', () => {
  const expected = {
    apiBuildUnifiedPmoDigest: ['apiGetExecutiveDashboardData', 'apiGetAlertThresholdsData', 'apiGetScheduleRiskData'],
    apiSaveDigestTriggerConfig: ['apiGetDigestTriggerStatus'],
    apiGetEscalationsData: ['apiGetAlertThresholdsData', 'apiGetScheduleRiskData'],
    apiUpsertEscalationItem: ['apiGetEscalationsData'],
    apiCapturePmoSnapshot: ['apiGetSnapshotsAndTemplatesData'],
    apiGetPortfolioControlsSummary: ['apiGetPortfolioData']
  };
  const actual = {};
  const declarations = [...source.matchAll(/function\s+(api[A-Za-z0-9_]+)\s*\(/g)].map(match => match[1]);
  for (const name of declarations) {
    const body = extract(name);
    const calls = [...body.matchAll(/\b(api[A-Z][A-Za-z0-9_]*)\s*\(/g)]
      .map(match => match[1]).filter(call => call !== name);
    if (calls.length) actual[name] = [...new Set(calls)].sort();
  }
  const normalizedExpected = Object.fromEntries(Object.entries(expected).map(([name, calls]) => [name, calls.slice().sort()]));
  assert.deepEqual(actual, normalizedExpected,
    'Any new direct API delegation must be added to this map and receive an authorization-path test');
});

test('authenticated user project scope uses the canonical fail-closed assignment access policy', () => {
  const securitySource = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = securitySource.indexOf('function buildAuthenticatedUserContext_(');
  assert.ok(start >= 0, 'buildAuthenticatedUserContext_ must exist in Security.gs');
  const open = securitySource.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (let i = open; i < securitySource.length; i++) {
    if (securitySource[i] === '{') depth++;
    if (securitySource[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(end > start, 'buildAuthenticatedUserContext_ must have a complete function body');
  const body = securitySource.slice(start, end);
  assert.match(body, /isProjectAssignmentActive_\(a\)/,
    'authenticated project scope must share the canonical assignment lifecycle/access policy');
  assert.doesNotMatch(body, /statusActive\s*=\s*a\.Assignment_Status/,
    'authentication must not independently treat unknown assignment lifecycle states as active');
});


test('password credential creation verifies the inserted row before user creation can commit', () => {
  const securitySource = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = securitySource.indexOf('function createPasswordCredential_(');
  assert.ok(start >= 0, 'createPasswordCredential_ must exist in Security.gs');
  const open = securitySource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < securitySource.length; i++) {
    if (securitySource[i] === '{') depth++;
    if (securitySource[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  const body = securitySource.slice(start, end);
  assert.match(body, /invalidateTableCache_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS\)/);
  assert.match(body, /const persistedMatches = \(getTableRecords_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS\)/);
  assert.match(body, /Password credential insert read-back did not match the intended fields/);
});


test('session revocation verifies every persisted Revoked_At after-image before returning', () => {
  const securitySource = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = securitySource.indexOf('function revokeUserAuthSessions_(');
  assert.ok(start >= 0, 'revokeUserAuthSessions_ must exist in Security.gs');
  const open = securitySource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < securitySource.length; i++) {
    if (securitySource[i] === '{') depth++;
    if (securitySource[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  const body = securitySource.slice(start, end);
  const write = body.indexOf("updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID'");
  const invalidate = body.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS)', write);
  const readback = body.indexOf('const persistedSessions = assertUserAuthSessionIdentitiesUnique_(userId)', invalidate);
  const beforeImage = body.indexOf('assertAuthSessionRollbackMatchesBeforeImage_(currentSession, originalSession, userId)', readback);
  const afterImage = body.indexOf('Session revocation read-back did not match the intended after-image', beforeImage);
  const catchBlock = body.indexOf('} catch (error)', afterImage);
  assert.ok(write >= 0 && invalidate > write && readback > invalidate &&
    beforeImage > readback && afterImage > beforeImage && catchBlock > afterImage,
    'session revocation read-back must run inside the transaction try block so mismatch triggers compensation');
});

