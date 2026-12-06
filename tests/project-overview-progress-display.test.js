'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const codeGs = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const securityGs = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const valueMatch = html.match(/    function overviewProgressValue_\([\s\S]*?\n    }\n/);
const formatMatch = html.match(/    function formatOverviewProgress_\([\s\S]*?\n    }\n/);
const rowsMatch = html.match(/    function getOverviewWeightedRows_\(selected\) \{[\s\S]*?\n    }\n\n    function updateProjectMainWbsChart_/);
assert.ok(valueMatch, 'expected project overview numeric validator');
assert.ok(formatMatch, 'expected project overview progress formatter');
assert.ok(rowsMatch, 'expected project overview weighted-row calculator');

const nullableHelpersStart = codeGs.indexOf('function nullableNonNegativeNumber_(');
const nullableHelpersEnd = codeGs.indexOf('function apiGetProjectOverviewData(projectId)', nullableHelpersStart);
const nullableHelpers = codeGs.slice(nullableHelpersStart, nullableHelpersEnd);
assert.ok(nullableHelpersStart >= 0 && nullableHelpersEnd > nullableHelpersStart, 'expected Apps Script nullable helpers');
const codeSandbox = {};
vm.createContext(codeSandbox);
vm.runInContext(nullableHelpers + '\nthis.nullableNumber = nullableNonNegativeNumber_; this.nullableProgress = nullableProgressPercent_; this.sumNullable = sumNullableNonNegativeField_;', codeSandbox);
const sandbox = { APP_STATE: { projectOverviewData: {} } };
vm.createContext(sandbox);
vm.runInContext(valueMatch[0] + '\n' + formatMatch[0] + '\n' + rowsMatch[0].replace(/\n\n    function updateProjectMainWbsChart_[\s\S]*$/, '') +
  '\nthis.formatOverviewProgress = formatOverviewProgress_; this.getOverviewWeightedRows = getOverviewWeightedRows_;', sandbox);

test('project overview preserves a genuine zero and rejects missing or invalid progress', () => {
  sandbox.APP_STATE.projectOverviewData = {
    project: { Progress_Method: 'Manually Approved WBS Weights' },
    mainWbs: [
      { id: 'M-1', weight: 100, progress: 0 },
      { id: 'M-2', weight: 0, progress: '' },
      { id: 'M-3', weight: 0, progress: 120 }
    ],
    subWbs: [], activities: []
  };
  const rows = sandbox.getOverviewWeightedRows('ALL_MAIN');
  assert.equal(rows[0].progress, 0);
  assert.equal(rows[0].earned, 0);
  assert.equal(rows[1].progress, null);
  assert.equal(rows[1].earned, null);
  assert.equal(rows[2].progress, null);
  assert.equal(rows[2].earned, null);
});

test('earned-weight rollup inputs are unavailable when any main WBS progress is incomplete', () => {
  sandbox.APP_STATE.projectOverviewData = {
    project: { Progress_Method: 'Approved Activity Weights' },
    mainWbs: [
      { id: 'M-1', WBS_Weight: 60, progress: 50 },
      { id: 'M-2', WBS_Weight: 40, progress: '' }
    ],
    subWbs: [], activities: []
  };
  const rows = sandbox.getOverviewWeightedRows('ALL_MAIN');
  assert.equal(rows[0].weight, 60);
  assert.equal(rows[0].earned, 30);
  assert.equal(rows[1].weight, 40);
  assert.equal(rows[1].earned, null);
  assert.equal(rows.every(row => row.earned !== null), false);
});

test('missing weight basis does not become a zero-weight WBS contribution', () => {
  sandbox.APP_STATE.projectOverviewData = {
    project: { Progress_Method: 'Approved Activity Weights' },
    mainWbs: [
      { id: 'M-1', WBS_Weight: 60, progress: 50 },
      { id: 'M-2', WBS_Weight: '', progress: 50 }
    ],
    subWbs: [], activities: []
  };
  const rows = sandbox.getOverviewWeightedRows('ALL_MAIN');
  assert.equal(rows[0].weight, null);
  assert.equal(rows[1].weight, null);
  assert.equal(rows[0].earned, null);
  assert.equal(rows[1].earned, null);
});


test('calculates Activity peer shares directly under Main WBS and ignores legacy Sub WBS rows', () => {
  sandbox.APP_STATE.projectOverviewData = {
    project: { Progress_Method: 'Approved Activity Weights' },
    mainWbs: [{ id: 'M-1', WBS_Weight: 100, progress: 50 }],
    subWbs: [
      { id: 'S-1', parentId: 'M-1', WBS_Weight: 30, progress: 50 },
      { id: 'S-2', parentId: 'M-1', WBS_Weight: 70, progress: 50 }
    ],
    activities: [
      { id: 'A-1', mainWbsId: 'M-1', weight: 30, progress: 50 },
      { id: 'A-2', mainWbsId: 'M-1', weight: 70, progress: 50 }
    ]
  };
  const rows = sandbox.getOverviewWeightedRows('MAIN:M-1');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].level, 'Activity');
  assert.equal(rows[0].weight, 30);
  assert.equal(rows[1].weight, 70);
  assert.equal(rows[0].earned, 15);
  assert.equal(rows[1].earned, 35);
});

test('progress formatter distinguishes zero, missing, invalid and out-of-range values', () => {
  assert.equal(sandbox.formatOverviewProgress(0, 1), '0.0%');
  assert.equal(sandbox.formatOverviewProgress('', 1), '—');
  assert.equal(sandbox.formatOverviewProgress('not-a-number', 1), '—');
  assert.equal(sandbox.formatOverviewProgress(101, 1), '—');
});

test('published presentation charts and progress logs preserve unavailable progress', () => {
  const presentation = fs.readFileSync(path.join(root, 'Presentation.html'), 'utf8');
  const weightedStart = presentation.indexOf('function getOverviewWeightedRows_(selected) {');
  const weightedEnd = presentation.indexOf('function updateProjectMainWbsChart_()', weightedStart);
  const weightedHelper = presentation.slice(weightedStart, weightedEnd);
  assert.match(weightedHelper, /const percent = value =>/);
  assert.match(weightedHelper, /numeric !== null && numeric <= 100 \? numeric : null/);
  assert.match(presentation, /validProgress === null \? null/);
  assert.match(presentation, /data: rows\.map\(x => x\.progress\)/);
  assert.match(presentation, /data: rows\.map\(x => x\.earned\)/);
  assert.match(presentation, /l\.Reported_Progress_Pct, 1\)/);
  assert.match(presentation, /r\.actualPct ===? null \? '—'/);
  assert.match(presentation, /presentationProgressValue_\(it\.progressPct\)/);
  assert.match(presentation, /pctClamped === null \? '—'/);
  assert.match(presentation, /allocationCoverage: res\.allocationCoverage/);
  assert.match(presentation, /allocationComplete && uniquePeopleCount > 0/);
  assert.match(presentation, /overallocatedCount === null \? '—'/);
  assert.match(presentation, /Allocation Unavailable/);
  assert.doesNotMatch(presentation, /Number\(r\.totalActiveAllocationPct\)\s*\|\|\s*0/);

  assert.doesNotMatch(presentation, /Number\(x\.progress\)\s*\|\|\s*0/);
  assert.doesNotMatch(presentation, /Number\(x\.earned\)\s*\|\|\s*0/);
  assert.doesNotMatch(presentation, /Reported_Progress_Pct\s*\|\|\s*0/);
  assert.ok(html.includes("formatOverviewProgress_(l.Reported_Progress_Pct, 1)"));
  assert.ok(html.includes("log.Reported_Progress_Pct == null ? '' : log.Reported_Progress_Pct"));
  assert.ok(html.includes("act.actualPct == null ? '' : act.actualPct"));
  assert.doesNotMatch(html, /Reported_Progress_Pct\s*\|\|\s*0/);
});

test('published presentation uses the same method-aware WBS weighting algorithm as the main app', () => {
  const presentation = fs.readFileSync(path.join(root, 'Presentation.html'), 'utf8');
  const mainMatch = html.match(/    function getOverviewWeightedRows_\(selected\) \{[\s\S]*?\n    }\n\n    function updateProjectMainWbsChart_/);
  const presentationMatch = presentation.match(/    function getOverviewWeightedRows_\(selected\) \{[\s\S]*?\n    }\n\n    function updateProjectMainWbsChart_/);
  assert.ok(mainMatch, 'main app weighted-row algorithm must exist');
  assert.ok(presentationMatch, 'published presentation weighted-row algorithm must exist');
  assert.equal(presentationMatch[0], mainMatch[0]);
  for (const method of ['Manually Approved WBS Weights', 'Quantity-Based Accomplishment', 'Duration-Based Weighting']) {
    assert.ok(presentationMatch[0].includes(method), method + ' must use the selected progress method');
  }
});

test('project overview chart and narrative render paths do not coerce unavailable progress to zero', () => {
  assert.match(html, /Progress unavailable — source value is missing or invalid/);
  assert.match(html, /formatOverviewProgress_\(r\.Actual_Progress, 1\)/);
  assert.match(html, /formatOverviewProgress_\(r\.Earned_Weight, 2\)/);
  assert.match(html, /data: rows\.map\(x => x\.progress\)/);
  assert.ok(html.includes('topProj.map(p => overviewProgressValue_(p.Overall_Planned_Progress))'));
  assert.ok(html.includes('formatOverviewProgress_(res.project.Overall_Actual_Progress, 1)'));
  assert.doesNotMatch(html, /data: rows\.map\(x => Number\(x\.progress\) \|\| 0\)/);
});


test('portfolio, register, weekly report and print views do not coerce missing progress to zero', () => {
  assert.ok(html.includes('formatOverviewProgress_(p.Overall_Planned_Progress, 1)'));
  assert.ok(html.includes('formatOverviewProgress_(p.Overall_Actual_Progress, 1)'));
  assert.ok(html.includes('formatOverviewProgress_(r.Overall_Planned_Progress, 1)'));
  assert.ok(html.includes('formatOverviewProgress_(proj.Overall_Actual_Progress, 1)'));
  assert.ok(html.includes("document.getElementById('p-planned').value = p.Overall_Planned_Progress == null ? '' : p.Overall_Planned_Progress;"));
  assert.ok(html.includes("document.getElementById('p8-wk-actual').value = r.Overall_Actual_Progress == null ? '' : r.Overall_Actual_Progress;"));
  assert.doesNotMatch(html, /Overall_(?:Planned|Actual)_Progress\s*\|\|\s*0/);
});

test('Apps Script adapters preserve missing, invalid and genuine zero progress values', () => {
  assert.equal(codeSandbox.nullableNumber(''), null);
  assert.equal(codeSandbox.nullableNumber(null), null);
  assert.equal(codeSandbox.nullableNumber(-1), null);
  assert.equal(codeSandbox.nullableNumber('0'), 0);
  assert.equal(codeSandbox.nullableNumber('12.5'), 12.5);
  assert.equal(codeSandbox.nullableProgress(''), null);
  assert.equal(codeSandbox.nullableProgress('101'), null);
  assert.equal(codeSandbox.nullableProgress('-1'), null);
  assert.equal(codeSandbox.nullableProgress('0'), 0);
  assert.equal(codeSandbox.nullableProgress('100'), 100);
});

test('project dashboard currency formatter preserves negative variance amounts', () => {
  const match = html.match(/function formatCurrencyNum\(val\) \{[\s\S]*?\n    \}/);
  assert.ok(match, 'project dashboard currency formatter must exist');
  const formatter = new Function(match[0] + '; return formatCurrencyNum;')();
  assert.equal(formatter(null), '—');
  assert.equal(formatter(''), '—');
  assert.equal(formatter('not-a-number'), '—');
  assert.equal(formatter(0), '0.00');
  assert.equal(formatter(-12.5), '-12.50');
});

test('executive financial aggregation rejects incomplete or invalid source rows', () => {
  assert.equal(codeSandbox.sumNullable([{ amount: 0 }, { amount: '0' }], 'amount'), 0);
  assert.equal(codeSandbox.sumNullable([{ amount: 12.5 }, { amount: 7.5 }], 'amount'), 20);
  assert.equal(codeSandbox.sumNullable([], 'amount'), null);
  assert.equal(codeSandbox.sumNullable([{ amount: 12.5 }, { amount: '' }], 'amount'), null);
  assert.equal(codeSandbox.sumNullable([{ amount: 12.5 }, {}], 'amount'), null);
  assert.equal(codeSandbox.sumNullable([{ amount: 12.5 }, { amount: 'invalid' }], 'amount'), null);
  assert.equal(codeSandbox.sumNullable([{ amount: 12.5 }, { amount: -1 }], 'amount'), null);
  assert.equal(codeSandbox.sumNullable([{ amount: Number.MAX_VALUE }, { amount: Number.MAX_VALUE }], 'amount'), null);
});

test('executive dashboard financial roll-up uses nullable sums and permission gating', () => {
  const start = codeGs.indexOf('function apiGetExecutiveDashboardData(activeProjectId)');
  const end = codeGs.indexOf('\nfunction buildExecutiveReportText_', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.ok(api.includes("const canViewFinancial = ctx.isAdmin === true || Boolean(ctx.permissions['Financial_Monitoring'] && ctx.permissions['Financial_Monitoring'].view === true);"));
  assert.match(api, /const finAll = canViewFinancial \? safePhase11Records_/);
  assert.match(api, /sumNullableNonNegativeField_\(pFin, 'Budget_Amount'\)/);
  assert.match(api, /sumNullableNonNegativeField_\(pFin, 'Actual_Spend'\)/);
  assert.match(api, /sumNullableNonNegativeField_\(projectRows, 'Budget_Amount'\)/);
  assert.match(api, /sumNullableNonNegativeField_\(projectRows, 'Actual_Spend'\)/);
  assert.match(api, /sumNullableNonNegativeField_\(pFin, 'Committed_Amount'\)/);
  assert.match(api, /portfolioCommitted: portfolioCommitted === null \? null/);
  assert.ok(codeGs.includes('Not available (financial source data is missing, incomplete, or restricted)'));
  assert.doesNotMatch(api, /Number\([^\n]*(?:Budget_Amount|Actual_Spend|portfolioBudget|portfolioActual)[^\n]*\|\|\s*0/);
});

test('portfolio financial roll-ups suppress sums when project currencies are mixed or missing', () => {
 const helperStart = codeGs.indexOf('function getConsistentProjectCurrency_(');
 const helperEnd = codeGs.indexOf('function sumNullableNonNegativeField_', helperStart + 10);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const helperSource = codeGs.slice(helperStart, helperEnd);
 assert.match(helperSource, /currencies\.some/);
 assert.match(helperSource, /unique\.length === 1/);
 const executiveStart = codeGs.indexOf('function apiGetExecutiveDashboardData(');
 const executiveEnd = codeGs.indexOf('function buildExecutiveReportText_', executiveStart);
 const executive = codeGs.slice(executiveStart, executiveEnd);
 assert.match(executive, /getConsistentProjectCurrency_\(projectRows\)/);
 assert.match(executive, /portfolioCurrency \? sumNullableNonNegativeField_/);
 const portfolioStart = codeGs.indexOf('function apiGetPortfolioData(filters)');
 const portfolioEnd = codeGs.indexOf('Creates a new project in Projects', portfolioStart);
 const portfolio = codeGs.slice(portfolioStart, portfolioEnd);
 assert.match(portfolio, /getConsistentProjectCurrency_\(visibleProjects\)/);
 assert.match(portfolio, /financialCoverageComplete = canViewFinancial && Boolean\(financialCurrency\) && visibleProjects\.every/);
 assert.match(portfolio, /sumNullableNonNegativeField_\(rows, 'Budget_Amount'\) !== null/);
 assert.match(portfolio, /sumNullableNonNegativeField_\(rows, 'Actual_Spend'\) !== null/);
 assert.match(executive, /portfolioCurrency: portfolioCurrency/);
});

test('executive portfolio API preserves nullable legacy financial totals and commitments', () => {
  const start = codeGs.indexOf('function apiGetPortfolioData(filters)');
  const end = codeGs.indexOf('\nfunction apiGetProjectRegisterData', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /const canViewFinancial = canViewModule\('Financial_Monitoring'\)/);
  assert.match(api, /const totalBudget = financialCoverageComplete \?/);
  assert.match(api, /const totalActualSpend = financialCoverageComplete \?/);
  assert.match(api, /financialRowsByProject = new Map\(\)/);
  assert.doesNotMatch(api, /totalBudget \+= parseFloat/);
});

test('legacy threshold alerts gate financial reads by Financial Monitoring permission', () => {
  const start = codeGs.indexOf('function apiGetAlertThresholdsData(activeProjectId, options)');
  const end = codeGs.indexOf('\nfunction resolvePhase15TabName_', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.ok(api.includes("const canViewFinancial = ctx.isAdmin === true || Boolean(ctx.permissions['Financial_Monitoring'] && ctx.permissions['Financial_Monitoring'].view === true);"));
  assert.match(api, /const financialRows = canViewFinancial\s*\?\s*safePhase14Rows_/);
  assert.match(api, /: \[\];/);
  assert.match(api, /nullableNonNegativeNumber_\(f\.Budget_Amount\)/);
  assert.match(api, /nullableNonNegativeNumber_\(f\.Actual_Spend\)/);
  assert.match(api, /unavailableFinancialRows \+= 1/);
  assert.match(api, /financialData: \{/);
  assert.match(api, /status: !canViewFinancial \? 'restricted'/);
  assert.match(api, /unavailableRows: canViewFinancial \? unavailableFinancialRows : null/);
  assert.doesNotMatch(api, /Number\(f\.(?:Budget_Amount|Actual_Spend)\) \|\| 0/);
});

test('legacy schedule-risk and generated presentation payloads preserve unavailable progress', () => {
  const riskStart = codeGs.indexOf('function apiGetCrossModuleWorkData(activeProjectId, options)');
  const riskEnd = codeGs.indexOf('\n// ============================================================================\n// PHASE 21:', riskStart);
  const riskApi = codeGs.slice(riskStart, riskEnd);
  assert.ok(riskStart >= 0 && riskEnd > riskStart);
  assert.match(riskApi, /nullableProgressPercent_\(r\[sp\.progressFields\[m\]\]\)/);
  assert.match(riskApi, /var riskState = 'DATA_UNAVAILABLE'/);
  assert.doesNotMatch(riskApi, /pct === 0\) pct = 100/);
  assert.doesNotMatch(riskApi, /pct === null\) pct = 100/);
  assert.match(riskApi, /dataUnavailable:/);
  assert.match(riskApi, /permission: 'WBS_Schedule'/);
  assert.match(riskApi, /permission: 'Deliverables'/);
  assert.match(riskApi, /rows: canViewModule\('WBS_Schedule'\) \?/);
  assert.match(riskApi, /restrictedModules/);
  assert.match(html, /pctClamped === null \? '—' : pctClamped \+ '%'/);
  assert.match(html, /Some schedule modules are excluded because view permission is not granted/);

  const scheduleStart = codeGs.indexOf('function apiGetScheduleRiskData(activeProjectId, options)');
  const scheduleEnd = codeGs.indexOf('\n// ============================================================================\n// PHASE 16:', scheduleStart);
  const scheduleApi = codeGs.slice(scheduleStart, scheduleEnd);
  assert.ok(scheduleStart >= 0 && scheduleEnd > scheduleStart);
  assert.match(scheduleApi, /permission: 'WBS_Schedule'/);
  assert.match(scheduleApi, /permission: 'Deliverables'/);
  assert.match(scheduleApi, /rows: canViewModule\('WBS_Schedule'\) \?/);
  assert.match(scheduleApi, /restrictedModules/);
  assert.match(scheduleApi, /dataUnavailableCount \+= 1/);
  assert.match(scheduleApi, /dataUnavailable: dataUnavailableCount/);

  const crossStart = codeGs.indexOf('function apiGetCrossModuleWorkData(activeProjectId, options)');
  const crossEnd = codeGs.indexOf('\n// ============================================================================\n// PHASE 21:', crossStart);
  const crossApi = codeGs.slice(crossStart, crossEnd);
  assert.ok(crossStart >= 0 && crossEnd > crossStart);
  assert.match(crossApi, /permission: 'WBS_Schedule'/);
  assert.match(crossApi, /permission: 'Deliverables'/);
  assert.match(crossApi, /permission: 'Milestones'/);
  assert.match(crossApi, /permission: 'Permits'/);
  assert.match(crossApi, /restrictedModules = specs\.filter/);

  const scopeStart = codeGs.indexOf('function apiGetPresentationScopeOptions(projectId)');
  const scopeEnd = codeGs.indexOf('\n/**\n * Gathers scoped project data', scopeStart);
  const scopeApi = codeGs.slice(scopeStart, scopeEnd);
  assert.ok(scopeStart >= 0 && scopeEnd > scopeStart);
  assert.match(scopeApi, /progress: nullableProgressPercent_\(m\.Actual_Progress\)/);
  assert.match(scopeApi, /progress: nullableProgressPercent_\(s\.Actual_Progress\)/);

  const deckStart = codeGs.indexOf('function apiGenerateClientPresentation(config)');
  const deckEnd = codeGs.indexOf('\nfunction ', deckStart + 10);
  const deckApi = codeGs.slice(deckStart, deckEnd);
  assert.ok(deckStart >= 0 && deckEnd > deckStart);
  assert.match(deckApi, /plannedProgressPct: nullableProgressPercent_\(project\.Overall_Planned_Progress\)/);
  assert.match(deckApi, /actualProgressPct: nullableProgressPercent_\(project\.Overall_Actual_Progress\)/);
  assert.match(deckApi, /plannedPct: nullableProgressPercent_\(m\.Planned_Progress\)/);
  assert.match(deckApi, /actualPct: nullableProgressPercent_\(m\.Actual_Progress\)/);
});

test('project updates validate optional financial and progress fields', () => {
  const start = codeGs.indexOf('function apiUpdateProject(projectId, updates, reason)');
  const end = codeGs.indexOf('\nfunction ', start + 10);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /nullableNonNegativeNumber_\(raw\)/);
  assert.match(api, /nullableProgressPercent_\(raw\)/);
  assert.match(api, /cleanUpdates\[field\] = ''/);
  assert.match(api, /must be a non-negative number/);
  assert.match(api, /must be a number between 0 and 100/);
});

test('new project creation preserves missing financial and progress inputs', () => {
  const start = codeGs.indexOf('function apiCreateProject(payload)');
  const end = codeGs.indexOf('\nfunction ', start + 10);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /resolveOptionalNonNegative\('Contract_Value'\)/);
  assert.match(api, /resolveOptionalNonNegative\('Approved_Budget'\)/);
  assert.match(api, /resolveOptionalProgress\('Overall_Planned_Progress'\)/);
  assert.match(api, /resolveOptionalProgress\('Overall_Actual_Progress'\)/);
  assert.doesNotMatch(api, /Number\(payload\.(?:Contract_Value|Approved_Budget|Overall_Planned_Progress|Overall_Actual_Progress)\) \|\| 0/);
  assert.ok(html.includes("p.Contract_Value == null ? '' : p.Contract_Value"));
  assert.ok(html.includes("p.Approved_Budget == null ? '' : p.Approved_Budget"));
});

test('Main WBS and Activity saves preserve blank values while legacy Sub WBS writes are retired', () => {
  const mainStart = codeGs.indexOf('function apiSaveMainWbs(payload)');
  const mainEnd = codeGs.indexOf('\nfunction ', mainStart + 10);
  const mainApi = codeGs.slice(mainStart, mainEnd);
  assert.ok(mainStart >= 0 && mainEnd > mainStart);
  assert.match(mainApi, /resolveNonNegativeInput\('WBS_Weight'\)/);
  assert.match(mainApi, /resolveProgressInput\('Planned_Progress'\)/);
  assert.match(mainApi, /resolveProgressInput\('Actual_Progress'\)/);
  assert.match(mainApi, /resolveDurationInput\('Baseline_Duration'/);
  assert.match(mainApi, /resolveDurationInput\('Actual_Duration'/);
  assert.doesNotMatch(mainApi, /Number\(payload\.(?:WBS_Weight|Planned_Progress|Actual_Progress)\) \|\| 0/);

  const subStart = codeGs.indexOf('function apiSaveSubWbs(payload)');
  const subEnd = codeGs.indexOf('\nfunction ', subStart + 10);
  const subApi = codeGs.slice(subStart, subEnd);
  assert.match(subApi, /Sub WBS is a retired legacy hierarchy level and cannot be created or updated/);

  const activityStart = codeGs.indexOf('function apiSaveActivity(payload)');
  const activityEnd = codeGs.indexOf('\nfunction ', activityStart + 10);
  const activityApi = codeGs.slice(activityStart, activityEnd);
  assert.match(activityApi, /New Sub WBS assignments are retired/);
  assert.match(activityApi, /resolveNonNegativeInput\('Activity_Weight'\)/);
  assert.match(activityApi, /resolveNonNegativeInput\('Target_Quantity'\)/);
});
test('financial, procurement and workload inputs preserve blanks and reject invalid amounts', () => {
  const workloadStart = codeGs.indexOf('function apiSaveTeamWorkloadAssignment(projectId, payload)');
  const workloadEnd = codeGs.indexOf('\nfunction ', workloadStart + 10);
  const workloadApi = codeGs.slice(workloadStart, workloadEnd);
  assert.ok(workloadStart >= 0 && workloadEnd > workloadStart);
  assert.match(workloadApi, /nullableNonNegativeNumber_\(allocationText\)/);
  assert.match(workloadApi, /allocPct = allocationText === '' \? '' : parsedAllocation/);
  assert.match(workloadApi, /Workload allocation must be a non-negative number/);

  const financialStart = codeGs.indexOf('function apiSaveFinancialItem(projectId, payload)');
  const financialEnd = codeGs.indexOf('\nfunction ', financialStart + 10);
  const financialApi = codeGs.slice(financialStart, financialEnd);
  assert.ok(financialStart >= 0 && financialEnd > financialStart);
  assert.match(financialApi, /nullableNonNegativeNumber_\(raw\)/);
  assert.match(financialApi, /if \(raw === ''\) return ''/);
  assert.match(financialApi, /must be a non-negative number/);
  assert.doesNotMatch(financialApi, /Math\.max\(0, Number\(payload\.(?:Budget_Amount|Committed_Amount|Actual_Spend)\) \|\| 0/);

  const procurementStart = codeGs.indexOf('function apiSaveProcurementItem(projectId, payload)');
  const procurementEnd = codeGs.indexOf('\nfunction ', procurementStart + 10);
  const procurementApi = codeGs.slice(procurementStart, procurementEnd);
  assert.ok(procurementStart >= 0 && procurementEnd > procurementStart);
  assert.match(procurementApi, /nullableNonNegativeNumber_\(raw\)/);
  assert.match(procurementApi, /qty !== '' && unitCost !== ''/);
  assert.match(procurementApi, /explicitTotal = rawTotal !== ''[\s\S]*?: ''/);
  assert.doesNotMatch(procurementApi, /Math\.max\(0, Number\(payload\.(?:Quantity|Unit_Cost|Total_Cost)\) \|\| 0/);
});

test('team workload rollups preserve missing and invalid allocation values', () => {
  const start = codeGs.indexOf('function apiGetTeamWorkloadData(projectId)');
  const end = codeGs.indexOf('\nfunction apiSaveTeamWorkloadAssignment', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /nullableNonNegativeNumber_\(w\.Workload_Allocation_Pct\)/);
  assert.match(api, /activeAllocationComplete/);
  assert.match(api, /totalActiveAllocationPct: e\.activeAllocationComplete \?/);
  assert.match(api, /allocationCoverage: \{/);
  assert.doesNotMatch(api, /parseFloat\(w\.Workload_Allocation_Pct\) \|\| 0/);
  assert.ok(html.includes("avgUtil === null ? '—'"));
  assert.ok(html.includes("pct === null ? '—' : pct + '%'"));
  assert.ok(html.includes('Allocation Unavailable'));
  assert.ok(html.includes('Some active workload allocations are missing or invalid'));
  assert.ok(html.includes("allocationCoverage: res.allocationCoverage || { status: 'incomplete' }"));
});

test('executive and threshold alerts gate workload and procurement data by permission', () => {
  const execStart = codeGs.indexOf('function apiGetExecutiveDashboardData(activeProjectId)');
  const execEnd = codeGs.indexOf('\nfunction buildExecutiveReportText_', execStart);
  const execApi = codeGs.slice(execStart, execEnd);
  assert.ok(execStart >= 0 && execEnd > execStart);
  assert.ok(execApi.includes("const canViewWorkload = ctx.isAdmin === true || Boolean(ctx.permissions['Team_Workload'] && ctx.permissions['Team_Workload'].view === true);"));
  assert.match(execApi, /const workloadAll = canViewWorkload[\s\S]*?: \[\]/);
  assert.match(execApi, /workloadData: \{/);
  assert.match(execApi, /overallocatedCount: workloadCoverageComplete && workloadHasRecords \?/);
  assert.match(execApi, /status: !canViewWorkload \? 'restricted' : \(!workloadHasRecords \? 'no_records'/);
  assert.match(execApi, /Latest_Progress: canViewProgress && latestProgressRecord/);
  assert.match(execApi, /Procurement_Count: canViewProcurement \?/);

  const alertStart = codeGs.indexOf('function apiGetAlertThresholdsData(activeProjectId, options)');
  const alertEnd = codeGs.indexOf('\n// ============================================================================\n// PHASE 15:', alertStart);
  const alertApi = codeGs.slice(alertStart, alertEnd);
  assert.ok(alertStart >= 0 && alertEnd > alertStart);
  assert.ok(alertApi.includes("const canViewWorkload = ctx.isAdmin === true || Boolean(ctx.permissions['Team_Workload'] && ctx.permissions['Team_Workload'].view === true);"));
  assert.ok(alertApi.includes("const canViewProcurement = ctx.isAdmin === true || Boolean(ctx.permissions['Procurement_Logistics'] && ctx.permissions['Procurement_Logistics'].view === true);"));
  assert.match(alertApi, /nullableNonNegativeNumber_\(w\.Workload_Allocation_Pct\)/);
  assert.match(alertApi, /workloadCoverageComplete/);
  assert.match(alertApi, /const workloadHasRecords = workloadRows\.length > 0/);
  assert.match(alertApi, /status: !canViewWorkload \? 'restricted' : \(!workloadHasRecords \? 'no_records'/);
  assert.match(alertApi, /isActiveTeamWorkloadAssignment_\(w\)/);
  assert.match(alertApi, /openProcurement: canViewProcurement \?/);
  assert.doesNotMatch(alertApi, /parseFloat\(w\.Workload_Allocation_Pct\) \|\| 0/);
  assert.match(codeGs, /Executive workload coverage:/);
  assert.match(codeGs, /Missing\/Invalid Target Dates:/);
});

test('weekly report progress preserves blanks and validates nonblank values', () => {
  const start = codeGs.indexOf('function apiSaveWeeklyReport(projectId, payload)');
  const end = codeGs.indexOf('\nfunction ', start + 10);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /const resolveWeeklyProgress = function/);
  assert.match(api, /nullableProgressPercent_\(raw\)/);
  assert.match(api, /if \(raw === ''\) return ''/);
  assert.match(api, /if \(parsed === null\) throw new Error/);
  assert.match(api, /return defaultValue === null \? '' : defaultValue/);
  assert.doesNotMatch(api, /Number\(proj\.Overall_(?:Planned|Actual)_Progress\) \|\| 0/);
  assert.ok(html.includes("proj.Overall_Planned_Progress == null ? ''"));
  assert.ok(html.includes("r.Overall_Actual_Progress == null ? ''"));
});

test('daily progress logs preserve blank progress and do not reset linked activities to zero', () => {
  const saveStart = codeGs.indexOf('function apiSaveProgressLog(projectId, payload, applyToSchedule)');
  const saveEnd = codeGs.indexOf('\nfunction apiReviewProgressLog', saveStart);
  const saveApi = codeGs.slice(saveStart, saveEnd);
  assert.ok(saveStart >= 0 && saveEnd > saveStart);
  assert.match(saveApi, /rawQuantity/);
  assert.match(saveApi, /nullableNonNegativeNumber_\(rawQuantity\)/);
  assert.match(saveApi, /qtyDone = rawQuantity === '' \? '' : parsedQuantity/);
  assert.doesNotMatch(saveApi, /Number\(payload\.Quantity_Accomplished\) \|\| 0/);
  assert.match(saveApi, /rawProgressPct/);
  assert.match(saveApi, /nullableProgressPercent_\(rawProgressPct\)/);
  assert.match(saveApi, /pctVal !== ''/);
  assert.match(saveApi, /Reported progress must be a number between 0 and 100/);
  assert.doesNotMatch(saveApi, /Number\(payload\.Reported_Progress_Pct\) \|\| 0/);

  const reviewStart = codeGs.indexOf('function apiReviewProgressLog(projectId, logId, decision, applyToSchedule)');
  const reviewEnd = codeGs.indexOf('\nfunction ', reviewStart + 10);
  const reviewApi = codeGs.slice(reviewStart, reviewEnd);
  assert.ok(reviewStart >= 0 && reviewEnd > reviewStart);
  assert.match(reviewApi, /nullableNonNegativeNumber_\(existing\.Quantity_Accomplished\)/);
  assert.doesNotMatch(reviewApi, /Number\(existing\.Quantity_Accomplished\) \|\| 0/);
  assert.match(reviewApi, /nullableProgressPercent_\(existing\.Reported_Progress_Pct\)/);
  assert.match(reviewApi, /Reported progress is unavailable; the linked activity was not changed/);
  assert.doesNotMatch(reviewApi, /Number\(existing\.Reported_Progress_Pct\) \|\| 0/);
  assert.ok(html.includes("act.actualPct == null ? '' : act.actualPct"));
  assert.ok(html.includes("log.Reported_Progress_Pct == null ? '' : log.Reported_Progress_Pct"));
  assert.ok(html.includes("log.Quantity_Accomplished == null ? '' : log.Quantity_Accomplished"));
  assert.ok(html.includes("l.Quantity_Accomplished == null || l.Quantity_Accomplished === '' ? '—'"));

});

test('interactive Gantt preserves unavailable progress and blank quick edits', () => {
  assert.ok(html.includes('actualPct: overviewProgressValue_(m.Actual_Progress)'));
  assert.ok(html.includes('actualPct: overviewProgressValue_(sa.Actual_Progress)'));
  assert.ok(html.includes('actualPct: overviewProgressValue_(task.Actual_Progress)'));
  assert.ok(html.includes('actualPct: overviewProgressValue_(a.Actual_Progress)'));
  assert.ok(html.includes('r.earnedWeight = assigned === null || r.actualPct === null ? null : assigned * r.actualPct / 100'));
  assert.ok(html.includes('const nonNegativeBasis = value =>'));
  assert.ok(html.includes('values.some(value => value === null)'));
  assert.ok(html.includes('mainProjectWeights.every(value => value !== null)'));
  assert.ok(html.includes("r.assignedWeight === null ? '—'"));
  assert.doesNotMatch(html, /Number\(item\.(?:Target_Quantity|Baseline_Duration|Activity_Weight|WBS_Weight)\) \|\| 0/);
  assert.ok(html.includes("totalEarnedProjectWeight === null ? '—'"));
  assert.ok(html.includes("r.equivalentProgress === null ? '—'"));
  assert.ok(html.includes("act.Actual_Progress == null ? '' : act.Actual_Progress"));

  const start = codeGs.indexOf('function apiQuickUpdateGanttActivity(activityId, updates)');
  const end = codeGs.indexOf('\nfunction ', start + 10);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.ok(api.includes("patch.Planned_Progress = rawPlanned === '' ? '' : planned"));
  assert.ok(api.includes("patch.Actual_Progress = rawActual === '' ? '' : actual"));
  assert.ok(api.includes('nullableProgressPercent_(rawActual)'));
  assert.doesNotMatch(api, /Number\(updates\.(?:Planned_Progress|Actual_Progress)\) \|\| 0/);
});

test('project overview enforces schedule, milestone, risk, issue and weekly-report permissions', () => {
  const start = codeGs.indexOf('function apiGetProjectOverviewData(projectId)');
  const end = codeGs.indexOf('\nfunction apiGetPortfolioData(filters)', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /const canViewSchedule = canViewModule\('WBS_Schedule'\)/);
  assert.match(api, /const canViewMilestones = canViewModule\('Milestones'\)/);
  assert.match(api, /const canViewRisks = canViewModule\('Risks'\)/);
  assert.match(api, /const canViewIssues = canViewModule\('Issues'\)/);
  assert.match(api, /const canViewDeliverables = canViewModule\('Deliverables'\)/);
  assert.match(api, /const canViewWeeklyReports = canViewModule\('Progress'\) && canViewModule\('Weekly_Reports'\)/);
  assert.match(api, /riskRecords: canViewRisks \? risks : null/);
  assert.match(api, /issueRecords: canViewIssues \? issues : null/);
  assert.match(api, /moduleVisibility: \{/);
  assert.ok(html.includes("data.risks == null ? '—'"));
  assert.ok(html.includes("data.issues == null ? '—'"));
  assert.ok(html.includes("data.milestoneSummary == null ? '—'"));
  assert.ok(html.includes("data.deliverables == null ? '—'"));
  assert.ok(html.includes("Some project overview sections are hidden because module view permission is not granted"));
});

test('portfolio reporting withholds restricted or incomplete workload and procurement metrics', () => {
  const start = codeGs.indexOf('function apiGetPortfolioData(filters)');
  const end = codeGs.indexOf('\nfunction apiGetProjectRegisterData', start);
  const api = codeGs.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(api, /const canViewWorkload = canViewModule\('Team_Workload'\)/);
  assert.match(api, /const workload = canViewWorkload \? getTableRecords_/);
  assert.match(api, /nullableNonNegativeNumber_\(w\.Workload_Allocation_Pct\)/);
  assert.match(api, /avgResourceUtilization = workloadCoverageComplete[\s\S]*?\: null/);
  assert.match(api, /const totalProcurementItems = canViewProcurement[\s\S]*?\: null/);
  assert.match(api, /const pendingPermitsAndApprovals = permitApprovalVisible[\s\S]*?\: null/);
  assert.match(api, /const canViewDeliverables = canViewModule\('Deliverables'\)/);
  assert.match(api, /const pendingDeliverables = canViewDeliverables[\s\S]*?\: null/);
  assert.doesNotMatch(api, /parseFloat\(w\.Workload_Allocation_Pct\) \|\| 0/);
  assert.ok(html.includes("k.pendingDeliverables == null ? '—' : k.pendingDeliverables"));
});

test('PMO snapshot metrics do not replace a selected project missing amount with portfolio totals', () => {
  const match = codeGs.match(/function computePhase19CurrentMetrics_\(pid\) \{[\s\S]*?\n\}/);
  assert.ok(match, 'PMO snapshot metric calculator must exist');
  const factory = new Function(
    'apiGetExecutiveDashboardData', 'apiGetAlertThresholdsData',
    'apiGetScheduleRiskData', 'apiGetEscalationsData',
    match[0] + '; return computePhase19CurrentMetrics_;'
  );
  const makeCompute = data => factory(
    () => data,
    () => ({ counts: { high: 0 } }),
    () => ({ counts: { overdue: 0 } }),
    () => ({ counts: { open: 0 } })
  );
  const compute = makeCompute({
    projectRows: [{ Project_ID: 'P-1', Budget_Amount: null, Committed_Amount: null, Actual_Spend: null, Variance_Amount: null }],
    summary: { portfolioBudget: 900, portfolioCommitted: 300, portfolioActual: 700, portfolioVariance: 200 }
  });
  const project = compute('P-1');
  assert.equal(project.totalBudget, null);
  assert.equal(project.totalCommitted, null);
  assert.equal(project.totalActual, null);
  assert.equal(project.budgetVariance, null);

  const zeroCompute = makeCompute({
    projectRows: [{ Project_ID: 'P-1', Budget_Amount: 0, Committed_Amount: 0, Actual_Spend: 0, Variance_Amount: 0 }],
    summary: { portfolioBudget: 900, portfolioCommitted: 300, portfolioActual: 700, portfolioVariance: 200 }
  });
  const zeroProject = zeroCompute('P-1');
  assert.equal(zeroProject.totalBudget, 0);
  assert.equal(zeroProject.totalCommitted, 0);
  assert.equal(zeroProject.totalActual, 0);
  assert.equal(zeroProject.budgetVariance, 0);
  assert.equal(zeroCompute('').totalBudget, 900);
});

test('PMO financial snapshot text labels missing amounts as unavailable', () => {
  for (const source of [html, fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8')]) {
    assert.ok(source.includes("const formatMetric = value => value == null || !Number.isFinite(Number(value))"));
    assert.ok(source.includes("const budget = formatMetric(c.totalBudget);"));
    assert.ok(source.includes("const committed = formatMetric(c.totalCommitted);"));
    assert.ok(source.includes("const variance = formatMetric(c.budgetVariance);"));
    assert.ok(!source.includes("Number(c.totalBudget || 0).toFixed(2)"));
  }
});

test('project overview and progress APIs return nullable progress and WBS inputs', () => {
  const overviewStart = codeGs.indexOf('function apiGetProjectOverviewData(projectId)');
  const overviewEnd = codeGs.indexOf('\nfunction ', overviewStart + 10);
  const overviewApi = codeGs.slice(overviewStart, overviewEnd);
  const progressStart = codeGs.indexOf('function apiGetProgressAndWeeklyReports(projectId)');
  const progressEnd = codeGs.indexOf('\nfunction ', progressStart + 10);
  const progressApi = codeGs.slice(progressStart, progressEnd);
  assert.match(overviewApi, /Overall_Actual_Progress: canViewSchedule \? nullableProgressPercent_\(project\.Overall_Actual_Progress\) : null/);
  assert.match(overviewApi, /progress: nullableProgressPercent_\(w\.Actual_Progress\)/);
  assert.match(overviewApi, /weight: nullableNonNegativeNumber_\(w\.WBS_Weight\)/);
  assert.match(overviewApi, /subWbs:[\s\S]*?weight: nullableNonNegativeNumber_\(w\.WBS_Weight\)/);
  assert.match(overviewApi, /Earned_Weight:[\s\S]*?: null/);
  assert.match(progressApi, /actualPct: progressPercent\(a\.Actual_Progress\)/);
  assert.match(progressApi, /Overall_Actual_Progress: progressPercent\(proj\.Overall_Actual_Progress\)/);
  assert.doesNotMatch(overviewApi, /Number\(project\.Overall_Actual_Progress\)\s*\|\|\s*0/);
});


test('legacy WBS, workload, procurement and daily-log views preserve unavailable numeric values', () => {
  for (const source of [html, fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8')]) {
    assert.ok(source.includes("m.WBS_Weight == null || m.WBS_Weight === '' ? '—'"));
    assert.ok(source.includes("m.Baseline_Duration == null || m.Baseline_Duration === '' ? '—'"));
    assert.ok(source.includes("a.Schedule_Variance_Days == null || a.Schedule_Variance_Days === '' ? '—'"));
    assert.ok(source.includes("w.Workload_Allocation_Pct == null || w.Workload_Allocation_Pct === '' ? '—'"));
    assert.ok(source.includes("w.Workload_Allocation_Pct == null ? '' : w.Workload_Allocation_Pct"));
    assert.ok(source.includes("l.Quantity_Accomplished == null || l.Quantity_Accomplished === '' ? '—'"));
    assert.ok(source.includes("log.Quantity_Accomplished == null ? '' : log.Quantity_Accomplished"));
  }
  assert.ok(html.includes("p.Quantity == null || p.Quantity === '' ? '—'"));
  assert.ok(html.includes("p.Quantity == null ? '' : p.Quantity"));
  assert.ok(html.includes("p.Unit_Cost == null ? '' : p.Unit_Cost"));
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8').includes("p.Contract_Value == null ? '' : p.Contract_Value"));
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8').includes("p.Approved_Budget == null ? '' : p.Approved_Budget"));
});


test('PMO snapshot variance cards preserve unavailable financial variance', () => {
  for (const source of [html, fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8')]) {
    assert.ok(source.includes("cur.budgetVariance == null || !Number.isFinite(Number(cur.budgetVariance)) ? '—'"));
    assert.ok(source.includes("cur.budgetVariance == null || !Number.isFinite(Number(cur.budgetVariance)) ? 'text-slate-500'"));
    assert.doesNotMatch(source, /Number\(cur\.budgetVariance \|\| 0\)/);
  }
});


test('portfolio over-allocation cards preserve incomplete workload coverage', () => {
  for (const source of [html, fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8')]) {
    assert.ok(source.includes("sum.overallocatedCount == null || !Number.isFinite(Number(sum.overallocatedCount)) ? '—'"));
    assert.ok(source.includes("sum.overallocatedCount == null || !Number.isFinite(Number(sum.overallocatedCount)) ? 'text-slate-500'"));
    assert.doesNotMatch(source, /sum\.overallocatedCount\s*\|\|\s*0/);
  }
});


test('dashboard resource rollup rejects blank, invalid and negative allocation totals', () => {
  assert.ok(html.includes("const rawPct = r.totalActiveAllocationPct;"));
  assert.ok(html.includes("const parsedPct = rawPct == null || String(rawPct).trim() === '' ? null : Number(rawPct);"));
  assert.ok(html.includes("const pct = Number.isFinite(parsedPct) && parsedPct >= 0 ? parsedPct : null;"));
});


test('overview no longer offers a Sub WBS filter or uses legacy Sub WBS as a progress tier', () => {
  const overviewStart = html.indexOf('function renderProjectOverview_(data)');
  const overviewEnd = html.indexOf('function overviewProgressValue_', overviewStart);
  const overview = html.slice(overviewStart, overviewEnd);
  assert.doesNotMatch(overview, /Specific Sub WBS/);
  assert.doesNotMatch(rowsMatch[0], /Sub WBS|subById|selected\.startsWith\('SUB:'/);
});


test('project overview V2 response contract matches the API weekly narrative payload', () => {
  const responseSchemasStart = securityGs.indexOf('const API_V2_RESPONSE_SCHEMAS_');
  assert.ok(responseSchemasStart >= 0, 'expected V2 response schema registry');
  const schemaLine = securityGs.slice(responseSchemasStart).split(String.fromCharCode(10))
    .find(line => line.includes('apiGetProjectOverviewData:'));
  assert.ok(schemaLine, 'expected a V2 response schema for project overview');
  assert.match(schemaLine, /weeklyNarratives/);
  assert.doesNotMatch(schemaLine, /weeklyReports/);

  const overviewStart = codeGs.indexOf('function apiGetProjectOverviewData(projectId)');
  const overviewEnd = codeGs.indexOf(String.fromCharCode(10) + 'function apiGetPortfolioData(', overviewStart + 10);
  assert.ok(overviewStart >= 0, 'expected Project Overview endpoint');
  assert.ok(overviewEnd > overviewStart, 'expected endpoint boundary');
  const overviewApi = codeGs.slice(overviewStart, overviewEnd);
  assert.match(overviewApi, /weeklyNarratives:/);
});
