'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateRelationshipCpm } = require('../src/relationship-cpm');

function run(type, lag = 0) {
  return calculateRelationshipCpm([
    { id: 'A', duration: 4, predecessors: [] },
    { id: 'B', duration: 2, predecessors: [{ id: 'A', type, lag }] }
  ]);
}

test('FS and SS dependencies calculate distinct early starts', () => {
  assert.equal(run('FS').activities[1].es, 4);
  assert.equal(run('SS').activities[1].es, 0);
});

test('FF and SF dependencies constrain successor finish boundaries', () => {
  assert.equal(run('FF').activities[1].es, 2);
  assert.equal(run('SF').activities[1].es, 0);
});

test('positive lag and negative lead are applied as signed working-day offsets', () => {
  assert.equal(run('FS', 2).activities[1].es, 6);
  assert.equal(run('FS', -1).activities[1].es, 3);
});

test('backward pass calculates float using the relationship event types', () => {
  const result = calculateRelationshipCpm([
    { id: 'A', duration: 4, predecessors: [] },
    { id: 'B', duration: 2, predecessors: [{ id: 'A', type: 'SS' }] },
    { id: 'C', duration: 3, predecessors: [{ id: 'B', type: 'FF' }] }
  ]);
  assert.equal(result.projectDuration, 4);
  assert.equal(result.activities.find(x => x.id === 'A').totalFloat, 0);
  assert.equal(result.activities.find(x => x.id === 'B').totalFloat, 2);
  assert.equal(result.activities.find(x => x.id === 'C').totalFloat, 1);
});

test('invalid relationship codes, fractional lag, duplicate links and dangling IDs fail closed', () => {
  assert.throws(() => run('XX'), /must be FS, SS, FF, or SF/);
  assert.throws(() => run('FS', 1.5), /whole number/);
  assert.throws(() => calculateRelationshipCpm([
    { id: 'A', duration: 1 }, { id: 'B', duration: 1, predecessors: ['A', { id: 'A', type: 'SS' }] }
  ]), /duplicate predecessor/);
  assert.throws(() => calculateRelationshipCpm([
    { id: 'B', duration: 1, predecessors: ['MISSING'] }
  ]), /unknown predecessor/);
});

test('dependency cycles are rejected regardless of relationship type', () => {
  assert.throws(() => calculateRelationshipCpm([
    { id: 'A', duration: 1, predecessors: [{ id: 'B', type: 'SS' }] },
    { id: 'B', duration: 1, predecessors: [{ id: 'A', type: 'FF' }] }
  ]), /dependency cycle/);
});

test('negative leads never move an activity before the project start boundary', () => {
  const result = calculateRelationshipCpm([
    { id: 'A', duration: 1 },
    { id: 'B', duration: 2, predecessors: [{ id: 'A', type: 'SS', lag: -10 }] }
  ]);
  assert.equal(result.activities[1].es, 0);
});


test('Apps Script CPM and Node relationship CPM produce matching offsets for FS/SS/FF/SF and signed lag/lead', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function buildAppsScriptCpmSummary_(');
  assert.notEqual(start, -1);
  const open = code.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < code.length; i++) {
    if (code[i] === '{') depth++;
    if (code[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.notEqual(end, -1);
  const helper = code.slice(start, end);
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 4 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 3 },
    { Project_ID: 'P-1', Activity_ID: 'C', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'D', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'E', Baseline_Duration: 1 }
  ];
  const dependencies = [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'SS', Lag_Or_Lead_Days: 1, Is_Active: true },
    { Project_ID: 'P-1', Predecessor_ID: 'B', Successor_ID: 'C', Dependency_Type: 'FF', Lag_Or_Lead_Days: -1, Is_Active: true },
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'D', Dependency_Type: 'SF', Lag_Or_Lead_Days: 2, Is_Active: true },
    { Project_ID: 'P-1', Predecessor_ID: 'C', Successor_ID: 'E', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: true }
  ];
  const app = vm.runInNewContext('(' + helper + ')', {
    isTruthySheetFlag_: value => value === true || String(value || '').toLowerCase() === 'true'
  })(activities, dependencies, 'P-1');
  const node = calculateRelationshipCpm(activities.map(activity => ({
    id: activity.Activity_ID,
    duration: activity.Baseline_Duration,
    predecessors: dependencies.filter(link => link.Successor_ID === activity.Activity_ID)
      .map(link => ({ id: link.Predecessor_ID, type: link.Dependency_Type, lag: link.Lag_Or_Lead_Days }))
  })));
  assert.equal(app.durationWorkingDays, node.projectDuration);
  const appById = new Map(app.activities.map(row => [row.activityId, row]));
  const nodeById = new Map(node.activities.map(row => [row.id, row]));
  for (const id of appById.keys()) {
    const a = appById.get(id), n = nodeById.get(id);
    assert.equal(a.earlyStart, n.es, id + ' ES');
    assert.equal(a.earlyFinish, n.ef, id + ' EF');
    assert.equal(a.lateStart, n.ls, id + ' LS');
    assert.equal(a.lateFinish, n.lf, id + ' LF');
    assert.equal(a.totalFloat, n.totalFloat, id + ' total float');
  }
  assert.deepEqual([...app.criticalActivityIds].sort(), [...node.criticalActivities].sort());
});

test('CPM normalizes numeric-string durations/lags and trims activity IDs consistently with Apps Script', () => {
 const result = calculateRelationshipCpm([
   { id: ' A ', duration: '4', predecessors: [] },
   { id: 'B', duration: '2', predecessors: [{ id: 'A', type: 'FS', lag: '1' }] }
 ]);
 assert.equal(result.activities[0].id, 'A');
 assert.equal(result.activities[1].es, 5);
 assert.equal(result.activities[1].duration, 2);
 assert.throws(() => calculateRelationshipCpm([
   { id: 'A', duration: 1 }, { id: ' A ', duration: 2 }
 ]), /duplicate activity id/);
});
