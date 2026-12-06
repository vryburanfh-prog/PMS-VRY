'use strict';

const { calculateRelationshipCpm } = require('./relationship-cpm');
const { normalizeProjectCalendar, mapCpmActivityDates } = require('./project-calendar');
const { DEFAULT_PROGRESS_METHOD, normalizeProgressMethod } = require('./progress-methods');
const { calculateApprovedEvmPeriod } = require('./evm-period');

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
function signedWholeNumber(value, label, fallback) {
  if (value == null || String(value).trim() === '') {
    if (fallback !== undefined) return fallback;
    throw new TypeError(label + ' is required');
  }
  const result = Number(value);
  if (!Number.isFinite(result) || !Number.isInteger(result)) {
    throw new TypeError(label + ' must be a finite whole working-day value');
  }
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
function unavailableProgress(reason) {
  return { available: false, value: null, reason };
}
function validProgress(value) {
  if (value == null || String(value).trim() === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 && numeric <= 100 ? numeric : null;
}
function nonNegativeProgressBasis(value) {
  if (value == null || String(value).trim() === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
}
function positiveProgressBasis(value) {
  const numeric = nonNegativeProgressBasis(value);
  return numeric !== null && numeric > 0 ? numeric : null;
}

function weightedProgress(rows, field, method, weightField, strictAllocation) {
  if (!rows.length) return unavailableProgress('No active work-package rows are available');
  let totalWeight = 0;
  let weightedScore = 0;
  for (const row of rows) {
    let weight = null;
    if (method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment') weight = positiveProgressBasis(row.Target_Quantity);
    else if (method === 'Duration-Based Weighting') weight = positiveProgressBasis(row.Baseline_Duration);
    else weight = nonNegativeProgressBasis(row[weightField]);
    if (weight === null) return unavailableProgress('One or more required ' +
      ((method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment') ? 'Target_Quantity' :
        method === 'Duration-Based Weighting' ? 'Baseline_Duration' : weightField) + ' values are missing or invalid');
    if (strictAllocation && weight > 100) return unavailableProgress('Manually approved sibling weights must be between 0 and 100%');

    let progress = validProgress(row[field]);
    if (field === 'Actual_Progress' && (method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment') && row.__isActivity === true) {
      const target = positiveProgressBasis(row.Target_Quantity);
      const actualQuantity = nonNegativeProgressBasis(row.Actual_Quantity);
      if (target === null || actualQuantity === null) {
        return unavailableProgress((method === 'Accepted Quantity-Based Accomplishment' ? 'Accepted quality quantity and Target_Quantity' : 'Actual_Quantity and Target_Quantity') + ' are required for activity progress');
      }
      progress = Math.min(100, Number(((actualQuantity / target) * 100).toFixed(2)));
    }
    if (progress === null) return unavailableProgress('One or more ' + field + ' values are missing or outside 0..100');

    totalWeight += weight;
    weightedScore += weight * progress;
  }
  if (!Number.isFinite(totalWeight) || totalWeight <= 0 || !Number.isFinite(weightedScore)) {
    return unavailableProgress('No positive, valid progress weight denominator is available');
  }
  if (strictAllocation && Math.abs(totalWeight - 100) > 0.01) {
    return unavailableProgress('Manually approved sibling weights total ' + totalWeight.toFixed(2) + '%; they must total exactly 100%');
  }
  return { available: true, value: Number((weightedScore / totalWeight).toFixed(2)), reason: null, totalWeight };
}

function calculateProjectProgress(input, field) {
  const project = input.project || {};
  let method = DEFAULT_PROGRESS_METHOD;
  try { method = normalizeProgressMethod(project.Progress_Method).name; }
  catch (error) { return unavailableProgress(String(error && error.message || error)); }

  let activities = input.activities || [];
  if (method === 'Accepted Quantity-Based Accomplishment') {
    if (!Array.isArray(input.qualityAcceptances)) {
      return unavailableProgress('Quality Management permission and accepted quantity records are required for this progress method');
    }
    const projectId = String(project.Project_ID || '').trim();
    const activityIds = new Set(activities.map(row => String(row.Activity_ID || '').trim()).filter(Boolean));
    const acceptanceIds = new Set();
    const acceptedByActivity = new Map();
    for (const acceptance of input.qualityAcceptances) {
      if (String(acceptance.Project_ID || '').trim() !== projectId) {
        return unavailableProgress('Quality acceptance input contains a missing or cross-project Project_ID');
      }
      if (String(acceptance.Status || '').trim() !== 'Accepted') continue;
      const acceptanceId = String(acceptance.Acceptance_ID || '').trim();
      const activityId = String(acceptance.Activity_ID || '').trim();
      const quantity = Number(acceptance.Accepted_Quantity);
      if (!acceptanceId || acceptanceIds.has(acceptanceId)) {
        return unavailableProgress('Accepted quality quantity IDs are missing or duplicated');
      }
      if (!activityId || !activityIds.has(activityId)) {
        return unavailableProgress('Accepted quality quantity references a missing or cross-project activity');
      }
      if (acceptance.Accepted_Quantity == null || String(acceptance.Accepted_Quantity).trim() === '' || !Number.isFinite(quantity) || quantity <= 0) {
        return unavailableProgress('Accepted quality quantity must be finite and positive');
      }
      acceptanceIds.add(acceptanceId);
      acceptedByActivity.set(activityId, (acceptedByActivity.get(activityId) || 0) + quantity);
    }
    activities = activities.map(row => ({
      ...row, Actual_Quantity: acceptedByActivity.get(String(row.Activity_ID || '').trim()) || 0
    }));
  }
  const mainWbs = (input.mainWbs || []).filter(row =>
    String(row.Project_ID || '').trim() === String(project.Project_ID || '').trim() &&
    !['true', '1', 'yes'].includes(String(row.Is_Archived || '').trim().toLowerCase()));
  const subWbs = (input.subWbs || []).filter(row =>
    String(row.Project_ID || '').trim() === String(project.Project_ID || '').trim() &&
    !['true', '1', 'yes'].includes(String(row.Is_Archived || '').trim().toLowerCase()));
  const manual = method === 'Manually Approved WBS Weights';

  if (!mainWbs.length) {
    if (manual) return unavailableProgress('Manually Approved WBS Weights requires a complete Main WBS hierarchy');
    if (subWbs.length) return unavailableProgress('Sub WBS rows cannot be rolled up without their Main WBS parents');
    return weightedProgress(activities.map(row => ({ ...row, __isActivity: true })),
      field, method, 'Activity_Weight', false);
  }

  const uniqueIds = (rows, key) => {
    const seen = new Set();
    for (const row of rows) {
      const id = String(row[key] || '').trim();
      if (!id || seen.has(id)) return false;
      seen.add(id);
    }
    return true;
  };
  if (!uniqueIds(mainWbs, 'Main_WBS_ID')) return unavailableProgress('Main WBS IDs are missing or duplicated');
  if (!uniqueIds(subWbs, 'Sub_WBS_ID')) return unavailableProgress('Sub WBS IDs are missing or duplicated');

  const mainIds = new Set(mainWbs.map(row => String(row.Main_WBS_ID).trim()));
  const subById = new Map(subWbs.map(row => [String(row.Sub_WBS_ID).trim(), row]));
  for (const sub of subWbs) {
    if (!mainIds.has(String(sub.Parent_Main_WBS_ID || '').trim())) {
      return unavailableProgress('Sub WBS ' + String(sub.Sub_WBS_ID || '') + ' has a missing or cross-project Main WBS parent');
    }
  }
  for (const activity of activities) {
    const subId = String(activity.Sub_WBS_ID || '').trim();
    const mainId = String(activity.Main_WBS_ID || '').trim();
    if (subId) {
      const sub = subById.get(subId);
      if (!sub) return unavailableProgress('Activity ' + String(activity.Activity_ID || '') + ' references a missing or cross-project Sub WBS');
      if (mainId && mainId !== String(sub.Parent_Main_WBS_ID || '').trim()) {
        return unavailableProgress('Activity ' + String(activity.Activity_ID || '') + ' has inconsistent Main/Sub WBS parents');
      }
    } else if (!mainId || !mainIds.has(mainId)) {
      return unavailableProgress('Activity ' + String(activity.Activity_ID || '') + ' has a missing or cross-project Main WBS parent');
    }
  }

  const subProgress = new Map();
  for (const sub of subWbs) {
    const sid = String(sub.Sub_WBS_ID).trim();
    const children = activities.filter(row => String(row.Sub_WBS_ID || '').trim() === sid)
      .map(row => ({ ...row, __isActivity: true }));
    subProgress.set(sid, weightedProgress(children, field, method, 'Activity_Weight', manual));
  }

  const mainProgressResults = mainWbs.map(main => {
    const mid = String(main.Main_WBS_ID).trim();
    const childSubs = subWbs.filter(sub => String(sub.Parent_Main_WBS_ID || '').trim() === mid);
    const incompleteSub = childSubs.map(sub => subProgress.get(String(sub.Sub_WBS_ID).trim()))
      .find(result => !result || !result.available);
    if (incompleteSub) return { main, result: incompleteSub };
    const children = [
      ...childSubs.map(sub => {
        const result = subProgress.get(String(sub.Sub_WBS_ID).trim());
        return { ...sub, [field]: result.value };
      }),
      ...activities.filter(activity => !String(activity.Sub_WBS_ID || '').trim() &&
        String(activity.Main_WBS_ID || '').trim() === mid).map(activity => ({
        ...activity, WBS_Weight: activity.Activity_Weight, __isActivity: true
      }))
    ];
    return { main, result: weightedProgress(children, field, method, 'WBS_Weight', manual) };
  });
  const incompleteMain = mainProgressResults.find(item => !item.result.available);
  if (incompleteMain) return incompleteMain.result;
  const mainProgressRows = mainProgressResults.map(item => ({ ...item.main, [field]: item.result.value }));
  return weightedProgress(mainProgressRows, field, method, 'WBS_Weight', manual);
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
    const lag = signedWholeNumber(dep.Lag_Or_Lead_Days, 'Lag_Or_Lead_Days', 0);
    if (!['FS', 'SS', 'FF', 'SF'].includes(type)) {
      throw new Error('Dependency_Type must be FS, SS, FF, or SF');
    }
    if (!Number.isInteger(lag)) throw new Error('Lag_Or_Lead_Days must be a whole working-day value');
    predecessors.get(successor).push({ id: predecessor, type, lag });
  });

  // Legacy single-predecessor fields remain supported as FS/zero-lag by default.
  // Explicit legacy relationship fields are normalized through the same contract.
  activities.forEach(row => {
    const id = String(row.Activity_ID);
    const legacy = String(row.Predecessor_ID || '').trim();
    if (legacy && predecessors.get(id).length === 0) {
      const type = String(row.Dependency_Type || 'FS').trim().toUpperCase();
      const lag = signedWholeNumber(row.Lag_Or_Lead_Days, 'Lag_Or_Lead_Days', 0);
      if (!['FS', 'SS', 'FF', 'SF'].includes(type)) {
        throw new Error('Dependency_Type must be FS, SS, FF, or SF');
      }
      if (!Number.isInteger(lag)) throw new Error('Lag_Or_Lead_Days must be a whole working-day value');
      predecessors.get(id).push({ id: legacy, type, lag });
    }
  });

  const cpmInput = activities.map(row => ({
    id: String(row.Activity_ID),
    duration: number(row.Baseline_Duration, 'Baseline_Duration'),
    predecessors: predecessors.get(String(row.Activity_ID))
  }));
  const cpm = activities.length ? calculateRelationshipCpm(cpmInput) : null;
  const progressInput = { project, activities, mainWbs: input.mainWbs || [], subWbs: input.subWbs || [], qualityAcceptances: input.qualityAcceptances };
  const planned = calculateProjectProgress(progressInput, 'Planned_Progress');
  const actual = calculateProjectProgress(progressInput, 'Actual_Progress');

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
  let evm = { available: false, reason: 'No approved time-phased cost baseline and control-period valuation inputs were supplied.' };
  if (input.evmPeriod) {
    try { evm = calculateApprovedEvmPeriod(input.evmPeriod); }
    catch (error) { evm = { available: false, reason: String(error && error.message || error) }; }
  }
  if (!evm.available) warnings.push('EVM is unavailable: ' + evm.reason);

  let schedule = null;
  if (cpm) {
    schedule = {
      durationInWorkingDays: cpm.projectDuration,
      criticalActivities: cpm.criticalActivities,
      activities: cpm.activities,
      calendar: { available: false, reason: 'No explicit versioned project calendar and projectStartDate were supplied; CPM remains in working-day offsets' }
    };
    if (input.calendar && input.projectStartDate) {
      try {
        const calendar = normalizeProjectCalendar(input.calendar);
        schedule.calendarDates = mapCpmActivityDates(cpm.activities, input.projectStartDate, calendar);
        schedule.calendar = {
          available: true, calendarId: calendar.calendarId,
          version: calendar.version, timeZone: calendar.timeZone
        };
      } catch (error) {
        schedule.calendar = { available: false, reason: String(error && error.message || error) };
      }
    }
  }

  return {
    projectId, projectName: String(project.Project_Name || ''),
    statusDate,
    schedule,
    progress: { planned, actual, variancePercentagePoints: planned.available && actual.available ? actual.value - planned.value : null },
    baseline: baseline ? { id: baseline.Baseline_ID, revision: Number(baseline.Revision_Number) || null, name: baseline.Baseline_Name || '', approvedDate: date(baseline.Approved_Date) } : null,
    baselineComparison,
    scheduleAlerts: { delayedActivityCount: delayedActivities.length, overdueMilestoneCount: delayedMilestones.length, delayedActivities, overdueMilestones: delayedMilestones },
    milestones,
    riskSummary: { total: risks.length, open: openRisks.length, highOrCriticalOpen: criticalOpenRisks.length, records: risks },
    issueSummary: { total: issues.length, open: openIssues.length, records: issues },
    finance, evm, warnings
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
    calendar: canView('schedule') ? (apiData.calendar || null) : null,
    projectStartDate: canView('schedule') ? (apiData.projectStartDate || null) : null,
    mainWbs: canView('schedule') ? (apiData.mainWbs || []) : [],
    subWbs: canView('schedule') ? (apiData.subWbs || []) : [],
    activities: canView('schedule') ? (apiData.activities || []) : [],
    dependencies: canView('schedule') ? (apiData.dependencies || []) : [],
    baselines: canView('schedule') ? (apiData.baselines || []) : [],
    milestones: canView('milestones') ? (apiData.milestones || []) : [],
    risks: canView('risks') ? (apiData.risks || []) : [],
    issues: canView('issues') ? (apiData.issues || []) : [],
    financialItems: canView('financialMonitoring') ? (apiData.financialItems || []) : [],
    evmPeriod: canView('schedule') && canView('financialMonitoring') ? (apiData.evmPeriod || null) : null,
    qualityAcceptances: canView('qualityManagement') ? (apiData.qualityAcceptances || null) : null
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
    projectsOverBudget: projects.some(project => project.overBudget != null)
      ? projects.filter(project => project.overBudget === true).length : null,
    projectsOverCommitted: projects.some(project => project.overCommitment != null)
      ? projects.filter(project => project.overCommitment === true).length : null,
    projects
  };
}

module.exports = { buildPmsProjectControlsReport, buildPmsProjectControlsReportFromApi, buildPmsPortfolioControlsSummary };
