'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const start = source.indexOf('function recalculateProjectProgressEngine_(');
const end = source.indexOf('\nfunction ', start + 1);
assert.notEqual(start, -1, 'recalculateProjectProgressEngine_ must exist');
const fn = source.slice(start, end);

test('Apps Script progress engine registers accepted quantity as an explicit method', () => {
  assert.match(fn, /'Accepted Quantity-Based Accomplishment'/);
  assert.match(fn, /DB_CONFIG\.TABS\.QUALITY_ACCEPTANCE/);
  assert.match(fn, /String\(row\.Status \|\| ''\)\.trim\(\) === 'Accepted'/);
});

test('Apps Script accepted quantity roll-up validates execution-node IDs, ownership, ancestry and positive quantity', () => {
  assert.match(fn, /missing or duplicate Acceptance_ID/);
  assert.match(fn, /missing, archived, ambiguous, or cross-project execution record/);
  assert.match(fn, /\['SUB_ACTIVITY', subActivityId, subById\]/);
  assert.match(fn, /\['TASK', taskId, taskById\]/);
  assert.match(fn, /inconsistent Execution_Node_Type/);
  assert.match(fn, /inconsistent Execution_Node_ID/);
  assert.match(fn, /inconsistent Activity ancestry/);
  assert.match(fn, /must be finite and positive/);
  assert.match(fn, /acceptedByExecutionNode\[key\]/);
  assert.match(fn, /acceptedQuantityByExecutionNode\['ACTIVITY:' \+ String\(item\.Activity_ID \|\| ''\)\.trim\(\)/);
  assert.match(fn, /targets a non-leaf Activity with active child work/);
  assert.match(fn, /targets a non-leaf Sub-Activity with active Tasks/);
  assert.match(fn, /Activity_ID: activity\.Activity_ID/);
});

test('accepted quantity is calculated in memory without mutating quality acceptance source rows', () => {
  assert.match(fn, /acceptedQuantityByExecutionNode = acceptedByExecutionNode/);
  assert.match(fn, /executionTasks, acceptedQuantityByExecutionNode/);
  assert.doesNotMatch(fn, /updateRecordById_\([^\n]*QUALITY_ACCEPTANCE/);
});
