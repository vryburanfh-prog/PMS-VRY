'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'FreshDatabaseAdminBootstrap.gs'), 'utf8');
const sourceManifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json'), 'utf8'));

const USERS = ['User_ID','Email','Full_Name','Position','Department','Department_Or_Team','Role_Name','Role_ID','Is_Active','Created_At','Updated_At'];
const PERMISSIONS = ['Permission_ID','Role_Name','Module_Name','Can_View','Can_Create','Can_Edit','Can_Delete','Can_Approve','Can_Import','Can_Export'];
const CREDENTIALS = ['Credential_ID','User_ID','Username','Password_Salt','Password_Hash','Is_Active','Failed_Attempts','Locked_Until','Created_At','Updated_At'];
const SESSIONS = ['Session_ID','Token_Hash','User_ID','Username','Identity_Email','Auth_Method','Created_At','Expires_At','Revoked_At'];
const AUDIT = ['Audit_ID','Timestamp','User_Email','User_Name','Action','Module_Name','Record_ID','Previous_Value','Updated_Value','Reason_For_Change'];
const TARGET_ID = '1A2B3C4D5E6F7G8H9I0J1234567890abcdef';

function makeSheet(name, values) {
  return {
    name,
    values: values.map(row => row.slice()),
    getName() { return this.name; },
    getLastRow() { return this.values.reduce((last, row, index) => row.some(value => value !== '' && value !== null && value !== undefined) ? index + 1 : last, 0); },
    getLastColumn() { return this.values.reduce((max, row) => Math.max(max, row.length), 0); },
    getRange(row, column, rowCount, columnCount) {
      const sheet = this;
      return {
        getValues() {
          return Array.from({ length: rowCount }, (_, r) =>
            Array.from({ length: columnCount }, (_, c) => sheet.values[row - 1 + r]?.[column - 1 + c] ?? '')
          );
        },
        setValues(rows) {
          rows.forEach((values, r) => {
            const target = row - 1 + r;
            while (sheet.values.length <= target) sheet.values.push([]);
            values.forEach((value, c) => { sheet.values[target][column - 1 + c] = value; });
          });
        }
      };
    },
    deleteRow(rowNumber) { this.values.splice(rowNumber - 1, 1); }
  };
}

function createContext(options = {}) {
  const props = {
    PM_DATABASE_BINDING_OWNER_EMAIL: 'owner@example.test',
    PM_INITIAL_ADMIN_EMAILS: '["admin@example.test"]',
    PM_INITIAL_ADMIN_NAMES_JSON: '{"admin@example.test":"Test Administrator"}',
    PM_DATABASE_SPREADSHEET_ID: 'different-existing-database-id',
    PM_TEST_DATABASE_SPREADSHEET_ID: options.configuredTestDatabase ? TARGET_ID : ''
  };
  const properties = {
    getProperty(key) { return props[key] || ''; },
    deleteProperty(key) { if (key === 'PM_INITIAL_ADMIN_NAMES_JSON' && failDeleteNamesOnce) { failDeleteNamesOnce = false; throw new Error('simulated property deletion failure'); } delete props[key]; },
    setProperty(key, value) { props[key] = value; }
  };
  const roleRecord = {
    Permission_ID: 'PRM-0001', Role_Name: 'Administrator', Module_Name: 'Portfolio',
    Can_View: true, Can_Create: true, Can_Edit: true, Can_Delete: true,
    Can_Approve: true, Can_Import: true, Can_Export: true
  };
  const manifest = JSON.parse(JSON.stringify(sourceManifest));
  const sheets = {};
  manifest.tables.forEach(table => {
    let rows = [table.headers];
    if (table.tableKey === 'ROLE_PERMISSIONS') {
      rows.push(table.headers.map(header => roleRecord[header] ?? ''));
    }
    if (options.projectHasData && table.tableKey === 'PROJECTS') {
      rows.push(table.headers.map(header => ({
        Project_ID: 'PRJ-001',
        Project_Name: 'Existing project',
        Project_Title: 'Existing project'
      }[header] ?? '')));
    }
    sheets[table.sheetName] = makeSheet(table.sheetName, rows);
  });
  const users = sheets.Users;
  const permissions = sheets.Role_Permissions;
  const credentials = sheets.Auth_Credentials;
  const sessions = sheets.Auth_Sessions;
  const audit = sheets.Audit_Logs;
  const projects = sheets.Projects;
  const database = {
    getId: () => TARGET_ID,
    getName: () => options.databaseName || 'PMS_VRY_FRESH_DB_20261209_120000',
    getSheets: () => Object.values(sheets),
    getSheetByName: name => sheets[name] || null
  };
  let trustedEmails = ['existing-admin@example.test'];
  let failAllowlistOnce = options.failAllowlistOnce === true;
  let failDeleteNamesOnce = options.failDeleteNamesOnce === true;
  let openCalls = 0;
  let lockReleased = false;
  const context = {
    PMS_DATABASE_SCHEMA_MANIFEST_: manifest,
    PropertiesService: { getScriptProperties: () => properties },
    Session: {
      getActiveUser: () => ({ getEmail: () => options.activeEmail === undefined ? 'owner@example.test' : options.activeEmail }),
      getEffectiveUser: () => ({ getEmail: () => options.effectiveEmail || 'owner@example.test' })
    },
    LockService: {
      getScriptLock: () => ({
        hasLock: () => false,
        waitLock: () => {},
        releaseLock: () => { lockReleased = true; }
      })
    },
    SpreadsheetApp: { openById: id => { openCalls++; assert.equal(id, TARGET_ID); return database; } },
    DriveApp: { getFileById: id => ({ getOwner: () => ({ getEmail: () => 'owner@example.test' }) }) },
    validateFreshDatabaseManifest_: supplied => {
      if (options.manifestRejected) throw new Error('Fresh database initialization is blocked: the canonical schema manifest is not authoritative.');
      return supplied;
    },
    buildFreshDatabaseRolePermissionRecords_: () => [roleRecord],
    getTrustedAdminEmails_: () => trustedEmails.slice(),
    setTrustedAdminEmails_: emails => {
      trustedEmails = emails.slice();
      if (failAllowlistOnce) { failAllowlistOnce = false; throw new Error('simulated allowlist write failure'); }
      return trustedEmails;
    }
  };
  vm.runInNewContext(source, context);
  return { context, props, users, permissions, audit, projects, getTrusted: () => trustedEmails.slice(), openCalls: () => openCalls, lockReleased: () => lockReleased };
}


test('first Administrator bootstrap accepts optional display names and validates supplied mappings', () => {
  const missingProperty = createContext();
  delete missingProperty.props.PM_INITIAL_ADMIN_NAMES_JSON;
  const result = missingProperty.context.initializeFirstAdministratorForSpreadsheet_(
    TARGET_ID, missingProperty.context.PMS_DATABASE_SCHEMA_MANIFEST_
  );
  assert.equal(result.success, true);
  assert.equal(missingProperty.openCalls(), 1);
  const user = missingProperty.users.getRange(2, 1, 1, USERS.length).getValues()[0];
  assert.equal(user[USERS.indexOf('Full_Name')], 'admin@example.test',
    'missing optional display name must safely fall back to the normalized email');

  const missingName = createContext();
  missingName.props.PM_INITIAL_ADMIN_NAMES_JSON = '{}';
  assert.throws(
    () => missingName.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, missingName.context.PMS_DATABASE_SCHEMA_MANIFEST_),
    /must contain exactly one non-empty display name/i
  );
  assert.equal(missingName.openCalls(), 0);
});

test('first Administrator bootstrap normalizes mixed-case display-name mapping keys', () => {
  const fixture = createContext();
  fixture.props.PM_INITIAL_ADMIN_NAMES_JSON = JSON.stringify({ 'Admin@Example.test': 'Test Administrator' });
  const result = fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_);
  assert.equal(result.success, true);
  const user = fixture.users.getRange(2, 1, 1, USERS.length).getValues()[0];
  assert.equal(user[USERS.indexOf('Full_Name')], 'Test Administrator');
});

test('first Administrator bootstrap refuses a non-authoritative schema before opening a spreadsheet', () => {
  const fixture = createContext({ manifestRejected: true });
  assert.throws(() => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_), /manifest is not authoritative/i);
  assert.equal(fixture.openCalls(), 0);
});

test('first Administrator bootstrap requires the active and effective identity to match the configured owner', () => {
  const fixture = createContext({ activeEmail: 'other@example.test' });
  assert.throws(() => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_), /verified deploying owner/i);
  assert.equal(fixture.openCalls(), 0);
});

test('first Administrator bootstrap accepts a hidden active-user email when effective owner and Drive owner are verified', () => {
  const fixture = createContext({ activeEmail: '' });
  const result = fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_);
  assert.equal(result.success, true);
  assert.equal(result.administratorCount, 1);
  assert.equal(fixture.users.getLastRow(), 2);
});

test('first Administrator bootstrap creates and verifies owner-approved rows without credentials or database rebinding', () => {
  const fixture = createContext();
  const result = fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_);
  assert.equal(result.success, true);
  assert.equal(result.administratorCount, 1);
  assert.deepEqual(Array.from(result.userIds), ['USR-001']);
  assert.equal(result.credentialsCreated, 0);
  assert.equal(result.databaseBindingChanged, false);
  assert.equal(fixture.users.getLastRow(), 2);
  const user = fixture.users.getRange(2, 1, 1, USERS.length).getValues()[0];
  assert.equal(user[USERS.indexOf('Email')], 'admin@example.test');
  assert.equal(user[USERS.indexOf('Full_Name')], 'Test Administrator');
  assert.equal(user[USERS.indexOf('Role_Name')], 'Administrator');
  assert.equal(user[USERS.indexOf('Role_ID')], 'Administrator');
  assert.equal(user[USERS.indexOf('Is_Active')], 'TRUE');
  assert.equal(fixture.audit.getLastRow(), 2);
  assert.equal(fixture.audit.getRange(2, 1, 1, AUDIT.length).getValues()[0][AUDIT.indexOf('Action')], 'FRESH_DATABASE_FIRST_ADMIN_BOOTSTRAP');
  assert.deepEqual(fixture.getTrusted().sort(), ['admin@example.test','existing-admin@example.test'].sort());
  assert.equal(fixture.props.PM_INITIAL_ADMIN_EMAILS, undefined);
  assert.equal(fixture.props.PM_INITIAL_ADMIN_NAMES_JSON, undefined);
  assert.equal(fixture.props.PM_DATABASE_SPREADSHEET_ID, 'different-existing-database-id');
  assert.equal(fixture.lockReleased(), true);
});

test('first Administrator bootstrap compensates rows and restores allowlist after a partial allowlist write failure', () => {
  const fixture = createContext({ failAllowlistOnce: true });
  assert.throws(() => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_), /simulated allowlist write failure/i);
  assert.equal(fixture.users.getLastRow(), 1, 'inserted Users row must be rolled back');
  assert.equal(fixture.audit.getLastRow(), 1, 'inserted audit row must be rolled back');
  assert.deepEqual(fixture.getTrusted(), ['existing-admin@example.test']);
  assert.ok(fixture.props.PM_INITIAL_ADMIN_EMAILS, 'one-time bootstrap property must remain for a safe retry');
  assert.equal(fixture.lockReleased(), true);
});

test('first Administrator bootstrap refuses a target that is not a guarded fresh database', () => {
  const fixture = createContext();
  fixture.context.SpreadsheetApp.openById = () => ({
    getId: () => TARGET_ID,
    getName: () => 'Production Database',
    getSheetByName: name => ({ Users: fixture.users, Role_Permissions: fixture.permissions, Audit_Logs: fixture.audit })[name]
  });
  assert.throws(() => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_), /guarded fresh database or the explicitly configured TEST database/i);
  assert.equal(fixture.users.getLastRow(), 1);
});

test('first Administrator bootstrap restores the one-time properties if final property cleanup fails', () => {
  const fixture = createContext({ failDeleteNamesOnce: true });
  assert.throws(() => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_), /simulated property deletion failure/i);
  assert.equal(fixture.users.getLastRow(), 1, 'Users row must be rolled back');
  assert.equal(fixture.audit.getLastRow(), 1, 'audit row must be rolled back');
  assert.ok(fixture.props.PM_INITIAL_ADMIN_EMAILS, 'email bootstrap property must be restored');
  assert.ok(fixture.props.PM_INITIAL_ADMIN_NAMES_JSON, 'name bootstrap property must remain available');
  assert.deepEqual(fixture.getTrusted(), ['existing-admin@example.test']);
});

test('configured TEST database bootstrap accepts the explicit TEST target without requiring a generated filename', () => {
  const fixture = createContext({ configuredTestDatabase: true, databaseName: 'PMS-VRY Integration Test Database' });
  const result = fixture.context.initializeConfiguredTestAdministrator();
  assert.equal(result.success, true);
  assert.equal(result.databaseBindingChanged, false);
  assert.equal(result.administratorCount, 1);
  assert.equal(fixture.users.getLastRow(), 2);
});

test('first Administrator bootstrap refuses populated operational tabs even when identity tabs are blank', () => {
  const fixture = createContext({ projectHasData: true });
  assert.throws(
    () => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_),
    /Projects is not empty/i
  );
  assert.equal(fixture.users.getLastRow(), 1);
  assert.equal(fixture.audit.getLastRow(), 1);
  assert.deepEqual(fixture.getTrusted(), ['existing-admin@example.test']);
});

test('first Administrator bootstrap refuses missing or unexpected spreadsheet tabs', () => {
  const fixture = createContext();
  fixture.context.SpreadsheetApp.openById = () => ({
    getId: () => TARGET_ID,
    getName: () => 'PMS_VRY_FRESH_DB_20261209_120000',
    getSheets: () => [fixture.users, fixture.permissions, fixture.audit],
    getSheetByName: name => ({ Users: fixture.users, Role_Permissions: fixture.permissions, Audit_Logs: fixture.audit }[name] || null)
  });
  assert.throws(
    () => fixture.context.initializeFirstAdministratorForSpreadsheet_(TARGET_ID, fixture.context.PMS_DATABASE_SCHEMA_MANIFEST_),
    /tab inventory does not exactly match/i
  );
  assert.equal(fixture.users.getLastRow(), 1);
});

