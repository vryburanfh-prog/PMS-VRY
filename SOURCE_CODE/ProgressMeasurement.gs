/**
 * WP-SI03 Progress Measurement — versioned, dependency-free domain helpers.
 *
 * These helpers are pure so the calculation and schema compatibility contracts
 * can be regression-tested without Apps Script services or live spreadsheets.
 */

var PMS_PROGRESS_MEASUREMENT_METHODS_ = {
  LEGACY: 'LEGACY_COMPATIBILITY',
  QUANTITY: 'QUANTITY',
  MANUAL: 'MANUAL_PERCENT',
  MILESTONE: 'MILESTONE_BINARY',
  LOE: 'LEVEL_OF_EFFORT'
};

var PMS_PROGRESS_ROLLUP_BASES_ = {
  LEGACY: 'LEGACY_COMPATIBILITY',
  TECHNICAL: 'TECHNICAL_WBS_WEIGHT',
  MANUAL: 'MANUAL_WBS_WEIGHT'
};

var PMS_PROGRESS_SCHEMA_V2_ADDITIONS_ = {
  Projects: ['Rollup_Weight_Basis'],
  Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
  Task: ['Progress_Measurement_Method'],
  Progress_Updates: ['Evidence_Reference'],
  Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID']
};

function getProgressMeasurementMethod_(record) {
  var value = String(record && record.Progress_Measurement_Method || '').trim().toUpperCase();
  return value || PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY;
}

function validateProgressMeasurement_(record, entityType, options) {
  var item = record || {};
  var kind = String(entityType || '').trim().toUpperCase();
  var method = getProgressMeasurementMethod_(item);
  var opts = options || {};
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) return { valid: true, method: method, legacy: true };
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.LOE) {
    return { valid: false, method: method, code: 'LOE_NOT_ENABLED', message: 'Level of Effort is reserved and is not enabled until a time-phased earning profile and calendar contract are implemented.' };
  }
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE && kind !== 'TASK') {
    return { valid: false, method: method, code: 'MILESTONE_TASK_ONLY', message: 'Binary milestone measurement is supported only for Task execution steps.' };
  }
  if (![PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY, PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL, PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE].includes(method)) {
    return { valid: false, method: method, code: 'UNKNOWN_MEASUREMENT_METHOD', message: 'Select a supported progress measurement method.' };
  }
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY) {
    var target = item.Target_Quantity === '' || item.Target_Quantity == null ? NaN : Number(item.Target_Quantity);
    var actual = item.Actual_Quantity === '' || item.Actual_Quantity == null ? NaN : Number(item.Actual_Quantity);
    var unit = String(item.Unit_Of_Measure || '').trim();
    if (!Number.isFinite(target) || target <= 0) return { valid: false, method: method, code: 'INVALID_QUANTITY_TARGET', message: 'Quantity measurement requires a finite target quantity greater than zero.' };
    if (!Number.isFinite(actual) || actual < 0) return { valid: false, method: method, code: 'INVALID_ACTUAL_QUANTITY', message: 'Quantity measurement requires a finite, non-negative actual quantity.' };
    if (!unit) return { valid: false, method: method, code: 'MISSING_UNIT_OF_MEASURE', message: 'Quantity measurement requires a unit of measure.' };
    if (actual > target) return { valid: false, method: method, code: 'ACTUAL_EXCEEDS_TARGET', message: 'Actual quantity exceeds the approved target. Revise the approved target/scope before accepting this quantity.' };
    return { valid: true, method: method, progress: Number(((actual / target) * 100).toFixed(2)), target: target, actual: actual, unit: unit };
  }
  var pct = item.Actual_Progress === '' || item.Actual_Progress == null ? NaN : Number(item.Actual_Progress);
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { valid: false, method: method, code: 'INVALID_PROGRESS_PERCENT', message: 'Approved progress must be a finite value from 0 to 100.' };
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE && pct !== 0 && pct !== 100) {
    return { valid: false, method: method, code: 'MILESTONE_BINARY_ONLY', message: 'Binary milestone progress must be exactly 0% or 100%.' };
  }
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE && pct === 100 && !opts.evidenceApproved && !opts.evidenceSubmitted) {
    return { valid: false, method: method, code: 'MILESTONE_EVIDENCE_REQUIRED', message: 'A binary milestone earns 100% only after supporting evidence has been approved.' };
  }
  if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL && opts.requireEvidence && pct > 0 && !String(opts.evidenceReference || '').trim() && !String(opts.notes || '').trim()) {
    return { valid: false, method: method, code: 'MANUAL_EVIDENCE_REQUIRED', message: 'Manual progress requires a reason and supporting evidence reference or notes.' };
  }
  return { valid: true, method: method, progress: pct };
}

function getEffectiveExecutionProgress_(record, entityType, legacyProgressMethod, options) {
  var validation = validateProgressMeasurement_(record, entityType, options);
  if (!validation.valid) return { available: false, valid: false, method: validation.method, reason: validation.message, code: validation.code };
  if (validation.legacy) {
    var raw = Math.max(0, Math.min(100, Number(record && record.Actual_Progress) || 0));
    if (String(record && record.Status || '').trim() === 'Completed' && raw === 0) raw = 100;
    if (String(entityType || '').toUpperCase() === 'TASK' && typeof getEffectiveTaskActualProgress_ === 'function') {
      raw = getEffectiveTaskActualProgress_(Object.assign({}, record, { Progress_Measurement_Method: '' }), legacyProgressMethod);
    }
    return { available: true, valid: true, legacy: true, method: validation.method, progress: raw };
  }
  return { available: true, valid: true, legacy: false, method: validation.method, progress: validation.progress };
}

function getProjectRollupWeightBasis_(project) {
  var value = String(project && project.Rollup_Weight_Basis || '').trim().toUpperCase();
  return value || PMS_PROGRESS_ROLLUP_BASES_.LEGACY;
}

function assertValidRollupWeightBasis_(value, legacyProgressMethod) {
  var basis = String(value || '').trim().toUpperCase();
  if (!basis) return String(legacyProgressMethod || '').trim() === 'Manually Approved WBS Weights'
    ? PMS_PROGRESS_ROLLUP_BASES_.MANUAL : PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL;
  if ([PMS_PROGRESS_ROLLUP_BASES_.LEGACY, PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL, PMS_PROGRESS_ROLLUP_BASES_.MANUAL].indexOf(basis) === -1) {
    throw new Error('Rollup_Weight_Basis must be LEGACY_COMPATIBILITY, TECHNICAL_WBS_WEIGHT, or MANUAL_WBS_WEIGHT.');
  }
  return basis;
}

function getApprovedTechnicalWbsWeight_(record, isActivity) {
  var raw = record && (isActivity ? record.Activity_Weight : record.WBS_Weight);
  var value = raw === '' || raw == null ? NaN : Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : NaN;
}

/**
 * Strict schema-v2 -> current-schema row adapter. It accepts only the exact
 * v2 header sequence (current headers with documented appended fields removed).
 * It maps by header name and adds blanks only for fields introduced after v2.
 */
/** Strict schema-v3 -> v4 adapter for the additive Weekly Report retention fields. */
var PMS_WEEKLY_REPORT_SCHEMA_V3_ADDITIONS_ = ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID'];

function mapSchemaV3RowsToV4_(tabName, sourceHeaders, sourceRows, currentHeaders) {
  if (String(tabName || '') !== 'Weekly_Reports' || !Array.isArray(sourceHeaders) || !Array.isArray(currentHeaders)) {
    return { valid: false, code: 'UNSUPPORTED_SCHEMA_V3_ADAPTER' };
  }
  var additions = PMS_WEEKLY_REPORT_SCHEMA_V3_ADDITIONS_;
  var expectedV3 = currentHeaders.slice(0, currentHeaders.length - additions.length);
  if (sourceHeaders.length !== expectedV3.length || sourceHeaders.some(function(header, index) { return header !== expectedV3[index]; })) {
    return { valid: false, code: 'SCHEMA_V3_HEADER_MISMATCH' };
  }
  var mapped = (sourceRows || []).map(function(row) {
    return currentHeaders.map(function(header) {
      var index = sourceHeaders.indexOf(header);
      return index < 0 ? '' : row[index];
    });
  });
  return { valid: true, sourceVersion: 3, destinationVersion: 4, headers: currentHeaders.slice(), rows: mapped, addedFields: additions.slice() };
}

function mapSchemaV2RowsToV3_(tabName, sourceHeaders, sourceRows, currentHeaders) {
  var additions = PMS_PROGRESS_SCHEMA_V2_ADDITIONS_[String(tabName || '')];
  if (!additions || !Array.isArray(sourceHeaders) || !Array.isArray(currentHeaders)) {
    return { valid: false, code: 'UNSUPPORTED_SCHEMA_ADAPTER' };
  }
  var expectedV2 = currentHeaders.slice(0, currentHeaders.length - additions.length);
  if (sourceHeaders.length !== expectedV2.length || sourceHeaders.some(function(header, index) { return header !== expectedV2[index]; })) {
    return { valid: false, code: 'SCHEMA_V2_HEADER_MISMATCH' };
  }
  var mapped = (sourceRows || []).map(function(row) {
    return currentHeaders.map(function(header) {
      var index = sourceHeaders.indexOf(header);
      return index < 0 ? '' : row[index];
    });
  });
  return { valid: true, sourceVersion: 2, destinationVersion: 4, headers: currentHeaders.slice(), rows: mapped, addedFields: additions.slice() };
}

function calculateProjectProgressSummaryFromProjection_(project, mainRows, activityRows, taskRows, projection) {
  const mains = (mainRows || []).filter(function(row) { return !isTruthySheetFlag_(row.Is_Archived); });
  if (!mains.length) return { available: false, reason: 'NO_ACTIVE_MODULES', overallActual: null, overallPlanned: null, modules: {} };
  const mainWeightById = projection && projection.mainWeightById || {};
  const subWeightById = projection && projection.subWeightById || {};
  const subProgressById = projection && projection.subProgressById || {};
  const activityWeightById = projection && projection.activityWeightById || {};
  const activityProgressById = projection && projection.activityProgressById || {};
  const activities = (activityRows || []).filter(function(row) { return !isTruthySheetFlag_(row.Is_Archived); });
  // Only validated parent-chain Tasks may own Activity progress or enter a Module roll-up.
  // Raw Task rows can include orphan/cross-parent records that reuse a valid Sub_WBS_ID.
  const validatedTasksBySubId = projection && projection.tasksBySubId || {};
  const validatedDirectTasksByMainId = projection && projection.directTasksByMainId || {};
  const normalizePercent = function(value) { return Math.min(100, Math.max(0, Number(value) || 0)); };
  const moduleSummary = {};
  const activitySummary = {};
  let projectActualEarned = 0;
  let projectPlannedEarned = 0;
  let totalProjectWeight = 0;

  mains.forEach(function(main) {
    const mainId = String(main.Main_WBS_ID || '').trim();
    const mainWeight = Number(mainWeightById[mainId] || 0);
    totalProjectWeight += mainWeight;
    let actualEarned = 0;
    let plannedEarned = 0;

    const childActivities = activities.filter(function(row) {
      return String(row.Parent_Main_WBS_ID || '').trim() === mainId;
    });
    const directTasks = validatedDirectTasksByMainId[mainId] || [];

    childActivities.forEach(function(activity) {
      const activityId = String(activity.Sub_WBS_ID || '').trim();
      const activityWeight = Number(subWeightById[activityId] || 0);
      const childTasks = validatedTasksBySubId[activityId] || [];
      if (childTasks.length) {
        let taskWeightTotal = 0;
        let activityActualEarned = 0;
        let activityPlannedEarned = 0;
        childTasks.forEach(function(task) {
          const taskId = String(task.Activity_ID || '').trim();
          const taskWeight = Number(activityWeightById[taskId] || 0);
          const taskActual = Number(activityProgressById[taskId] || 0);
          const taskPlanned = normalizePercent(task.Planned_Progress);
          taskWeightTotal += taskWeight;
          activityActualEarned += taskWeight * taskActual / 100;
          activityPlannedEarned += taskWeight * taskPlanned / 100;
        });
        // Persisted roll-up stores the derived Activity percentages to two decimals
        // before the Module/Project aggregation. Mirror that same intermediate precision.
        const activityActual = Number((taskWeightTotal > 0 ? activityActualEarned / taskWeightTotal * 100 : 0).toFixed(2));
        const activityPlanned = Number((taskWeightTotal > 0 ? activityPlannedEarned / taskWeightTotal * 100 : 0).toFixed(2));
        activitySummary[activityId] = { actual: activityActual, planned: activityPlanned };
        actualEarned += activityWeight * activityActual / 100;
        plannedEarned += activityWeight * activityPlanned / 100;
      } else {
        const actual = subProgressById[activityId] === undefined
          ? (Number(activity.Actual_Progress) || 0) : Number(subProgressById[activityId]);
        const planned = normalizePercent(activity.Planned_Progress);
        activitySummary[activityId] = { actual: Number(actual.toFixed(2)), planned: Number(planned.toFixed(2)) };
        actualEarned += activityWeight * actual / 100;
        plannedEarned += activityWeight * planned / 100;
      }
    });

    directTasks.forEach(function(task) {
      const taskId = String(task.Activity_ID || '').trim();
      const taskWeight = Number(activityWeightById[taskId] || 0);
      const actual = Number(activityProgressById[taskId] || 0);
      const planned = normalizePercent(task.Planned_Progress);
      actualEarned += taskWeight * actual / 100;
      plannedEarned += taskWeight * planned / 100;
    });

    const isChildlessModule = childActivities.length === 0 && directTasks.length === 0;
    const childlessModuleProgress = isChildlessModule ? getEffectiveExecutionProgress_(main, 'MODULE', projection.method) : null;
    if (isChildlessModule && (!childlessModuleProgress || !childlessModuleProgress.valid)) {
      throw new Error('Module ' + mainId + ' progress is unavailable: ' + (childlessModuleProgress && childlessModuleProgress.reason || 'invalid measurement method'));
    }
    if (isChildlessModule) {
      actualEarned += mainWeight * childlessModuleProgress.progress / 100;
      plannedEarned += mainWeight * normalizePercent(main.Planned_Progress) / 100;
    }
    // Module-local progress is independent of the Module's project allocation weight.
    // A zero-weight Module can still have valid local execution progress even though it
    // contributes zero to the Project aggregate.
    const localWeight = function(item, isActivity) {
      return getProjectRollupWeight_(item, isActivity, projection.rollupWeightBasis, projection.method);
    };
    let localWeightTotal = 0;
    let localActualEarned = 0;
    let localPlannedEarned = 0;
    childActivities.forEach(function(activity) {
      const activityId = String(activity.Sub_WBS_ID || '').trim();
      const activityWeight = localWeight(activity, false);
      const childTasks = validatedTasksBySubId[activityId] || [];
      let activityActual = 0;
      let activityPlanned = 0;
      if (childTasks.length) {
        let taskWeightTotal = 0;
        let taskActualEarned = 0;
        let taskPlannedEarned = 0;
        childTasks.forEach(function(task) {
          const taskId = String(task.Activity_ID || '').trim();
          const taskWeight = localWeight(task, true);
          taskWeightTotal += taskWeight;
          taskActualEarned += taskWeight * Number(activityProgressById[taskId] || 0) / 100;
          taskPlannedEarned += taskWeight * normalizePercent(task.Planned_Progress) / 100;
        });
        // Match the persisted Activity row precision before calculating Module-local progress.
        activityActual = Number((taskWeightTotal > 0 ? taskActualEarned / taskWeightTotal * 100 : 0).toFixed(2));
        activityPlanned = Number((taskWeightTotal > 0 ? taskPlannedEarned / taskWeightTotal * 100 : 0).toFixed(2));
      } else {
        activityActual = subProgressById[activityId] === undefined
          ? (Number(activity.Actual_Progress) || 0) : Number(subProgressById[activityId]);
        activityPlanned = normalizePercent(activity.Planned_Progress);
      }
      localWeightTotal += activityWeight;
      localActualEarned += activityWeight * activityActual / 100;
      localPlannedEarned += activityWeight * activityPlanned / 100;
    });
    directTasks.forEach(function(task) {
      const taskId = String(task.Activity_ID || '').trim();
      const taskWeight = localWeight(task, true);
      localWeightTotal += taskWeight;
      localActualEarned += taskWeight * Number(activityProgressById[taskId] || 0) / 100;
      localPlannedEarned += taskWeight * normalizePercent(task.Planned_Progress) / 100;
    });
    const moduleActual = isChildlessModule ? childlessModuleProgress.progress : (localWeightTotal > 0 ? localActualEarned / localWeightTotal * 100 : 0);
    const modulePlanned = isChildlessModule ? normalizePercent(main.Planned_Progress) : (localWeightTotal > 0 ? localPlannedEarned / localWeightTotal * 100 : 0);
    moduleSummary[mainId] = { actual: Number(moduleActual.toFixed(2)), planned: Number(modulePlanned.toFixed(2)), assignedWeight: mainWeight };
    projectActualEarned += actualEarned;
    projectPlannedEarned += plannedEarned;
  });

  if (!(totalProjectWeight > 0)) return { available: false, reason: 'ZERO_PROJECT_WEIGHT', overallActual: null, overallPlanned: null, modules: moduleSummary };
  return {
    available: true,
    overallActual: Number((projectActualEarned / totalProjectWeight * 100).toFixed(2)),
    overallPlanned: Number((projectPlannedEarned / totalProjectWeight * 100).toFixed(2)),
    modules: moduleSummary,
    activities: activitySummary,
    rollupWeightBasis: projection.rollupWeightBasis,
    orphanTaskCount: (projection.orphanTasks || []).length
  };
}

function getProjectRollupWeight_(item, isActivity, rollupBasis, legacyMethod) {
  const field = isActivity ? 'Activity_Weight' : 'WBS_Weight';
  if (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL || rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL) {
    const raw = item && item[field];
    if (raw === '' || raw === null || raw === undefined || !Number.isFinite(Number(raw)) || Number(raw) < 0 || (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL && Number(raw) > 100)) {
      throw new Error(String(field) + (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ? ' must be a finite percentage from 0 to 100 for ' : ' must be a finite, non-negative approved weight for ') +
        String(item && (item.Activity_ID || item.Sub_WBS_ID || item.Main_WBS_ID) || 'the WBS record') + '.');
    }
    return Number(raw);
  }
  var progressMethod = typeof normalizeProgressMethod_ === 'function'
    ? normalizeProgressMethod_(legacyMethod) : String(legacyMethod || 'Approved Activity Weights').trim();
  var legacyWeight = parseFloat(item && (isActivity ? item.Activity_Weight : item.WBS_Weight)) || 0;
  if (progressMethod === 'Manually Approved WBS Weights') return Math.max(0, legacyWeight);
  if (progressMethod === 'Quantity-Based Accomplishment') {
    var quantity = parseFloat(item && item.Target_Quantity);
    if (!isNaN(quantity) && quantity > 0) return quantity;
  }
  if (progressMethod === 'Duration-Based Weighting') {
    var duration = parseFloat(item && item.Baseline_Duration);
    if (!isNaN(duration) && duration > 0) return duration;
  }
  return legacyWeight > 0 ? legacyWeight : 1;
}
