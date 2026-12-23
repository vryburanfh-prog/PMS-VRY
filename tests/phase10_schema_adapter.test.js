'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

function loadFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

function financialContract(headers) {
  return {
    kind: 'financials', tab: 'Financial_Monitoring', headers,
    identityHeaders: headers.filter(h => ['Financial_ID', 'Financial_Record_ID'].includes(h)),
    preferredIdentityHeader: headers.includes('Financial_ID') ? 'Financial_ID' : 'Financial_Record_ID',
    aliases: {
      Financial_ID: ['Financial_Record_ID'],
      Cost_Category: ['Budget_Category'],
      Budget_Amount: ['Approved_Budget'],
      Actual_Spend: ['Actual_Expenditure']
    }
  };
}

test('legacy Financial fields normalize to canonical API fields without deleting raw fields', () => {
  const contract = financialContract(['Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget', 'Committed_Cost', 'Actual_Expenditure', 'Payment_Status']);
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const result = normalize('financials', {
    Financial_Record_ID: 'FIN-0007', Project_ID: 'PRJ-1', Budget_Category: 'Capex',
    Approved_Budget: 1200, Committed_Cost: 300, Actual_Expenditure: 100, Payment_Status: 'Partially Paid'
  });
  assert.equal(result.Financial_ID, 'FIN-0007');
  assert.equal(result.Cost_Category, 'Capex');
  assert.equal(result.Budget_Amount, 1200);
  assert.equal(result.Committed_Amount, undefined, 'legacy Committed_Cost is not assumed to exclude already recognized actual spend');
  assert.equal(result.Committed_Cost, 300);
  assert.equal(result.Actual_Spend, 100);
  assert.equal(result.Payment_Status, 'Partially Paid');
  assert.equal(result.Financial_Record_ID, 'FIN-0007');
});

test('canonical/legacy conflicts are surfaced and block an update', () => {
  const contract = financialContract(['Financial_ID', 'Financial_Record_ID', 'Project_ID', 'Budget_Amount', 'Approved_Budget']);
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const result = normalize('financials', { Financial_ID: 'FIN-1', Financial_Record_ID: 'FIN-OLD', Budget_Amount: 10, Approved_Budget: 20 });
  assert.equal(result._phase10AliasConflicts.length, 2);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  assert.throws(() => build('financials', { Financial_ID: 'FIN-1' }, result), /Conflicting canonical\/legacy/);
});

test('Financial legacy identity is selected for row updates and normalized for the API', () => {
  const contract = financialContract(['Financial_Record_ID', 'Project_ID', 'Budget_Category']);
  const physical = { _rowIndex: 4, Financial_Record_ID: 'FIN-0042', Project_ID: 'PRJ-1', Budget_Category: 'Opex' };
  const find = loadFunction('findPhase10RecordRowById_', {
    getPhase10StorageContract_: () => contract,
    getTableRecords_: () => [physical],
    normalizePhase10Record_: (_kind, row) => Object.assign({}, row, { Financial_ID: row.Financial_Record_ID })
  });
  const result = find('financials', 'FIN-0042');
  assert.equal(result.Financial_ID, 'FIN-0042');
  assert.equal(result._phase10PhysicalIdColumn, 'Financial_Record_ID');
  assert.equal(result._phase10PhysicalId, 'FIN-0042');
});

test('duplicate Financial identities fail closed rather than selecting the first row', () => {
  const contract = financialContract(['Financial_Record_ID', 'Project_ID']);
  const find = loadFunction('findPhase10RecordRowById_', {
    getPhase10StorageContract_: () => contract,
    getTableRecords_: () => [
      { _rowIndex: 2, Financial_Record_ID: 'FIN-1' },
      { _rowIndex: 8, Financial_Record_ID: 'FIN-1' }
    ],
    normalizePhase10Record_: (_kind, row) => row
  });
  assert.throws(() => find('financials', 'FIN-1'), /Duplicate Phase 10 identity/);
});

test('legacy Financial update does not reinterpret ambiguous Committed_Cost values', () => {
  const contract = financialContract([
    'Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget',
    'Actual_Expenditure', 'Committed_Cost', 'Payment_Status', 'Payment_Milestone', 'Remarks'
  ]);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const existing = {
    Financial_Record_ID: 'FIN-1', Project_ID: 'PRJ-1', Budget_Category: 'Old',
    Approved_Budget: 50, Actual_Expenditure: 5, Committed_Cost: 10,
    Payment_Status: 'Paid', Payment_Milestone: 'Advance', Remarks: 'Keep'
  };
  const result = build('financials', {
    Financial_ID: 'FIN-1', Project_ID: 'PRJ-1', Cost_Category: 'Capex',
    Budget_Amount: 100, Actual_Spend: 10, Remarks: 'Updated'
  }, existing);
  assert.equal(result.physicalRecord.Financial_Record_ID, 'FIN-1');
  assert.equal(result.physicalRecord.Budget_Category, 'Capex');
  assert.equal(result.physicalRecord.Approved_Budget, 100);
  assert.equal(Object.prototype.hasOwnProperty.call(result.physicalRecord, 'Committed_Cost'), false);
  assert.equal(existing.Committed_Cost, 10, 'legacy committed value remains unchanged');
  assert.equal(result.physicalRecord.Actual_Expenditure, 10);
  assert.equal(Object.prototype.hasOwnProperty.call(result.physicalRecord, 'Payment_Status'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(result.physicalRecord, 'Payment_Milestone'), false);
  assert.equal(result.physicalRecord.Remarks, 'Updated');
});

test('unmapped procurement quantity, cost and status fields fail closed', () => {
  const contract = {
    kind: 'procurement', tab: 'Procurement_Logistics',
    headers: ['Procurement_ID', 'Project_ID', 'Item_Description', 'Purchase_Order_Number', 'Supplier_Or_Vendor', 'Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Outstanding_Quantity', 'Logistics_Status', 'Remarks'],
    aliases: { Main_WBS_ID: ['Related_Main_WBS_ID'], PO_Or_Reference: ['Purchase_Order_Number'], Vendor_Or_Carrier: ['Supplier_Or_Vendor'] }
  };
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  assert.throws(() => build('procurement', {
    Procurement_ID: 'PRC-1', Project_ID: 'PRJ-1', Item_Description: 'Cable',
    Quantity: 0, Unit_Cost: 0, Total_Cost: 0, Delivery_Status: 'Pending'
  }, null), /cannot safely store.*Quantity.*Unit_Cost.*Total_Cost.*Delivery_Status/);
});

test('Phase 10 save and delete paths use schema-aware identity and physical storage adapters', () => {
  const procurementSave = extractFunction(code, 'apiSaveProcurementItem');
  const procurementDelete = extractFunction(code, 'apiDeleteProcurementItem');
  const financialSave = extractFunction(code, 'apiSaveFinancialItem');
  const financialDelete = extractFunction(code, 'apiDeleteFinancialItem');
  assert.match(procurementSave, /findPhase10RecordRowById_\('procurement'/);
  assert.match(procurementSave, /buildPhase10PhysicalRecord_\('procurement'/);
  assert.match(procurementDelete, /findPhase10RecordRowById_\('procurement'/);
  assert.match(financialSave, /findPhase10RecordRowById_\('financials'/);
  assert.match(financialSave, /buildPhase10PhysicalRecord_\('financials'/);
  assert.match(financialDelete, /findPhase10RecordRowById_\('financials'/);
});

test('legacy schema write compatibility reports unsupported fields before enabling the forms', () => {
  const legacyProcurement = {
    kind: 'procurement', tab: 'Procurement_Logistics',
    headers: ['Procurement_ID', 'Project_ID', 'Item_Description', 'Purchase_Order_Number', 'Supplier_Or_Vendor', 'Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Outstanding_Quantity', 'Logistics_Status', 'Expected_Delivery_Date', 'Remarks'],
    preferredIdentityHeader: 'Procurement_ID',
    aliases: { PO_Or_Reference: ['Purchase_Order_Number'], Vendor_Or_Carrier: ['Supplier_Or_Vendor'] }
  };
  const legacyFinancial = financialContract([
    'Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget',
    'Actual_Expenditure', 'Committed_Cost', 'Remaining_Budget', 'Forecast_Cost',
    'Cost_Variance', 'Payment_Milestone', 'Payment_Status', 'Remarks'
  ]);
  const checkProc = loadFunction('getPhase10WriteCompatibility_', { getPhase10StorageContract_: () => legacyProcurement });
  const checkFin = loadFunction('getPhase10WriteCompatibility_', { getPhase10StorageContract_: () => legacyFinancial });
  assert.equal(checkProc('procurement').canWrite, false);
  assert.ok(checkProc('procurement').unsupportedFields.includes('Unit_Of_Measure'));
  assert.ok(checkProc('procurement').unsupportedFields.includes('Delivery_Status'));
  assert.equal(checkFin('financials').canWrite, false);
  assert.ok(checkFin('financials').unsupportedFields.includes('Financial_Status'));
  assert.ok(checkFin('financials').unsupportedFields.includes('Transaction_Date'));
  assert.ok(checkFin('financials').unsupportedFields.includes('Line_Item_Description'),
    'The canonical line-item description column is part of the approved storage contract.');
});

test('canonical Phase 10 schema enables both forms and UI consumes compatibility flags', () => {
  const procHeaders = ['Procurement_ID','Project_ID','Main_WBS_ID','PO_Or_Reference','Item_Description','Item_Category','Vendor_Or_Carrier','Required_Quantity','Ordered_Quantity','Unit_Of_Measure','Delivered_Quantity','Outstanding_Quantity','Unit_Cost','Total_Cost','Expected_Delivery_Date','Actual_Delivery_Date','Manufacturing_Status','Delivery_Status','Logistics_Status','Remarks'];
  const finHeaders = ['Financial_ID','Project_ID','Main_WBS_ID','Cost_Category','Line_Item_Description','Budget_Amount','Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance','Financial_Status','Payment_Milestone','Payment_Status','Transaction_Date','Remarks'];
  const proc = loadFunction('getPhase10WriteCompatibility_', { getPhase10StorageContract_: () => ({
    kind: 'procurement', tab: 'Procurement_Logistics', headers: procHeaders,
    preferredIdentityHeader: 'Procurement_ID', aliases: { PO_Or_Reference: [], Vendor_Or_Carrier: [] }
  })});
  const fin = loadFunction('getPhase10WriteCompatibility_', { getPhase10StorageContract_: () => ({
    kind: 'financials', tab: 'Financial_Monitoring', headers: finHeaders,
    preferredIdentityHeader: 'Financial_ID', aliases: {}
  })});
  assert.equal(proc('procurement').canWrite, true);
  assert.equal(fin('financials').canWrite, true);
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /st\.schemaCompatibility\?\.procurement/);
  assert.match(html, /st\.schemaCompatibility\?\.financials/);
  assert.match(html, /Create\/edit is disabled to prevent data loss/);
  assert.match(html, /st\.permissions\.procurement\.edit && compatibility\.canWrite !== false/);
  assert.match(html, /st\.permissions\.financials\.edit && compatibility\.canWrite !== false/);
  assert.match(html, /Schema compatibility report unavailable/);
  assert.doesNotMatch(html, /schemaCompatibility: res\.schemaCompatibility \|\| \{ procurement: \{ canWrite: true/);
});

test('schema diagnostics report alias conflicts, conflicting IDs and duplicate IDs without mutating rows', () => {
  const contract = financialContract(['Financial_ID', 'Financial_Record_ID', 'Project_ID', 'Budget_Amount', 'Approved_Budget']);
  const build = loadFunction('buildPhase10SchemaDiagnostics_', {
    normalizePhase10Record_: (kind, row, supplied) => {
      const conflicts = [];
      if (row.Budget_Amount !== undefined && row.Approved_Budget !== undefined && row.Budget_Amount !== row.Approved_Budget) {
        conflicts.push({ canonical: 'Budget_Amount', legacy: 'Approved_Budget' });
      }
      return Object.assign({}, row, conflicts.length ? { _phase10AliasConflicts: conflicts } : {});
    }
  });
  const rows = [
    { _rowIndex: 2, Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Financial_Record_ID: 'FIN-1', Budget_Amount: 10, Approved_Budget: 20 },
    { _rowIndex: 3, Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Budget_Amount: 5 },
    { _rowIndex: 4, Project_ID: 'PRJ-1', Financial_ID: 'FIN-2', Financial_Record_ID: 'FIN-OLD' },
    { _rowIndex: 5, Project_ID: 'PRJ-2', Financial_ID: 'FIN-1', Budget_Amount: 1 }
  ];
  const result = build('financials', rows, 'PRJ-1', contract);
  assert.equal(result.aliasConflictCount, 1);
  assert.equal(result.identityConflictCount, 1);
  assert.equal(result.duplicateIdentityCount, 1);
  assert.equal(result.aliasConflicts[0].recordId, 'FIN-1');
  assert.equal(result.duplicateIdentities[0].recordId, 'FIN-1');
  assert.equal(rows[0].Budget_Amount, 10, 'diagnostics must not mutate source rows');
  assert.equal(result.projectId, 'PRJ-1');
});

test('Procurement and Financial UI render read-only discrepancy warnings', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /st\.schemaDiagnostics\?\.procurement/);
  assert.match(html, /st\.schemaDiagnostics\?\.financials/);
  assert.match(html, /Data reconciliation required/);
  assert.match(html, /No values were automatically changed/);
});

test('mixed Financial schema synchronizes only semantically approved aliases', () => {
  const contract = financialContract([
    'Financial_ID', 'Financial_Record_ID', 'Project_ID',
    'Cost_Category', 'Budget_Category', 'Budget_Amount', 'Approved_Budget',
    'Committed_Amount', 'Committed_Cost', 'Actual_Spend', 'Actual_Expenditure'
  ]);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const result = build('financials', {
    Financial_ID: 'FIN-1', Project_ID: 'PRJ-1',
    Cost_Category: 'Capex', Budget_Amount: 200,
    Committed_Amount: 80, Actual_Spend: 40
  }, null);
  assert.equal(result.physicalRecord.Cost_Category, 'Capex');
  assert.equal(result.physicalRecord.Budget_Category, 'Capex');
  assert.equal(result.physicalRecord.Budget_Amount, 200);
  assert.equal(result.physicalRecord.Approved_Budget, 200);
  assert.equal(result.physicalRecord.Committed_Amount, 80);
  assert.equal(Object.prototype.hasOwnProperty.call(result.physicalRecord, 'Committed_Cost'), false);
  assert.equal(result.physicalRecord.Actual_Spend, 40);
  assert.equal(result.physicalRecord.Actual_Expenditure, 40);
});

test('mixed Financial schema rejects pre-existing alias conflicts before synchronization', () => {
  const contract = financialContract(['Financial_ID', 'Project_ID', 'Budget_Amount', 'Approved_Budget']);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  assert.throws(() => build('financials', { Financial_ID: 'FIN-1', Budget_Amount: 200 }, {
    Financial_ID: 'FIN-1', Budget_Amount: 100, Approved_Budget: 90,
    _phase10AliasConflicts: [{ canonical: 'Budget_Amount', legacy: 'Approved_Budget' }]
  }), /Conflicting canonical\/legacy/);
});

test('Phase 10 downstream readers normalize aliases for CSV export, alerts and reports', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  assert.match(code, /function safePhase12Rows_\(sheetName\)[\s\S]*?normalizePhase10Record_\(kind, r, contract\)/);
  assert.match(code, /function safePhase14Rows_\(sheetName\)[\s\S]*?normalizePhase10Record_\(kind, r, contract\)/);
  assert.match(code, /var phase10Kind = \(key === 'Procurement and Logistics'/);
  assert.match(code, /var rows = phase10Kind[\s\S]*?withPhase10MutationLock_[\s\S]*?normalizePhase10Record_\(phase10Kind, r, phase10Contract\)/);
});

function procurementContract(headers) {
  return {
    kind: 'procurement', tab: 'Procurement_Logistics', headers,
    identityHeaders: headers.filter(h => h === 'Procurement_ID'),
    preferredIdentityHeader: 'Procurement_ID',
    aliases: {
      PO_Or_Reference: ['Purchase_Order_Number'],
      Vendor_Or_Carrier: ['Supplier_Or_Vendor']
    }
  };
}

test('canonical-only Financial schema round-trips canonical identity and valid zero values', () => {
  const contract = financialContract([
    'Financial_ID', 'Project_ID', 'Cost_Category', 'Budget_Amount',
    'Committed_Amount', 'Actual_Spend', 'Financial_Status', 'Remarks'
  ]);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const canonical = {
    Financial_ID: 'FIN-C1', Project_ID: 'PRJ-1', Cost_Category: 'Capex',
    Budget_Amount: 0, Committed_Amount: 0, Actual_Spend: 0,
    Financial_Status: 'On Track', Remarks: 'Zero baseline'
  };
  const physical = build('financials', canonical, null).physicalRecord;
  const roundTrip = normalize('financials', physical, contract);
  assert.equal(roundTrip.Financial_ID, 'FIN-C1');
  assert.equal(roundTrip.Budget_Amount, 0);
  assert.equal(roundTrip.Committed_Amount, 0);
  assert.equal(roundTrip.Actual_Spend, 0);
});

test('legacy-only Financial schema preserves ambiguous committed values without canonical reinterpretation', () => {
  const contract = financialContract([
    'Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget',
    'Committed_Cost', 'Actual_Expenditure', 'Payment_Status', 'Payment_Milestone', 'Remaining_Budget'
  ]);
  const existing = {
    Financial_Record_ID: 'FIN-L1', Project_ID: 'PRJ-1', Budget_Category: 'Old',
    Approved_Budget: 10, Committed_Cost: 2, Actual_Expenditure: 1,
    Payment_Status: 'Partially Paid', Payment_Milestone: 'Advance', Remaining_Budget: 7
  };
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const patch = build('financials', {
    Financial_ID: 'FIN-L1', Project_ID: 'PRJ-1', Cost_Category: 'Capex',
    Budget_Amount: 100, Actual_Spend: 10,
    Financial_Status: '', Remarks: ''
  }, existing).physicalRecord;
  const persisted = Object.assign({}, existing, patch);
  const roundTrip = normalize('financials', persisted, contract);
  assert.equal(roundTrip.Financial_ID, 'FIN-L1');
  assert.equal(roundTrip.Budget_Amount, 100);
  assert.equal(roundTrip.Committed_Amount, undefined);
  assert.equal(roundTrip.Committed_Cost, 2);
  assert.equal(roundTrip.Actual_Spend, 10);
  assert.equal(roundTrip.Payment_Status, 'Partially Paid');
  assert.equal(roundTrip.Payment_Milestone, 'Advance');
  assert.equal(roundTrip.Remaining_Budget, 7);
  assert.equal(persisted.Financial_Record_ID, 'FIN-L1');
});

test('canonical-only Procurement schema round-trips explicit delivery status', () => {
  const contract = procurementContract([
    'Procurement_ID', 'Project_ID', 'PO_Or_Reference', 'Item_Description',
    'Vendor_Or_Carrier', 'Quantity', 'Unit_Cost', 'Total_Cost',
    'Expected_Delivery_Date', 'Delivery_Status', 'Remarks'
  ]);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const canonical = {
    Procurement_ID: 'PRC-C1', Project_ID: 'PRJ-1', PO_Or_Reference: 'PO-1',
    Item_Description: 'Cable', Vendor_Or_Carrier: 'Supplier A',
    Quantity: 0, Unit_Cost: 0, Total_Cost: 0,
    Expected_Delivery_Date: '', Delivery_Status: 'Pending', Remarks: ''
  };
  const physical = build('procurement', canonical, null).physicalRecord;
  const roundTrip = normalize('procurement', physical, contract);
  assert.equal(roundTrip.Procurement_ID, 'PRC-C1');
  assert.equal(roundTrip.Quantity, 0);
  assert.equal(roundTrip.Delivery_Status, 'Pending');
});

test('legacy-only Procurement schema preserves staged quantities and logistics status without false mapping', () => {
  const contract = procurementContract([
    'Procurement_ID', 'Project_ID', 'Purchase_Order_Number', 'Item_Description',
    'Supplier_Or_Vendor', 'Required_Quantity', 'Ordered_Quantity',
    'Delivered_Quantity', 'Outstanding_Quantity', 'Manufacturing_Status',
    'Logistics_Status', 'Expected_Delivery_Date', 'Remarks'
  ]);
  const existing = {
    Procurement_ID: 'PRC-L1', Project_ID: 'PRJ-1',
    Purchase_Order_Number: 'PO-OLD', Item_Description: 'Cable',
    Supplier_Or_Vendor: 'Supplier A', Required_Quantity: 100,
    Ordered_Quantity: 80, Delivered_Quantity: 20, Outstanding_Quantity: 60,
    Manufacturing_Status: 'Complete', Logistics_Status: 'Delayed',
    Expected_Delivery_Date: '2026-12-30', Remarks: 'Keep stage values'
  };
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: () => contract });
  const patch = build('procurement', {
    Procurement_ID: 'PRC-L1', Project_ID: 'PRJ-1',
    PO_Or_Reference: 'PO-UPDATED', Item_Description: 'Cable',
    Vendor_Or_Carrier: 'Supplier B', Quantity: '', Unit_Cost: '',
    Total_Cost: '', Delivery_Status: '', Remarks: 'Updated note'
  }, existing).physicalRecord;
  const persisted = Object.assign({}, existing, patch);
  const roundTrip = normalize('procurement', persisted, contract);
  assert.equal(roundTrip.PO_Or_Reference, 'PO-UPDATED');
  assert.equal(roundTrip.Vendor_Or_Carrier, 'Supplier B');
  assert.equal(roundTrip.Required_Quantity, 100);
  assert.equal(roundTrip.Ordered_Quantity, 80);
  assert.equal(roundTrip.Delivered_Quantity, 20);
  assert.equal(roundTrip.Outstanding_Quantity, 60);
  assert.equal(roundTrip.Logistics_Status, 'Delayed');
  assert.equal(roundTrip.Delivery_Status, undefined);
  assert.throws(() => build('procurement', {
    Procurement_ID: 'PRC-L1', Project_ID: 'PRJ-1', Quantity: 100,
    Unit_Cost: 2, Total_Cost: 200, Delivery_Status: 'Pending'
  }, existing), /cannot safely store.*Quantity.*Unit_Cost.*Total_Cost.*Delivery_Status/);
});

test('mixed Procurement schema mirrors only approved PO and vendor aliases', () => {
  const contract = procurementContract([
    'Procurement_ID', 'Project_ID', 'PO_Or_Reference', 'Purchase_Order_Number',
    'Vendor_Or_Carrier', 'Supplier_Or_Vendor', 'Item_Description'
  ]);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const result = build('procurement', {
    Procurement_ID: 'PRC-M1', Project_ID: 'PRJ-1',
    PO_Or_Reference: 'PO-2', Vendor_Or_Carrier: 'Carrier B',
    Item_Description: 'Vessel charter'
  }, null).physicalRecord;
  assert.equal(result.PO_Or_Reference, 'PO-2');
  assert.equal(result.Purchase_Order_Number, 'PO-2');
  assert.equal(result.Vendor_Or_Carrier, 'Carrier B');
  assert.equal(result.Supplier_Or_Vendor, 'Carrier B');
});

test('duplicate Procurement identities fail closed and remain project scoped in diagnostics', () => {
  const contract = procurementContract(['Procurement_ID', 'Project_ID', 'Logistics_Status']);
  const find = loadFunction('findPhase10RecordRowById_', {
    getPhase10StorageContract_: () => contract,
    getTableRecords_: () => [
      { _rowIndex: 2, Procurement_ID: 'PRC-1', Project_ID: 'PRJ-1' },
      { _rowIndex: 8, Procurement_ID: 'PRC-1', Project_ID: 'PRJ-2' }
    ],
    normalizePhase10Record_: (_kind, row) => row
  });
  assert.throws(() => find('procurement', 'PRC-1'), /Duplicate Phase 10 identity/);
  const diagnostics = loadFunction('buildPhase10SchemaDiagnostics_', {
    normalizePhase10Record_: (_kind, row) => row
  });
  const result = diagnostics('procurement', [
    { _rowIndex: 2, Procurement_ID: 'PRC-1', Project_ID: 'PRJ-1' },
    { _rowIndex: 8, Procurement_ID: 'PRC-1', Project_ID: 'PRJ-2' }
  ], 'PRJ-1', contract);
  assert.equal(result.duplicateIdentityCount, 0);
});

test('procurement status summary distinguishes unknown delivery status from delayed logistics', () => {
  const summarize = loadFunction('summarizePhase10ProcurementStatus_', {});
  const result = summarize([
    { Delivery_Status: 'Delivered', Logistics_Status: 'Delayed' },
    { Delivery_Status: 'In Transit', Logistics_Status: 'On Schedule' },
    { Logistics_Status: 'Delayed' },
    { Delivery_Status: '' }
  ], ['Delivery_Status', 'Logistics_Status']);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    deliveryStatusFieldAvailable: true,
    openShipmentsCount: 1,
    unclassifiedDeliveryStatusCount: 2,
    delayedLogisticsCount: 2
  });
  const procurementApi = extractFunction(code, 'apiGetProcurementFinancialData');
  assert.match(procurementApi, /deliveryStatusFieldAvailable:\s*procurementStatusSummary\.deliveryStatusFieldAvailable/,
    'Procurement API summary must expose the helper-derived field-availability flag');
  const legacyOnly = summarize([{ Logistics_Status: 'Delayed' }], ['Logistics_Status']);
  assert.equal(legacyOnly.deliveryStatusFieldAvailable, false);
  assert.equal(legacyOnly.openShipmentsCount, 0);
  assert.equal(legacyOnly.unclassifiedDeliveryStatusCount, 0);
  assert.equal(legacyOnly.delayedLogisticsCount, 1);
  const sourceCode = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  assert.match(sourceCode, /category: 'Logistics Delay'/);
  assert.doesNotMatch(code, /Delivery_Status \|\| pr\.Status \|\| 'Pending'/);
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /Delivery_Status/);
  assert.match(html, /Logistics_Status/);
  assert.match(html, /Not recorded/);
  assert.match(html, /unclassifiedDeliveryStatusCount/);
});


test('reconciliation export rows are project scoped metadata and omit all cell values', () => {
  const build = loadFunction('buildPhase10ReconciliationExportRows_', {});
  const diagnostics = {
    aliasConflicts: [{ recordId: 'FIN-SENSITIVE-ID', row: 12, fields: ['Budget_Amount / Approved_Budget'] }],
    identityConflicts: [{ recordId: 'FIN-OTHER-ID', row: 13, values: [
      { header: 'Financial_ID', value: 'FIN-SECRET-A' },
      { header: 'Financial_Record_ID', value: 'FIN-SECRET-B' }
    ] }],
    duplicateIdentities: [{ recordId: 'FIN-DUPLICATE-ID', rows: [14, 15] }]
  };
  const contract = {
    tab: 'Financial_Monitoring',
    preferredIdentityHeader: 'Financial_ID',
    identityHeaders: ['Financial_ID', 'Financial_Record_ID']
  };
  const rows = build('financials', diagnostics, contract, 'PRJ-1');
  assert.equal(rows.length, 3);
  assert.equal(rows[0].rowNumber, 12);
  assert.equal(rows[1].fields, 'Financial_ID / Financial_Record_ID');
  assert.equal(rows[2].rowNumber, '14 / 15');
  const serialized = JSON.stringify(rows);
  for (const secret of ['FIN-SENSITIVE-ID', 'FIN-OTHER-ID', 'FIN-SECRET-A', 'FIN-SECRET-B', 'FIN-DUPLICATE-ID']) {
    assert.equal(serialized.includes(secret), false, 'export metadata must not expose ' + secret);
  }
  assert.equal(rows.every(row => row.projectId === 'PRJ-1'), true);
});

test('reconciliation CSV cell escaping, formula safety and API permission scope are explicit', () => {
  const cell = loadFunction('phase10CsvCell_', {});
  assert.equal(cell('field, with "quotes"'), '"field, with ""quotes"""');
  assert.equal(cell('=HYPERLINK("https://example.invalid","open")'), "\"'=HYPERLINK(\"\"https://example.invalid\"\",\"\"open\"\")\"");
  assert.equal(cell(' +SUM(A1:A2)'), "\"' +SUM(A1:A2)\"");
  assert.equal(cell('-1'), "\"'-1\"");
  assert.equal(cell('@cmd'), "\"'@cmd\"");
  const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  assert.match(code, /function phase10CsvCell_\(value\)/);
  const api = extractFunction(code, 'apiExportPhase10ReconciliationReport');
  assert.match(api, /return withPhase10MutationLock_\(function \(\)/);
  assert.match(api, /assertPermission_\('Procurement_Logistics', 'view', pid\)/);
  assert.match(api, /assertPermission_\('Financial_Monitoring', 'view', pid\)/);
  assert.match(api, /includesCellValues: false/);
  assert.match(api, /truncated: Boolean\(procurementDiagnostics\.truncated \|\| financialDiagnostics\.truncated\)/);
  assert.match(api, /maxExamplesPerIssueType: 50/);
  assert.match(api, /buildPhase10ReconciliationExportRows_/);
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /Download Redacted Reconciliation CSV/);
  assert.match(html, /\.apiExportPhase10ReconciliationReport\(projectId\)/);
  assert.match(html, /if \(res\.truncated\)/);
});


test('sample workbook Phase 10 headers remain legacy-only and block unsupported form writes', () => {
  const procurementHeaders = [
    'Procurement_ID', 'Project_ID', 'Related_Main_WBS_ID', 'Related_Sub_WBS_ID',
    'Item_Description', 'Item_Category', 'Supplier_Or_Vendor', 'Purchase_Order_Number',
    'Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Outstanding_Quantity',
    'Manufacturing_Status', 'Expected_Delivery_Date', 'Actual_Delivery_Date',
    'Logistics_Status', 'Remarks'
  ];
  const financialHeaders = [
    'Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget',
    'Actual_Expenditure', 'Committed_Cost', 'Remaining_Budget', 'Forecast_Cost',
    'Cost_Variance', 'Payment_Milestone', 'Payment_Status', 'Remarks'
  ];
  const procurement = loadFunction('getPhase10WriteCompatibility_', {
    getPhase10StorageContract_: () => procurementContract(procurementHeaders)
  })('procurement');
  const financial = loadFunction('getPhase10WriteCompatibility_', {
    getPhase10StorageContract_: () => financialContract(financialHeaders)
  })('financials');
  assert.equal(procurement.canWrite, false);
  assert.equal(financial.canWrite, false);
  assert.deepEqual(Array.from(procurement.availableHeaders), procurementHeaders);
  assert.deepEqual(Array.from(financial.availableHeaders), financialHeaders);
  assert.ok(procurement.unsupportedFields.includes('Unit_Of_Measure'));
  assert.ok(procurement.unsupportedFields.includes('Unit_Cost'));
  assert.ok(procurement.unsupportedFields.includes('Total_Cost'));
  assert.ok(procurement.unsupportedFields.includes('Delivery_Status'));
  assert.ok(financial.unsupportedFields.includes('Financial_Status'));
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  for (const field of ['Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Outstanding_Quantity',
    'Manufacturing_Status', 'Actual_Delivery_Date', 'Logistics_Status', 'Remaining_Budget',
    'Forecast_Cost', 'Cost_Variance', 'Payment_Milestone', 'Payment_Status']) {
    assert.ok(html.includes(field), 'schema-aware read view must support ' + field);
  }
  assert.match(html, /Calculated Budget − Actual/);
  assert.match(html, /Forecast Variance \(Budget − Forecast\)/);
  assert.doesNotMatch(html, /<td class="py-2 px-3">\$\{p\.Quantity \?\? 0\}<\/td>/);
});

function runPhase10CrudRoundTrip(kind) {
  const procurement = kind === 'procurement';
  const headers = procurement
    ? ['Procurement_ID','Project_ID','Main_WBS_ID','PO_Or_Reference','Item_Description','Item_Category',
       'Vendor_Or_Carrier','Required_Quantity','Ordered_Quantity','Unit_Of_Measure','Delivered_Quantity',
       'Outstanding_Quantity','Unit_Cost','Total_Cost','Expected_Delivery_Date','Actual_Delivery_Date',
       'Manufacturing_Status','Delivery_Status','Logistics_Status','Remarks']
    : ['Financial_ID','Project_ID','Main_WBS_ID','Cost_Category','Line_Item_Description','Budget_Amount',
       'Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance','Financial_Status',
       'Payment_Milestone','Payment_Status','Transaction_Date','Remarks'];
  const contract = procurement ? procurementContract(headers) : financialContract(headers);
  const rows = [];
  const audits = [];
  let sequence = 0, lockHeld = false;
  const lock = {
    hasLock: () => lockHeld,
    waitLock: () => { lockHeld = true; },
    releaseLock: () => { lockHeld = false; }
  };
  const getContract = () => contract;
  const getRows = () => rows.map((row, index) => Object.assign({}, row, { _rowIndex: index + 2 }));
  const normalize = loadFunction('normalizePhase10Record_', { getPhase10StorageContract_: getContract });
  const find = loadFunction('findPhase10RecordRowById_', {
    getPhase10StorageContract_: getContract,
    getTableRecords_: getRows,
    normalizePhase10Record_: normalize
  });
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: getContract });
  const deleteRow = rowNumber => {
    assert.equal(lockHeld, true, 'mutation lock must remain held during delete');
    rows.splice(rowNumber - 2, 1);
  };
  const fakeSheet = {
    getLastColumn: () => headers.length,
    deleteRow,
    insertRowBefore: rowNumber => rows.splice(rowNumber - 2, 0, {}),
    getRange: (rowNumber, column, rowCount, columnCount) => ({
      getValues: () => [headers.map(header => (rows[rowNumber - 2] || {})[header] ?? '')],
      getFormulas: () => [headers.map(() => '')],
      setValues: values => {
        const row = rows[rowNumber - 2] || {};
        headers.forEach((header, index) => { row[header] = values[0][index]; });
        rows[rowNumber - 2] = row;
      },
      setFormula: () => {}
    })
  };
  const update = (tab, idColumn, id, patch) => {
    assert.equal(lockHeld, true, 'mutation lock must remain held during update');
    const row = rows.find(item => String(item[idColumn]) === String(id));
    assert.ok(row, 'update must locate the physical row by its resolved identity column');
    Object.assign(row, patch);
  };
  const insert = (tab, physical) => {
    assert.equal(lockHeld, true, 'mutation lock must remain held during insert');
    rows.push(Object.assign({}, physical));
  };
  const getSpreadsheet = () => ({ getSheetByName: () => fakeSheet });
  const withLock = loadFunction('withPhase10MutationLock_', { LockService: { getScriptLock: () => lock } });
  const deleteByIdentity = loadFunction('deletePhase10RowByIdentity_', {
    getTableRecords_: getRows, getMasterSpreadsheet_: getSpreadsheet, invalidateTableCache_: () => {}
  });
  const restoreDeleted = loadFunction('restorePhase10DeletedRow_', {
    getMasterSpreadsheet_: getSpreadsheet, invalidateTableCache_: () => {}
  });
  const globals = {
    getPhase10StorageContract_: getContract,
    getPhase10WriteCompatibility_: loadFunction('getPhase10WriteCompatibility_', { getPhase10StorageContract_: getContract }),
    assertPhase10ModuleScope_: () => true,
    resolvePhase10TabName_: () => contract.tab,
    withPhase10MutationLock_: withLock,
    deletePhase10RowByIdentity_: deleteByIdentity,
    restorePhase10DeletedRow_: restoreDeleted,
    invalidateTableCache_: () => {},
    findPhase10RecordRowById_: find,
    buildPhase10PhysicalRecord_: build,
    assertPermission_: (module, action, projectId) => ({ module, action, projectId }),
    assertRecordProjectOwnership_: (record, projectId) => {
      if (String(record.Project_ID) !== String(projectId)) throw new Error('Project ownership mismatch');
    },
    generateNextId_: (tab, column, prefix) => prefix + '-' + String(++sequence).padStart(4, '0'),
    updateRecordById_: update,
    insertRecord_: insert,
    getTableRecords_: getRows,
    getMasterSpreadsheet_: getSpreadsheet,
    writeAuditLog_: (ctx, action) => {
      assert.equal(lockHeld, true, 'mutation lock must remain held during audit');
      audits.push(action);
    }
  };
  const save = loadFunction(procurement ? 'apiSaveProcurementItem' : 'apiSaveFinancialItem', globals);
  const remove = loadFunction(procurement ? 'apiDeleteProcurementItem' : 'apiDeleteFinancialItem', globals);
  const firstPayload = procurement ? {
    Item_Description: 'Fiber cable', Item_Category: 'Material', PO_Or_Reference: 'PO-1',
    Vendor_Or_Carrier: 'Vendor A', Required_Quantity: 20, Ordered_Quantity: 10,
    Unit_Of_Measure: 'km', Delivered_Quantity: 3, Unit_Cost: 2,
    Expected_Delivery_Date: '2027-01-10', Manufacturing_Status: 'In Production',
    Delivery_Status: 'In Transit', Logistics_Status: 'On Schedule'
  } : {
    Cost_Category: 'Capex', Line_Item_Description: 'Cable supply',
    Budget_Amount: 100, Committed_Amount: 30, Actual_Spend: 10,
    Forecast_Cost: 120, Financial_Status: 'On Track', Payment_Milestone: 'Delivery',
    Payment_Status: 'Pending', Transaction_Date: '2026-12-22'
  };
  const created = save('PRJ-1', firstPayload);
  const id = procurement ? created.item.Procurement_ID : created.item.Financial_ID;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Project_ID, 'PRJ-1');
  assert.equal(audits.length, 1);
  assert.equal(lockHeld, false, 'mutation lock must be released after create');

  const updatePayload = Object.assign({}, firstPayload, procurement
    ? { Procurement_ID: id, Ordered_Quantity: 12, Delivered_Quantity: 4, Unit_Cost: 2, Delivery_Status: 'Delivered' }
    : { Financial_ID: id, Budget_Amount: 120, Actual_Spend: 15, Forecast_Cost: 110 });
  const updated = save('PRJ-1', updatePayload);
  assert.equal(updated.success, true);
  assert.equal(rows.length, 1);
  if (procurement) {
    assert.equal(rows[0].Ordered_Quantity, 12);
    assert.equal(rows[0].Outstanding_Quantity, 8);
    assert.equal(rows[0].Total_Cost, 24);
    assert.equal(created.item.Outstanding_Quantity, 7);
    assert.equal(created.item.Total_Cost, 20);
  } else {
    assert.equal(rows[0].Budget_Amount, 120);
    assert.equal(rows[0].Remaining_Budget, 75);
    assert.equal(rows[0].Cost_Variance, 10);
    assert.equal(created.item.Remaining_Budget, 60);
    assert.equal(created.item.Cost_Variance, -20);
  }
  assert.equal(audits.length, 2);
  assert.equal(lockHeld, false, 'mutation lock must be released after update');

  assert.equal(remove('PRJ-1', id).success, true);
  assert.equal(rows.length, 0);
  assert.equal(audits.length, 3);
  assert.equal(lockHeld, false, 'mutation lock must be released after delete');
}

test('Procurement API create-update-delete round trip works against isolated canonical-schema mocks', () => {
  runPhase10CrudRoundTrip('procurement');
});

test('Phase 10 Module references must be active and belong to the same Project', () => {
  let module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: false };
  const check = loadFunction('assertPhase10ModuleScope_', {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Module' } },
    findRecordRowById_: (tab, field, id) => {
      assert.equal(tab, 'Module');
      assert.equal(field, 'Main_WBS_ID');
      assert.equal(id, 'MOD-1');
      return module;
    },
    isTruthySheetFlag_: value => value === true || String(value).toUpperCase() === 'TRUE'
  });
  assert.equal(check('PRJ-1', 'MOD-1'), true);
  assert.equal(check('PRJ-1', ''), true);
  assert.throws(() => check('PRJ-2', 'MOD-1'), /active and belong to the same Project/);
  module = { Main_WBS_ID: 'MOD-1', Project_ID: 'PRJ-1', Is_Archived: true };
  assert.throws(() => check('PRJ-1', 'MOD-1'), /active and belong to the same Project/);
});


test('Financial API preserves unknown committed amount and withholds dependent Remaining Budget', () => {
  const headers = ['Financial_ID','Project_ID','Main_WBS_ID','Cost_Category','Line_Item_Description','Budget_Amount',
    'Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance','Financial_Status',
    'Payment_Milestone','Payment_Status','Transaction_Date','Remarks'];
  const contract = financialContract(headers);
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  let saved = null;
  const save = loadFunction('apiSaveFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    getPhase10StorageContract_: () => contract,
    getPhase10WriteCompatibility_: () => ({ canWrite: true, unsupportedFields: [] }),
    assertPhase10ModuleScope_: () => true,
    buildPhase10PhysicalRecord_: build,
    assertPermission_: () => ({}),
    generateNextId_: () => 'FIN-UNKNOWN',
    insertRecord_: (tab, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Cost_Category: 'Capex', Budget_Amount: 100, Committed_Amount: '',
    Actual_Spend: 20, Forecast_Cost: 110
  });
  assert.equal(result.item.Committed_Amount, '');
  assert.equal(result.item.Remaining_Budget, '');
  assert.equal(result.item.Cost_Variance, -10);
  assert.equal(saved.Committed_Amount, '');
  assert.equal(saved.Remaining_Budget, '');
});


test('Financial API create-update-delete round trip works against isolated canonical-schema mocks', () => {
  runPhase10CrudRoundTrip('financials');
});

test('Phase 10 API updates reject cross-project records before any physical write', () => {
  const contract = financialContract([
    'Financial_ID','Project_ID','Main_WBS_ID','Cost_Category','Line_Item_Description','Budget_Amount',
    'Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance','Financial_Status',
    'Payment_Milestone','Payment_Status','Transaction_Date','Remarks'
  ]);
  let writes = 0;
  const existing = {
    Financial_ID: 'FIN-1', Project_ID: 'PRJ-OTHER', Cost_Category: 'Capex',
    Budget_Amount: 10, Committed_Amount: 0, Actual_Spend: 0, Financial_Status: 'On Track',
    _phase10PhysicalIdColumn: 'Financial_ID', _phase10PhysicalId: 'FIN-1'
  };
  const save = loadFunction('apiSaveFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    getPhase10StorageContract_: () => contract,
    getPhase10WriteCompatibility_: () => ({ canWrite: true, unsupportedFields: [] }),
    assertPhase10ModuleScope_: () => true,
    findPhase10RecordRowById_: () => existing,
    assertRecordProjectOwnership_: () => { throw new Error('Financial item does not belong to the active project.'); },
    assertPermission_: () => ({})
  });
  assert.throws(() => save('PRJ-1', {
    Financial_ID: 'FIN-1', Cost_Category: 'Capex',
    Budget_Amount: 20, Committed_Amount: 0, Actual_Spend: 0
  }), /does not belong to the active project/);
  assert.equal(writes, 0);
});


test('Procurement summary does not count absent Delivery_Status column as unclassified rows', () => {
  const summarize = loadFunction('summarizePhase10ProcurementStatus_', {});
  const result = summarize([
    { Logistics_Status: 'Delayed' },
    { Logistics_Status: 'On Schedule' }
  ], ['Procurement_ID', 'Logistics_Status']);
  assert.equal(result.deliveryStatusFieldAvailable, false);
  assert.equal(result.openShipmentsCount, 0);
  assert.equal(result.unclassifiedDeliveryStatusCount, 0);
  assert.equal(result.delayedLogisticsCount, 1);
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /delivery status not in schema/);
});

test('Phase 10 tables derive their read-only columns from physical headers', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.match(html, /const physicalHeaders = new Set\(compatibility\.availableHeaders \|\| \[\]\)/);
  assert.match(html, /procurementColumns\.push\(\{ key: key, label: key\.replace\(\/_\/g, ' '\) \}\)/);
  assert.ok(html.includes("label: key === 'Cost_Variance' ? 'Forecast Variance (Budget − Forecast)'"));
  assert.match(html, /procurementCell\(p, column\.key\)/);
  assert.match(html, /financialCell\(f, column\.key\)/);
});


test('sample workbook legacy schemas reject Phase 10 create and update attempts without writes', () => {
  const procurementContractValue = procurementContract([
    'Procurement_ID', 'Project_ID', 'Related_Main_WBS_ID', 'Related_Sub_WBS_ID',
    'Item_Description', 'Item_Category', 'Supplier_Or_Vendor', 'Purchase_Order_Number',
    'Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Outstanding_Quantity',
    'Manufacturing_Status', 'Expected_Delivery_Date', 'Actual_Delivery_Date',
    'Logistics_Status', 'Remarks'
  ]);
  const financialContractValue = financialContract([
    'Financial_Record_ID', 'Project_ID', 'Budget_Category', 'Approved_Budget',
    'Actual_Expenditure', 'Committed_Cost', 'Remaining_Budget', 'Forecast_Cost',
    'Cost_Variance', 'Payment_Milestone', 'Payment_Status', 'Remarks'
  ]);
  for (const kind of ['procurement', 'financials']) {
    const contract = kind === 'procurement' ? procurementContractValue : financialContractValue;
    const existing = kind === 'procurement'
      ? { Procurement_ID: 'PRC-OLD', Project_ID: 'PRJ-1', Item_Description: 'Cable', Required_Quantity: 100, Logistics_Status: 'Delayed', _phase10PhysicalIdColumn: 'Procurement_ID', _phase10PhysicalId: 'PRC-OLD' }
      : { Financial_Record_ID: 'FIN-OLD', Project_ID: 'PRJ-1', Budget_Category: 'Capex', Approved_Budget: 100, Payment_Status: 'Pending', _phase10PhysicalIdColumn: 'Financial_Record_ID', _phase10PhysicalId: 'FIN-OLD' };
    let writes = 0;
    const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
    const save = loadFunction(kind === 'procurement' ? 'apiSaveProcurementItem' : 'apiSaveFinancialItem', {
      withPhase10MutationLock_: callback => callback(),
      getPhase10StorageContract_: () => contract,
      getPhase10WriteCompatibility_: () => ({ canWrite: false, unsupportedFields: ['Unit_Of_Measure'] }),
      assertPhase10ModuleScope_: () => true,
      findPhase10RecordRowById_: id => id ? existing : null,
      buildPhase10PhysicalRecord_: build,
      assertPermission_: () => ({}),
      assertRecordProjectOwnership_: () => {},
      generateNextId_: () => kind === 'procurement' ? 'PRC-NEW' : 'FIN-NEW',
      insertRecord_: () => { writes++; },
      updateRecordById_: () => { writes++; },
      writeAuditLog_: () => { writes++; }
    });
    const payload = kind === 'procurement'
      ? { Item_Description: 'New cable', Quantity: 0, Unit_Cost: 0, Total_Cost: 0, Delivery_Status: 'Pending' }
      : { Cost_Category: 'Capex', Budget_Amount: 100, Committed_Amount: 0, Actual_Spend: 0 };
    assert.throws(() => save('PRJ-1', payload), /schema is not ready for safe writes|cannot safely store/);
    const updatePayload = Object.assign({}, payload, kind === 'procurement'
      ? { Procurement_ID: 'PRC-OLD' }
      : { Financial_ID: 'FIN-OLD' });
    assert.throws(() => save('PRJ-1', updatePayload), /schema is not ready for safe writes|cannot safely store/);
    assert.equal(writes, 0, kind + ' legacy schema must not receive a physical write or audit event');
  }
});


test('Phase 10 create and update restore prior state when audit logging fails', () => {
  const contract = financialContract([
    'Financial_ID','Project_ID','Main_WBS_ID','Cost_Category','Line_Item_Description','Budget_Amount',
    'Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance','Financial_Status',
    'Payment_Milestone','Payment_Status','Transaction_Date','Remarks'
  ]);
  const rows = [];
  const build = loadFunction('buildPhase10PhysicalRecord_', { getPhase10StorageContract_: () => contract });
  const create = loadFunction('apiSaveFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    getPhase10StorageContract_: () => contract,
    getPhase10WriteCompatibility_: () => ({ canWrite: true, unsupportedFields: [] }),
    assertPhase10ModuleScope_: () => true,
    findPhase10RecordRowById_: () => null,
    buildPhase10PhysicalRecord_: build,
    assertPermission_: () => ({}),
    generateNextId_: () => 'FIN-NEW',
    insertRecord_: (tab, record) => rows.push(Object.assign({}, record)),
    deletePhase10RowByIdentity_: (tab, idColumn, id) => {
      const index = rows.findIndex(row => row[idColumn] === id);
      if (index < 0) throw new Error('rollback row not found');
      rows.splice(index, 1);
    },
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.throws(() => create('PRJ-1', {
    Cost_Category: 'Capex', Budget_Amount: 100,
    Committed_Amount: 20, Actual_Spend: 10, Financial_Status: 'On Track'
  }), /creation was rolled back/);
  assert.equal(rows.length, 0);

  const existing = {
    Financial_ID: 'FIN-1', Project_ID: 'PRJ-1', Cost_Category: 'Capex',
    Budget_Amount: 100, Committed_Amount: 20, Actual_Spend: 10,
    Financial_Status: 'On Track', _phase10PhysicalIdColumn: 'Financial_ID',
    _phase10PhysicalId: 'FIN-1'
  };
  rows.push(Object.assign({}, existing));
  const update = loadFunction('apiSaveFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    getPhase10StorageContract_: () => contract,
    getPhase10WriteCompatibility_: () => ({ canWrite: true, unsupportedFields: [] }),
    assertPhase10ModuleScope_: () => true,
    findPhase10RecordRowById_: () => Object.assign({}, rows[0]),
    buildPhase10PhysicalRecord_: () => ({ physicalRecord: {
      Financial_ID: 'FIN-1', Project_ID: 'PRJ-1', Cost_Category: 'Capex',
      Budget_Amount: 200, Committed_Amount: 20, Actual_Spend: 10,
      Financial_Status: 'On Track'
    }}),
    assertPermission_: () => ({}),
    assertRecordProjectOwnership_: () => {},
    updateRecordById_: (tab, idColumn, id, patch) => {
      Object.assign(rows.find(row => row[idColumn] === id), patch);
    },
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.throws(() => update('PRJ-1', {
    Financial_ID: 'FIN-1', Cost_Category: 'Capex',
    Budget_Amount: 200, Committed_Amount: 20, Actual_Spend: 10
  }), /update was rolled back/);
  assert.equal(rows[0].Budget_Amount, 100);
});

test('Phase 10 delete restores the original row and formulas when audit logging fails', () => {
  const values = ['FIN-1', 'PRJ-1', 'Capex', 100, 20, 10, 'On Track'];
  const formulas = ['', '', '', '=A1', '', '', ''];
  let currentRow = values.slice();
  let currentFormulas = formulas.slice();
  const sheet = {
    getLastColumn: () => values.length,
    deleteRow: () => { currentRow = null; currentFormulas = null; },
    insertRowBefore: () => {
      currentRow = Array(values.length).fill('');
      currentFormulas = Array(values.length).fill('');
    },
    getRange: (row, col, rowCount, colCount) => ({
      getValues: () => [currentRow ? currentRow.slice() : values.slice()],
      getFormulas: () => [currentFormulas ? currentFormulas.slice() : formulas.slice()],
      setValues: rows => { currentRow = rows[0].slice(); },
      setFormula: (formula) => { currentFormulas[3] = formula; }
    })
  };
  const restore = loadFunction('restorePhase10DeletedRow_', {
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {}
  });
  const remove = loadFunction('apiDeleteFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    assertPermission_: () => ({}),
    resolvePhase10TabName_: () => 'Financial_Monitoring',
    findPhase10RecordRowById_: () => ({
      Financial_ID: 'FIN-1', Project_ID: 'PRJ-1', _rowIndex: 2,
      _phase10PhysicalIdColumn: 'Financial_ID', _phase10PhysicalId: 'FIN-1'
    }),
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => {},
    restorePhase10DeletedRow_: restore,
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.throws(() => remove('PRJ-1', 'FIN-1'), /deletion was rolled back/);
  assert.deepEqual(currentRow, values);
  assert.deepEqual(currentFormulas, formulas);
});


test('Phase 10 save endpoints authorize edit/create before looking up record identity', () => {
  let lookups = 0;
  const save = loadFunction('apiSaveFinancialItem', {
    withPhase10MutationLock_: callback => callback(),
    assertPermission_: () => { throw new Error('Permission denied'); },
    findPhase10RecordRowById_: () => { lookups++; return null; }
  });
  assert.throws(() => save('PRJ-1', {
    Financial_ID: 'FIN-SECRET', Cost_Category: 'Capex',
    Budget_Amount: 1, Committed_Amount: 0, Actual_Spend: 0
  }), /Permission denied/);
  assert.equal(lookups, 0, 'unauthorized callers must not learn whether a record ID exists');
});


test('Phase 10 UI data read shares the mutation lock for a consistent snapshot', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  const api = extractFunction(code, 'apiGetProcurementFinancialData');
  assert.match(api, /return withPhase10MutationLock_\(function \(\)/);
  assert.match(api, /schemaCompatibility/);
  assert.match(api, /schemaDiagnostics/);
});


test('downstream Phase 10 consumer readers serialize snapshots with the mutation lock', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  for (const name of [
    'safeGetRecordsBySheetName_', 'safePhase11Records_',
    'safePhase12Rows_', 'safePhase14Rows_'
  ]) {
    const reader = extractFunction(code, name);
    assert.match(reader, /withPhase10MutationLock_\(readRows\)/, name + ' must serialize Phase 10 reads');
  }
  const moduleReport = extractFunction(code, 'apiGetProjectModuleReportData');
  assert.match(moduleReport, /phase10Kind[\s\S]*?withPhase10MutationLock_/);
});


test('Phase 10 create compensates when insert persists then throws', () => {
  const rows = [];
  const globals = {
    getPhase10RowsByIdentity_: (tab, idColumn, id) => rows.filter(row => String(row[idColumn] || '').trim() === String(id || '').trim()),
    invalidateTableCache_: () => {},
    getTableRecords_: () => rows.map(row => Object.assign({}, row)),
    deletePhase10RowByIdentity_: (tab, idColumn, id) => {
      const matches = rows.filter(row => String(row[idColumn]) === String(id));
      if (matches.length !== 1) throw new Error('identity is not unique');
      rows.splice(rows.indexOf(matches[0]), 1);
    }
  };
  const recover = loadFunction('recoverPhase10CreateWriteFailure_', globals);
  rows.push({ Financial_ID: 'FIN-NEW', Project_ID: 'PRJ-1' });
  assert.throws(() => recover('Financial_Monitoring', 'Financial_ID', 'FIN-NEW', 'Financial', new Error('write response lost')), /row was persisted; the new row was removed/);
  assert.equal(rows.length, 0);
});

test('Phase 10 update compensates a partial write but preserves unexpected third-party values', () => {
  const row = { Financial_ID: 'FIN-1', Budget_Amount: 200, Actual_Spend: 10 };
  let updates = 0;
  const globals = {
    getPhase10RowsByIdentity_: (tab, idColumn, id) => String(row[idColumn] || '').trim() === String(id || '').trim() ? [Object.assign({}, row)] : [],
    invalidateTableCache_: () => {},
    getTableRecords_: () => [Object.assign({}, row)],
    updateRecordById_: (tab, idColumn, id, patch) => { updates++; Object.assign(row, patch); }
  };
  const recover = loadFunction('recoverPhase10UpdateWriteFailure_', globals);
  assert.throws(() => recover('Financial_Monitoring', 'Financial_ID', 'FIN-1',
    { Budget_Amount: 200, Actual_Spend: 15 },
    { Budget_Amount: 100, Actual_Spend: 10 },
    'Financial', new Error('write response lost')), /update was restored/);
  assert.equal(row.Budget_Amount, 100);
  assert.equal(row.Actual_Spend, 10);
  assert.equal(updates, 1);

  row.Budget_Amount = 250;
  updates = 0;
  assert.throws(() => recover('Financial_Monitoring', 'Financial_ID', 'FIN-1',
    { Budget_Amount: 200, Actual_Spend: 15 },
    { Budget_Amount: 100, Actual_Spend: 10 },
    'Financial', new Error('concurrent external edit')), /unexpected value/);
  assert.equal(row.Budget_Amount, 250);
  assert.equal(updates, 0);
});

test('Phase 10 delete restores a row when deleteRow removes it and then throws', () => {
  let rows = [];
  const values = ['FIN-1', 'PRJ-1', 'Capex'];
  const formulas = ['', '', ''];
  const sheet = {
    deleteRow: () => { rows = []; throw new Error('delete response lost'); },
    insertRowBefore: () => { rows.push({ Financial_ID: '', Project_ID: '', Cost_Category: '' }); },
    getRange: () => ({
      setValues: data => {
        rows[0] = { Financial_ID: data[0][0], Project_ID: data[0][1], Cost_Category: data[0][2] };
      },
      setFormula: () => {}
    })
  };
  const globals = {
    getPhase10RowsByIdentity_: (tab, idColumn, id) => rows.filter(row => String(row[idColumn] || '').trim() === String(id || '').trim()),
    invalidateTableCache_: () => {},
    getTableRecords_: () => rows.map(row => Object.assign({}, row)),
    restorePhase10DeletedRow_: (tab, index, rowValues, rowFormulas) => {
      sheet.insertRowBefore(index);
      sheet.getRange().setValues([rowValues]);
      rowFormulas.forEach((formula, i) => { if (formula) sheet.getRange().setFormula(formula); });
    }
  };
  const recover = loadFunction('recoverPhase10DeleteWriteFailure_', globals);
  assert.throws(() => recover('Financial_Monitoring', 2, 'Financial_ID', 'FIN-1',
    values, formulas, 'Financial', new Error('delete response lost')), /deletion was restored/);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Financial_ID, 'FIN-1');
});

test('Phase 10 CRUD endpoints route primary write exceptions through compensation guards', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
  for (const name of ['apiSaveProcurementItem', 'apiSaveFinancialItem']) {
    const fn = extractFunction(code, name);
    assert.match(fn, /recoverPhase10UpdateWriteFailure_/);
    assert.match(fn, /recoverPhase10CreateWriteFailure_/);
  }
  for (const name of ['apiDeleteProcurementItem', 'apiDeleteFinancialItem']) {
    assert.match(extractFunction(code, name), /recoverPhase10DeleteWriteFailure_/);
  }
});


test('Procurement and Financial forms use grouped operational layout and purposeful multiline fields', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const standardizer = html.slice(html.indexOf('function standardizeOperationalProjectForm_'), html.indexOf('function enableProjectFormModal_'));
  assert.match(standardizer, /'proc-form', 'fin-form'/);
  assert.match(standardizer, /Item & supplier details/);
  assert.match(standardizer, /Quantities & order value/);
  assert.match(standardizer, /Delivery & fulfillment/);
  assert.match(standardizer, /Cost item details/);
  assert.match(standardizer, /Budget & cost position/);
  assert.match(standardizer, /Payment & transaction details/);
  assert.match(standardizer, /control\.tagName === 'TEXTAREA'/);
  for (const id of ['proc-desc', 'proc-remarks', 'fin-desc', 'fin-remarks']) {
    assert.match(html, new RegExp('<textarea id="' + id + '"'));
  }
  for (const id of ['proc-po', 'proc-required-qty', 'proc-qty', 'proc-uom', 'proc-delivered-qty', 'proc-unit-cost', 'proc-total-cost', 'proc-eta', 'proc-actual-date', 'proc-status', 'fin-budget', 'fin-committed', 'fin-actual', 'fin-forecast', 'fin-milestone', 'fin-payment-status', 'fin-transaction-date']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});
