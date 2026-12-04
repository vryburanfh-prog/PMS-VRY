'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateApprovedEvmPeriod } = require('../src/evm-period');

const baseline = {
  baselineId: 'BL-COST-1', revision: 3, status: 'Approved',
  timePhased: true, currencyCode: 'PHP', bac: 1000000,
  periods: [
    { controlPeriod: '2026-10', startDate: '2026-10-01', endDate: '2026-10-31', plannedValue: 200000 },
    { controlPeriod: '2026-11', startDate: '2026-11-01', endDate: '2026-11-30', plannedValue: 200000 },
    { controlPeriod: '2026-12', startDate: '2026-12-01', endDate: '2026-12-31', plannedValue: 300000 },
    { controlPeriod: '2027-01', startDate: '2027-01-01', endDate: '2027-01-31', plannedValue: 300000 }
  ]
};
const period = {
  baseline, controlPeriod: '2026-12', periodStart: '2026-12-01',
  periodEnd: '2026-12-31', asOfDate: '2026-12-31',
  measurementMethod: 'Accepted Quantity', earnedValueEvidenceIds: ['QA-10', 'QA-11'],
  actualCostSource: 'Approved Financial_Monitoring cost ledger',
  pv: 700000, ev: 250000, ac: 275000, baselineDuration: 100
};

test('approved time-phased period computes EVM with baseline and evidence provenance', () => {
  const result = calculateApprovedEvmPeriod(period);
  assert.equal(result.available, true);
  assert.equal(result.baseline.id, 'BL-COST-1');
  assert.equal(result.baseline.revision, 3);
  assert.equal(result.baseline.currencyCode, 'PHP');
  assert.equal(result.periodPlannedValue, 300000);
  assert.equal(result.cumulativePlannedValue, 700000);
  assert.equal(result.metrics.spi.value, 250000 / 700000);
  assert.equal(result.metrics.cpi.value, 250000 / 275000);
  assert.deepEqual(result.earnedValueEvidenceIds, ['QA-10', 'QA-11']);
});

test('aggregate or unapproved budget inputs cannot be represented as EVM', () => {
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, status: 'Draft' }
  }), /approved and time-phased/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, timePhased: false }
  }), /approved and time-phased/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, earnedValueEvidenceIds: []
  }), /objective measurement evidence/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, actualCostSource: ''
  }), /identified source mapping/);
});

test('EVM period rejects missing currency, invalid dates, and out-of-period status dates', () => {
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, currencyCode: '' }
  }), /three-letter code/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, asOfDate: '2027-01-01'
  }), /must equal the control-period end date/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, periodStart: '2026-02-30'
  }), /real YYYY-MM-DD/);
});

test('EVM derives cumulative PV through the selected approved time-phased period and rejects inconsistent schedules', () => {
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, pv: 250000
  }), /PV must equal the approved time-phased baseline value/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, periods: [] }
  }), /must contain time-phased planned-value periods/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, periods: baseline.periods.map((item, index) =>
      index === 1 ? { ...item, startDate: '2026-10-30' } : item) }
  }), /must not overlap/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, baseline: { ...baseline, periods: baseline.periods.map((item, index) =>
      index === 0 ? { ...item, plannedValue: 100000 } : item) }
  }), /must sum to the approved BAC/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, controlPeriod: '2026-09'
  }), /not present in the approved cost baseline/);
});

test('EVM period rejects PV or EV above the approved BAC without a new baseline', () => {
  assert.throws(() => calculateApprovedEvmPeriod({ ...period, pv: 1000001 }), /cannot exceed the approved BAC/);
  assert.throws(() => calculateApprovedEvmPeriod({ ...period, ev: 1000001 }), /cannot exceed the approved BAC/);
});
