'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { assessProjectHealth, assessWeightedProjectHealth } = require('../src/project-health');

const thresholds = {
  schedule: { greenMin: 0.95, amberMin: 0.85 },
  cost: { greenMin: 0.95, amberMin: 0.85 }
};

test('health is green when both dimensions meet configured green thresholds', () => {
  const result = assessProjectHealth({ spi: 1, cpi: 0.98, thresholds });
  assert.equal(result.overall, 'green');
  assert.deepEqual(result.alerts, []);
});

test('health reports amber and red with explainable dimension alerts', () => {
  const amber = assessProjectHealth({ spi: 0.9, cpi: 1, thresholds });
  assert.equal(amber.overall, 'amber');
  assert.equal(amber.alerts[0].code, 'SCHEDULE_AMBER');

  const red = assessProjectHealth({ spi: 0.7, cpi: 0.8, thresholds });
  assert.equal(red.overall, 'red');
  assert.deepEqual(red.alerts.map(x => x.code), ['SCHEDULE_RED', 'COST_RED']);
});

test('missing metrics produce incomplete health and data alerts, not false green', () => {
  const result = assessProjectHealth({ spi: null, cpi: 1, thresholds });
  assert.equal(result.overall, 'incomplete');
  assert.equal(result.dimensions.schedule.status, 'unavailable');
  assert.equal(result.alerts[0].code, 'SCHEDULE_DATA_UNAVAILABLE');
});

test('organization thresholds are mandatory and validated', () => {
  assert.throws(() => assessProjectHealth({ spi: 1, cpi: 1 }), /thresholds are required/);
  assert.throws(() => assessProjectHealth({
    spi: 1, cpi: 1,
    thresholds: { schedule: { greenMin: 0.8, amberMin: 0.9 }, cost: thresholds.cost }
  }), /amberMin <= greenMin/);
});

const weightedThresholds = {
  schedule: { direction: 'higher-is-better', amberMin: 0.85, greenMin: 0.95, weight: 0.4, scorePoints: { red: 0, amber: 60, green: 100 } },
  cost: { direction: 'higher-is-better', amberMin: 0.85, greenMin: 0.95, weight: 0.4, scorePoints: { red: 0, amber: 60, green: 100 } },
  risk: { direction: 'lower-is-better', greenMax: 1, amberMax: 3, weight: 0.2, scorePoints: { red: 0, amber: 60, green: 100 } }
};

test('weighted health score uses explicit organization weights, directions, thresholds and points', () => {
  const result = assessWeightedProjectHealth({
    metrics: { schedule: 1, cost: 0.98, risk: 0 },
    thresholds: weightedThresholds
  });
  assert.equal(result.overall, 'green');
  assert.equal(result.score, 100);
  assert.equal(result.scoreAvailable, true);
  assert.deepEqual(result.coverage, { available: 3, total: 3 });
  assert.deepEqual(result.alerts, []);
});

test('weighted health score supports lower-is-better metrics and explainable amber alerts', () => {
  const result = assessWeightedProjectHealth({
    metrics: { schedule: 1, cost: 1, risk: 2 },
    thresholds: weightedThresholds
  });
  assert.equal(result.overall, 'amber');
  assert.equal(result.score, 92);
  assert.equal(result.dimensions.risk.status, 'amber');
  assert.equal(result.alerts[0].code, 'RISK_AMBER');
});

test('weighted health withholds the score when any configured dimension is unavailable', () => {
  const result = assessWeightedProjectHealth({
    metrics: { schedule: 1, cost: null, risk: 0 },
    thresholds: weightedThresholds
  });
  assert.equal(result.overall, 'incomplete');
  assert.equal(result.score, null);
  assert.equal(result.scoreAvailable, false);
  assert.equal(result.alerts.find(alert => alert.dimension === 'cost').code, 'COST_DATA_UNAVAILABLE');
});

test('an observed red dimension remains visible when another dimension is unavailable', () => {
  const result = assessWeightedProjectHealth({
    metrics: { schedule: 0.5, cost: null, risk: 0 },
    thresholds: weightedThresholds
  });
  assert.equal(result.overall, 'red');
  assert.equal(result.score, null);
  assert.equal(result.alerts[0].code, 'SCHEDULE_RED');
});

test('weighted health rejects implicit or inconsistent organization scoring policy', () => {
  assert.throws(() => assessWeightedProjectHealth({ metrics: { schedule: 1 }, thresholds: {} }), /weights are required|thresholds are required|health dimension/);
  assert.throws(() => assessWeightedProjectHealth({
    metrics: { schedule: 1, cost: 1, risk: 0 },
    thresholds: Object.assign({}, weightedThresholds, { risk: Object.assign({}, weightedThresholds.risk, { weight: 0.1 }) })
  }), /weights must be positive and sum to 1/);
  assert.throws(() => assessWeightedProjectHealth({
    metrics: { schedule: 1, cost: 1, risk: 0 },
    thresholds: Object.assign({}, weightedThresholds, { risk: Object.assign({}, weightedThresholds.risk, { direction: 'unknown' }) })
  }), /direction must be/);
});

