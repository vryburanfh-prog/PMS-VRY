'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const securitySource = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');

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

test('apiUpdateUser captures fresh before-images for every table it may mutate', () => {
  const body = extractFunction('apiUpdateUser');
  const targetRead = body.indexOf("findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId)");
  const credentialRead = body.indexOf('const credentialMatches =');
  const assignmentRead = body.indexOf('const oldAssignments =');
  const sessionRead = body.indexOf('const oldSessions =');
  const auditRead = body.indexOf('priorUpdateAuditIds = (getTableRecords_');
  for (const [label, read, table] of [
    ['user', targetRead, 'USERS'],
    ['credential', credentialRead, 'AUTH_CREDENTIALS'],
    ['assignment', assignmentRead, 'PROJECT_ASSIGNMENTS'],
    ['session', sessionRead, 'AUTH_SESSIONS'],
    ['audit', auditRead, 'AUDIT_LOGS']
  ]) {
    const invalidate = body.lastIndexOf('invalidateTableCache_(DB_CONFIG.TABS.' + table + ')', read);
    assert.ok(invalidate >= 0 && invalidate < read,
      label + ' before-image must be captured only after invalidating its table cache');
  }
});

test('apiUpdateUser profile rollback verifies the exact after-image before restoring the before-image', () => {
  const body = extractFunction('apiUpdateUser');
  const capture = body.indexOf('updatedUserAfterImage = Object.assign({}, result.updated)');
  const rollback = body.indexOf("attemptRollback('user profile'");
  const uniqueRead = body.indexOf("getTableRecords_(DB_CONFIG.TABS.USERS)", rollback);
  const beforeImageNoop = body.indexOf('if (matchesImage(current, rollbackSnapshots.user)) return;', uniqueRead);
  const afterImageGuard = body.indexOf('if (!matchesImage(current, updatedUserAfterImage))', beforeImageNoop);
  const restore = body.indexOf("updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', userId, restore)", afterImageGuard);
  assert.ok(capture >= 0 && rollback > capture && uniqueRead > rollback &&
    beforeImageNoop > uniqueRead && afterImageGuard > beforeImageNoop && restore > afterImageGuard,
    'profile compensation must re-read a unique user, recognize an unchanged before-image, and restore only an exact transaction after-image');
  assert.match(body, /User_ID is missing or ambiguous during rollback; restoration is unsafe/);
  assert.match(body, /User profile differs from the attempted update after-image; restoration is unsafe/);
  assert.doesNotMatch(body, /updateRecordById_\(DB_CONFIG\.TABS\.USERS, 'User_ID', userId, rollbackSnapshots\.user\)/,
    'profile rollback must not blindly overwrite a changed same-ID user row');
});

test('apiUpdateUser synchronizes profile changes only to operational assignments and preserves lifecycle history', () => {
  const body = extractFunction('apiUpdateUser');
  const syncStart = body.indexOf('// Keep legacy assignment rows in sync when an email address changes.');
  const syncEnd = body.indexOf('desiredAssignmentIds = payload.assignedProjectIds', syncStart);
  const syncBlock = body.slice(syncStart, syncEnd);
  assert.match(syncBlock, /belongsToUser && isProjectAssignmentActive_\(a\)/,
    'only active and legacy-active assignments may receive current profile identity updates');
  assert.match(syncBlock, /unknown lifecycle states remain immutable historical records/);
  assert.match(body, /syncUserProjectAssignments_\(result\.updated, desiredAssignmentIds, ctx, assignmentUpdateTimestamp\)/);
});

test('apiUpdateUser assignment rollback deletes or restores only exact transaction after-images', () => {
  const body = extractFunction('apiUpdateUser');
  const captureStart = body.indexOf('const assignmentUpdateTimestamp = getNowTimestamp_()');
  const captureFinally = body.indexOf('finally {', captureStart);
  const afterImageCapture = body.indexOf('assignmentAfterImages = Object.create(null)', captureFinally);
  const globalIdentityCheck = body.indexOf('globalMatches.length !== 1', afterImageCapture);
  const cleanupStart = body.indexOf('const createdRows = currentRelated.filter', globalIdentityCheck);
  const createdAfterImageGuard = body.indexOf('Created assignment differs from its transaction after-image; deletion is unsafe', cleanupStart);
  const cleanupDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', createdIds)", createdAfterImageGuard);
  const cleanupReadback = body.indexOf('const remainingCreated =', cleanupDelete);
  const cleanupErrorCapture = body.indexOf("rowErrors.push('Created assignment cleanup:", cleanupStart);
  const originalRestore = body.indexOf('rollbackSnapshots.assignments.forEach(function (row)', cleanupErrorCapture);
  const originalAfterImageGuard = body.indexOf('Assignment differs from its transaction after-image; restoration is unsafe', originalRestore);
  const restore = body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', id, restore)", originalAfterImageGuard);
  assert.ok(captureStart >= 0 && captureFinally > captureStart && afterImageCapture > captureFinally &&
    globalIdentityCheck > afterImageCapture && cleanupStart > globalIdentityCheck &&
    createdAfterImageGuard > cleanupStart && cleanupDelete > createdAfterImageGuard &&
    cleanupReadback > cleanupDelete && cleanupErrorCapture > cleanupReadback &&
    originalRestore > cleanupErrorCapture && originalAfterImageGuard > originalRestore &&
    restore > originalAfterImageGuard,
    'assignment compensation must capture persisted after-images and compare them before deleting or restoring rows');
  assert.match(body, /sameNonTransactionFields/);
  assert.match(body, /An unrelated assignment field changed during user update; after-image is unsafe/);
  assert.match(body, /Assignment profile fields differ from both before-image and intended patch/);
  assert.match(body, /Assignment activation fields differ from both before-image and intended patch/);
  assert.match(body, /New assignment does not match the intended user-update insert/);
  assert.match(body, /syncUserProjectAssignments_\(result\.updated, desiredAssignmentIds, ctx, assignmentUpdateTimestamp\)/);
  assert.match(body, /Assignment after-images were not captured; cleanup is unsafe/);
  assert.match(body, /Created assignment is missing, ambiguous, or changed from its transaction after-image/);
  assert.match(body, /Assignment disappeared during rollback; restoration is unsafe/);
  assert.match(body, /Duplicate Assignment_ID; restoration is unsafe/);
  assert.doesNotMatch(body, /insertRecords_\(DB_CONFIG\.TABS\.PROJECT_ASSIGNMENTS, \[row\]\)/,
    'rollback must not recreate an assignment that disappeared outside the transaction');
});

test('apiUpdateUser refuses to restore session or assignment IDs that changed ownership', () => {
  const body = extractFunction('apiUpdateUser');
  const sessionBeforeImageGuard = body.indexOf('assertAuthSessionRollbackMatchesBeforeImage_(currentSession, session, userId)');
  const sessionRevocationTimestampGuard = body.indexOf('currentRevokedAt !== sessionRevocationTimestamp', sessionBeforeImageGuard);
  const sessionFieldRestore = body.indexOf("updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionId, {", sessionRevocationTimestampGuard);
  assert.ok(sessionBeforeImageGuard >= 0 && sessionRevocationTimestampGuard > sessionBeforeImageGuard &&
    sessionFieldRestore > sessionRevocationTimestampGuard,
    'session rollback must compare the before-image and exact transaction revocation timestamp before restoring only Revoked_At');
  assert.match(body, /if \(!sessionRevocationAttempted\) return;/,
    'session rollback must not rewrite snapshots when this update did not attempt revocation');
  assert.match(body, /Session disappeared during rollback; restoration is unsafe/);
  assert.doesNotMatch(body.slice(sessionBeforeImageGuard, body.indexOf("attemptRollback('project assignments'", sessionBeforeImageGuard)), /insertRecords_\(/,
    'rollback must not recreate a session that disappeared outside this transaction');

  const assignmentGuard = body.indexOf('matchesImage(current, assignmentAfterImages[id])');
  const assignmentWrite = body.indexOf("updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', id, restore)", assignmentGuard);
  assert.ok(assignmentGuard >= 0 && assignmentWrite > assignmentGuard,
    'a same-ID assignment must match the exact transaction after-image before restoration');
});


test('admin user listing validates unique user, email, credential and assignment identities', () => {
  const body = extractFunction('apiGetUsersList');
  const credentialRead = body.indexOf('const credentialRows =');
  const credentialId = body.indexOf("assertUniqueVisibleRowIds_(credentialRows, 'Credential_ID'");
  const credentialUser = body.indexOf("assertUniqueVisibleRowIds_(credentialRows, 'User_ID'");
  const assignmentRead = body.indexOf('const assignmentRows =');
  const assignmentId = body.indexOf("assertUniqueVisibleRowIds_(assignmentRows, 'Assignment_ID'");
  const usersRead = body.indexOf('const userRows =');
  const userId = body.indexOf("assertUniqueVisibleRowIds_(userRows, 'User_ID'");
  const email = body.indexOf("assertUniqueNormalizedUserEmails_(userRows, 'User administration', passwordUserIds)");
  assert.ok(credentialRead >= 0 && credentialId > credentialRead && credentialUser > credentialId &&
    assignmentRead > credentialUser && assignmentId > assignmentRead &&
    usersRead > assignmentId && userId > usersRead && email > userId,
    'the admin list must validate every identity source before mapping user rows');

  const helper = vm.runInNewContext('(' + extractFunction('assertUniqueNormalizedUserEmails_') + ')');
  assert.equal(helper([{ User_ID: 'USR-1', Email: 'A@example.com' }, { User_ID: 'USR-2', Email: 'b@example.com' }], 'User test'), true);
  assert.throws(() => helper([{ User_ID: 'USR-1', Email: 'A@example.com' }, { User_ID: 'USR-2', Email: 'a@example.com' }], 'User test'), /duplicate normalized Email/);
  assert.equal(helper([{ User_ID: 'USR-3', Email: '' }], 'User test', new Set(['USR-3'])), true,
    'an account with a blank email is valid only when its User_ID has an active password credential');
  assert.throws(() => helper([{ User_ID: 'USR-4', Email: '' }], 'User test', new Set()), /missing Email and no active password-login credential/);
  assert.throws(() => helper([{ User_ID: 'USR-3', Email: '' }], 'User test', new Set(['USR-4'])), /missing Email and no active password-login credential/);
});

test('Users active flag reads and writes tolerate casing-only legacy headers', () => {
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const readStart = database.indexOf('function getTableRecords_(');
  const readEnd = database.indexOf('\nfunction ', readStart + 10);
  const readBody = database.slice(readStart, readEnd);
  assert.match(readBody, /tabName === 'Users' && header\.toLowerCase\(\) === 'is_active'/);
  assert.match(readBody, /obj\.Is_Active = val/);
  assert.match(readBody, /ambiguous Is_Active columns/);

  const findStart = database.indexOf('function findRecordRowById_(');
  const findEnd = database.indexOf('\nfunction ', findStart + 10);
  const findBody = database.slice(findStart, findEnd);
  assert.match(findBody, /record\.Is_Active = record\[activeHeaderMatches\[0\]\.header\]/);
  assert.match(findBody, /ambiguous Is_Active columns/);

  const updateStart = database.indexOf('function updateRecordById_(');
  const updateEnd = database.indexOf('\nfunction ', updateStart + 10);
  const updateBody = database.slice(updateStart, updateEnd);
  assert.match(updateBody, /item\.header\.toLowerCase\(\) === 'is_active'/);
  assert.match(updateBody, /isCanonicalActiveUpdate/);
  assert.match(updateBody, /updated\.Is_Active = updated\[activeHeader\]/);
  assert.match(updateBody, /ambiguous Is_Active columns/);
});

test('apiToggleUserStatus rejects non-Boolean status inputs before acquiring the mutation lock', () => {
  const body = extractFunction('apiToggleUserStatus');
  const validation = body.indexOf("if (typeof setActive !== 'boolean') throw new Error('setActive must be a Boolean.')");
  const lock = body.indexOf('LockService.getScriptLock()');
  assert.ok(validation > 0 && lock > validation,
    'status type validation must run before any lock or mutation work');

  const api = vm.runInNewContext('(' + body + ')');
  assert.throws(() => api('user-1', 'false'), /setActive must be a Boolean/);
  assert.throws(() => api('user-1', 0), /setActive must be a Boolean/);
  assert.throws(() => api('user-1', null), /setActive must be a Boolean/);
});

test('hard user deletion preserves project assignment history by requiring deactivation instead', () => {
  const guard = extractFunction('assertUserDeletionHasNoGovernedReferences_');
  const assignmentCheck = guard.indexOf('const assignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS)');
  const rejection = guard.indexOf('Cannot permanently delete this user while project assignment history exists');
  const approvalChecks = guard.indexOf('const approvalTab = DB_CONFIG.TABS.CHANGE_APPROVALS');
  assert.ok(assignmentCheck >= 0 && rejection > assignmentCheck && approvalChecks > rejection,
    'project assignment history must block hard deletion before any destructive operation');
  const deletion = extractFunction('apiAdminDeleteUser');
  const preflight = deletion.indexOf('assertUserDeletionHasNoGovernedReferences_(id, target.Email)');
  const assignmentSnapshot = deletion.indexOf('const assignmentSnapshots =');
  const assignmentDelete = deletion.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID'");
  assert.ok(preflight >= 0 && assignmentSnapshot > preflight && assignmentDelete > assignmentSnapshot,
    'the assignment-history guard must run before the deletion transaction can reach assignment deletion');
});

test('apiAdminDeleteUser verifies the user profile is absent before returning success', () => {
  const body = extractFunction('apiAdminDeleteUser');
  const deleteCall = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id])");
  const readBack = body.indexOf('const remainingUserRows =', deleteCall);
  const absenceGuard = body.indexOf('if (remainingUserRows.length)', readBack);
  const successReturn = body.indexOf('return { success: true, deletedUserId: id', absenceGuard);
  assert.ok(deleteCall >= 0 && readBack > deleteCall && absenceGuard > readBack && successReturn > absenceGuard,
    'user deletion must perform a fresh read-back and reject success while the profile remains');
  assert.match(body.slice(readBack, absenceGuard), /getTableRecords_\(DB_CONFIG\.TABS\.USERS\)/);
});

test('apiAdminDeleteUser rollback refuses to overwrite a changed same-ID replacement row', () => {
  const body = extractFunction('apiAdminDeleteUser');
  const restoreStart = body.indexOf('function restoreRows(');
  const currentMatch = body.indexOf('if (currentRows.length === 1)', restoreStart);
  const compare = body.indexOf('const matchesBeforeImage =', currentMatch);
  const guard = body.indexOf('if (!matchesBeforeImage)', compare);
  const unsafeError = body.indexOf('differs from deletion before-image; restoration is unsafe', guard);
  const restoreBranchEnd = body.indexOf('} else {', guard);
  assert.ok(restoreStart >= 0 && currentMatch > restoreStart && compare > currentMatch &&
    guard > compare && unsafeError > guard && restoreBranchEnd > unsafeError);
  assert.doesNotMatch(body.slice(currentMatch, restoreBranchEnd), /updateRecordById_\(/,
    'an existing same-ID row must be verified, not overwritten during deletion rollback');
  assert.match(body, /key !== '_rowIndex'/,
    'row-position changes caused by prior deletions must not invalidate the before-image comparison');
});

test('apiUpdateUser credential rollback restores only transaction-owned promotion fields', () => {
  const body = extractFunction('apiUpdateUser');
  assert.match(body, /credentialDisablePatch = \{ Is_Active:'FALSE', Updated_At:getNowTimestamp_\(\) \}/);
  assert.match(body, /Credential record differs from the user-update before-image; restoration is unsafe/);
  assert.match(body, /Credential field ' \+ key \+ ' changed after the attempted user update; restoration is unsafe/);
  assert.match(body, /updateRecordById_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS, 'Credential_ID', original\.Credential_ID, restorePatch\)/);
  assert.doesNotMatch(body, /updateRecordById_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS, 'Credential_ID',\s*rollbackSnapshots\.credential\.Credential_ID, rollbackSnapshots\.credential\)/,
    'user update rollback must not rewrite the complete stale credential row');
  assert.match(body, /if \(!credentialDisablePatch\) return;/);
});

test('apiAdminResetPassword verifies the persisted credential after-image before revoking sessions or auditing success', () => {
  const body = extractFunction('apiAdminResetPassword');
  const write = body.indexOf("updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', credential.Credential_ID, resetCredentialPatch)");
  const invalidate = body.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS)', write);
  const readback = body.indexOf('const updatedCredentialMatches =', invalidate);
  const mismatchGuard = body.indexOf('Password reset credential read-back did not match the intended after-image', readback);
  const revoke = body.indexOf('revokeUserAuthSessions_(userId, sessionRevocationTimestamp)', mismatchGuard);
  assert.ok(write >= 0 && invalidate > write && readback > invalidate && mismatchGuard > readback && revoke > mismatchGuard,
    'password reset must verify its credential write before revoking sessions or reporting success');
  assert.match(body, /Password reset credential read-back is missing or ambiguous/);
});

test('password reset credential rollback compares before and intended after-images and restores only reset fields', () => {
  const body = extractFunction('apiAdminResetPassword');
  assert.match(body, /resetCredentialPatch = \{/);
  assert.match(body, /currentMatches\.length !== 1/);
  assert.match(body, /Credential_ID now belongs to another user; restoration is unsafe/);
  assert.match(body, /Credential record differs from the password-reset before-image; restoration is unsafe/);
  assert.match(body, /Credential field ' \+ key \+ ' changed after the attempted reset; restoration is unsafe/);
  assert.match(body, /updateRecordById_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS, 'Credential_ID', oldCredential\.Credential_ID, restorePatch\)/);
  assert.doesNotMatch(body, /updateRecordById_\(DB_CONFIG\.TABS\.AUTH_CREDENTIALS, 'Credential_ID', oldCredential\.Credential_ID, oldCredential\)/,
    'password reset rollback must not rewrite the complete stale credential row');
});

test('password reset and user deactivation restore only transaction-owned session revocation fields', () => {
  for (const endpointName of ['apiAdminResetPassword', 'apiToggleUserStatus']) {
    const body = extractFunction(endpointName);
    assert.match(body, /sessionRevocationAttempted = true/);
    assert.match(body, /revokeUserAuthSessions_\([^,]+, sessionRevocationTimestamp\)/);
    assert.match(body, /assertAuthSessionRollbackMatchesBeforeImage_\(currentSession/);
    assert.match(body, /currentRevokedAt !== sessionRevocationTimestamp/);
    assert.match(body, /Revoked_At: (?:row|session)\.Revoked_At \|\| ''/);
    assert.match(body, /Session disappeared during rollback; restoration is unsafe/);
    assert.match(body, /if \(!sessionRevocationAttempted\) return;/);
    assert.doesNotMatch(body, /insertRecords_\(DB_CONFIG\.TABS\.AUTH_SESSIONS/,
      endpointName + ' must not recreate a session that disappeared outside the transaction');
  }
});

test('session rollback restores only the original session with Revoked_At as the sole allowed difference', () => {
  const helper = vm.runInNewContext('(' + extractFunction('assertAuthSessionRollbackMatchesBeforeImage_') + ')');
  const snapshot = { Session_ID: 'SES-1', User_ID: 'USR-1', Token_Hash: 'hash-original',
    Auth_Method: 'PASSWORD', Revoked_At: '', _rowIndex: 4 };
  const revoked = { Session_ID: 'SES-1', User_ID: 'USR-1', Token_Hash: 'hash-original',
    Auth_Method: 'PASSWORD', Revoked_At: '2026-12-08T12:00:00.000Z', _rowIndex: 3 };
  assert.equal(helper(revoked, snapshot, 'USR-1'), true);
  assert.throws(() => helper(Object.assign({}, revoked, { User_ID: 'USR-2' }), snapshot, 'USR-1'),
    /different user; restoration is unsafe/);
  assert.throws(() => helper(Object.assign({}, revoked, { Token_Hash: 'replacement-hash' }), snapshot, 'USR-1'),
    /differs from the revocation before-image/);

  for (const endpointName of ['apiAdminResetPassword', 'apiToggleUserStatus', 'apiUpdateUser']) {
    const body = extractFunction(endpointName);
    assert.match(body, /assertAuthSessionRollbackMatchesBeforeImage_\(/,
      endpointName + ' must validate a same-ID session before restoring its snapshot');
  }
});


const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('username/password-only users can open and submit the edit form without a Google email', () => {
  const emailStart = html.indexOf('<input id="edit-user-email"');
  const emailEnd = html.indexOf('>', emailStart);
  assert.ok(emailStart >= 0 && emailEnd > emailStart, 'edit email input must exist');
  const emailMarkup = html.slice(emailStart, emailEnd + 1);
  assert.ok(emailMarkup.includes('type="email"'));
  assert.ok(!emailMarkup.includes('required'),
    'Google email must be optional in the edit form for password-login users');
  assert.ok(emailMarkup.includes('Leave blank for username/password login'));
  const submit = html.slice(html.indexOf('function handleEditUserSubmit(e)'), html.indexOf('function handleAddUserSubmit(e)'));
  assert.ok(submit.includes("email: document.getElementById('edit-user-email').value.trim()"));
  const open = html.slice(html.indexOf('function openEditUserModal_('), html.indexOf('function closeEditUserModal_('));
  assert.ok(open.includes("String(u.User_ID || '').trim() === String(userId || '').trim()"),
    'user lookup must normalize incidental whitespace around User_ID');
});

test('admin user status rendering treats Boolean false and textual FALSE as inactive', () => {
  const activeFlagExpression = "u.Is_Active === true || ['TRUE', 'YES', '1'].includes(String(u.Is_Active == null ? '' : u.Is_Active).trim().toUpperCase())";
  assert.ok(html.includes(activeFlagExpression), 'user table renderers must parse true/false values without treating false as missing');
  assert.ok(!html.includes("String(u.Is_Active || 'TRUE')"),
    'Boolean false must not be replaced by the default-active value');
});


test('password-login indicators require an active credential with a non-empty username', () => {
  const list = extractFunction('apiGetUsersList');
  assert.match(list, /isTruthySheetFlag_\(r\.Is_Active\) && String\(r\.Username \|\| ''\)\.trim\(\)/,
    'Gmail-only or incomplete credential rows must not expose password-login controls');
  assert.match(list, /Has_Password_Login: passwordUserIds\.has/);
  const reset = extractFunction('apiAdminResetPassword');
  assert.match(reset, /!isTruthySheetFlag_\(credential\.Is_Active\)/);
  assert.match(reset, /!String\(credential\.Username \|\| ''\)\.trim\(\)/,
    'server-side reset must reject inactive or incomplete password credentials');
});


test('apiAdminDeleteUser verifies sessions credentials and assignments are absent before deleting the profile', () => {
  const body = extractFunction('apiAdminDeleteUser');
  const sessionDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_SESSIONS");
  const credentialDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS");
  const assignmentDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS");
  const sessionsReadback = body.indexOf('const remainingSessions =', assignmentDelete);
  const credentialsReadback = body.indexOf('const remainingCredentials =', sessionsReadback);
  const assignmentsReadback = body.indexOf('const remainingAssignments =', credentialsReadback);
  const profileDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id])", assignmentsReadback);
  assert.ok(sessionDelete >= 0 && credentialDelete > sessionDelete && assignmentDelete > credentialDelete &&
    sessionsReadback > assignmentDelete && credentialsReadback > sessionsReadback &&
    assignmentsReadback > credentialsReadback && profileDelete > assignmentsReadback,
    'related access rows must be verified absent after their deletes and before the user profile is removed');
  assert.match(body.slice(sessionsReadback, credentialsReadback), /AUTH_SESSIONS/);
  assert.match(body.slice(credentialsReadback, assignmentsReadback), /AUTH_CREDENTIALS/);
  assert.match(body.slice(assignmentsReadback, profileDelete), /PROJECT_ASSIGNMENTS/);
  assert.match(body, /String\(r\.User_ID \|\| ''\)\.trim\(\) === id/,
    'credential ownership matching must normalize incidental whitespace around User_ID');
});

test('apiCreateUser records and verifies a password credential before committing user creation', () => {
  const body = extractFunction('apiCreateUser');
  const credentialAttempt = body.indexOf('credentialCreationAttempted = true');
  const createCredential = body.indexOf('createPasswordCredential_(newUser.User_ID, username, initialPassword, credentialCreationState)');
  const assignmentSync = body.indexOf('syncUserProjectAssignments_(newUser');
  const auditWrite = body.indexOf("writeAuditLog_(ctx, 'CREATE_USER'");
  assert.ok(credentialAttempt >= 0 && createCredential > credentialAttempt &&
    assignmentSync > createCredential && auditWrite > assignmentSync,
    'credential and assignment writes must complete before the create audit is committed');
  assert.match(body, /credentialCreationState = \{ record: null \}/);
  assert.match(body, /const expected = credentialCreationState && credentialCreationState\.record/);
  assert.match(body, /Created credential differs from its generated insert image; deletion is unsafe/);
  assert.match(body, /Created credential identity is missing, duplicated, or accompanied by unexpected rows/);
  assert.match(body, /Created credential cleanup readback found a row that remains/);
  assert.match(body, /New assignment does not match the intended user-creation insert/);
  assert.match(body, /Created assignment differs from its transaction after-image; deletion is unsafe/);
});

test('new-user assignment creation writes all timestamp fields from one transaction timestamp', () => {
  const body = extractFunction('syncUserProjectAssignments_');
  assert.match(body, /const now = transactionTimestamp \|\| getNowTimestamp_\(\)/);
  for (const field of ['Assigned_At', 'Assignment_Date', 'Last_Updated']) {
    assert.match(body, new RegExp(field + ':now'));
  }
  const create = extractFunction('apiCreateUser');
  assert.match(create, /const assignmentUpdateTimestamp = getNowTimestamp_\(\)/);
  assert.match(create, /syncUserProjectAssignments_\(newUser, userPayload\.assignedProjectIds \|\| \[\], ctx, assignmentUpdateTimestamp\)/);
});

test('successful user deletion retains the audit trail while rollback removes only a failed delete audit', () => {
  const body = extractFunction('apiAdminDeleteUser');
  const auditWrite = body.indexOf("writeAuditLog_(ctx, 'DELETE_USER'");
  const profileDelete = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id])");
  const auditCleanup = body.indexOf("attemptRollback('failed deletion audit entry'");
  assert.ok(auditWrite >= 0 && profileDelete > auditWrite && auditCleanup > profileDelete,
    'the deletion audit must be written before account removal and compensated only if the transaction fails');
  assert.match(body, /retainedAuditHistory: true/);
  assert.match(body, /String\(r\.Action \|\| ''\) === 'DELETE_USER'/);
  assert.match(body, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS, 'Audit_ID', newAuditIds\)/);
});


test('new-user creation reports exact assignment and credential after-image mismatch fields without secret values', () => {
  const body = extractFunction('apiCreateUser');
  assert.match(body, /mismatched fields: ' \+ assignmentMismatchFields\.join\(', '\)/);
  assert.match(body, /Mismatched fields: ' \+ credentialMismatchFields\.join\(', '\)/);
  assert.match(body, /Never expose password salts or hashes/);
  assert.match(body, /New assignment does not match the intended user-creation insert/);
  assert.match(body, /Created credential differs from its generated insert image/);
});

test('database timestamps are generated in the spreadsheet timezone used for read-back normalization', () => {
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = database.indexOf('function getNowTimestamp_()');
  const end = database.indexOf('\n}', start);
  assert.ok(start >= 0 && end > start, 'getNowTimestamp_ must exist');
  const body = database.slice(start, end + 2);
  assert.match(body, /getMasterSpreadsheet_\(\)/);
  assert.match(body, /getSpreadsheetTimeZone\(\)/);
  assert.match(body, /Session\.getScriptTimeZone\(\)/);
  assert.match(body, /yyyy-MM-dd HH:mm:ss/);
});


test('user creation treats Sheets checkbox booleans and TRUE/FALSE text as equivalent active flags', () => {
  const create = extractFunction('apiCreateUser');
  assert.ok(create.includes("field === 'Is_Active'"));
  assert.ok(create.includes("isTruthySheetFlag_(row[field]) !== isTruthySheetFlag_(expectedAssignmentFields[field])"));
  assert.ok(create.includes("key === 'Is_Active'"));
  assert.ok(create.includes("isTruthySheetFlag_(current[key]) !== isTruthySheetFlag_(expectedValue)"));
  assert.ok(create.includes('Created credential differs from its generated insert image'));
});



test('user assignment synchronization fails closed on duplicate active assignments for one project', () => {
  const body = extractFunction('syncUserProjectAssignments_');
  assert.match(body, /activeAssignmentCounts\[pid\] = \(activeAssignmentCounts\[pid\] \|\| 0\) \+ 1/);
  assert.match(body, /Multiple active Project_Assignments rows exist for this user and project/);
  assert.match(body, /activeAssignmentIds\[assignmentId\]/);
  assert.match(body, /Duplicate active Assignment_ID exists for this user/);
  const guard = body.indexOf('Multiple active Project_Assignments rows exist for this user and project');
  const write = body.indexOf('if (assignmentUpdates.length) batchUpdateRecordsById_');
  assert.ok(guard >= 0 && write > guard,
    'duplicate assignment preflight must run before any assignment write');
});

test('project assignment access requires an Active lifecycle state and an enabled operational flag', () => {
  const helper = vm.runInNewContext('(' + extractFunction('isProjectAssignmentActive_') + ')', { isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()) });
  assert.equal(helper({ Assignment_Status: 'Active', Is_Active: true }), true);
  assert.equal(helper({ Assignment_Status: 'active', Is_Active: 'TRUE' }), true);
  assert.equal(helper({ Assignment_Status: '', Is_Active: true }), true, 'blank legacy status remains compatible');
  assert.equal(helper({ Assignment_Status: 'Inactive', Is_Active: true }), false);
  assert.equal(helper({ Assignment_Status: 'Completed', Is_Active: true }), false);
  assert.equal(helper({ Assignment_Status: 'Revoked', Is_Active: true }), false);
  assert.equal(helper({ Assignment_Status: 'Pending', Is_Active: true }), false, 'unknown lifecycle states fail closed');
  assert.equal(helper({ Assignment_Status: 'Active', Is_Active: false }), false);
});

test('user deactivation preserves terminal assignment lifecycle states while disabling operational access', () => {
  const body = extractFunction('apiToggleUserStatus');
  assert.match(body, /const updates = \{ Is_Active: false, Last_Updated: assignmentTimestamp \}/);
  assert.match(body, /if \(!status \|\| status === 'active'\) updates\.Assignment_Status = 'Inactive'/);
  assert.match(body, /Completed, Revoked, Removed, and unknown states remain historically intact/);
  assert.match(body, /expectedStatus = \(!beforeStatus \|\| beforeStatus === 'active'\) \? 'Inactive' : before\.Assignment_Status/);
  assert.match(body, /read-back did not match the intended inactive access after-image/);
});

test('user deactivation preflights exact schema and deactivates related project assignments transactionally', () => {
  const body = extractFunction('apiToggleUserStatus');
  const usersSchema = body.indexOf("requireExactHeaders(DB_CONFIG.TABS.USERS, ['User_ID', 'Is_Active', 'Updated_At'])");
  const assignmentSchema = body.indexOf("requireExactHeaders(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS");
  const userWrite = body.indexOf("updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id");
  const assignmentWrite = body.indexOf("batchUpdateRecordsById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS");
  assert.ok(usersSchema >= 0 && assignmentSchema > usersSchema && userWrite > assignmentSchema);
  assert.ok(assignmentWrite > userWrite,
    'related project assignments must be updated as part of the same locked deactivation transaction');
  assert.match(body, /const updates = \{ Is_Active: false, Last_Updated: assignmentTimestamp \}/);
  assert.match(body, /Project assignment read-back did not match the intended inactive access after-image/);
  assert.match(body, /Assignment differs from its before-image; restoration is unsafe/);
  assert.match(body, /Assignment field ' \+ key \+ ' changed after deactivation; restoration is unsafe/);
  assert.match(body, /user: verifiedUser/);
  assert.match(body, /deactivated: assignmentBeforeImages\.length/);
});

test('user status rollback covers a persisted update that throws before returning its result', () => {
  const body = extractFunction('apiToggleUserStatus');
  const timestampCapture = body.indexOf('userUpdateTimestamp = getNowTimestamp_()');
  const mutationFlag = body.indexOf('userMutationAttempted = true', timestampCapture);
  const write = body.indexOf("result = updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id", mutationFlag);
  const rollback = body.indexOf("attemptRollback('user active flag'");
  const rollbackGate = body.indexOf('if (!userMutationAttempted) return;', rollback);
  const expectedTimestamp = body.indexOf('const expectedUpdatedAt = String(userUpdateTimestamp', rollbackGate);
  assert.ok(timestampCapture >= 0 && mutationFlag > timestampCapture && write > mutationFlag &&
    rollback > write && rollbackGate > rollback && expectedTimestamp > rollbackGate,
    'the user mutation attempt and intended timestamp must be captured before the write so compensation can recover a persist-then-throw failure');
  assert.doesNotMatch(body.slice(rollback, body.indexOf("attemptRollback('authentication sessions'", rollback)),
    /if \(!result\) return;/,
    'user status compensation must not depend on the update helper returning a result object');
});

test('user reactivation does not silently restore historical project assignments', () => {
  const body = extractFunction('apiToggleUserStatus');
  assert.match(body, /const assignmentBeforeImages = !setActive \? relatedAssignments\.filter/);
  assert.match(body, /Activation does not resurrect historical assignments/);
  assert.match(body, /reactivationRequiresExplicitReassignment: setActive/);
});

test('user status changes fail closed when the exact source-defined Is_Active header is absent', () => {
  const body = extractFunction('apiToggleUserStatus');
  assert.match(body, /Header names are case-sensitive; expected the source-defined schema/);
  assert.match(body, /requireExactHeaders\(DB_CONFIG\.TABS\.USERS, \['User_ID', 'Is_Active', 'Updated_At'\]\)/);
  assert.match(body, /requireExactHeaders\(DB_CONFIG\.TABS\.PROJECT_ASSIGNMENTS,[\s\S]*?'Assignment_Status', 'Is_Active', 'Last_Updated'/);
});


test('user status transaction captures user before-images through the same formatted reader used for read-back', () => {
  const body = extractFunction('apiToggleUserStatus');
  assert.match(body, /invalidateTableCache_\(DB_CONFIG\.TABS\.USERS\);[\s\S]*?const userRowsBefore = \(getTableRecords_\(DB_CONFIG\.TABS\.USERS\)/);
  assert.match(body, /const targetUser = Object\.assign\(\{\}, userRowsBefore\[0\]\)/);
  assert.doesNotMatch(body, /const targetUser = findRecordRowById_/);
});

test('explicit unchecked checkbox values are distinguished from blank or missing cells', () => {
  const start = securitySource.indexOf('function isExplicitFalseSheetFlag_(');
  assert.ok(start >= 0, 'isExplicitFalseSheetFlag_ must exist in Security.gs');
  const open = securitySource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < securitySource.length; i++) {
    if (securitySource[i] === '{') depth++;
    if (securitySource[i] === '}' && --depth === 0) { end = i + 1; break; }
  }
  assert.ok(end > start, 'isExplicitFalseSheetFlag_ must have a complete body');
  const helper = vm.runInNewContext('(' + securitySource.slice(start, end) + ')');
  for (const value of [false, 'FALSE', 'false', ' NO ', '0']) assert.equal(helper(value), true);
  for (const value of [true, 'TRUE', 'YES', '1', '', null, undefined]) assert.equal(helper(value), false);
});

test('user status transaction compares checkbox flags semantically and restores the exact original value', () => {
  const body = extractFunction('apiToggleUserStatus');
  assert.match(body, /!same\(current\.Assignment_Status, expectedStatus\) \|\| !isExplicitFalseSheetFlag_\(current\.Is_Active\)/);
  assert.match(body, /key === 'Is_Active'[\s\S]*?isTruthySheetFlag_\(actual\) === isTruthySheetFlag_\(original\)/);
  assert.match(body, /key === 'Is_Active'[\s\S]*?isExplicitFalseSheetFlag_\(actual\)/);
  assert.match(body, /restore\[key\] = before\[key\]/);
  assert.match(body, /const originalActive = isTruthySheetFlag_\(targetUser\.Is_Active\)/);
  assert.match(body, /const currentActive = isTruthySheetFlag_\(current\.Is_Active\)/);
});
