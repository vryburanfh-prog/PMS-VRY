'use strict';

function evmDateOnly(value, label) {
  const raw = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new TypeError(label + ' must use YYYY-MM-DD');
  const date = new Date(raw + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw new TypeError(label + ' must be a real YYYY-MM-DD date');
  }
  return raw;
}
function evmAmount(value, label) {
  if (value == null || String(value).trim() === '') throw new TypeError(label + ' is required');
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new TypeError(label + ' must be finite and non-negative');
  return amount;
}
function normalizeStoredCostBaseline(record, projectId) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new TypeError('Stored cost baseline is required');
  if (String(record.Project_ID || '').trim() !== projectId) throw new Error('Cost baseline belongs to another project');
  if (String(record.Status || '') !== 'Approved') throw new Error('EVM requires an approved cost baseline');
  let periods;
  try { periods = JSON.parse(String(record.Time_Phased_Periods_JSON || '')); }
  catch (_) { throw new Error('Approved cost baseline time-phased periods are invalid JSON'); }
  if (!Array.isArray(periods)) throw new Error('Approved cost baseline periods must be an array');
  const bac = evmAmount(record.Budget_At_Completion, 'Budget_At_Completion');
  if (bac <= 0) throw new Error('Budget at Completion must be greater than zero for EVM');
  return {
    baselineId: String(record.Cost_Baseline_ID || '').trim(),
    revision: Number(record.Baseline_Revision),
    status: String(record.Status),
    timePhased: true,
    currencyCode: String(record.Currency_Code || '').trim().toUpperCase(),
    bac: bac,
    periods: periods
  };
}
function collectApprovedPeriodSources(records, config) {
  if (!Array.isArray(records)) throw new TypeError(config.collectionLabel + ' must be an array');
  const seen = new Set();
  const selected = [];
  records.forEach(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new TypeError(config.collectionLabel + ' contains an invalid record');
    }
    if (String(record.Project_ID || '').trim() !== config.projectId) return;
    if (config.baselineId && String(record.Cost_Baseline_ID || '').trim() !== config.baselineId) return;
    if (config.baselineRevision != null && Number(record.Baseline_Revision) !== Number(config.baselineRevision)) return;
    const date = evmDateOnly(record[config.dateField], config.dateField);
    // Future-period records are intentionally outside a cumulative-to-date
    // calculation. For records on or before the status date, however, an
    // unknown/mismatched period must fail closed rather than disappear from
    // EV/AC totals silently.
    if (date > config.asOfDate) return;
    const periodDefinition = config.periodMap[String(record.Control_Period || '').trim()];
    if (!periodDefinition || date < periodDefinition.startDate || date > periodDefinition.endDate) {
      const idForError = String(record[config.idField] || '').trim() || '(missing ID)';
      throw new Error(config.collectionLabel + ' record date is outside the selected control period: ' + idForError);
    }
    const id = String(record[config.idField] || '').trim();
    if (!id) throw new Error(config.collectionLabel + ' record ID is required');
    if (seen.has(id)) throw new Error(config.collectionLabel + ' contains duplicate record ID ' + id);
    seen.add(id);
    if (String(record.Approval_Status || '') === 'Rejected') return;
    if (String(record.Approval_Status || '') !== 'Approved') {
      throw new Error(config.collectionLabel + ' contains unreviewed evidence for the selected period: ' + id);
    }
    const currency = String(record.Currency_Code || '').trim().toUpperCase();
    if (currency !== config.currencyCode) {
      throw new Error(config.collectionLabel + ' currency does not match the approved cost baseline: ' + id);
    }
    const amount = evmAmount(record[config.amountField], config.amountField);
    if (config.methodField && String(record[config.methodField] || '').trim() !== config.measurementMethod) {
      throw new Error('Earned Value evidence measurement method is inconsistent: ' + id);
    }
    selected.push({ id, amount });
  });
  return selected;
}
function buildApprovedEvmPeriodInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('EVM source input is required');
  const projectId = String(input.projectId || '').trim();
  if (!projectId) throw new TypeError('projectId is required');
  const controlPeriod = String(input.controlPeriod || '').trim();
  if (!controlPeriod) throw new TypeError('controlPeriod is required');
  const periodStart = evmDateOnly(input.periodStart, 'periodStart');
  const periodEnd = evmDateOnly(input.periodEnd, 'periodEnd');
  const asOfDate = evmDateOnly(input.asOfDate, 'asOfDate');
  if (periodEnd < periodStart || asOfDate !== periodEnd) {
    throw new RangeError('EVM as-of date must equal the selected control-period end date; partial-period PV is not inferred');
  }
  const baseline = normalizeStoredCostBaseline(input.costBaseline, projectId);
  const orderedPeriods = (baseline.periods || []).slice().sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const currentIndex = orderedPeriods.findIndex(item => String(item.controlPeriod || '').trim() === controlPeriod);
  if (currentIndex < 0) throw new Error('Selected control period is not present in the approved cost baseline');
  const period = orderedPeriods[currentIndex];
  if (String(period.startDate || '') !== periodStart || String(period.endDate || '') !== periodEnd) {
    throw new Error('Selected period dates must match the approved time-phased baseline');
  }
  const cumulativePeriods = orderedPeriods.slice(0, currentIndex + 1);
  const periodMap = {};
  cumulativePeriods.forEach(item => {
    const key = String(item.controlPeriod || '').trim();
    if (!key || periodMap[key]) throw new Error('Approved baseline contains duplicate or blank control periods');
    periodMap[key] = { startDate: evmDateOnly(item.startDate, 'baseline startDate'), endDate: evmDateOnly(item.endDate, 'baseline endDate') };
  });
  const measurementMethod = String(input.measurementMethod || '').trim();
  if (!measurementMethod) throw new TypeError('measurementMethod is required');
  const currencyCode = baseline.currencyCode;
  const evidence = collectApprovedPeriodSources(input.earnedValueEvidence, {
    collectionLabel: 'Earned Value evidence', projectId, periodMap, asOfDate,
    baselineId: baseline.baselineId, baselineRevision: baseline.revision,
    currencyCode, idField: 'EV_Evidence_ID', dateField: 'Evidence_Date',
    amountField: 'Earned_Value_Amount', methodField: 'Measurement_Method', measurementMethod
  });
  if (input.earnedValueSourceComplete !== true) throw new Error('Earned Value source completeness must be explicitly confirmed before period calculation');
  if (input.actualCostSourceComplete !== true) {
    throw new Error('Actual Cost source completeness must be explicitly confirmed before period calculation');
  }
  const costs = collectApprovedPeriodSources(input.actualCostRecords, {
    collectionLabel: 'Actual Cost ledger', projectId, periodMap, asOfDate,
    baselineId: baseline.baselineId, baselineRevision: baseline.revision,
    currencyCode, idField: 'Actual_Cost_ID', dateField: 'Cost_Date',
    amountField: 'Actual_Cost_Amount'
  });
  return {
    baseline,
    controlPeriod,
    periodStart,
    periodEnd,
    asOfDate,
    measurementMethod,
    earnedValueEvidenceIds: evidence.map(item => item.id),
    actualCostSource: 'Approved EVM_Actual_Costs ledger; completeness confirmed',
    earnedValueSourceComplete: true,
    ev: evidence.reduce((sum, item) => sum + item.amount, 0),
    ac: costs.reduce((sum, item) => sum + item.amount, 0),
    pv: cumulativePeriods.reduce((sum, item) => sum + evmAmount(item.plannedValue, 'baseline period plannedValue'), 0)
  };
}

module.exports = { buildApprovedEvmPeriodInput };
