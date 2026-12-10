'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildApprovedEvmPeriodInput } = require('../src/evm-source-contract');
const { calculateApprovedEvmPeriodFromSources } = require('../src/evm-period');

const costBaseline = {
  Cost_Baseline_ID: 'CB-001', Project_ID: 'P-001', Baseline_Revision: 2,
  Status: 'Approved', Currency_Code: 'PHP', Budget_At_Completion: 1000,
  Time_Phased_Periods_JSON: JSON.stringify([
    { controlPeriod: '2026-12', startDate: '2026-12-01', endDate: '2026-12-31', plannedValue: 400 },
    { controlPeriod: '2027-01', startDate: '2027-01-01', endDate: '2027-01-31', plannedValue: 600 }
  ])
};
const earnedValueEvidence = [
  { EV_Evidence_ID: 'EV-001', Project_ID: 'P-001', Cost_Baseline_ID: 'CB-001', Baseline_Revision: 2, Control_Period: '2026-12', Evidence_Date: '2026-12-02', Measurement_Method: 'Accepted Deliverables', Earned_Value_Amount: 120, Currency_Code: 'PHP', Approval_Status: 'Approved' },
  { EV_Evidence_ID: 'EV-002', Project_ID: 'P-001', Cost_Baseline_ID: 'CB-001', Baseline_Revision: 2, Control_Period: '2026-12', Evidence_Date: '2026-12-03', Measurement_Method: 'Accepted Deliverables', Earned_Value_Amount: 80, Currency_Code: 'PHP', Approval_Status: 'Approved' }
];
const actualCostRecords = [
  { Actual_Cost_ID: 'AC-001', Project_ID: 'P-001', Cost_Baseline_ID: 'CB-001', Baseline_Revision: 2, Control_Period: '2026-12', Cost_Date: '2026-12-02', Actual_Cost_Amount: 90, Currency_Code: 'PHP', Approval_Status: 'Approved' },
  { Actual_Cost_ID: 'AC-002', Project_ID: 'P-001', Cost_Baseline_ID: 'CB-001', Baseline_Revision: 2, Control_Period: '2026-12', Cost_Date: '2026-12-03', Actual_Cost_Amount: 60, Currency_Code: 'PHP', Approval_Status: 'Approved' }
];
const input = {
  projectId: 'P-001', costBaseline, controlPeriod: '2026-12',
  periodStart: '2026-12-01', periodEnd: '2026-12-31', asOfDate: '2026-12-31',
  measurementMethod: 'Accepted Deliverables', earnedValueEvidence,
  actualCostRecords, actualCostSourceComplete: true, earnedValueSourceComplete: true
};

test('aggregates approved, project-scoped EV and AC from dated records', () => {
  const result = buildApprovedEvmPeriodInput(input);
  assert.equal(result.baseline.baselineId, 'CB-001');
  assert.equal(result.baseline.revision, 2);
  assert.equal(result.pv, 400);
  assert.equal(result.ev, 200);
  assert.equal(result.ac, 150);
  assert.deepEqual(result.earnedValueEvidenceIds, ['EV-001', 'EV-002']);
});

test('rejects draft or cross-project cost baselines', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, costBaseline: { ...costBaseline, Status: 'Draft' } }), /approved cost baseline/);
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, costBaseline: { ...costBaseline, Project_ID: 'P-OTHER' } }), /another project/);
});

test('rejects unapproved, wrong-currency, wrong-method and duplicate EV evidence', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [{ ...earnedValueEvidence[0], Approval_Status: 'Submitted' }] }), /unreviewed evidence/g);
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [{ ...earnedValueEvidence[0], Currency_Code: 'USD' }] }), /currency does not match/);
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [{ ...earnedValueEvidence[0], Measurement_Method: 'Percent Complete' }] }), /method is inconsistent/);
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [earnedValueEvidence[0], earnedValueEvidence[0]] }), /duplicate record ID/);
});

test('rejects unapproved or wrong-currency actual-cost records', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, actualCostRecords: [{ ...actualCostRecords[0], Approval_Status: 'Submitted' }] }), /unreviewed evidence/);
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, actualCostRecords: [{ ...actualCostRecords[0], Currency_Code: 'USD' }] }), /currency does not match/);
});

test('requires explicit AC ledger completeness, but allows a complete zero-cost period', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, actualCostSourceComplete: false }), /completeness must be explicitly confirmed/);
  const result = buildApprovedEvmPeriodInput({ ...input, actualCostRecords: [], actualCostSourceComplete: true });
  assert.equal(result.ac, 0);
});

test('rejects dates outside the selected period and ignores records for other projects or periods', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [{ ...earnedValueEvidence[0], Evidence_Date: '2026-11-30' }] }), /outside the selected control period/);
  const result = buildApprovedEvmPeriodInput({
    ...input,
    earnedValueEvidence: [...earnedValueEvidence, { ...earnedValueEvidence[0], EV_Evidence_ID: 'EV-OTHER', Project_ID: 'P-OTHER' }],
    actualCostRecords: [...actualCostRecords, { ...actualCostRecords[0], Actual_Cost_ID: 'AC-OTHER', Control_Period: '2027-01', Cost_Date: '2027-01-02' }]
  });
  assert.equal(result.ev, 200);
  assert.equal(result.ac, 150);
});

test('rejects an as-of EV or AC record assigned to an unknown or mismatched control period', () => {
  assert.throws(() => buildApprovedEvmPeriodInput({
    ...input,
    earnedValueEvidence: [{ ...earnedValueEvidence[0], Control_Period: '2026-11' }]
  }), /outside the selected control period/);
  assert.throws(() => buildApprovedEvmPeriodInput({
    ...input,
    actualCostRecords: [{ ...actualCostRecords[0], Control_Period: '2027-01' }]
  }), /outside the selected control period/);
});

test('period calculator derives EV and AC from approved source records rather than caller-supplied totals', () => {
 const result = calculateApprovedEvmPeriodFromSources(input);
 assert.equal(result.metrics.spi.value, 0.5);
 assert.equal(result.metrics.cpi.value, 200 / 150);
 assert.equal(result.periodPlannedValue, 400);
});

test('rejects partial-period status dates rather than assuming a linear PV distribution', () => {
 assert.throws(() => buildApprovedEvmPeriodInput({ ...input, asOfDate: '2026-12-03' }), /must equal the selected control-period end date/);
});

test('later period snapshots use cumulative PV, EV and AC through the status date', () => {
 const nextInput = {
  ...input,
  controlPeriod: '2027-01',
  periodStart: '2027-01-01',
  periodEnd: '2027-01-31',
  asOfDate: '2027-01-31',
  earnedValueEvidence: [...earnedValueEvidence, { ...earnedValueEvidence[0], EV_Evidence_ID: 'EV-003', Cost_Baseline_ID: 'CB-001', Baseline_Revision: 2, Control_Period: '2027-01', Evidence_Date: '2027-01-10', Earned_Value_Amount: 60 }],
  actualCostRecords: [...actualCostRecords, { ...actualCostRecords[0], Actual_Cost_ID: 'AC-003', Control_Period: '2027-01', Cost_Date: '2027-01-10', Actual_Cost_Amount: 50 }]
 };
 const result = buildApprovedEvmPeriodInput(nextInput);
 assert.equal(result.pv, 1000);
 assert.equal(result.ev, 260);
 assert.equal(result.ac, 200);
});

test('requires explicit EV source completeness and permits an attested zero-EV period', () => {
 assert.throws(() => buildApprovedEvmPeriodInput({ ...input, earnedValueSourceComplete: false }), /Earned Value source completeness must be explicitly confirmed/);
 const result = buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [], earnedValueSourceComplete: true });
 assert.equal(result.ev, 0);
});

test('later period EVM indices use cumulative planned value and cost performance', () => {
 const nextInput = {
  ...input,
  controlPeriod: '2027-01',
  periodStart: '2027-01-01',
  periodEnd: '2027-01-31',
  asOfDate: '2027-01-31',
  earnedValueEvidence: [...earnedValueEvidence, { ...earnedValueEvidence[0], EV_Evidence_ID: 'EV-003', Control_Period: '2027-01', Evidence_Date: '2027-01-10', Earned_Value_Amount: 60 }],
  actualCostRecords: [...actualCostRecords, { ...actualCostRecords[0], Actual_Cost_ID: 'AC-003', Control_Period: '2027-01', Cost_Date: '2027-01-10', Actual_Cost_Amount: 50 }]
 };
 const result = calculateApprovedEvmPeriodFromSources(nextInput);
 assert.equal(result.cumulativePlannedValue, 1000);
 assert.equal(result.metrics.spi.value, 260 / 1000);
 assert.equal(result.metrics.cpi.value, 260 / 200);
});

test('earned-value evidence is bound to the exact approved baseline revision', () => {
 const stale = { ...earnedValueEvidence[0], Cost_Baseline_ID: 'CB-OLD', Baseline_Revision: 1 };
 const result = buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [stale] });
 assert.equal(result.ev, 0);
});

test('actual-cost source aggregation ignores records from another baseline revision', () => {
 const foreign = { ...actualCostRecords[0], Actual_Cost_ID: 'AC-FOREIGN', Cost_Baseline_ID: 'CB-OLD', Baseline_Revision: 1, Actual_Cost_Amount: 999 };
 const result = buildApprovedEvmPeriodInput({ ...input, actualCostRecords: [...actualCostRecords, foreign] });
 assert.equal(result.ac, 150);
});

test('rejected EV and AC records are excluded while submitted records block calculation', () => {
 const rejectedEv = { ...earnedValueEvidence[0], EV_Evidence_ID: 'EV-REJECTED', Approval_Status: 'Rejected' };
 const rejectedAc = { ...actualCostRecords[0], Actual_Cost_ID: 'AC-REJECTED', Approval_Status: 'Rejected' };
 const result = buildApprovedEvmPeriodInput({ ...input, earnedValueEvidence: [...earnedValueEvidence, rejectedEv], actualCostRecords: [...actualCostRecords, rejectedAc] });
 assert.equal(result.ev, 200);
 assert.equal(result.ac, 150);
 assert.throws(() => buildApprovedEvmPeriodInput({ ...input, actualCostRecords: [...actualCostRecords, { ...actualCostRecords[0], Actual_Cost_ID: 'AC-PENDING', Approval_Status: 'Submitted' }] }), /unreviewed evidence/);
});
