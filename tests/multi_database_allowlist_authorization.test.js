'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const SOURCE_ROOT = path.join(__dirname, '..', 'SOURCE_CODE');
const SOURCE_FILES = [
  'Code.gs',
  'Security.gs',
  'MultiDatabaseAuthorization.gs',
  'ClientPresentation.gs',
  'DatabaseSchemaRepair.gs',
  'DatabaseIntegrityVerification.gs',
  'DatabaseManagementAudit.gs',
  'DigestDispatchLedger.gs',
  'PmoDigestTriggers.gs',
  'PmoEscalations.gs',
  'PmoSnapshots.gs',
  'ProjectControlsRegistry.gs'
];
const sources = Object.fromEntries(SOURCE_FILES.map(name => [
  name,
  fs.readFileSync(path.join(SOURCE_ROOT, name), 'utf8')
]));
const indexHtml = fs.readFileSync(path.join(SOURCE_ROOT, 'index.html'), 'utf8');

const functions = Object.create(null);
for (const [fileName, source] of Object.entries(sources)) {
  const declaration = /^function\s+([A-Za-z_$][\w$]*)\s*\(/gm;
  let match;
  while ((match = declaration.exec(source))) {
    const start = match.index;
    const next = source.indexOf('\nfunction ', start + 10);
    functions[match[1]] = {
      fileName,
      body: source.slice(start, next > start ? next : source.length)
    };
  }
}

const securitySource = sources['Security.gs'];
const allowlistLine = securitySource.split('\n').find(line =>
  line.includes('var PMS_API_ALLOWLIST_')
);
if (!allowlistLine) throw new Error('PMS_API_ALLOWLIST_ declaration was not found.');
const allowlistStart = allowlistLine.indexOf('[');
const allowlistEnd = allowlistLine.lastIndexOf(']');
if (allowlistStart < 0 || allowlistEnd <= allowlistStart) {
  throw new Error('PMS_API_ALLOWLIST_ is not a JSON-style literal array.');
}
const allowlist = JSON.parse(allowlistLine.slice(allowlistStart, allowlistEnd + 1));

const GATES = [
  'assertPermission_',
  'assertCompositeSourcePermissions_',
  'assertPageAccess_',
  'assertPmsPageAccess_',
  'assertAdministrator_',
  'assertDatabaseTransferAdmin_',
  'assertPrivilegedManagementRole_',
  'assertPrivilegedWbsRole_',
  'assertPortfolioEscalationAuthority_',
  'isPhase17Admin_',
  'isPhase12AdminCtx_',
  'assertProjectAssignment_',
  'authorizePmsProjectOperation_',
  'resolveProjectDatabaseContext_'
];

function functionCalls(body) {
  const names = new Set();
  for (const match of body.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (Object.prototype.hasOwnProperty.call(functions, match[1])) names.add(match[1]);
  }
  return [...names];
}

function reachableFunctionNames(rootName) {
  const pending = [rootName];
  const visited = new Set();
  while (pending.length) {
    const name = pending.shift();
    if (visited.has(name) || !functions[name]) continue;
    visited.add(name);
    for (const child of functionCalls(functions[name].body)) {
      if (!visited.has(child)) pending.push(child);
    }
  }
  return visited;
}

function classifyAllowlistedMethod(name) {
  const reachable = reachableFunctionNames(name);
  const has = gate => [...reachable].some(functionName =>
    functions[functionName].body.includes(gate + '(')
  );

  if (name === 'apiLoginWithGoogleCredential') return 'login exception';
  if (has('resolveProjectDatabaseContext_') || has('authorizePmsProjectOperation_')) {
    return 'PROJECT resolver';
  }
  if (has('assertDatabaseTransferAdmin_')) return 'database-transfer Administrator';
  if (has('assertAdministrator_')) return 'Administrator';
  if (has('assertCompositeSourcePermissions_')) return 'composite module/action';
  if (has('assertPermission_')) return 'module/action';
  if (name === 'apiGetBootstrapData' || name === 'apiGetSessionContext') return 'auth-only';
  return 'review';
}

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const EXPECTED_GROUPS = {
  'Administrator': [
    'apiAdminDeleteUser', 'apiAdminResetPassword', 'apiGetPmoDigestDispatchLedger',
    'apiReconcilePmoDigestDispatch', 'apiUpdateUser'
  ],
  'module/action': [
    'apiArchiveProject', 'apiCreateProject', 'apiCreateProjectBaseline', 'apiCreateUser',
    'apiDeleteFinancialItem', 'apiDeleteProcurementItem', 'apiDeleteProjectControlRecord',
    'apiDeleteTeamWorkloadAssignment', 'apiDeleteProgressLog', 'apiDeleteWbsRecord',
    'apiDeleteWeeklyReport', 'apiExportPhase10ReconciliationReport', 'apiExportScopedDatasetCsv',
    'apiGetClientProjectOptions', 'apiGetDigestTriggerStatus', 'apiGetProcurementFinancialData',
    'apiGetProjectControlRegistry', 'apiGetProjectModuleReportData', 'apiGetRoleAccessAdminData',
    'apiGetSystemReadinessStatus', 'apiGetTeamWorkloadData', 'apiGetUsersList',
    'apiQuickUpdateGanttActivity', 'apiRecalculateWeightedProgress', 'apiReviewProgressLog',
    'apiSaveActivity', 'apiSaveDigestTriggerConfig', 'apiSaveFinancialItem',
    'apiSaveMainWbs', 'apiSaveProcurementItem', 'apiSaveProgressLog',
    'apiSaveProjectControlRecord', 'apiSaveProjectWbsDepth', 'apiSaveSubWbs',
    'apiSaveTeamWorkloadAssignment', 'apiSaveWeeklyReport', 'apiSetWbsRecordArchived',
    'apiToggleUserStatus', 'apiUpdateLeafActivityProgress', 'apiUpdateChildlessModuleProgress',
    'apiUpdateProject', 'apiVoidWeeklyReport'
  ],
  'database-transfer Administrator': [
    'apiAuditDatabaseCompleteness', 'apiCreateDatabaseBackupCopy',
    'apiCreateDatabaseTemplateCopy', 'apiGetDatabaseLifecycleHistory',
    'apiRepairDatabaseSchemaV8', 'apiImportDatabaseFromGoogleSheet',
    'apiMigrateDatabaseSchemaV7', 'apiPreviewDatabaseRestoreFromGoogleSheet',
    'apiRestoreDatabaseFromGoogleSheet', 'apiStartFreshDatabase', 'apiVerifyDatabaseIntegrity'
  ],
  'composite module/action': [
    'apiBuildUnifiedPmoDigest', 'apiCapturePmoSnapshot', 'apiDispatchPmoDigestEmail',
    'apiGenerateClientPresentation', 'apiGetAlertThresholdsData', 'apiGetCrossModuleWorkData',
    'apiGetEscalationsData', 'apiGetExecutiveDashboardData', 'apiGetPortfolioData',
    'apiGetPresentationScopeOptions', 'apiGetProgressAndWeeklyReports',
    'apiGetProjectOverviewData', 'apiGetProjectReferenceNames', 'apiGetScheduleRiskData',
    'apiGetSnapshotsAndTemplatesData', 'apiUpsertEscalationItem'
  ],
  'auth-only': ['apiGetBootstrapData', 'apiGetSessionContext'],
  'PROJECT resolver': [
    'apiGetGanttAndBaselines', 'apiGetProjectEmployeeDirectory',
    'apiGetProjectRegisterData', 'apiGetProjectWbsAndSchedule'
  ],
  'login exception': ['apiLoginWithGoogleCredential']
};

test('the closed API allowlist has exactly 81 unique method names', () => {
  assert.equal(allowlist.length, 81);
  assert.equal(new Set(allowlist).size, allowlist.length);
  assert.deepEqual([...allowlist].sort(), [...allowlist].sort());
});

test('every allowlisted method resolves to a source function in the audited module set', () => {
  const missing = allowlist.filter(name => !functions[name]);
  assert.deepEqual(missing, []);
  assert.deepEqual(SOURCE_FILES.length, 12);
});

test('every allowlisted method reaches its expected authorization category', () => {
  const groups = {};
  allowlist.forEach(name => {
    const category = classifyAllowlistedMethod(name);
    if (!groups[category]) groups[category] = [];
    groups[category].push(name);
  });
  Object.keys(groups).forEach(key => groups[key].sort());
  Object.keys(EXPECTED_GROUPS).forEach(key => EXPECTED_GROUPS[key].sort());

  assert.deepEqual(groups, EXPECTED_GROUPS);
  assert.equal(Object.values(groups).reduce((total, group) => total + group.length, 0), 81);
});

test('the four project-local read services require the PROJECT registry resolver', () => {
  const resolverEndpoints = [
    'apiGetGanttAndBaselines',
    'apiGetProjectEmployeeDirectory',
    'apiGetProjectRegisterData',
    'apiGetProjectWbsAndSchedule'
  ];
  resolverEndpoints.forEach(name => {
    const reachable = reachableFunctionNames(name);
    assert.equal([...reachable].some(fn => functions[fn].body.includes('resolveProjectDatabaseContext_(')), true, name);
  });
});

test('dispatcher exceptions and direct-call guard exclusions remain explicit', () => {
  const dispatcher = extractFunction(securitySource, 'apiDispatch');
  const directGuard = extractFunction(securitySource, 'installApiAuthenticationGuards_');

  assert.match(dispatcher, /PMS_API_ALLOWLIST_\.indexOf\(name\) !== -1/);
  ['apiLoginWithPassword', 'apiLoginWithGoogleCredential', 'apiLogout'].forEach(name => {
    assert.match(dispatcher, new RegExp("name === '" + name + "'"));
  });
  assert.match(directGuard, /PMS_API_ALLOWLIST_\.forEach/);
  assert.match(directGuard, /name === 'apiLoginWithGoogleCredential'/);
  assert.match(directGuard, /getCurrentUserContext_\(\)/);
  assert.doesNotMatch(dispatcher, /name === 'apiPreviewDatabaseImportFromGoogleSheet'/);
});

test('the published-deck token endpoint is the explicit public non-dashboard API route', () => {
  const deck = extractFunction(sources['ClientPresentation.gs'], 'apiGetPublishedClientDeckByToken');
  const doGet = extractFunction(sources['Code.gs'], 'doGet');
  assert.equal(allowlist.includes('apiGetPublishedClientDeckByToken'), false);
  assert.match(doGet, /apiGetPublishedClientDeckByToken\(params\.token\)/);
  assert.match(deck, /PUBLISHED/);
  assert.match(deck, /sanitizeClientPresentationPayload_/);
});

test('the unlisted import-preview alias remains a delegated, unused compatibility alias', () => {
  const alias = extractFunction(sources['Code.gs'], 'apiPreviewDatabaseImportFromGoogleSheet');
  const target = extractFunction(sources['Code.gs'], 'apiPreviewDatabaseRestoreFromGoogleSheet');

  assert.equal(allowlist.includes('apiPreviewDatabaseImportFromGoogleSheet'), false);
  assert.match(alias, /return apiPreviewDatabaseRestoreFromGoogleSheet\(sourceSpreadsheetId\)/);
  assert.match(target, /assertDatabaseTransferAdmin_\(\)/);
  assert.equal((indexHtml.match(/apiPreviewDatabaseImportFromGoogleSheet/g) || []).length, 0);
  assert.equal((indexHtml.match(/apiPreviewDatabaseRestoreFromGoogleSheet/g) || []).length, 1);
});

test('internal locked API helpers remain private and are not placed in the public allowlist', () => {
  const lockedNames = Object.keys(functions).filter(name => /^api.*Locked_$/.test(name));
  assert.ok(lockedNames.length > 0);
  lockedNames.forEach(name => assert.equal(allowlist.includes(name), false, name));
});
