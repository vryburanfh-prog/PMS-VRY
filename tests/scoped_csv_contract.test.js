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
  let depth = 1, quote = '', escaped = false, line = false, block = false;
  for (let i = open + 1; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (line) { if (c === '\\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function loadExport(globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, 'apiExportScopedDatasetCsv') +
    '\\nglobalThis.result = apiExportScopedDatasetCsv;').runInContext(sandbox);
  return sandbox.result;
}

function fixture(options = {}) {
  const events = [];
  const ctx = {
    permissions: { Projects: { export: true } },
    isGlobalViewer: true,
    assignedProjectIds: ['PRJ-1']
  };
  const records = {
    projects: [{ Project_ID: 'PRJ-1', Project_Name: 'Project One' }],
    workload: [{ Assigned_Project_ID: 'PRJ-1', Employee_ID: 'EMP-1' }],
    procurement: [{ Project_ID: 'PRJ-1', Procurement_ID: 'PO-1' }],
    financials: [{ Project_ID: 'PRJ-1', Financial_Record_ID: 'FIN-1' }]
  };
  const run = loadExport({
    assertPermission_: (module, action, pid) => { events.push('permission:' + module); return ctx; },
    DB_CONFIG: { TABS: { MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
    getTableRecords_: () => [],
    isTruthySheetFlag_: () => false,
    buildProjectWbsProgressProjection_: () => ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTasks: [] }),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: false, reason: 'NO_ACTIVE_MODULES', rollupWeightBasis: 'LEGACY_COMPATIBILITY' }),
    getProjectRollupWeightBasis_: () => 'LEGACY_COMPATIBILITY',
    resolvePhase10PermCtx_: (action, pid, keys) => { events.push('phase10-permission:' + keys[0]); return ctx; },
    isPhase12AdminCtx_: () => true,
    resolvePhase12TabName_: key => key,
    safePhase12Rows_: name => {
      events.push('read:' + name);
      if (options.readError) throw new Error('source unavailable');
      return options.empty ? [] : (records[name] || []);
    },
    getScopedCsvHeaders_: key => [key + '_header'],
    convertRecordsToCsv_: (rows, headers) => { events.push('serialize'); events.push('headers:' + headers.join(',')); return 'csv:' + rows.length; },
    writeAuditLog_: () => {
      events.push('audit');
      if (options.auditError) throw new Error('audit unavailable');
    }
  });
  return { run, events };
}

test('only the four exact UI dataset keys are accepted and each maps to its intended source', () => {
  for (const [key, tab, module] of [
    ['portfolio', 'projects', 'Projects'],
    ['workload', 'workload', 'Team_Workload'],
    ['procurement', 'procurement', 'Procurement'],
    ['financials', 'financials', 'Financials']
  ]) {
    const f = fixture();
    const result = f.run(key, key === 'portfolio' ? '' : 'PRJ-1');
    assert.equal(result.success, true, key);
    assert.equal(result.dataset, key);
    assert.equal(result.module, module);
    assert.ok(f.events.includes('read:' + tab), key);
    assert.equal(f.events.filter(x => x === 'audit').length, 1, key);
    assert.ok(f.events.indexOf('serialize') < f.events.indexOf('audit'), 'audit follows successful serialization');
  }
});

test('blank, whitespace, padded, unknown and differently-cased dataset keys fail before reads or audits', () => {
  for (const key of ['', '   ', 'unknown', 'Projects', 'Portfolio', ' workload ', 'WORKLOAD', 'project']) {
    const f = fixture();
    assert.throws(() => f.run(key, 'PRJ-1'), /Unsupported CSV dataset key/, JSON.stringify(key));
    assert.equal(f.events.some(x => x.startsWith('read:')), false, JSON.stringify(key));
    assert.equal(f.events.includes('audit'), false, JSON.stringify(key));
  }
});

test('valid zero-row datasets remain successful and are audited after serialization', () => {
  const f = fixture({ empty: true });
  const result = f.run('workload', 'PRJ-1');
  assert.equal(result.success, true);
  assert.equal(result.rowCount, 0);
  assert.equal(result.csvContent, 'csv:0');
  assert.ok(f.events.indexOf('serialize') < f.events.indexOf('audit'));
});

test('unavailable source reads throw and do not write a successful export audit', () => {
  const f = fixture({ readError: true });
  assert.throws(() => f.run('portfolio', ''), /source unavailable/);
  assert.equal(f.events.includes('audit'), false);
});

test('audit failure after serialization returns an explicit uncertain non-download result', () => {
  const f = fixture({ auditError: true });
  const result = f.run('portfolio', '');
  assert.equal(result.success, false);
  assert.equal(result.uncertain, true);
  assert.match(result.error, /audit persistence could not be confirmed/);
  assert.equal(Object.prototype.hasOwnProperty.call(result, 'csvContent'), false);
  assert.ok(f.events.indexOf('serialize') < f.events.indexOf('audit'));
});

test('permission denial is surfaced and never converted to an empty CSV or audited success', () => {
  const f = fixture();
  const denied = loadExport({
    assertPermission_: () => { f.events.push('permission-denied'); throw new Error('Permission denied'); },
    resolvePhase10PermCtx_: () => { f.events.push('phase10-permission-denied'); throw new Error('Permission denied'); },
    isPhase12AdminCtx_: () => false,
    resolvePhase12TabName_: key => key,
    safePhase12Rows_: () => { f.events.push('read'); return []; },
    convertRecordsToCsv_: () => { f.events.push('serialize'); return ''; },
    writeAuditLog_: () => f.events.push('audit')
  });
  assert.throws(() => denied('workload', 'PRJ-1'), /Permission denied/);
  assert.equal(f.events.includes('read'), false);
  assert.equal(f.events.includes('audit'), false);
});


function loadCsvSerializer() {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, 'convertRecordsToCsv_') + '\\nglobalThis.result = convertRecordsToCsv_;').runInContext(sandbox);
  return sandbox.result;
}

test('CSV serialization preserves typed negative numbers but neutralizes formula-like text', () => {
  const serialize = loadCsvSerializer();
  const csv = serialize([{
    Negative_Amount: -2500.75,
    Negative_Text: '-2500+SUM(A1:A2)',
    Formula_Text: '=IMPORTXML("https://example.invalid","//x")',
    Plus_Text: '+cmd',
    At_Text: '@SUM(A1:A2)'
  }]);
  const lines = csv.split('\\r\\n');
  assert.equal(lines[1].split(',')[0], '-2500.75');
  assert.equal(lines[1].split(',')[1], "'-2500+SUM(A1:A2)");
  assert.ok(csv.includes("'=IMPORTXML"));
  assert.ok(csv.includes("'+cmd"));
  assert.ok(csv.includes("'@SUM"));
});

test('zero-row CSV exports retain the expected dataset header contract', () => {
  const serialize = loadCsvSerializer();
  assert.equal(serialize([], ['Project_ID', 'Cost_Category', 'Cost_Variance']), 'Project_ID,Cost_Category,Cost_Variance');
});

test('zero-row export passes its schema header set to the serializer', () => {
  const f = fixture({ empty: true });
  const result = f.run('financials', 'PRJ-1');
  assert.equal(result.success, true);
  assert.ok(f.events.includes('headers:financials_header'));
});
