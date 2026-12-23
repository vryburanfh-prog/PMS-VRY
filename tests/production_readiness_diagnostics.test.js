'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.join(__dirname, '..');
const schemaSource = fs.readFileSync(path.join(root, 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(root, 'SOURCE_CODE', 'Database.gs'), 'utf8');
const codeSource = [fs.readFileSync(path.join(root, 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(root, 'SOURCE_CODE', 'PmoDigestTriggers.gs'), 'utf8'), fs.readFileSync(path.join(root, 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(root, 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8'), fs.readFileSync(path.join(root, 'SOURCE_CODE', 'ClientPresentation.gs'), 'utf8')].join('\n');
const htmlSource = fs.readFileSync(path.join(root, 'SOURCE_CODE', 'index.html'), 'utf8');

function extractFunctionSource(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function not found: ' + name);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unbalanced function: ' + name);
}

function buildSpreadsheet(options = {}) {
  const schemaContext = {};
  vm.createContext(schemaContext);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(schemaContext);
  const schema = schemaContext.getPMSDatabaseSchema_();
  const omitted = new Set(options.omitTabs || []);
  const headerOverrides = options.headerOverrides || {};
  const sheets = schema.tabs.filter(tab => !omitted.has(tab.name)).map(tab => {
    const headers = headerOverrides[tab.name] || tab.headers.slice();
    return {
      getName: () => tab.name,
      getLastColumn: () => headers.length,
      getRange: () => ({ getDisplayValues: () => [headers] })
    };
  });
  return {
    schema,
    spreadsheet: {
      getName: () => 'PMS-VRY TEST DATABASE',
      getId: () => 'test-spreadsheet-id',
      getSheets: () => sheets,
      getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
    }
  };
}

function runReadiness(options = {}) {
  const built = buildSpreadsheet(options);
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  new vm.Script(databaseSource, { filename: 'Database.gs' }).runInContext(sandbox);
  new vm.Script(codeSource, { filename: 'Code.gs' }).runInContext(sandbox);

  sandbox.assertPrivilegedManagementRole_ = () => true;
  sandbox.assertPermission_ = () => ({
    userEmail: 'pmo@example.test',
    role: 'Administrator',
    isGlobalViewer: false,
    assignedProjectIds: ['TEST-PROJECT']
  });
  sandbox.getMasterSpreadsheet_ = () => built.spreadsheet;
  sandbox.getSafeActiveUserEmail_ = () => 'pmo@example.test';
  sandbox.ScriptApp = {
    getProjectTriggers: () => {
      if (options.triggerError) throw new Error('Trigger inventory unavailable');
      return options.triggers || [];
    }
  };
  sandbox.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: () => {
        if (options.configReadError) throw new Error('Script Properties unavailable');
        return options.digestConfigRaw || null;
      }
    })
  };

  const result = vm.runInContext('apiGetSystemReadinessStatus("TEST-PROJECT")', sandbox);
  return { result, built };
}

test('readiness diagnostic checks the complete canonical schema and treats optional tabs as optional', () => {
  const { result, built } = runReadiness();
  assert.equal(result.success, true);
  assert.equal(result.schemaVersion, built.schema.version);
  assert.equal(result.totalSchemaTabs, 30);
  assert.equal(result.tabChecks.length, 30);
  assert.equal(result.schemaValid, true);
  assert.equal(result.missingCriticalTabs, 0);
  assert.equal(result.missingOptionalTabs, 0);
  assert.equal(result.headerIssueTabs, 0);
  assert.equal(result.triggerCheckAvailable, true);
  assert.equal(result.activeProjectTriggers, 0);
  assert.equal(result.digestScheduleStatus.configStatus, 'NOT_CONFIGURED');
  assert.equal(result.digestScheduleStatus.enabled, false);
  assert.equal(result.digestScheduleStatus.triggerInventoryAvailable, true);
  assert.equal(result.digestScheduleStatus.configuredTriggerVisibleToCurrentUser, null);
  assert.equal(result.digestScheduleStatus.staleTriggerCount, 0);
  assert.equal(result.operationalStatus, 'NOT_CONFIGURED');
  assert.equal(result.overallStatus, 'NOT_VERIFIED_FINAL_ACCEPTANCE');
  assert.equal(result.manualAcceptanceStatus, 'PENDING');
  assert.equal(result.cutoverAuthorized, false);
  assert.ok(result.tabChecks.every(tab => tab.present && tab.headersMatch));
});

test('readiness diagnostic reports missing required tabs and ordered-header defects', () => {
  const { result } = runReadiness({
    omitTabs: ['Projects'],
    headerOverrides: { Users: ['User_ID', 'Email', 'Wrong_Header'] }
  });
  assert.equal(result.schemaValid, false);
  assert.equal(result.overallStatus, 'BLOCKED_DATABASE_STRUCTURE');
  assert.equal(result.missingCriticalTabs, 1);
  assert.equal(result.headerIssueTabs, 1);
  assert.equal(result.tabChecks.find(tab => tab.key === 'Projects').present, false);
  assert.equal(result.tabChecks.find(tab => tab.key === 'Users').headersMatch, false);
  const userMismatch = result.headerMismatchDetails.find(item => item.tab === 'Users');
  assert.deepEqual(Array.from(userMismatch.missingHeaders), [
    'Full_Name', 'Position', 'Department', 'Role_Name', 'Is_Active',
    'Created_At', 'Updated_At', 'Assigned_Project_IDs'
  ]);
  assert.deepEqual(Array.from(userMismatch.extraHeaders), ['Wrong_Header']);
  assert.equal(userMismatch.expectedHeaderCount, 10);
  assert.equal(userMismatch.actualHeaderCount, 3);
});

test('readiness diagnostic reports missing lazy-created optional tabs without failing schema validity', () => {
  const { result } = runReadiness({
    omitTabs: ['Escalations', 'Escalation_Project_Links', 'PMO_Snapshots', 'Client_Presentations', 'PMO_Digest_Dispatches']
  });
  assert.equal(result.schemaValid, true);
  assert.equal(result.overallStatus, 'NOT_VERIFIED_FINAL_ACCEPTANCE');
  assert.equal(result.missingCriticalTabs, 0);
  assert.equal(result.missingOptionalTabs, 5);
  assert.equal(result.missingOptionalTabNames.length, 5);
  assert.ok(result.tabChecks.filter(tab => !tab.critical).every(tab => !tab.present));
});

test('trigger inventory failure is unknown, never silently reported as zero', () => {
  const { result } = runReadiness({ triggerError: true });
  assert.equal(result.triggerCheckAvailable, false);
  assert.equal(result.activeProjectTriggers, null);
  assert.equal(result.digestScheduleStatus.triggerInventoryAvailable, false);
  assert.equal(result.digestScheduleStatus.configuredTriggerVisibleToCurrentUser, null);
  assert.equal(result.digestScheduleStatus.staleTriggerCount, null);
  assert.equal(result.operationalStatus, 'TRIGGER_INVENTORY_UNAVAILABLE');
  assert.equal(result.overallStatus, 'NOT_VERIFIED_FINAL_ACCEPTANCE');
});

test('frontend labels only structural validation and explicitly disclaims cutover approval', () => {
  assert.match(htmlSource, /STRUCTURE CHECK PASSED/);
  assert.match(htmlSource, /STRUCTURAL ISSUES FOUND/);
  assert.match(htmlSource, /cannot approve production cutover/i);
  assert.match(htmlSource, /UNAVAILABLE \/ NOT VERIFIED/);
  assert.match(htmlSource, /Current User's Triggers/);
  assert.match(htmlSource, /Current-user project trigger inventory/);
  assert.doesNotMatch(htmlSource, /READY FOR CUTOVER/);
  assert.match(htmlSource, /headersMatch/);
  assert.match(htmlSource, /Header Contract Exceptions/);
  assert.match(htmlSource, /Consolidated Cutover Evaluation/);
  assert.match(htmlSource, /NOT VERIFIED — FINAL ACCEPTANCE REQUIRED/);
  assert.match(htmlSource, /NOT GRANTED/);
  assert.match(htmlSource, /extraWorkbookTabNames/);
  assert.match(htmlSource, /missingHeaders.map/);
});

test('readiness UI inline JavaScript block parses after the contract change', () => {
  const scripts = Array.from(htmlSource.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
  const readinessScript = scripts.find(match => match[2].includes('function isConfirmedSystemReadinessResponse_'));
  assert.ok(readinessScript, 'Expected the readiness functions inside an inline JavaScript block');
  // Apps Script template expressions are resolved by HtmlService before the browser parses this block.
  const browserSource = readinessScript[2].replace(/<\?!=[\s\S]*?\?>/g, "''");
  assert.doesNotThrow(
    () => new vm.Script(browserSource, { filename: 'index.readiness.js' })
  );
});

test('copied cutover checklist uses real line breaks between checklist items', () => {
  assert.match(htmlSource, /\.join\('\\n'\)/);
});

test('frontend readiness contract rejects inconsistent summaries and tab/header detail', () => {
  const functionSource = extractFunctionSource(htmlSource, 'isConfirmedSystemReadinessResponse_');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(functionSource + '\nglobalThis.validateReadiness = isConfirmedSystemReadinessResponse_;', sandbox);

  const valid = {
    success: true,
    spreadsheetName: 'Test workbook',
    spreadsheetId: 'test-id',
    userEmail: 'admin@example.test',
    role: 'Administrator',
    isGlobalViewer: true,
    assignedProjectsCount: 0,
    totalSheetsInWorkbook: 2,
    schemaVersion: 8,
    totalSchemaTabs: 2,
    schemaValid: true,
    missingCriticalTabs: 0,
    missingOptionalTabs: 1,
    headerIssueTabs: 0,
    extraWorkbookTabs: 1,
    missingRequiredTabNames: [],
    missingOptionalTabNames: ['PMO_Snapshots'],
    extraWorkbookTabNames: ['Roles'],
    headerMismatchDetails: [],
    duplicateHeaderDetails: [],
    blankHeaderDetails: [],
    triggerCheckAvailable: false,
    activeProjectTriggers: null,
    digestScheduleStatus: {
      configStatus: 'NOT_CONFIGURED', enabled: false,
      triggerInventoryAvailable: false, triggerInventoryScope: 'CURRENT_USER',
      configuredTriggerVisibleToCurrentUser: null, staleTriggerCount: null
    },
    operationalStatus: 'TRIGGER_INVENTORY_UNAVAILABLE',
    overallStatus: 'NOT_VERIFIED_FINAL_ACCEPTANCE',
    manualAcceptanceStatus: 'PENDING',
    cutoverAuthorized: false,
    tabChecks: [
      { key: 'Projects', tabName: 'Projects', label: 'Projects', critical: true, present: true, headersMatch: true },
      { key: 'PMO_Snapshots', tabName: 'PMO_Snapshots', label: 'PMO Snapshots', critical: false, present: false, headersMatch: false }
    ]
  };
  assert.equal(sandbox.validateReadiness(valid), true);

  const falseReady = { ...valid, schemaValid: false };
  assert.equal(sandbox.validateReadiness(falseReady), false);

  const inconsistentHeader = {
    ...valid,
    schemaValid: false,
    headerIssueTabs: 1,
    overallStatus: 'BLOCKED_DATABASE_STRUCTURE',
    headerMismatchDetails: [{
      tab: 'Projects', expectedHeaderCount: 2, actualHeaderCount: 2,
      missingHeaders: ['Project_Manager'], extraHeaders: ['Wrong_Header'], orderMismatch: true
    }]
  };
  assert.equal(sandbox.validateReadiness(inconsistentHeader), false);

  const consistentHeader = {
    ...inconsistentHeader,
    tabChecks: [
      { key: 'Projects', tabName: 'Projects', label: 'Projects', critical: true, present: true, headersMatch: false },
      valid.tabChecks[1]
    ]
  };
  assert.equal(sandbox.validateReadiness(consistentHeader), true);

  const wrongMissingNames = { ...valid, missingOptionalTabNames: [] };
  assert.equal(sandbox.validateReadiness(wrongMissingNames), false);
});


test('consolidated evaluation distinguishes digest configuration and current-user trigger visibility', () => {
  const trigger = { getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'digest-uid' };
  const rawConfig = JSON.stringify({
    enabled: true, frequency: 'DAILY', hourOfDay: 8,
    recipients: 'ops@example.invalid', projectId: 'TEST-PROJECT', triggerUid: 'digest-uid'
  });
  const visible = runReadiness({ digestConfigRaw: rawConfig, triggers: [trigger] }).result;
  assert.equal(visible.digestScheduleStatus.configStatus, 'VALID');
  assert.equal(visible.digestScheduleStatus.enabled, true);
  assert.equal(visible.digestScheduleStatus.configuredTriggerVisibleToCurrentUser, true);
  assert.equal(visible.digestScheduleStatus.staleTriggerCount, 0);
  assert.equal(visible.operationalStatus, 'ENABLED_TRIGGER_VISIBLE_TO_CURRENT_USER');
  assert.equal(visible.overallStatus, 'NOT_VERIFIED_FINAL_ACCEPTANCE');

  const notVisible = runReadiness({ digestConfigRaw: rawConfig, triggers: [] }).result;
  assert.equal(notVisible.digestScheduleStatus.configuredTriggerVisibleToCurrentUser, false);
  assert.equal(notVisible.operationalStatus, 'ENABLED_TRIGGER_NOT_VISIBLE_TO_CURRENT_USER');

  const invalid = runReadiness({ digestConfigRaw: '{broken-json', triggers: [trigger] }).result;
  assert.equal(invalid.digestScheduleStatus.configStatus, 'INVALID');
  assert.equal(invalid.digestScheduleStatus.enabled, null);
  assert.equal(invalid.digestScheduleStatus.staleTriggerCount, null);
  assert.equal(invalid.operationalStatus, 'CONFIGURATION_INVALID');

  const unavailable = runReadiness({ configReadError: true }).result;
  assert.equal(unavailable.digestScheduleStatus.configStatus, 'UNAVAILABLE');
  assert.equal(unavailable.operationalStatus, 'CONFIGURATION_UNAVAILABLE');
});

