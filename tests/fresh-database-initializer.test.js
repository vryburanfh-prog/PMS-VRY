'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json'), 'utf8'));
const runtimeSource = fs.readFileSync(path.join(root, 'DatabaseSchemaManifest.gs'), 'utf8');
const initializerSource = fs.readFileSync(path.join(root, 'FreshDatabaseInitializer.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const securitySource = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
const adminBootstrapSource = fs.readFileSync(path.join(root, 'FreshDatabaseAdminBootstrap.gs'), 'utf8');

function readStringArray(source, name) {
  const match = source.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];'));
  assert.ok(match, name + ' must be declared');
  return [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
}

function createInitializerContext(authoritative) {
  const runtimeMatch = runtimeSource.match(/const PMS_DATABASE_SCHEMA_MANIFEST_ = ([\s\S]*);\s*$/);
  assert.ok(runtimeMatch, 'runtime manifest must be declared');
  const runtimeManifest = vm.runInNewContext('(' + runtimeMatch[1] + ')');
  const testManifest = JSON.parse(JSON.stringify(runtimeManifest));
  if (authoritative !== undefined) testManifest.authoritativeForFreshInitialization = authoritative;

  const dbTabsMatch = databaseSource.match(/TABS:\s*\{([\s\S]*?)\n\s*\}\s*\n\s*\};/);
  assert.ok(dbTabsMatch, 'DB_CONFIG.TABS must be declared');
  const dbTabs = Object.fromEntries(
    [...dbTabsMatch[1].matchAll(/([A-Z0-9_]+):\s*'([^']+)'/g)].map(item => [item[1], item[2]])
  );
  const context = {
    PMS_DATABASE_SCHEMA_MANIFEST_: testManifest,
    DB_CONFIG: { TABS: dbTabs },
    REQUIRED_SYSTEM_ROLES: readStringArray(securitySource, 'REQUIRED_SYSTEM_ROLES'),
    SYSTEM_MODULES: readStringArray(securitySource, 'SYSTEM_MODULES'),
    getRolePermissionCeiling_: (role) => {
      const administrator = role === 'Administrator';
      const client = role === 'Client';
      return {
        view: administrator || client,
        create: administrator,
        edit: administrator,
        delete: administrator,
        approve: administrator,
        import: administrator,
        export: administrator
      };
    }
  };
  vm.runInNewContext(initializerSource, context);
  return { context, manifest: testManifest };
}

function createFakeSpreadsheet() {
  class FakeRange {
    constructor(sheet, row, column, rowCount, columnCount) {
      Object.assign(this, { sheet, row, column, rowCount, columnCount });
    }
    setValues(values) {
      values.forEach((rowValues, rowOffset) => {
        const rowIndex = this.row - 1 + rowOffset;
        if (!this.sheet.values[rowIndex]) this.sheet.values[rowIndex] = [];
        rowValues.forEach((value, columnOffset) => {
          this.sheet.values[rowIndex][this.column - 1 + columnOffset] = value;
        });
      });
    }
    getValues() {
      return Array.from({ length: this.rowCount }, (_, rowOffset) =>
        Array.from({ length: this.columnCount }, (_, columnOffset) =>
          this.sheet.values[this.row - 1 + rowOffset]?.[this.column - 1 + columnOffset] ?? ''
        )
      );
    }
  }
  class FakeSheet {
    constructor(name) {
      this.name = name;
      this.values = [];
      this.frozenRows = 0;
    }
    getName() { return this.name; }
    setName(name) { this.name = name; }
    getLastRow() { return this.values.length; }
    getLastColumn() { return this.values.reduce((max, row) => Math.max(max, row.length), 0); }
    getFrozenRows() { return this.frozenRows; }
    setFrozenRows(value) { this.frozenRows = value; }
    getRange(row, column, rowCount, columnCount) {
      return new FakeRange(this, row, column, rowCount, columnCount);
    }
  }
  class FakeSpreadsheet {
    constructor() { this.sheets = [new FakeSheet('Sheet1')]; }
    getSheets() { return this.sheets; }
    getSheetByName(name) { return this.sheets.find(sheet => sheet.getName() === name) || null; }
    insertSheet(name) {
      if (this.getSheetByName(name)) throw new Error('Duplicate sheet name: ' + name);
      const sheet = new FakeSheet(name);
      this.sheets.push(sheet);
      return sheet;
    }
  }
  return new FakeSpreadsheet();
}

test('fresh database initializer refuses to run while the canonical manifest is non-authoritative', () => {
  const { context } = createInitializerContext(false);
  assert.throws(() => context.validateFreshDatabaseManifest_(), /manifest is not authoritative/i);
});

test('fresh database manifest validation accepts the complete 47-tab source-first inventory only after approval', () => {
  const { context, manifest: testManifest } = createInitializerContext(true);
  assert.equal(context.validateFreshDatabaseManifest_(), testManifest);
});

test('fresh database initializer creates exactly 47 tabs, seeds only Role_Permissions, and verifies all headers', () => {
  const { context, manifest: testManifest } = createInitializerContext(true);
  const spreadsheet = createFakeSpreadsheet();
  const report = context.initializeFreshDatabaseSpreadsheet_(spreadsheet, testManifest);
  assert.equal(report.initializedTabCount, 47);
  assert.equal(report.seededRolePermissionRows, 7 * 27);
  assert.equal(report.emptyNonSeededTabCount, 46);
  assert.equal(report.operationalRowsSeeded, 0);
  assert.equal(report.bindingState, 'not_bound');
  assert.equal(report.firstAdministratorSetupRequired, true);
  assert.equal(spreadsheet.getSheets().length, 47);
  assert.equal(spreadsheet.getSheetByName('Sub_WBS'), null);

  const roleSheet = spreadsheet.getSheetByName('Role_Permissions');
  assert.equal(roleSheet.getLastRow(), 7 * 27 + 1);
  const roleHeaders = testManifest.tables.find(item => item.tableKey === 'ROLE_PERMISSIONS').headers;
  const firstRoleRow = roleSheet.getRange(2, 1, 1, roleHeaders.length).getValues()[0];
  assert.equal(firstRoleRow[roleHeaders.indexOf('Permission_ID')], 'PRM-0001');
  assert.equal(firstRoleRow[roleHeaders.indexOf('Role_Name')], 'Administrator');
  assert.equal(firstRoleRow[roleHeaders.indexOf('Can_View')], true);
  assert.equal(firstRoleRow[roleHeaders.indexOf('Can_Delete')], true);

  const usersSheet = spreadsheet.getSheetByName('Users');
  assert.equal(usersSheet.getLastRow(), 1, 'Users must remain empty until the owner-only first-admin bootstrap');
  assert.equal(usersSheet.getFrozenRows(), 1);
  const settingsSheet = spreadsheet.getSheetByName('System_Settings');
  assert.equal(settingsSheet.getLastRow(), 1, 'System_Settings must remain header-only');
  const auditSheet = spreadsheet.getSheetByName('Audit_Logs');
  assert.equal(auditSheet.getLastRow(), 1, 'Audit history must remain empty at initialization');
  testManifest.tables.forEach(table => {
    const sheet = spreadsheet.getSheetByName(table.sheetName);
    assert.ok(sheet, 'missing sheet ' + table.sheetName);
    assert.deepEqual(sheet.getRange(1, 1, 1, table.headers.length).getValues()[0], table.headers);
    assert.equal(sheet.getFrozenRows(), 1);
    if (table.tableKey !== 'ROLE_PERMISSIONS') assert.equal(sheet.getLastRow(), 1);
  });
});

test('fresh database initializer refuses to overwrite a nonblank default sheet', () => {
  const { context, manifest: testManifest } = createInitializerContext(true);
  const spreadsheet = createFakeSpreadsheet();
  spreadsheet.getSheets()[0].getRange(1, 1, 1, 1).setValues([['existing data']]);
  assert.throws(() => context.initializeFreshDatabaseSpreadsheet_(spreadsheet, testManifest), /default sheet is not blank/i);
  assert.equal(spreadsheet.getSheets().length, 1);
  assert.equal(spreadsheet.getSheets()[0].getName(), 'Sheet1');
});

test('owner-run creation entry point cannot create a spreadsheet while the manifest is non-authoritative', () => {
  const { context } = createInitializerContext(false);
  let createCalls = 0;
  context.PropertiesService = { getScriptProperties: () => ({ getProperty: () => 'owner@example.test' }) };
  context.Session = { getEffectiveUser: () => ({ getEmail: () => 'owner@example.test' }) };
  context.Utilities = { formatDate: () => '20261209_120000' };
  context.SpreadsheetApp = { create: () => { createCalls++; throw new Error('must not be called'); } };
  assert.throws(() => context.createFreshDatabaseFromManifest_(), /manifest is not authoritative/i);
  assert.equal(createCalls, 0, 'non-authoritative schema must block spreadsheet creation before any external side effect');
});

test('TEST source synchronization preserves the original USER_ACCESSING deployment mode', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/push-phase3-to-integration-test.yml'), 'utf8');
  assert.match(workflow, /manifest\.webapp\.executeAs/);
  assert.match(workflow, /mode !== "USER_ACCESSING"/);
  assert.match(workflow, /TEST Web App must retain USER_ACCESSING execution mode/);
  assert.match(workflow, /manifest\.oauthScopes/);
  assert.match(workflow, /TEST manifest OAuth scopes/);
  assert.match(workflow, /clasp push --force/);
  assert.match(workflow, /clasp pull/);
});

test('USER_ACCESSING WebApp resolves the explicit database under each accessing user identity', () => {
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const presentationHtml = fs.readFileSync(path.join(root, 'Presentation.html'), 'utf8');
  assert.doesNotMatch(databaseSource, /properties\.getProperty\(['"]PM_DATABASE_BINDING_OWNER_EMAIL['"]\)/);
  assert.doesNotMatch(databaseSource, /Session\.getEffectiveUser\(\)\.getEmail\(\)/);
  assert.match(databaseSource, /SpreadsheetApp\.openById\(configuredId\)/);
  assert.match(securitySource, /const session = findValidAuthSession_\(token\)/);
  assert.match(securitySource, /AUTH_CALL_TOKEN_ = String\(token \|\| ''\)/);
  const auditStart = securitySource.indexOf('function writeAuditLog_(');
  assert.ok(auditStart >= 0, 'audit writer must exist');
  const nextFunction = securitySource.indexOf('\nfunction ', auditStart + 10);
  const auditEnd = nextFunction > auditStart ? nextFunction : securitySource.length;
  const auditWriter = securitySource.slice(auditStart, auditEnd);
  assert.ok(auditWriter.indexOf('userCtx.user.email') < auditWriter.indexOf('Session.getActiveUser().getEmail()'),
    'audit actor must prefer the authenticated application user over Apps Script visitor identity');
  for (const html of [indexHtml, presentationHtml]) {
    assert.match(html, /sessionStorage\.getItem\('pmo_auth_token'\)/);
    assert.match(html, /apiDispatchV2\(prop, args, token, '', idempotencyKey\)/);
  }
});


function resolveDatabaseBindingForTest_(options) {
  const source = databaseSource;
  const start = source.indexOf('function getMasterSpreadsheet_() {');
  const end = source.indexOf('\nfunction getMasterSpreadsheetId_()', start);
  assert.ok(start >= 0 && end > start, 'database binding resolver boundaries must exist');
  const opts = options || {};
  const openedIds = opts.openedIds || [];
  const context = {
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => Object.prototype.hasOwnProperty.call(opts.properties || {}, key)
          ? opts.properties[key] : ''
      })
    },
    Session: {
      getEffectiveUser: () => ({ getEmail: () => opts.effectiveEmail || '' })
    },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => opts.activeSpreadsheet || null,
      openById: id => {
        openedIds.push(id);
        if (opts.openError) throw new Error('access denied');
        return opts.openedSpreadsheet || null;
      }
    }
  };
  vm.runInNewContext(source.slice(start, end), context);
  return { spreadsheet: context.getMasterSpreadsheet_(), openedIds };
}

test('explicit database binding opens the configured spreadsheet for the accessing user without an owner-only gate', () => {
  const id = 'TEST_DATABASE_SPREADSHEET_ID_1234567890';
  const target = { getId: () => id };
  const result = resolveDatabaseBindingForTest_({
    properties: { PM_DATABASE_SPREADSHEET_ID: id },
    effectiveEmail: 'external-user@example.test',
    openedSpreadsheet: target
  });
  assert.equal(result.spreadsheet, target);
  assert.deepEqual(result.openedIds, [id]);
});

test('explicit database binding does not use the deploying-owner property as a visitor access gate', () => {
  const id = 'TEST_DATABASE_SPREADSHEET_ID_1234567890';
  const target = { getId: () => id };
  const result = resolveDatabaseBindingForTest_({
    properties: {
      PM_DATABASE_SPREADSHEET_ID: id,
      PM_DATABASE_BINDING_OWNER_EMAIL: 'different-owner@example.test'
    },
    effectiveEmail: 'current-visitor@example.test',
    openedSpreadsheet: target
  });
  assert.equal(result.spreadsheet, target);
  assert.deepEqual(result.openedIds, [id]);
});

test('explicit database binding fails closed on invalid ID, open failure, or returned-ID mismatch', () => {
  assert.throws(() => resolveDatabaseBindingForTest_({
    properties: { PM_DATABASE_SPREADSHEET_ID: 'bad' }
  }), /PM_DATABASE_SPREADSHEET_ID is invalid/i);
  assert.throws(() => resolveDatabaseBindingForTest_({
    properties: { PM_DATABASE_SPREADSHEET_ID: 'TEST_DATABASE_SPREADSHEET_ID_1234567890' },
    openError: true
  }), /could not be opened by the current Apps Script user/i);
  assert.throws(() => resolveDatabaseBindingForTest_({
    properties: { PM_DATABASE_SPREADSHEET_ID: 'TEST_DATABASE_SPREADSHEET_ID_1234567890' },
    openedSpreadsheet: { getId: () => 'ANOTHER_DATABASE_SPREADSHEET_ID_123456789' }
  }), /identity mismatch/i);
});

test('active-container database fallback is editor-only and missing WebApp binding fails clearly', () => {
  const active = { getId: () => 'CONTAINER_DATABASE' };
  const result = resolveDatabaseBindingForTest_({ activeSpreadsheet: active });
  assert.equal(result.spreadsheet, active);
  assert.deepEqual(result.openedIds, []);
  assert.throws(() => resolveDatabaseBindingForTest_({}), /Configure the explicit TEST database spreadsheet ID/i);
});

test('login keeps explicit Google sign-in and password login but does not invoke One Tap', () => {
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(indexHtml, /google\.accounts\.id\.renderButton/);
  assert.match(indexHtml, /apiLoginWithGoogleCredential\(response\.credential\)/);
  assert.match(indexHtml, /apiLoginWithPassword/);
  assert.match(indexHtml, /function retryGoogleAuthentication_\(\)/);
  assert.match(indexHtml, /Select the Google sign-in button above to try again/);
  assert.doesNotMatch(indexHtml, /googleOneTapPromptAttempted_|promptGoogleIdentityIfEligible_|google\.accounts\.id\.prompt/);
  const retryStart = indexHtml.indexOf('function retryGoogleAuthentication_()');
  const retryEnd = indexHtml.indexOf('\n    function logoutPmo_()', retryStart);
  assert.ok(retryStart >= 0 && retryEnd > retryStart, 'Google retry handler must exist');
  assert.doesNotMatch(indexHtml.slice(retryStart, retryEnd), /apiGetSessionContext/);
});


test('first Administrator display names are optional and default to the normalized email', () => {
  const context = {};
  vm.runInNewContext(adminBootstrapSource, context);
  const names = context.normalizeFirstAdministratorNames_('', ['Admin@Example.test']);
  assert.equal(Object.keys(names).length, 0);
});

test('first Administrator display-name keys are normalized case-insensitively', () => {
  const context = {};
  vm.runInNewContext(adminBootstrapSource, context);
  const names = context.normalizeFirstAdministratorNames_(
    JSON.stringify({ 'Admin@Example.test': 'Primary Admin' }),
    ['admin@example.test']
  );
  assert.equal(names['admin@example.test'], 'Primary Admin');
});

test('first Administrator display-name validation rejects duplicate normalized keys and incomplete maps', () => {
  const context = {};
  vm.runInNewContext(adminBootstrapSource, context);
  assert.throws(() => context.normalizeFirstAdministratorNames_(
    JSON.stringify({ 'Admin@Example.test': 'One', 'admin@example.test': 'Two' }),
    ['admin@example.test']
  ), /duplicate email keys after normalization/i);
  assert.throws(() => context.normalizeFirstAdministratorNames_(
    JSON.stringify({ 'other@example.test': 'Other' }),
    ['admin@example.test']
  ), /exactly one non-empty display name/i);
});
