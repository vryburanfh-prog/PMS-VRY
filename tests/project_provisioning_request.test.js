'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProjectProvisioningRequest.gs'), 'utf8');

function loadRequestContract() {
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
  new vm.Script(source, { filename: 'ProjectProvisioningRequest.gs' }).runInContext(sandbox);
  return sandbox;
}

const BASE = {
  Project_Name: '  Coastal Fiber Upgrade  ',
  Client: '  Example Telecom  ',
  Project_Manager: 'PM Example',
  Contract_Value: '125000.00',
  Approved_Budget: 100000,
  Contract_Start_Date: '2027-01-05',
  Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT'
};

test('normalizes required names, strings, numeric values and approved defaults', () => {
  const api = loadRequestContract();
  const value = api.normalizePmsProjectProvisioningRequest_(BASE);
  assert.equal(value.Project_Name, 'Coastal Fiber Upgrade');
  assert.equal(value.Client, 'Example Telecom');
  assert.equal(value.Contract_Value, 125000);
  assert.equal(value.Approved_Budget, 100000);
  assert.equal(value.Project_Category, 'General');
  assert.equal(value.Currency, 'USD');
  assert.equal(value.Progress_Method, 'Approved Activity Weights');
  assert.equal(value.Rollup_Weight_Basis, 'TECHNICAL_WBS_WEIGHT');
  assert.equal(value.WBS_Hierarchy_Depth, 2);
  assert.equal(value.Project_Status, 'Planning');
  assert.equal(value.Priority, 'Medium');
});

test('canonical JSON and fingerprint are independent of payload property order', () => {
  const api = loadRequestContract();
  const reversed = Object.fromEntries(Object.entries(BASE).reverse());
  assert.equal(api.canonicalizePmsProjectProvisioningRequest_(BASE), api.canonicalizePmsProjectProvisioningRequest_(reversed));
  assert.equal(api.fingerprintPmsProjectProvisioningRequest_(BASE), api.fingerprintPmsProjectProvisioningRequest_(reversed));
});

test('transport Request_Key does not change the business fingerprint', () => {
  const api = loadRequestContract();
  assert.equal(api.fingerprintPmsProjectProvisioningRequest_(BASE),
    api.fingerprintPmsProjectProvisioningRequest_(Object.assign({}, BASE, { Request_Key: 'request-001' })));
});

test('Unicode strings normalize to NFC before fingerprinting', () => {
  const api = loadRequestContract();
  const composed = Object.assign({}, BASE, { Project_Name: 'Café Project' });
  const decomposed = Object.assign({}, BASE, { Project_Name: 'Cafe\u0301 Project' });
  assert.equal(api.fingerprintPmsProjectProvisioningRequest_(composed),
    api.fingerprintPmsProjectProvisioningRequest_(decomposed));
});

test('server-generated identity and storage identifiers are rejected', () => {
  const api = loadRequestContract();
  for (const field of ['Project_ID', 'Project_Database_ID', 'Spreadsheet_ID']) {
    assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { [field]: 'CLIENT-VALUE' })),
      new RegExp('PROJECT_REQUEST_CLIENT_ID_FORBIDDEN:' + field));
  }
});

test('unknown and derived progress fields are rejected', () => {
  const api = loadRequestContract();
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Unexpected: 'x' })),
    /PROJECT_REQUEST_FIELD_NOT_ALLOWED:Unexpected/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Overall_Actual_Progress: 50 })),
    /PROJECT_REQUEST_FIELD_NOT_ALLOWED:Overall_Actual_Progress/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Project_Health: 'Critical' })),
    /PROJECT_REQUEST_FIELD_NOT_ALLOWED:Project_Health/);
});

test('required fields, enum values, numeric bounds, dates and WBS depth fail closed', () => {
  const api = loadRequestContract();
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_({ Client: 'Client' }), /PROJECT_REQUEST_FIELD_REQUIRED:Project_Name/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Project_Name: 123 })), /PROJECT_REQUEST_FIELD_TYPE_INVALID:Project_Name/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Contract_Value: true })), /PROJECT_REQUEST_FIELD_TYPE_INVALID:Contract_Value/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Approved_Budget: {} })), /PROJECT_REQUEST_FIELD_TYPE_INVALID:Approved_Budget/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Contract_Value: -1 })),
    /PROJECT_REQUEST_NUMBER_INVALID:Contract_Value/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Approved_Budget: 'NaN' })),
    /PROJECT_REQUEST_NUMBER_INVALID:Approved_Budget/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Contract_Start_Date: '2027-02-30' })),
    /PROJECT_REQUEST_DATE_INVALID:Contract_Start_Date/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { WBS_Hierarchy_Depth: 4 })),
    /PROJECT_REQUEST_WBS_DEPTH_INVALID/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Project_Status: 'Archived' })),
    /PROJECT_REQUEST_STATUS_INVALID/);
  assert.throws(() => api.normalizePmsProjectProvisioningRequest_(Object.assign({}, BASE, { Rollup_Weight_Basis: 'OTHER' })),
    /PROJECT_REQUEST_ROLLUP_BASIS_INVALID/);
});

test('fingerprint is lowercase SHA-256 of versioned canonical UTF-8 JSON', () => {
  const api = loadRequestContract();
  const canonical = api.canonicalizePmsProjectProvisioningRequest_(BASE);
  const expected = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
  assert.equal(expected, 'b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286');
  assert.equal(api.fingerprintPmsProjectProvisioningRequest_(BASE), expected);
  assert.match(api.fingerprintPmsProjectProvisioningRequest_(BASE), /^[0-9a-f]{64}$/);
});
