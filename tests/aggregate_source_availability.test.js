'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'Code.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoSnapshots.gs'), 'utf8')].join('\n');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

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

function sheetReader(sheetExists, readRows) {
  return {
    getMasterSpreadsheet_: () => ({ getSheetByName: name => sheetExists ? { getLastRow: () => 2 } : null }),
    getTableRecords_: readRows || (() => []),
    resolvePhase10TabName_: kind => kind === 'procurement' ? 'Procurement_Logistics' : 'Financial_Monitoring',
    resolvePhase14TabName_: kind => kind === 'procurement' ? 'Procurement_Logistics' : 'Financial_Monitoring',
    resolvePhase18TabName_: () => 'Escalations',
    resolvePhase19TabName_: () => 'PMO_Snapshots',
    PHASE18_HEADERS_: ['Escalation_ID', 'Project_ID'],
    PHASE19_HEADERS_: ['Snapshot_ID', 'Project_ID'],
    ensurePhase18Sheet_: () => ({ getLastRow: () => 2 }),
    ensurePhase19Sheet_: () => ({ getLastRow: () => 2 }),
    assertAncillarySheetHeaders_: () => true
  };
}

test('core aggregate readers preserve a legitimate empty dataset but reject missing or unreadable required tables', () => {
  for (const name of ['safePhase11Records_', 'safePhase14Rows_', 'safePhase12Rows_', 'safePhase15Rows_']) {
    const empty = loadFunction(name, sheetReader(true, () => []));
    assert.deepEqual(Array.from(empty('Projects')), []);
    const missing = loadFunction(name, sheetReader(false));
    assert.throws(() => missing('Projects'), /source unavailable.*Projects/i, name + ' must not turn a missing required table into empty data');
    const failed = loadFunction(name, sheetReader(true, () => { throw new Error('simulated read failure'); }));
    assert.throws(() => failed('Projects'), /source unavailable.*simulated read failure/i, name + ' must propagate a failed read');
  }
});

test('lazy Escalations and PMO Snapshot tabs allow never-created empty state but surface read errors', () => {
  const lazyMissing = sheetReader(false);
  assert.deepEqual(Array.from(loadFunction('readPhase18RowsSafe_', lazyMissing)()), []);
  assert.deepEqual(Array.from(loadFunction('readPhase19RowsSafe_', lazyMissing)()), []);
  const readError = sheetReader(true, () => { throw new Error('schema mismatch'); });
  assert.throws(() => loadFunction('readPhase18RowsSafe_', readError)(), /Escalations source unavailable.*schema mismatch/);
  assert.throws(() => loadFunction('readPhase19RowsSafe_', readError)(), /PMO Snapshots source unavailable.*schema mismatch/);
});

test('Executive Dashboard, Alert Thresholds and Schedule Risk do not return successful zero results after source failure', () => {
  const guard = () => true;
  const ctx = { isGlobalViewer: true, assignedProjectIds: [], permissions: {
    Team_Workload: { view: true }, Progress: { view: true }, Weekly_Reports: { view: true },
    Financial_Monitoring: { view: true }, Procurement_Logistics: { view: true },
    WBS_Schedule: { view: true }, Milestones: { view: true }, Deliverables: { view: true }, Permits: { view: true }
  } };
  const cases = [
    ['apiGetExecutiveDashboardData', 'safePhase11Records_', 'resolvePhase11TabName_'],
    ['apiGetAlertThresholdsData', 'safePhase14Rows_', 'resolvePhase14TabName_'],
    ['apiGetScheduleRiskData', 'safePhase15Rows_', 'resolvePhase15TabName_']
  ];
  for (const [endpointName, readerName, resolverName] of cases) {
    const endpoint = loadFunction(endpointName, {
      assertPrivilegedManagementRole_: () => true,
      assertPermission_: () => ctx,
      assertCompositeSourcePermissions_: guard,
      [resolverName]: name => name,
      [readerName]: () => { throw new Error('source unavailable'); },
      getPhase10StorageContract_: () => ({ headers: [] }),
      withPhase10MutationLock_: fn => fn(),
      normalizePhase10Record_: (_kind, row) => row
    });
    assert.throws(() => endpoint(''), /source unavailable/i, endpointName);
  }
});

test('Procurement alert logic does not infer Delivery_Status from Manufacturing_Status or Logistics_Status', () => {
  const body = extractFunction(code, 'apiGetAlertThresholdsData');
  assert.doesNotMatch(body, /pr\.Delivery_Status/);
  assert.match(body, /pr\.Manufacturing_Status/);
  assert.match(body, /pr\.Logistics_Status/);
  assert.match(body, /deliveryStatusAvailable: false/);
  assert.match(body, /openProcurement: null/);
  assert.match(html, /counts\.deliveryStatusAvailable === false \? '—'/);
  assert.match(html, /no canonical Delivery_Status field/);
});

test('Unified digest preserves unavailable Procurement delivery status instead of reporting zero', () => {
  const body = extractFunction(code, 'apiBuildUnifiedPmoDigest');
  assert.match(body, /Unavailable \(no canonical Delivery_Status field\)/);
  assert.match(body, /aCounts\.openProcurement === null/);
  assert.match(body, /openProcurement: null/);
});

test('Procurement alert logic emits separate manufacturing and logistics delay categories', () => {
  const body = extractFunction(code, 'apiGetAlertThresholdsData');
  assert.match(body, /category: 'Manufacturing Delay'/);
  assert.match(body, /category: 'Logistics Delay'/);
  assert.match(body, /manufacturingDelay: manufacturingDelayCount/);
  assert.match(body, /logisticsDelay: logisticsDelayCount/);
});
