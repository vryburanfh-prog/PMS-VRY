'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'DatabaseSchema.gs'), 'utf8');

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

test('schema defines 27 application-owned tabs and preserves WBS physical names', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  assert.equal(schema.version, 1);
  assert.equal(schema.tabs.length, 27);
  assert.deepEqual(
    ['Projects', 'Module', 'Activity'].map(name => schema.tabs.find(tab => tab.name === name).name),
    ['Projects', 'Module', 'Activity']
  );
  assert.equal(schema.tabs.find(tab => tab.name === 'Task').headers[0], 'Activity_ID');
  assert.equal(schema.tabs.reduce((sum, tab) => sum + tab.headers.length, 0), 408);
  schema.tabs[0].headers.push('MUTATION');
  assert.equal(sandbox.getPMSDatabaseSchema_().tabs[0].headers.includes('MUTATION'), false);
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

test('validator reports missing tabs, ordered-header mismatch, duplicates and blanks', () => {
  const sandbox = loadSchema();
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = schema.tabs.map(tab => mockSheet(tab.name, tab.headers.slice()));
  sheets.splice(sheets.findIndex(sheet => sheet.getName() === 'Auth_Sessions'), 1);
  const projectIndex = sheets.findIndex(sheet => sheet.getName() === 'Projects');
  sheets[projectIndex] = mockSheet('Projects', ['Project_ID', 'Project_ID', '', 'Client']);
  const ss = {
    getSheets: () => sheets,
    getSheetByName: name => sheets.find(sheet => sheet.getName() === name) || null
  };
  const report = sandbox.validatePMSDatabaseSchema_(ss);
  assert.equal(report.valid, false);
  assert.deepEqual(Array.from(report.missingTabs), ['Auth_Sessions']);
  assert.ok(report.headerMismatches.some(item => item.tab === 'Projects'));
  assert.ok(report.duplicateHeaders.some(item => item.tab === 'Projects'));
  assert.ok(report.blankHeaders.some(item => item.tab === 'Projects'));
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
  assert.equal(result.tabCount, 27);
  assert.equal(result.headerCount, 408);
  assert.equal(sandboxSheets.length, 27);
  assert.equal(first.name, 'Users');
  assert.equal(sandboxSheets[1].name, 'Auth_Credentials');
});
