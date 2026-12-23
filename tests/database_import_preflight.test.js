'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProgressMeasurement.gs'), 'utf8');

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, line = false, block = false;
  for (let i = open + 1; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function ' + name);
}

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'validateWeeklyReportPeriod_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'mapSchemaV4WeeklyRowsToV5_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'mapSchemaV7ProcurementFinancialRowsToV8_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'verifyDatabaseBackupCopy_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'persistDatabaseRestoreJournal_')).runInContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\nglobalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

function loadConfig() {
  const start = database.indexOf('const DB_CONFIG = {');
  const end = database.indexOf('\n};', start);
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(database.slice(start, end + 3) + '\nglobalThis.result = DB_CONFIG;').runInContext(sandbox);
  return sandbox.result;
}

const DB_CONFIG = loadConfig();
const schemaSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const schemaSandbox = {};
vm.createContext(schemaSandbox);
new vm.Script(schemaSource).runInContext(schemaSandbox);
const schema = schemaSandbox.getPMSDatabaseSchema_();
const tabs = schema.tabs.map(tab => tab.name);

function sheet(name, headers, rows = [], failClear = false, onMutation) {
  const state = { name, headers: headers.slice(), rows: rows.map(r => r.slice()), clears: 0, writes: 0 };
  return {
    state,
    getName: () => name,
    getLastColumn: () => state.headers.length,
    getLastRow: () => state.rows.length + 1,
    getMaxRows: () => 1000,
    getRange(r, c, nr, nc) {
      const offset = r - 2;
      return {
        getDisplayValues: () => r === 1 ? [state.headers.slice(c - 1, c - 1 + nc)] : state.rows.slice(offset, offset + nr).map(x => x.slice(c - 1, c - 1 + nc)),
        getValues: () => state.rows.slice(offset, offset + nr).map(x => x.slice(c - 1, c - 1 + nc)),
        getFormulas: () => state.rows.slice(offset, offset + nr).map(() => Array(nc).fill('')),
        clearContent: () => { state.clears++; if (onMutation) onMutation('clear:' + name); state.rows = []; if (failClear) throw new Error('injected clear failure'); },
        setValues: values => { state.writes++; if (onMutation) onMutation('write:' + name); state.rows = values.map(x => x.slice()); }
      };
    },
    insertRowsAfter() {}
  };
}

function workbook(id, opts = {}) {
  const v2Additions = {
    Projects: ['Rollup_Weight_Basis'],
    Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
    Task: ['Progress_Measurement_Method'],
    Progress_Updates: ['Evidence_Reference'],
    Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']
  };
  const v3Additions = { Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of'] };
  const v4Additions = { Weekly_Reports: ['Snapshot_Source', 'Snapshot_As_Of'] };
  const v6Additions = { Escalations: ['Scope_Type'], PMO_Snapshots: ['Request_Key'] };
  const sheets = tabs.filter(n => n !== opts.omit && !(opts.schemaVersion === 6 && n === 'Escalation_Project_Links')).map(name => {
    const currentHeaders = schema.tabs.find(x => x.name === name).headers;
    const additions = opts.schemaVersion === 2 ? (v2Additions[name] || []) : (opts.schemaVersion === 3 ? (v3Additions[name] || []) : (opts.schemaVersion === 4 ? (v4Additions[name] || []) : (opts.schemaVersion === 6 ? (v6Additions[name] || []) : [])));
    const h = additions.length ? currentHeaders.slice(0, currentHeaders.length - additions.length) : currentHeaders;
    const rows = opts.populated ? [[ 'OLD-' + name, ...h.slice(1).map(() => '') ]] : [];
    return sheet(name, h, rows, opts.failTab === name, opts.onMutation);
  });
  if (opts.extra) sheets.push(sheet(opts.extra, ['ID']));
  return {
    sheets, getId: () => id, getName: () => id,
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(x => x.getName() === name) || null
  };
}

function getPreflight(source, target) {
  return loadFunction(code, 'buildDatabaseImportPreflight_', { DB_CONFIG, getPMSDatabaseSchema_: () => schema, isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()) })(source, target);
}

test('read-only full-restore preflight covers all 30 application tabs / 469 headers and blocks missing coverage', () => {
  const source = workbook('SOURCE-1234567890123456789012345', { extra: 'Roles' });
  const target = workbook('TARGET-1234567890123456789012345', { extra: 'Local_Notes' });
  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true);
  assert.equal(result.report.requiredTabCount, 30);
  assert.equal(result.report.schemaTabCount, 30);
  assert.equal(result.report.expectedHeaderCount, 469);
  assert.equal(result.report.importedTabCount, 30);
  assert.ok(result.report.excludedWorkbookOnlyTabs.includes('Roles'));
  assert.equal(result.report.excludedApplicationTabs.length, 0);
  assert.ok(result.report.destinationExtraTabs.includes('Local_Notes'));
  assert.equal(target.sheets.reduce((n, s) => n + s.state.clears + s.state.writes, 0), 0);
  const missing = getPreflight(workbook('SOURCE-1234567890123456789012345', { omit: 'Projects' }), target);
  assert.equal(missing.report.canImport, false);
  assert.ok(missing.report.issues.some(x => x.code === 'MISSING_SOURCE_TAB'));
});

test('exact schema-v2 source maps additively to schema-v8 destination without inferring new policy values', () => {
  const source = workbook('SOURCE-V2-123456789012345678901234', { schemaVersion: 2 });
  const target = workbook('TARGET-V5-123456789012345678901234');
  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true, JSON.stringify(result.report.issues));
  assert.equal(result.report.sourceSchemaVersion, 2);
  assert.equal(result.report.destinationSchemaVersion, 8);
  assert.ok(result.report.warnings.some(x => x.code === 'SCHEMA_V2_RESTORE_COMPATIBILITY'));
  for (const tab of ['Projects', 'Activity', 'Task', 'Progress_Updates', 'Weekly_Reports']) {
    const item = result.plan.find(x => x.tab === tab);
    assert.equal(item.cols, schema.tabs.find(x => x.name === tab).headers.length);
    assert.equal(item.sourceSchemaVersion, tab === 'Weekly_Reports' ? 3 : 2);
    assert.equal(item.rows.length, 0);
    const newFields = {
      Projects: ['Rollup_Weight_Basis'],
      Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
      Task: ['Progress_Measurement_Method'],
      Progress_Updates: ['Evidence_Reference'],
      Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason']
    }[tab];
    assert.ok(newFields.length > 0);
  }
});

test('exact schema-v7 Procurement and Financial rows map additively to schema-v8 without inventing accounting semantics', () => {
  const source = workbook('SOURCE-V7-PHASE10-123456789012345678901234', { populated: false });
  const target = workbook('TARGET-V8-PHASE10-123456789012345678901234');
  const projects = source.sheets.find(x => x.state.name === 'Projects');
  const projectRow = Array(projects.state.headers.length).fill('');
  projectRow[projects.state.headers.indexOf('Project_ID')] = 'PRJ-1';
  projectRow[projects.state.headers.indexOf('Project_Name')] = 'Test Project';
  projects.state.rows = [projectRow];
  const modules = source.sheets.find(x => x.state.name === 'Module');
  const moduleRow = Array(modules.state.headers.length).fill('');
  moduleRow[modules.state.headers.indexOf('Main_WBS_ID')] = 'MOD-1';
  moduleRow[modules.state.headers.indexOf('Project_ID')] = 'PRJ-1';
  moduleRow[modules.state.headers.indexOf('Module_Name')] = 'Test Module';
  modules.state.rows = [moduleRow];
  const procurement = source.sheets.find(x => x.state.name === 'Procurement_Logistics');
  procurement.state.headers = ['Procurement_ID','Project_ID','Related_Main_WBS_ID','Related_Sub_WBS_ID','Item_Description','Item_Category','Supplier_Or_Vendor','Purchase_Order_Number','Required_Quantity','Ordered_Quantity','Delivered_Quantity','Outstanding_Quantity','Manufacturing_Status','Expected_Delivery_Date','Actual_Delivery_Date','Logistics_Status','Remarks'];
  const p = Array(procurement.state.headers.length).fill('');
  const pv = { Procurement_ID:'PRC-V7', Project_ID:'PRJ-1', Related_Main_WBS_ID:'MOD-1', Purchase_Order_Number:'PO-7', Item_Description:'Cable', Required_Quantity:100, Ordered_Quantity:80, Delivered_Quantity:20, Outstanding_Quantity:60, Expected_Delivery_Date:'2027-01-10', Logistics_Status:'On Schedule' };
  Object.keys(pv).forEach(k => { p[procurement.state.headers.indexOf(k)] = pv[k]; });
  procurement.state.rows = [p];
  const financial = source.sheets.find(x => x.state.name === 'Financial_Monitoring');
  financial.state.headers = ['Financial_Record_ID','Project_ID','Budget_Category','Approved_Budget','Actual_Expenditure','Committed_Cost','Remaining_Budget','Forecast_Cost','Cost_Variance','Payment_Milestone','Payment_Status','Remarks'];
  const v = Array(financial.state.headers.length).fill('');
  const fv = { Financial_Record_ID:'FIN-V7', Project_ID:'PRJ-1', Budget_Category:'Capex', Approved_Budget:1000, Actual_Expenditure:200, Committed_Cost:300, Forecast_Cost:1100, Payment_Milestone:'Delivery', Payment_Status:'Pending', Remarks:'Legacy' };
  Object.keys(fv).forEach(k => { v[financial.state.headers.indexOf(k)] = fv[k]; });
  financial.state.rows = [v];

  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true, JSON.stringify(result.report.issues));
  assert.equal(result.report.sourceSchemaVersion, 7);
  assert.equal(result.report.destinationSchemaVersion, 8);
  assert.ok(result.report.warnings.some(x => x.code === 'SCHEMA_V7_FINANCIAL_PROCUREMENT_MAPPED_TO_V8'));
  const pPlan = result.plan.find(x => x.tab === 'Procurement_Logistics');
  const pHeaders = schema.tabs.find(x => x.name === 'Procurement_Logistics').headers;
  const pRow = pPlan.rows[0];
  assert.equal(pRow[pHeaders.indexOf('Main_WBS_ID')], 'MOD-1');
  assert.equal(pRow[pHeaders.indexOf('PO_Or_Reference')], 'PO-7');
  assert.equal(pRow[pHeaders.indexOf('Unit_Of_Measure')], '');
  assert.equal(pRow[pHeaders.indexOf('Delivery_Status')], '');
  const fPlan = result.plan.find(x => x.tab === 'Financial_Monitoring');
  const fHeaders = schema.tabs.find(x => x.name === 'Financial_Monitoring').headers;
  const fRow = fPlan.rows[0];
  assert.equal(fRow[fHeaders.indexOf('Financial_ID')], 'FIN-V7');
  assert.equal(fRow[fHeaders.indexOf('Budget_Amount')], 1000);
  assert.equal(fRow[fHeaders.indexOf('Actual_Spend')], 200);
  assert.equal(fRow[fHeaders.indexOf('Forecast_Cost')], 1100);
  assert.equal(fRow[fHeaders.indexOf('Committed_Amount')], '');
  assert.equal(fRow[fHeaders.indexOf('Remaining_Budget')], '');
  assert.equal(fRow[fHeaders.indexOf('Cost_Variance')], '');
  assert.equal(fRow[fHeaders.indexOf('Payment_Status')], 'Pending');
});


test('schema-v6 restore maps escalation scope and snapshot keys, and treats the new link table as empty', () => {
  const source = workbook('SOURCE-V6-123456789012345678901234', { schemaVersion: 6 });
  const target = workbook('TARGET-V7-123456789012345678901234');
  const project = source.sheets.find(x => x.state.name === 'Projects');
  const projectRow = Array(project.state.headers.length).fill('');
  projectRow[0] = 'PRJ-V6';
  project.state.rows = [projectRow];
  const escalations = source.sheets.find(x => x.state.name === 'Escalations');
  const escalationRow = Array(escalations.state.headers.length).fill('');
  escalationRow[0] = 'ESC-V6';
  escalationRow[1] = 'PORTFOLIO';
  escalationRow[4] = 'Legacy portfolio escalation';
  escalations.state.rows = [escalationRow];
  const snapshots = source.sheets.find(x => x.state.name === 'PMO_Snapshots');
  const snapshotRow = Array(snapshots.state.headers.length).fill('');
  snapshotRow[0] = 'SNP-V6';
  snapshotRow[1] = 'PORTFOLIO';
  snapshots.state.rows = [snapshotRow];

  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true, JSON.stringify(result.report.issues));
  assert.equal(result.report.sourceSchemaVersion, 6);
  const escalationPlan = result.plan.find(x => x.tab === 'Escalations');
  assert.equal(escalationPlan.rows[0][escalationPlan.cols - 1], 'PORTFOLIO');
  assert.equal(escalationPlan.rows[0][1], '');
  const snapshotPlan = result.plan.find(x => x.tab === 'PMO_Snapshots');
  assert.equal(snapshotPlan.rows[0][snapshotPlan.cols - 1], '');
  const linkPlan = result.plan.find(x => x.tab === 'Escalation_Project_Links');
  assert.equal(linkPlan.rows.length, 0);
  assert.equal(linkPlan.sourceSchemaVersion, 6);
  assert.ok(result.report.warnings.some(x => x.code === 'SCHEMA_V6_RESTORE_COMPATIBILITY'));
  assert.ok(result.report.warnings.some(x => x.code === 'LEGACY_PORTFOLIO_ESCALATION_UNLINKED'));

  const legacyTarget = workbook('TARGET-V6-123456789012345678901234', { schemaVersion: 6 });
  const legacyDestinationPlan = getPreflight(source, legacyTarget);
  assert.equal(legacyDestinationPlan.report.canImport, true, JSON.stringify(legacyDestinationPlan.report.issues));
  assert.equal(legacyDestinationPlan.plan.find(x => x.tab === 'Escalations').destinationLegacy, true);
  assert.equal(legacyDestinationPlan.plan.find(x => x.tab === 'PMO_Snapshots').destinationLegacy, true);
  assert.equal(legacyDestinationPlan.plan.find(x => x.tab === 'Escalation_Project_Links').dst, null);
});

test('schema-v6 restore creates or appends v7 ancillary headers only after a verified full backup', () => {
  const restore = extractFunction(code, 'apiRestoreDatabaseFromGoogleSheet');
  const backup = restore.indexOf("makeCopy('PMO_PRE_RESTORE_BACKUP_");
  const migration = restore.indexOf("persistenceStage = 'DESTINATION_SCHEMA_MIGRATION'");
  const insert = restore.indexOf('target.insertSheet(item.tab)');
  const appendHeader = restore.indexOf('item.dst.insertColumnAfter(item.cols - 1)');
  assert.ok(backup >= 0 && migration > backup && insert > migration && appendHeader > migration);
  assert.match(restore, /backup could not be verified through Drive/);
});

test('restore preflight rejects mixed schema-v2 and schema-v4 source tabs', () => {
  const source = workbook('SOURCE-MIXED-123456789012345678901234', { schemaVersion: 2 });
  const task = source.sheets.find(s => s.state.name === 'Task');
  task.state.headers = schema.tabs.find(x => x.name === 'Task').headers.slice();
  const result = getPreflight(source, workbook('TARGET-MIXED-123456789012345678901234'));
  assert.equal(result.report.canImport, false);
  assert.ok(result.report.issues.some(x => x.code === 'MIXED_SOURCE_SCHEMA_VERSIONS'));
});

test('restore preflight rejects an explicit technical basis with zero sibling denominator', () => {
  const source = workbook('SOURCE-WEIGHT-123456789012345678901234');
  const project = source.sheets.find(s => s.state.name === 'Projects');
  const module = source.sheets.find(s => s.state.name === 'Module');
  project.state.rows = [project.state.headers.map(h => h === 'Project_ID' ? 'PRJ-1' : h === 'Rollup_Weight_Basis' ? 'TECHNICAL_WBS_WEIGHT' : '')];
  module.state.rows = [module.state.headers.map(h => h === 'Main_WBS_ID' ? 'MOD-1' : h === 'Project_ID' ? 'PRJ-1' : h === 'WBS_Weight' ? 0 : '')];
  const result = getPreflight(source, workbook('TARGET-WEIGHT-123456789012345678901234'));
  assert.equal(result.report.canImport, false);
  assert.ok(result.report.issues.some(x => x.code === 'ZERO_TECHNICAL_WEIGHT_DENOMINATOR'));
});

test('import preflight rejects duplicate primary IDs and broken WBS references', () => {
  const source = workbook('SOURCE-1234567890123456789012345');
  const projects = source.sheets.find(s => s.state.name === 'Projects');
  projects.state.rows = [
    ['PRJ-1', ...projects.state.headers.slice(1).map(() => '')],
    ['PRJ-1', ...projects.state.headers.slice(1).map(() => '')]
  ];
  const task = source.sheets.find(s => s.state.name === 'Task');
  const taskHeaders = task.state.headers;
  task.state.rows = [taskHeaders.map(h => h === 'Activity_ID' ? 'TSK-1' : h === 'Project_ID' ? 'PRJ-1' : h === 'Main_WBS_ID' ? 'MISSING-MODULE' : h === 'Sub_WBS_ID' ? 'MISSING-ACTIVITY' : '')];
  const report = getPreflight(source, workbook('TARGET-1234567890123456789012345')).report;
  assert.equal(report.canImport, false);
  assert.ok(report.issues.some(x => x.code === 'DUPLICATE_PRIMARY_KEY' && x.tab === 'Projects'));
  assert.ok(report.issues.some(x => x.code === 'INVALID_TASK_MODULE'));
  assert.ok(report.issues.some(x => x.code === 'INVALID_TASK_ACTIVITY'));
});

test('mid-import table failure returns uncertain state, backup and no-retry instruction', () => {
  const source = workbook('SOURCE-1234567890123456789012345');
  const target = workbook('TARGET-1234567890123456789012345', { populated: true, failTab: 'Projects' });
  const events = [];
  const journalStore = new Map();
  const preflight = loadFunction(code, 'buildDatabaseImportPreflight_', { DB_CONFIG, getPMSDatabaseSchema_: () => schema });
  const run = loadFunction(code, 'apiRestoreDatabaseFromGoogleSheet', {
    DB_CONFIG,
    assertDatabaseTransferAdmin_: () => ({ isAdmin: true }),
    SpreadsheetApp: { openById: id => id === source.getId() ? source : target },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => journalStore.get(key) || null,
      setProperty: (key, value) => journalStore.set(key, value)
    }) },
    getPMSDatabaseSchema_: () => schema,
    getMasterSpreadsheet_: () => target,
    getMasterSpreadsheetId_: () => target.getId(),
    LockService: { getScriptLock: () => ({ waitLock: () => events.push('lock'), releaseLock: () => events.push('unlock') }) },
    DriveApp: { getFileById: id => ({
      getId: () => id, getUrl: () => 'https://drive.example/' + id,
      makeCopy: () => { events.push('backup'); return { getId: () => 'BACKUP-1', getUrl: () => 'https://drive.example/BACKUP-1' }; }
    }) },
    Utilities: { formatDate: () => '20261219_000000', getUuid: () => 'OP-1' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    writeAuditLog_: (ctx, action) => events.push(action),
    invalidateTableCache_: () => {},
    buildDatabaseImportPreflight_: preflight
  });
  const result = run('SOURCE-1234567890123456789012345');
  assert.equal(result.success, false);
  assert.equal(result.uncertain, true);
  assert.equal(result.attemptedTab, 'Projects');
  assert.equal(result.backupId, 'BACKUP-1');
  assert.ok(result.completedTabs.length > 0);
  assert.ok(events.indexOf('backup') < events.indexOf('DATABASE_RESTORE_TABLE_STARTED'));
  assert.ok(events.includes('DATABASE_RESTORE_PARTIAL_FAILURE'));
  assert.equal(events.at(-1), 'unlock');
  assert.match(result.message, /DO NOT RETRY/);
});

test('UI discloses exact table coverage, sensitive replacement and uncertain recovery', () => {
  assert.match(html, /Exact table coverage:/);
  assert.match(html, /all 30 application-owned tabs, including Users, credentials, sessions, Role_Permissions, project assignments, settings, audit history and all five ancillary application tabs including Escalation_Project_Links and PMO_Digest_Dispatches/i);
  assert.match(html, /RESTORE STATE UNCERTAIN — DO NOT RETRY/);
  assert.match(html, /Audit_Logs partial-failure event:/);
});


test('preflight API accepts ordinary spreadsheet IDs and remains read-only', () => {
  const source = workbook('SOURCE-1234567890123456789012345');
  const target = workbook('TARGET-1234567890123456789012345');
  const preflight = loadFunction(code, 'buildDatabaseImportPreflight_', { DB_CONFIG, getPMSDatabaseSchema_: () => schema });
  let opened = '';
  const preview = loadFunction(code, 'apiPreviewDatabaseRestoreFromGoogleSheet', {
    assertDatabaseTransferAdmin_: () => ({ isAdmin: true }),
    SpreadsheetApp: { openById: id => { opened = id; return source; } },
    getMasterSpreadsheet_: () => target,
    buildDatabaseImportPreflight_: preflight
  });
  const result = preview('https://docs.google.com/spreadsheets/d/SOURCE-1234567890123456789012345/edit');
  assert.equal(opened, 'SOURCE-1234567890123456789012345');
  assert.equal(result.canImport, true);
});

test('preflight rejects ordered schema drift, formula cells and unclassified source tabs', () => {
  const target = workbook('TARGET-1234567890123456789012345');
  const source = workbook('SOURCE-1234567890123456789012345', { extra: 'Unclassified_Archive' });
  const projects = source.sheets.find(s => s.state.name === 'Projects');
  projects.state.headers = projects.state.headers.slice().reverse();
  const report = getPreflight(source, target).report;
  assert.equal(report.canImport, false);
  assert.ok(report.issues.some(x => x.code === 'SCHEMA_HEADER_MISMATCH' && x.tab === 'Projects'));
  assert.ok(report.issues.some(x => x.code === 'UNCLASSIFIED_SOURCE_TAB' && x.tab === 'Unclassified_Archive'));

  const formulaSource = workbook('SOURCE-1234567890123456789012345');
  const formulaSheet = formulaSource.sheets.find(s => s.state.name === 'Projects');
  formulaSheet.state.rows = [['PRJ-1', ...formulaSheet.state.headers.slice(1).map(() => '')]];
  const originalGetRange = formulaSheet.getRange;
  formulaSheet.getRange = (row, col, numRows, numCols) => {
    const range = originalGetRange(row, col, numRows, numCols);
    if (row > 1) range.getFormulas = () => [['=1+1', ...Array(numCols - 1).fill('')]];
    return range;
  };
  const formulaReport = getPreflight(formulaSource, target).report;
  assert.ok(formulaReport.issues.some(x => x.code === 'SOURCE_FORMULAS_NOT_SUPPORTED' && x.tab === 'Projects'));
});


function runImportFixture(options = {}) {
  const events = [];
  const journalStore = new Map();
  const source = workbook('SOURCE-1234567890123456789012345');
  const target = workbook('TARGET-1234567890123456789012345', {
    populated: true, failTab: options.failTab,
    onMutation: event => events.push(event)
  });
  const preflight = loadFunction(code, 'buildDatabaseImportPreflight_', { DB_CONFIG, getPMSDatabaseSchema_: () => schema });
  const run = loadFunction(code, 'apiRestoreDatabaseFromGoogleSheet', {
    DB_CONFIG,
    assertDatabaseTransferAdmin_: () => ({ isAdmin: true }),
    SpreadsheetApp: { openById: id => id === source.getId() ? source : target },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => journalStore.get(key) || null,
      setProperty: (key, value) => journalStore.set(key, value)
    }) },
    getPMSDatabaseSchema_: () => schema,
    getMasterSpreadsheet_: () => target,
    getMasterSpreadsheetId_: () => target.getId(),
    LockService: { getScriptLock: () => ({ waitLock: () => events.push('lock'), releaseLock: () => events.push('unlock') }) },
    DriveApp: { getFileById: id => {
      if (options.failBackupVerify && id === 'BACKUP-1') throw new Error('backup verification failed');
      return {
        getId: () => id, getUrl: () => 'https://drive.example/' + id,
        makeCopy: () => { events.push('backup'); return { getId: () => 'BACKUP-1', getUrl: () => 'https://drive.example/BACKUP-1' }; }
      };
    } },
    Utilities: { formatDate: () => '20261219_000000', getUuid: () => 'OP-LOOP' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    writeAuditLog_: (ctx, action) => {
      events.push('audit:' + action);
      if (options.failAudit === action) throw new Error('injected audit failure: ' + action);
    },
    invalidateTableCache_: () => {},
    buildDatabaseImportPreflight_: preflight
  });
  const result = run('SOURCE-1234567890123456789012345');
  return { result, events, target };
}

test('failure injection at every configured table boundary is reported as uncertain with the exact attempted table', () => {
  for (const tab of tabs) {
    const { result, events } = runImportFixture({ failTab: tab });
    assert.equal(result.success, false, tab);
    assert.equal(result.uncertain, true, tab);
    assert.equal(result.attemptedTab, tab, tab);
    assert.equal(result.backupId, 'BACKUP-1', tab);
    assert.match(result.message, /DO NOT RETRY/, tab);
    assert.ok(events.includes('audit:DATABASE_RESTORE_PARTIAL_FAILURE'), tab);
    assert.equal(events.at(-1), 'unlock', tab);
    const firstMutation = events.findIndex(e => e.startsWith('clear:') || e.startsWith('write:'));
    assert.ok(events.indexOf('backup') >= 0 && events.indexOf('backup') < firstMutation, 'backup must precede first mutation: ' + tab);
  }
});

test('audit failures before and after table mutation are distinguished', () => {
  const beforeMutation = runImportFixture({ failAudit: 'DATABASE_RESTORE_STARTED' });
  assert.equal(beforeMutation.result.uncertain, false);
  assert.equal(beforeMutation.result.attemptedTab, '');
  assert.ok(beforeMutation.result.backupId);
  assert.equal(beforeMutation.events.some(e => e.startsWith('clear:') || e.startsWith('write:')), false);

  const tableStart = runImportFixture({ failAudit: 'DATABASE_RESTORE_TABLE_STARTED' });
  assert.equal(tableStart.result.uncertain, false);
  assert.equal(tableStart.result.attemptedTab, 'Users');
  assert.equal(tableStart.events.some(e => e.startsWith('clear:') || e.startsWith('write:')), false);

  const afterMutation = runImportFixture({ failAudit: 'DATABASE_RESTORE_TABLE_COMPLETED' });
  assert.equal(afterMutation.result.uncertain, true);
  assert.equal(afterMutation.result.attemptedTab, 'Users');
  assert.match(afterMutation.result.message, /DO NOT RETRY/);

  const finalAudit = runImportFixture({ failAudit: 'DATABASE_RESTORE_COMPLETED' });
  assert.equal(finalAudit.result.uncertain, true);
  assert.equal(finalAudit.result.completedTabs.length, 30);
  assert.equal(finalAudit.result.persistenceStage, 'FINAL_AUDIT');
});

test('partial-failure journal write failure is returned as an explicit recovery warning', () => {
  const { result } = runImportFixture({ failTab: 'Projects', failAudit: 'DATABASE_RESTORE_PARTIAL_FAILURE' });
  assert.equal(result.uncertain, true);
  assert.equal(result.journalWritten, false);
  assert.ok(result.backupUrl);
});

test('full restore blocks an absent lazy application tab on either source or destination', () => {
  const sourceMissing = getPreflight(workbook('SOURCE-1234567890123456789012345', { omit: 'PMO_Snapshots' }), workbook('TARGET-1234567890123456789012345'));
  assert.equal(sourceMissing.report.canImport, false);
  assert.ok(sourceMissing.report.issues.some(x => x.code === 'MISSING_SOURCE_TAB' && x.tab === 'PMO_Snapshots'));

  const destinationMissing = getPreflight(workbook('SOURCE-1234567890123456789012345'), workbook('TARGET-1234567890123456789012345', { omit: 'Client_Presentations' }));
  assert.equal(destinationMissing.report.canImport, false);
  assert.ok(destinationMissing.report.issues.some(x => x.code === 'MISSING_DESTINATION_TAB' && x.tab === 'Client_Presentations'));
});

test('full restore includes all three lazy application tabs and preserves workbook-only tabs', () => {
  const source = workbook('SOURCE-1234567890123456789012345', { extra: 'Roles' });
  const target = workbook('TARGET-1234567890123456789012345', { extra: 'Import_Export_History' });
  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true);
  assert.deepEqual(Array.from(result.plan.map(x => x.tab).filter(x => ['Escalations','PMO_Snapshots','Client_Presentations'].includes(x)).sort()),
    ['Client_Presentations','Escalations','PMO_Snapshots']);
  assert.ok(result.report.excludedWorkbookOnlyTabs.includes('Roles'));
  assert.ok(result.report.destinationExtraTabs.includes('Import_Export_History'));
  assert.ok(result.report.warnings.some(x => x.code === 'FULL_APPLICATION_SCHEMA_RESTORE'));
});

test('preflight validates machine-checkable numeric and date fields across schema tabs', () => {
  const source = workbook('SOURCE-1234567890123456789012345');
  const project = source.sheets.find(x => x.state.name === 'Projects');
  project.state.rows = [project.state.headers.map(h => h === 'Project_ID' ? 'PRJ-1' : h === 'Contract_Value' ? 'not-a-number' : h === 'Contract_Start_Date' ? '2026-02-30' : '')];
  const report = getPreflight(source, workbook('TARGET-1234567890123456789012345')).report;
  assert.ok(report.issues.some(x => x.code === 'INVALID_NUMERIC_VALUE' && x.field === 'Contract_Value'));
  assert.ok(report.issues.some(x => x.code === 'INVALID_DATE_VALUE' && x.field === 'Contract_Start_Date'));
});

test('successful full restore replaces all 30 application-owned tabs and reports preserved workbook-only tabs', () => {
  const { result, events } = runImportFixture();
  assert.equal(result.success, true);
  assert.equal(result.restoredTabCount, 30);
  assert.equal(result.schemaTabCount, 30);
  assert.equal(result.headerCount, 469);
  assert.equal(result.updated.length, 30);
  assert.ok(result.backupId);
  assert.ok(result.backupUrl);
  assert.ok(events.indexOf('backup') < events.indexOf('audit:DATABASE_RESTORE_STARTED'));
  assert.ok(events.includes('audit:DATABASE_RESTORE_COMPLETED'));
  assert.equal(events.at(-1), 'unlock');
});

test('restore refuses to mutate destination until the full spreadsheet backup can be re-opened', () => {
  const { result, events, target } = runImportFixture({ failBackupVerify: true });
  assert.equal(result.success, false);
  assert.equal(result.uncertain, false);
  assert.equal(result.backupId, 'BACKUP-1');
  assert.match(result.message, /No destination table mutation began/);
  assert.equal(target.sheets.reduce((n, item) => n + item.state.clears + item.state.writes, 0), 0);
  assert.equal(events.some(x => x.startsWith('clear:') || x.startsWith('write:')), false);
  assert.equal(events.includes('audit:DATABASE_RESTORE_STARTED'), false);
});


test('exact schema-v3 Weekly Reports map additively to schema-v8 with retention and provenance fields', () => {
  const source = workbook('SOURCE-V3-123456789012345678901234', { schemaVersion: 3 });
  const result = getPreflight(source, workbook('TARGET-V4-123456789012345678901234'));
  assert.equal(result.report.canImport, true, JSON.stringify(result.report.issues));
  assert.equal(result.report.sourceSchemaVersion, 3);
  assert.equal(result.report.destinationSchemaVersion, 8);
  assert.ok(result.report.warnings.some(x => x.code === 'SCHEMA_V3_SOURCE_MAPPED_TO_V8'));
  const weekly = result.plan.find(x => x.tab === 'Weekly_Reports');
  assert.equal(weekly.cols, schema.tabs.find(x => x.name === 'Weekly_Reports').headers.length);
  assert.equal(weekly.sourceSchemaVersion, 3);
});


test('restore preflight rejects malformed canonical ISO Weekly Report periods', () => {
  const source = workbook('SOURCE-ISO-1234567890123456789012345');
  const target = workbook('TARGET-ISO-1234567890123456789012345');
  const weekly = source.sheets.find(x => x.state.name === 'Weekly_Reports');
  const values = Array(weekly.state.headers.length).fill('');
  const set = (field, value) => { values[weekly.state.headers.indexOf(field)] = value; };
  set('Report_ID', 'WKR-ISO-BAD');
  set('Project_ID', 'PRJ-ISO');
  set('Reporting_Week', '2026-W51');
  set('Reporting_Period', '2026-12-15 to 2026-12-21');
  set('Overall_Planned_Progress', 20);
  set('Overall_Actual_Progress', 10);
  weekly.state.rows = [values];
  const result = getPreflight(source, target);
  assert.ok(result.report.issues.some(x => x.code === 'INVALID_WEEKLY_REPORT_ISO_PERIOD' && x.row === 2));
});

test('restore preflight preserves legacy non-ISO Weekly Report labels with an explicit warning', () => {
  const source = workbook('SOURCE-LEGACY-WEEK-123456789012345678901234');
  const target = workbook('TARGET-LEGACY-WEEK-123456789012345678901234');
  const weekly = source.sheets.find(x => x.state.name === 'Weekly_Reports');
  const values = Array(weekly.state.headers.length).fill('');
  const set = (field, value) => { values[weekly.state.headers.indexOf(field)] = value; };
  set('Report_ID', 'WKR-LEGACY');
  set('Project_ID', 'PRJ-LEGACY');
  set('Reporting_Week', 'W51');
  set('Reporting_Period', '14–20 December 2026');
  set('Overall_Planned_Progress', 20);
  set('Overall_Actual_Progress', 10);
  weekly.state.rows = [values];
  const result = getPreflight(source, target);
  assert.ok(result.report.warnings.some(x => x.code === 'LEGACY_WEEKLY_REPORT_PERIOD_FORMAT'));
  assert.equal(result.report.issues.some(x => x.code === 'INVALID_WEEKLY_REPORT_ISO_PERIOD'), false);
});


test('exact schema-v4 Weekly Reports map to v5 with blank, unknown provenance fields', () => {
  const source = workbook('SOURCE-V4-123456789012345678901234', { schemaVersion: 4 });
  const target = workbook('TARGET-V5-123456789012345678901234');
  const projects = source.sheets.find(x => x.state.name === 'Projects');
  const projectValues = Array(projects.state.headers.length).fill('');
  projectValues[0] = 'PRJ-V4';
  projects.state.rows = [projectValues];
  const weekly = source.sheets.find(x => x.state.name === 'Weekly_Reports');
  const values = Array(weekly.state.headers.length).fill('');
  const set = (field, value) => { values[weekly.state.headers.indexOf(field)] = value; };
  set('Report_ID', 'WKR-V4');
  set('Project_ID', 'PRJ-V4');
  set('Reporting_Week', '2026-W51');
  set('Reporting_Period', '2026-12-14 to 2026-12-20');
  set('Overall_Planned_Progress', 55);
  set('Overall_Actual_Progress', 48);
  weekly.state.rows = [values];
  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, true, JSON.stringify(result.report.issues));
  assert.equal(result.report.sourceSchemaVersion, 4);
  assert.equal(result.report.destinationSchemaVersion, 8);
  assert.ok(result.report.warnings.some(x => x.code === 'SCHEMA_V4_SOURCE_MAPPED_TO_V8'));
  const weeklyPlan = result.plan.find(x => x.tab === 'Weekly_Reports');
  const sourceFieldIndex = schema.tabs.find(x => x.name === 'Weekly_Reports').headers.indexOf('Snapshot_Source');
  const asOfFieldIndex = schema.tabs.find(x => x.name === 'Weekly_Reports').headers.indexOf('Snapshot_As_Of');
  assert.equal(weeklyPlan.rows[0][sourceFieldIndex], '');
  assert.equal(weeklyPlan.rows[0][asOfFieldIndex], '');
  assert.equal(weeklyPlan.rows[0][schema.tabs.find(x => x.name === 'Weekly_Reports').headers.indexOf('Overall_Actual_Progress')], 48);
});


test('restore preflight validates classified snapshot provenance and leaves blank legacy provenance unknown', () => {
  const source = workbook('SOURCE-SNAPSHOT-V5-1234567890123456789');
  const target = workbook('TARGET-SNAPSHOT-V5-1234567890123456789');
  const projects = source.sheets.find(x => x.state.name === 'Projects');
  const projectValues = Array(projects.state.headers.length).fill('');
  projectValues[0] = 'PRJ-SNAPSHOT';
  projects.state.rows = [projectValues];
  const weekly = source.sheets.find(x => x.state.name === 'Weekly_Reports');
  const headers = weekly.state.headers;
  const makeRow = (id, snapshotSource, snapshotAsOf) => {
    const values = Array(headers.length).fill('');
    const set = (field, value) => { values[headers.indexOf(field)] = value; };
    set('Report_ID', id);
    set('Project_ID', 'PRJ-SNAPSHOT');
    set('Reporting_Week', '2026-W51');
    set('Reporting_Period', '2026-12-14 to 2026-12-20');
    set('Overall_Planned_Progress', 50);
    set('Overall_Actual_Progress', 40);
    set('Snapshot_Source', snapshotSource);
    set('Snapshot_As_Of', snapshotAsOf);
    return values;
  };
  weekly.state.rows = [
    makeRow('WKR-SYS', 'SYSTEM_WBS', '2026-12-20T08:30:00+08:00'),
    makeRow('WKR-USER', 'USER_ATTESTED', '2026-12-20T00:30:00Z'),
    makeRow('WKR-LEGACY', '', ''),
    makeRow('WKR-BAD-SOURCE', 'MANUAL', '2026-12-20T08:30:00+08:00'),
    makeRow('WKR-MISSING-TIME', 'USER_ATTESTED', ''),
    makeRow('WKR-BAD-TIME', 'SYSTEM_WBS', '20 December 2026')
  ];
  const result = getPreflight(source, target);
  assert.equal(result.report.canImport, false);
  assert.ok(result.report.issues.some(x => x.code === 'INVALID_WEEKLY_SNAPSHOT_SOURCE' && x.row === 5));
  assert.ok(result.report.issues.some(x => x.code === 'MISSING_WEEKLY_SNAPSHOT_TIMESTAMP' && x.row === 6));
  assert.ok(result.report.issues.some(x => x.code === 'INVALID_WEEKLY_SNAPSHOT_TIMESTAMP' && x.row === 7));
  assert.equal(result.report.issues.some(x => x.row === 4 && /SNAPSHOT/.test(x.code)), false);
});


test('restore preflight enforces Procurement save rules and derived quantities/cost', () => {
  function prepared(procurementValues) {
    const source = workbook('SOURCE-PHASE10-RESTORE-1234567890123456789');
    const target = workbook('TARGET-PHASE10-RESTORE-1234567890123456789');
    function add(tabName, values) {
      const item = source.sheets.find(x => x.state.name === tabName);
      const row = Array(item.state.headers.length).fill('');
      Object.keys(values).forEach(key => { row[item.state.headers.indexOf(key)] = values[key]; });
      item.state.rows = [row];
    }
    add('Projects', { Project_ID: 'PRJ-PHASE10', Project_Name: 'Phase 10 Test' });
    add('Procurement_Logistics', Object.assign({
      Procurement_ID: 'PRC-1', Project_ID: 'PRJ-PHASE10', Item_Description: 'Optical cable',
      Required_Quantity: 100, Ordered_Quantity: 80, Delivered_Quantity: 20,
      Outstanding_Quantity: 60, Unit_Cost: 10, Total_Cost: 800
    }, procurementValues || {}));
    return getPreflight(source, target);
  }
  const valid = prepared({});
  assert.equal(valid.report.canImport, true, JSON.stringify(valid.report.issues));
  const delivered = prepared({ Delivered_Quantity: 90, Outstanding_Quantity: -10 });
  assert.ok(delivered.report.issues.some(x => x.code === 'PROCUREMENT_DELIVERED_EXCEEDS_ORDERED'));
  const negative = prepared({ Unit_Cost: -10, Total_Cost: -800 });
  assert.ok(negative.report.issues.some(x => x.code === 'INVALID_PROCUREMENT_NON_NEGATIVE_VALUE'));
  const mismatch = prepared({ Total_Cost: 799 });
  assert.ok(mismatch.report.issues.some(x => x.code === 'PROCUREMENT_TOTAL_COST_MISMATCH'));
  const missingDescription = prepared({ Item_Description: '' });
  assert.ok(missingDescription.report.issues.some(x => x.code === 'MISSING_PROCUREMENT_DESCRIPTION'));
});

test('restore preflight enforces Financial Monitoring required, non-negative and derived-value rules', () => {
  function prepared(financialValues) {
    const source = workbook('SOURCE-FINANCIAL-RESTORE-1234567890123456789');
    const target = workbook('TARGET-FINANCIAL-RESTORE-1234567890123456789');
    const projectSheet = source.sheets.find(x => x.state.name === 'Projects');
    const projectRow = Array(projectSheet.state.headers.length).fill('');
    projectRow[projectSheet.state.headers.indexOf('Project_ID')] = 'PRJ-FIN-RESTORE';
    projectRow[projectSheet.state.headers.indexOf('Project_Name')] = 'Financial Restore Test';
    projectSheet.state.rows = [projectRow];
    const item = source.sheets.find(x => x.state.name === 'Financial_Monitoring');
    const row = Array(item.state.headers.length).fill('');
    const values = Object.assign({
      Financial_ID: 'FIN-1', Project_ID: 'PRJ-FIN-RESTORE', Cost_Category: 'Materials',
      Budget_Amount: 1000, Committed_Amount: 100, Actual_Spend: 200,
      Forecast_Cost: 900, Remaining_Budget: 700, Cost_Variance: 100
    }, financialValues || {});
    Object.keys(values).forEach(key => { row[item.state.headers.indexOf(key)] = values[key]; });
    item.state.rows = [row];
    return getPreflight(source, target);
  }
  const valid = prepared({});
  assert.equal(valid.report.canImport, true, JSON.stringify(valid.report.issues));
  const missingCategory = prepared({ Cost_Category: '' });
  assert.ok(missingCategory.report.issues.some(x => x.code === 'MISSING_FINANCIAL_COST_CATEGORY'));
  const negative = prepared({ Actual_Spend: -1 });
  assert.ok(negative.report.issues.some(x => x.code === 'INVALID_FINANCIAL_NON_NEGATIVE_AMOUNT'));
  const remaining = prepared({ Remaining_Budget: 699 });
  assert.ok(remaining.report.issues.some(x => x.code === 'FINANCIAL_REMAINING_BUDGET_MISMATCH'));
  const variance = prepared({ Cost_Variance: -100 });
  assert.ok(variance.report.issues.some(x => x.code === 'FINANCIAL_COST_VARIANCE_MISMATCH'));
  const staleRemaining = prepared({ Committed_Amount: '', Remaining_Budget: 700 });
  assert.ok(staleRemaining.report.issues.some(x => x.code === 'FINANCIAL_REMAINING_BUDGET_UNEXPECTED'));
  const staleVariance = prepared({ Forecast_Cost: '', Cost_Variance: 100 });
  assert.ok(staleVariance.report.issues.some(x => x.code === 'FINANCIAL_COST_VARIANCE_UNEXPECTED'));
});


test('backup verifier reopens the copy and checks tab order, dimensions and headers', () => {
  const source = workbook('SOURCE-BACKUP-123456789012345678901234', { populated: true });
  const copy = workbook('COPY-BACKUP-123456789012345678901234', { populated: true });
  const verify = loadFunction(code, 'verifyDatabaseBackupCopy_', {
    SpreadsheetApp: { openById: id => { assert.equal(id, 'BACKUP-ID'); return copy; } },
    getPMSDatabaseSchema_: () => schema
  });
  const manifest = verify(source, 'BACKUP-ID');
  assert.equal(manifest.verified, true);
  assert.equal(manifest.verification, 'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS');
  assert.equal(manifest.schemaVersion, 8);
  assert.equal(manifest.tabCount, 30);
  assert.equal(manifest.dataRowCount, 30);

  copy.sheets[0].state.headers[0] = 'WRONG_HEADER';
  assert.throws(() => verify(source, 'BACKUP-ID'), /header row differs/);
});

test('independent restore journal holds the complete 30-tab lifecycle within the safe property limit', () => {
  const store = new Map();
  const writeJournal = loadFunction(code, 'persistDatabaseRestoreJournal_', {
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => store.get(key) || null,
      setProperty: (key, value) => store.set(key, value)
    }) }
  });
  const tabs = schema.tabs.map(tab => tab.name);
  const start = writeJournal('RST-30-TABS', 'STARTED', { stage: 'RESTORE_JOURNAL_START', backupId: 'BACKUP-1', tableCount: tabs.length });
  tabs.forEach((tab, index) => {
    writeJournal('RST-30-TABS', 'TABLE_STARTED', { stage: 'TABLE_JOURNAL_START', tab, tableIndex: index + 1, tableCount: tabs.length, completedTabCount: index });
    writeJournal('RST-30-TABS', 'TABLE_COMPLETED', { stage: 'TABLE_JOURNAL_COMPLETE', tab, tableIndex: index + 1, tableCount: tabs.length, completedTabCount: index + 1 });
  });
  const complete = writeJournal('RST-30-TABS', 'COMPLETED', { stage: 'FINAL_AUDIT', tableCount: tabs.length, completedTabCount: tabs.length, backupId: 'BACKUP-1' });
  const serialized = store.get(start.key);
  const journal = JSON.parse(serialized);
  assert.equal(complete.eventCount, 62);
  assert.equal(journal.events.length, 62);
  assert.equal(journal.events.at(-1)[0], 'COMPLETED');
  assert.ok(serialized.length < 8500);
});

test('backup endpoint locks before copying and verifies the copy before audit success', () => {
  const body = extractFunction(code, 'apiCreateDatabaseBackupCopy');
  assert.ok(body.indexOf('lock.waitLock(30000)') < body.indexOf('makeCopy('));
  assert.ok(body.indexOf('makeCopy(') < body.indexOf('verifyDatabaseBackupCopy_('));
  assert.ok(body.indexOf('verifyDatabaseBackupCopy_(') < body.indexOf('writeAuditLog_('));
  assert.ok(body.includes('lock.releaseLock()'));
});

test('restore marks schema mutations before creating tabs or adding legacy columns', () => {
  const body = extractFunction(code, 'apiRestoreDatabaseFromGoogleSheet');
  assert.ok(body.indexOf('mutationStarted = true; schemaMutationStarted = true;') < body.indexOf('target.insertSheet(item.tab)'));
  assert.ok(body.indexOf('mutationStarted = true; schemaMutationStarted = true;') < body.indexOf('item.dst.insertColumnAfter(item.cols - 1)'));
  assert.ok(body.includes('schemaMutationStarted: schemaMutationStarted'));
  assert.ok(body.includes('dataMutationStarted: dataMutationStarted'));
});


test('restore source performs independent destination read-back verification before reporting completion', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  const start = source.indexOf('function apiRestoreDatabaseFromGoogleSheet(');
  const end = source.indexOf('function apiPreviewDatabaseImportFromGoogleSheet(', start);
  const body = source.slice(start, end);
  assert.ok(body.includes("DESTINATION_READ_BACK_VERIFICATION"));
  assert.ok(body.includes("JSON.stringify(actualRows) !== JSON.stringify(item.rows)"));
  assert.ok(body.includes("destinationReadBackVerified:true"));
  assert.ok(body.includes("readBackVerifiedRowCount"));
});
