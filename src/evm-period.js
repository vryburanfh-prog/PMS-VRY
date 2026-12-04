'use strict';

const { calculateEvm } = require('./project-controls');
const { buildApprovedEvmPeriodInput } = require('./evm-source-contract');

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
  if (periodEnd < periodStart || asOfDate !== periodEnd) {
    throw new RangeError('EVM as-of date must equal the control-period end date; partial-period PV is not inferred');
  }
  const measurementMethod = String(input.measurementMethod || '').trim();
  if (!measurementMethod) throw new TypeError('measurementMethod is required');
  const earnedValueEvidenceIds = Array.isArray(input.earnedValueEvidenceIds)
    ? [...new Set(input.earnedValueEvidenceIds.map(value => String(value || '').trim()).filter(Boolean))]
    : [];
  if (!earnedValueEvidenceIds.length && input.earnedValueSourceComplete !== true) throw new Error('Earned Value requires approved objective measurement evidence or an explicit zero-EV completeness attestation');
  const actualCostSource = String(input.actualCostSource || '').trim();
  if (!actualCostSource) throw new Error('Actual Cost requires an identified source mapping');
  const bac = nonNegative(baseline.bac, 'BAC');
  if (bac <= 0) throw new RangeError('BAC must be greater than zero for EVM');
  if (!Array.isArray(baseline.periods) || !baseline.periods.length) {
    throw new Error('Approved cost baseline must contain time-phased planned-value periods');
  }
  const periodKeys = new Set();
  const normalizedPeriods = baseline.periods.map((period, index) => {
    if (!period || typeof period !== 'object' || Array.isArray(period)) {
      throw new TypeError('Cost baseline period ' + index + ' must be an object');
    }
    const key = String(period.controlPeriod || '').trim();
    if (!key || periodKeys.has(key)) throw new Error('Cost baseline control-period keys must be unique and non-empty');
    periodKeys.add(key);
    const startDate = realDate(period.startDate, 'cost baseline period startDate');
    const endDate = realDate(period.endDate, 'cost baseline period endDate');
    if (endDate < startDate) throw new RangeError('Cost baseline period endDate must not precede startDate');
    return { controlPeriod: key, startDate, endDate, plannedValue: nonNegative(period.plannedValue, 'period plannedValue') };
  }).sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (let index = 1; index < normalizedPeriods.length; index++) {
    if (normalizedPeriods[index].startDate <= normalizedPeriods[index - 1].endDate) {
      throw new Error('Time-phased cost baseline periods must not overlap');
    }
  }
  const plannedValueTotal = normalizedPeriods.reduce((sum, period) => sum + period.plannedValue, 0);
  if (Math.abs(plannedValueTotal - bac) > 0.01) {
    throw new Error('Time-phased planned values must sum to the approved BAC');
  }
  const selectedPeriod = normalizedPeriods.find(period => period.controlPeriod === controlPeriod);
  if (!selectedPeriod) throw new Error('The requested control period is not present in the approved cost baseline');
  if (selectedPeriod.startDate !== periodStart || selectedPeriod.endDate !== periodEnd) {
    throw new Error('EVM period dates must match the approved cost baseline period');
  }
  const cumulativePeriods = normalizedPeriods.slice(0, normalizedPeriods.findIndex(period => period.controlPeriod === controlPeriod) + 1);
  const pv = cumulativePeriods.reduce((sum, period) => sum + period.plannedValue, 0);
  const suppliedPv = input.pv == null ? null : nonNegative(input.pv, 'PV');
  const ev = nonNegative(input.ev, 'EV');
  const ac = nonNegative(input.ac, 'AC');
  if ((suppliedPv !== null && suppliedPv > bac) || ev > bac) {
    throw new RangeError('PV and EV cannot exceed the approved BAC without an approved scope/baseline revision');
  }
  if (suppliedPv !== null && Math.abs(suppliedPv - pv) > 0.01) {
    throw new Error('PV must equal the approved time-phased baseline value for this control period');
  }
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
    periodPlannedValue: selectedPeriod.plannedValue,
    cumulativePlannedValue: pv,
    metricBasis: 'Cumulative-to-date at approved period-end status date',
    metrics
  };
}

function calculateApprovedEvmPeriodFromSources(input) {
  const calculationInput = buildApprovedEvmPeriodInput(input);
  return calculateApprovedEvmPeriod(calculationInput);
}

module.exports = { calculateApprovedEvmPeriod, calculateApprovedEvmPeriodFromSources };
