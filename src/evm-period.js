'use strict';

const { calculateEvm } = require('./project-controls');

function realDate(value, label) {
  const raw = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new TypeError(label + ' must use YYYY-MM-DD');
  const parsed = new Date(raw + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw new TypeError(label + ' must be a real YYYY-MM-DD date');
  }
  return raw;
}
function nonNegative(value, label) {
  if (value == null || String(value).trim() === '') throw new TypeError(label + ' is required');
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) throw new TypeError(label + ' must be finite and non-negative');
  return numeric;
}
function calculateApprovedEvmPeriod(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Approved EVM period input is required');
  }
  const baseline = input.baseline;
  if (!baseline || typeof baseline !== 'object' || Array.isArray(baseline)) {
    throw new TypeError('An approved time-phased cost baseline is required');
  }
  if (String(baseline.status || '') !== 'Approved' || baseline.timePhased !== true) {
    throw new Error('EVM is unavailable unless the cost baseline is approved and time-phased');
  }
  const baselineId = String(baseline.baselineId || '').trim();
  const baselineRevision = Number(baseline.revision);
  if (!baselineId || !Number.isInteger(baselineRevision) || baselineRevision < 1) {
    throw new TypeError('Approved baseline ID and positive revision are required');
  }
  const currencyCode = String(baseline.currencyCode || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) throw new TypeError('Baseline currencyCode must be an explicit three-letter code');
  const controlPeriod = String(input.controlPeriod || '').trim();
  if (!controlPeriod) throw new TypeError('controlPeriod is required');
  const periodStart = realDate(input.periodStart, 'periodStart');
  const periodEnd = realDate(input.periodEnd, 'periodEnd');
  const asOfDate = realDate(input.asOfDate, 'asOfDate');
  if (periodEnd < periodStart || asOfDate < periodStart || asOfDate > periodEnd) {
    throw new RangeError('EVM as-of date must fall within the control period');
  }
  const measurementMethod = String(input.measurementMethod || '').trim();
  if (!measurementMethod) throw new TypeError('measurementMethod is required');
  const earnedValueEvidenceIds = Array.isArray(input.earnedValueEvidenceIds)
    ? [...new Set(input.earnedValueEvidenceIds.map(value => String(value || '').trim()).filter(Boolean))]
    : [];
  if (!earnedValueEvidenceIds.length) throw new Error('Earned Value requires approved objective measurement evidence');
  const actualCostSource = String(input.actualCostSource || '').trim();
  if (!actualCostSource) throw new Error('Actual Cost requires an identified source mapping');
  const bac = nonNegative(baseline.bac, 'BAC');
  const pv = nonNegative(input.pv, 'PV');
  const ev = nonNegative(input.ev, 'EV');
  const ac = nonNegative(input.ac, 'AC');
  if (pv > bac || ev > bac) throw new RangeError('PV and EV cannot exceed the approved BAC without an approved scope/baseline revision');
  const metrics = calculateEvm({
    bac, pv, ev, ac,
    baselineDuration: input.baselineDuration == null ? undefined : input.baselineDuration
  });
  return {
    available: true,
    baseline: { id: baselineId, revision: baselineRevision, currencyCode },
    controlPeriod,
    periodStart,
    periodEnd,
    asOfDate,
    measurementMethod,
    earnedValueEvidenceIds,
    actualCostSource,
    metrics
  };
}

module.exports = { calculateApprovedEvmPeriod };
