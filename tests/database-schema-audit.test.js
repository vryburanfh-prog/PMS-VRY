'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'DatabaseSchemaAudit.gs'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json'), 'utf8'));
const TARGET_ID = '1A2B3C4D5E6F7G8H9I0J1234567890abcdef';

function makeSheet(name, headers, rows) {
  return {
    name,
    values: [headers.slice()].concat(rows || []),
    getName() { return this.name; },
    getLastRow() { return this.values.length; },
    getLastColumn() { return this.values.reduce((max, row) => Math.max(max, row.length), 0); },
    getRange(row, column, rowCount, columnCount) {
      const sheet = this;
      return {
        getValues() {
          return Array.from({ length: rowCount }, (_, r) =>
            Array.from({ length: columnCount }, (_, c) => sheet.values[row - 1 + r]?.[column - 1 + c] ?? '')
          );
        }
      };
    }
  };
}

function createFixture(options = {}) {
  const sheets = {};
  manifest.tables.forEach(table => {
    if (options.missingTab === table.sheetName) return;
    const headers = table.headers.slice();
    if (options.mismatchTable === table.sheetName) headers[0] = 'WRONG_HEADER';
    sheets[table.sheetName] = makeSheet(table.sheetName, headers, options.dataTable === table.sheetName ? [['SAMPLE']] : []);
  });
  if (options.unexpectedTab) sheets[options.unexpectedTab] = makeSheet(options.unexpectedTab, ['Unexpected_ID'], []);
  const spreadsheet = {
    getId: () => options.returnedId || TARGET_ID,
    getName: () => 'PMS_VRY_TEST_DATABASE',
    getSheets: () => Object.values(sheets),
    getSheetByName: name => sheets[name] || null
  };
  let openCalls = 0;
  const properties = {
    getProperty: key => key === 'PM_DATABASE_BINDING_OWNER_EMAIL' ? 'owner@example.test' :
      (key === 'PM_TEST_DATABASE_SPREADSHEET_ID' ? (options.testSpreadsheetId === undefined ? TARGET_ID : options.testSpreadsheetId) : '')
  };
  const context = {
    PMS_DATABASE_SCHEMA_MANIFEST_: manifest,
    validateFreshDatabaseManifest_: value => value,
    PropertiesService: { getScriptProperties: () => properties },
    Session: {
      getEffectiveUser: () => ({ getEmail: () => options.effectiveEmail || 'owner@example.test' }),
      getActiveUser: () => ({ getEmail: () => options.activeEmail || 'owner@example.test' })
    },
    SpreadsheetApp: {
      openById: id => {
        openCalls++;
        assert.equal(id, TARGET_ID);
        return spreadsheet;
      }
    },
    DriveApp: {
      getFileById: id => ({ getOwner: () => ({ getEmail: () => options.fileOwner || 'owner@example.test' }) })
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: (algorithm, value, charset) => {
        assert.equal(algorithm, 'SHA_256');
        assert.equal(charset, 'UTF_8');
        const bytes = Array(32).fill(0);
        for (let i = 0; i < String(value).length; i++) bytes[i % 32] = (bytes[i % 32] + String(value).charCodeAt(i)) % 256;
        return bytes;
      }
    }
  };
  vm.runInNewContext(source, context);
  return { context, sheets, openCalls: () => openCalls };
}

test('read-only schema audit verifies all 47 canonical tabs and ordered headers without modifying data', () => {
  const fixture = createFixture({ dataTable: 'Projects' });
  const report = fixture.context.auditPmsDatabaseSchemaReadOnly_();
  assert.equal(report.success, true);
  assert.equal(report.hierarchyMatch, true);
  assert.equal(report.hierarchyDataMatch, true);
  assert.deepEqual(Array.from(report.expectedExecutionHierarchy), ['Project', 'Module', 'Activity', 'Task', 'Sub-Task']);
  assert.equal(report.readOnly, true);
  assert.equal(report.expectedTabCount, 47);
  assert.equal(report.actualTabCount, 47);
  assert.deepEqual(Array.from(report.missingTabs), []);
  assert.deepEqual(Array.from(report.unexpectedTabs), []);
  assert.deepEqual(Array.from(report.headerMismatchTables), []);
  assert.equal(report.totalDataRows, 1);
  assert.equal(report.tables.length, 47);
  assert.equal(report.tables.find(table => table.sheetName === 'Projects').rowCount, 1);
  assert.equal(report.tables.find(table => table.sheetName === 'Projects').actualHeaderHash.length, 64);
  assert.equal(fixture.openCalls(), 1);
  assert.equal(fixture.sheets.Users.getLastRow(), 1);
});

test('read-only schema audit reports missing tabs, unexpected tabs and header mismatches without throwing', () => {
  const fixture = createFixture({
    missingTab: 'Projects',
    unexpectedTab: 'Legacy_Sub_WBS',
    mismatchTable: 'Users'
  });
  const report = fixture.context.auditPmsDatabaseSchemaReadOnly_(TARGET_ID);
  assert.equal(report.success, false);
  assert.deepEqual(Array.from(report.missingTabs), ['Projects']);
  assert.deepEqual(Array.from(report.unexpectedTabs), ['Legacy_Sub_WBS']);
  assert.deepEqual(Array.from(report.headerMismatchTables), ['Users']);
  assert.equal(report.tables.find(table => table.sheetName === 'Projects').status, 'MISSING');
  assert.equal(report.tables.find(table => table.sheetName === 'Users').status, 'HEADER_MISMATCH');
});


test('read-only audit detects Sub-Tasks assigned directly to an Activity', () => {
  const fixture = createFixture();
  const rows = {
    MAIN_WBS: { Project_ID: 'P1', Main_WBS_ID: 'M1' },
    ACTIVITIES: { Project_ID: 'P1', Activity_ID: 'A1', Main_WBS_ID: 'M1' },
    SUB_ACTIVITIES: { Project_ID: 'P1', Sub_Activity_ID: 'T1', Activity_ID: 'A1', Main_WBS_ID: 'M1' },
    TASKS: { Project_ID: 'P1', Task_ID: 'ST1', Parent_Type: 'ACTIVITY', Parent_ID: 'A1', Main_WBS_ID: 'M1', Activity_ID: 'A1', Sub_Activity_ID: '' }
  };
  Object.entries(rows).forEach(([key, record]) => {
    const definition = manifest.tables.find(table => table.tableKey === key);
    fixture.sheets[definition.sheetName].values.push(definition.headers.map(header => record[header] == null ? '' : record[header]));
  });
  const report = fixture.context.auditPmsDatabaseSchemaReadOnly_();
  assert.equal(report.hierarchyDataMatch, false);
  assert.equal(report.success, false);
  assert.ok(Array.from(report.hierarchyDataIssues).some(issue => issue.includes('single Task parent')));
});
test('read-only schema audit rejects non-owner editor identity before opening a spreadsheet', () => {
  const fixture = createFixture({ activeEmail: 'other@example.test' });
  assert.throws(() => fixture.context.auditPmsDatabaseSchemaReadOnly_(TARGET_ID), /restricted to the configured owner/i);
  assert.equal(fixture.openCalls(), 0);
});

test('read-only schema audit rejects a spreadsheet whose Drive owner differs from the configured owner', () => {
  const fixture = createFixture({ fileOwner: 'other@example.test' });
  assert.throws(() => fixture.context.auditPmsDatabaseSchemaReadOnly_(TARGET_ID), /not owned by the configured database owner/i);
  assert.equal(fixture.openCalls(), 1);
});

test('read-only schema audit rejects target identity mismatch and invalid IDs', () => {
  const wrongIdentity = createFixture({ returnedId: 'OTHER_SPREADSHEET_ID_1234567890' });
  assert.throws(() => wrongIdentity.context.auditPmsDatabaseSchemaReadOnly_(TARGET_ID), /target identity verification failed/i);
  const invalid = createFixture();
  assert.throws(() => invalid.context.auditPmsDatabaseSchemaReadOnly_('not-an-id'), /valid spreadsheet ID or set PM_TEST_DATABASE_SPREADSHEET_ID/i);
  const missingProperty = createFixture({ testSpreadsheetId: '' });
  assert.throws(() => missingProperty.context.auditPmsDatabaseSchemaReadOnly_(), /valid spreadsheet ID or set PM_TEST_DATABASE_SPREADSHEET_ID/i);
  assert.equal(missingProperty.openCalls(), 0);
  assert.equal(invalid.openCalls(), 0);
});

test('read-only schema audit output contains counts and hashes but no user or credential records', () => {
  const fixture = createFixture();
  const report = fixture.context.auditPmsDatabaseSchemaReadOnly_(TARGET_ID);
  const serialized = JSON.stringify(report);
  assert.match(serialized, /HeaderHash/);
  assert.match(serialized, /rowCount/);
  assert.doesNotMatch(serialized, /owner@example\.test|Password_Hash|Token_Hash/);
});
