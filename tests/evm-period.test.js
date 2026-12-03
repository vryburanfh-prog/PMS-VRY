'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateApprovedEvmPeriod } = require('../src/evm-period');

const baseline = {
  baselineId: 'BL-COST-1', revision: 3, status: 'Approved',
  timePhased: true, currencyCode: 'PHP', bac: 1000000
};
const period = {
  baseline, controlPeriod: '2026-12', periodStart: '2026-12-01',
  periodEnd: '2026-12-31', asOfDate: '2026-12-03',
  measurementMethod: 'Accepted Quantity', earnedValueEvidenceIds: ['QA-10', 'QA-11'],
  actualCostSource: 'Approved Financial_Monitoring cost ledger',
  pv: 300000, ev: 250000, ac: 275000, baselineDuration: 100
};

test('approved time-phased period computes EVM with baseline and evidence provenance', () => {
  const result = calculateApprovedEvmPeriod(period);
  assert.equal(result.available, true);
  assert.equal(result.baseline.id, 'BL-COST-1');
  assert.equal(result.baseline.revision, 3);
  assert.equal(result.baseline.currencyCode, 'PHP');
  assert.equal(result.metrics.spi.value, 250000 / 300000);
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
  }), /within the control period/);
  assert.throws(() => calculateApprovedEvmPeriod({
    ...period, periodStart: '2026-02-30'
  }), /real YYYY-MM-DD/);
});

test('EVM period rejects PV or EV above the approved BAC without a new baseline', () => {
  assert.throws(() => calculateApprovedEvmPeriod({ ...period, pv: 1000001 }), /cannot exceed the approved BAC/);
  assert.throws(() => calculateApprovedEvmPeriod({ ...period, ev: 1000001 }), /cannot exceed the approved BAC/);
});
