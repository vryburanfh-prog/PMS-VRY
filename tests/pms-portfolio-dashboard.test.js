'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPmsPortfolioDashboardModel } = require('../src/pms-portfolio-dashboard');
const fs = require('node:fs');
const path = require('node:path');
const appsScriptSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

const portfolio = {
  success: true,
  context: { isAdmin: true, permissions: {} },
  projects: [
    { Project_ID: 'P-1', Project_Name: 'Alpha', Project_Status: 'Active', Project_Health: 'Amber', Overall_Planned_Progress: 60, Overall_Actual_Progress: 50 },
    { Project_ID: 'P-2', Project_Name: 'Beta', Project_Status: 'Completed', Project_Health: 'Green', Overall_Planned_Progress: 100, Overall_Actual_Progress: 100 }
  ],
  kpis: { totalProjects: 2, avgPortfolioProgress: 75, criticalRisks: 1, openIssues: 2 }
};

test('Apps Script portfolio KPI aggregation rejects coerced nonnumeric progress values', () => {
 const start = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.ok(endpoint.includes('const normalizePortfolioProgress = function (value)'));
 assert.ok(endpoint.includes("typeof value !== 'number' && typeof value !== 'string'"));
 assert.ok(endpoint.includes('normalizePortfolioProgress(p.Overall_Planned_Progress)'));
 assert.ok(endpoint.includes('normalizePortfolioProgress(p.Overall_Actual_Progress)'));
 assert.ok(!endpoint.includes('Number(plannedRaw)'));
 assert.ok(!endpoint.includes('Number(actualRaw)'));
});

test('portfolio financial KPIs aggregate the Financial Monitoring fields written by its save API', () => {
 const start = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const end = appsScriptSource.indexOf('Creates a new project in Projects', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.ok(start >= 0 && end > start);
 assert.ok(endpoint.includes("sumNullableNonNegativeField_(visibleFinancialRows, 'Budget_Amount')"));
 assert.ok(endpoint.includes("sumNullableNonNegativeField_(visibleFinancialRows, 'Actual_Spend')"));
 assert.ok(!endpoint.includes("sumNullableNonNegativeField_(visibleFinancialRows, 'Approved_Budget')"));
 assert.ok(!endpoint.includes("sumNullableNonNegativeField_(visibleFinancialRows, 'Actual_Expenditure')"));
 assert.ok(appsScriptSource.includes("const budget = resolveFinancialInput('Budget_Amount')"));
 assert.ok(appsScriptSource.includes("const actual = resolveFinancialInput('Actual_Spend')"));
});

test('Apps Script portfolio API requires explicit boolean module view permissions', () => {
 const start = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.ok(endpoint.includes('const canViewModule = function (moduleName)'));
 assert.ok(endpoint.includes('ctx.isAdmin === true'));
 assert.ok(endpoint.includes('ctx.permissions[moduleName].view === true'));
 assert.ok(!endpoint.includes('Boolean(ctx.isAdmin || (ctx.permissions'));
});

test('PMO threshold digest distinguishes no records, partial project coverage and complete financial coverage', () => {
 const start = appsScriptSource.indexOf('function apiGetAlertThresholdsData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.ok(endpoint.includes('financialRows.length === 0'));
 assert.ok(endpoint.includes('projectsWithoutFinancialRows'));
 assert.ok(endpoint.includes('financialCoverageComplete'));
 assert.ok(endpoint.includes('Financial coverage: no Financial_Monitoring records available.'));
 assert.ok(endpoint.includes('accessible project(s) without Financial_Monitoring records'));
 assert.ok(endpoint.includes('|| !financialCoverageComplete'),
  'an incomplete financial source must not be described as having no threshold exceptions');
 assert.ok(endpoint.includes("status: !canViewFinancial ? 'restricted' : (!financialRows.length ? 'no_records' : (financialCoverageComplete ? 'available' : 'incomplete'))"));
});

test('PMO threshold financial coverage is incomplete when any visible project has no Financial Monitoring rows', () => {
 const vm = require('node:vm');
 const start = appsScriptSource.indexOf('function apiGetAlertThresholdsData(');
 const open = appsScriptSource.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < appsScriptSource.length; i++) {
  if (appsScriptSource[i] === '{') depth++;
  if (appsScriptSource[i] === '}') {
   depth--;
   if (depth === 0) { end = i + 1; break; }
  }
 }
 assert.ok(start >= 0 && end > start);
 const endpoint = vm.runInNewContext('(' + appsScriptSource.slice(start, end) + ')', {
  assertPrivilegedManagementRole_: () => true,
  assertUniqueProjectIdsForRollup_: () => true,
  assertUniqueFinancialIdsForRollup_: () => true,
  assertPermission_: () => ({ isAdmin: true, isGlobalViewer: true, assignedProjectIds: [], permissions: {} }),
  resolvePhase14TabName_: key => key,
  safePhase14Rows_: key => ({
   projects: [{ Project_ID: 'P-1' }, { Project_ID: 'P-2' }],
   workload: [], financials: [{ Project_ID: 'P-1', Budget_Amount: 100, Actual_Spend: 50 }],
   procurement: []
  }[key] || []),
  isActiveTeamWorkloadAssignment_: () => true,
  nullableNonNegativeNumber_: value => {
   if (value == null || String(value).trim() === '') return null;
   const number = Number(value);
   return Number.isFinite(number) && number >= 0 ? number : null;
  }
 });
 const partial = endpoint('', {});
 assert.equal(partial.financialData.status, 'incomplete');
 assert.equal(partial.financialData.projectsWithoutRecords, 1);
 assert.match(partial.digestText, /1 accessible project\(s\) without Financial_Monitoring records/);

 const completeEndpoint = vm.runInNewContext('(' + appsScriptSource.slice(start, end) + ')', {
  assertPrivilegedManagementRole_: () => true,
  assertUniqueProjectIdsForRollup_: () => true,
  assertUniqueFinancialIdsForRollup_: () => true,
  assertPermission_: () => ({ isAdmin: true, isGlobalViewer: true, assignedProjectIds: [], permissions: {} }),
  resolvePhase14TabName_: key => key,
  safePhase14Rows_: key => ({
   projects: [{ Project_ID: 'P-1' }, { Project_ID: 'P-2' }],
   workload: [], financials: [
    { Project_ID: 'P-1', Budget_Amount: 100, Actual_Spend: 50 },
    { Project_ID: 'P-2', Budget_Amount: 200, Actual_Spend: 100 }
   ], procurement: []
  }[key] || []),
  isActiveTeamWorkloadAssignment_: () => true,
  nullableNonNegativeNumber_: value => {
   if (value == null || String(value).trim() === '') return null;
   const number = Number(value);
   return Number.isFinite(number) && number >= 0 ? number : null;
  }
 });
 assert.equal(completeEndpoint('', {}).financialData.status, 'available');

 const noRecordsEndpoint = vm.runInNewContext('(' + appsScriptSource.slice(start, end) + ')', {
  assertPrivilegedManagementRole_: () => true,
  assertUniqueProjectIdsForRollup_: () => true,
  assertUniqueFinancialIdsForRollup_: () => true,
  assertPermission_: () => ({ isAdmin: true, isGlobalViewer: true, assignedProjectIds: [], permissions: {} }),
  resolvePhase14TabName_: key => key,
  safePhase14Rows_: key => ({ projects: [{ Project_ID: 'P-1' }, { Project_ID: 'P-2' }], workload: [], financials: [], procurement: [] }[key] || []),
  isActiveTeamWorkloadAssignment_: () => true,
  nullableNonNegativeNumber_: value => value == null || String(value).trim() === '' ? null : Number(value)
 });
 assert.equal(noRecordsEndpoint('', {}).financialData.status, 'no_records');
});

test('combines existing portfolio KPIs with project controls and warnings', () => {
  const model = buildPmsPortfolioDashboardModel(portfolio, [
    { projectId: 'P-1', projectName: 'Alpha',
      riskSummary: { highOrCriticalOpen: 1 }, issueSummary: { open: 2 },
      scheduleAlerts: { overdueMilestoneCount: 1, delayedActivityCount: 0 },
      finance: { overBudget: true, overCommitment: false },
      warnings: ['One overdue milestone'] }
  ]);
  assert.equal(model.success, true);
  assert.equal(model.source, 'authorized-apiGetPortfolioData');
  assert.equal(model.portfolioKpis.criticalRisks, 1);
  assert.equal(model.projectControls.projectCount, 1);
  assert.equal(model.projects.length, 2);
  assert.equal(model.projects[0].controls.highOrCriticalOpenRisks, 1);
  assert.deepEqual(model.projects[0].warnings, ['One overdue milestone']);
  assert.equal(model.projects[1].controls, null);
  assert.equal(model.prioritizedProjects[0].projectId, 'P-1');
  assert.equal(model.prioritizedProjects[0].exceptionPriority.level, 'urgent');
});

test('hides schedule progress and progress KPIs when WBS schedule permission is absent', () => {
  const restricted = {
    success: true,
    context: { isAdmin: false, permissions: {} },
    projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: 70, Overall_Actual_Progress: 55 }
    ],
    kpis: { projectsAhead: 1, projectsBehind: 0, avgPortfolioProgress: 55, totalProjects: 1 }
  };
  const model = buildPmsPortfolioDashboardModel(restricted, []);
  assert.equal(model.projects[0].plannedProgress, null);
  assert.equal(model.projects[0].actualProgress, null);
  assert.equal(model.portfolioKpis.projectsAhead, null);
  assert.equal(model.portfolioKpis.projectsBehind, null);
  assert.equal(model.portfolioKpis.avgPortfolioProgress, null);
  assert.equal(model.portfolioKpis.totalProjects, 1);
});

test('does not treat truthy non-boolean administrator flags as admin access', () => {
  const restricted = {
    success: true,
    context: { isAdmin: 'false', permissions: {} },
    projects: [{ Project_ID: 'P-1', Overall_Planned_Progress: 70, Overall_Actual_Progress: 55 }],
    kpis: { avgPortfolioProgress: 55 }
  };
  const model = buildPmsPortfolioDashboardModel(restricted, []);
  assert.equal(model.projects[0].plannedProgress, null);
  assert.equal(model.projects[0].actualProgress, null);
  assert.equal(model.portfolioKpis.avgPortfolioProgress, null);
});

test('preserves real zero progress and reports missing progress as unavailable when schedule access exists', () => {
  const allowed = {
    success: true,
    context: { isAdmin: false, permissions: { WBS_Schedule: { view: true } } },
    projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: 0, Overall_Actual_Progress: '' },
      { Project_ID: 'P-2', Overall_Planned_Progress: '25', Overall_Actual_Progress: '0' },
      { Project_ID: 'P-3', Overall_Planned_Progress: '101', Overall_Actual_Progress: '70%' }
    ],
    kpis: {}
  };
  const model = buildPmsPortfolioDashboardModel(allowed, []);
  assert.equal(model.projects[0].plannedProgress, 0);
  assert.equal(model.projects[0].actualProgress, null);
  assert.equal(model.projects[1].plannedProgress, 25);
  assert.equal(model.projects[1].actualProgress, 0);
  assert.equal(model.projects[2].plannedProgress, null);
  assert.equal(model.projects[2].actualProgress, null);
});

test('rejects boolean, array, and object progress values instead of coercing them to percentages', () => {
  const allowed = {
    success: true,
    context: { isAdmin: true, permissions: {} },
    projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: false, Overall_Actual_Progress: true },
      { Project_ID: 'P-2', Overall_Planned_Progress: [], Overall_Actual_Progress: {} }
    ],
    kpis: {}
  };
  const model = buildPmsPortfolioDashboardModel(allowed, []);
  assert.equal(model.projects[0].plannedProgress, null);
  assert.equal(model.projects[0].actualProgress, null);
  assert.equal(model.projects[1].plannedProgress, null);
  assert.equal(model.projects[1].actualProgress, null);
});

test('rejects reports for projects outside the authorized portfolio', () => {
  assert.throws(() => buildPmsPortfolioDashboardModel(portfolio, [
    { projectId: 'P-999' }
  ]), /outside the authorized portfolio scope/);
});

test('rejects malformed portfolio API responses and duplicate visible projects', () => {
  assert.throws(() => buildPmsPortfolioDashboardModel({ success: false }, []), /successful apiGetPortfolioData/);
  assert.throws(() => buildPmsPortfolioDashboardModel({
    success: true, projects: [{ Project_ID: 'P-1' }, { Project_ID: 'P-1' }]
  }, []), /missing or duplicate Project_ID/);
});

test('prioritizes observable project exceptions without numeric health thresholds', () => {
  const { prioritizeProjectExceptions, sortProjectsByExceptionPriority } = require('../src/pms-portfolio-dashboard');
  const urgent = prioritizeProjectExceptions({ controls: {
    highOrCriticalOpenRisks: 1, overBudget: false, overdueMilestones: 0,
    overCommitment: false, delayedActivities: 0, openIssues: 0,
    availability: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true }
  } });
  assert.equal(urgent.level, 'urgent');
  assert.match(urgent.reasons.join(' '), /high\/critical risk/);

  const incomplete = prioritizeProjectExceptions({ controls: {
    highOrCriticalOpenRisks: null, overBudget: null, overdueMilestones: null,
    overCommitment: null, delayedActivities: null, openIssues: null,
    availability: { schedule: false, milestones: false, risks: false, issues: false, financialMonitoring: false }
  } });
  assert.equal(incomplete.level, 'incomplete');

  const ordered = sortProjectsByExceptionPriority([
    { projectId: 'monitor', controls: { highOrCriticalOpenRisks: 0, overBudget: false, overdueMilestones: 0, overCommitment: false, delayedActivities: 0, openIssues: 0, availability: {} } },
    { projectId: 'urgent', controls: { highOrCriticalOpenRisks: 1, overBudget: false, overdueMilestones: 0, overCommitment: false, delayedActivities: 0, openIssues: 0, availability: {} } },
    { projectId: 'none', controls: null }
  ]);
  assert.deepEqual(ordered.map(project => project.projectId), ['urgent', 'monitor', 'none']);
  assert.equal(ordered[0].exceptionPriority.level, 'urgent');
});

test('ranks over-budget and overdue milestones ahead of routine open issues', () => {
  const { prioritizeProjectExceptions } = require('../src/pms-portfolio-dashboard');
  const base = { highOrCriticalOpenRisks: 0, overBudget: false, overdueMilestones: 0,
    overCommitment: false, delayedActivities: 0, openIssues: 1, availability: {} };
  assert.equal(prioritizeProjectExceptions({ controls: Object.assign({}, base, { overBudget: true }) }).level, 'urgent');
  assert.equal(prioritizeProjectExceptions({ controls: Object.assign({}, base, { overdueMilestones: 1 }) }).level, 'urgent');
  assert.equal(prioritizeProjectExceptions({ controls: base }).level, 'attention');
});

test('exposes a project drill-down summary without copying risk or issue records', () => {
  const model = buildPmsPortfolioDashboardModel(portfolio, [{
    projectId: 'P-1',
    statusDate: '2026-11-25',
    progress: { planned: { value: 60 }, actual: { value: 52 }, variancePercentagePoints: -8 },
    baseline: { revision: 3, approvedDate: '2026-10-01' },
    schedule: { durationInWorkingDays: 45, criticalActivities: ['A-1', 'A-2'], activities: [{ id: 'A-1' }] },
    scheduleAlerts: { delayedActivityCount: 2, overdueMilestoneCount: 1 },
    riskSummary: { total: 4, open: 3, highOrCriticalOpen: 1, records: [{ id: 'R-1', description: 'private narrative' }] },
    issueSummary: { total: 5, open: 2, records: [{ id: 'I-1', description: 'private narrative' }] },
    finance: { budget: 1000, committed: 800, actualSpend: 1100, uncommittedBudget: 200,
      remainingBudgetAfterActual: -100, overBudget: true, overCommitment: false, currency: null },
    availability: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true },
    warnings: []
  }]);
  const detail = model.projects[0].drilldown;
  assert.equal(detail.progress.variancePercentagePoints, -8);
  assert.equal(detail.schedule.criticalActivityCount, 2);
  assert.equal(detail.risks.highOrCriticalOpen, 1);
  assert.equal(detail.issues.open, 2);
  assert.equal(detail.finance.remainingBudgetAfterActual, -100);
  assert.equal(JSON.stringify(detail).includes('private narrative'), false);
  assert.equal(detail.risks.records, undefined);
});

test('treats missing metric coverage as incomplete rather than monitor', () => {
  const { prioritizeProjectExceptions } = require('../src/pms-portfolio-dashboard');
  const priority = prioritizeProjectExceptions({ controls: {
    highOrCriticalOpenRisks: null, openIssues: 0, overdueMilestones: 0,
    delayedActivities: 0, overBudget: false, overCommitment: false,
    hasFinancialData: true,
    availability: { schedule: true, milestones: true, risks: false, issues: true, financialMonitoring: true }
  } });
  assert.equal(priority.level, 'incomplete');
});

test('provides executive priority totals and per-module coverage counts', () => {
  const model = buildPmsPortfolioDashboardModel(portfolio, [{
    projectId: 'P-1',
    riskSummary: { highOrCriticalOpen: 1 },
    issueSummary: { open: 2 },
    scheduleAlerts: { overdueMilestoneCount: 0, delayedActivityCount: 0 },
    finance: { overBudget: false, overCommitment: false },
    availability: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true },
    warnings: []
  }]);
  assert.equal(model.managementSummary.totalVisibleProjects, 2);
  assert.equal(model.managementSummary.projectsWithDetailedControls, 1);
  assert.equal(model.managementSummary.projectsWithoutDetailedControls, 1);
  assert.equal(model.managementSummary.priorityCounts.urgent, 1);
  assert.equal(model.managementSummary.priorityCounts.incomplete, 1);
  assert.equal(model.managementSummary.moduleCoverage.risks.available, 1);
  assert.equal(model.managementSummary.moduleCoverage.risks.unavailable, 1);
  assert.equal(model.managementSummary.moduleCoverage.financialMonitoring.available, 1);
});




test('schedule risk reporting requires explicit boolean module and global-viewer flags', () => {
 const start = appsScriptSource.indexOf('function apiGetScheduleRiskData(');
 const end = appsScriptSource.indexOf('function apiBuildUnifiedPmoDigest(', start);
 assert.ok(start >= 0 && end > start);
 const endpoint = appsScriptSource.slice(start, end);
 assert.ok(endpoint.includes('ctx.isAdmin === true'));
 assert.ok(endpoint.includes('ctx.permissions[moduleName].view === true'));
 assert.ok(endpoint.includes('ctx.isGlobalViewer === true'));
 assert.ok(!endpoint.includes('Boolean(ctx.isAdmin || (ctx.permissions'));
 assert.ok(!endpoint.includes('if (ctx.isGlobalViewer ||'));
});

test('server-side administrator and global-viewer flags are never authorized by truthiness', () => {
 assert.ok(!appsScriptSource.includes('Boolean(ctx.isAdmin)'));
 assert.ok(!appsScriptSource.includes('Boolean(ctx.isGlobalViewer)'));
 assert.ok(!appsScriptSource.includes('if (!ctx.isAdmin &&'));
 assert.ok(!appsScriptSource.includes('ctx.isAdmin ?'));
 assert.ok(!appsScriptSource.includes('if (ctx.isGlobalViewer)'));
 assert.ok(!appsScriptSource.includes('ctx.isGlobalViewer ||'));
 assert.ok(appsScriptSource.includes('ctx.isAdmin !== true'));
 assert.ok(appsScriptSource.includes('ctx.isGlobalViewer === true'));
});

test('project overview, Gantt, progress and cross-module reporting require explicit boolean permissions', () => {
 const getEndpoint = name => {
  const start = appsScriptSource.indexOf('function ' + name + '(');
  const end = appsScriptSource.indexOf('\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start, 'missing endpoint ' + name);
  return appsScriptSource.slice(start, end);
 };
 const overview = getEndpoint('apiGetProjectOverviewData');
 assert.ok(overview.includes('ctx.isAdmin === true'));
 assert.ok(overview.includes('ctx.permissions[moduleName].view === true'));

 const gantt = getEndpoint('apiGetGanttAndBaselines');
 assert.ok(gantt.includes('ctx.isAdmin === true'));
 assert.ok(gantt.includes("ctx.permissions['WBS_Schedule'].view === true"));
 assert.ok(gantt.includes("ctx.permissions['Projects'].view === true"));

 const registry = getEndpoint('apiGetProjectControlRegistry');
 assert.ok(registry.includes('ctx.isAdmin === true'));
 assert.ok(registry.includes("ctx.permissions['WBS_Schedule'].view === true"));

 const progress = getEndpoint('apiGetProgressAndWeeklyReports');
 assert.ok(progress.includes('progCtx.isAdmin === true'));
 assert.ok(progress.includes('progCtx.permissions[moduleName].view === true'));

 const crossModule = getEndpoint('apiGetCrossModuleWorkData');
 assert.ok(crossModule.includes('ctx.isAdmin === true'));
 assert.ok(crossModule.includes('ctx.permissions[moduleName].view === true'));
 assert.ok(crossModule.includes('ctx.isGlobalViewer === true'));
});


test('executive dashboard and PMO threshold digest require explicit boolean module permissions', () => {
  function endpoint(name) {
    const start = appsScriptSource.indexOf('function ' + name + '(');
    const end = appsScriptSource.indexOf('\nfunction ', start + 10);
    assert.ok(start >= 0 && end > start, name + ' must be present');
    return appsScriptSource.slice(start, end);
  }
  const executive = endpoint('apiGetExecutiveDashboardData');
  for (const moduleName of ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics', 'Progress', 'Weekly_Reports']) {
    assert.ok(executive.includes("ctx.permissions['" + moduleName + "'].view === true"),
      'executive dashboard must require an explicit boolean view permission for ' + moduleName);
  }
  assert.ok(executive.includes('ctx.isAdmin === true'));
  assert.ok(executive.includes('ctx.isGlobalViewer === true'));
  assert.ok(executive.includes('const filteredAudit = ctx.isAdmin === true ? rawAudit'));
  assert.ok(!executive.includes('Boolean(ctx.isAdmin || (ctx.permissions'),
    'executive dashboard must not grant access from truthy non-boolean permissions');

  const alerts = endpoint('apiGetAlertThresholdsData');
  for (const moduleName of ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics']) {
    assert.ok(alerts.includes("ctx.permissions['" + moduleName + "'].view === true"),
      'PMO threshold digest must require an explicit boolean view permission for ' + moduleName);
  }
  assert.ok(alerts.includes('ctx.isAdmin === true'));
  assert.ok(alerts.includes('ctx.isGlobalViewer === true'));
  assert.ok(!alerts.includes('Boolean(ctx.isAdmin || (ctx.permissions'),
    'PMO threshold digest must not grant access from truthy non-boolean permissions');
});


test('financial fallback and portfolio CSV export do not authorize truthy global-viewer values', () => {
 const fallbackStart = appsScriptSource.indexOf('function resolvePhase10PermCtx_(');
 const fallbackEnd = appsScriptSource.indexOf('\nfunction ', fallbackStart + 10);
 assert.ok(fallbackStart >= 0 && fallbackEnd > fallbackStart);
 const fallback = appsScriptSource.slice(fallbackStart, fallbackEnd);
 assert.ok(fallback.includes('fallbackCtx.isGlobalViewer === true'));
 assert.ok(!fallback.includes('|| fallbackCtx.isGlobalViewer)'));

 const exportStart = appsScriptSource.indexOf('function apiExportScopedDatasetCsv(');
 assert.ok(exportStart >= 0);
 const exportEnd = appsScriptSource.indexOf('\nfunction ', exportStart + 10);
 assert.ok(exportEnd > exportStart);
 const exportEndpoint = appsScriptSource.slice(exportStart, exportEnd);
 assert.ok(exportEndpoint.includes('auditCtx.isGlobalViewer === true'));
 assert.ok(!exportEndpoint.includes('return auditCtx.isGlobalViewer ||'));
});

test('Apps Script portfolio project visibility requires an explicit boolean global-viewer flag', () => {
  const start = appsScriptSource.indexOf('function apiGetPortfolioData(');
  const end = appsScriptSource.indexOf('\nfunction ', start + 10);
  const endpoint = appsScriptSource.slice(start, end);
  assert.ok(endpoint.includes('if (ctx.isGlobalViewer === true) return true;'));
  assert.ok(!endpoint.includes('if (ctx.isGlobalViewer) return true;'));
});

test('executive dashboard resolves progress records to the canonical Progress_Updates tab', () => {
  const resolverStart = appsScriptSource.indexOf('function resolvePhase11TabName_(kind)');
  const resolverEnd = appsScriptSource.indexOf('\nfunction ', resolverStart + 10);
  const resolver = appsScriptSource.slice(resolverStart, resolverEnd);
  assert.ok(resolverStart >= 0 && resolverEnd > resolverStart);
  assert.ok(resolver.includes("if (kind === 'progress') return tabs.PROGRESS_UPDATES || 'Progress_Updates';"));
  assert.ok(!resolver.includes("return tabs.PROGRESS_LOGS || 'Progress_Logs'"));
});

test('financial reporting resolvers use the canonical FINANCIAL tab key', () => {
  for (const resolverName of [
    'resolvePhase10TabName_',
    'resolvePhase11TabName_',
    'resolvePhase12TabName_',
    'resolvePhase14TabName_'
  ]) {
    const start = appsScriptSource.indexOf('function ' + resolverName + '(kind)');
    const end = appsScriptSource.indexOf('\nfunction ', start + 10);
    const resolver = appsScriptSource.slice(start, end);
    assert.ok(start >= 0 && end > start, resolverName + ' should exist');
    assert.ok(resolver.includes("tabs.FINANCIAL || 'Financial_Monitoring'"), resolverName + ' should use DB_CONFIG.TABS.FINANCIAL');
    assert.ok(!resolver.includes('tabs.FINANCIALS || tabs.FINANCIAL_MONITORING'), resolverName + ' should not use undeclared aliases');
  }
});

test('executive dashboard latest progress uses the newest dated progress log and its persisted progress field', () => {
  const start = appsScriptSource.indexOf('function apiGetExecutiveDashboardData(');
  const end = appsScriptSource.indexOf('\nfunction ', start + 10);
  const endpoint = appsScriptSource.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.ok(endpoint.includes('pProg.slice().sort'));
  assert.ok(endpoint.includes("String(b.Log_Date || '').localeCompare(String(a.Log_Date || ''))"));
  assert.ok(endpoint.includes('latestProgressRecord.Reported_Progress_Pct ??'));
  assert.ok(!endpoint.includes('pProg[pProg.length - 1]'));
});


test('portfolio and executive workload roll-ups share the same active-assignment status rule', () => {
 const helperStart = appsScriptSource.indexOf('function isActiveTeamWorkloadAssignment_(');
 const helperEnd = appsScriptSource.indexOf('\nfunction ', helperStart + 10);
 const helper = appsScriptSource.slice(helperStart, helperEnd);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 assert.match(helper, /\['completed', 'cancelled', 'released', 'inactive'\]/);
 const portfolioStart = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const portfolioEnd = appsScriptSource.indexOf('\nfunction ', portfolioStart + 10);
 const portfolioEndpoint = appsScriptSource.slice(portfolioStart, portfolioEnd);
 const executiveStart = appsScriptSource.indexOf('function apiGetExecutiveDashboardData(');
 const executiveEnd = appsScriptSource.indexOf('\nfunction ', executiveStart + 10);
 const executiveEndpoint = appsScriptSource.slice(executiveStart, executiveEnd);
 assert.match(portfolioEndpoint, /visibleWorkloadRows = canViewWorkload \? workload\.filter\([\s\S]*?assertUniqueWorkloadAssignmentIds_\(visibleWorkloadRows, 'Portfolio reporting'\)/);
 assert.match(portfolioEndpoint, /activeWorkloadRows = visibleWorkloadRows\.filter\(isActiveTeamWorkloadAssignment_\)/);
 assert.match(executiveEndpoint, /isActive = isActiveTeamWorkloadAssignment_\(w\)/);
 assert.doesNotMatch(portfolioEndpoint, /String\(w\.Assignment_Status\) !== 'Completed'/);
});


test('portfolio financial totals are unavailable when any visible project lacks complete financial rows', () => {
 const start = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.match(endpoint, /financialRowsByProject = new Map\(\)/);
 assert.match(endpoint, /visibleProjects\.every\(function \(project\)/);
 assert.match(endpoint, /sumNullableNonNegativeField_\(rows, 'Budget_Amount'\) !== null/);
 assert.match(endpoint, /sumNullableNonNegativeField_\(rows, 'Actual_Spend'\) !== null/);
 assert.match(endpoint, /const totalBudget = financialCoverageComplete \?/);
 assert.match(endpoint, /const totalActualSpend = financialCoverageComplete \?/);
 assert.ok(endpoint.indexOf('financialCoverageComplete') < endpoint.indexOf('const totalBudget ='));
});


test('executive dashboard does not report zero overload when no workload records exist', () => {
 const start = appsScriptSource.indexOf('function apiGetExecutiveDashboardData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 const endpoint = appsScriptSource.slice(start, end);
 assert.match(endpoint, /const workloadHasRecords = workloadAll\.length > 0/);
 assert.match(endpoint, /overallocatedPeople: workloadCoverageComplete && workloadHasRecords \?/);
 assert.match(endpoint, /status: !canViewWorkload \? 'restricted' : \(!workloadHasRecords \? 'no_records'/);
 assert.match(endpoint, /overallocatedCount: workloadCoverageComplete && workloadHasRecords \?/);
 assert.match(endpoint, /workloadCoverageComplete && workloadHasRecords \? overallocatedPeople : null/);
});


test('executive and threshold digest report no workload records consistently', () => {
 const names = ['apiGetExecutiveDashboardData', 'apiGetAlertThresholdsData'];
 const endpoints = names.map(name => {
   const start = appsScriptSource.indexOf('function ' + name + '(');
   const end = appsScriptSource.indexOf('\nfunction ', start + 10);
   assert.ok(start >= 0 && end > start, name + ' must exist');
   return appsScriptSource.slice(start, end);
 });
 for (const endpoint of endpoints) {
   assert.match(endpoint, /const workloadHasRecords = workload(?:All|Rows)\.length > 0/);
   assert.match(endpoint, /!workloadHasRecords \? 'no_records'/);
 }
 assert.match(endpoints[1], /no Team_Workload records available/);
 assert.match(endpoints[1], /!workloadHasRecords \|\| !workloadCoverageComplete/);
 assert.match(endpoints[1], /isActiveTeamWorkloadAssignment_\(w\)/);
});

test('portfolio, executive dashboard, and PMO threshold roll-ups reject duplicate visible Project_ID values', () => {
  const helperStart = appsScriptSource.indexOf('function assertUniqueProjectIdsForRollup_(');
  const helperEnd = appsScriptSource.indexOf('\nfunction ', helperStart + 10);
  assert.ok(helperStart >= 0 && helperEnd > helperStart);
  const helperSource = appsScriptSource.slice(helperStart, helperEnd);
  const helper = require('node:vm').runInNewContext('(' + helperSource + ')');
  assert.equal(helper([
    { Project_ID: 'P-1' }, { Project_ID: 'P-2' }
  ], 'Test reporting'), true);
  assert.throws(() => helper([
    { Project_ID: 'P-1' }, { Project_ID: 'P-1' }
  ], 'Test reporting'), /duplicate Project_ID "P-1"/);

  function endpoint(name) {
    const start = appsScriptSource.indexOf('function ' + name + '(');
    const end = appsScriptSource.indexOf('\nfunction ', start + 10);
    assert.ok(start >= 0 && end > start, name + ' must exist');
    return appsScriptSource.slice(start, end);
  }
  assert.match(endpoint('apiGetPortfolioData'), /assertUniqueProjectIdsForRollup_\(visibleProjects, 'Portfolio reporting'\)/);
  assert.match(endpoint('apiGetExecutiveDashboardData'), /assertUniqueProjectIdsForRollup_\(visibleProjects, 'Executive dashboard'\)/);
  assert.match(endpoint('apiGetAlertThresholdsData'), /assertUniqueProjectIdsForRollup_\(visibleProjects, 'PMO threshold digest'\)/);
});


test('financial roll-ups reject missing and duplicate visible Financial_ID values', () => {
 const vm = require('node:vm');
 const helperStart = appsScriptSource.indexOf('function assertUniqueFinancialIdsForRollup_(');
 const helperEnd = appsScriptSource.indexOf('\nfunction ', helperStart + 10);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const helper = vm.runInNewContext('(' + appsScriptSource.slice(helperStart, helperEnd) + ')');
 assert.equal(helper([
  { Financial_ID: 'FIN-001', Project_ID: 'P-1' },
  { Financial_ID: 'FIN-002', Project_ID: 'P-1' }
 ], 'Portfolio reporting'), true);
 assert.throws(() => helper([
  { Financial_ID: 'FIN-001' }, { Financial_ID: 'FIN-001' }
 ], 'Executive dashboard'), /duplicate Financial_ID "FIN-001"/);
 assert.throws(() => helper([{ Project_ID: 'P-1' }], 'PMO threshold digest'), /missing Financial_ID/);
 for (const invocation of [
  'assertUniqueFinancialIdsForRollup_(visibleFinancialRows, \'Portfolio reporting\')',
  'assertUniqueFinancialIdsForRollup_(finAll, \'Executive dashboard\')',
  'assertUniqueFinancialIdsForRollup_(financialRows, \'PMO threshold digest\')'
 ]) {
  assert.ok(appsScriptSource.includes(invocation));
 }
});


test('project procurement and financial view rejects missing or duplicate source row IDs', () => {
 const vm = require('node:vm');
 const helperStart = appsScriptSource.indexOf('function assertUniqueProcurementIdsForRollup_(');
 const helperEnd = appsScriptSource.indexOf('\nfunction ', helperStart + 10);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const helper = vm.runInNewContext('(' + appsScriptSource.slice(helperStart, helperEnd) + ')');
 assert.equal(helper([
  { Procurement_ID: 'PR-001', Project_ID: 'P-1' },
  { Procurement_ID: 'PR-002', Project_ID: 'P-1' }
 ], 'Project view'), true);
 assert.throws(() => helper([
  { Procurement_ID: 'PR-001' }, { Procurement_ID: 'PR-001' }
 ], 'Project view'), /duplicate Procurement_ID "PR-001"/);
 assert.throws(() => helper([{ Project_ID: 'P-1' }], 'Project view'), /missing Procurement_ID/);
 const start = appsScriptSource.indexOf('function apiGetProcurementFinancialData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 assert.ok(start >= 0 && end > start);
 const endpoint = appsScriptSource.slice(start, end);
 assert.match(endpoint, /assertUniqueProcurementIdsForRollup_\(procurementItems, 'Procurement and financial project view'\)/);
 assert.match(endpoint, /assertUniqueFinancialIdsForRollup_\(financialItems, 'Procurement and financial project view'\)/);
});


test('workload reporting rejects missing and duplicate visible Assignment_ID values across all read paths', () => {
 const vm = require('node:vm');
 const helperStart = appsScriptSource.indexOf('function assertUniqueWorkloadAssignmentIds_(');
 const helperEnd = appsScriptSource.indexOf('\nfunction ', helperStart + 10);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 const helper = vm.runInNewContext('(' + appsScriptSource.slice(helperStart, helperEnd) + ')');
 assert.equal(helper([
  { Assignment_ID: 'ASG-0001', Assigned_Project_ID: 'P-1' },
  { Assignment_ID: 'ASG-0002', Assigned_Project_ID: 'P-2' }
 ], 'Workload test'), true);
 assert.throws(() => helper([
  { Assignment_ID: 'ASG-0001' }, { Assignment_ID: 'ASG-0001' }
 ], 'Workload test'), /duplicate Assignment_ID "ASG-0001"/);
 assert.throws(() => helper([{ Assigned_Project_ID: 'P-1' }], 'Workload test'), /missing Assignment_ID/);

 const portfolioStart = appsScriptSource.indexOf('function apiGetPortfolioData(');
 const portfolioEnd = appsScriptSource.indexOf('\nfunction ', portfolioStart + 10);
 const portfolioFn = appsScriptSource.slice(portfolioStart, portfolioEnd);
 assert.ok(portfolioFn.includes("assertUniqueWorkloadAssignmentIds_(visibleWorkloadRows, 'Portfolio reporting')"));

 const executiveStart = appsScriptSource.indexOf('function apiGetExecutiveDashboardData(');
 const executiveEnd = appsScriptSource.indexOf('\nfunction ', executiveStart + 10);
 const executiveFn = appsScriptSource.slice(executiveStart, executiveEnd);
 assert.ok(executiveFn.includes("assertUniqueWorkloadAssignmentIds_(workloadAll, 'Executive dashboard')"));

 const teamStart = appsScriptSource.indexOf('function apiGetTeamWorkloadData(');
 const teamEnd = appsScriptSource.indexOf('\nfunction ', teamStart + 10);
 const teamFn = appsScriptSource.slice(teamStart, teamEnd);
 assert.ok(teamFn.includes("assertUniqueWorkloadAssignmentIds_(visibleWorkloadRows, 'Team Workload')"));

 const reportStart = appsScriptSource.indexOf('function apiGetProjectModuleReportData(');
 const reportEnd = appsScriptSource.indexOf('\nfunction ', reportStart + 10);
 const reportFn = appsScriptSource.slice(reportStart, reportEnd);
 assert.ok(reportFn.includes("assertUniqueWorkloadAssignmentIds_(rows, 'Project module report export')"));

 const csvStart = appsScriptSource.indexOf('function apiExportScopedDatasetCsv(');
 const csvEnd = appsScriptSource.indexOf('\nfunction ', csvStart + 10);
 const csvFn = appsScriptSource.slice(csvStart, csvEnd);
 assert.ok(csvFn.includes("assertUniqueWorkloadAssignmentIds_(rows, 'Team Workload CSV export')"));
});


test('portfolio, Project Register and executive reporting apply consistent fail-closed archive visibility', () => {
  const endpoint = name => {
    const start = appsScriptSource.indexOf('function ' + name + '(');
    const end = appsScriptSource.indexOf('\nfunction ', start + 10);
    assert.ok(start >= 0 && end > start, name + ' must exist');
    return appsScriptSource.slice(start, end);
  };
  const portfolio = endpoint('apiGetPortfolioData');
  assert.ok(portfolio.includes('const includeArchived = isTruthySheetFlag_(filters.includeArchived)'));
  assert.ok(portfolio.includes('if (includeArchived && !isPrivilegedProjectRole_(ctx.role))'));
  assert.ok(portfolio.includes('!isTruthySheetFlag_(p.Is_Archived)'));
  assert.ok(portfolio.includes("String(p.Project_Status || '').trim().toLowerCase() !== 'archived'"));

  const register = endpoint('apiGetProjectRegisterData');
  assert.ok(register.includes('const includeArchived = isTruthySheetFlag_(options.includeArchived)'));
  assert.ok(register.includes('if (includeArchived && !isPrivilegedProjectRole_(ctx.role))'));
  assert.ok(register.includes('isTruthySheetFlag_(p.Is_Archived)'));
  assert.ok(register.includes("String(p.Project_Status || '').trim().toLowerCase() === 'archived'"));

  const executive = endpoint('apiGetExecutiveDashboardData');
  assert.ok(executive.includes('isTruthySheetFlag_(p.Is_Archived)'));
  assert.ok(executive.includes("String(p.Project_Status || '').trim().toLowerCase() === 'archived'"));

  [
    'apiGetProjectWbsAndSchedule', 'apiGetGanttAndBaselines',
    'apiGetProjectControlRegistry', 'apiGetProgressAndWeeklyReports',
    'apiGetTeamWorkloadData', 'apiGetProcurementFinancialData'
  ].forEach(name => {
    const body = endpoint(name);
    assert.ok(body.includes('!isTruthySheetFlag_('), name + ' must normalize archived-row flags');
  });
  assert.ok(!/String\([a-zA-Z]+\.Is_Archived \|\| ''\)\.toUpperCase\(\) !== 'TRUE'/.test(appsScriptSource));
});

test('Project Register rejects duplicate visible Project_ID values after access and archive filtering', () => {
 const start = appsScriptSource.indexOf('function apiGetProjectRegisterData(');
 const end = appsScriptSource.indexOf('\nfunction ', start + 10);
 assert.ok(start >= 0 && end > start);
 const endpoint = appsScriptSource.slice(start, end);
 const filterAt = endpoint.indexOf('const projects =');
 const identityGuardAt = endpoint.indexOf("assertUniqueProjectIdsForRollup_(projects, 'Project register')");
 const responseAt = endpoint.indexOf('return { success: true, projects: projects');
 assert.ok(filterAt >= 0 && identityGuardAt > filterAt && responseAt > identityGuardAt,
   'the register must scope projects first, reject duplicate visible IDs, then return the collection');
 assert.ok(endpoint.includes('ctx.assignedProjectIds.indexOf(pid) === -1'),
   'non-admin visibility filtering must remain before duplicate validation');
 assert.ok(endpoint.includes('!includeArchived && (isTruthySheetFlag_(p.Is_Archived)'),
   'the normalized archive filter must remain before duplicate validation');
 assert.ok(endpoint.includes("String(p.Project_Status || '').trim().toLowerCase() === 'archived'"));
 assert.ok(endpoint.includes('if (includeArchived && !isPrivilegedProjectRole_(ctx.role))'),
   'archived register rows must remain restricted to privileged project roles');
});
