'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const sourceRoot = path.join(__dirname, '..', 'SOURCE_CODE');
const schemaSource = fs.readFileSync(path.join(sourceRoot, 'DatabaseSchema.gs'), 'utf8');
const manifestSource = fs.readFileSync(path.join(sourceRoot, 'MultiDatabaseManifest.gs'), 'utf8');
const contextSource = fs.readFileSync(path.join(sourceRoot, 'MultiDatabaseContext.gs'), 'utf8');

const CENTRAL_ID = 'CENTRAL_1234567890abcdefghijklmnop';
const PROJECT_ID = 'PRJ-001';
const PROJECT_SPREADSHEET_ID = 'PROJECT_1234567890abcdefghijklmnop';

function mockSpreadsheetFromManifest(manifest, id, options) {
  const specs = manifest.tabs.map(tab => ({
    name: tab.name,
    headers: tab.headers.slice()
  }));
  if (options && options.extraTab) specs.push({ name: options.extraTab, headers: ['Unexpected_ID'] });
  if (options && options.badHeader) {
    const target = specs.find(tab => tab.name === options.badHeader.tab);
    target.headers[options.badHeader.index] = options.badHeader.value;
  }
  const sheets = specs.map(spec => ({
    getName: () => spec.name,
    getLastColumn: () => spec.headers.length,
    getRange: () => ({ getDisplayValues: () => [spec.headers.slice()] })
  }));
  return {
    getId: () => id,
    getSheets: () => sheets,
    getSheetByName: name => {
      const sheet = sheets.find(item => item.getName() === name);
      return sheet || null;
    }
  };
}

function loadContextSandbox(options) {
  const opts = options || {};
  let configuredId = Object.prototype.hasOwnProperty.call(opts, 'configuredId')
    ? opts.configuredId
    : CENTRAL_ID;
  let centralSpreadsheet = opts.centralSpreadsheet || null;
  const openCalls = [];
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value, _charset) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      }
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: name => name === 'PMS_CENTRAL_SPREADSHEET_ID' ? configuredId : null
      })
    },
    SpreadsheetApp: {
      openById: id => {
        openCalls.push(id);
        if (opts.openError) throw new Error('simulated inaccessible central database');
        return centralSpreadsheet;
      }
    }
  };
  vm.createContext(sandbox);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  new vm.Script(manifestSource, { filename: 'MultiDatabaseManifest.gs' }).runInContext(sandbox);
  if (!centralSpreadsheet) {
    centralSpreadsheet = mockSpreadsheetFromManifest(
      sandbox.getPmsDatabaseRoleManifest_('CENTRAL'), CENTRAL_ID, opts.centralSchemaOptions
    );
    sandbox.SpreadsheetApp.openById = id => {
      openCalls.push(id);
      if (opts.openError) throw new Error('simulated inaccessible central database');
      return centralSpreadsheet;
    };
  }
  new vm.Script(contextSource, { filename: 'MultiDatabaseContext.gs' }).runInContext(sandbox);
  return { sandbox, openCalls, centralSpreadsheet };
}

function buildValidProjectDescriptor(sandbox, centralContext, overrides) {
  const manifest = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const spreadsheet = mockSpreadsheetFromManifest(manifest, PROJECT_SPREADSHEET_ID);
  const operationId = 'OP-PROVISION-001';
  const registry = {
    Project_ID: PROJECT_ID,
    Project_Database_ID: 'PDB-001',
    Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
    Lifecycle_State: 'ACTIVE',
    Schema_Family: 'V9',
    Schema_Contract_Version: 'PMS_PROJECT_V2',
    Schema_Manifest_Hash: manifest.manifestHash,
    Verification_Status: 'VERIFIED',
    Last_Verified_At: '2026-12-26T12:00:00.000Z',
    Provisioning_Operation_ID: operationId,
    Last_Operation_ID: operationId,
    Last_Operation_Status: 'SUCCEEDED'
  };
  const metadata = {
    Project_ID: PROJECT_ID,
    Project_Database_ID: 'PDB-001',
    Schema_Family: 'V9',
    Schema_Contract_Version: 'PMS_PROJECT_V2',
    Schema_Manifest_Hash: manifest.manifestHash
  };
  const journal = {
    Operation_ID: operationId,
    Project_ID: PROJECT_ID,
    Project_Database_ID: 'PDB-001',
    Spreadsheet_ID: PROJECT_SPREADSHEET_ID,
    Step_Name: 'PROVISIONING_SUCCEEDED'
  };
  const authorization = Object.assign({
    authenticated: true,
    permissionGranted: true,
    projectId: PROJECT_ID,
    moduleName: 'WBS_Schedule',
    action: 'view'
  }, overrides && overrides.authorization || {});
  const descriptor = {
    centralContext,
    projectId: PROJECT_ID,
    authorizationEvidence: sandbox.createPmsProjectAuthorizationEvidence_(authorization),
    registryRecord: registry,
    metadataRecord: metadata,
    terminalProvisioningJournalEntry: journal,
    spreadsheet
  };
  if (overrides) {
    if (overrides.registry) Object.assign(descriptor.registryRecord, overrides.registry);
    if (overrides.metadata) Object.assign(descriptor.metadataRecord, overrides.metadata);
    if (overrides.journal) Object.assign(descriptor.terminalProvisioningJournalEntry, overrides.journal);
    if (overrides.spreadsheet) descriptor.spreadsheet = overrides.spreadsheet;
  }
  return descriptor;
}

test('missing CENTRAL configuration blocks before openById and has no active-workbook fallback', () => {
  const { sandbox, openCalls } = loadContextSandbox({ configuredId: '' });
  assert.throws(() => sandbox.resolveCentralDatabaseContext_(), /CENTRAL_CONFIG_INVALID/);
  assert.equal(openCalls.length, 0);
  assert.doesNotMatch(contextSource, /getActiveSpreadsheet\s*\(/);
});

test('malformed CENTRAL ID and inaccessible CENTRAL workbook fail closed', () => {
  const malformed = loadContextSandbox({ configuredId: 'https://docs.google.com/spreadsheets/d/not-an-id' });
  assert.throws(() => malformed.sandbox.resolveCentralDatabaseContext_(), /CENTRAL_CONFIG_INVALID/);
  assert.equal(malformed.openCalls.length, 0);

  const inaccessible = loadContextSandbox({ openError: true });
  assert.throws(() => inaccessible.sandbox.resolveCentralDatabaseContext_(), /CENTRAL_DATABASE_UNAVAILABLE/);
  assert.deepEqual(inaccessible.openCalls, [CENTRAL_ID]);
});

test('CENTRAL resolver opens only the trusted configured ID and validates the exact role manifest', () => {
  const { sandbox, openCalls } = loadContextSandbox();
  const context = sandbox.resolveCentralDatabaseContext_();
  assert.deepEqual(openCalls, [CENTRAL_ID]);
  assert.equal(context.kind, 'CENTRAL');
  assert.equal(context.databaseId, CENTRAL_ID);
  assert.equal(context.contractVersion, 'PMS_CENTRAL_V2');
  assert.equal(context.schemaFamily, 'V9');
  assert.equal(context.manifestHash, 'e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7');
  assert.equal(Object.isFrozen(context), true);
  assert.equal(JSON.stringify(context), '{}');
  assert.equal(sandbox.assertPmsDatabaseContext_(context, 'CENTRAL'), context);
});

test('CENTRAL physical schema mismatch and extra tabs prevent context creation', () => {
  const badHeader = loadContextSandbox({
    centralSchemaOptions: { badHeader: { tab: 'Projects', index: 0, value: 'Wrong_ID' } }
  });
  assert.throws(() => badHeader.sandbox.resolveCentralDatabaseContext_(), /DATABASE_ROLE_HEADER_ORDER_OR_VALUE_MISMATCH:Projects/);

  const extraTab = loadContextSandbox({ centralSchemaOptions: { extraTab: 'Unexpected_Tab' } });
  assert.throws(() => extraTab.sandbox.resolveCentralDatabaseContext_(), /DATABASE_ROLE_TAB_ORDER_OR_MEMBERSHIP_MISMATCH/);
});

test('context guard rejects caller-created objects and wrong role use', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();
  assert.throws(() => sandbox.assertPmsDatabaseContext_({ kind: 'CENTRAL', spreadsheetId: CENTRAL_ID }, 'CENTRAL'), /DATABASE_CONTEXT_UNTRUSTED/);
  assert.throws(() => sandbox.assertPmsDatabaseContext_(central, 'PROJECT'), /DATABASE_CONTEXT_ROLE_MISMATCH/);
});

test('PROJECT factory accepts only matching ACTIVE, VERIFIED, journal-backed server resolution evidence', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();
  const descriptor = buildValidProjectDescriptor(sandbox, central);
  const project = sandbox.createPmsProjectDatabaseContext_(descriptor);
  assert.equal(project.kind, 'PROJECT');
  assert.equal(project.projectId, PROJECT_ID);
  assert.equal(project.projectDatabaseId, 'PDB-001');
  assert.equal(project.spreadsheetId, PROJECT_SPREADSHEET_ID);
  assert.equal(project.contractVersion, 'PMS_PROJECT_V2');
  assert.equal(project.registryState, 'ACTIVE');
  assert.equal(project.verificationStatus, 'VERIFIED');
  assert.equal(project.operationId, 'OP-PROVISION-001');
  assert.equal(Object.isFrozen(project), true);
  assert.equal(JSON.stringify(project), '{}');
  assert.equal(sandbox.assertPmsDatabaseContext_(project, 'PROJECT'), project);
});


test('PROJECT factory rejects plain caller-created authorization evidence', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();
  const descriptor = buildValidProjectDescriptor(sandbox, central);
  descriptor.authorizationEvidence = {
    authenticated: true,
    permissionGranted: true,
    projectId: PROJECT_ID,
    moduleName: 'WBS_Schedule',
    action: 'view'
  };
  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(descriptor), /PROJECT_AUTHORIZATION_EVIDENCE_UNTRUSTED/);
});

test('PROJECT factory rejects missing authorization, non-ACTIVE registry and incomplete journal evidence', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { authorization: { permissionGranted: false } })
  ), /PROJECT_AUTHORIZATION_EVIDENCE_REQUIRED/);

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { registry: { Last_Operation_Status: 'ACTIVATING' } })
  ), /PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE/);

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { journal: { Step_Name: 'REGISTRY_ACTIVATED' } })
  ), /PROJECT_PROVISIONING_JOURNAL_MISMATCH/);
});

test('PROJECT factory rejects registry/metadata/schema/spreadsheet identity disagreement', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { metadata: { Project_Database_ID: 'PDB-OTHER' } })
  ), /PROJECT_METADATA_BINDING_MISMATCH/);

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { registry: { Schema_Manifest_Hash: 'wrong' } })
  ), /PROJECT_REGISTRY_MANIFEST_MISMATCH/);

  const wrongSpreadsheet = mockSpreadsheetFromManifest(sandbox.getPmsDatabaseRoleManifest_('PROJECT'), 'OTHER_SPREADSHEET_ID_1234567890');
  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { spreadsheet: wrongSpreadsheet })
  ), /PROJECT_SPREADSHEET_IDENTITY_MISMATCH/);
});


test('PROJECT active binding permits later successful operations while preserving the original provisioning operation', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();
  const descriptor = buildValidProjectDescriptor(sandbox, central, {
    registry: { Last_Operation_ID: 'OP-LATER-002', Last_Operation_Status: 'SUCCEEDED' }
  });
  const context = sandbox.createPmsProjectDatabaseContext_(descriptor);
  assert.equal(context.operationId, 'OP-PROVISION-001');
});

test('PROJECT context factory does not accept unresolved timestamps or mismatched project authorization scope', () => {
  const { sandbox } = loadContextSandbox();
  const central = sandbox.resolveCentralDatabaseContext_();

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { registry: { Last_Verified_At: '' } })
  ), /PROJECT_VERIFICATION_TIMESTAMP_INVALID/);

  assert.throws(() => sandbox.createPmsProjectDatabaseContext_(
    buildValidProjectDescriptor(sandbox, central, { authorization: { projectId: 'PRJ-OTHER' } })
  ), /PROJECT_AUTHORIZATION_EVIDENCE_REQUIRED/);
});
