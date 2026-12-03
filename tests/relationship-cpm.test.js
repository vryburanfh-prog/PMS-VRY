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
  assert.equal(result.projectDuration, 5);
  assert.equal(result.activities.find(x => x.id === 'A').totalFloat, 0);
  assert.equal(result.activities.find(x => x.id === 'B').totalFloat, 0);
  assert.equal(result.activities.find(x => x.id === 'C').totalFloat, 0);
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
