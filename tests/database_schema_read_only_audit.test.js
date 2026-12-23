'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const schemaSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const auditPath = path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchemaReadOnlyAudit.gs');
const auditSource = fs.readFileSync(auditPath, 'utf8');

const approvedMissing = {
  Projects: ['Rollup_Weight_Basis'],
  Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
  Task: ['Progress_Measurement_Method'],
  Progress_Updates: ['Evidence_Reference'],
  Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']
};

function makeSheet(name, headers, lastRow) {
  return {
    getName: () => name,
    getLastRow: () => lastRow || 1,
    getLastColumn: () => headers.length,
    getRange: (row, col, rows, columns) => ({
      getDisplayValues: () => [headers.slice(col - 1, col - 1 + columns)]
    })
  };
}

function loadAudit(options = {}) {
  const sandbox = { logs: [], Logger: { log: value => sandbox.logs.push(value) } };
  vm.createContext(sandbox);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const missing = options.missing || approvedMissing;
  const sheets = schema.tabs
    .filter(tab => !(options.missingTabs || []).includes(tab.name))
    .map(tab => makeSheet(tab.name, tab.headers.filter(header => !(missing[tab.name] || []).includes(header)), tab.name === 'Projects' ? 12 : 3));
  sheets.push(makeSheet('Roles', ['Role_Name'], 5));
  sheets.push(makeSheet('Import_Export_History', ['History_ID'], 8));
  sheets.push(makeSheet('Manual_Notes', ['Note'], 2));
  const ss = {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null,
    getName: () => 'Fixture Database',
    getId: () => 'fixture-spreadsheet-id',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/fixture-spreadsheet-id/edit'
  };
  sandbox.getMasterSpreadsheet_ = () => ss;
  new vm.Script(auditSource, { filename: 'DatabaseSchemaReadOnlyAudit.gs' }).runInContext(sandbox);
  return { sandbox, schema };
}

test('read-only audit captures workbook identity, all application tabs and exact 14-field preflight', () => {
  const { sandbox, schema } = loadAudit();
  const report = sandbox.runPMSDatabaseSchemaReadOnlyAudit();
  assert.equal(report.executionMode, 'READ_ONLY');
  assert.equal(report.mutationPerformed, false);
  assert.equal(report.liveMutationAuthorized, false);
  assert.equal(report.spreadsheet.id, 'fixture-spreadsheet-id');
  assert.equal(report.applicationTabs.length, schema.tabs.length);
  assert.deepEqual(Array.from(report.summary.schemaHeaderMismatches).sort(), Object.keys(approvedMissing).sort());
  assert.equal(report.headerMismatchDetails.length, 5);
  assert.deepEqual(
    Array.from(report.headerMismatchDetails, item => item.name).sort(),
    Object.keys(approvedMissing).sort()
  );
  assert.deepEqual(Array.from(report.headerMismatchDetails.find(item => item.name === 'Projects').missingHeaders), approvedMissing.Projects);
  assert.equal(report.migrationPreflight.status, 'READY_FOR_STAGING_ONLY');
  assert.equal(report.migrationPreflight.operations.length, 14);
  assert.deepEqual(Array.from(report.workbookOnlyTabs, item => item.present), [true, true]);
  assert.deepEqual(Array.from(report.summary.extraTabs).sort(), ['Roles', 'Import_Export_History', 'Manual_Notes'].sort());

  // The execution log is a compact review packet, not the full 30-tab dump.
  assert.equal(sandbox.logs.length, 1);
  assert.match(sandbox.logs[0], /PMS_DATABASE_SCHEMA_READ_ONLY_AUDIT_SUMMARY/);
  assert.ok(sandbox.logs[0].length < 15000);
  assert.doesNotMatch(sandbox.logs[0], /"applicationTabs"/);
  assert.match(sandbox.logs[0], /"headerMismatchDetails"/);
});

test('read-only audit blocks preflight when a required application tab is missing', () => {
  const { sandbox } = loadAudit({ missingTabs: ['Weekly_Reports'] });
  const report = sandbox.runPMSDatabaseSchemaReadOnlyAudit();
  assert.equal(report.summary.missingRequiredTabs.includes('Weekly_Reports'), true);
  assert.equal(report.migrationPreflight.status, 'BLOCKED');
  assert.equal(report.migrationPreflight.liveMutationAuthorized, false);
});

test('read-only audit distinguishes absent optional tabs from required tabs', () => {
  const { sandbox } = loadAudit({ missingTabs: ['PMO_Digest_Dispatches'] });
  const report = sandbox.runPMSDatabaseSchemaReadOnlyAudit();
  assert.equal(report.summary.missingOptionalTabs.includes('PMO_Digest_Dispatches'), true);
  assert.equal(report.summary.missingRequiredTabs.length, 0);
});

test('collector uses only read methods and contains no spreadsheet, Drive or email mutation calls', () => {
  assert.match(auditSource, /getMasterSpreadsheet_\(\)/);
  assert.match(auditSource, /getSheets\(\)/);
  assert.match(auditSource, /getRange\(1, 1, 1, lastColumn\)\.getDisplayValues\(\)/);
  assert.doesNotMatch(auditSource, /setValue|setValues|insertColumn|insertColumns|deleteColumn|deleteRow|appendRow|clearContent|copyTo|DriveApp|MailApp|GmailApp|LockService|PropertiesService/);
});
