'use strict';

const { calculateCpm } = require('./project-controls');

function text(value, label) {
  const result = String(value == null ? '' : value).trim();
  if (!result) throw new TypeError(label + ' is required');
  return result;
}
function number(value, label, fallback) {
  if (value == null || value === '') {
    if (fallback !== undefined) return fallback;
    throw new TypeError(label + ' is required');
  }
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0) throw new TypeError(label + ' must be finite and non-negative');
  return result;
}
function date(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new TypeError('Dates must use a real calendar date in YYYY-MM-DD format');
  const parsed = new Date(raw + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw new TypeError('Dates must use a real calendar date in YYYY-MM-DD format');
  }
  return raw;
}
function dayDifference(later, earlier) {
  if (!later || !earlier) return null;
  return Math.round((Date.parse(later + 'T00:00:00Z') - Date.parse(earlier + 'T00:00:00Z')) / 86400000);
}
function isComplete(value) {
  return ['completed', 'complete', 'closed', 'achieved'].includes(String(value || '').trim().toLowerCase());
}
function weightedProgress(rows, field) {
  if (!rows.length) return { available: false, value: null, reason: 'No active schedule activities are available' };
  let weighted = 0;
  let weightedScore = 0;
  for (const row of rows) {
    const rawWeight = row.Activity_Weight;
    const rawProgress = row[field];
    if (rawWeight == null || String(rawWeight).trim() === '' || !Number.isFinite(Number(rawWeight)) || Number(rawWeight) < 0) {
      return { available: false, value: null, reason: 'One or more Activity_Weight values are missing or invalid' };
    }
    if (rawProgress == null || String(rawProgress).trim() === '' || !Number.isFinite(Number(rawProgress)) ||
        Number(rawProgress) < 0 || Number(rawProgress) > 100) {
      return { available: false, value: null, reason: 'One or more ' + field + ' values are missing or outside 0..100' };
    }
    const weight = Number(rawWeight);
    weighted += weight;
    weightedScore += weight * Number(rawProgress);
  }
  if (weighted <= 0) return { available: false, value: null, reason: 'No positive Activity_Weight values are available' };
  return { available: true, value: weightedScore / weighted, reason: null, totalWeight: weighted };
}

/**
 * Read-only adapter for the real PMS-VRY sheet record names.
 * Call only after the Apps Script API has authorized and project-scoped rows.
 */
function buildPmsProjectControlsReport(input) {
  if (!input || typeof input !== 'object') throw new TypeError('PMS project controls input is required');
  const project = input.project || {};
  const projectId = text(project.Project_ID, 'Project_ID');
  const statusDate = date(input.statusDate);
  if (!statusDate) throw new TypeError('statusDate is required');

  const activities = (input.activities || []).filter(row =>
    String(row.Project_ID || '').trim() === projectId && !['true', '1', 'yes'].includes(String(row.Is_Archived || '').trim().toLowerCase()));
  const activityIds = new Set(activities.map(row => text(row.Activity_ID, 'Activity_ID')));
  if (activityIds.size !== activities.length) throw new Error('Duplicate Activity_ID values in project schedule');

  const dependencies = (input.dependencies || []).filter(row =>
    String(row.Project_ID || '').trim() === projectId &&
    !['false', '0', 'no', 'inactive'].includes(String(row.Is_Active == null ? 'true' : row.Is_Active).trim().toLowerCase()));
  const predecessors = new Map(activities.map(row => [String(row.Activity_ID), []]));
  dependencies.forEach(dep => {
    const predecessor = text(dep.Predecessor_ID, 'Predecessor_ID');
    const successor = text(dep.Successor_ID, 'Successor_ID');
    if (!activityIds.has(predecessor) || !activityIds.has(successor)) {
      throw new Error('Dependency references an activity outside the active project schedule');
    }
    const type = String(dep.Dependency_Type || 'FS').trim().toUpperCase();
    const lag = number(dep.Lag_Or_Lead_Days, 'Lag_Or_Lead_Days', 0);
    if (type !== 'FS' || lag !== 0) {
      throw new Error('CPM adapter currently supports Finish-to-Start dependencies with zero lag only');
    }
    predecessors.get(successor).push(predecessor);
  });

  // Legacy single-predecessor activity fields are honored only when no active
  // dependency-table row already represents that successor relationship.
  activities.forEach(row => {
    const id = String(row.Activity_ID);
    const legacy = String(row.Predecessor_ID || '').trim();
    if (legacy && predecessors.get(id).length === 0) {
      const type = String(row.Dependency_Type || 'FS').trim().toUpperCase();
      const lag = number(row.Lag_Or_Lead_Days, 'Lag_Or_Lead_Days', 0);
      if (type !== 'FS' || lag !== 0) throw new Error('CPM adapter currently supports Finish-to-Start dependencies with zero lag only');
      predecessors.get(id).push(legacy);
    }
  });

  const cpmInput = activities.map(row => ({
    id: String(row.Activity_ID),
    duration: number(row.Baseline_Duration, 'Baseline_Duration'),
    predecessors: predecessors.get(String(row.Activity_ID))
  }));
  const cpm = activities.length ? calculateCpm(cpmInput) : null;
  const planned = weightedProgress(activities, 'Planned_Progress');
  const actual = weightedProgress(activities, 'Actual_Progress');

  const baseline = (input.baselines || [])
    .filter(row => String(row.Project_ID || '').trim() === projectId)
    .sort((a, b) => Number(b.Revision_Number || 0) - Number(a.Revision_Number || 0))[0] || null;
  let baselineSnapshot = null;
  const baselineActivities = new Map();
  if (baseline) {
    const snapshotText = String(baseline.Snapshot_JSON || '').trim();
    if (!snapshotText) throw new Error('Latest approved baseline has no Snapshot_JSON');
    try { baselineSnapshot = JSON.parse(snapshotText); }
    catch (_) { throw new Error('Latest approved baseline Snapshot_JSON is invalid'); }
    if (!baselineSnapshot || typeof baselineSnapshot !== 'object' || Array.isArray(baselineSnapshot)) {
      throw new Error('Latest approved baseline snapshot is invalid');
    }
    if (!Array.isArray(baselineSnapshot.activities)) {
      throw new Error('Latest approved baseline snapshot has no activities array');
    }
    baselineSnapshot.activities.forEach((row, index) => {
      const activityId = String(row && row.Activity_ID || '').trim();
      if (!activityId) throw new Error('Latest approved baseline snapshot contains an activity without Activity_ID at index ' + index);
      if (baselineActivities.has(activityId)) throw new Error('Latest approved baseline snapshot contains duplicate Activity_ID: ' + activityId);
      baselineActivities.set(activityId, row);
    });
  }
  const baselineComparison = activities.map(row => {
    const saved = baselineActivities.get(String(row.Activity_ID));
    return {
      activityId: String(row.Activity_ID),
      baselineStart: date(saved && saved.Baseline_Start_Date),
      baselineFinish: date(saved && saved.Baseline_Finish_Date),
      currentBaselineStart: date(row.Baseline_Start_Date),
      currentBaselineFinish: date(row.Baseline_Finish_Date),
      forecastStart: date(row.Forecast_Start_Date),
      forecastFinish: date(row.Forecast_Finish_Date),
      actualStart: date(row.Actual_Start_Date),
      actualFinish: date(row.Actual_Finish_Date),
      baselineRevision: baseline ? Number(baseline.Revision_Number) || null : null,
      hasSnapshotMatch: Boolean(saved),
      finishVarianceDays: dayDifference(date(row.Actual_Finish_Date) || date(row.Forecast_Finish_Date), date(saved && saved.Baseline_Finish_Date) || date(row.Baseline_Finish_Date)),
      overdueAtStatusDate: !isComplete(row.Status) && Boolean(date(row.Forecast_Finish_Date)) && date(row.Forecast_Finish_Date) < statusDate
    };
  });

  const milestoneRows = (input.milestones || []).filter(row => String(row.Project_ID || '').trim() === projectId);
  const milestones = milestoneRows.map(row => {
    const forecastDate = date(row.Forecast_Date || row.Target_Date || row.Due_Date);
    const completed = isComplete(row.Milestone_Status);
    return {
      id: String(row.Milestone_ID || ''),
      name: String(row.Milestone_Name || ''),
      status: String(row.Milestone_Status || ''),
      forecastDate,
      overdueAtStatusDate: !completed && Boolean(forecastDate) && forecastDate < statusDate
    };
  });
  const delayedActivities = baselineComparison.filter(row => row.overdueAtStatusDate ||
    (row.finishVarianceDays != null && row.finishVarianceDays > 0));
  const delayedMilestones = milestones.filter(row => row.overdueAtStatusDate);

  const riskRows = (input.risks || []).filter(row =>
    String(row.Project_ID || '').trim() === projectId &&
    !['true', '1', 'yes'].includes(String(row.Is_Archived || '').trim().toLowerCase()));
  const risks = riskRows.map(row => {
    const status = String(row.Current_Status || row.Status || 'Open').trim();
    const rating = String(row.Risk_Rating || '').trim();
    const scoreMatch = rating.match(/^\s*(\d+(?:\.\d+)?)/);
    const score = scoreMatch ? Number(scoreMatch[1]) : null;
    const band = /critical/i.test(rating) || (score != null && score >= 15) ? 'critical'
      : /high/i.test(rating) || (score != null && score >= 10) ? 'high'
      : /medium/i.test(rating) || (score != null && score >= 5) ? 'medium' : 'unclassified';
    return { id: String(row.Risk_ID || ''), status, rating, score, band,
      isOpen: !['closed', 'resolved', 'accepted'].includes(status.toLowerCase()) };
  });
  const issueRows = (input.issues || []).filter(row =>
    String(row.Project_ID || '').trim() === projectId &&
    !['true', '1', 'yes'].includes(String(row.Is_Archived || '').trim().toLowerCase()));
  const issues = issueRows.map(row => {
    const status = String(row.Issue_Status || row.Status || 'Open').trim();
    return { id: String(row.Issue_ID || ''), status,
      isOpen: !['closed', 'resolved'].includes(status.toLowerCase()) };
  });
  const openRisks = risks.filter(row => row.isOpen);
  const criticalOpenRisks = openRisks.filter(row => row.band === 'critical' || row.band === 'high');
  const openIssues = issues.filter(row => row.isOpen);

  const financialRows = (input.financialItems || []).filter(row => String(row.Project_ID || '').trim() === projectId);
  const sumFinancialField = field => {
    if (!financialRows.length) return null;
    let total = 0;
    for (const row of financialRows) {
      const raw = row[field];
      if (raw == null || String(raw).trim() === '' || !Number.isFinite(Number(raw)) || Number(raw) < 0) return null;
      total += Number(raw);
      if (!Number.isFinite(total)) return null;
    }
    return total;
  };
  const finance = financialRows.length ? {
    budget: sumFinancialField('Budget_Amount'),
    committed: sumFinancialField('Committed_Amount'),
    actualSpend: sumFinancialField('Actual_Spend')
  } : null;
  if (finance) {
    finance.uncommittedBudget = finance.budget == null || finance.committed == null
      ? null : finance.budget - finance.committed;
    finance.remainingBudgetAfterActual = finance.budget == null || finance.actualSpend == null
      ? null : finance.budget - finance.actualSpend;
    finance.budgetUtilizationPercent = finance.budget > 0 && finance.actualSpend != null
      ? finance.actualSpend / finance.budget * 100 : null;
    finance.overBudget = finance.budget == null || finance.actualSpend == null
      ? null : finance.actualSpend > finance.budget;
    finance.overCommitment = finance.budget == null || finance.committed == null
      ? null : finance.committed > finance.budget;
    finance.uncommittedBudgetNegative = finance.uncommittedBudget == null ? null : finance.uncommittedBudget < 0;
    finance.remainingBudgetNegative = finance.remainingBudgetAfterActual == null ? null : finance.remainingBudgetAfterActual < 0;
    finance.currency = null; // Financial_Monitoring rows do not expose a verified currency field here.
  }

  const warnings = [];
  if (!activities.length) warnings.push('No active schedule activities are available');
  if (!baseline) warnings.push('No approved Project_Baselines snapshot was found');
  else if (baselineComparison.some(row => !row.hasSnapshotMatch)) warnings.push('Some active activities are absent from the latest approved baseline snapshot');
  if (!finance) warnings.push('No Financial_Monitoring rows are available');
  else if (finance.budget == null || finance.committed == null || finance.actualSpend == null) warnings.push('Financial Monitoring records contain missing or invalid budget, commitment, or actual-spend amounts');
  if (criticalOpenRisks.length) warnings.push(criticalOpenRisks.length + ' open high/critical risks require management attention');
  if (openIssues.length) warnings.push(openIssues.length + ' open issues remain unresolved');
  if (delayedActivities.length) warnings.push(delayedActivities.length + ' activities are forecast late or have slipped beyond baseline finish');
  if (delayedMilestones.length) warnings.push(delayedMilestones.length + ' milestones are overdue at the report status date');
  if (finance && finance.overBudget) warnings.push('Actual spending exceeds the recorded project budget');
  if (finance && finance.overCommitment) warnings.push('Committed amounts exceed the recorded project budget');
  warnings.push('EVM PV and EV are not inferred from progress percentages or budget categories; provide approved time-phased valuation data before calculating SPI/CPI.');
  return {
    projectId, projectName: String(project.Project_Name || ''),
    statusDate,
    schedule: cpm ? { durationInWorkingDays: cpm.projectDuration, criticalActivities: cpm.criticalActivities, activities: cpm.activities } : null,
    progress: { planned, actual, variancePercentagePoints: planned.available && actual.available ? actual.value - planned.value : null },
    baseline: baseline ? { id: baseline.Baseline_ID, revision: Number(baseline.Revision_Number) || null, name: baseline.Baseline_Name || '', approvedDate: date(baseline.Approved_Date) } : null,
    baselineComparison,
    scheduleAlerts: { delayedActivityCount: delayedActivities.length, overdueMilestoneCount: delayedMilestones.length, delayedActivities, overdueMilestones: delayedMilestones },
    milestones,
    riskSummary: { total: risks.length, open: openRisks.length, highOrCriticalOpen: criticalOpenRisks.length, records: risks },
    issueSummary: { total: issues.length, open: openIssues.length, records: issues },
    finance, warnings
  };
}



/**
 * Adapts the permission-aware Apps Script endpoint response.
 * Null datasets mean access was not granted; they must remain unavailable,
 * not be represented as a measured zero.
 */
function buildPmsProjectControlsReportFromApi(apiData) {
  if (!apiData || apiData.success !== true || !apiData.project ||
      !apiData.access || typeof apiData.access !== 'object' || Array.isArray(apiData.access)) {
    throw new TypeError('A successful apiGetProjectControlsInputs response is required');
  }
  // Treat only an explicit boolean true as authorization. Truthy strings such
  // as "false" must never expose rows from a denied module.
  const canView = key => apiData.access[key] === true;
  const report = buildPmsProjectControlsReport({
    project: apiData.project,
    statusDate: apiData.statusDate,
    activities: canView('schedule') ? (apiData.activities || []) : [],
    dependencies: canView('schedule') ? (apiData.dependencies || []) : [],
    baselines: canView('schedule') ? (apiData.baselines || []) : [],
    milestones: canView('milestones') ? (apiData.milestones || []) : [],
    risks: canView('risks') ? (apiData.risks || []) : [],
    issues: canView('issues') ? (apiData.issues || []) : [],
    financialItems: canView('financialMonitoring') ? (apiData.financialItems || []) : []
  });
  report.availability = {
    schedule: canView('schedule'),
    milestones: canView('milestones'),
    risks: canView('risks'),
    issues: canView('issues'),
    financialMonitoring: canView('financialMonitoring')
  };
  const unavailableWarnings = [];
  if (!report.availability.schedule) unavailableWarnings.push(
    'No active schedule activities are available',
    'No approved Project_Baselines snapshot was found',
    'Some active activities are absent from the latest approved baseline snapshot'
  );
  if (!report.availability.financialMonitoring) unavailableWarnings.push('No Financial_Monitoring rows are available');
  if (!report.availability.risks) unavailableWarnings.push(' open high/critical risks require management attention');
  if (!report.availability.issues) unavailableWarnings.push(' open issues remain unresolved');
  if (!report.availability.milestones) unavailableWarnings.push(' milestones are overdue at the report status date');
  report.warnings = report.warnings.filter(message =>
    !unavailableWarnings.some(unavailable => message === unavailable || message.endsWith(unavailable)));
  if (!report.availability.schedule) {
    report.schedule = null;
    report.baseline = null;
    report.baselineComparison = null;
    report.progress = {
      planned: { available: false, value: null, reason: 'Schedule module data is unavailable to this account' },
      actual: { available: false, value: null, reason: 'Schedule module data is unavailable to this account' },
      variancePercentagePoints: null
    };
    report.scheduleAlerts.delayedActivityCount = null;
    report.scheduleAlerts.delayedActivities = null;
  }
  if (!report.availability.milestones) {
    report.milestones = null;
    report.scheduleAlerts.overdueMilestoneCount = null;
    report.scheduleAlerts.overdueMilestones = null;
  }
  if (!report.availability.risks) report.riskSummary = null;
  if (!report.availability.issues) report.issueSummary = null;
  if (!report.availability.financialMonitoring) report.finance = null;
  return report;
}

/**
 * Aggregates already-authorized, project-scoped reports for a portfolio view.
 * This function does not load records or make access-control decisions.
 */
function buildPmsPortfolioControlsSummary(reports) {
  if (!Array.isArray(reports)) throw new TypeError('reports must be an array');
  const seen = new Set();
  const projects = reports.map(report => {
    const projectId = text(report && report.projectId, 'report projectId');
    if (seen.has(projectId)) throw new Error('Duplicate project report: ' + projectId);
    seen.add(projectId);
    const finance = report.finance;
    const availability = report.availability || {};
    const highRisk = report.riskSummary ? Number(report.riskSummary.highOrCriticalOpen) || 0
      : (availability.risks === false ? null : 0);
    const openIssues = report.issueSummary ? Number(report.issueSummary.open) || 0
      : (availability.issues === false ? null : 0);
    const overdueMilestones = availability.milestones === false ? null
      : Number(report.scheduleAlerts && report.scheduleAlerts.overdueMilestoneCount) || 0;
    const delayedActivities = availability.schedule === false ? null
      : Number(report.scheduleAlerts && report.scheduleAlerts.delayedActivityCount) || 0;
    const overBudget = finance && finance.overBudget != null ? Boolean(finance.overBudget) : null;
    const overCommitment = finance && finance.overCommitment != null ? Boolean(finance.overCommitment) : null;
    const alertCount = [highRisk, openIssues, overdueMilestones, delayedActivities]
      .reduce((sum, value) => sum + (value == null ? 0 : value), 0) +
      Number(overBudget === true) + Number(overCommitment === true);
    return {
      projectId,
      projectName: String(report.projectName || ''),
      alertCount,
      highOrCriticalOpenRisks: highRisk,
      openIssues,
      overdueMilestones,
      delayedActivities,
      overBudget,
      overCommitment,
      hasFinancialData: Boolean(finance),
      availability: {
        schedule: availability.schedule !== false,
        milestones: availability.milestones !== false,
        risks: availability.risks !== false,
        issues: availability.issues !== false,
        financialMonitoring: availability.financialMonitoring !== false
      }
    };
  });
  return {
    projectCount: projects.length,
    projectsWithAlerts: projects.filter(project => project.alertCount > 0).length,
    highOrCriticalOpenRisks: projects.some(project => project.highOrCriticalOpenRisks != null)
      ? projects.reduce((sum, project) => sum + (project.highOrCriticalOpenRisks == null ? 0 : project.highOrCriticalOpenRisks), 0) : null,
    openIssues: projects.some(project => project.openIssues != null)
      ? projects.reduce((sum, project) => sum + (project.openIssues == null ? 0 : project.openIssues), 0) : null,
    overdueMilestones: projects.some(project => project.overdueMilestones != null)
      ? projects.reduce((sum, project) => sum + (project.overdueMilestones == null ? 0 : project.overdueMilestones), 0) : null,
    delayedActivities: projects.some(project => project.delayedActivities != null)
      ? projects.reduce((sum, project) => sum + (project.delayedActivities == null ? 0 : project.delayedActivities), 0) : null,
    projectsOverBudget: projects.filter(project => project.overBudget).length,
    projectsOverCommitted: projects.filter(project => project.overCommitment).length,
    projects
  };
}

module.exports = { buildPmsProjectControlsReport, buildPmsProjectControlsReportFromApi, buildPmsPortfolioControlsSummary };
