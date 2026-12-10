'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'EVM.gs'), 'utf8');
const appSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const periodCalculator = fs.readFileSync(path.join(__dirname, '..', 'src', 'evm-period.js'), 'utf8');

test('EVM Apps Script APIs use project permission checks and script locks', () => {
  ['apiCreateEvmCostBaseline','apiApproveEvmCostBaseline','apiCreateEvmEarnedValueEvidence','apiReviewEvmEarnedValueEvidence','apiCreateEvmActualCost','apiReviewEvmActualCost','apiSubmitEvmPeriodControl','apiApproveEvmPeriodControl','apiCalculateEvmPeriod','apiGetEvmProjectData'].forEach(name => {
    assert.ok(source.includes('function ' + name + '('), 'missing ' + name);
  });
  assert.ok((source.match(/LockService\.getScriptLock\(\)/g) || []).length >= 9);
  assert.ok(source.includes("assertPermission_('Financials', action, pid)"));
});

test('Financial Monitoring category changes are blocked while active EVM Actual Cost records reference the item', () => {
 const start = appSource.indexOf('function apiSaveFinancialItem(');
 const end = appSource.indexOf('function apiDeleteFinancialItem(', start);
 const endpoint = appSource.slice(start, end);
 assert.ok(endpoint.includes('DB_CONFIG.TABS.EVM_ACTUAL_COSTS'));
 assert.ok(endpoint.includes("String(row.Source_Financial_ID || '').trim() === rawId"));
 assert.ok(endpoint.includes('matching EVM Actual Cost evidence has missing or inconsistent project ownership.'));
 assert.ok(endpoint.includes("String(row.Approval_Status || '') !== 'Rejected'"));
 assert.ok(endpoint.includes('Cost Category cannot be changed while non-rejected EVM Actual Cost transactions reference this Financial Monitoring item.'));
});

test('EVM project access rejects both archived flag and Archived project status', () => {
 const start = source.indexOf('function evmRequireProject_(');
 const end = source.indexOf('function evmRequireActor_(', start);
 const guard = source.slice(start, end);
 assert.ok(guard.includes('isTruthySheetFlag_(project.Is_Archived)'));
 assert.ok(guard.includes("String(project.Project_Status || '').trim().toLowerCase() === 'archived'"));
});

test('EVM cost-baseline revisions require an approved cost-impacting change request used only once', () => {
  const helperStart = source.indexOf('function evmAssertApprovedCostChangeRequest_(');
  const helperEnd = source.indexOf('\nfunction ', helperStart + 10);
  assert.ok(helperStart >= 0 && helperEnd > helperStart, 'cost change-request guard must exist');
  const helper = source.slice(helperStart, helperEnd);
  const context = {
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', EVM_COST_BASELINES: 'EVM_Cost_Baselines' } },
    evmFindOwnedRecord_: (_tab, _field, id, projectId) => {
      assert.equal(id, 'CR-1');
      assert.equal(projectId, 'P-1');
      return context.change;
    },
    getTableRecords_: tab => tab === 'EVM_Cost_Baselines' ? context.baselines : []
  };
  context.change = {
    Status: 'Approved',
    Impact_Assessment_JSON: JSON.stringify({ cost: { affected: true, summary: 'Approved budget impact' } })
  };
  context.baselines = [];
  vm.runInNewContext(helper, context);
  assert.equal(context.evmAssertApprovedCostChangeRequest_('P-1', 'CR-1', ''), context.change);
  context.change.Status = 'Submitted';
  assert.throws(() => context.evmAssertApprovedCostChangeRequest_('P-1', 'CR-1', ''), /must already be approved/);
  context.change.Status = 'Approved';
  context.change.Impact_Assessment_JSON = JSON.stringify({ cost: { affected: false, summary: 'No cost impact' } });
  assert.throws(() => context.evmAssertApprovedCostChangeRequest_('P-1', 'CR-1', ''), /explicit cost impact assessment/);
  context.change.Impact_Assessment_JSON = JSON.stringify({ cost: { affected: true, summary: 'Approved budget impact' } });
  context.baselines = [{ Project_ID: 'P-1', Source_Change_Request_ID: 'CR-1', Status: 'Approved', Cost_Baseline_ID: 'EVM-CB-1' }];
  assert.throws(() => context.evmAssertApprovedCostChangeRequest_('P-1', 'CR-1', ''), /only one approved EVM cost-baseline revision/);
  assert.equal(context.evmAssertApprovedCostChangeRequest_('P-1', 'CR-1', 'EVM-CB-1'), context.change,
    'the current baseline is excluded during its own approval check');
  const create = source.slice(source.indexOf('function apiCreateEvmCostBaseline('), source.indexOf('function apiApproveEvmCostBaseline('));
  const approve = source.slice(source.indexOf('function apiApproveEvmCostBaseline('), source.indexOf('function apiCreateEvmEarnedValueEvidence('));
  assert.ok(create.includes('evmAssertApprovedCostChangeRequest_('));
  assert.ok(approve.includes('evmAssertApprovedCostChangeRequest_('));
});

test('EVM approvals enforce submitter and approver separation', () => {
  assert.ok(source.includes('The baseline creator cannot approve their own baseline.'));
  assert.ok(source.includes('The evidence submitter cannot approve their own evidence.'));
  assert.ok(source.includes('The cost submitter cannot approve their own transaction.'));
  assert.ok(source.includes('The period-control submitter cannot approve their own reconciliation.'));
});

test('period completeness is independently approved and reconciled to actual-cost rows', () => {
  assert.ok(source.includes('apiSubmitEvmPeriodControl'));
  assert.ok(source.includes('apiApproveEvmPeriodControl'));
  assert.ok(source.includes('Actual Cost ledger count or total does not match'));
  assert.ok(source.includes('EVM_PERIOD_CONTROLS'));
  assert.ok(source.includes('Every cumulative control period requires exactly one matching, independently approved EV/AC completeness control'));
});

test('EVM calculation persists provenance, variances, indices and forecasts', () => {
  ['Earned_Value_Evidence_IDs_JSON','Actual_Cost_Record_IDs_JSON','Schedule_Variance','Cost_Variance','Schedule_Performance_Index','Cost_Performance_Index','Estimate_At_Completion','Estimate_To_Complete','Variance_At_Completion'].forEach(field => assert.ok(source.includes(field)));
  assert.ok(source.includes('evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS'));
});

test('EVM actual cost and earned value records require explicit evidence and baseline currency', () => {
  assert.ok(source.includes('At least one supporting evidence document is required.'));
  assert.ok(source.includes('Evidence currency must match the approved baseline.'));
  assert.ok(source.includes('Actual Cost currency must match the approved baseline.'));
});

test('persisting an EVM period snapshot requires Financial Monitoring create permission', () => {
 const start = source.indexOf('function apiCalculateEvmPeriod(');
 const end = source.indexOf('function apiGetEvmProjectData(', start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.includes("evmRequireProject_(projectId, 'create')"));
 assert.ok(!endpoint.includes("evmRequireProject_(projectId, 'view')"));
});

test('Apps Script EVM source parses as valid JavaScript', () => {
 const vm = require('node:vm');
 assert.doesNotThrow(() => new vm.Script(source));
});

test('EVM evidence validates Activity and child execution-node ancestry before insert', () => {
 const start = source.indexOf('function evmFindOwnedRecord_(');
 const end = source.indexOf('\nfunction ', start + 10);
 const owned = source.slice(start, end);
 const helperStart = source.indexOf('function evmValidateEvidenceReferences_(');
 const helperEnd = source.indexOf('\nfunction ', helperStart + 10);
 const helper = source.slice(helperStart, helperEnd);
 const context = {
  DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', MAIN_WBS: 'Main' } },
  findOptionalRecordRowById_: () => null,
  isTruthySheetFlag_: value => value === true || value === 1 || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase()),
  resolveExecutionParent_: (type, id) => {
   if (type === 'ACTIVITY') return { Main_WBS_ID: 'MW-1', Activity_ID: id, Sub_Activity_ID: '' };
   if (type === 'SUB_ACTIVITY') return { Main_WBS_ID: 'MW-1', Activity_ID: 'ACT-1', Sub_Activity_ID: id };
   if (type === 'MAIN_WBS') return { Main_WBS_ID: id, Activity_ID: '', Sub_Activity_ID: '' };
   throw new Error('invalid parent type');
  },
  findRecordRowById_: (tab, field, id) => {
   const rows = {
    'Activities:ACT-1': { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' },
    'Activities:ACT-ARCH': { Project_ID: 'P-1', Is_Archived: true },
    'Activities:ACT-ARCH-YES': { Project_ID: 'P-1', Main_WBS_ID: 'MW-1', Is_Archived: 'YES' },
    'SubActivities:SA-1': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'MW-1' },
    'SubActivities:SA-2': { Project_ID: 'P-2', Activity_ID: 'ACT-2' },
    'SubActivities:SA-ARCH': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'MW-1', Is_Archived: true },
    'SubActivities:SA-ARCH-1': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'MW-1', Is_Archived: '1' },
    'SubActivities:SA-UNDER-ARCH': { Project_ID: 'P-1', Activity_ID: 'ACT-ARCH', Main_WBS_ID: 'MW-1' },
    'SubActivities:SA-WRONG': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'MW-OTHER' },
    'Sub-Tasks:T-1': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_ID: '', Main_WBS_ID: 'MW-1', Parent_Type: 'ACTIVITY', Parent_ID: 'ACT-1', Is_Archived: false },
    'Sub-Tasks:T-ARCH-YES': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_ID: '', Main_WBS_ID: 'MW-1', Parent_Type: 'ACTIVITY', Parent_ID: 'ACT-1', Is_Archived: 'YES' },
    'Sub-Tasks:T-2': { Project_ID: 'P-1', Activity_ID: 'ACT-OTHER' },
    'Sub-Tasks:T-UNDER-ARCH': { Project_ID: 'P-1', Activity_ID: 'ACT-ARCH', Sub_Activity_ID: '', Main_WBS_ID: 'MW-1', Parent_Type: 'ACTIVITY', Parent_ID: 'ACT-ARCH' },
    'Sub-Tasks:T-WRONG': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_ID: '', Main_WBS_ID: 'MW-OTHER', Parent_Type: 'ACTIVITY', Parent_ID: 'ACT-1' },
    'Main:MW-1': { Project_ID: 'P-1', Is_Archived: false }, 'Main:MW-OTHER': { Project_ID: 'P-1', Is_Archived: false },
    'Main:MW-2': { Project_ID: 'P-2' }
   };
   return Object.prototype.hasOwnProperty.call(rows, tab + ':' + id) ? rows[tab + ':' + id] : null;
  }
 };
 context.getTableRecords_ = tab => {
  const fields = { Activities: ['ACT-1','ACT-ARCH','ACT-ARCH-YES','ACT-X'], SubActivities: ['SA-1','SA-2','SA-ARCH','SA-ARCH-1','SA-UNDER-ARCH','SA-WRONG'], Sub-Tasks: ['T-1','T-ARCH-YES','T-2','T-UNDER-ARCH','T-WRONG'], Main: ['MW-1','MW-OTHER','MW-2'] };
  const idFields = { Activities: 'Activity_ID', SubActivities: 'Sub_Activity_ID', Sub-Tasks: 'Task_ID', Main: 'Main_WBS_ID' };
  return (fields[tab] || []).map(id => {
   const row = context.findRecordRowById_(tab, idFields[tab], id);
   return row ? Object.assign({ [idFields[tab]]: id }, row) : null;
  }).filter(Boolean);
 };
 context.getOptionalTableRecords_ = context.getTableRecords_;
 vm.createContext(context);
 vm.runInContext(owned + '\n' + helper, context);
 assert.equal(context.evmValidateEvidenceReferences_('P-1', 'ACT-1', 'MW-1'), true);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', 'MW-OTHER'), /must match the execution node Module ancestry/);
 assert.equal(context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', 'SA-1', ''), true);
 assert.equal(context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', '', 'T-1'), true);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', 'SA-2', ''), /belongs to another project/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', 'SA-ARCH', ''), /archived Task/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', '', 'T-2'), /must match the Sub-Task ancestry/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-ARCH', '', '', ''), /archived Activity/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-ARCH-YES', '', '', ''), /archived Activity/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', 'SA-ARCH-1', ''), /archived Task/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', '', '', 'T-ARCH-YES'), /archived Sub-Task/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', '', 'SA-UNDER-ARCH', ''), /under an archived Activity/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', '', 'SA-WRONG', ''), /inconsistent Module ancestry/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', '', '', 'T-UNDER-ARCH'), /under an archived Activity/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', '', '', 'T-WRONG'), /inconsistent execution hierarchy ancestry/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', '', 'SA-1', 'T-1'), /one execution node/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-X', ''), /Earned Value Activity not found/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', 'MW-2'), /belongs to another project/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', 'WBS-X'), /not found/);
});

test('EVM evidence rejects archived Module references', () => {
 const ownedStart = source.indexOf('function evmFindOwnedRecord_(');
 const validateStart = source.indexOf('function evmValidateEvidenceReferences_(');
 const validateEnd = source.indexOf('\nfunction ', validateStart + 10);
 const context = {
  DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', MAIN_WBS: 'Main' } },
  findRecordRowById_: (tab, field, id) => records[tab + ':' + id] || null,
  isTruthySheetFlag_: value => value === true || value === 1 || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase())
 };
 const records = {
  'Activities:ACT-1': { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' },
  'Main:MW-1': { Project_ID: 'P-1', Is_Archived: 'TRUE' }
 };
 context.getTableRecords_ = tab => Object.keys(records).filter(key => key.startsWith(tab + ':')).map(key =>
  Object.assign({ [({Activities:'Activity_ID',Main:'Main_WBS_ID'})[tab]]: key.slice(tab.length + 1) }, records[key]));
 const vm = require('node:vm');
 vm.createContext(context);
 vm.runInContext(source.slice(ownedStart, validateEnd), context);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', 'ACT-1', ''), /archived execution Module/);
 assert.throws(() => context.evmValidateEvidenceReferences_('P-1', '', 'MW-1'), /archived Module/);
});

test('EVM evidence must reference approved document revisions and accepted quality evidence', () => {
 assert.ok(source.includes('assertGovernanceDocumentEvidence_(projectId, ids'));
 assert.ok(source.includes("String(acceptance.Status || '') !== 'Accepted'"));
 assert.ok(source.includes('Earned Value Activity_ID must match the source quality acceptance.'));
 assert.ok(source.includes('Earned Value WBS_ID must match the source quality acceptance.'));
});

test('EVM review revalidates mutable Activity/WBS and Financial Monitoring references', () => {
 const evStart = source.indexOf('function apiReviewEvmEarnedValueEvidence(');
 const acStart = source.indexOf('function apiReviewEvmActualCost(');
 const calcStart = source.indexOf('function apiSubmitEvmPeriodControl(', acStart);
 const evReview = source.slice(evStart, acStart);
 const acReview = source.slice(acStart, calcStart);
 assert.ok(evReview.includes('evmValidateEvidenceReferences_(auth.projectId, record.Activity_ID, record.WBS_ID, record.Sub_Activity_ID, record.Task_ID)'));
 assert.ok(evReview.includes('evmValidateQualityAcceptance_'));
 assert.ok(acReview.includes("evmFindOwnedRecord_(resolvePhase11TabName_('financials')"));
 assert.ok(acReview.includes('Actual Cost category no longer matches its linked Financial Monitoring item.'));
 assert.ok(acReview.includes("evmApprovedDocuments_(auth.projectId"));
});

test('actual-cost date validation is contained in the actual-cost submission API', () => {
 const start = source.indexOf('function apiCreateEvmActualCost(');
 const end = source.indexOf('function apiReviewEvmActualCost(', start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.includes("const costDate = evmDate_(payload.Cost_Date, 'Cost_Date')"));
 assert.ok(endpoint.includes('Cost_Date: costDate'));
 assert.ok(!endpoint.includes('const baselinePeriod = undefined'));
});

test('Apps Script period controls and snapshots require the approved period-end status date', () => {
 assert.ok(source.includes('asOfDate !== end'));
 assert.ok(source.includes('asOf !== end'));
 assert.ok(source.includes('partial-period PV is not inferred'));
});

test('EVM snapshots use cumulative-to-date sources and require every prior period reconciliation', () => {
 assert.ok(source.includes('const cumulativePeriods = periods.slice(0, currentIndex + 1)'));
 assert.ok(source.includes('Every cumulative control period requires exactly one matching, independently approved EV/AC completeness control'));
 assert.ok(source.includes("Metric_Basis: 'Cumulative-to-date at approved period-end status date'"));
 assert.ok(source.includes("Forecast_Method: cpi !== null && cpi > 0 ? 'BAC / cumulative CPI'"));
 assert.ok(source.includes('Cumulative Earned Value cannot exceed the approved Budget at Completion.'));
});

test('period close reconciles EV and AC ledgers and locks closed periods against late entries', () => {
 assert.ok(source.includes('Declared_EV_Evidence_Count'));
 assert.ok(source.includes('Declared_Earned_Value_Total'));
 assert.ok(source.includes('Earned Value evidence count or total does not match'));
 assert.ok(source.includes('late Earned Value evidence must be handled through a controlled adjustment process'));
 assert.ok(source.includes('late Actual Cost transactions must be handled through a controlled adjustment process'));
});

test('EVM calculation uses cumulative PV and BAC over cumulative CPI for EAC', () => {
 assert.ok(source.includes('pv += planned'));
 assert.ok(source.includes('const eac = cpi !== null && cpi > 0 ? bac / cpi : null'));
 assert.ok(source.includes("Metric_Basis: 'Cumulative-to-date at approved period-end status date'"));
 assert.ok(source.includes("Forecast_Method: cpi !== null && cpi > 0 ? 'BAC / cumulative CPI'"));
});

test('pure EVM period calculator uses cumulative planned value through the selected period', () => {
 assert.ok(periodCalculator.includes('const cumulativePeriods = normalizedPeriods.slice'));
 assert.ok(periodCalculator.includes('cumulativePlannedValue: pv'));
 assert.ok(periodCalculator.includes('metricBasis: \'Cumulative-to-date at approved period-end status date\''));
});

test('earned-value evidence is baseline-revision scoped at review and calculation', () => {
 assert.ok(source.includes("String(record.Cost_Baseline_ID) !== String(currentBaseline.Cost_Baseline_ID)"));
 assert.ok(source.includes("Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)"));
});

test('all EVM source submissions and period approvals use the latest approved baseline revision', () => {
 assert.ok(source.includes('function evmGetLatestApprovedBaseline_(projectId)'));
 assert.ok(source.includes('const baseline = evmGetLatestApprovedBaseline_(auth.projectId)'));
 assert.ok(source.includes('Period control must be approved against the current approved cost-baseline revision.'));
 assert.ok(source.includes('Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)'));
});

test('actual-cost closure is scoped to the same approved baseline revision', () => {
 const start = source.indexOf('function apiCreateEvmActualCost(');
 const end = source.indexOf('function apiReviewEvmActualCost(', start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.includes("String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID)"));
 assert.ok(endpoint.includes("Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)"));
});

test('actual-cost ledger transactions are bound to the exact approved baseline revision', () => {
 const createStart = source.indexOf('function apiCreateEvmActualCost(');
 const reviewStart = source.indexOf('function apiReviewEvmActualCost(', createStart);
 const calcStart = source.indexOf('function apiCalculateEvmPeriod(', reviewStart);
 const submit = source.slice(createStart, reviewStart);
 const review = source.slice(reviewStart, calcStart);
 const calc = source.slice(calcStart, source.indexOf('function apiGetEvmProjectData(', calcStart));
 assert.ok(submit.includes('Cost_Baseline_ID: baseline.Cost_Baseline_ID'));
 assert.ok(submit.includes('Baseline_Revision: baseline.Baseline_Revision'));
 assert.ok(review.includes('evmGetLatestApprovedBaseline_'));
 assert.ok(calc.includes('String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID)'));
 assert.ok(calc.includes('Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)'));
});
test('actual-cost period closure is scoped to the same approved baseline revision', () => {
 const submit = source.slice(source.indexOf('function apiCreateEvmActualCost('), source.indexOf('function apiReviewEvmActualCost('));
 assert.ok(submit.includes("String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID)"));
 assert.ok(submit.includes("Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)"));
});
test('cumulative EV evidence is scoped to the approved baseline revision', () => {
 const calc = source.slice(source.indexOf('function apiCalculateEvmPeriod('), source.indexOf('function apiGetEvmProjectData('));
 assert.ok(calc.includes('String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID)'));
 assert.ok(calc.includes('Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision)'));
});

test('EVM period approval and calculation reconcile active Financial Monitoring source links across the baseline revision', () => {
 const helperStart = source.indexOf('function evmAssertFinancialSourceLinks_(');
 const helperEnd = source.indexOf('function evmValidateEvidenceReferences_(', helperStart);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const financials = [
  { Financial_ID: 'FIN-1', Project_ID: 'P-1', Cost_Category: 'Materials' },
  { Financial_ID: 'FIN-2', Project_ID: 'P-1', Cost_Category: 'Labor' },
  { Financial_ID: 'FIN-3', Project_ID: 'P-2', Cost_Category: 'Materials' }
 ];
 const context = {
  resolvePhase11TabName_: () => 'Financials',
  evmFindOwnedRecord_: (tab, field, id, pid, label) => {
   const matches = financials.filter(row => String(row[field]) === String(id));
   if (!matches.length) throw new Error(label + ' not found: ' + id);
   if (matches.length !== 1) throw new Error(label + ' ID is duplicated; the reference is ambiguous.');
   if (matches[0].Project_ID !== pid) throw new Error(label + ' belongs to another project.');
   return matches[0];
  }
 };
 vm.runInNewContext(source.slice(helperStart, helperEnd), context);
 const base = { Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1', Baseline_Revision: 3, Approval_Status: 'Approved' };
 assert.equal(context.evmAssertFinancialSourceLinks_([
  { ...base, Source_Financial_ID: 'FIN-1', Cost_Category: 'Materials' },
  { ...base, Source_Financial_ID: 'FIN-2', Cost_Category: 'Labor' },
  { ...base, Approval_Status: 'Rejected', Source_Financial_ID: 'FIN-1', Cost_Category: 'Obsolete' }
 ], 'P-1', 'CB-1', 3, 'test ledger'), true);
 assert.throws(() => context.evmAssertFinancialSourceLinks_([
  { ...base, Source_Financial_ID: 'FIN-1', Cost_Category: 'Materials' },
  { ...base, Control_Period: '2027-01', Source_Financial_ID: 'FIN-1', Cost_Category: 'Materials' }
 ], 'P-1', 'CB-1', 3, 'test ledger'), /duplicate active Financial Monitoring source links/);
 assert.throws(() => context.evmAssertFinancialSourceLinks_([
  { ...base, Source_Financial_ID: 'FIN-3', Cost_Category: 'Materials' }
 ], 'P-1', 'CB-1', 3, 'test ledger'), /belongs to another project/);
 assert.throws(() => context.evmAssertFinancialSourceLinks_([
  { ...base, Source_Financial_ID: 'FIN-2', Cost_Category: 'Materials' }
 ], 'P-1', 'CB-1', 3, 'test ledger'), /Cost_Category no longer matches/);
 assert.throws(() => context.evmAssertFinancialSourceLinks_([
  { ...base, Project_ID: 'P-2', Source_Financial_ID: 'FIN-1', Cost_Category: 'Materials' }
 ], 'P-1', 'CB-1', 3, 'test ledger'), /inconsistent project or baseline ownership/);
 const approveStart = source.indexOf('function apiApproveEvmPeriodControl(');
 const approveEnd = source.indexOf('function apiCalculateEvmPeriod(', approveStart);
 const approval = source.slice(approveStart, approveEnd);
 const calcStart = approveEnd;
 const calcEnd = source.indexOf('function apiGetEvmProjectData(', calcStart);
 const calculation = source.slice(calcStart, calcEnd);
 assert.ok(approval.includes('evmAssertFinancialSourceLinks_(baselineActuals'));
 assert.ok(calculation.includes('evmAssertFinancialSourceLinks_(baselineActualCostRows'));
});

test('EVM evidence and Actual Cost reviews reject transactions submitted before period closure but reviewed after closure', () => {
 const helperStart = source.indexOf('function evmAssertPeriodOpenForReview_(');
 const helperEnd = source.indexOf('function evmWriteAudit_(', helperStart);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const context = {
  DB_CONFIG: { TABS: { EVM_PERIOD_CONTROLS: 'Controls' } },
  getTableRecords_: () => [
   { Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1', Baseline_Revision: 2, Control_Period: '2026-12', Status: 'Approved' },
   { Project_ID: 'P-2', Cost_Baseline_ID: 'CB-1', Baseline_Revision: 2, Control_Period: '2026-12', Status: 'Approved' },
   { Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1', Baseline_Revision: 1, Control_Period: '2026-12', Status: 'Approved' },
   { Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1', Baseline_Revision: 2, Control_Period: '2027-01', Status: 'Submitted' }
  ]
 };
 vm.runInNewContext(source.slice(helperStart, helperEnd), context);
 const baseline = { Cost_Baseline_ID: 'CB-1', Baseline_Revision: 2 };
 assert.throws(() => context.evmAssertPeriodOpenForReview_('P-1', baseline, '2026-12', 'Actual Cost transaction'), /period is already closed/);
 assert.equal(context.evmAssertPeriodOpenForReview_('P-1', baseline, '2027-01', 'Actual Cost transaction'), true);
 assert.equal(context.evmAssertPeriodOpenForReview_('P-3', baseline, '2026-12', 'Earned Value evidence'), true);
 const acStart = source.indexOf('function apiReviewEvmActualCost(');
 const acEnd = source.indexOf('function apiSubmitEvmPeriodControl(', acStart);
 const acReview = source.slice(acStart, acEnd);
 const evStart = source.indexOf('function apiReviewEvmEarnedValueEvidence(');
 const evEnd = source.indexOf('function apiCreateEvmActualCost(', evStart);
 const evReview = source.slice(evStart, evEnd);
 assert.ok(acReview.includes("evmAssertPeriodOpenForReview_(auth.projectId, currentBaseline, record.Control_Period, 'Actual Cost transaction')"));
 assert.ok(evReview.includes("evmAssertPeriodOpenForReview_(auth.projectId, currentBaseline, record.Control_Period, 'Earned Value evidence')"));
});

test('period close accepts reviewed rejected rows but excludes them from reconciled totals', () => {
 const start = source.indexOf('function apiApproveEvmPeriodControl(');
 const end = source.indexOf('function apiCalculateEvmPeriod(', start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.includes("String(r.Approval_Status) !== 'Approved' && String(r.Approval_Status) !== 'Rejected'"));
 assert.ok(endpoint.includes("filter(function (r) { return String(r.Approval_Status) === 'Approved'; })"));
 assert.ok(endpoint.includes('approvedActuals.length !== Number(record.Declared_Actual_Cost_Count)'));
 assert.ok(endpoint.includes('approvedEarnedValues.length !== Number(record.Declared_EV_Evidence_Count)'));
});
test('cumulative EVM excludes rejected records and blocks unreviewed records', () => {
 const start = source.indexOf('function apiCalculateEvmPeriod(');
 const end = source.indexOf('function apiGetEvmProjectData(', start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.split("String(r.Approval_Status) !== 'Rejected'").length - 1 >= 2);
 assert.ok(endpoint.includes('All cumulative Actual Cost records must be reviewed'));
 assert.ok(endpoint.includes('All cumulative Earned Value evidence must be reviewed'));
});

test('EVM rejects duplicate accepted-deliverable and Financial Monitoring source links', () => {
 const evStart = source.indexOf('function apiCreateEvmEarnedValueEvidence(');
 const evEnd = source.indexOf('function apiReviewEvmEarnedValueEvidence(', evStart);
 const acStart = source.indexOf('function apiCreateEvmActualCost(');
 const acEnd = source.indexOf('function apiReviewEvmActualCost(', acStart);
 const ev = source.slice(evStart, evEnd);
 const ac = source.slice(acStart, acEnd);
 assert.ok(ev.includes('already linked to Earned Value evidence for the current baseline revision'));
 assert.ok(ev.includes("String(r.Approval_Status) !== 'Rejected'"));
 assert.ok(ac.includes('already linked to an EVM Actual Cost transaction for the current baseline revision'));
 assert.ok(ac.includes("String(r.Approval_Status) !== 'Rejected'"));
});

test('period approval revalidates the baseline period and rejects out-of-period ledger rows', () => {
 const start = source.indexOf('function apiApproveEvmPeriodControl(');
 const end = source.indexOf('function apiCalculateEvmPeriod(', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 assert.ok(body.includes('baselinePeriod.startDate'));
 assert.ok(body.includes('baselinePeriod.endDate'));
 assert.ok(body.includes('controlAsOf !== controlEnd'));
 assert.ok(body.includes('Period control currency must match the approved cost baseline'));
 assert.ok(body.includes('Earned Value evidence date is outside the selected approved control period'));
 assert.ok(body.includes('Actual Cost date is outside the selected approved control period'));
 assert.doesNotMatch(body, /String\(r\.Evidence_Date\) >= String\(record\.Period_Start\)/);
 assert.doesNotMatch(body, /String\(r\.Cost_Date\) >= String\(record\.Period_Start\)/);
});

test('approved EVM cost baselines are bound to a canonical SHA-256 immutable definition', () => {
 const crypto = require('node:crypto');
 const start = source.indexOf('function evmCanonicalJson_(');
 const end = source.indexOf('function evmGetLatestApprovedBaseline_(', start);
 assert.ok(start >= 0 && end > start);
 const helpers = source.slice(start, end);
 const context = {
   Utilities: {
     DigestAlgorithm: { SHA_256: 'sha256' },
     Charset: { UTF_8: 'utf8' },
     computeDigest: (_algorithm, value) => Array.from(crypto.createHash('sha256').update(value, 'utf8').digest()).map(byte => byte > 127 ? byte - 256 : byte)
   }
 };
 vm.runInNewContext(helpers, context);
 const record = {
   Project_ID: 'P-1', Baseline_Revision: 1, Currency_Code: 'USD',
   Budget_At_Completion: 1000, Time_Phased_Periods_JSON: '[{"controlPeriod":"M1","plannedValue":1000}]',
   Source_Change_Request_ID: '', Supersedes_Cost_Baseline_ID: '',
   Created_By: 'owner@example.com', Created_At: '2026-12-04T00:00:00Z'
 };
 record.Definition_Hash = context.evmBaselineFingerprint_(record);
 assert.equal(context.evmAssertBaselineIntegrity_(record), record);
 assert.throws(() => context.evmAssertBaselineIntegrity_({
   ...record, Time_Phased_Periods_JSON: '[{"controlPeriod":"M1","plannedValue":900}]'
 }), /integrity check failed/);
 assert.throws(() => context.evmAssertBaselineIntegrity_({
   ...record, Definition_Hash: ''
 }), /integrity check failed/);
});

test('EVM baseline creation stores its immutable definition hash and approval rechecks it', () => {
 assert.ok(source.includes('record.Definition_Hash = evmBaselineFingerprint_(record)'));
 const start = source.indexOf('function apiApproveEvmCostBaseline(');
 const end = source.indexOf('function apiCreateEvmEarnedValueEvidence(', start);
 assert.ok(start >= 0 && end > start);
 assert.ok(source.slice(start, end).includes('evmAssertBaselineIntegrity_(record)'));
});

test('latest approved EVM baseline rejects gaps and duplicate revisions', () => {
 const start = source.indexOf('function evmGetLatestApprovedBaseline_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
   if (source[i] === '{') depth++;
   if (source[i] === '}') {
     depth--;
     if (depth === 0) { end = i + 1; break; }
   }
 }
 assert.ok(end > start);
 const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { EVM_COST_BASELINES: 'EVM_COST_BASELINES' } },
   getTableRecords_: () => [
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 2 },
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 1 }
   ],
   evmAssertBaselineIntegrity_: record => record
 });
 assert.equal(fn('P-1').Baseline_Revision, 2);
 const duplicate = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { EVM_COST_BASELINES: 'EVM_COST_BASELINES' } },
   getTableRecords_: () => [
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 1 },
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 1 }
   ],
   evmAssertBaselineIntegrity_: record => record
 });
 assert.throws(() => duplicate('P-1'), /missing, duplicated, or out of sequence/);
 const gap = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { EVM_COST_BASELINES: 'EVM_COST_BASELINES' } },
   getTableRecords_: () => [
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 1 },
     { Project_ID: 'P-1', Status: 'Approved', Baseline_Revision: 3 }
   ],
   evmAssertBaselineIntegrity_: record => record
 });
 assert.throws(() => gap('P-1'), /missing, duplicated, or out of sequence/);
});


test('EVM source acceptance must match the exact Activity, Task or Sub-Task evidence reference', () => {
 const ownedStart = source.indexOf('function evmFindOwnedRecord_(');
 const ownedEnd = source.indexOf('\nfunction ', ownedStart + 10);
 const qualityStart = source.indexOf('function evmValidateQualityAcceptance_(');
 const qualityEnd = source.indexOf('\nfunction ', qualityStart + 10);
 let validatedAcceptanceRefs = null;
 const context = {
  DB_CONFIG: { TABS: { QUALITY_ACCEPTANCE: 'Acceptance' } },
  getTableRecords_: tab => tab === 'Acceptance' ? [{ Project_ID: 'P-1', Status: 'Accepted', Activity_ID: 'ACT-1', Sub_Activity_ID: 'SA-1', Task_ID: '', WBS_ID: 'MW-1', Acceptance_ID: 'Q-1' }] : [],
  evmValidateEvidenceReferences_: (...args) => { validatedAcceptanceRefs = args; return true; },
  findRecordRowById_: () => ({
   Project_ID: 'P-1', Status: 'Accepted', Activity_ID: 'ACT-1',
   Sub_Activity_ID: 'SA-1', Task_ID: '', WBS_ID: 'MW-1'
  })
 };
 vm.createContext(context);
 vm.runInContext(source.slice(ownedStart, ownedEnd) + '\n' + source.slice(qualityStart, qualityEnd), context);
 assert.ok(context.evmValidateQualityAcceptance_('P-1', 'Q-1', 'ACT-1', 'MW-1', 'SA-1', ''));
 assert.deepEqual(Array.from(validatedAcceptanceRefs), ['P-1', 'ACT-1', 'MW-1', 'SA-1', '']);
 assert.throws(() => context.evmValidateQualityAcceptance_('P-1', 'Q-1', 'ACT-1', 'MW-1', 'SA-2', ''), /Sub_Activity_ID must match/);
 assert.throws(() => context.evmValidateQualityAcceptance_('P-1', 'Q-1', 'ACT-1', 'MW-1', '', 'T-1'), /Task_ID must match/);
});


test('EVM create transaction removes a partially written record when the sheet adapter throws', () => {
  const start = source.indexOf('function evmPersistNewRecordAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const rows = [];
  const context = {
    insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
      record[idField] = 'EVM-1';
      rows.push(Object.assign({}, record));
      throw new Error('injected post-write sheet failure');
    },
    deleteRecordsByIds_: (tab, field, ids) => {
      for (let i = rows.length - 1; i >= 0; i--) if (ids.includes(rows[i][field])) rows.splice(i, 1);
    },
    findRecordRowById_: (_tab, field, id) => rows.find(row => String(row[field]) === String(id)) || null,
    evmPriorAuditIds_: () => [],
    evmWriteAudit_: () => { throw new Error('audit must not run after failed insert'); },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  const record = { EVM_Evidence_ID: '' };
  assert.throws(() => persist('Evidence', 'EVM_Evidence_ID', 'EVM-EV', 5, record, {}, 'CREATE_EVM', 'test'),
    /injected post-write sheet failure/);
  assert.equal(rows.length, 0);
});

test('EVM create transaction removes a partially persisted audit entry after write failure', () => {
  const start = source.indexOf('function evmPersistNewRecordAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const rows = [{ EV_Evidence_ID: 'EVM-1' }];
  const audits = [{ Audit_ID: 'AUD-OLD' }];
  const context = {
    insertRecordWithGeneratedId_: (_tab, _field, _prefix, _pad, record) => { record.EV_Evidence_ID = 'EVM-1'; return 'EVM-1'; },
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'Evidence' ? rows : audits;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    },
    findRecordRowById_: (_tab, field, id) => rows.find(row => String(row[field]) === String(id)) || null,
    evmPriorAuditIds_: () => ['AUD-OLD'],
    evmWriteAudit_: () => { audits.push({ Audit_ID: 'AUD-NEW' }); throw new Error('injected audit flush failure'); },
    evmRemoveFailedAudit_: (_action, _id, prior) => {
      for (let i = audits.length - 1; i >= 0; i--) if (!prior.includes(audits[i].Audit_ID)) audits.splice(i, 1);
    }
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  const record = { EV_Evidence_ID: '' };
  assert.throws(() => persist('Evidence', 'EV_Evidence_ID', 'EVM-EV', 5, record, {}, 'CREATE_EVM', 'test'),
    /injected audit flush failure/);
  assert.equal(rows.length, 0);
  assert.deepEqual(audits.map(row => row.Audit_ID), ['AUD-OLD']);
});


test('EVM create transaction refuses to delete a mismatched same-ID row during after-image failure', () => {
  const start = source.indexOf('function evmPersistNewRecordAndAuditUnderLock_(');
  const end = source.indexOf('\nfunction evmPersistUpdateAndAuditUnderLock_(', start);
  const rows = [];
  let auditCalls = 0;
  const context = {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'EVM-MISMATCH';
      rows.push(Object.assign({}, record, { Description: 'changed externally' }));
      return 'EVM-MISMATCH';
    },
    findRecordRowById_: (_tab, field, id) => rows.find(row => String(row[field]) === String(id)) || null,
    deleteRecordsByIds_: () => { throw new Error('must not delete the replacement row'); },
    evmPriorAuditIds_: () => [],
    evmWriteAudit_: () => { auditCalls++; },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('Evidence', 'EVM_Evidence_ID', 'EVM-EV', 5,
    { EVM_Evidence_ID: '', Description: 'expected' }, {}, 'CREATE_EVM', 'test'),
    /automatic rollback was incomplete.*changed outside the transaction after-image/);
  assert.equal(rows.length, 1, 'same-ID replacement must remain for Administrator review');
  assert.equal(auditCalls, 0, 'audit must not be written when create after-image is mismatched');
});

test('EVM update transaction verifies its persisted after-image before audit', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const end = source.indexOf('\nfunction evmNormalizePeriods_(', start);
  const before = { EV_Evidence_ID: 'EVM-VERIFY', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1 };
  const row = Object.assign({}, before);
  let auditCalls = 0;
  const context = {
    evmPriorAuditIds_: () => [],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => { row.Approval_Status = 'Suspended'; },
    evmWriteAudit_: () => { auditCalls++; },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('Evidence', 'EV_Evidence_ID', 'EVM-VERIFY', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /automatic rollback was incomplete.*changed outside the expected transaction after-image/);
  assert.equal(row.Approval_Status, 'Suspended');
  assert.equal(auditCalls, 0, 'audit must not be written when update after-image is mismatched');
});

test('EVM update transaction restores the before-image and removes only the failed audit entry', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { EV_Evidence_ID: 'EVM-1', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1 };
  const row = Object.assign({}, before);
  const audits = [{ Audit_ID: 'AUD-OLD' }];
  const context = {
    evmPriorAuditIds_: () => ['AUD-OLD'],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(row, patch),
    evmWriteAudit_: () => { audits.push({ Audit_ID: 'AUD-NEW' }); throw new Error('injected review audit failure'); },
    evmRemoveFailedAudit_: (_action, _id, prior) => {
      for (let i = audits.length - 1; i >= 0; i--) if (!prior.includes(audits[i].Audit_ID)) audits.splice(i, 1);
    }
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('Evidence', 'EV_Evidence_ID', 'EVM-1', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /injected review audit failure/);
  assert.deepEqual(row, before);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
});


test('EVM update transaction restores a row when the sheet adapter mutates and then throws', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { Actual_Cost_ID: 'AC-1', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1 };
  const row = Object.assign({}, before);
  let writes = 0, auditCalls = 0;
  const context = {
    evmPriorAuditIds_: () => [],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => {
      Object.assign(row, patch);
      writes++;
      if (writes === 1) throw new Error('injected partial update write failure');
    },
    evmWriteAudit_: () => { auditCalls++; },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('ActualCosts', 'Actual_Cost_ID', 'AC-1', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /injected partial update write failure/);
  assert.deepEqual(row, before);
  assert.equal(writes, 2);
  assert.equal(auditCalls, 0);
});


test('all EVM create and review endpoints use compensating write-and-audit helpers', () => {
  function extract(name) {
    const start = source.indexOf('function ' + name + '(');
    assert.ok(start >= 0, name + ' must exist');
    const open = source.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') depth++;
      if (source[i] === '}') {
        depth--;
        if (depth === 0) return source.slice(start, i + 1);
      }
    }
    throw new Error('Unterminated function ' + name);
  }
  for (const name of [
    'apiCreateEvmCostBaseline', 'apiCreateEvmEarnedValueEvidence',
    'apiCreateEvmActualCost', 'apiSubmitEvmPeriodControl', 'apiCalculateEvmPeriod'
  ]) {
    assert.ok(extract(name).includes('evmPersistNewRecordAndAuditUnderLock_'),
      name + ' must compensate a partial create or audit failure');
  }
  for (const name of [
    'apiApproveEvmCostBaseline', 'apiReviewEvmEarnedValueEvidence',
    'apiReviewEvmActualCost', 'apiApproveEvmPeriodControl'
  ]) {
    assert.ok(extract(name).includes('evmPersistUpdateAndAuditUnderLock_'),
      name + ' must restore its before-image if the update or audit fails');
  }
});


test('EVM update transaction reports incomplete rollback when the before-image write fails', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { Actual_Cost_ID: 'AC-2', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1 };
  const row = Object.assign({}, before);
  let writes = 0;
  const context = {
    evmPriorAuditIds_: () => [],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => {
      writes++;
      if (writes === 1) {
        Object.assign(row, patch);
        throw new Error('injected EVM primary write failure');
      }
      throw new Error('injected EVM compensation failure');
    },
    evmWriteAudit_: () => { throw new Error('audit must not run'); },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('ActualCosts', 'Actual_Cost_ID', 'AC-2', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /EVM record update failed and automatic rollback was incomplete.*injected EVM compensation failure/);
  assert.equal(row.Approval_Status, 'Approved');
  assert.equal(writes, 2);
});

test('EVM create transaction reports incomplete rollback when a partially persisted row cannot be removed', () => {
  const start = source.indexOf('function evmPersistNewRecordAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const rows = [];
  const context = {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'EVM-2';
      rows.push(Object.assign({}, record));
      throw new Error('injected EVM create write failure');
    },
    deleteRecordsByIds_: () => { throw new Error('injected EVM create compensation failure'); },
    findRecordRowById_: (_tab, field, id) => rows.find(row => String(row[field]) === String(id)) || null,
    evmPriorAuditIds_: () => [],
    evmWriteAudit_: () => { throw new Error('audit must not run'); },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('Evidence', 'EVM_Evidence_ID', 'EVM-EV', 5,
    { EVM_Evidence_ID: '' }, {}, 'CREATE_EVM', 'test'),
    /EVM record write failed and automatic rollback was incomplete.*injected EVM create compensation failure/);
  assert.equal(rows.length, 1);
});


test('EVM reference lookups fail closed on duplicate IDs and cross-table WBS ambiguity', () => {
  function extractFunction(name) {
    const start = source.indexOf('function ' + name + '(');
    assert.ok(start >= 0, name + ' must exist');
    const open = source.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < source.length; i += 1) {
      if (source[i] === '{') depth += 1;
      if (source[i] === '}') {
        depth -= 1;
        if (depth === 0) return source.slice(start, i + 1);
      }
    }
    throw new Error(name + ' has an unterminated body');
  }
  const implementation = [
    extractFunction('evmFindOwnedRecord_'),
    extractFunction('evmValidateEvidenceReferences_')
  ].join('\n');
  const tables = {
    Activities: [
      { Activity_ID: 'ACT-DUP', Project_ID: 'P-1', Main_WBS_ID: 'MW-1' },
      { Activity_ID: 'ACT-DUP', Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }
    ],
    Main: [{ Main_WBS_ID: 'MW-1', Project_ID: 'P-1', Is_Archived: false }]
  };
  const context = {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', MAIN_WBS: 'Main' } },
    getTableRecords_: tab => (tables[tab] || []).map(row => Object.assign({}, row)),
    getOptionalTableRecords_: tab => (tables[tab] || []).map(row => Object.assign({}, row)),
    isTruthySheetFlag_: value => value === true || value === 1 ||
      ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase()),
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null
  };
  vm.createContext(context);
  vm.runInContext(implementation, context);
  assert.throws(
    () => context.evmValidateEvidenceReferences_('P-1', 'ACT-DUP', ''),
    /ID is duplicated; the reference is ambiguous/
  );
  tables.Activities = [];
  tables.Main.push({ Main_WBS_ID: 'MW-1', Project_ID: 'P-1', Is_Archived: false });
  assert.throws(
    () => context.evmValidateEvidenceReferences_('P-1', '', 'MW-1'),
    /ID is duplicated; the reference is ambiguous/
  );
});


test('EVM calculation source ledgers reject blank and duplicate record identities', () => {
  const start = source.indexOf('function evmAssertUniqueLedgerIdentities_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'EVM ledger identity guard must exist');
  const guard = vm.runInNewContext('(' + source.slice(start, end) + ')', {});
  assert.equal(guard([{ EVM_Control_ID: 'CTRL-1' }, { EVM_Control_ID: 'CTRL-2' }],
    'EVM_Control_ID', 'controls'), true);
  assert.throws(() => guard([{ Actual_Cost_ID: 'AC-1' }, { Actual_Cost_ID: 'AC-1' }],
    'Actual_Cost_ID', 'actual costs'), /missing or duplicate Actual_Cost_ID/);
  assert.throws(() => guard([{ EV_Evidence_ID: '' }],
    'EV_Evidence_ID', 'evidence'), /missing or duplicate EV_Evidence_ID/);
});

test('EVM period calculation rejects ambiguous controls and duplicate cumulative source-ledger identities', () => {
  const start = source.indexOf('function apiCalculateEvmPeriod(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'EVM period calculator must exist');
  const body = source.slice(start, end);
  assert.match(body, /evmAssertUniqueLedgerIdentities_\(controls, 'EVM_Control_ID'/);
  assert.match(body, /evmAssertUniqueLedgerIdentities_\(baselineActualCostRows, 'Actual_Cost_ID'/);
  assert.match(body, /evmAssertUniqueLedgerIdentities_\(evidenceRows, 'EV_Evidence_ID'/);
  assert.match(body, /periodControls\.length > 1/);
  assert.doesNotMatch(body, /const control = controls\.find\(/);
});


test('EVM period approval rejects duplicate actual-cost and earned-value source identities before approval', () => {
  const start = source.indexOf('function apiApproveEvmPeriodControl(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(start >= 0 && end > start, 'EVM period approval API must exist');
  const body = source.slice(start, end);
  assert.match(body, /evmAssertUniqueLedgerIdentities_\(earnedValues, 'EV_Evidence_ID'/);
  assert.match(body, /evmAssertUniqueLedgerIdentities_\(baselineActuals, 'Actual_Cost_ID'/);
  assert.ok(body.indexOf("evmAssertUniqueLedgerIdentities_(earnedValues") <
    body.indexOf("const patch = { Status: 'Approved'"),
    'identity preflight must occur before the period-control approval write');
});


test('EVM project read API rejects missing and duplicate identities across all returned ledgers', () => {
  function extract(src, name) {
    const start = src.indexOf('function ' + name + '(');
    assert.ok(start >= 0, name + ' must exist');
    const open = src.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < src.length; i++) {
      if (src[i] === '{') depth++;
      if (src[i] === '}') {
        depth--;
        if (depth === 0) return src.slice(start, i + 1);
      }
    }
    throw new Error('Unterminated function: ' + name);
  }
  const api = extract(source, 'apiGetEvmProjectData');
  const identityGuard = vm.runInNewContext('(' + extract(source, 'evmAssertUniqueLedgerIdentities_') + ')');
  const tabs = {
    EVM_COST_BASELINES: 'CostBaselines',
    EVM_EARNED_VALUE_EVIDENCE: 'EarnedValueEvidence',
    EVM_ACTUAL_COSTS: 'ActualCosts',
    EVM_PERIOD_CONTROLS: 'PeriodControls',
    EVM_PERIOD_SNAPSHOTS: 'PeriodSnapshots'
  };
  const valid = {
    CostBaselines: [{ Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1' }],
    EarnedValueEvidence: [{ Project_ID: 'P-1', EV_Evidence_ID: 'EV-1' }],
    ActualCosts: [{ Project_ID: 'P-1', Actual_Cost_ID: 'AC-1' }],
    PeriodControls: [{ Project_ID: 'P-1', EVM_Control_ID: 'PC-1' }],
    PeriodSnapshots: [{ Project_ID: 'P-1', EVM_Period_ID: 'EP-1' }]
  };
  function run(datasets) {
    const context = {
      DB_CONFIG: { TABS: tabs },
      evmRequireProject_: projectId => ({ projectId: String(projectId) }),
      evmGetLatestApprovedBaseline_: () => ({ Cost_Baseline_ID: 'CB-1' }),
      getTableRecords_: tab => datasets[tab] || [],
      evmAssertUniqueLedgerIdentities_: identityGuard
    };
    return vm.runInNewContext('(' + api + ')', context)('P-1');
  }
  const result = run(valid);
  assert.equal(result.success, true);
  assert.equal(result.actualCosts.length, 1);

  const ledgers = [
    ['CostBaselines', 'Cost_Baseline_ID'],
    ['EarnedValueEvidence', 'EV_Evidence_ID'],
    ['ActualCosts', 'Actual_Cost_ID'],
    ['PeriodControls', 'EVM_Control_ID'],
    ['PeriodSnapshots', 'EVM_Period_ID']
  ];
  for (const [tab, field] of ledgers) {
    const duplicate = Object.assign({}, valid, {
      [tab]: [
        { Project_ID: 'P-1', [field]: 'DUP-1' },
        { Project_ID: 'P-1', [field]: 'DUP-1' }
      ]
    });
    assert.throws(() => run(duplicate), new RegExp('missing or duplicate ' + field));
  }
  const missing = Object.assign({}, valid, {
    PeriodSnapshots: [{ Project_ID: 'P-1', EVM_Period_ID: '' }]
  });
  assert.throws(() => run(missing), /missing or duplicate EVM_Period_ID/);
});


test('EVM update compensation restores only transaction-owned fields and preserves unrelated concurrent edits', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { Actual_Cost_ID: 'AC-3', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1, Notes: 'original' };
  const row = Object.assign({}, before);
  const context = {
    evmPriorAuditIds_: () => [],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(row, patch),
    evmWriteAudit_: () => { row.Notes = 'concurrent note edit'; throw new Error('injected audit failure'); },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('ActualCosts', 'Actual_Cost_ID', 'AC-3', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /injected audit failure/);
  assert.equal(row.Approval_Status, 'Submitted');
  assert.equal(row.Record_Revision, 1);
  assert.equal(row.Notes, 'concurrent note edit');
});

test('EVM update compensation refuses to overwrite an intervening change to a transaction-owned field', () => {
  const start = source.indexOf('function evmPersistUpdateAndAuditUnderLock_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { Actual_Cost_ID: 'AC-4', Project_ID: 'P-1', Approval_Status: 'Submitted', Record_Revision: 1 };
  const row = Object.assign({}, before);
  const context = {
    evmPriorAuditIds_: () => [],
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(row, patch),
    evmWriteAudit_: () => { row.Approval_Status = 'Suspended'; throw new Error('injected audit failure'); },
    evmRemoveFailedAudit_: () => {}
  };
  const persist = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => persist('ActualCosts', 'Actual_Cost_ID', 'AC-4', before,
    { Approval_Status: 'Approved', Record_Revision: 2 }, {}, 'REVIEW_EVM', 'test'),
    /automatic rollback was incomplete.*changed outside the expected transaction after-image/);
  assert.equal(row.Approval_Status, 'Suspended');
  assert.equal(row.Record_Revision, 2);
});
