'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const codeSource = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoDigestTriggers.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ClientPresentation.gs'), 'utf8')].join('\n');
const securitySource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');
const digestLedgerSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DigestDispatchLedger.gs'), 'utf8');
const repairSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchemaRepair.gs'), 'utf8');

function loadSchema(globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(source, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  return sandbox;
}

function mockSheet(name, headers) {
  return {
    getName: () => name,
    getLastColumn: () => headers.length,
    getRange: () => ({ getDisplayValues: () => [headers] }),
    setName(value) { this.name = value; },
    getRangeForWrite: () => ({ setValues() {} }),
    setFrozenRows() {}
  };
}

test('DatabaseSchema.gs parses without executing Apps Script services', () => {
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'DatabaseSchema.gs' }));
});

test('schema defines 30 application-owned tabs and preserves WBS physical names', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  assert.equal(schema.version, 8);
  assert.equal(sandbox.PMS_DATABASE_SCHEMA_TEMPLATE_READY_, false);
  assert.equal(schema.tabs.length, 30);
  assert.deepEqual(
    ['Projects', 'Module', 'Activity'].map(name => schema.tabs.find(tab => tab.name === name).name),
    ['Projects', 'Module', 'Activity']
  );
  assert.equal(schema.tabs.find(tab => tab.name === 'Task').headers[0], 'Activity_ID');
  assert.ok(schema.tabs.find(tab => tab.name === 'Projects').headers.includes('Rollup_Weight_Basis'));
  assert.deepEqual(
    Array.from(schema.tabs.find(tab => tab.name === 'Activity').headers.slice(-4)),
    ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure']
  );
  assert.equal(schema.tabs.find(tab => tab.name === 'Task').headers.at(-1), 'Progress_Measurement_Method');
  assert.equal(schema.tabs.find(tab => tab.name === 'Progress_Updates').headers.at(-1), 'Evidence_Reference');
  assert.deepEqual(Array.from(schema.tabs.find(tab => tab.name === 'Weekly_Reports').headers.slice(-7)), ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']);
  assert.equal(schema.tabs.reduce((sum, tab) => sum + tab.headers.length, 0), 469);
  assert.equal(schema.tabs.find(tab => tab.name === 'PMO_Snapshots').headers.length, 14);
  assert.equal(schema.tabs.find(tab => tab.name === 'PMO_Snapshots').required, false);
  assert.equal(schema.tabs.find(tab => tab.name === 'Escalations').required, false);
  schema.tabs[0].headers.push('MUTATION');
  assert.equal(sandbox.getPMSDatabaseSchema_().tabs[0].headers.includes('MUTATION'), false);
});


test('manifest matches DB_CONFIG names and source-owned ancillary/auth header arrays', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const configStart = databaseSource.indexOf('const DB_CONFIG = {');
  const configEnd = databaseSource.indexOf('\n};', configStart);
  assert.ok(configStart >= 0 && configEnd > configStart, 'DB_CONFIG block should be present');
  const configBlock = databaseSource.slice(configStart, configEnd);
  const tabsStart = configBlock.indexOf('TABS: {');
  const tabsEnd = configBlock.lastIndexOf('}');
  assert.ok(tabsStart >= 0 && tabsEnd > tabsStart, 'DB_CONFIG.TABS block should be present');
  const configuredTabs = Array.from(configBlock.slice(tabsStart, tabsEnd).matchAll(/:\s*'([^']+)'/g), match => match[1]);
  assert.equal(configuredTabs.length, 25);
  configuredTabs.forEach(name => assert.ok(schema.tabs.some(tab => tab.name === name), 'Missing configured tab: ' + name));

  const extractHeaders = (sourceText, name) => {
    const match = sourceText.match(new RegExp('(?:const|var)\\s+' + name + '\\s*=\\s*\\[([\\s\\S]*?)\\];'));
    assert.ok(match, 'Missing source header array: ' + name);
    return Array.from(match[1].matchAll(/'([^']+)'/g), item => item[1]);
  };
  [
    [codeSource, 'PHASE18_HEADERS_', 'Escalations'],
    [codeSource, 'PHASE19_HEADERS_', 'PMO_Snapshots'],
    [codeSource, 'CLIENT_DECKS_HEADERS_', 'Client_Presentations'],
    [securitySource, 'AUTH_CREDENTIAL_HEADERS_', 'Auth_Credentials'],
    [securitySource, 'AUTH_SESSION_HEADERS_', 'Auth_Sessions'],
    [codeSource, 'PHASE18_LINK_HEADERS_', 'Escalation_Project_Links'],
    [digestLedgerSource, 'PMO_DIGEST_LEDGER_HEADERS_', 'PMO_Digest_Dispatches']
  ].forEach(([sourceText, arrayName, tabName]) => {
    assert.deepEqual(
      Array.from(schema.tabs.find(tab => tab.name === tabName).headers),
      extractHeaders(sourceText, arrayName),
      'Schema headers must match ' + arrayName
    );
  });
});

test('validator accepts all configured headers and reports unconfigured tabs without failing', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = schema.tabs.map(tab => mockSheet(tab.name, tab.headers.slice()));
  sheets.push(mockSheet('Roles', ['Role_ID']));
  const ss = {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
  const report = sandbox.validatePMSDatabaseSchema_(ss);
  assert.equal(report.valid, true);
  assert.equal(report.missingTabs.length, 0);
  assert.equal(report.headerMismatches.length, 0);
  assert.deepEqual(Array.from(report.extraTabs), ['Roles']);
});

test('validator treats missing lazy-created ancillary tabs as optional', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const optionalNames = ['Escalations', 'Client_Presentations', 'PMO_Snapshots'];
  const sheets = schema.tabs.filter(tab => !optionalNames.includes(tab.name)).map(tab => mockSheet(tab.name, tab.headers.slice()));
  const ss = {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
  const report = sandbox.validatePMSDatabaseSchema_(ss);
  assert.equal(report.valid, true);
  assert.equal(report.missingTabs.length, 0);
  assert.deepEqual(Array.from(report.missingOptionalTabs), optionalNames);
});

test('validator reports missing required tabs, ordered-header mismatch, duplicates and blanks', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = schema.tabs
    .filter(tab => tab.name !== 'Auth_Sessions')
    .map(tab => mockSheet(tab.name, tab.headers.slice()));
  const projectIndex = sheets.findIndex(sheet => sheet.getName() === 'Projects');
  sheets[projectIndex] = mockSheet('Projects', ['Project_ID', 'Project_ID', '', 'Client']);
  const ss = {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
  const report = sandbox.validatePMSDatabaseSchema_(ss);
  assert.equal(report.valid, false);
  assert.deepEqual(Array.from(report.missingTabs), ['Auth_Sessions']);
  assert.equal(report.missingOptionalTabs.length, 0);
  assert.ok(report.headerMismatches.some(item => item.tab === 'Projects'));
  assert.ok(report.duplicateHeaders.some(item => item.tab === 'Projects'));
  assert.ok(report.blankHeaders.some(item => item.tab === 'Projects'));
});


test('PMO Tools template endpoint remains gated until schema contracts are ready', () => {
  const start = codeSource.indexOf('function apiCreateDatabaseTemplateCopy()');
  const end = codeSource.indexOf('\n}', start);
  assert.ok(start >= 0 && end > start, 'Template API should be present');
  const body = codeSource.slice(start, end + 2);
  assert.match(body, /PMS_DATABASE_SCHEMA_TEMPLATE_READY_ !== true/);
  assert.match(body, /No spreadsheet was created/);
});

test('database management UI removes the gated template control and discloses restore limits', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const start = html.indexOf('function openDatabaseTransferModal_()');
  const end = html.indexOf('function closeDatabaseTransferModal_()', start);
  assert.ok(start >= 0 && end > start, 'database management modal is available');
  const modal = html.slice(start, end);
  assert.doesNotMatch(modal, /Download \/ create blank template/);
  assert.match(modal, /Current verification confirms tab order, names, used dimensions and headers/);
  assert.match(modal, /Restore is sequential, not atomic/);
});

test('template generator creates a new spreadsheet from schema without reading active database', () => {
  const sandboxSheets = [];
  const makeSheet = name => ({
    name,
    getName() { return this.name; },
    setName(value) { this.name = value; },
    getRange(row, col, rows, cols) {
      return { setValues(values) { this.values = values; } };
    },
    setFrozenRows(value) { this.frozenRows = value; }
  });
  const first = makeSheet('Sheet1');
  const template = {
    getSheets: () => [first],
    insertSheet(name) {
      const sheet = makeSheet(name);
      sandboxSheets.push(sheet);
      return sheet;
    },
    getId: () => 'template-id',
    getName: () => 'PMO_DATABASE_TEMPLATE_TEST',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/template-id'
  };
  sandboxSheets.push(first);
  const sandbox = loadSchema({
    Utilities: { formatDate: () => 'TESTSTAMP' },
    Session: { getScriptTimeZone: () => 'Etc/UTC' },
    SpreadsheetApp: { create: () => template }
  });
  const result = sandbox.createPMSDatabaseTemplateFromSchema_();
  assert.equal(result.success, true);
  assert.equal(result.tabCount, 30);
  assert.equal(result.headerCount, 469);
  assert.equal(sandboxSheets.length, 30);
  assert.equal(first.name, 'Users');
  assert.equal(sandboxSheets[1].name, 'Escalations');
});


test('WBS roll-up, Overview and Gantt share the same effective progress and parent-chain helpers', () => {
  const engineStart = databaseSource.indexOf('function recalculateProjectProgressEngine_');
  const engineEnd = databaseSource.indexOf('\nfunction ', engineStart + 10);
  const engine = databaseSource.slice(engineStart, engineEnd);
  const projectionStart = databaseSource.indexOf('function buildProjectWbsProgressProjection_');
  const projectionEnd = databaseSource.indexOf('\nfunction ', projectionStart + 10);
  const projection = databaseSource.slice(projectionStart, projectionEnd);
  const overviewStart = codeSource.indexOf('function apiGetProjectOverviewData');
  const overviewEnd = codeSource.indexOf('\nfunction ', overviewStart + 10);
  const overview = codeSource.slice(overviewStart, overviewEnd);
  const ganttStart = codeSource.indexOf('function apiGetGanttAndBaselines');
  const ganttEnd = codeSource.indexOf('\nfunction ', ganttStart + 10);
  const gantt = codeSource.slice(ganttStart, ganttEnd);

  assert.match(engine, /validateTaskParentChain_/);
  assert.match(engine, /getEffectiveTaskActualProgress_/);
  assert.match(engine, /getProjectRollupWeight_/);
  assert.match(projection, /validateTaskParentChain_/);
  assert.match(projection, /getEffectiveTaskActualProgress_/);
  assert.match(overview, /buildProjectWbsProgressProjection_/);
  assert.match(overview, /orphanTaskCount/);
  assert.match(gantt, /buildProjectWbsProgressProjection_/);
  assert.match(gantt, /progressIntegrity/);
  assert.match(gantt, /Is_Orphan/);
});





test('backup and restore UI states distinguish structural verification from destination read-back', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /Full database backup structurally verified/);
  assert.match(html, /independent destination read-back verification completed/);
  assert.match(html, /destinationReadBackVerified===true/);
  assert.equal(html.includes('Full restore complete. Operation'), false);
});

test('portfolio CSV export supports an unselected project when WBS view permission is granted', () => {
  const start = codeSource.indexOf('function apiExportScopedDatasetCsv(datasetKey, projectId)');
  const end = codeSource.indexOf(String.fromCharCode(10) + '}', start);
  assert.ok(start >= 0 && end > start, 'scoped CSV export API is available');
  const functionSource = codeSource.slice(start, end + 2);
  const makeSandbox = (wbsView) => {
    const context = {
      isAdmin: false, isGlobalViewer: true, assignedProjectIds: [],
      permissions: { Projects: { export: true }, WBS_Schedule: { view: wbsView } }
    };
    const sandbox = {
      assertPermission_: (moduleName, action, projectId) => {
        if (moduleName === 'Projects' && action === 'view') return context;
        if (moduleName === 'WBS_Schedule' && action === 'view' && projectId) {
          if (!wbsView) throw new Error('Permission denied');
          return context;
        }
        throw new Error('Unexpected permission request: ' + moduleName + '.' + action);
      },
      isPhase12AdminCtx_: () => false,
      safePhase12Rows_: () => [{ Project_ID: 'P-1', Project_Name: 'Alpha' }],
      resolvePhase12TabName_: () => 'Projects',
      getTableRecords_: () => [],
      DB_CONFIG: { TABS: { MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
      buildProjectWbsProgressProjection_: () => ({}),
      calculateProjectProgressSummaryFromProjection_: () => ({
        available: true, overallPlanned: 10, overallActual: 5, rollupWeightBasis: 'WEIGHT'
      }),
      getProjectRollupWeightBasis_: () => 'WEIGHT',
      convertRecordsToCsv_: () => 'Project_ID',
      getScopedCsvHeaders_: () => ['Project_ID'],
      writeAuditLog_: () => {}
    };
    vm.createContext(sandbox);
    new vm.Script(functionSource + String.fromCharCode(10) + 'globalThis.runExport = apiExportScopedDatasetCsv;').runInContext(sandbox);
    return sandbox;
  };
  const allowed = makeSandbox(true).runExport('portfolio', '');
  assert.equal(allowed.success, true);
  assert.equal(allowed.rowCount, 1);
  assert.throws(
    () => makeSandbox(false).runExport('portfolio', ''),
    error => String(error.message).includes('WBS/Schedule portfolio data')
  );
});


test('database management UI presents the six approved lifecycle responsibilities without exposing legacy or unsafe actions', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const start = html.indexOf('function openDatabaseTransferModal_()');
  const end = html.indexOf('function closeDatabaseTransferModal_()', start);
  assert.ok(start >= 0 && end > start, 'database management modal is available');
  const modal = html.slice(start, end);
  [
    '1. Audit Database Completeness',
    '2. Repair Database Structure',
    '3. Back Up Current Database',
    '4. Restore from Previous Database',
    '5. Start Fresh Database',
    '6. Database Integrity Verification &amp; Operation History'
  ].forEach(label => assert.ok(modal.includes(label), 'missing lifecycle responsibility: ' + label));
  assert.match(modal, /openCutoverReadinessModal\(\)/);
  assert.match(modal, /onclick="repairDatabaseSchemaV8_\(\)"/);
  assert.match(modal, /onclick="startFreshDatabase_\(\)"/);
  assert.match(modal, /retain only Authentication \/ LOGIN audit rows/);
  assert.match(modal, /pending final Apps Script runtime and live-database acceptance/);
  assert.doesNotMatch(modal, /onclick="migrateDatabaseSchemaV7_\(\)"/);
  assert.doesNotMatch(modal, /Download \/ create blank template/);
  assert.match(modal, /Scoped CSV Exports/);
  assert.match(modal, /View Operation History/);
  assert.match(modal, /loadDatabaseLifecycleHistory_\(\)/);
});


test('Start Fresh rebuilds the canonical role-permission matrix from policy ceilings', () => {
  const start = codeSource.indexOf('function buildStartFreshRolePermissionRows_');
  const end = codeSource.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start, 'pure Start Fresh permission builder exists');
  const helper = codeSource.slice(start, end + 3);
  const rolesMatch = securitySource.match(/const REQUIRED_SYSTEM_ROLES = (\[[\s\S]*?\]);/);
  const modulesMatch = securitySource.match(/const SYSTEM_MODULES = (\[[\s\S]*?\]);/);
  assert.ok(rolesMatch && modulesMatch, 'canonical role and module arrays exist');
  const roles = vm.runInNewContext(rolesMatch[1]);
  const modules = vm.runInNewContext(modulesMatch[1]);
  const sandbox = {
    REQUIRED_SYSTEM_ROLES: roles,
    SYSTEM_MODULES: modules,
    getRolePermissionCeiling_: () => ({ view:true, create:true, edit:true, delete:true, approve:true, import:true, export:true })
  };
  vm.createContext(sandbox);
  new vm.Script(helper).runInContext(sandbox);
  const headers = ['Permission_ID','Role_Name','Module_Name','Can_View','Can_Create','Can_Edit','Can_Delete','Can_Approve','Can_Import','Can_Export'];
  const rows = sandbox.buildStartFreshRolePermissionRows_(headers);
  assert.equal(rows.length, roles.length * modules.length);
  assert.equal(new Set(rows.map(row => row[1] + '|' + row[2])).size, rows.length);
  assert.equal(rows[0][0], 'PRM-0001');
  assert.equal(rows.at(-1)[0], 'PRM-' + String(rows.length).padStart(4, '0'));
  rows.filter(row => row[2] === 'Client_Presentation_Export').forEach(row => {
    assert.equal(JSON.stringify(Array.from(row.slice(3))), JSON.stringify([false,false,false,false,false,false,false]));
  });
  assert.throws(() => sandbox.buildStartFreshRolePermissionRows_(headers.slice(1)), /canonical schema-v8 contract/);
});

test('Start Fresh preflights schema and verified backup, preserves login identities, revokes sessions and retains only login audit rows', () => {
  const start = codeSource.indexOf('function apiStartFreshDatabase(confirmationText)');
  const end = codeSource.indexOf('function verifyDatabaseBackupCopy_', start);
  assert.ok(start >= 0 && end > start, 'Start Fresh endpoint exists');
  const reset = codeSource.slice(start, end);
  assert.match(reset, /PMS_DATABASE_START_FRESH_ENABLED_ !== true/);
  assert.match(reset, /schema\.version !== 8/);
  assert.match(reset, /Unclassified workbook tabs prevent a safe Start Fresh/);
  assert.match(reset, /verifyDatabaseBackupCopy_\(ss, backupId\)/);
  assert.ok(reset.indexOf('verifyDatabaseBackupCopy_(ss, backupId)') < reset.indexOf('status:\'IN_PROGRESS\''));
  assert.match(reset, /name === 'Users' \|\| name === 'Auth_Credentials'/);
  assert.match(reset, /PRESERVED_SESSION_HISTORY_AND_REVOKED_ACTIVE_SESSIONS/);
  assert.match(reset, /=== 'Authentication'/);
  assert.match(reset, /=== 'LOGIN'/);
  assert.match(reset, /REBUILT_APPROVED_ROLE_PERMISSION_BASELINE/);
  assert.match(reset, /appendDatabaseLifecycleHistory_/);
  assert.match(reset, /verifyStartFreshPostconditions_\(ss, plan, securitySnapshot, permissionRows\)/);
  assert.match(reset, /START_FRESH_POSTCONDITION_FAILED_DO_NOT_RETRY/);
  assert.match(reset, /START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY/);
  assert.match(codeSource, /function verifyDatabaseSheetHasNoDataRows_/);
  assert.match(codeSource, /function captureStartFreshSecuritySnapshot_/);
  assert.doesNotMatch(reset, /legacyHeaderMigration/);
});


test('lifecycle history endpoint is Administrator-only and reads bounded Script Properties history', () => {
  const start = codeSource.indexOf('function apiGetDatabaseLifecycleHistory()');
  const end = codeSource.indexOf('\n}', start);
  assert.ok(start >= 0 && end > start, 'history endpoint exists');
  const endpoint = codeSource.slice(start, end + 2);
  assert.match(endpoint, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(endpoint, /PMS_DATABASE_LIFECYCLE_HISTORY/);
  assert.match(endpoint, /entries\.slice\(-15\)\.reverse\(\)/);
  assert.match(codeSource, /operation:'BACKUP'/);
  assert.match(codeSource, /operation:'RESTORE'/);
  assert.match(codeSource, /operation:'START_FRESH'/);
});


function makeRepairSpreadsheet(schema, options) {
  const omitted = new Set((options && options.omitted) || []);
  const overrides = (options && options.overrides) || {};
  const sheets = schema.tabs.filter(tab => !omitted.has(tab.name)).map(tab => {
    const headers = Object.prototype.hasOwnProperty.call(overrides, tab.name)
      ? overrides[tab.name].slice()
      : tab.headers.slice();
    const empty = Boolean(options && options.empty && options.empty.includes(tab.name));
    return {
      getName: () => tab.name,
      getLastRow: () => empty ? 0 : 1,
      getLastColumn: () => empty ? 0 : headers.length,
      getRange: (row, col, numRows, numCols) => ({
        getDisplayValues: () => [headers.slice(col - 1, col - 1 + numCols)]
      })
    };
  });
  if (options && options.extra) {
    sheets.push({
      getName: () => options.extra,
      getLastRow: () => 1,
      getLastColumn: () => 1,
      getRange: () => ({ getDisplayValues: () => [['Extra_Header']] })
    });
  }
  return {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
}

test('schema repair plan inserts all missing manifest headers at canonical positions', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(source, { filename:'DatabaseSchema.gs' }).runInContext(sandbox);
  new vm.Script(repairSource, { filename:'DatabaseSchemaRepair.gs' }).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const overrides = {};
  const remove = {
    Projects:['Rollup_Weight_Basis'],
    Activity:['Progress_Measurement_Method','Target_Quantity','Actual_Quantity','Unit_Of_Measure'],
    Task:['Progress_Measurement_Method'],
    Progress_Updates:['Evidence_Reference'],
    Weekly_Reports:['Report_Status','Voided_At','Voided_By','Void_Reason','Corrects_Report_ID','Snapshot_Source','Snapshot_As_Of']
  };
  Object.keys(remove).forEach(name => {
    const expected = schema.tabs.find(tab => tab.name === name).headers;
    overrides[name] = expected.filter(header => !remove[name].includes(header));
  });
  const ss = makeRepairSpreadsheet(schema, { overrides, omitted:['Escalations'], extra:'Legacy_Notes' });
  const plan = sandbox.buildPMSDatabaseSchemaRepairPlan_(ss);
  assert.equal(plan.status, 'READY_FOR_CONTROLLED_REPAIR');
  const headerOps = plan.operations.filter(operation => operation.type === 'INSERT_SCHEMA_HEADER');
  assert.equal(headerOps.length, 14); // Existing sample's 14 historical gaps remain a valid fixture, not a repair allowlist.
  assert.equal(new Set(headerOps.map(operation => operation.tab + '|' + operation.header)).size, 14);
  assert.deepEqual(Array.from(plan.missingOptionalTabs), ['Escalations']);
  assert.deepEqual(Array.from(plan.extraTabs), ['Legacy_Notes']);
  assert.ok(headerOps.every(operation => operation.insertBeforeColumn === operation.canonicalPosition));
});

test('schema-v8 repair creates missing required tabs and initializes only genuinely empty tabs', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(source).runInContext(sandbox);
  new vm.Script(repairSource).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const ss = makeRepairSpreadsheet(schema, { omitted:['Milestones','Escalations'], empty:['Permits'] });
  const plan = sandbox.buildPMSDatabaseSchemaRepairPlan_(ss);
  assert.equal(plan.status, 'READY_FOR_CONTROLLED_REPAIR');
  assert.ok(plan.operations.some(operation => operation.type === 'CREATE_REQUIRED_TAB' && operation.tab === 'Milestones'));
  assert.ok(plan.operations.some(operation => operation.type === 'INITIALIZE_EMPTY_TAB' && operation.tab === 'Permits'));
  assert.ok(!plan.operations.some(operation => operation.tab === 'Escalations'));
});

test('schema repair blocks missing security tabs but safely plans an unambiguous missing header anywhere in the manifest', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(source).runInContext(sandbox);
  new vm.Script(repairSource).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const missingSecurity = sandbox.buildPMSDatabaseSchemaRepairPlan_(makeRepairSpreadsheet(schema, { omitted:['Users'] }));
  assert.equal(missingSecurity.status, 'BLOCKED');
  assert.ok(missingSecurity.blockers.some(reason => reason.includes('Users:SECURITY_TAB_MISSING_REQUIRES_CONTROLLED_RECOVERY')));
  const riskHeaders = schema.tabs.find(tab => tab.name === 'Risks').headers.slice(1);
  const unapproved = sandbox.buildPMSDatabaseSchemaRepairPlan_(makeRepairSpreadsheet(schema, { overrides:{ Risks:riskHeaders } }));
  assert.equal(unapproved.status, 'READY_FOR_CONTROLLED_REPAIR');
  assert.ok(unapproved.operations.some(operation => operation.type === 'INSERT_SCHEMA_HEADER' && operation.tab === 'Risks' && operation.header === 'Risk_ID'));
});


test('schema repair plans every missing manifest header, not a fixed allowlist', () => {
  const sandbox = loadSchema();
  const repair = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchemaRepair.gs'), 'utf8');
  new vm.Script(repair, { filename: 'DatabaseSchemaRepair.gs' }).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = schema.tabs.map(tab => {
    const headers = tab.headers.slice();
    if (tab.name === 'Projects') headers.splice(headers.indexOf('Rollup_Weight_Basis'), 1);
    if (tab.name === 'Risks') headers.splice(headers.indexOf('Risk_Rating'), 1);
    return {
      getName: () => tab.name, getLastRow: () => 2, getLastColumn: () => headers.length,
      getRange: () => ({ getDisplayValues: () => [headers] })
    };
  });
  const ss = { getSheets: () => sheets, getSheetByName: name => sheets.find(s => s.getName() === name) || null };
  const plan = sandbox.buildPMSDatabaseSchemaRepairPlan_(ss);
  assert.equal(plan.status, 'READY_FOR_CONTROLLED_REPAIR');
  assert.deepEqual(Array.from(plan.operations.filter(op => op.type === 'INSERT_SCHEMA_HEADER').map(op => op.tab + ':' + op.header).sort()), ['Projects:Rollup_Weight_Basis','Risks:Risk_Rating']);
});

test('schema repair blocks ambiguous duplicate, blank, unexpected and out-of-order headers', () => {
  const sandbox = loadSchema();
  const repair = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchemaRepair.gs'), 'utf8');
  new vm.Script(repair, { filename: 'DatabaseSchemaRepair.gs' }).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = schema.tabs.map(tab => {
    let headers = tab.headers.slice();
    if (tab.name === 'Projects') headers = ['Project_ID','Project_ID','','Client','NOT_IN_SCHEMA'];
    return { getName:()=>tab.name, getLastRow:()=>2, getLastColumn:()=>headers.length, getRange:()=>({getDisplayValues:()=>[headers]}) };
  });
  const plan = sandbox.buildPMSDatabaseSchemaRepairPlan_({getSheets:()=>sheets,getSheetByName:name=>sheets.find(s=>s.getName()===name)||null});
  assert.equal(plan.status,'BLOCKED');
  assert.ok(plan.blockers.some(x=>x.includes('Projects:UNSAFE_HEADER_LAYOUT')));
});
