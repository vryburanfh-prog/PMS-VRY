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
const endpointSource = extractFunction(code, 'apiGetProcurementFinancialData');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const project = Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' });
  const ctx = {
    permissions: {
      Procurement_Logistics: { view: true, create: true, edit: true, delete: false },
      Financial_Monitoring: { view: true, create: false, edit: true, delete: false }
    }
  };
  const headers = {
    Procurement_Logistics: ['Project_ID', 'Procurement_ID', 'Main_WBS_ID', 'Related_Main_WBS_ID', 'PO_Or_Reference', 'Purchase_Order_Number', 'Vendor_Or_Carrier', 'Supplier_Or_Vendor', 'Total_Cost', 'Quantity', 'Unit_Cost', 'Delivery_Status', 'Logistics_Status'],
    Financial_Monitoring: ['Project_ID', 'Financial_ID', 'Financial_Record_ID', 'Main_WBS_ID', 'Cost_Category', 'Budget_Category', 'Budget_Amount', 'Approved_Budget', 'Committed_Amount', 'Actual_Spend', 'Actual_Expenditure', 'Forecast_Cost']
  };
  const rows = {
    Procurement_Logistics: [
      { Project_ID: 'PRJ-1', Procurement_ID: 'PO-1', Related_Main_WBS_ID: 'MOD-1', Total_Cost: 100, Quantity: 2, Unit_Cost: 50, Delivery_Status: 'In Transit', Logistics_Status: 'Delayed', _rowIndex: 2 },
      { Project_ID: 'PRJ-2', Procurement_ID: 'PO-2', Total_Cost: 900, _rowIndex: 3 }
    ],
    Financial_Monitoring: [
      { Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Budget_Category: 'Materials', Approved_Budget: 1000, Committed_Amount: 100, Actual_Expenditure: 400, Forecast_Cost: 900, _rowIndex: 2 },
      { Project_ID: 'PRJ-2', Financial_ID: 'FIN-2', Budget_Amount: 9999, _rowIndex: 3 }
    ],
    Module: [
      { Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Module_Name: 'Module One', Is_Archived: false, _rowIndex: 2 },
      { Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-X', Module_Name: 'Archived Module', Is_Archived: true, _rowIndex: 3 }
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
      calls.push({ type: 'resolve', centralContext, authContext, projectId, moduleName, action });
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
    'withPhase10MutationLock_', 'normalizePhase10Record_', 'getPhase10WriteCompatibility_',
    'summarizePhase10CommittedAmounts_', 'summarizePhase10ProcurementStatus_',
    'buildPhase10SchemaDiagnostics_', 'isTruthySheetFlag_',
    endpointSource + '\nreturn apiGetProcurementFinancialData;'
  )(
    host,
    { TABS: { MAIN_WBS: 'Module' } },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError === moduleName) throw new Error('PERMISSION_DENIED:' + moduleName);
      return ctx;
    },
    kind => kind === 'procurement' ? 'Procurement_Logistics' : 'Financial_Monitoring',
    callback => { calls.push({ type: 'phase10-lock' }); return callback(); },
    (kind, record, contract) => {
      calls.push({ type: 'normalize', kind, contract });
      const copy = Object.assign({}, record);
      if (kind === 'procurement' && !copy.Main_WBS_ID) copy.Main_WBS_ID = copy.Related_Main_WBS_ID || '';
      if (kind === 'financials') {
        if (!copy.Cost_Category) copy.Cost_Category = copy.Budget_Category || '';
        if (copy.Budget_Amount == null) copy.Budget_Amount = copy.Approved_Budget;
        if (copy.Actual_Spend == null) copy.Actual_Spend = copy.Actual_Expenditure;
      }
      delete copy._rowIndex;
      return copy;
    },
    (kind, contract) => {
      calls.push({ type: 'compatibility', kind, contract });
      return { canWrite: true, unsupportedFields: [], identityColumn: contract.preferredIdentityHeader, availableHeaders: contract.headers.slice() };
    },
    (records, availableHeaders) => {
      calls.push({ type: 'committed-summary', records, availableHeaders });
      return { available: true, total: 100, reason: '' };
    },
    (records, availableHeaders) => {
      calls.push({ type: 'procurement-summary', records, availableHeaders });
      return { deliveryStatusFieldAvailable: true, openShipmentsCount: 1, unclassifiedDeliveryStatusCount: 0, delayedLogisticsCount: 1 };
    },
    (kind, physicalRows, projectId, contract) => {
      calls.push({ type: 'diagnostics', kind, physicalRows, projectId, contract });
      return { projectId, rowsAudited: physicalRows.length, firstPhysicalRow: physicalRows[0] && physicalRows[0]._rowIndex };
    },
    value => value === true || String(value || '').toUpperCase() === 'TRUE'
  );
  return { endpoint, calls, rows, central, project, ctx, manifest };
}

test('Procurement/Financial reads use one selected PROJECT context while preserving the Phase 10 lock', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1');
  const reads = h.calls.filter(call => call.type === 'read');
  assert.deepEqual(reads.map(call => call.tableName), ['Procurement_Logistics', 'Financial_Monitoring', 'Module']);
  assert.equal(reads.every(call => call.context === h.project), true);
  assert.ok(h.calls.some(call => call.type === 'phase10-lock'));
  assert.equal(result.projectId, 'PRJ-1');
});

test('blank Project_ID is rejected before permissions or context creation', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint(' '), /Project_ID is required/);
  assert.equal(h.calls.length, 0);
});

test('both module view permissions are checked before PROJECT resolution', () => {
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

test('Phase 10 contracts are derived from the PROJECT role manifest', () => {
  const h = makeHarness();
  h.endpoint('PRJ-1');
  const contracts = h.calls.filter(call => call.type === 'compatibility');
  assert.equal(contracts.length, 2);
  assert.equal(contracts.find(call => call.kind === 'procurement').contract.tab, 'Procurement_Logistics');
  assert.equal(contracts.find(call => call.kind === 'financials').contract.tab, 'Financial_Monitoring');
  assert.equal(h.calls.some(call => call.type === 'manifest' && call.role === 'PROJECT'), true);
  assert.doesNotMatch(endpointSource, /safeGetRecordsBySheetName_|getPhase10StorageContract_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
});

test('legacy procurement and financial aliases are normalized without losing the physical diagnostics rows', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1');
  assert.equal(result.procurementItems[0].Main_WBS_ID, 'MOD-1');
  assert.equal(result.financialItems[0].Cost_Category, 'Materials');
  assert.equal(result.financialItems[0].Budget_Amount, 1000);
  assert.equal(result.financialItems[0].Actual_Spend, 400);
  const diagnostics = h.calls.filter(call => call.type === 'diagnostics');
  assert.equal(diagnostics.length, 2);
  assert.equal(diagnostics[0].physicalRows[0]._rowIndex, 2);
  assert.equal(diagnostics[0].contract.tab, 'Procurement_Logistics');
});

test('financial committed summary and budget calculations remain unchanged', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.equal(result.summary.totalBudget, 1000);
  assert.equal(result.summary.totalActual, 400);
  assert.equal(result.summary.totalCommitted, 100);
  assert.equal(result.summary.totalVariance, 600);
  assert.equal(result.summary.overallBurnPct, 40);
  assert.equal(result.financialItems[0].Remaining_Budget, 500);
});

test('procurement value and logistics status summaries remain unchanged', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.equal(result.summary.totalProcurementValue, 100);
  assert.equal(result.summary.openShipmentsCount, 1);
  assert.equal(result.summary.delayedLogisticsCount, 1);
});

test('PROJECT Main WBS list remains project-filtered and excludes archived modules', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.deepEqual(result.mainWbs, [{ id: 'MOD-1', name: 'Module One' }]);
});

test('permission capabilities remain returned separately for Procurement and Financials', () => {
  const result = makeHarness().endpoint('PRJ-1');
  assert.deepEqual(result.permissions.procurement, { create: true, edit: true, delete: false });
  assert.deepEqual(result.permissions.financials, { create: false, edit: true, delete: false });
});

test('required typed source read failures propagate instead of returning an empty array', () => {
  const h = makeHarness({ readError: 'Financial_Monitoring' });
  assert.throws(() => h.endpoint('PRJ-1'), /READ_FAILED:Financial_Monitoring/);
});

test('Date and row-index conversion remains owned by the typed context reader', () => {
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.doesNotMatch(endpointSource, /getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
});
