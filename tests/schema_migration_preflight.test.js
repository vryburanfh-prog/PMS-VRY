'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');

function loadSchema() {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(source, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  return sandbox;
}

const approvedMissing = {
  Projects: ['Rollup_Weight_Basis'],
  Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
  Task: ['Progress_Measurement_Method'],
  Progress_Updates: ['Evidence_Reference'],
  Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']
};

function fixture(schema, missingByTab) {
  const result = {};
  Object.keys(approvedMissing).forEach(name => {
    const tab = schema.tabs.find(item => item.name === name);
    const missing = new Set((missingByTab || approvedMissing)[name] || []);
    result[name] = Array.from(tab.headers).filter(header => !missing.has(header));
  });
  return result;
}

test('migration preflight plans only the 14 approved fields in canonical insertion positions', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const actual = fixture(schema);
  const report = sandbox.buildPMSDatabaseSchemaMigrationPreflight_(actual);

  assert.equal(report.status, 'READY_FOR_STAGING_ONLY');
  assert.equal(report.readyForStagingOnly, true);
  assert.equal(report.liveMutationAuthorized, false);
  assert.equal(report.operations.length, 14);
  assert.deepEqual(
    Array.from(report.operations, item => item.tab + ':' + item.header),
    Object.entries(approvedMissing).flatMap(([tab, headers]) => headers.map(header => tab + ':' + header))
  );

  report.operations.forEach(operation => {
    const canonical = schema.tabs.find(tab => tab.name === operation.tab).headers;
    assert.equal(canonical[operation.canonicalPosition - 1], operation.header);
    assert.equal(operation.insertBeforeColumn, operation.canonicalPosition);
    assert.equal(operation.operation, 'INSERT_HEADER_ONLY');
  });

  Object.keys(approvedMissing).forEach(tabName => {
    const tab = schema.tabs.find(item => item.name === tabName);
    const staged = actual[tabName].slice();
    report.operations.filter(item => item.tab === tabName).forEach(item => {
      staged.splice(item.insertBeforeColumn - 1, 0, item.header);
    });
    assert.deepEqual(staged, Array.from(tab.headers), tabName + ' staging simulation must produce canonical order');
  });
});

test('migration preflight is idempotent when all five target tabs already match schema', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const report = sandbox.buildPMSDatabaseSchemaMigrationPreflight_(fixture(schema, {
    Projects: [], Activity: [], Task: [], Progress_Updates: [], Weekly_Reports: []
  }));
  assert.equal(report.status, 'READY_FOR_STAGING_ONLY');
  assert.equal(report.operations.length, 0);
  assert.equal(report.liveMutationAuthorized, false);
});

test('migration preflight blocks duplicates, blanks, unexpected fields and noncanonical order', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const base = fixture(schema);
  const cases = [
    headers => { headers.Projects.splice(1, 0, headers.Projects[0]); },
    headers => { headers.Activity.splice(2, 0, ''); },
    headers => { headers.Task.push('Unapproved_Field'); },
    headers => { headers.Progress_Updates.reverse(); }
  ];
  cases.forEach((mutate, index) => {
    const candidate = Object.fromEntries(Object.entries(base).map(([name, values]) => [name, values.slice()]));
    mutate(candidate);
    const report = sandbox.buildPMSDatabaseSchemaMigrationPreflight_(candidate);
    assert.equal(report.status, 'BLOCKED', 'case ' + index);
    assert.equal(report.operations.length, 0, 'blocked plans must expose no executable operations');
    assert.equal(report.readyForStagingOnly, false);
  });
});

test('migration preflight blocks any missing field outside the explicitly approved 14-field scope', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const actual = fixture(schema);
  actual.Projects = actual.Projects.filter(header => header !== 'Project_ID');
  const report = sandbox.buildPMSDatabaseSchemaMigrationPreflight_(actual);
  assert.equal(report.status, 'BLOCKED');
  assert.ok(report.blockers.some(reason => reason.includes('MISSING_HEADERS_OUTSIDE_APPROVED_SCOPE')));
  assert.equal(report.operations.length, 0);
});

test('migration preflight requires all five physical target tabs and valid input', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const actual = fixture(schema);
  delete actual.Weekly_Reports;
  const missingTab = sandbox.buildPMSDatabaseSchemaMigrationPreflight_(actual);
  assert.equal(missingTab.status, 'BLOCKED');
  assert.equal(missingTab.operations.length, 0);
  assert.equal(sandbox.buildPMSDatabaseSchemaMigrationPreflight_(null).status, 'BLOCKED');
});

test('migration planner is pure and has no spreadsheet, Drive, or Apps Script service calls', () => {
  const start = source.indexOf('function buildPMSDatabaseSchemaMigrationPreflight_(');
  const end = source.indexOf('\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start);
  const body = source.slice(start, end);
  assert.doesNotMatch(body, /SpreadsheetApp|DriveApp|LockService|PropertiesService|getMasterSpreadsheet_|insertColumns|setValues|deleteColumn/);
});
