'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const ui = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const roadmap = fs.readFileSync(path.join(__dirname, '..', 'docs', 'modernization', 'ROADMAP.md'), 'utf8');
const start = source.indexOf('function buildAppsScriptBaselineSummary_(');
const open = source.indexOf('{', start);
let depth = 0, end = -1;
for (let i = open; i < source.length; i += 1) {
  if (source[i] === '{') depth += 1;
  if (source[i] === '}') {
    depth -= 1;
    if (depth === 0) { end = i + 1; break; }
  }
}
assert.ok(start >= 0 && end > start, 'baseline summary function must exist');
const summarize = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE'
});

test('baseline drift compares Activities, Sub-Activities and Tasks independently without double counting', () => {
  const baseline = {
    Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 2,
    Snapshot_JSON: JSON.stringify({
      schemaVersion: 3,
      activities: [
        { Activity_ID: 'A-1', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-10' },
        { Activity_ID: 'A-2', Baseline_Start_Date: '2026-01-02', Baseline_Finish_Date: '2026-01-11' }
      ],
      subActivities: [
        { Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-01', Baseline_Finish_Date: '2026-02-10' }
      ],
      tasks: [
        { Task_ID: 'T-1', Baseline_Start_Date: '2026-03-01', Baseline_Finish_Date: '2026-03-05' }
      ]
    })
  };
  const result = summarize(
    [
      { Project_ID: 'P-1', Activity_ID: 'A-1', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-10' },
      { Project_ID: 'P-1', Activity_ID: 'A-3', Baseline_Start_Date: '2026-01-03', Baseline_Finish_Date: '2026-01-12' }
    ],
    [baseline],
    'P-1',
    [
      { Project_ID: 'P-1', Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-02', Baseline_Finish_Date: '2026-02-10' },
      { Project_ID: 'P-1', Sub_Activity_ID: 'SA-2', Baseline_Start_Date: '2026-02-03', Baseline_Finish_Date: '2026-02-11' }
    ],
    [
      { Project_ID: 'P-1', Task_ID: 'T-1', Baseline_Start_Date: '2026-03-01', Baseline_Finish_Date: '2026-03-05' },
      { Project_ID: 'P-1', Task_ID: 'T-2', Baseline_Start_Date: '2026-03-06', Baseline_Finish_Date: '2026-03-08' }
    ]
  );
  assert.equal(result.available, true);
  assert.equal(result.changedActivityCount, 0);
  assert.equal(result.executionNodes.subActivities.changedCount, 1);
  assert.equal(result.missingActivityCount, 1);
  assert.equal(result.snapshotOnlyActivityCount, 1);
  assert.equal(result.missingExecutionNodeCount, 3);
  assert.equal(result.snapshotOnlyExecutionNodeCount, 1);
  assert.equal(result.changedExecutionNodeCount, 1);
  assert.equal(result.snapshotExecutionNodeCount, 4);
  assert.equal(result.activeExecutionNodeCount, 6);
});

test('legacy Activity-only baseline snapshots report active child rows as unbaselined, not as matched', () => {
  const result = summarize(
    [{ Project_ID: 'P-1', Activity_ID: 'A-1' }],
    [{ Project_ID: 'P-1', Snapshot_JSON: JSON.stringify({ activities: [{ Activity_ID: 'A-1' }] }) }],
    'P-1',
    [{ Project_ID: 'P-1', Sub_Activity_ID: 'SA-1' }],
    [{ Project_ID: 'P-1', Task_ID: 'T-1' }]
  );
  assert.equal(result.available, true);
  assert.equal(result.missingExecutionNodeCount, 2);
  assert.equal(result.executionNodes.subActivities.snapshotCount, 0);
  assert.equal(result.executionNodes.tasks.snapshotCount, 0);
});

test('baseline summary rejects duplicate child IDs in the immutable snapshot', () => {
  const result = summarize(
    [{ Project_ID: 'P-1', Activity_ID: 'A-1' }],
    [{ Project_ID: 'P-1', Snapshot_JSON: JSON.stringify({
      activities: [{ Activity_ID: 'A-1' }],
      subActivities: [{ Sub_Activity_ID: 'SA-1' }, { Sub_Activity_ID: 'SA-1' }],
      tasks: []
    }) }],
    'P-1',
    [{ Project_ID: 'P-1', Sub_Activity_ID: 'SA-1' }],
    []
  );
  assert.equal(result.available, false);
  assert.match(result.reason, /duplicate Sub_Activity_ID/);
});

test('project controls and portfolio summaries pass active child rows into baseline and CPM calculations', () => {
  const projectStart = source.indexOf('function apiGetProjectControlsInputs(');
  const portfolioStart = source.indexOf('function apiGetPortfolioControlsSummary(');
  const portfolioEnd = source.indexOf('\\nfunction ', portfolioStart + 10);
  const projectEnd = source.indexOf('\\nfunction ', projectStart + 10);
  const projectApi = source.slice(projectStart, projectEnd);
  const portfolioApi = source.slice(portfolioStart, portfolioEnd);
  assert.match(projectApi, /readOptionalRows\(DB_CONFIG\.TABS\.SUB_ACTIVITIES, scheduleAllowed, true\)/);
  assert.match(projectApi, /readOptionalRows\(DB_CONFIG\.TABS\.TASKS, scheduleAllowed, true\)/);
  assert.match(projectApi, /buildAppsScriptExecutionCpmSummary_\(activities, subActivities \|\| \[\], tasks \|\| \[\]/);
  assert.match(projectApi, /buildAppsScriptBaselineSummary_\(activities, baselines, pid, subActivities \|\| \[\], tasks \|\| \[\]/);
  assert.match(portfolioApi, /readScopedOptional\(DB_CONFIG\.TABS\.SUB_ACTIVITIES/);
  assert.match(portfolioApi, /readScopedOptional\(DB_CONFIG\.TABS\.TASKS/);
  assert.match(portfolioApi, /baselineDriftExecutionNodes/);
  assert.match(portfolioApi, /unbaselinedExecutionNodes/);
  assert.match(ui, /Execution Nodes with Baseline Date Changes/);
  assert.match(ui, /Active Execution Nodes Missing from Baseline/);
  assert.match(ui, /Baseline-only Execution Nodes/);
});

test('Phase 3 roadmap records the implemented child acceptance, EVM and baseline scope plus open release gates', () => {
  assert.match(roadmap, /Quality Acceptance supports exactly one Activity, Sub-Activity or Task target/);
  assert.match(roadmap, /EVM evidence supports Sub-Activity and Task references/);
  assert.match(roadmap, /Immutable baseline comparison checks Activities, Sub-Activities and Tasks separately/);
  assert.match(roadmap, /injected-failure rollback coverage for child\/progress\/quality\/EVM\/governance multi-sheet operations/);
  assert.match(roadmap, /Phase 3 remains in progress/);
});
