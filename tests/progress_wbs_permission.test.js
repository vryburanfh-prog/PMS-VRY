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

test('Progress.view without WBS_Schedule.view is denied before any WBS lookup read', () => {
  const composite = loadFunction('assertCompositeSourcePermissions_', {});
  let reads = 0;
  const endpoint = loadFunction('apiGetProgressAndWeeklyReports', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
    assertPermission_: () => ({ role: 'Project Manager', email: 'manager@example.invalid', permissions: { Progress: { view: true } } }),
    assertCompositeSourcePermissions_: composite,
    getTableRecords_: () => { reads++; return []; },
    findRecordRowById_: () => null
  });
  assert.throws(() => endpoint('P1'), /WBS_Schedule/);
  assert.equal(reads, 0);
});

test('Progress and WBS lookup reads proceed when both source permissions are granted', () => {
  const composite = loadFunction('assertCompositeSourcePermissions_', {});
  const ctx = { role: 'Project Manager', email: 'manager@example.invalid', permissions: {
    Progress: { view: true }, WBS_Schedule: { view: true }
  } };
  const reads = [];
  const endpoint = loadFunction('apiGetProgressAndWeeklyReports', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
    assertPermission_: () => ctx,
    assertCompositeSourcePermissions_: composite,
    normalizeRoleName_: role => role,
    normalizeProgressMethod_: method => method || 'Approved Activity Weights',
    getProjectRollupWeightBasis_: () => 'LEGACY_COMPATIBILITY',
    buildProjectWbsProgressProjection_: () => ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', mainWeightById: {}, subWeightById: {}, subProgressById: {}, activityWeightById: {}, activityProgressById: {}, orphanTasks: [] }),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: false, reason: 'NO_ACTIVE_MODULES', rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTaskCount: 0 }),
    getTableRecords_: table => { reads.push(table); return []; },
    findRecordRowById_: () => ({ Project_ID: 'P1', Progress_Method: 'Approved Activity Weights', Rollup_Weight_Basis: 'LEGACY_COMPATIBILITY' })
  });
  const result = endpoint('P1');
  assert.equal(result.success, true);
  assert.deepEqual(reads, ['Progress_Updates', 'Module', 'Activity', 'Task']);
});

test('Progress endpoint declares the separate WBS_Schedule source permission', () => {
  const body = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  assert.match(body, /assertCompositeSourcePermissions_\(progCtx, \['WBS_Schedule'\]\)/);
});
