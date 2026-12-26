'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Missing function: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}
const endpointSource = extractFunction(code, 'apiExportPhase10ReconciliationReport');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const project = Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' });
  const headers = {
    Procurement_Logistics: ['Project_ID', 'Procurement_ID', 'Main_WBS_ID', 'Related_Main_WBS_ID', 'PO_Or_Reference', 'Purchase_Order_Number', 'Vendor_Or_Carrier', 'Supplier_Or_Vendor'],
    Financial_Monitoring: ['Project_ID', 'Financial_ID', 'Financial_Record_ID', 'Cost_Category', 'Budget_Category', 'Budget_Amount', 'Approved_Budget', 'Actual_Spend', 'Actual_Expenditure']
  };
  const rows = {
    Procurement_Logistics: [
      { Project_ID: 'PRJ-1', Procurement_ID: 'PO-1', Main_WBS_ID: 'MOD-1', Related_Main_WBS_ID: 'MOD-2', _rowIndex: 2 },
      { Project_ID: 'PRJ-2', Procurement_ID: 'PO-2', _rowIndex: 3 }
    ],
    Financial_Monitoring: [
      { Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Financial_Record_ID: 'FIN-2', _rowIndex: 4 }
    ]
  };
  const manifest = { tabs: Object.keys(headers).map(name => ({ name, headers: headers[name] })) };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: { user: { userId: 'U-1' } } };
    },
    getPmsDatabaseRoleManifest_(role) {
      calls.push({ type: 'manifest', role });
      assert.equal(role, 'PROJECT');
      return manifest;
    },
    resolveProjectDatabaseContext_(centralContext, authContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve', projectId, moduleName, action });
      if (opts.resolveError) throw opts.resolveError;
      assert.equal(centralContext, central);
      assert.equal(projectId, 'PRJ-1');
      assert.equal(moduleName, 'Procurement_Logistics');
      assert.equal(action, 'view');
      return project;
    },
    assertPmsDatabaseContext_(context, kind) {
      assert.equal(context, project);
      assert.equal(kind, 'PROJECT');
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ type: 'read', context, tableName });
      if (opts.readError === tableName) throw new Error('READ_FAILED:' + tableName);
      assert.equal(context, project);
      return rows[tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'resolvePhase10TabName_',
    'withPhase10MutationLock_', 'buildPhase10SchemaDiagnostics_',
    'buildPhase10ReconciliationExportRows_', 'phase10CsvCell_',
    endpointSource + '\nreturn apiExportPhase10ReconciliationReport;'
  )(
    host,
    { TABS: {} },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError === moduleName) throw new Error('PERMISSION_DENIED:' + moduleName);
      return { moduleName, action, projectId };
    },
    kind => kind === 'procurement' ? 'Procurement_Logistics' : 'Financial_Monitoring',
    callback => { calls.push({ type: 'phase10-lock' }); return callback(); },
    (kind, physicalRows, projectId, contract) => {
      calls.push({ type: 'diagnostics', kind, physicalRows, projectId, contract });
      const scoped = physicalRows.filter(row => String(row.Project_ID || '').trim() === projectId);
      return {
        projectId,
        aliasConflicts: kind === 'procurement' ? [{ recordId: 'PO-1', row: scoped[0] && scoped[0]._rowIndex, fields: ['Main_WBS_ID / Related_Main_WBS_ID'] }] : [],
        identityConflicts: kind === 'financials' ? [{ recordId: 'FIN-1', row: scoped[0] && scoped[0]._rowIndex, values: [{ header: 'Financial_ID', value: 'FIN-1' }, { header: 'Financial_Record_ID', value: 'FIN-2' }] }] : [],
        duplicateIdentities: [],
        truncated: false
      };
    },
    (kind, diagnostics, contract, projectId) => {
      calls.push({ type: 'export-rows', kind, diagnostics, contract, projectId });
      return (diagnostics.aliasConflicts || []).concat(diagnostics.identityConflicts || []).map(item => ({
        module: kind, tab: contract.tab, issueType: 'ALIAS_OR_IDENTITY_CONFLICT',
        projectId, rowNumber: item.row, identityColumn: contract.preferredIdentityHeader,
        fields: (item.fields || item.values || []).map(value => typeof value === 'string' ? value : value.header).join(' / '),
        recommendedAction: 'Reconcile canonical identity/alias fields'
      }));
    },
    value => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'
  );
  return { endpoint, calls, central, project, rows, headers, manifest };
}

test('reconciliation export reads both Phase 10 tables through one PROJECT context under lock', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1');
  const reads = h.calls.filter(call => call.type === 'read');
  assert.deepEqual(reads.map(call => call.tableName), ['Procurement_Logistics', 'Financial_Monitoring']);
  assert.equal(reads.every(call => call.context === h.project), true);
  assert.ok(h.calls.some(call => call.type === 'phase10-lock'));
  assert.equal(result.success, true);
});

test('blank and whitespace Project_ID are rejected before permission checks', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint(' '), /Project_ID is required/);
  assert.equal(h.calls.length, 0);
});

test('both Phase 10 view permissions precede PROJECT resolution', () => {
  const h = makeHarness({ permissionError: 'Financial_Monitoring' });
  assert.throws(() => h.endpoint('PRJ-1'), /PERMISSION_DENIED:Financial_Monitoring/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('PROJECT resolver uses Procurement_Logistics.view after both module gates', () => {
  const h = makeHarness();
  h.endpoint('PRJ-1');
  const resolve = h.calls.find(call => call.type === 'resolve');
  assert.equal(resolve.moduleName, 'Procurement_Logistics');
  assert.equal(resolve.action, 'view');
  assert.equal(h.calls.filter(call => call.type === 'permission').length, 2);
});

test('contracts come from PROJECT manifest and preserve supported identity aliases', () => {
  const h = makeHarness();
  h.endpoint('PRJ-1');
  const diagnostics = h.calls.filter(call => call.type === 'diagnostics');
  assert.deepEqual(diagnostics[0].contract.identityHeaders, ['Procurement_ID']);
  assert.deepEqual(diagnostics[1].contract.identityHeaders, ['Financial_ID', 'Financial_Record_ID']);
  assert.equal(diagnostics[0].contract.tab, 'Procurement_Logistics');
  assert.equal(diagnostics[1].contract.tab, 'Financial_Monitoring');
});

test('schema diagnostics receive physical rows with row indexes and are project scoped', () => {
  const h = makeHarness();
  h.endpoint('PRJ-1');
  const diagnostics = h.calls.filter(call => call.type === 'diagnostics');
  assert.equal(diagnostics[0].physicalRows[0]._rowIndex, 2);
  assert.equal(diagnostics[0].projectId, 'PRJ-1');
  assert.equal(diagnostics[1].physicalRows[0]._rowIndex, 4);
});

test('CSV remains redacted and includes only reconciliation metadata', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.equal(result.includesCellValues, false);
  assert.equal(result.rowCount, 2);
  assert.match(result.csvContent, /ALIAS_OR_IDENTITY_CONFLICT/);
  assert.doesNotMatch(result.csvContent, /MOD-1|MOD-2|FIN-1|FIN-2/);
  assert.equal(result.truncated, false);
});

test('truncation metadata and example limit remain returned', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.equal(result.maxExamplesPerIssueType, 50);
  assert.equal(typeof result.truncated, 'boolean');
});

test('required typed source read failures propagate instead of returning empty diagnostics', () => {
  const h = makeHarness({ readError: 'Financial_Monitoring' });
  assert.throws(() => h.endpoint('PRJ-1'), /READ_FAILED:Financial_Monitoring/);
});

test('reconciliation export no longer uses active-workbook Phase 10 helpers', () => {
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.doesNotMatch(endpointSource, /getPhase10StorageContract_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
});
