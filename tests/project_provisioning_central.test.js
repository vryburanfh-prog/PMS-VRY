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
const requestSource = fs.readFileSync(path.join(sourceRoot, 'ProjectProvisioningRequest.gs'), 'utf8');
const centralSource = fs.readFileSync(path.join(sourceRoot, 'ProjectProvisioningCentral.gs'), 'utf8');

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
  authenticated: true,
  isAdmin: false,
  role: 'Project Manager',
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
        getDisplayValues() {
          return rows.slice(row - 1, row - 1 + numRows).map(line =>
            line.slice(column - 1, column - 1 + numColumns).map(value =>
              value === null || value === undefined ? '' : String(value)));
        },
        getValues() {
          return rows.slice(row - 1, row - 1 + numRows).map(line =>
            line.slice(column - 1, column - 1 + numColumns));
        },
        setValues(values) {
          if (options.failOnTable === name) throw new Error('SIMULATED_WRITE_FAILURE:' + name);
          values.forEach((line, offset) => {
            const targetIndex = row - 1 + offset;
            const next = line.slice();
            if (options.corruptOnTable === name && next.length) next[0] = 'CORRUPTED';
            rows[targetIndex] = next;
          });
        }
      };
    },
    _rows: rows
  };
}

function loadHarness(options = {}) {
  let uuid = 0;
  let locked = false;
  const flushes = { count: 0 };
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value, _charset) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      },
      getUuid() { uuid++; return '00000000-0000-4000-8000-' + String(uuid).padStart(12, '0'); }
    },
    LockService: {
      getScriptLock: () => ({
        hasLock: () => locked,
        waitLock: () => { if (locked) throw new Error('LOCK_ALREADY_HELD'); locked = true; },
        releaseLock: () => { locked = false; }
      })
    },
    SpreadsheetApp: { flush: () => { flushes.count++; } }
  };
  vm.createContext(sandbox);
  new vm.Script(schemaSource, { filename: 'DatabaseSchema.gs' }).runInContext(sandbox);
  new vm.Script(manifestSource, { filename: 'MultiDatabaseManifest.gs' }).runInContext(sandbox);
  new vm.Script(requestSource, { filename: 'ProjectProvisioningRequest.gs' }).runInContext(sandbox);

  const manifest = sandbox.getPmsDatabaseRoleManifest_('CENTRAL');
  const sheets = new Map();
  manifest.tabs.forEach(tab => {
    let headers = tab.headers.slice();
    if (options.badHeader === tab.name) headers[0] = 'BROKEN_HEADER';
    sheets.set(tab.name, createSheet(headers, options, tab.name));
  });
  const spreadsheet = {
    getSheetByName: name => sheets.get(name) || null
  };
  const centralContext = { kind: 'CENTRAL', spreadsheet, spreadsheetId: 'CENTRAL_TEST_ID' };

  sandbox.assertPmsDatabaseContext_ = (context, role) => {
    if (!context || context !== centralContext || context.kind !== role) throw new Error('DATABASE_CONTEXT_UNTRUSTED');
    return context;
  };
  sandbox.assertPmsAuthenticatedUserContext_ = user => {
    if (!user || user.authenticated !== true || !user.user || !user.user.userId) {
      throw new Error('CENTRAL_AUTH_CONTEXT_UNTRUSTED');
    }
    return user;
  };
  sandbox.getPmsContextTableRecords_ = (context, tableName) => {
    sandbox.assertPmsDatabaseContext_(context, 'CENTRAL');
    const table = sheets.get(tableName);
    if (!table) throw new Error('DATABASE_TABLE_UNAVAILABLE:' + tableName);
    const headers = table._rows[0];
    return table._rows.slice(1).map((row, index) => {
      if (row.every(value => value === '' || value === null || value === undefined)) return null;
      const record = { _rowIndex: index + 2 };
      headers.forEach((header, column) => { record[header] = row[column]; });
      return record;
    }).filter(Boolean);
  };
  new vm.Script(centralSource, { filename: 'ProjectProvisioningCentral.gs' }).runInContext(sandbox);
  return {
    sandbox, centralContext, sheets, flushes,
    isLocked: () => locked,
    rows: table => sandbox.getPmsContextTableRecords_(centralContext, table)
  };
}

test('reserves Project, creator assignment, registry and five append-only journal steps', () => {
  const h = loadHarness();
  const result = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.equal(result.success, true);
  assert.equal(result.outcome, 'RESERVED');
  assert.equal(result.projectId, 'PRJ-001');
  assert.equal(result.lastCompletedStep, 'REGISTRY_RESERVED');
  assert.equal(result.lastSequence, 5);
  assert.equal(h.rows('Projects').length, 1);
  assert.equal(h.rows('Project_Assignments').length, 1);
  assert.equal(h.rows('Project_Database_Registry').length, 1);
  assert.equal(h.rows('Database_Operation_Journal').length, 5);
  assert.deepEqual(h.rows('Database_Operation_Journal').map(row => row.Step_Name), [
    'REQUEST_VALIDATED', 'CENTRAL_RESERVATION_STARTED', 'PROJECT_RECORD_CREATED',
    'CREATOR_ASSIGNMENT_CREATED', 'REGISTRY_RESERVED'
  ]);
  assert.equal(h.rows('Project_Database_Registry')[0].Lifecycle_State, 'REQUESTED');
  assert.equal(h.rows('Project_Database_Registry')[0].Verification_Status, 'PENDING');
  assert.equal(h.rows('Project_Database_Registry')[0].Spreadsheet_ID, '');
  assert.equal(h.isLocked(), false);
  assert.equal(h.flushes.count, 8);
});

test('same Request_Key and fingerprint returns the original operation without duplicate writes', () => {
  const h = loadHarness();
  const first = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const before = ['Projects', 'Project_Assignments', 'Project_Database_Registry', 'Database_Operation_Journal']
    .map(name => h.rows(name).length);
  const second = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const after = ['Projects', 'Project_Assignments', 'Project_Database_Registry', 'Database_Operation_Journal']
    .map(name => h.rows(name).length);
  assert.equal(second.outcome, 'EXISTING');
  assert.equal(second.operationId, first.operationId);
  assert.equal(second.projectId, first.projectId);
  assert.deepEqual(after, before);
});

test('same Request_Key with changed business payload is rejected', () => {
  const h = loadHarness();
  h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  const changed = Object.assign({}, BASE, { Project_Name: 'Different Project' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, changed),
    /PROJECT_PROVISIONING_REQUEST_FINGERPRINT_CONFLICT/);
  assert.equal(h.rows('Projects').length, 1);
});

test('caller-supplied storage identifiers and derived Project_Health are rejected before writes', () => {
  const h = loadHarness();
  for (const field of ['Project_ID', 'Project_Database_ID', 'Spreadsheet_ID', 'Project_Health']) {
    assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(
      h.centralContext, USER, Object.assign({}, BASE, { [field]: 'CLIENT_VALUE' })));
  }
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
  assert.equal(h.rows('Projects').length, 0);
});

test('missing Projects.create permission is rejected before lock or writes', () => {
  const h = loadHarness();
  const denied = Object.assign({}, USER, { permissions: { Projects: { create: false } } });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, denied, BASE),
    /PROJECT_PROVISIONING_CREATE_PERMISSION_DENIED/);
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
  assert.equal(h.isLocked(), false);
});

test('all four target table schemas are preflighted before the first write', () => {
  const h = loadHarness({ badHeader: 'Project_Database_Registry' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /PROJECT_PROVISIONING_CENTRAL_HEADER_MISMATCH:Project_Database_Registry/);
  assert.equal(h.rows('Database_Operation_Journal').length, 0);
  assert.equal(h.rows('Projects').length, 0);
  assert.equal(h.isLocked(), false);
});

test('known Project-row write failure preserves prior journal evidence and stops later writes', () => {
  const h = loadHarness({ failOnTable: 'Projects' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /SIMULATED_WRITE_FAILURE:Projects/);
  assert.equal(h.rows('Database_Operation_Journal').length, 2);
  assert.equal(h.rows('Projects').length, 0);
  assert.equal(h.rows('Project_Assignments').length, 0);
  assert.equal(h.rows('Project_Database_Registry').length, 0);
  assert.equal(h.isLocked(), false);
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

test('read-back mismatch blocks subsequent writes and leaves prior journal evidence', () => {
  const h = loadHarness({ corruptOnTable: 'Projects' });
  assert.throws(() => h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE),
    /PROJECT_PROVISIONING_CENTRAL_READBACK_MISMATCH:Projects:Project_ID/);
  assert.equal(h.rows('Project_Assignments').length, 0);
  assert.equal(h.rows('Project_Database_Registry').length, 0);
  assert.equal(h.rows('Database_Operation_Journal').length, 2);
  assert.equal(h.isLocked(), false);
});

test('sequence allocation advances from existing central IDs', () => {
  const h = loadHarness();
  const projectHeaders = h.sheets.get('Projects')._rows[0];
  const projectRow = projectHeaders.map(header => header === 'Project_ID' ? 'PRJ-004' : '');
  h.sheets.get('Projects')._rows.push(projectRow);
  const assignmentHeaders = h.sheets.get('Project_Assignments')._rows[0];
  const assignmentRow = assignmentHeaders.map(header => header === 'Assignment_ID' ? 'ASG-0011' : '');
  h.sheets.get('Project_Assignments')._rows.push(assignmentRow);
  const result = h.sandbox.reservePmsProjectProvisioningCentral_(h.centralContext, USER, BASE);
  assert.equal(result.projectId, 'PRJ-005');
  assert.equal(h.rows('Project_Assignments')[1].Assignment_ID, 'ASG-0012');
});

test('derived project summary fields remain unavailable until a verified source projection', () => {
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

test('reservation module has no Drive, PROJECT open or active-spreadsheet fallback', () => {
  assert.doesNotMatch(centralSource, /\bDriveApp\s*\./);
  assert.doesNotMatch(centralSource, /SpreadsheetApp\.openById\s*\(/);
  assert.doesNotMatch(centralSource, /getActiveSpreadsheet\s*\(/);
});
