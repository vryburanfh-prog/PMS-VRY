'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const schema = fs.readFileSync(path.join(__dirname, '..', 'DatabaseSchema.gs'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(__dirname, '..', 'ProgressMeasurement.gs'), 'utf8');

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

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const normalize = loadFunction(code, 'normalizeWeeklyReportRecord_', {});

test('Weekly Report canonical fields win while historical aliases remain readable', () => {
  const both = normalize({
    Ongoing_Activities: 'Canonical ongoing',
    Activities_Completed: 'Legacy completed',
    Ongoing_Tasks: 'Legacy task',
    Pending_Activities: 'Canonical pending',
    Pending_Tasks: 'Legacy pending',
    Accomplishments: 'Canonical accomplishment',
    Key_Accomplishments: 'Legacy accomplishment',
    Issues_Encountered: 'Canonical issue',
    Major_Concerns: 'Legacy concern',
    Risks_and_Issues: 'Legacy risk',
    Next_Steps: 'Canonical next',
    Planned_Activities: 'Legacy next',
    Management_Attention_Required: 'Canonical attention',
    Management_Support_Required: 'Legacy support column',
    Management_Support_Needed: 'Legacy UI alias',
    _rowIndex: 12
  });
  assert.equal(both.Ongoing_Activities, 'Canonical ongoing');
  assert.equal(both.Pending_Activities, 'Canonical pending');
  assert.equal(both.Accomplishments, 'Canonical accomplishment');
  assert.equal(both.Issues_Encountered, 'Canonical issue');
  assert.equal(both.Next_Steps, 'Canonical next');
  assert.equal(both.Management_Attention_Required, 'Canonical attention');
  assert.equal(both._rowIndex, undefined);

  const legacy = normalize({
    Activities_Completed: 'Old ongoing',
    Pending_Tasks: 'Old pending',
    Key_Accomplishments: 'Old accomplishments',
    Major_Concerns: 'Old concern',
    Risks_and_Issues: 'Old risk',
    Planned_Activities: 'Old next steps',
    Management_Support_Required: 'Old management support'
  });
  assert.equal(legacy.Ongoing_Activities, 'Old ongoing');
  assert.equal(legacy.Pending_Activities, 'Old pending');
  assert.equal(legacy.Accomplishments, 'Old accomplishments');
  assert.equal(legacy.Issues_Encountered, 'Old concern · Old risk');
  assert.equal(legacy.Next_Steps, 'Old next steps');
  assert.equal(legacy.Management_Attention_Required, 'Old management support');
});

test('Weekly Report save accepts legacy request aliases but writes canonical fields only', () => {
  let saved = null, updated = false;
  const save = loadFunction(code, 'apiSaveWeeklyReport', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    findRecordRowById_: (table, idColumn, id) => {
      if (table === 'Projects') return { Project_ID: 'PRJ-1', Project_Manager: 'PM' };
      return null;
    },
    assertRecordProjectOwnership_: () => true,
    getTableRecords_: () => [],
    buildProjectWbsProgressProjection_: () => ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTasks: [] }),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: true, overallPlanned: 25, overallActual: 20, rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTaskCount: 0 }),
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    getTableRecords_: () => [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    buildProjectWbsProgressProjection_: () => ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', mainWeightById: {}, subWeightById: {}, subProgressById: {}, activityWeightById: {}, activityProgressById: {}, orphanTasks: [] }),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: true, overallPlanned: 25, overallActual: 20, rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTaskCount: 0 }),
    getTableRecords_: () => [],
    buildProjectWbsProgressProjection_: () => ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTasks: [] }),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: true, overallPlanned: 25, overallActual: 20, rollupWeightBasis: 'LEGACY_COMPATIBILITY', orphanTaskCount: 0 }),
    generateNextId_: () => 'WKR-0001',
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    updateRecordById_: () => { updated = true; },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20',
    Ongoing_Tasks: 'Legacy ongoing input',
    Pending_Tasks: 'Legacy pending input',
    Management_Support_Needed: 'Legacy support input',
    Key_Accomplishments: 'Legacy accomplishments input',
    Planned_Activities: 'Legacy next steps input',
    Major_Concerns: 'Legacy concern input'
  });
  assert.equal(result.success, true);
  assert.equal(saved.Ongoing_Activities, 'Legacy ongoing input');
  assert.equal(saved.Pending_Activities, 'Legacy pending input');
  assert.equal(saved.Management_Attention_Required, 'Legacy support input');
  assert.equal(saved.Accomplishments, 'Legacy accomplishments input');
  assert.equal(saved.Next_Steps, 'Legacy next steps input');
  assert.equal(saved.Issues_Encountered, 'Legacy concern input');
  for (const alias of ['Ongoing_Tasks', 'Pending_Tasks', 'Management_Support_Needed',
    'Management_Support_Required', 'Activities_Completed', 'Planned_Activities',
    'Key_Accomplishments', 'Major_Concerns', 'Risks_and_Issues']) {
    assert.equal(Object.prototype.hasOwnProperty.call(saved, alias), false, alias + ' must not be written');
  }
  assert.equal(updated, false);
});


test('Weekly Report API requires both period fields and finite 0–100 progress snapshots', () => {
  let writes = 0;
  const save = loadFunction(code, 'apiSaveWeeklyReport', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    findRecordRowById_: table => table === 'Projects'
      ? { Project_ID: 'PRJ-1', Project_Manager: 'PM', Overall_Planned_Progress: 25, Overall_Actual_Progress: 20 }
      : null,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-0002',
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    insertRecord_: () => { writes++; },
    writeAuditLog_: () => {}
  });
  const base = { Reporting_Week: 'W51', Reporting_Period: '2026-12-14 to 2026-12-20' };
  assert.throws(() => save('PRJ-1', { Reporting_Week: 'W51' }), /Both Reporting Week and Reporting Period are required/);
  for (const value of [NaN, Infinity, -0.1, 100.1, 'not-a-number']) {
    assert.throws(() => save('PRJ-1', Object.assign({}, base, { Overall_Planned_Progress: value })), /finite number between 0 and 100/);
    assert.throws(() => save('PRJ-1', Object.assign({}, base, { Overall_Actual_Progress: value })), /finite number between 0 and 100/);
  }
  assert.equal(writes, 0);
  const valid = save('PRJ-1', Object.assign({}, base, { Overall_Planned_Progress: 0, Overall_Actual_Progress: 100 }));
  assert.equal(valid.success, true);
  assert.equal(writes, 1);
});

test('Weekly Reports module export applies the canonical-first dual-read adapter', () => {
  const exportBody = extractFunction(code, 'apiGetProjectModuleReportData');
  assert.match(exportBody, /if \(key === 'Weekly Reports'\) rows = rows\.map\(normalizeWeeklyReportRecord_\)/);
});

test('Weekly Report reads and Project Overview apply the canonical dual-read adapter', () => {
  const read = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(read, /\.map\(normalizeWeeklyReportRecord_\)/);
  assert.match(overview, /\.map\(normalizeWeeklyReportRecord_\)/);
  assert.match(overview, /Key_Accomplishments: r \? \(r\.Accomplishments \|\| r\.Key_Accomplishments/);
  assert.match(overview, /Ongoing_Activities: r \? \(r\.Ongoing_Activities/);
  assert.match(overview, /Management_Attention_Required: r \? \(r\.Management_Attention_Required/);
  assert.match(overview, /Next_Steps: r \? \(r\.Next_Steps \|\| r\.Planned_Activities/);
  assert.doesNotMatch(overview, /Next_Steps: r \? \(r\.Next_Steps \|\| r\.Planned_Activities \|\| r\.Pending_Activities/);
  assert.match(overview, /Management_Attention_Required: r \? \(r\.Management_Attention_Required/);
});

test('Weekly Report UI submit, display, edit, print and CSV export use canonical fields', () => {
  assert.match(html, /Ongoing_Activities: document\.getElementById\('p8-wk-ongoing'\)\.value/);
  assert.match(html, /Pending_Activities: document\.getElementById\('p8-wk-pending'\)\.value/);
  assert.match(html, /Management_Attention_Required: document\.getElementById\('p8-wk-support'\)\.value/);
  assert.match(html, /r\.Ongoing_Activities/);
  assert.match(html, /r\.Pending_Activities/);
  assert.match(html, /r\.Management_Attention_Required/);
  assert.match(html, /'Ongoing_Activities', 'Accomplishments', 'Pending_Activities'/);
  assert.doesNotMatch(html, /Ongoing_Tasks|Pending_Tasks|Management_Support_Needed/);
});

test('Weekly Reports physical schema retains canonical fields and legacy compatibility columns', () => {
  assert.match(schema, /"Ongoing_Activities"/);
  assert.match(schema, /"Pending_Activities"/);
  assert.match(schema, /"Management_Attention_Required"/);
  assert.match(schema, /"Activities_Completed"/);
  assert.match(schema, /"Planned_Activities"/);
  assert.match(schema, /"Management_Support_Required"/);
});
