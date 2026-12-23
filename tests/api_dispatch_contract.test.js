'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.join(__dirname, '..', 'SOURCE_CODE');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
const domainSources = ['ProjectControlsRegistry.gs', 'PmoDigestTriggers.gs', 'PmoEscalations.gs', 'PmoSnapshots.gs', 'ClientPresentation.gs'].map(file => fs.readFileSync(path.join(root, file), 'utf8'));
const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const schema = fs.readFileSync(path.join(root, 'DatabaseSchema.gs'), 'utf8');
const ledger = fs.readFileSync(path.join(root, 'DigestDispatchLedger.gs'), 'utf8');
const schemaRepair = fs.readFileSync(path.join(root, 'DatabaseSchemaRepair.gs'), 'utf8');
const managementAudit = fs.readFileSync(path.join(root, 'DatabaseManagementAudit.gs'), 'utf8');
const integrityVerification = fs.readFileSync(path.join(root, 'DatabaseIntegrityVerification.gs'), 'utf8');
const serverSource = [code, ...domainSources, security, database, ledger, schemaRepair, managementAudit, integrityVerification].join('\n');

function readAllowlist() {
  const match = security.match(/var PMS_API_ALLOWLIST_ = \[([^\]]*)\];/);
  assert.ok(match, 'Private API allowlist must exist');
  return Array.from(match[1].matchAll(/"([^"]+)"/g), item => item[1]);
}

function extractFunction(source, name, nextName) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const end = source.indexOf('function ' + nextName + '(', start + 1);
  assert.notEqual(end, -1, 'Missing next function after: ' + name);
  return source.slice(start, end);
}

function extractTopLevelFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const end = source.indexOf('\nfunction ', start + 1);
  return source.slice(start, end === -1 ? source.length : end);
}

test('every API method invoked by the dashboard is present in the private dispatcher allowlist', () => {
  const allowlist = new Set(readAllowlist());
  const uiMethods = new Set(Array.from(html.matchAll(/\.((?:api)[A-Z]\w*)\s*\(/g), item => item[1]));
  uiMethods.delete('apiDispatch');
  const missing = Array.from(uiMethods).filter(name => !allowlist.has(name)).sort();
  assert.deepEqual(missing, []);
  assert.ok(uiMethods.size >= 60, 'Parity scan should cover the full dashboard API surface');
});

test('all allowlisted private API names resolve to server functions', () => {
  for (const name of readAllowlist()) {
    assert.match(serverSource, new RegExp('function\\s+' + name + '\\s*\\('), 'Missing server implementation: ' + name);
  }
});

test('dispatcher invokes allowlisted methods and rejects unknown method names', () => {
  const allowlistDeclaration = security.match(/var PMS_API_ALLOWLIST_ = \[[^\]]*\];/)[0];
  const dispatcher = extractFunction(security, 'apiDispatch', 'installApiAuthenticationGuards_');
  const sandbox = {
    AUTH_CALL_TOKEN_: '',
    AUTH_CONTEXT_CACHE_: null,
    getCurrentUserContext_: () => ({ authenticated: true }),
    apiUpdateLeafActivityProgress: (...args) => ({ called: 'apiUpdateLeafActivityProgress', args }),
    apiUpdateChildlessModuleProgress: (...args) => ({ called: 'apiUpdateChildlessModuleProgress', args })
  };
  vm.createContext(sandbox);
  const serializer = extractTopLevelFunction(security, 'serializeApiResponseForClient_');
  new vm.Script(serializer + '\n' + allowlistDeclaration + '\n' + dispatcher + '\nthis.dispatch = apiDispatch;').runInContext(sandbox);
  const result = sandbox.dispatch('apiUpdateLeafActivityProgress', ['PRJ-1', 'ACT-1', { Actual_Progress: 25 }], 'session-token');
  assert.equal(result.called, 'apiUpdateLeafActivityProgress');
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(result.args))), ['PRJ-1', 'ACT-1', { Actual_Progress: 25 }]);
  const moduleResult = sandbox.dispatch('apiUpdateChildlessModuleProgress', ['PRJ-1', 'MOD-1', { Actual_Progress: 45 }], 'session-token');
  assert.equal(moduleResult.called, 'apiUpdateChildlessModuleProgress');
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(moduleResult.args))), ['PRJ-1', 'MOD-1', { Actual_Progress: 45 }]);
  assert.throws(() => sandbox.dispatch('apiMethodNotInAllowlist', [], 'session-token'), /API method is not available/);
});


test('API dispatcher serializes nested spreadsheet Date values before returning mutation responses to HTML Service', () => {
  const serializer = extractTopLevelFunction(security, 'serializeApiResponseForClient_');
  const dispatcher = extractFunction(security, 'apiDispatch', 'installApiAuthenticationGuards_');
  const allowlistDeclaration = security.match(/var PMS_API_ALLOWLIST_ = \[[^\]]*\];/)[0];
  const sandbox = {
    AUTH_CALL_TOKEN_: '',
    AUTH_CONTEXT_CACHE_: null,
    getCurrentUserContext_: () => ({ authenticated: true }),
    Utilities: { formatDate: value => '2026-12-23' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    apiUpdateProject: () => ({
      success: true,
      project: { Project_ID: 'P-1', Contract_Start_Date: new Date('2026-12-22T16:00:00.000Z') },
      nested: [{ capturedAt: new Date('2026-12-22T16:00:00.000Z') }]
    })
  };
  vm.createContext(sandbox);
  new vm.Script(serializer + '\n' + allowlistDeclaration + '\n' + dispatcher + '\nthis.dispatch = apiDispatch;').runInContext(sandbox);
  const result = sandbox.dispatch('apiUpdateProject', ['P-1', {}], 'session-token');
  assert.equal(result.success, true);
  assert.equal(result.project.Project_ID, 'P-1');
  assert.equal(result.project.Contract_Start_Date, '2026-12-23');
  assert.equal(result.nested[0].capturedAt, '2026-12-23');
});

test('API response serializer preserves JSON-safe values and rejects circular response objects', () => {
  const serializer = extractTopLevelFunction(security, 'serializeApiResponseForClient_');
  const sandbox = {
    Utilities: { formatDate: value => '2026-12-23' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' }
  };
  vm.createContext(sandbox);
  new vm.Script(serializer + '\nthis.serialize = serializeApiResponseForClient_;').runInContext(sandbox);
  const input = { success: true, values: [1, null, 'ok'], omitted: undefined };
  const output = sandbox.serialize(input);
  assert.deepEqual(JSON.parse(JSON.stringify(output)), { success: true, values: [1, null, 'ok'] });
  const circular = {}; circular.self = circular;
  assert.throws(() => sandbox.serialize(circular), /circular reference/);
});

test('Audit_ID allocation and Audit_Logs append share one script-lock critical section', () => {
  const writer = extractTopLevelFunction(security, 'writeAuditLog_');
  assert.match(writer, /LockService\.getScriptLock\(\)/);
  assert.ok(writer.indexOf('lock.waitLock(10000)') < writer.indexOf("generateNextId_(DB_CONFIG.TABS.AUDIT_LOGS"));
  assert.ok(writer.indexOf("generateNextId_(DB_CONFIG.TABS.AUDIT_LOGS") < writer.indexOf('insertRecord_(DB_CONFIG.TABS.AUDIT_LOGS'));
  assert.match(writer, /if \(ownsLock\) lock\.releaseLock\(\)/);
});

test('newly allowlisted endpoints retain their operation-level authorization checks', () => {
  const checks = [
    ['apiGetDatabaseLifecycleHistory', /assertDatabaseTransferAdmin_\(\)/],
    ['apiRepairDatabaseSchemaV8', /assertDatabaseTransferAdmin_\(\)/],
    ['apiGetPmoDigestDispatchLedger', /assertAdministrator_\(\)/],
    ['apiReconcilePmoDigestDispatch', /assertAdministrator_\(\)/],
    ['apiUpdateLeafActivityProgress', /assertPrivilegedWbsRole_\(pid,\s*'edit'\)/],
    ['apiUpdateChildlessModuleProgress', /assertPrivilegedWbsRole_\(pid,\s*'edit'\)/],
    ['apiVoidWeeklyReportLocked_', /assertPermission_\('Weekly_Reports',\s*'delete',\s*pid\)/],
    ['apiExportPhase10ReconciliationReport', /assertPermission_\('Procurement_Logistics',\s*'view',\s*pid\)[\s\S]*assertPermission_\('Financial_Monitoring',\s*'view',\s*pid\)/],
    ['apiPreviewDatabaseRestoreFromGoogleSheet', /assertDatabaseTransferAdmin_\(\)/],
    ['apiRestoreDatabaseFromGoogleSheet', /assertDatabaseTransferAdmin_\(\)/]
  ];
  for (const [name, guard] of checks) {
    assert.match(extractTopLevelFunction(serverSource, name), guard, name + ' must keep its operation-level authorization');
  }
});

test('Database Management UI discloses schema-v8 restore scope and excludes legacy template/migration controls', () => {
  const schemaVersion = schema.match(/PMS_DATABASE_SCHEMA_VERSION_\s*=\s*(\d+)/);
  assert.ok(schemaVersion);
  assert.equal(schemaVersion[1], '8');
  assert.match(html, /4\. Restore from Previous Database/);
  assert.match(html, /Full 30-tab schema-v8 application restore/);
  assert.match(html, /all 469 ordered headers/);
  assert.doesNotMatch(html, /Download \/ create blank template/);
  assert.doesNotMatch(html, /Back Up &amp; Migrate Ancillary Schema to v7/);
  assert.match(html, /onclick="repairDatabaseSchemaV8_\(\)"/);
  assert.match(html, /all missing headers in canonical positions/);
  assert.match(html, /repairDatabaseSchemaV8_\(\)/);
  assert.match(html, /onclick="startFreshDatabase_\(\)"/);
  assert.match(html, /View Operation History/);
  assert.match(html, /apiGetDatabaseLifecycleHistory/);
});


test('PMO database audit reuses Cutover and records its result in lifecycle history', () => {
  const audit = extractTopLevelFunction(serverSource, 'apiAuditDatabaseCompleteness');
  assert.match(audit, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(audit, /apiGetSystemReadinessStatus\(activeProjectId\)/);
  assert.match(audit, /operation:'AUDIT'/);
  assert.match(audit, /outcome:result\.schemaValid === true \? 'COMPLETED' : 'ISSUES_FOUND'/);
  assert.match(html, /apiAuditDatabaseCompleteness\(requestedProjectId\)/);
});

test('database operation history captures available actor identity and gated reset attempts', () => {
  const history = extractTopLevelFunction(serverSource, 'appendDatabaseLifecycleHistory_');
  assert.match(history, /getSafeActiveUserEmail_/);
  assert.match(history, /allowedKeys\.push\('actorEmail'\)/);
  const reset = extractTopLevelFunction(serverSource, 'apiStartFreshDatabase');
  assert.match(reset, /PMS_DATABASE_START_FRESH_ENABLED_ !== true/);
  assert.match(reset, /operation:'START_FRESH', outcome:'BLOCKED'/);
  assert.match(reset, /START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY/);
  assert.match(reset, /startFreshOutcome/);
  assert.match(reset, /operation:'START_FRESH', outcome:startFreshOutcome/);
});

test('database integrity verification reports blank and duplicate primary keys without mutating records', () => {
  const integrity = extractTopLevelFunction(serverSource, 'apiVerifyDatabaseIntegrity');
  assert.match(integrity, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(integrity, /PMS_DATABASE_PRIMARY_KEY_COLUMNS_/);
  assert.match(integrity, /DUPLICATE_PRIMARY_KEY/);
  assert.match(integrity, /BLANK_PRIMARY_KEY/);
  assert.match(integrity, /appendDatabaseLifecycleHistory_/);
  assert.doesNotMatch(integrity, /setValues\(|clearContent\(|deleteRow\(/);
  assert.match(html, /apiVerifyDatabaseIntegrity\(\)/);
  assert.match(html, /Run Integrity Verification/);
});

test('database integrity verifier identifies duplicate Audit_ID values and writes history only', () => {
  const sandbox = {
    assertDatabaseTransferAdmin_: () => true,
    Utilities: { getUuid: () => 'test-operation' },
    appendDatabaseLifecycleHistory_: event => { sandbox.history.push(event); },
    history: []
  };
  const sheets = {};
  vm.createContext(sandbox);
  new vm.Script(integrityVerification).runInContext(sandbox);
  const keyMap = sandbox.PMS_DATABASE_PRIMARY_KEY_COLUMNS_;
  const tabs = Object.keys(keyMap).map(name => ({ name, required:true, headers:[keyMap[name]] }));
  Object.keys(keyMap).forEach((name,index) => {
    const key = keyMap[name];
    const rows = name === 'Audit_Logs'
      ? [['AUD-00008'], ['AUD-00008'], ['AUD-00032'], ['AUD-00032']]
      : [['KEY-' + String(index + 1)]];
    sheets[name] = {
      getLastRow: () => rows.length + 1,
      getLastColumn: () => 1,
      getRange: (row, column, count, width) => ({
        getDisplayValues: () => [[key]],
        getValues: () => rows.slice(row - 2, row - 2 + count)
      })
    };
  });
  sandbox.getMasterSpreadsheet_ = () => ({ getSheetByName: name => sheets[name] || null });
  sandbox.getPMSDatabaseSchema_ = () => ({ version:8, tabs });
  const result = sandbox.apiVerifyDatabaseIntegrity();
  assert.equal(result.success, true);
  assert.equal(result.tabCount, 30);
  assert.equal(result.duplicateKeyCount, 2);
  assert.ok(result.issues.some(issue => issue.type === 'DUPLICATE_PRIMARY_KEY' && issue.tab === 'Audit_Logs' && issue.value === 'AUD-00008'));
  assert.ok(result.issues.some(issue => issue.type === 'DUPLICATE_PRIMARY_KEY' && issue.tab === 'Audit_Logs' && issue.value === 'AUD-00032'));
  assert.equal(sandbox.history.length, 1);
  assert.equal(sandbox.history[0].outcome, 'ISSUES_FOUND');
});

test('schema repair records blocked and already-current preflight outcomes', () => {
  const repair = extractTopLevelFunction(serverSource, 'apiRepairDatabaseSchemaV8');
  assert.match(repair, /operation:'SCHEMA_REPAIR', outcome:'BLOCKED'/);
  assert.match(repair, /operation:'SCHEMA_REPAIR', outcome:'ALREADY_CURRENT'/);
});

test('backup and restore lifecycle outcomes are appended to the shared history ledger', () => {
  const backup = extractTopLevelFunction(serverSource, 'apiCreateDatabaseBackupCopy');
  const restore = extractTopLevelFunction(serverSource, 'apiRestoreDatabaseFromGoogleSheet');
  assert.match(backup, /appendDatabaseLifecycleHistory_/);
  assert.match(backup, /outcome:'COMPLETED'/);
  assert.match(backup, /outcome:'VERIFICATION_FAILED'/);
  assert.match(restore, /appendDatabaseLifecycleHistory_/);
  assert.match(restore, /outcome:mutationStarted \? 'UNCERTAIN' : 'FAILED'/);
  assert.match(restore, /outcome:'BLOCKED'/);
});


test('schema-v8 repair API requires exact confirmation, verified backup and post-write schema validation', () => {
  const repair = extractTopLevelFunction(serverSource, 'apiRepairDatabaseSchemaV8');
  assert.match(repair, /PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ !== true/);
  assert.match(repair, /REPAIR DATABASE STRUCTURE/);
  assert.match(repair, /buildPMSDatabaseSchemaRepairPlan_\(ss\)/);
  assert.match(repair, /verifyDatabaseBackupCopy_\(ss, backupId\)/);
  assert.ok(repair.indexOf('verifyDatabaseBackupCopy_(ss, backupId)') < repair.indexOf("status:'IN_PROGRESS'"));
  assert.match(repair, /insertColumnBefore/);
  assert.match(repair, /validatePMSDatabaseSchema_\(ss\)/);
  assert.match(repair, /SCHEMA_REPAIR_PARTIAL_UNKNOWN_DO_NOT_RETRY/);
  assert.match(repair, /SCHEMA_REPAIR_JOURNAL_NOT_STARTED_NO_CHANGE/);
});
