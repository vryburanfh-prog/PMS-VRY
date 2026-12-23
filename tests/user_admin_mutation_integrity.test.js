'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function extractFunction(source, name) {
  const marker = new RegExp('function\\s+' + name + '\\s*\\(');
  const match = marker.exec(source);
  if (!match) throw new Error('Function not found: ' + name);
  const start = match.index;
  const open = source.indexOf('{', match.index + match[0].length);
  if (open < 0) throw new Error('Function body not found: ' + name);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  for (let i = open + 1; i < source.length; i++) {
    const ch = source[i], next = source[i + 1];
    if (lineComment) { if (ch === '\n') lineComment = false; continue; }
    if (blockComment) { if (ch === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '/') { lineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { blockComment = true; i++; continue; }
    if (ch === "'" || ch === '"' || ch.charCodeAt(0) === 96) { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function loadFunction(name, globals = {}) {
  const sandbox = Object.assign({
    createUserAdminMutationContext_: (operation, userId) => ({
      operation, userId: String(userId || ''), completedStages: [], currentStage: '',
      writeAttempted: false, actorContext: null
    }),
    runUserAdminMutationStep_: (mutation, stage, callback) => {
      mutation.currentStage = stage; mutation.writeAttempted = true;
      const result = callback(); mutation.completedStages.push(stage); mutation.currentStage = '';
      return result;
    }
  }, globals);
  vm.createContext(sandbox);
  return new vm.Script('(' + extractFunction(code, name) + ')', { filename: name + '.js' }).runInContext(sandbox);
}

function adminContext() {
  return { user: { userId: 'USR-ACTOR', email: 'actor@example.test', fullName: 'Actor' }, email: 'actor@example.test', role: 'Administrator', isAdmin: true };
}

test('User admin mutation lock always releases after success and failure', () => {
  const calls = [];
  const withLock = loadFunction('withUserAdminMutationLock_', {
    LockService: { getScriptLock: () => ({
      waitLock: ms => calls.push('wait:' + ms),
      releaseLock: () => calls.push('release')
    }) }
  });
  assert.equal(withLock(() => 'ok'), 'ok');
  assert.deepEqual(calls, ['wait:15000', 'release']);
  calls.length = 0;
  assert.throws(() => withLock(() => { throw new Error('mutation failed'); }), /mutation failed/);
  assert.deepEqual(calls, ['wait:15000', 'release']);
});

test('All Users Admin multi-tab mutation entry points acquire the shared script lock', () => {
  const wrappers = [
    ['apiCreateUser', 'apiCreateUserLocked_', ['payload']],
    ['apiUpdateUser', 'apiUpdateUserLocked_', ['USR-9', 'payload']],
    ['apiAdminResetPassword', 'apiAdminResetPasswordLocked_', ['USR-9', 'new-password']],
    ['apiAdminDeleteUser', 'apiAdminDeleteUserLocked_', ['USR-9', 'USR-9']],
    ['apiToggleUserStatus', 'apiToggleUserStatusLocked_', ['USR-9', false, 'reason']]
  ];
  for (const [wrapperName, lockedName, expectedArgs] of wrappers) {
    let lockCount = 0, args = null;
    const wrapper = loadFunction(wrapperName, {
      createUserAdminMutationContext_: operation => ({ operation }),
      userAdminMutationFailureResult_: (mutation, error) => { throw error; },
      withUserAdminMutationLock_: callback => { lockCount++; return callback(); },
      [lockedName]: (...values) => { args = values; return 'locked-result'; }
    });
    assert.equal(wrapper(...expectedArgs), 'locked-result');
    assert.equal(lockCount, 1, wrapperName + ' must use shared lock');
    assert.deepEqual(args.slice(0, expectedArgs.length), expectedArgs);
    assert.equal(args.length, expectedArgs.length + 1);
    assert.ok(args[args.length - 1].operation);
  }
});

test('Last active trusted Administrator cannot be removed from the active set', () => {
  const helper = loadFunction('assertAnotherActiveTrustedAdministratorRemains_', {
    DB_CONFIG: { TABS: { USERS: 'Users' } },
    getTableRecords_: () => [{ User_ID: 'USR-1', Role_Name: 'Administrator', Is_Active: 'TRUE', Email: 'admin@example.test' }],
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    isTrustedAdministratorEmail_: () => true
  });
  assert.throws(() => helper('USR-1', 'delete the account'), /last active trusted Administrator/);
});

test('Last-admin deletion check is performed inside the locked delete handler before audit or writes', () => {
  let auditCalls = 0, deleteCalls = 0;
  const remove = loadFunction('apiAdminDeleteUserLocked_', {
    assertAdministrator_: adminContext,
    ensureHybridAuthTables_: () => {},
    DB_CONFIG: { TABS: { USERS: 'Users', AUTH_SESSIONS: 'Auth_Sessions', AUTH_CREDENTIALS: 'Auth_Credentials', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ User_ID: 'USR-1', Role_Name: 'Administrator', Is_Active: 'TRUE', Email: 'admin@example.test' }),
    isTrustedAdministratorEmail_: () => true,
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    assertAnotherActiveTrustedAdministratorRemains_: () => { throw new Error('last active trusted Administrator'); },
    writeAuditLog_: () => { auditCalls++; },
    getTableRecords_: () => [],
    deleteRecordsByIds_: () => { deleteCalls++; },
    removeTrustedAdminEmail_: () => {}
  });
  assert.throws(() => remove('USR-1', 'USR-1'), /last active trusted Administrator/);
  assert.equal(auditCalls, 0);
  assert.equal(deleteCalls, 0);
});

test('Last active trusted Administrator cannot be deactivated', () => {
  let updates = 0, auditCalls = 0;
  const toggle = loadFunction('apiToggleUserStatusLocked_', {
    assertPermission_: () => ({ user: { userId: 'USR-ACTOR' } }),
    DB_CONFIG: { TABS: { USERS: 'Users' } },
    findRecordRowById_: () => ({ User_ID: 'USR-1', Role_Name: 'Administrator', Is_Active: 'TRUE', Email: 'admin@example.test' }),
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    isTrustedAdministratorEmail_: () => true,
    assertAnotherActiveTrustedAdministratorRemains_: () => { throw new Error('last active trusted Administrator'); },
    updateRecordById_: () => { updates++; },
    revokeUserAuthSessions_: () => {},
    removeTrustedAdminEmail_: () => {},
    addTrustedAdminEmail_: () => {},
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    writeAuditLog_: () => { auditCalls++; }
  });
  assert.throws(() => toggle('USR-1', false, 'test'), /last active trusted Administrator/);
  assert.equal(updates, 0);
  assert.equal(auditCalls, 0);
});

test('Deactivating a non-last trusted Administrator revokes sessions and removes trusted-email status', () => {
  const calls = [];
  const toggle = loadFunction('apiToggleUserStatusLocked_', {
    assertPermission_: () => ({ user: { userId: 'USR-ACTOR' } }),
    DB_CONFIG: { TABS: { USERS: 'Users' } },
    findRecordRowById_: () => ({ User_ID: 'USR-1', Role_Name: 'Administrator', Is_Active: 'TRUE', Email: 'admin@example.test' }),
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    isTrustedAdministratorEmail_: () => true,
    assertAnotherActiveTrustedAdministratorRemains_: () => 1,
    updateRecordById_: (table, key, id, patch) => ({ previous: { Is_Active: 'TRUE' }, updated: { User_ID: id, Is_Active: patch.Is_Active } }),
    revokeUserAuthSessions_: id => calls.push('revoke:' + id),
    removeTrustedAdminEmail_: email => calls.push('remove:' + email),
    addTrustedAdminEmail_: email => calls.push('add:' + email),
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    writeAuditLog_: (ctx, action) => calls.push('audit:' + action)
  });
  const result = toggle('USR-1', false, 'deactivate');
  assert.equal(result.success, true);
  assert.deepEqual(calls, ['revoke:USR-1', 'remove:admin@example.test', 'audit:DEACTIVATE_USER']);
});

test('Changing the last active trusted Administrator role is blocked before profile mutation', () => {
  let updates = 0;
  const update = loadFunction('apiUpdateUserLocked_', {
    assertAdministrator_: adminContext,
    REQUIRED_SYSTEM_ROLES: ['Project Manager'],
    ensureHybridAuthTables_: () => {},
    DB_CONFIG: { TABS: { USERS: 'Users', AUTH_CREDENTIALS: 'Auth_Credentials', PROJECTS: 'Projects', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    getTableRecords_: table => table === 'Users' ? [{ User_ID: 'USR-1', Email: 'admin@example.test', Full_Name: 'Admin', Role_Name: 'Administrator', Role_ID: 'Administrator', Is_Active: 'TRUE' }] : [],
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    isTrustedAdministratorEmail_: () => true,
    assertAnotherActiveTrustedAdministratorRemains_: () => { throw new Error('last active trusted Administrator'); },
    updateRecordById_: () => { updates++; }
  });
  assert.throws(() => update('USR-1', { roleName: 'Project Manager' }), /last active trusted Administrator/);
  assert.equal(updates, 0);
});

test('User update reuses one Users snapshot for target lookup and duplicate-email validation', () => {
  const reads = [];
  let profileUpdate = 0;
  const update = loadFunction('apiUpdateUserLocked_', {
    assertAdministrator_: adminContext,
    REQUIRED_SYSTEM_ROLES: ['Project Manager'],
    ensureHybridAuthTables_: () => {},
    DB_CONFIG: { TABS: { USERS: 'Users', AUTH_CREDENTIALS: 'Auth_Credentials', PROJECTS: 'Projects', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    getTableRecords_: table => {
      reads.push(table);
      if (table === 'Users') return [{
        User_ID: 'USR-1', Email: 'user@example.test', Full_Name: 'User One',
        Role_Name: 'Project Manager', Role_ID: 'Project Manager', Is_Active: 'TRUE'
      }];
      return [];
    },
    normalizeRoleName_: value => value,
    isTruthySheetFlag_: value => value === 'TRUE',
    getNowTimestamp_: () => '2026-12-23T00:00:00Z',
    updateRecordById_: (table, key, id, patch) => {
      if (table === 'Users') profileUpdate++;
      return { previous: { User_ID: id }, updated: Object.assign({ User_ID: id }, patch) };
    },
    syncUserProjectAssignments_: () => [],
    getUserAssignedProjectIds_: () => [],
    writeAuditLog_: () => {},
    runUserAdminMutationStep_: (mutation, stage, callback) => callback()
  });
  const result = update('USR-1', { fullName: 'Updated User' });
  assert.equal(result.success, true);
  assert.equal(profileUpdate, 1);
  assert.equal(reads.filter(table => table === 'Users').length, 1);
});

test('Code.gs parses after user-admin mutation serialization changes', () => {
  assert.doesNotThrow(() => new vm.Script(code, { filename: 'Code.gs' }));
});


test('Admin password reset returns the exact target User_ID for frontend confirmation', () => {
  const reset = extractFunction(code, 'apiAdminResetPasswordLocked_');
  assert.match(reset, /return \{ success: true, userId: String\(userId\) \}/);
});


test('Admin password reset response and UI confirmation are bound to the exact User_ID', () => {
  const reset = extractFunction(code, 'apiAdminResetPasswordLocked_');
  assert.match(reset, /return \{ success: true, userId: String\(userId\) \}/);
  assert.match(html, /res\.success !== true \|\| String\(res\.userId \|\| ''\) !== String\(userId\)/);
});


test('User-admin mutation stages identify completed and failed writes and journal partial outcomes', () => {
  const calls = [];
  const createContext = loadFunction('createUserAdminMutationContext_');
  const runStep = loadFunction('runUserAdminMutationStep_');
  const failure = loadFunction('userAdminMutationFailureResult_', {
    writeAuditLog_: (...args) => calls.push(args)
  });
  const mutation = createContext('CREATE_USER', 'USR-42');
  runStep(mutation, 'Users profile inserted', () => 'written');
  assert.throws(() => runStep(mutation, 'Credential created', () => { throw new Error('credential write failed'); }), /credential write failed/);
  const result = failure(mutation, new Error('credential write failed'), { user: { userId: 'USR-ADMIN' } });
  assert.equal(result.success, false);
  assert.equal(result.partialFailure, true);
  assert.equal(result.outcome, 'uncertain');
  assert.equal(result.userId, 'USR-42');
  assert.deepEqual(Array.from(result.completedStages), ['Users profile inserted']);
  assert.equal(result.failedStage, 'Credential created');
  assert.equal(result.journaled, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1], 'USER_ADMIN_PARTIAL_FAILURE');
});

test('Validation failures before the first write remain ordinary errors, not partial outcomes', () => {
  const failure = loadFunction('userAdminMutationFailureResult_');
  const mutation = loadFunction('createUserAdminMutationContext_')('UPDATE_USER', 'USR-42');
  const result = failure(mutation, new Error('invalid email'));
  assert.equal(result.success, false);
  assert.equal(result.partialFailure, false);
  assert.equal(result.outcome, 'rejected');
  assert.match(result.error, /invalid email/);
});

test('All five locked user-admin mutations track write stages and convert post-write errors to uncertain results', () => {
  const pairs = [
    ['apiCreateUser', 'apiCreateUserLocked_', 'CREATE_USER'],
    ['apiUpdateUser', 'apiUpdateUserLocked_', 'UPDATE_USER'],
    ['apiToggleUserStatus', 'apiToggleUserStatusLocked_', 'DEACTIVATE_USER'],
    ['apiAdminDeleteUser', 'apiAdminDeleteUserLocked_', 'DELETE_USER'],
    ['apiAdminResetPassword', 'apiAdminResetPasswordLocked_', 'RESET_PASSWORD']
  ];
  for (const [wrapperName, lockedName] of pairs) {
    const wrapperSource = extractFunction(code, wrapperName);
    const lockedSource = extractFunction(code, lockedName);
    assert.match(wrapperSource, /createUserAdminMutationContext_/);
    assert.match(wrapperSource, /userAdminMutationFailureResult_/);
    assert.match(lockedSource, /runUserAdminMutationStep_/);
  }
});

test('Frontend warns not to retry uncertain user-admin mutations and refreshes the user list', () => {
  assert.match(html, /function userAdminMutationFailureMessage_/);
  for (const operation of ['CREATE_USER', 'UPDATE_USER', 'ACTIVATE_USER', 'DEACTIVATE_USER', 'DELETE_USER', 'RESET_PASSWORD']) {
    assert.ok(html.includes("'" + operation + "'") || html.includes(operation), 'Missing UI outcome handling for ' + operation);
  }
  assert.match(html, /Do not retry yet/);
  assert.match(html, /Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs/);
  assert.match(html, /Do not share the entered temporary password/);
});

