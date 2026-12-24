// ============================================================================
// PHASE 19: SNAPSHOT ARCHIVING & REPORTING TEMPLATES
// ============================================================================

var PHASE19_HEADERS_ = [
  'Snapshot_ID',
  'Project_ID',
  'Label',
  'Captured_By',
  'Captured_At',
  'Total_Budget',
  'Total_Committed',
  'Total_Actual',
  'Budget_Variance',
  'Open_Escalations',
  'Overdue_Items',
  'High_Alerts',
  'Notes',
  'Request_Key'
];


function resolvePhase19TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.PMO_SNAPSHOTS || tabs.SNAPSHOTS || 'PMO_Snapshots';
}


function ensurePhase19Sheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase19TabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE19_HEADERS_.length).setValues([PHASE19_HEADERS_]);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE19_HEADERS_.length).setValues([PHASE19_HEADERS_]);
    return sheet;
  }
  var actual = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var legacy = PHASE19_HEADERS_.slice(0, PHASE19_HEADERS_.length - 1);
  if (JSON.stringify(actual) === JSON.stringify(legacy)) {
    throw new Error('SCHEMA_MIGRATION_REQUIRED: PMO_Snapshots uses the schema-v6 header. An Administrator must run the backup-first schema-v7 migration before this module can read or write it.');
  }
  assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, tabName);
  return sheet;
}


function readPhase19RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var tabName = resolvePhase19TabName_();
    var sheet = ss.getSheetByName(tabName);
    // These lazy ancillary tabs may legitimately not exist before first use.
    if (!sheet) return [];
    // Apply the non-destructive v6-to-v7 trailing-column migration before reading.
    sheet = ensurePhase19Sheet_();
    assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, tabName);
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('PMO Snapshots source unavailable: ' + String(e && e.message || e));
  }
}


function computePhase19CurrentMetrics_(pid) {
  var execData = (typeof apiGetExecutiveDashboardData === 'function')
    ? apiGetExecutiveDashboardData(pid)
    : { summary: {}, projectRows: [] };

  // A project-scoped snapshot must resolve that exact authorized project row.
  // A legitimate zero budget/actual is not a signal to substitute portfolio totals.
  var projectMatch = null;
  if (pid) {
    projectMatch = (execData.projectRows || []).find(function(p) {
      return String(p.projectId || p.Project_ID || '').trim() === String(pid).trim();
    }) || null;
    if (!projectMatch) {
      throw new Error('Cannot calculate project snapshot metrics: Project_ID "' + String(pid) +
        '" was not found in the authorized Executive Dashboard result. No portfolio fallback was applied.');
    }
  }

  var alertData = (typeof apiGetAlertThresholdsData === 'function')
    ? apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 })
    : { alerts: [], counts: { high: 0 } };

  var schedData = (typeof apiGetScheduleRiskData === 'function')
    ? apiGetScheduleRiskData(pid, { lookaheadDays: 7 })
    : { items: [], counts: { overdue: 0 } };

  var escData = (typeof apiGetEscalationsData === 'function')
    ? apiGetEscalationsData(pid)
    : { escalations: [], counts: { open: 0 } };

  var budget = 0;
  var committed = 0;
  var actual = 0;
  var variance = 0;

  if (pid) {
    budget = Number(projectMatch.budget !== undefined ? projectMatch.budget : (projectMatch.Budget_Amount || 0));
    committed = (projectMatch.Committed_Available === false ||
      projectMatch.Committed_Amount === null || projectMatch.Committed_Amount === undefined)
      ? null
      : Number(projectMatch.committed !== undefined ? projectMatch.committed : projectMatch.Committed_Amount);
    actual = Number(projectMatch.actual !== undefined ? projectMatch.actual : (projectMatch.Actual_Spend || 0));
    variance = Number((budget - actual).toFixed(2));
  } else {
    var s = execData.summary || {};
    budget = Number(s.portfolioBudget || 0);
    committed = (s.committedAvailable === false || s.portfolioCommitted === null || s.portfolioCommitted === undefined)
      ? null
      : Number(s.portfolioCommitted);
    actual = Number(s.portfolioActual || 0);
    variance = Number(s.portfolioVariance !== undefined ? s.portfolioVariance : (budget - actual)).toFixed(2);
    variance = Number(variance);
  }

  var overdueCount = (schedData.counts && schedData.counts.overdue !== undefined)
    ? Number(schedData.counts.overdue)
    : (schedData.items || []).filter(function(i) {
        return i.riskLevel === 'OVERDUE' && (!pid || i.projectId === pid);
      }).length;

  var highAlertsCount = (alertData.counts && alertData.counts.high !== undefined)
    ? Number(alertData.counts.high)
    : (alertData.alerts || []).filter(function(a) {
        return a.severity === 'HIGH' && (!pid || String(a.projectId || '').indexOf(pid) !== -1);
      }).length;

  var openEscCount = (escData.counts && escData.counts.open !== undefined)
    ? Number(escData.counts.open)
    : (escData.escalations || []).filter(function(e) {
        return String(e.Status || '').toUpperCase() !== 'RESOLVED' && (!pid || e.Project_ID === pid);
      }).length;

  return {
    totalBudget: Number(budget.toFixed(2)),
    totalCommitted: committed === null ? null : Number(committed.toFixed(2)),
    totalActual: Number(actual.toFixed(2)),
    budgetVariance: Number(variance.toFixed(2)),
    openEscalations: openEscCount,
    overdueItems: overdueCount,
    highAlerts: highAlertsCount
  };
}

/**
 * Returns saved PMO snapshots visible to the current user along with current
 * baseline metrics for comparison.
 */

function isPhase19SnapshotVisibleToContext_(snapshot, ctx, visibleProjectIds) {
  const projectId = String((snapshot && snapshot.Project_ID) || '').trim();
  if (!projectId || projectId.toUpperCase() === 'PORTFOLIO') {
    return Boolean(ctx && ctx.isGlobalViewer);
  }
  return Boolean(visibleProjectIds && visibleProjectIds.has(projectId));
}


function assertPhase19PortfolioSnapshotScope_(targetProjectId, ctx) {
  if (!String(targetProjectId || '').trim() && !(ctx && ctx.isGlobalViewer)) {
    throw new Error('Portfolio snapshots require global viewer access. Select an assigned Project for a project-scoped snapshot.');
  }
}


function apiGetSnapshotsAndTemplatesData(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);

  // Validate all downstream source permissions before reading saved snapshots.
  var current = computePhase19CurrentMetrics_(pid);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var rows = readPhase19RowsSafe_().filter(function(r) {
    return isPhase19SnapshotVisibleToContext_(r, ctx, visibleIds);
  }).reverse();

  return {
    success: true,
    activeProjectId: pid,
    current: current,
    snapshots: rows.slice(0, 30)
  };
}

/**
 * Captures and persists a point-in-time PMO snapshot in the spreadsheet.
 */

function apiCapturePmoSnapshot(payload, activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiCapturePmoSnapshotLocked_(payload, activeProjectId);
  });
}

function apiCapturePmoSnapshotLocked_(payload, activeProjectId) {
  var p = payload || {};
  var targetPid = String(p.Project_ID || activeProjectId || '').trim();
  assertPrivilegedManagementRole_(targetPid || null);
  var ctx = assertPermission_('Projects', 'edit', targetPid || null);
  assertPhase19PortfolioSnapshotScope_(targetPid, ctx);

  // Look up the exact key before creating the optional snapshot tab. A retry
  // can resolve an existing record without recalculating or creating anything.
  var requestKey = String(p.Idempotency_Key == null ? '' : p.Idempotency_Key);
  if (requestKey.length > 200) throw new Error('Idempotency_Key must not exceed 200 characters.');
  var snapshotId = '';
  var existingSnapshot = null;
  if (requestKey !== '') {
    var digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, requestKey, Utilities.Charset.UTF_8);
    var digestKey = Utilities.base64EncodeWebSafe(digestBytes).replace(/=+$/g, '');
    snapshotId = 'SNP-REQ-' + digestKey;
    var priorRows = readPhase19RowsSafe_();
    existingSnapshot = priorRows.find(function (row) {
      return String(row.Request_Key == null ? '' : row.Request_Key) === requestKey;
    }) || null;
    // Preserve retry compatibility for records created before Request_Key was introduced.
    if (!existingSnapshot) {
      var legacySafeKey = requestKey.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
      if (legacySafeKey) {
        existingSnapshot = priorRows.find(function (row) {
          return !String(row.Request_Key == null ? '' : row.Request_Key) &&
            String(row.Snapshot_ID || '').trim() === 'SNP-REQ-' + legacySafeKey;
        }) || null;
      }
    }
    if (existingSnapshot) {
      if (String(existingSnapshot.Project_ID || '').trim() !== (targetPid || 'PORTFOLIO')) {
        throw new Error('IDEMPOTENCY_CONFLICT: This snapshot request key was already used for a different Project scope.');
      }
      var replayResult = apiGetSnapshotsAndTemplatesData(activeProjectId);
      replayResult.mutation = {
        success: true,
        status: 'ALREADY_CAPTURED',
        snapshotId: String(existingSnapshot.Snapshot_ID || ''),
        requestKey: requestKey,
        projectId: String(existingSnapshot.Project_ID || '')
      };
      return replayResult;
    }
  }

  // Calculate source metrics only for a genuinely new request. A same-key retry
  // must return the original snapshot even if downstream source data has changed.
  var metrics = computePhase19CurrentMetrics_(targetPid);
  var sheet = ensurePhase19Sheet_();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); });
  assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, resolvePhase19TabName_());

  var now = new Date();
  var tz = Session.getScriptTimeZone() || 'UTC';
  var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
  var label = String(p.Label || '').trim() || ('Snapshot ' + Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm'));

  var record = {
    Snapshot_ID: snapshotId || ('SNP-' + Utilities.formatDate(now, tz, 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900)),
    Request_Key: requestKey,
    Project_ID: targetPid || 'PORTFOLIO',
    Label: label,
    Captured_By: actor,
    Captured_At: now.toISOString(),
    Total_Budget: metrics.totalBudget,
    Total_Committed: metrics.totalCommitted,
    Total_Actual: metrics.totalActual,
    Budget_Variance: metrics.budgetVariance,
    Open_Escalations: metrics.openEscalations,
    Overdue_Items: metrics.overdueItems,
    High_Alerts: metrics.highAlerts,
    Notes: String(p.Notes || '').trim()
  };

  var rowValues = headers.map(function(h) {
    var key = String(h).trim();
    return record[key] !== undefined ? record[key] : '';
  });
  var rowIndex = -1;
  try {
    sheet.appendRow(rowValues);
    rowIndex = sheet.getLastRow();
    writeAuditLog_(
      ctx,
      'CAPTURE_SNAPSHOT',
      'PMO_Snapshots',
      record.Snapshot_ID,
      null,
      record,
      'Captured PMO snapshot ' + record.Snapshot_ID + ' (' + record.Label + ')'
    );
  } catch (writeError) {
    var rollbackCompleted = false;
    try {
      var currentLastRow = sheet.getLastRow();
      var idColumn = headers.indexOf('Snapshot_ID') + 1;
      if (idColumn > 0 && currentLastRow >= 2) {
        var currentIds = sheet.getRange(2, idColumn, currentLastRow - 1, 1).getValues();
        for (var rollbackIndex = currentIds.length - 1; rollbackIndex >= 0; rollbackIndex--) {
          if (String(currentIds[rollbackIndex][0] || '').trim() === record.Snapshot_ID) {
            sheet.deleteRow(rollbackIndex + 2);
          }
        }
      }
      var remaining = idColumn > 0 && sheet.getLastRow() >= 2
        ? sheet.getRange(2, idColumn, sheet.getLastRow() - 1, 1).getValues().some(function (row) { return String(row[0] || '').trim() === record.Snapshot_ID; })
        : false;
      rollbackCompleted = !remaining;
    } catch (rollbackError) {}
    throw new Error((rollbackCompleted ? 'WRITE_ROLLED_BACK' : 'UNKNOWN_DO_NOT_RETRY') +
      ': Snapshot save/audit did not complete cleanly. Snapshot ' + record.Snapshot_ID +
      '. Inspect the sheet and audit history before retrying. ' + String(writeError && writeError.message || writeError));
  }

  try {
    var refreshed = apiGetSnapshotsAndTemplatesData(activeProjectId);
    refreshed.mutation = {
      success: true,
      status: 'CAPTURED',
      snapshotId: record.Snapshot_ID,
      requestKey: requestKey,
      projectId: record.Project_ID
    };
    return refreshed;
  } catch (refreshError) {
    throw new Error('SAVED_AUDITED_REFRESH_FAILED: Snapshot ' + record.Snapshot_ID +
      ' was saved and audited, but the refreshed list could not be loaded. Do not retry. ' + String(refreshError && refreshError.message || refreshError));
  }
}
