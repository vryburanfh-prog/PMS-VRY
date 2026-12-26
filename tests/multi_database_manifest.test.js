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

function loadManifestSandbox() {
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value, _charset) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      }
    }
  };
  vm.createContext(sandbox);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  new vm.Script(manifestSource, { filename: 'MultiDatabaseManifest.gs' }).runInContext(sandbox);
  return sandbox;
}

test('V2 CENTRAL and PROJECT manifests reproduce accepted tab/header totals and SHA-256 values', () => {
  const sandbox = loadManifestSandbox();
  const central = sandbox.getPmsDatabaseRoleManifest_('CENTRAL');
  const project = sandbox.getPmsDatabaseRoleManifest_('PROJECT');

  assert.equal(central.schemaFamily, 'V9');
  assert.equal(central.contractVersion, 'PMS_CENTRAL_V2');
  assert.equal(central.tabCount, 15);
  assert.equal(central.headerCount, 222);
  assert.equal(central.manifestHash, 'e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7');

  assert.equal(project.schemaFamily, 'V9');
  assert.equal(project.contractVersion, 'PMS_PROJECT_V2');
  assert.equal(project.tabCount, 21);
  assert.equal(project.headerCount, 373);
  assert.equal(project.manifestHash, '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51');

  assert.equal(sandbox.validatePmsDatabaseRoleManifest_(central).valid, true);
  assert.equal(sandbox.validatePmsDatabaseRoleManifest_(project).valid, true);
});

test('target manifests exclude retired Client Presentation tables but preserve the separate Client role concept', () => {
  const sandbox = loadManifestSandbox();
  const central = sandbox.getPmsDatabaseRoleManifest_('CENTRAL');
  const project = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const targetNames = central.tabs.concat(project.tabs).map(tab => tab.name);

  assert.equal(targetNames.includes('Client_Presentations'), false);
  assert.equal(targetNames.includes('Client_Presentation_Publications'), false);
  assert.equal(targetNames.includes('Users'), true);
  assert.equal(targetNames.includes('Role_Permissions'), true);
  assert.equal(targetNames.includes('Project_Assignments'), true);
});

test('PROJECT keeps its project-local 14-field PMO_Snapshots contract, not the CENTRAL provenance extension', () => {
  const sandbox = loadManifestSandbox();
  const central = sandbox.getPmsDatabaseRoleManifest_('CENTRAL');
  const project = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const centralSnapshots = central.tabs.find(tab => tab.name === 'PMO_Snapshots');
  const projectSnapshots = project.tabs.find(tab => tab.name === 'PMO_Snapshots');

  assert.equal(centralSnapshots.headers.length, 18);
  assert.equal(projectSnapshots.headers.length, 14);
  assert.deepEqual(Array.from(projectSnapshots.headers.slice(-2)), ['Notes', 'Request_Key']);
});

test('manifest builders return independent defensive copies', () => {
  const sandbox = loadManifestSandbox();
  const first = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  first.tabs[0].headers[0] = 'CORRUPTED';
  first.tabs.pop();

  const second = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  assert.equal(second.tabs[0].headers[0], 'Escalation_ID');
  assert.equal(second.tabCount, 21);
  assert.equal(second.manifestHash, '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51');
});

test('role hash changes when role contract, tab order or an ordered header changes', () => {
  const sandbox = loadManifestSandbox();
  const manifest = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const baselineHash = manifest.manifestHash;

  const versionChanged = Object.assign({}, manifest, { contractVersion: 'PMS_PROJECT_V3' });
  assert.notEqual(sandbox.computePmsDatabaseRoleManifestHash_(versionChanged), baselineHash);

  const orderChanged = Object.assign({}, manifest, {
    tabs: manifest.tabs.slice().reverse()
  });
  assert.notEqual(sandbox.computePmsDatabaseRoleManifestHash_(orderChanged), baselineHash);

  const headerChanged = Object.assign({}, manifest, {
    tabs: manifest.tabs.map((tab, index) => index === 0
      ? Object.assign({}, tab, { headers: ['Changed_Header'].concat(tab.headers.slice(1)) })
      : tab)
  });
  assert.notEqual(sandbox.computePmsDatabaseRoleManifestHash_(headerChanged), baselineHash);
});

test('manifest validation rejects retired tabs, optional role tabs, duplicate headers and changed hashes', () => {
  const sandbox = loadManifestSandbox();
  const valid = sandbox.getPmsDatabaseRoleManifest_('PROJECT');
  const invalid = Object.assign({}, valid, {
    tabs: valid.tabs.map((tab, index) => index === 0
      ? Object.assign({}, tab, {
          headers: tab.headers.concat(tab.headers[0]),
          required: false
        })
      : Object.assign({}, tab))
  });
  invalid.tabs.push({ name: 'Client_Presentations', headers: ['Deck_ID'], required: true });

  const result = sandbox.validatePmsDatabaseRoleManifest_(invalid);
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('RETIRED_TAB_PRESENT:Client_Presentations'));
  assert.ok(result.errors.includes('ROLE_TAB_ORDER_OR_MEMBERSHIP_MISMATCH'));
  assert.ok(result.errors.some(error => error.startsWith('DUPLICATE_HEADER:')));
  assert.ok(result.errors.some(error => error.startsWith('ROLE_TAB_NOT_REQUIRED:')));
  assert.ok(result.errors.includes('ROLE_MANIFEST_HASH_MISMATCH'));
});

test('builder fails closed for unknown roles, source schema drift and missing owned source tabs', () => {
  const sandbox = loadManifestSandbox();
  assert.throws(() => sandbox.getPmsDatabaseRoleManifest_('UNKNOWN'), /UNSUPPORTED_DATABASE_ROLE/);

  sandbox.getPMSDatabaseSchema_ = () => ({ version: 7, tabs: [] });
  assert.throws(() => sandbox.getPmsDatabaseRoleManifest_('CENTRAL'), /V8_SOURCE_SCHEMA_REQUIRED/);

  sandbox.getPMSDatabaseSchema_ = () => ({
    version: 8,
    tabs: [{ name: 'Users', headers: ['User_ID'], required: true }]
  });
  assert.throws(() => sandbox.getPmsDatabaseRoleManifest_('CENTRAL'), /V8_SOURCE_TAB_MISSING:Projects/);
});
