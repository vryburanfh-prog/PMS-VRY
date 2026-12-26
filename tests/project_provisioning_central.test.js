'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const sourceRoot = path.join(__dirname, '..', 'SOURCE_CODE');
const requestSource = fs.readFileSync(path.join(sourceRoot, 'ProjectProvisioningRequest.gs'), 'utf8');
const centralSource = fs.readFileSync(path.join(sourceRoot, 'ProjectProvisioningCentral.gs'), 'utf8');

const HEADERS = {
  Projects: ['Project_ID','Project_Name','Client','Project_Description','Project_Category','Project_Manager','Project_Team','Project_Location','Contract_Value','Approved_Budget','Currency','Contract_Start_Date','Contract_Completion_Date','Actual_Start_Date','Forecast_Completion_Date','Actual_Completion_Date','Progress_Method','Overall_Planned_Progress','Overall_Actual_Progress','Project_Status','Project_Health','Priority','Is_Archived','Remarks','Created_At','Updated_At','WBS_Hierarchy_Depth','Rollup_Weight_Basis','Summary_Source_Database_ID','Summary_As_Of','Summary_Source_Watermark','Summary_Completeness_Status','Summary_Calculation_Version'],
  Project_Assignments: ['Assignment_ID','Project_ID','User_Email','Project_Role','Assigned_At','Is_Active','User_ID','Assigned_Role','Assignment_Status','Assigned_By','Assignment_Date','Last_Updated'],
  Project_Database_Registry: ['Project_ID','Project_Database_ID','Spreadsheet_ID','Lifecycle_State','Schema_Family','Schema_Contract_Version','Schema_Manifest_Hash','Verification_Status','Last_Verified_At','Provisioning_Operation_ID','Last_Operation_ID','Last_Operation_Status','Created_At','Created_By','Updated_At','Updated_By','Suspended_Reason','Archived_At'],
  Database_Operation_Journal: ['Journal_Entry_ID','Operation_ID','Step_Sequence','Request_Key','Request_Fingerprint','Operation_Type','Project_ID','Project_Database_ID','Spreadsheet_ID','Step_Name','Step_Status','Attempt_Number','Actor_User_ID','Actor_Email','Started_At','Completed_At','Correlation_ID','Result_Code','Error_Code','Error_Message_Redacted','Evidence_Reference','Reconciliation_Status','Reconciled_By','Reconciled_At']
};

function projectManifestHashForTest_() { return '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51'; }

const BASE = {
  Project_Name: 'Coastal Fiber Upgrade',
  Client: 'Example Telecom',
  Project_Manager: 'PM Example',
  Contract_Value: '125000.00',
  Approved_Budget: 100000,
  Contract_Start_Date: '2027-01-05',
  Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT',
  Request_Key: 'request-2026-0001'
};
const USER = {
  authenticated: true, isAdmin: false, role: 'Project Manager',
  email: 'creator@example.com',
  permissions: { Projects: { create: true } },
  user: { userId: 'USR-001', email: 'creator@example.com', roleName: 'Project Manager' }
};

function createSheet(headers, options, name) {
  const rows = [headers.slice()];
  return {
    getLastColumn: () => headers.length,
    getLastRow: () => rows.length,
    getRange(row, column, numRows, numColumns) {
      return {
        getDisplayValues: () => rows.slice(row - 1, row - 1 + numRows)
          .map(line => line.slice(column - 1, column - 1 + numColumns)
            .map(value => value == null ? '' : String(value))),
        getValues: () => rows.slice(row - 1, row - 1 + numRows)
          .map(line => line.slice(column - 1, column - 1 + numColumns)),
        setValues(values) {
          if (options.failOnTable === name) throw new Error('SIMULATED_WRITE_FAILURE:' + name);
          values.forEach((line, offset) => {
            const next = line.slice();
            if (options.corruptOnTable === name && next.length > 1) next[1] = 'CORRUPTED';
            rows[row - 1 + offset] = next;
          });
        }
      };
    },
    _rows: rows
  };
}

function loadHarness(options = {}) {
  let uuid = 0, locked = false;
  const flushes = { count: 0 };
  const manifest = {
    schemaFamily: 'V9', databaseRole: 'CENTRAL',
    contractVersion: 'PMS_CENTRAL_V2',
    manifestHash: 'e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7',
    tabs: Object.keys(HEADERS).map(name => ({ name, headers: HEADERS[name].slice(), required: true }))
  };
  const projectManifest = {
    schemaFamily: 'V9', databaseRole: 'PROJECT',
    contractVersion: 'PMS_PROJECT_V2',
    manifestHash: '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51',
    tabs: []
  };
  const sheets = new Map();
  Object.keys(HEADERS).forEach(name => {
    const headers = HEADERS[name].slice();
    if (options.badHeader === name) headers[0] = 'BROKEN_HEADER';
    sheets.set(name, createSheet(headers, options, name));
  });
  const centralContext = { kind: 'CENTRAL', spreadsheet: { getSheetByName: name => sheets.get(name) || null }, spreadsheetId: 'CENTRAL_TEST_ID' };
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      },
      getUuid() { uuid++; return '00000000-0000-4000-8000-' + String(uuid).padStart(12, '0'); }
    },
    LockService: { getScriptLock: () => ({
      hasLock: () => locked,
      waitLock: () => { if (locked) throw new Error('LOCK_ALREADY_HELD'); locked = true; },
      releaseLock: () => { locked = false; }
    }) },
    SpreadsheetApp: { flush: () => { flushes.count++; } }
  };
  vm.createContext(sandbox);
  new vm.Script(requestSource, { filename: 'ProjectProvisioningRequest.gs' }).runInContext(sandbox);
  sandbox.assertPmsDatabaseContext_ = (context, role) => {
    if (context !== centralContext || context.kind !== role) throw new Error('DATABASE_CONTEXT_UNTRUSTED');
    return context;
  };
  sandbox.assertPmsAuthenticatedUserContext_ = user => {
    if (!user || user.authenticated !== true || !user.user || !user.user.userId) throw new Error('CENTRAL_AUTH_CONTEXT_UNTRUSTED');
    return user;
  };
  sandbox.getPmsDatabaseRoleManifest_ = role => {
    if (role === 'CENTRAL') return manifest;
    if (role === 'PROJECT') return projectManifest;
    throw new Error('UNSUPPORTED_DATABASE_ROLE');
  };
  sandbox.getPmsContextTableRecords_ = (context, tableName) => {
    sandbox.assertPmsDatabaseContext_(context, 'CENTRAL');
    const table = sheets.get(tableName);
    if (!table) throw new Error('DATABASE_TABLE_UNAVAILABLE:' + tableName);
    const headers = table._rows[0];
    return table._rows.slice(1).map((row, index) => {
      if (row.every(value => value === '' || value == null)) return null;
      const record = { _rowIndex: index + 2 };
      headers.forEach((header, col) => { record[header] = row[col]; });
      return record;
    }).filter(Boolean);
  };
  new vm.Script(centralSource, { filename: 'ProjectProvisioningCentral.gs' }).runInContext(sandbox);
  return {
    sandbox, centralContext, sheets, flushes,
    isLocked: () => locked,
    rows: name => sandbox.getPmsContextTableRecords_(centralContext, name)
  };
}

test('creates CENTRAL Project, creator assignment, REQUESTED registry and five journal steps', () => {
  const h = loadHarness();
  const result = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.equal(result.outcome, 'RESERVED');
  assert.equal(result.projectId, 'PRJ-001');
  assert.equal(result.lastCompletedStep, 'REGISTRY_RESERVED');
  assert.deepEqual(h.rows('Database_Operation_Journal').map(row => row.Step_Name), [
    'REQUEST_VALIDATED','CENTRAL_RESERVATION_STARTED','PROJECT_RECORD_CREATED',
    'CREATOR_ASSIGNMENT_CREATED','REGISTRY_RESERVED'
  ]);
  assert.equal(h.rows('Projects').length, 1);
  assert.equal(h.rows('Project_Assignments').length, 1);
  assert.equal(h.rows('Project_Database_Registry')[0].Lifecycle_State, 'REQUESTED');
  assert.equal(h.rows('Project_Database_Registry')[0].Verification_Status, 'PENDING');
  assert.equal(h.rows('Project_Database_Registry')[0].Spreadsheet_ID, '');
  assert.equal(h.rows('Project_Database_Registry')[0].Schema_Contract_Version, 'PMS_PROJECT_V2');
  assert.equal(h.rows('Project_Database_Registry')[0].Schema_Manifest_Hash, projectManifestHashForTest_());
  assert.equal(h.flushes.count, 8);
  assert.equal(h.isLocked(), false);
});

test('same Request_Key and fingerprint returns existing operation without duplicate writes', () => {
  const h = loadHarness();
  const first = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const before = ['Projects','Project_Assignments','Project_Database_Registry','Database_Operation_Journal'].map(name => h.rows(name).length);
  const second = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const after = ['Projects','Project_Assignments','Project_Database_Registry','Database_Operation_Journal'].map(name => h.rows(name).length);
  assert.equal(second.outcome, 'EXISTING');
  assert.equal(second.operationId, first.operationId);
  assert.deepEqual(after, before);
});

test('same Request_Key with changed business payload is rejected', () => {
  const h = loadHarness();
  h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(
    h.centralContext, USER, Object.assign({}, BASE, { Project_Name: 'Different Project' })),
  /PROJECT_PROVISIONING_REQUEST_FINGERPRINT_CONFLICT/);
  assert.equal(h.rows('Projects').length, 1);
});

test('client storage IDs and derived Project_Health are rejected before writes', () => {
  const h = loadHarness();
  for (const field of ['Project_ID','Project_Database_ID','Spreadsheet_ID','Project_Health']) {
    assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(
      h.centralContext, USER, Object.assign({}, BASE, { [field]: 'CLIENT_VALUE' })));
  }
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
});

test('missing Projects.create permission is rejected before lock or writes', () => {
  const h = loadHarness();
  const denied = Object.assign({}, USER, { permissions: { Projects: { create: false } } });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, denied, BASE),
    /PROJECT_PROVISIONING_CREATE_PERMISSION_DENIED/);
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
  assert.equal(h.isLocked(), false);
});

test('all four CENTRAL table schemas are preflighted before first write', () => {
  const h = loadHarness({ badHeader: 'Project_Database_Registry' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /PROJECT_PROVISIONING_CENTRAL_HEADER_MISMATCH:Project_Database_Registry/);
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
  assert.equal(h.rows('Projects').length, 0);
});

test('Project write failure preserves prior journal evidence and stops subsequent writes', () => {
  const h = loadHarness({ failOnTable: 'Projects' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /SIMULATED_WRITE_FAILURE:Projects/);
  assert.equal(h.rows('Database_Operation_Journal').length, 2);
  assert.equal(h.rows('Projects').length, 0);
  assert.equal(h.rows('Project_Assignments').length, 0);
  assert.equal(h.rows('Project_Database_Registry').length, 0);
  assert.equal(h.isLocked(), false);
  const retry = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.equal(retry.outcome, 'EXISTING');
  assert.equal(retry.lastCompletedStep, 'CENTRAL_RESERVATION_STARTED');
  assert.equal(retry.lifecycleState, 'UNKNOWN');
  assert.equal(h.rows('Database_Operation_Journal').length, 2);
});

test('registry write failure leaves a visible partial reservation and does not activate', () => {
  const h = loadHarness({ failOnTable: 'Project_Database_Registry' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /SIMULATED_WRITE_FAILURE:Project_Database_Registry/);
  assert.equal(h.rows('Projects').length, 1);
  assert.equal(h.rows('Project_Assignments').length, 1);
  assert.equal(h.rows('Project_Database_Registry').length, 0);
  assert.equal(h.rows('Database_Operation_Journal').length, 4);
  assert.equal(h.rows('Database_Operation_Journal').at(-1).Step_Name, 'CREATOR_ASSIGNMENT_CREATED');
  assert.equal(h.isLocked(), false);
});

test('read-back mismatch blocks subsequent writes and preserves journal evidence', () => {
  const h = loadHarness({ corruptOnTable: 'Projects' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /PROJECT_PROVISIONING_CENTRAL_READBACK_MISMATCH:Projects:Project_Name/);
  assert.equal(h.rows('Project_Assignments').length, 0);
  assert.equal(h.rows('Project_Database_Registry').length, 0);
  assert.equal(h.rows('Database_Operation_Journal').length, 2);
  assert.equal(h.isLocked(), false);
});

test('ID sequences advance from existing CENTRAL records', () => {
  const h = loadHarness();
  h.sheets.get('Projects')._rows.push(HEADERS.Projects.map(header => header === 'Project_ID' ? 'PRJ-004' : ''));
  h.sheets.get('Project_Assignments')._rows.push(HEADERS.Project_Assignments.map(header => header === 'Assignment_ID' ? 'ASG-0011' : ''));
  const result = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.equal(result.projectId, 'PRJ-005');
  assert.equal(h.rows('Project_Assignments')[1].Assignment_ID, 'ASG-0012');
});

test('derived summary fields remain unavailable before a verified PROJECT projection', () => {
  const h = loadHarness();
  h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const project = h.rows('Projects')[0];
  assert.equal(project.Overall_Planned_Progress, '');
  assert.equal(project.Overall_Actual_Progress, '');
  assert.equal(project.Project_Health, '');
  assert.equal(project.Summary_Completeness_Status, 'UNAVAILABLE');
  assert.equal(project.Summary_Source_Database_ID, h.rows('Project_Database_Registry')[0].Project_Database_ID);
  assert.equal(project.Summary_As_Of, '');
  assert.equal(project.Summary_Source_Watermark, '');
  assert.equal(project.Summary_Calculation_Version, '');
});

test('existing journal sequence gaps or identity conflicts fail closed', () => {
  const h = loadHarness();
  h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const journal = h.sheets.get('Database_Operation_Journal')._rows;
  journal.splice(3, 1);
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /PROJECT_PROVISIONING_JOURNAL_SEQUENCE_GAP/);
});

test('non-string or malformed Request_Key is rejected before any write', () => {
  const h = loadHarness();
  for (const key of [123, null, 'short', 'request key with spaces']) {
    assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(
      h.centralContext, USER, Object.assign({}, BASE, { Request_Key: key })),
    /PROJECT_PROVISIONING_REQUEST_KEY_INVALID/);
  }
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
});

test('module does not call Drive, open PROJECT files or use active-spreadsheet fallback', () => {
  assert.doesNotMatch(centralSource, /\bDriveApp\s*\./);
  assert.doesNotMatch(centralSource, /SpreadsheetApp\.openById\s*\(/);
  assert.doesNotMatch(centralSource, /getActiveSpreadsheet\s*\(/);
});
