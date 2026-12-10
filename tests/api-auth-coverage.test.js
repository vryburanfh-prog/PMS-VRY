const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
const governance = fs.readFileSync(path.join(root, 'Governance.gs'), 'utf8');
const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const evm = fs.readFileSync(path.join(root, 'EVM.gs'), 'utf8');
const changeSet = fs.readFileSync(path.join(root, 'ChangeSet.gs'), 'utf8');

const intentionalExceptions = new Set([
  'apiGetPublishedClientDeckByToken',
  'apiLoginWithPassword',
  'apiLogout',
  'apiDispatch',
  'apiDispatchV2',
]);
const authEntryPoints = new Set(['apiLoginWithGoogleCredential', 'apiLoginWithPassword', 'apiLogout', 'apiDispatch', 'apiDispatchV2', 'apiGetSessionContext']);
const apiNames = new Set([
  ...[...code.matchAll(/function\s+(api\w+)\s*\(/g)].map(m => m[1]),
  ...[...governance.matchAll(/function\s+(api\w+)\s*\(/g)].map(m => m[1]),
  ...[...security.matchAll(/function\s+(api\w+)\s*\(/g)].map(m => m[1]),
  ...[...evm.matchAll(/function\s+(api\w+)\s*\(/g)].map(m => m[1]),
  ...[...changeSet.matchAll(/function\s+(api\w+)\s*\(/g)].map(m => m[1]),
]);
const allowlistMatch = security.match(/var\s+PMS_API_ALLOWLIST_\s*=\s*(\[[\s\S]*?\]);/);
assert.ok(allowlistMatch, 'PMS_API_ALLOWLIST_ must be declared');
const allowlist = new Set([...allowlistMatch[1].matchAll(/['"](api\w+)['"]/g)].map(m => m[1]));

test('API inventory and authentication allowlist are synchronized', () => {
  const expected = new Set([...apiNames].filter(name => !intentionalExceptions.has(name)));
  const missing = [...expected].filter(name => !allowlist.has(name)).sort();
  const unexpected = [...allowlist].filter(name => !apiNames.has(name)).sort();
  assert.deepEqual({ missing, unexpected }, { missing: [], unexpected: [] },
    'every private API must be allowlisted and every allowlist entry must resolve to an API function');
});

test('authentication guards are installed for allowlisted API functions', () => {
  assert.match(security, /function\s+installApiAuthenticationGuards_\s*\(/);
  assert.match(security, /PMS_API_ALLOWLIST_\.forEach/);
  assert.match(security, /wrapped\.__pmoAuthWrapped\s*=\s*true/);
  assert.match(security, /installApiAuthenticationGuards_\(\)/);
});

test('intentional authentication and public endpoint exceptions are present and documented', () => {
  for (const name of intentionalExceptions) {
    assert.ok(apiNames.has(name), name + ' must remain in the API inventory');
  }
  assert.match(security, /Public tokenized deck/);
  assert.match(security, /endpoints remain outside this private dashboard API namespace/);
  assert.match(code + governance + security, /apiDispatch/);
});

test('login and session context entry points are explicitly present', () => {
  for (const name of authEntryPoints) {
    assert.ok(apiNames.has(name), name + ' must remain in the API inventory');
  }
});


test('high-impact administrator APIs retain explicit administrator authorization', () => {
  const protectedApis = [
    'apiUpdateUser', 'apiAdminResetPassword', 'apiAdminDeleteUser',
    'apiStartFreshDatabase', 'apiImportDatabaseFromGoogleSheet',
    'apiCreateDatabaseBackupCopy', 'apiCreateDatabaseTemplateCopy'
  ];
  const source = code + security;
  for (const name of protectedApis) {
    const match = source.match(new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\n\\}', 'm'));
    assert.ok(match, name + ' must be present');
    assert.ok(match[1].includes('assertAdministrator_(') || match[1].includes('assertDatabaseTransferAdmin_('), name + ' must explicitly require administrator access');
  }
});

test('public client deck endpoint validates token format and published state', () => {
  const start = code.indexOf('function apiGetPublishedClientDeckByToken(');
  const end = code.indexOf('function testAuthorizeExternalRequest_(', start);
  assert.ok(start >= 0 && end > start, 'public deck endpoint must be present');
  const endpoint = code.slice(start, end);
  assert.ok(endpoint.includes('!/^[a-f0-9]{32}$/i.test(cleanToken)'), 'token should be constrained to 32 hexadecimal characters');
  assert.ok(endpoint.includes('const tokenMatches = decks.filter('), 'share tokens must be resolved across all matching rows');
  assert.ok(endpoint.includes('if (tokenMatches.length !== 1)'), 'ambiguous share tokens must fail closed');
  assert.ok(endpoint.includes("String(found.Status || 'PUBLISHED') !== 'PUBLISHED'"), 'only the single matching published deck may be returned');
  assert.ok(endpoint.includes('Invalid presentation token.'), 'invalid tokens should fail closed');
  assert.ok(endpoint.includes('Presentation not found or link has been archived.'), 'unknown and archived tokens should fail closed');
});


test('last trusted Administrator check is serialized with account deletion', () => {
  const start = code.indexOf('function apiAdminDeleteUser(');
  const end = code.indexOf('\nfunction ', start + 12);
  assert.ok(start >= 0 && end > start, 'administrator deletion API must be present');
  const endpoint = code.slice(start, end);
  const lockAt = endpoint.indexOf('lock.waitLock(15000)');
  const countAt = endpoint.indexOf('const activeAdmins =');
  const deleteAt = endpoint.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id])");
  assert.ok(lockAt >= 0 && countAt > lockAt && deleteAt > countAt,
    'last-admin validation and user deletion must execute under the same script lock');
  assert.ok(endpoint.includes('Re-read and validate under the same lock'),
    'the target user must be re-read inside the critical section');
  assert.match(endpoint, /finally\s*\{\s*lock\.releaseLock\(\);\s*\}/,
    'the script lock must always be released');
});


test('trusted Administrator invariant is shared by deletion, deactivation, and role/email changes', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return code.slice(start, end);
  }

  const deletion = endpoint('apiAdminDeleteUser');
  assert.ok(deletion.indexOf('lock.waitLock(15000)') < deletion.lastIndexOf('ctx = assertAdministrator_()'),
    'delete must refresh Administrator authorization after acquiring the lock');
  assert.ok(deletion.includes('isTruthySheetFlag_(target.Is_Active) && isTrustedAdministratorEmail_(target.Email)'),
    'delete should only block removal of an active trusted Administrator');
  assert.ok(deletion.includes('const activeAdmins ='), 'delete must count active trusted Administrators inside the lock');

  const deactivation = endpoint('apiToggleUserStatus');
  assert.ok(deactivation.indexOf('lock.waitLock(15000)') < deactivation.indexOf("assertPermission_('Users_Admin', 'edit', null)"),
    'status changes must authorize inside the lock');
  assert.ok(deactivation.includes('targetIsActiveTrustedAdmin'), 'status changes must identify active trusted Administrator targets');
  assert.ok(deactivation.includes('const activeTrustedAdmins ='), 'deactivation must count remaining active trusted Administrators');
  assert.ok(deactivation.indexOf('const activeTrustedAdmins =') < deactivation.indexOf('updateRecordById_'),
    'last-admin check must precede status mutation');
  assert.match(deactivation, /finally\s*\{\s*lock\.releaseLock\(\);\s*\}/);

  const update = endpoint('apiUpdateUser');
  assert.ok(update.indexOf('lock.waitLock(15000)') < update.indexOf('assertAdministrator_()'),
    'profile/role changes must authorize inside the lock');
  assert.ok(update.includes('const existing = findRecordRowById_'), 'profile changes must re-read the target inside the lock');
  assert.ok(update.includes('const removesTrustedAdmin ='), 'role/email changes must detect removal of a trusted Administrator');
  assert.ok(update.includes('const activeTrustedAdmins ='), 'role/email changes must count remaining active trusted Administrators');
  assert.ok(update.indexOf('const activeTrustedAdmins =') < update.indexOf('const result = updateRecordById_'),
    'last-admin check must precede profile mutation');
  assert.match(update, /finally\s*\{\s*lock\.releaseLock\(\);\s*\}/);
});


test('user creation and administrator password reset refresh authorization inside the shared lock', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return code.slice(start, end);
  }

  const create = endpoint('apiCreateUser');
  assert.ok(create.indexOf('lock.waitLock(15000)') < create.indexOf("assertPermission_('Users_Admin', 'create', null)"),
    'user creation must authorize after acquiring the shared lock');
  assert.match(create, /finally\s*\{\s*lock\.releaseLock\(\);\s*\}/);

  const reset = endpoint('apiAdminResetPassword');
  assert.ok(reset.indexOf('lock.waitLock(15000)') < reset.indexOf('assertAdministrator_()'),
    'password reset must authorize after acquiring the shared lock');
  assert.match(reset, /finally\s*\{\s*lock\.releaseLock\(\);\s*\}/);
});


test('database backup, template, reset, and import operations authorize inside their shared lock', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return code.slice(start, end);
  }

  for (const name of [
    'apiCreateDatabaseBackupCopy',
    'apiCreateDatabaseTemplateCopy',
    'apiStartFreshDatabase',
    'apiImportDatabaseFromGoogleSheet'
  ]) {
    const body = endpoint(name);
    const lockAt = body.indexOf('lock.waitLock(30000)');
    const authAt = body.lastIndexOf('assertDatabaseTransferAdmin_()');
    assert.ok(lockAt >= 0 && authAt > lockAt, name + ' must re-authorize inside the database-operation lock');
    assert.match(body, /finally\s*\{[\s\S]*lock\.releaseLock\(\)/, name + ' must release its lock');
  }
});


test('project, WBS, activity, and progress multi-record mutations share one script-lock critical section', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return code.slice(start, end);
  }

  const cases = [
    ['apiCreateProject', 'insertRecordWithGeneratedId_'],
    ['apiSaveMainWbs', 'saveRecordAndAuditUnderLock_'],
    ['apiSaveActivity', 'updateRecordById_'],
    ['apiSaveProgressLog', 'updateRecordById_'],
    ['apiReviewProgressLog', 'updateRecordById_']
  ];

  for (const [name, mutation] of cases) {
    const body = endpoint(name);
    const acquire = body.indexOf('mutationLock.waitLock(15000)');
    const write = body.indexOf(mutation);
    assert.ok(acquire >= 0, name + ' must acquire the shared script lock');
    assert.ok(write > acquire, name + ' must perform its database mutation after acquiring the lock');
    assert.match(body, /finally\s*\{\s*if\s*\(ownsMutationLock\)\s*mutationLock\.releaseLock\(\);\s*\}/,
      name + ' must release only a lock it owns');
  }
});


test('authentication schema and trusted Administrator allowlist mutations are lock-aware', () => {
  function securityEndpoint(name) {
    const start = security.indexOf('function ' + name + '(');
    const end = security.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return security.slice(start, end);
  }

  for (const name of [
    'ensureHybridAuthTables_',
    'setTrustedAdminEmails_',
    'addTrustedAdminEmail_',
    'removeTrustedAdminEmail_'
  ]) {
    const body = securityEndpoint(name);
    assert.match(body, /const ownsLock = !lock\.hasLock\(\);/, name + ' must detect caller-owned locks');
    assert.match(body, /if \(ownsLock\) lock\.waitLock\(10000\);/, name + ' must acquire the lock only when needed');
    assert.match(body, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/,
      name + ' must release only a lock it owns');
  }

  const add = securityEndpoint('addTrustedAdminEmail_');
  assert.ok(add.indexOf('const current = getTrustedAdminEmails_()') < add.indexOf('setTrustedAdminEmails_('),
    'trusted-admin additions must read and update the allowlist within the same critical section');
  const remove = securityEndpoint('removeTrustedAdminEmail_');
  assert.match(remove, /setTrustedAdminEmails_\(getTrustedAdminEmails_\(\)\.filter/,
    'trusted-admin removals must derive the replacement allowlist from a fresh read inside the locked operation');
});


test('project creation compensates project, creator assignment and audit writes as one workflow', () => {
  const start = code.indexOf('function apiCreateProject(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiCreateProject must be present');
  const body = code.slice(start, end);
  const assignmentWrite = body.indexOf("assignmentId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS");
  const projectRollback = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECTS, 'Project_ID'", assignmentWrite);
  const assignmentRollback = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID'", assignmentWrite);
  assert.ok(assignmentWrite >= 0, 'creator assignment must use atomic generated-ID insertion');
  assert.ok(projectRollback > assignmentWrite, 'failed workflow must compensate the primary project row');
  assert.ok(assignmentRollback > assignmentWrite, 'failed workflow must compensate the creator assignment');
  assert.match(body, /auditAttempted = true/);
  assert.match(body, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS, 'Audit_ID'/,
    'audit rows written by a failed project creation must also be compensated');
  assert.match(body, /automatic rollback was incomplete/,
    'rollback failures must be surfaced instead of silently swallowed');
});


test('client deck initialization and publication use lock-protected collision checks and insertion', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return code.slice(start, end);
  }

  const initialize = endpoint('ensureClientPresentationsSheet_');
  assert.match(initialize, /const ownsLock = !lock\.hasLock\(\);/);
  assert.match(initialize, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/);

  const publish = endpoint('apiGenerateClientPresentation');
  const lockAt = publish.indexOf('deckLock.waitLock(10000)');
  const ensureAt = publish.indexOf('ensureClientPresentationsSheet_()');
  const scanAt = publish.indexOf("headers.indexOf('Deck_ID')");
  const insertAt = publish.indexOf('insertRecordWithProvidedId_');
  assert.ok(lockAt >= 0 && ensureAt > lockAt && scanAt > ensureAt && insertAt > scanAt,
    'sheet initialization, deck ID collision scan, and insertion must share the publication lock');
  assert.match(publish, /finally\s*\{\s*if \(ownsDeckLock\) deckLock\.releaseLock\(\);\s*\}/);
  assert.ok(publish.indexOf('generateAiSlideDeckWithGemini_') < lockAt,
    'long-running AI generation must happen before acquiring the global ScriptLock');
  assert.match(publish, /deckWriteAttempted = true/);
  assert.match(publish, /auditAttempted = true/);
  assert.match(publish, /writeAuditLog_\(ctx, 'CREATE_CLIENT_PRESENTATION'/);
  assert.match(publish, /deleteRecordsByIds_\(CLIENT_DECKS_SHEET_, 'Deck_ID'/);
  assert.match(publish, /failed client presentation audit/);
});

test('digest trigger changes refresh administrator authorization inside the configuration lock', () => {
  const start = code.indexOf('function apiSaveDigestTriggerConfig(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiSaveDigestTriggerConfig must be present');
  const body = code.slice(start, end);
  const lockAt = body.indexOf('configLock.waitLock(10000)');
  const authAt = body.indexOf("ctx = assertPermission_('Projects', 'view', pid || null)");
  const propertyAt = body.indexOf('setProperty(PHASE17_PROP_KEY_');
  const triggerAt = body.indexOf('ScriptApp.deleteTrigger');
  assert.ok(lockAt >= 0 && authAt > lockAt && propertyAt > authAt && triggerAt > propertyAt,
    'permission refresh, config write, and trigger replacement must be serialized');
  assert.match(body, /finally\s*\{\s*if \(ownsConfigLock\) configLock\.releaseLock\(\);\s*\}/);
});


test('activity and dependency writes restore prior state when dependency synchronization fails', () => {
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiSaveActivity must be present');
  const body = code.slice(start, end);
  assert.ok(body.includes('let activityAuditPrevious = null;'), 'activity audit snapshot must be retained until dependency sync succeeds');
  assert.ok(body.includes('let dependencyRows = [];'), 'existing active dependencies must be captured for recovery');
  assert.ok(body.includes('let createdDependencyId ='), 'a newly inserted dependency must be tracked for rollback');
  const recoveryAt = body.indexOf('catch (dependencyError)');
  assert.ok(recoveryAt > body.indexOf('insertRecordWithGeneratedId_(DB_CONFIG.TABS.DEPENDENCIES'),
    'dependency failure handler must surround dependency synchronization');
  assert.ok(body.indexOf("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, existing)", recoveryAt) > recoveryAt,
    'activity updates must restore the previous activity record');
  assert.ok(body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', [actId])", recoveryAt) > recoveryAt,
    'new activity rows must be deleted by their generated ID if dependency synchronization fails');
  assert.ok(body.indexOf('writeAuditLog_(') > recoveryAt,
    'audit logging must occur only after dependency synchronization succeeds');
});


test('Phase 18 and Phase 19 sheet initialization is protected against concurrent schema creation', () => {
  for (const name of ['ensurePhase18Sheet_', 'ensurePhase19Sheet_']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    const body = code.slice(start, end);
    assert.match(body, /const ownsLock = !lock\.hasLock\(\);|var ownsLock = !lock\.hasLock\(\)/);
    assert.match(body, /if \(ownsLock\) lock\.waitLock\(10000\);/);
    assert.match(body, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/);
  }
});


test('escalation upsert serializes ID checks and writes and preserves project ownership', () => {
  const start = code.indexOf('function apiUpsertEscalationItem(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiUpsertEscalationItem must be present');
  const body = code.slice(start, end);
  const lockAt = body.indexOf('lock.waitLock(10000)');
  const authAt = body.indexOf("assertPermission_('Projects', 'edit', targetPid || null)");
  const scanAt = body.indexOf('rows.forEach(function(row)');
  const writeAt = body.indexOf('insertRecordWithProvidedId_');
  assert.ok(lockAt >= 0 && authAt > lockAt && scanAt > authAt && writeAt > scanAt,
    'fresh authorization, ID scan, and insert must be serialized');
  assert.ok(body.includes('existingMatches > 1'), 'ambiguous duplicate IDs must be rejected');
  assert.ok(body.includes('project ownership cannot be changed'), 'an existing escalation cannot be moved between projects');
  assert.ok(body.includes('previousRecord = existing ? Object.assign({}, existing) : null;'),
    'the pre-update record must be captured for audit');
  assert.match(body, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/);
});


test('password login revalidates credential hash and user eligibility under the session-creation lock', () => {
  const start = security.indexOf('function apiLoginWithPassword(');
  const end = security.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiLoginWithPassword must be present');
  const body = security.slice(start, end);
  const lockAt = body.indexOf('lock.waitLock(10000)');
  const rereadAt = body.indexOf('const latestCreds =');
  const compareAt = body.indexOf("candidate !== String(current.Password_Hash || '')");
  const userCheckAt = body.indexOf('const currentUser =');
  const sessionAt = body.indexOf('saveRecordAndAuditUnderLock_(');
  const releaseAt = body.indexOf('lock.releaseLock()');
  assert.ok(lockAt >= 0 && rereadAt > lockAt && compareAt > rereadAt && userCheckAt > compareAt,
    'credential hash and user eligibility must be revalidated after acquiring the lock');
  assert.ok(sessionAt > userCheckAt && releaseAt > sessionAt,
    'session insertion must complete before releasing the credential revalidation lock');
  assert.ok(body.includes('Failed_Attempts: attempts'), 'failed attempts must be incremented from the freshly read credential');
  assert.match(body, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/);
});


test('Google login revalidates account status and trusted-admin role under lock before session creation', () => {
  const start = security.indexOf('function apiLoginWithGoogleCredential(');
  const end = security.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiLoginWithGoogleCredential must be present');
  const body = security.slice(start, end);
  const claimCheckAt = body.indexOf("claims.aud");
  const lockAt = body.indexOf('lock.waitLock(10000)');
  const invalidateAt = body.indexOf('invalidateTableCache_(DB_CONFIG.TABS.USERS)');
  const userReadAt = body.indexOf('const users = getTableRecords_(DB_CONFIG.TABS.USERS)');
  const sessionAt = body.indexOf('saveRecordAndAuditUnderLock_(');
  const releaseAt = body.indexOf('lock.releaseLock()');
  assert.ok(claimCheckAt >= 0 && lockAt > claimCheckAt && invalidateAt > lockAt && userReadAt > invalidateAt,
    'verified token claims must be followed by a fresh locked user read');
  assert.ok(sessionAt > userReadAt && releaseAt > sessionAt,
    'Google session insertion must finish before releasing the user-state lock');
  assert.ok(body.includes('isTrustedAdministratorEmail_(email)'),
    'Administrator eligibility must be rechecked against the trusted allowlist under lock');
  assert.match(body, /finally\s*\{\s*if \(ownsLock\) lock\.releaseLock\(\);\s*\}/);
});


test('database import checks administrator authorization before opening the source spreadsheet', () => {
  const start = code.indexOf('function apiImportDatabaseFromGoogleSheet(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiImportDatabaseFromGoogleSheet must be present');
  const body = code.slice(start, end);
  const earlyAuthAt = body.indexOf('assertDatabaseTransferAdmin_();');
  const openAt = body.indexOf('SpreadsheetApp.openById(sourceId[0])');
  const lockAt = body.indexOf('lock.waitLock(30000)');
  const lockedAuthAt = body.indexOf('ctx = assertDatabaseTransferAdmin_();');
  assert.ok(earlyAuthAt >= 0 && openAt > earlyAuthAt,
    'non-administrators must be rejected before the source spreadsheet is opened');
  assert.ok(lockAt > openAt && lockedAuthAt > lockAt,
    'administrator authorization must be refreshed inside the mutation lock before import reads/writes');
});

test('remaining project and operational write APIs use shared mutation locks', () => {
  for (const name of [
    'apiUpdateProject',
    'apiArchiveProject',
    'apiSetWbsRecordArchived',
    'apiDeleteWbsRecord',
    'apiRecalculateWeightedProgress',
    'apiQuickUpdateGanttActivity',
    'apiSaveProjectControlRecord',
    'apiSaveWeeklyReport',
    'apiSaveTeamWorkloadAssignment',
    'apiSaveProcurementItem',
    'apiSaveFinancialItem'
  ]) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    const body = code.slice(start, end);
    assert.ok(body.includes('mutationLock.waitLock(15000)'), name + ' must serialize its mutation path');
    assert.match(body, /finally\s*\{\s*if \(ownsMutationLock\) mutationLock\.releaseLock\(\);\s*\}/,
      name + ' must release only a lock it owns');
  }
});

test('permission seeding, policy updates, session revocation, and project rollups are lock-aware', () => {
  function securityEndpoint(name) {
    const start = security.indexOf('function ' + name + '(');
    const end = security.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return security.slice(start, end);
  }
  for (const name of ['seedDefaultPermissions_', 'applyManagementViewAllPagesPolicy_', 'apiLogout', 'revokeUserAuthSessions_']) {
    const body = securityEndpoint(name);
    assert.match(body, /mutationLock\.waitLock\(15000\)/);
    assert.match(body, /finally\s*\{\s*if \(ownsMutationLock\) mutationLock\.releaseLock\(\);\s*\}/);
  }
  const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
  const start = database.indexOf('function recalculateProjectProgressEngine_(');
  const end = database.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'recalculateProjectProgressEngine_ must be present');
  const rollup = database.slice(start, end);
  assert.match(rollup, /mutationLock\.waitLock\(15000\)/);
  assert.match(rollup, /finally\s*\{\s*if \(ownsMutationLock\) mutationLock\.releaseLock\(\);\s*\}/);
});


test('governance mutation object payloads are covered by nested V2 request schemas', () => {
  const requestStart = security.indexOf('API_V2_REQUEST_SCHEMAS_ =');
  const objectStart = security.indexOf('API_V2_OBJECT_SCHEMAS_ =', requestStart);
  const validatorStart = security.indexOf('function validateApiV2Request_(', objectStart);
  assert.ok(requestStart >= 0 && objectStart > requestStart && validatorStart > objectStart);
  const objectSchemas = security.slice(objectStart, validatorStart);
  for (const endpoint of ['apiSaveChangeRequest', 'apiRecordChangeApproval', 'apiTransitionMeetingRecord', 'apiSaveMeetingRecord', 'apiUpsertUnifiedAction']) {
    assert.match(objectSchemas, new RegExp('\\b' + endpoint + '\\s*:'));
  }
  assert.match(objectSchemas, /Stage_Order: \{ type: 'number', aliases: \['order'\], required: true \}/);
  assert.match(objectSchemas, /Assigned_To: \{ type: 'string', aliases: \['assignedTo'\], required: true \}/);
  assert.match(objectSchemas, /Impact_Assessment_JSON: \{ type: 'object', aliases: \['impactAssessment'\] \}/);
  assert.match(objectSchemas, /Attendees: \{ type: 'array', aliases: \['attendees'\] \}/);
  assert.match(objectSchemas, /Source_Module: \{ type: 'string', aliases: \['sourceModule'\], required: true \}/);
  assert.match(objectSchemas, /Cancellation_Reason: \{ type: 'string', aliases: \['cancellationReason'\], allowEmpty: true \}/);
  assert.match(objectSchemas, /Minutes: \{ type: 'string', aliases: \['minutes'\], allowEmpty: true \}/);
  assert.match(objectSchemas, /Delegated_From: \{ type: 'string', allowEmpty: true \}/);
  assert.match(objectSchemas, /Skip_Reason: \{ type: 'string', aliases: \['skipReason'\], allowEmpty: true \}/);
});

test('Administrator Change Set reconciliation is included in the authenticated API inventory', () => {
  assert.ok(apiNames.has('apiReconcileChangeSetJournal'));
  assert.ok(allowlist.has('apiReconcileChangeSetJournal'));
  assert.match(security, /apiReconcileChangeSetJournal:\s*\{ args:/);
  const start = changeSet.indexOf('function apiReconcileChangeSetJournal(');
  const next = changeSet.indexOf('\nfunction ', start + 1);
  const end = next < 0 ? changeSet.length : next;
  assert.ok(start >= 0 && end > start);
  const endpoint = changeSet.slice(start, end);
  assert.match(endpoint, /ctx\.isAdmin !== true/);
  assert.match(endpoint, /lock\.waitLock\(15000\)/);
});



test('permanent user deletion rejects governed assignee, owner and pending approval references', () => {
  const start = code.indexOf('function assertUserDeletionHasNoGovernedReferences_(');
  const open = code.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === '{') depth += 1;
    if (code[i] === '}') {
      depth -= 1;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'user deletion reference guard must exist');
  const guardSource = code.slice(start, end);
  const tabs = {
    TASKS: 'Tasks', UNIFIED_ACTIONS: 'UnifiedActions', QUALITY_ACTIONS: 'QualityActions',
    CHANGE_APPROVALS: 'ChangeApprovals'
  };
  function invoke(records, expectedError) {
    const context = {
      DB_CONFIG: { TABS: tabs },
      getOptionalTableRecords_: tab => records[tab] || [],
      getTableRecords_: tab => records[tab] || []
    };
    const guard = vm.runInNewContext('(' + guardSource + ')', context);
    if (expectedError) assert.throws(() => guard('U-1', 'user@example.test'), expectedError);
    else assert.equal(guard('U-1', 'user@example.test'), true);
  }
  invoke({ Tasks: [{ Assigned_To_User_ID: 'U-1' }] }, /Task assignee record references the account/);
  invoke({ UnifiedActions: [{ Owner_Email: 'USER@EXAMPLE.TEST' }] }, /Unified Action owner record references the account/);
  invoke({ QualityActions: [{ Owner_User_ID: 'U-1' }] }, /Quality Action owner record references the account/);
  invoke({ ChangeApprovals: [{ Assigned_To: 'USER@EXAMPLE.TEST', Status: 'Pending' }] }, /pending Change Approval is assigned/);
  invoke({ ChangeApprovals: [{ Assigned_To: 'user@example.test', Status: 'Approved' }] });
  invoke({});
});



test('password authentication rejects duplicate usernames and credential IDs instead of selecting the first row', () => {
  const loginStart = security.indexOf('function apiLoginWithPassword(');
  const loginEnd = security.indexOf('\nfunction ', loginStart + 1);
  assert.ok(loginStart >= 0 && loginEnd > loginStart, 'apiLoginWithPassword must be present');
  const login = security.slice(loginStart, loginEnd);
  assert.match(login, /initialCreds\.filter\(/);
  assert.match(login, /initialMatches\.length !== 1/);
  assert.match(login, /currentMatches = latestCreds\.filter\(/);
  assert.match(login, /currentMatches\.length !== 1/);
  assert.match(login, /credentialIdMatches\.length !== 1/);
  assert.match(login, /userMatches = users\.filter\(/);
  assert.match(login, /userMatches\.length !== 1/);
  assert.ok(login.indexOf('credentialIdMatches.length !== 1') < login.indexOf('updateRecordById_('),
    'ambiguous credential identities must be rejected before credential state is updated');

  const stateStart = security.indexOf('function updatePasswordLoginState_(');
  const stateEnd = security.indexOf('\nfunction ', stateStart + 1);
  assert.ok(stateStart >= 0 && stateEnd > stateStart, 'updatePasswordLoginState_ must be present');
  const stateUpdater = security.slice(stateStart, stateEnd);
  assert.match(stateUpdater, /matchingRows\.length !== 1/);
  assert.match(stateUpdater, /Credential identity is duplicated/);
  assert.ok(stateUpdater.indexOf('matchingRows.length !== 1') < stateUpdater.indexOf("sheet.getRange(rowNumber, attemptsCol).setValue"),
    'duplicate credential IDs must be rejected before failed-login state writes');
});


test('password and Google login compensate session creation when the authentication audit write fails', () => {
  function endpoint(name) {
    const start = security.indexOf('function ' + name + '(');
    const end = security.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return security.slice(start, end);
  }
  const password = endpoint('apiLoginWithPassword');
  assert.match(password, /saveRecordAndAuditUnderLock_\(/);
  assert.match(password, /currentUser\.User_ID, null, \{ Auth_Method: 'PASSWORD' \}/);
  assert.doesNotMatch(password, /writeAuditLog_\(/);

  const google = endpoint('apiLoginWithGoogleCredential');
  assert.match(google, /saveRecordAndAuditUnderLock_\(/);
  assert.match(google, /user\.User_ID, null, \{ Auth_Method: 'GOOGLE_OAUTH' \}/);
  assert.doesNotMatch(google, /writeAuditLog_\(/);
  assert.match(google, /emailMatches = users\.filter\(/);
  assert.match(google, /emailMatches\.length !== 1/);
  assert.match(google, /userIdMatches\.length !== 1/);

  const helperStart = code.indexOf('function saveRecordAndAuditUnderLock_(');
  const helperEnd = code.indexOf('\nfunction ', helperStart + 1);
  assert.ok(helperStart >= 0 && helperEnd > helperStart, 'shared save/audit helper must be present');
  const helper = code.slice(helperStart, helperEnd);
  assert.match(helper, /auditRecordIdOverride/);
  assert.match(helper, /writeAuditLog_\(ctx, action, moduleName, auditRecordId/);
  assert.match(helper, /String\(row\.Record_ID \|\| ''\) === String\(auditRecordId\)/);
});


test('session lookup rejects duplicate token hashes and duplicate session IDs', () => {
  const start = security.indexOf('function findValidAuthSession_(');
  const end = security.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'findValidAuthSession_ must be present');
  const body = security.slice(start, end);
  assert.match(body, /matchingRows\.length === 0/);
  assert.match(body, /matchingRows\.length !== 1/);
  assert.match(body, /Session token identity is duplicated/);
  assert.match(body, /sessionIdMatches\.length !== 1/);
  assert.match(body, /Session identity is duplicated/);
});


test('user credential and session lifecycle operations preflight unique identities before mutation', () => {
  const createStart = security.indexOf('function createPasswordCredential_(');
  const createEnd = security.indexOf('\nfunction ', createStart + 1);
  const create = security.slice(createStart, createEnd);
  assert.match(create, /userIdIndex = headers\.indexOf\('User_ID'\)/);
  assert.match(create, /rows\.some\(row => String\(row\[userIdIndex\]/);

  const loginStart = security.indexOf('function apiLoginWithPassword(');
  const loginEnd = security.indexOf('\nfunction ', loginStart + 1);
  const login = security.slice(loginStart, loginEnd);
  assert.match(login, /userCredentialMatches\.length !== 1/);

  const identityStart = security.indexOf('function assertUserAuthSessionIdentitiesUnique_(');
  const identityEnd = security.indexOf('\nfunction ', identityStart + 1);
  const identityCheck = security.slice(identityStart, identityEnd);
  const cacheRefresh = identityCheck.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS)');
  const identityRead = identityCheck.indexOf('getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS)');
  assert.ok(cacheRefresh >= 0 && identityRead > cacheRefresh,
    'session identity preflight must invalidate cached rows before checking global Session_ID uniqueness');

  const revokeStart = security.indexOf('function revokeUserAuthSessions_(');
  const revokeEnd = security.indexOf('\nfunction ', revokeStart + 1);
  const revoke = security.slice(revokeStart, revokeEnd);
  assert.ok(revoke.indexOf('assertUserAuthSessionIdentitiesUnique_(') < revoke.indexOf('updateRecordById_('));
  assert.match(revoke, /const snapshots = activeSessions\.map/);
  assert.match(revoke, /attempted\.push\(index\)/);
  assert.match(revoke, /assertAuthSessionRollbackMatchesBeforeImage_\(currentSession, originalSession, userId\)/);
  assert.match(revoke, /currentRevokedAt !== String\(revokedAt\)/);
  assert.match(revoke, /updateRecordById_\(DB_CONFIG\.TABS\.AUTH_SESSIONS, 'Session_ID'/);
  assert.doesNotMatch(revoke, /setValues\(snapshot\.values\)/,
    'session rollback must not rewrite the entire stale row snapshot');
  assert.match(revoke, /invalidateTableCache_\(DB_CONFIG\.TABS\.AUTH_SESSIONS\)/);
  assert.match(security.slice(security.indexOf('function findValidAuthSession_('), security.indexOf('\nfunction ', security.indexOf('function findValidAuthSession_('))), /record\._rowIndex = rowNumber/);

  const codeSource = code;
  const resetStart = codeSource.indexOf('function apiAdminResetPassword(');
  const resetEnd = codeSource.indexOf('\nfunction ', resetStart + 1);
  const reset = codeSource.slice(resetStart, resetEnd);
  assert.match(reset, /credentialMatches\.length !== 1/);
  assert.ok(reset.indexOf('assertUniqueRecordIdsForMutation_') < reset.indexOf('updateRecordById_('));

  const updateStart = codeSource.indexOf('function apiUpdateUser(');
  const updateEnd = codeSource.indexOf('\nfunction ', updateStart + 1);
  const update = codeSource.slice(updateStart, updateEnd);
  assert.match(update, /credentialMatches\.length > 1/);
  assert.ok(update.indexOf('assertUniqueRecordIdsForMutation_') < update.indexOf('updateRecordById_('));

  const deleteStart = codeSource.indexOf('function apiAdminDeleteUser(');
  const deleteEnd = codeSource.indexOf('\nfunction ', deleteStart + 1);
  const remove = codeSource.slice(deleteStart, deleteEnd);
  assert.ok(remove.indexOf('assertUniqueRecordIdsForMutation_') < remove.indexOf('writeAuditLog_('),
    'all related IDs must be preflighted before the deletion audit or destructive writes');
});


test('user creation and update remove only newly appended audit rows when the audit write fails', () => {
  function codeEndpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must exist');
    return code.slice(start, end);
  }
  const create = codeEndpoint('apiCreateUser');
  assert.ok(create.indexOf('priorCreateAuditIds =') < create.indexOf('writeAuditLog_(ctx, \'CREATE_USER\''));
  assert.ok(create.indexOf('createAuditAttempted = true') < create.indexOf('writeAuditLog_(ctx, \'CREATE_USER\''));
  assert.match(create, /failed user creation audit entry/);
  assert.match(create, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS, 'Audit_ID', newAuditIds\)/);

  const update = codeEndpoint('apiUpdateUser');
  assert.ok(update.indexOf('priorUpdateAuditIds =') < update.indexOf('writeAuditLog_(ctx, \'UPDATE_USER\''));
  assert.ok(update.indexOf('updateAuditAttempted = true') < update.indexOf('writeAuditLog_(ctx, \'UPDATE_USER\''));
  assert.match(update, /failed user update audit entry/);
  assert.match(update, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS, 'Audit_ID', newAuditIds\)/);

  const deletion = codeEndpoint('apiAdminDeleteUser');
  const failedAuditCleanup = deletion.indexOf("attemptRollback('failed deletion audit entry'");
  const invalidate = deletion.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS)', failedAuditCleanup);
  const auditRead = deletion.indexOf('getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS)', failedAuditCleanup);
  assert.ok(failedAuditCleanup >= 0 && invalidate > failedAuditCleanup && auditRead > invalidate,
    'deletion rollback must invalidate the audit cache before locating a partially persisted audit append');

  const toggle = codeEndpoint('apiToggleUserStatus');
  const activationCleanup = toggle.indexOf("attemptRollback('activation audit entry'");
  const activationInvalidate = toggle.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS)', activationCleanup);
  const activationRead = toggle.indexOf('getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS)', activationCleanup);
  assert.ok(activationCleanup >= 0 && activationInvalidate > activationCleanup && activationRead > activationInvalidate,
    'activation/deactivation rollback must invalidate the audit cache before locating a partially persisted audit append');
  assert.ok(toggle.indexOf('auditAttempted = true') < toggle.indexOf('writeAuditLog_('));
  assert.ok(toggle.indexOf('if (!auditAttempted) return;') < activationInvalidate,
    'status rollback must not search/delete audit rows when the audit append was never attempted');

  const reset = codeEndpoint('apiAdminResetPassword');
  assert.ok(reset.indexOf('resetAuditAttempted = true') < reset.indexOf("writeAuditLog_(ctx, 'RESET_PASSWORD'"));
  assert.ok(reset.indexOf('if (!resetAuditAttempted) return;') < reset.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS)'),
    'password reset rollback must only search for an audit row if its append was attempted');
});


test('user creation preflights legacy assignment identities before inserting the account', () => {
  const start = code.indexOf('function apiCreateUser(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'apiCreateUser must exist');
  const body = code.slice(start, end);
  const preflight = body.indexOf("assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', originalEmailAssignments)");
  const userInsert = body.indexOf("insertRecordWithGeneratedId_(DB_CONFIG.TABS.USERS, 'User_ID'");
  assert.ok(preflight >= 0 && userInsert > preflight,
    'legacy assignment IDs must be validated before creating a user row');
});


test('Management permission policy changes preflight IDs and compensate partial multi-row writes', () => {
  const start = security.indexOf('function applyManagementViewAllPagesPolicy_(');
  const end = security.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'applyManagementViewAllPagesPolicy_ must exist');
  const body = security.slice(start, end);
  const preflight = body.indexOf('assertUniqueRecordIdsForMutation_(');
  const firstMutation = Math.min(
    body.indexOf('updateRecordById_(') < 0 ? Infinity : body.indexOf('updateRecordById_('),
    body.indexOf('insertRecordWithGeneratedId_(') < 0 ? Infinity : body.indexOf('insertRecordWithGeneratedId_(')
  );
  assert.ok(preflight >= 0 && firstMutation > preflight,
    'permission row identities must be preflighted before the first write');
  assert.match(body, /appliedUpdates/);
  assert.match(body, /attemptedInserts/);
  assert.match(body, /automatic rollback was incomplete/);
});


test('Google credential login validates token audience, issuer, verification, subject, and time claims before session creation', () => {
  const start = security.indexOf('function apiLoginWithGoogleCredential(');
  const end = security.indexOf('\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start, 'Google credential login must be present');
  const endpoint = security.slice(start, end);
  for (const check of [
    "claims.aud || '') !== clientId",
    "authorizedParty && authorizedParty !== clientId",
    "['accounts.google.com','https://accounts.google.com'].includes(issuer)",
    "!verified", "!email", "!subject",
    "expires <= nowSeconds", "issuedAt <= 0",
    "issuedAt > nowSeconds + 60", "nowSeconds - issuedAt > 3600"
  ]) {
    assert.ok(endpoint.includes(check), 'Google login must enforce ' + check);
  }
  const sessionAt = endpoint.indexOf('saveRecordAndAuditUnderLock_(');
  assert.ok(sessionAt > endpoint.indexOf("if (String(claims.aud || '') !== clientId"),
    'a Google session must not be persisted before identity claim validation');
  assert.ok(endpoint.includes('Token_Hash: hashToken_(bearer)'),
    'the raw bearer token must not be stored in the session row');
  assert.ok(endpoint.includes('userIdMatches.length !== 1'),
    'Google login must reject missing or duplicate user identities');
});

test('password login revalidates unique credential and user identities under lock and excludes Administrator password access', () => {
  const start = security.indexOf('function apiLoginWithPassword(');
  const end = security.indexOf('\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start, 'password login must be present');
  const endpoint = security.slice(start, end);
  const lockAt = endpoint.indexOf('lock.waitLock(10000)');
  const refreshAt = endpoint.indexOf('invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS)');
  const credentialCheckAt = endpoint.indexOf('credentialIdMatches.length !== 1');
  const userCheckAt = endpoint.indexOf('userMatches.length !== 1');
  const sessionAt = endpoint.indexOf('saveRecordAndAuditUnderLock_(');
  assert.ok(lockAt >= 0 && refreshAt > lockAt && credentialCheckAt > refreshAt &&
    userCheckAt > credentialCheckAt && sessionAt > userCheckAt,
    'credential/user uniqueness must be rechecked under lock before session creation');
  assert.ok(endpoint.includes('userCredentialMatches.length !== 1'),
    'a user with ambiguous password credential rows must not authenticate');
  assert.ok(endpoint.includes("normalizeRoleName_(currentUser.Role_Name || currentUser.Role_ID) === 'Administrator'"),
    'Administrator accounts must not authenticate through password login');
  assert.ok(endpoint.includes('attempts >= 5'),
    'failed password attempts must retain the account lockout threshold');
  assert.ok(endpoint.includes('Token_Hash: hashToken_(token)'),
    'the raw bearer token must not be stored in the session row');
});

test('user deletion and deactivation snapshot sessions from the refreshed identity preflight', () => {
  function endpoint(name) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 1);
    assert.ok(start >= 0 && end > start, name + ' must exist');
    return code.slice(start, end);
  }

  const remove = endpoint('apiAdminDeleteUser');
  assert.match(remove, /const sessionSnapshots = assertUserAuthSessionIdentitiesUnique_\(id\)\.map/);
  assert.doesNotMatch(remove.slice(0, remove.indexOf('const sessionSnapshots =')),
    /getTableRecords_\(DB_CONFIG\.TABS\.AUTH_SESSIONS\)/,
    'deletion must not capture a stale session snapshot before the identity helper refreshes the table');

  const toggle = endpoint('apiToggleUserStatus');
  assert.match(toggle, /const oldSessions = !setActive\s*\? assertUserAuthSessionIdentitiesUnique_\(id\)\.map/);
  const sessionSnapshotStart = toggle.indexOf('const oldSessions =');
  const sessionSnapshotEnd = toggle.indexOf('const oldTrustedAdminEmails', sessionSnapshotStart);
  assert.doesNotMatch(toggle.slice(sessionSnapshotStart, sessionSnapshotEnd),
    /getTableRecords_\(DB_CONFIG\.TABS\.AUTH_SESSIONS\)/,
    'deactivation must use the refreshed rows returned by the identity preflight');
});


test('Google users are recognized through the Apps Script active-user identity without GIS or an OAuth Client ID', () => {
  const doGetStart = code.indexOf('function doGet(');
  const doGetEnd = code.indexOf('\\nfunction ', doGetStart + 1);
  assert.ok(doGetStart >= 0 && doGetEnd > doGetStart, 'WebApp doGet must be present');
  const doGet = code.slice(doGetStart, doGetEnd);
  assert.doesNotMatch(indexHtml, /accounts\\.google\\.com\\/gsi\\/client|GOOGLE_OAUTH_CLIENT_ID|apiLoginWithGoogleCredential/);
  assert.doesNotMatch(doGet, /GOOGLE_OAUTH_CLIENT_ID|googleClientId/,
    'the WebApp template must not inject a Google OAuth Client ID');
  const start = security.indexOf('function getCurrentUserContextUncached_(');
  const end = security.indexOf('\\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start, 'active-user context resolver must be present');
  const resolver = security.slice(start, end);
  assert.match(resolver, /Session\\.getActiveUser\\(\\)\\.getEmail\\(\\)/);
  assert.match(resolver, /emailMatches\\.length !== 1/,
    'automatic Google login must reject missing and duplicate email matches');
  assert.match(resolver, /userIdMatches\\.length !== 1/,
    'automatic Google login must reject missing and duplicate user IDs');
  assert.match(resolver, /isTruthySheetFlag_\\(user\\.Is_Active\\)/,
    'automatic Google login must reject inactive profiles');
});

