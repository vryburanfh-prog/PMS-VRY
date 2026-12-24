// ============================================================================
// PHASE 18: EXCEPTION & ESCALATION WORKFLOW RULES
// ============================================================================

var PHASE18_HEADERS_ = [
  'Escalation_ID',
  'Project_ID',
  'Source_Type',
  'Severity',
  'Title',
  'Owner_Email',
  'Status',
  'Notes',
  'Created_By',
  'Created_At',
  'Updated_At',
  'Scope_Type'
];

var PHASE18_LINK_HEADERS_ = ['Link_ID', 'Escalation_ID', 'Project_ID', 'Link_Role', 'Created_By', 'Created_At'];


function resolvePhase18TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.ESCALATIONS || tabs.EXCEPTION_ESCALATIONS || 'Escalations';
}


function assertAncillarySheetHeaders_(sheet, expectedHeaders, tabName) {
  if (!sheet) throw new Error('Ancillary table is unavailable: ' + tabName);
  const lastColumn = sheet.getLastColumn();
  if (lastColumn !== expectedHeaders.length || sheet.getLastRow() < 1) {
    throw new Error('Schema mismatch in ' + tabName + ': expected exactly ' + expectedHeaders.length + ' ordered columns.');
  }
  const actualHeaders = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (h) { return String(h || '').trim(); });
  const seen = new Set();
  actualHeaders.forEach(function (header) {
    if (!header || seen.has(header)) throw new Error('Schema mismatch in ' + tabName + ': blank or duplicate header.');
    seen.add(header);
  });
  if (JSON.stringify(actualHeaders) !== JSON.stringify(expectedHeaders)) {
    throw new Error('Schema mismatch in ' + tabName + ': ordered headers do not match the application contract.');
  }
  return true;
}


function ensurePhase18Sheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase18TabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE18_HEADERS_.length).setValues([PHASE18_HEADERS_]);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE18_HEADERS_.length).setValues([PHASE18_HEADERS_]);
    return sheet;
  }
  var actual = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var legacy = PHASE18_HEADERS_.slice(0, PHASE18_HEADERS_.length - 1);
  if (JSON.stringify(actual) === JSON.stringify(legacy)) {
    throw new Error('SCHEMA_MIGRATION_REQUIRED: Escalations uses the schema-v6 header. An Administrator must run the backup-first schema-v7 migration before this module can read or write it.');
  }
  assertAncillarySheetHeaders_(sheet, PHASE18_HEADERS_, tabName);
  return sheet;
}

function resolvePhase18LinksTabName_() {
  return 'Escalation_Project_Links';
}

function ensurePhase18LinksSheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase18LinksTabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE18_LINK_HEADERS_.length).setValues([PHASE18_LINK_HEADERS_]);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE18_LINK_HEADERS_.length).setValues([PHASE18_LINK_HEADERS_]);
  }
  assertAncillarySheetHeaders_(sheet, PHASE18_LINK_HEADERS_, tabName);
  return sheet;
}

function readPhase18LinksSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var sheet = ss.getSheetByName(resolvePhase18LinksTabName_());
    if (!sheet) return [];
    ensurePhase18LinksSheet_();
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(resolvePhase18LinksTabName_()).map(function(row) {
      var copy = Object.assign({}, row);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('Escalation project links source unavailable: ' + String(e && e.message || e));
  }
}

function replacePhase18Links_(escalationId, projectIds, actor, createdAt) {
  var sheet = ensurePhase18LinksSheet_();
  var headers = PHASE18_LINK_HEADERS_;
  var lastRow = sheet.getLastRow();
  var previousRows = [];
  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][1] || '').trim() === String(escalationId)) {
        previousRows.push({ rowIndex: i + 2, values: values[i] });
      }
    }
  }
  try {
    previousRows.slice().sort(function(a, b) { return b.rowIndex - a.rowIndex; }).forEach(function(row) {
      sheet.deleteRow(row.rowIndex);
    });
    (projectIds || []).forEach(function(projectId) {
      sheet.appendRow([
        'EPL-' + Utilities.getUuid(),
        String(escalationId),
        String(projectId),
        'AFFECTED_PROJECT',
        String(actor || ''),
        String(createdAt || new Date().toISOString())
      ]);
    });
    return previousRows;
  } catch (e) {
    try {
      restorePhase18Links_(escalationId, previousRows);
    } catch (rollbackError) {
      throw new Error('UNKNOWN_DO_NOT_RETRY: Escalation project-link replacement failed and link compensation could not be confirmed. ' +
        String(e && e.message || e) + ' / rollback: ' + String(rollbackError && rollbackError.message || rollbackError));
    }
    throw e;
  }
}

function restorePhase18Links_(escalationId, previousRows) {
  var sheet = ensurePhase18LinksSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '').trim() === String(escalationId)) sheet.deleteRow(i + 2);
    }
  }
  (previousRows || []).slice().sort(function(a, b) { return a.rowIndex - b.rowIndex; }).forEach(function(row) {
    sheet.appendRow(row.values);
  });
}

function assertPortfolioEscalationAuthority_(ctx) {
  var role = normalizeRoleName_(ctx && ctx.role);
  if (role !== 'Administrator' && role !== 'Project Director') {
    throw new Error('Permission denied: portfolio-level escalations require Administrator or Project Director authority.');
  }
  return true;
}

function normalizeEscalationProjectIds_(values) {
  var seen = {};
  return (Array.isArray(values) ? values : []).map(function(value) {
    return String(value || '').trim();
  }).filter(function(value) {
    if (!value || seen[value]) return false;
    seen[value] = true;
    return true;
  });
}

function validateEscalationProjectLinks_(projectIds) {
  if (!projectIds.length) throw new Error('A portfolio escalation must link at least one affected Project.');
  var projects = getTableRecords_(DB_CONFIG.TABS.PROJECTS) || [];
  var byId = {};
  projects.forEach(function(project) {
    var id = String(project.Project_ID || '').trim();
    if (id && !isTruthySheetFlag_(project.Is_Archived)) byId[id] = project;
  });
  var missing = projectIds.filter(function(id) { return !byId[id]; });
  if (missing.length) throw new Error('Invalid or archived portfolio Project link(s): ' + missing.join(', '));
  return true;
}


function readPhase18RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var tabName = resolvePhase18TabName_();
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) return [];
    sheet = ensurePhase18Sheet_();
    assertAncillarySheetHeaders_(sheet, PHASE18_HEADERS_, tabName);
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('Escalations source unavailable: ' + String(e && e.message || e));
  }
}

/**
 * Returns logged escalations visible to the current user plus suggested live
 * exceptions from threshold alerts and overdue items.
 */

function apiGetEscalationsData(activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiGetEscalationsDataLocked_(activeProjectId);
  });
}

function apiGetEscalationsDataLocked_(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits', 'Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics']);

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

  var portfolioAuthority = ['Administrator', 'Project Director'].indexOf(normalizeRoleName_(ctx.role)) !== -1;
  var linksByEscalation = {};
  readPhase18LinksSafe_().forEach(function(link) {
    var key = String(link.Escalation_ID || '').trim();
    if (!key) return;
    if (!linksByEscalation[key]) linksByEscalation[key] = [];
    linksByEscalation[key].push(String(link.Project_ID || '').trim());
  });
  var escalations = readPhase18RowsSafe_().map(function(row) {
    var copy = Object.assign({}, row);
    var scope = String(copy.Scope_Type || (String(copy.Project_ID || '').trim() === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT')).toUpperCase();
    copy.Scope_Type = scope;
    if (scope === 'PORTFOLIO') {
      var allLinks = linksByEscalation[String(copy.Escalation_ID || '').trim()] || [];
      var visibleLinks = allLinks.filter(function(projectId) { return visibleIds.has(projectId); });
      if (!portfolioAuthority && !visibleLinks.length) return null;
      copy.Linked_Project_IDs = portfolioAuthority ? allLinks : visibleLinks;
      copy.Linked_Project_Count = portfolioAuthority ? allLinks.length : visibleLinks.length;
      copy.Can_Manage = portfolioAuthority;
      if (!portfolioAuthority) {
        copy.Notes = 'Portfolio escalation affects one or more Projects assigned to you. Full cross-project details are restricted to portfolio governance.';
      }
      return copy;
    }
    var rPid = String(copy.Project_ID || '').trim();
    if (!rPid || !visibleIds.has(rPid)) return null;
    copy.Linked_Project_IDs = [];
    copy.Linked_Project_Count = 0;
    return copy;
  }).filter(Boolean).reverse();

  // Build candidate exceptions from live alerts & schedule risk
  var candidates = [];
  if (typeof apiGetAlertThresholdsData === 'function') {
    var aRes = apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 });
    (aRes.alerts || []).forEach(function(a) {
      if (a.severity === 'HIGH' || a.severity === 'MEDIUM') {
        candidates.push({
          projectId: String(a.projectId || pid || '').trim(),
          projectIds: Array.isArray(a.projectIds) ? a.projectIds.slice() : (String(a.projectId || pid || '').trim() ? [String(a.projectId || pid || '').trim()] : []),
          scopeType: Array.isArray(a.projectIds) && a.projectIds.length > 1 ? 'PORTFOLIO' : 'PROJECT',
          sourceType: a.category.toUpperCase().indexOf('BUDGET') !== -1 ? 'BUDGET' : 'RESOURCE',
          severity: a.severity === 'HIGH' ? 'CRITICAL' : 'MEDIUM',
          title: a.title,
          notes: a.detail
        });
      }
    });
  }
  if (typeof apiGetScheduleRiskData === 'function') {
    var sRes = apiGetScheduleRiskData(pid, { lookaheadDays: 7 });
    (sRes.items || []).forEach(function(it) {
      if (it.riskLevel === 'OVERDUE') {
        var scheduleProjectId = String(it.projectId || '').trim();
        candidates.push({
          projectId: scheduleProjectId,
          projectIds: scheduleProjectId ? [scheduleProjectId] : [],
          scopeType: 'PROJECT',
          sourceType: 'SCHEDULE',
          severity: 'HIGH',
          title: String(it.title || 'Overdue schedule item') + ' (' + Math.abs(Number(it.daysDelta) || 0) + 'd overdue)',
          notes: 'Source: ' + String(it.source || 'Schedule') + ' | Target Date: ' + String(it.dueDate || '') + ' | Status: ' + String(it.status || '')
        });
      }
    });
  }

  var openCount = escalations.filter(function(e) {
    return String(e.Status || '').toUpperCase() !== 'RESOLVED';
  }).length;
  var criticalCount = escalations.filter(function(e) {
    var st = String(e.Status || '').toUpperCase();
    var sev = String(e.Severity || '').toUpperCase();
    return st !== 'RESOLVED' && (sev === 'CRITICAL' || sev === 'HIGH');
  }).length;

  return {
    success: true,
    activeProjectId: pid,
    escalations: escalations,
    candidates: candidates.slice(0, 15),
    counts: {
      total: escalations.length,
      open: openCount,
      criticalOrHigh: criticalCount,
      suggested: candidates.length
    }
  };
}

/**
 * Creates or updates an exception escalation row.
 */

function apiUpsertEscalationItem(payload, activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiUpsertEscalationItemLocked_(payload, activeProjectId);
  });
}

function apiUpsertEscalationItemLocked_(payload, activeProjectId) {
  var p = payload || {};
  var scopeType = String(p.Scope_Type || '').trim().toUpperCase();
  var requestedPid = String(p.Project_ID || '').trim();
  if (!scopeType) scopeType = requestedPid === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT';
  if (scopeType !== 'PROJECT' && scopeType !== 'PORTFOLIO') throw new Error('Unsupported escalation Scope_Type.');
  var targetPid = scopeType === 'PORTFOLIO' ? '' : String(requestedPid || activeProjectId || '').trim();
  if (targetPid === 'PORTFOLIO') {
    scopeType = 'PORTFOLIO';
    targetPid = '';
  }
  var ctx = assertPrivilegedManagementRole_(targetPid || null);
  if (scopeType === 'PORTFOLIO') {
    assertPortfolioEscalationAuthority_(ctx);
  } else {
    if (!targetPid) throw new Error('Project_ID is required for a project escalation.');
    ctx = assertPermission_('Projects', 'edit', targetPid);
  }

  var title = String(p.Title || '').trim();
  if (!title) throw new Error('Escalation title is required.');
  var linkedProjectIds = scopeType === 'PORTFOLIO'
    ? normalizeEscalationProjectIds_(p.Linked_Project_IDs)
    : [];
  if (scopeType === 'PORTFOLIO') validateEscalationProjectLinks_(linkedProjectIds);

  var sheet = ensurePhase18Sheet_();
  ensurePhase18LinksSheet_();
  var tabName = resolvePhase18TabName_();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var colIdx = {};
  headers.forEach(function(h, i) { colIdx[h] = i + 1; });

  var nowIso = new Date().toISOString();
  var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
  var escId = String(p.Escalation_ID || '').trim();
  var lastRow = sheet.getLastRow();
  var existingRowIndex = -1;
  var existingRowValues = null;
  if (escId && lastRow >= 2) {
    var ids = sheet.getRange(2, colIdx.Escalation_ID, lastRow - 1, 1).getValues();
    for (var r = 0; r < ids.length; r++) {
      if (String(ids[r][0]).trim() === escId) {
        existingRowIndex = r + 2;
        existingRowValues = sheet.getRange(existingRowIndex, 1, 1, headers.length).getValues()[0];
        break;
      }
    }
  }
  if (existingRowIndex > 0) {
    var existingScope = String(existingRowValues[colIdx.Scope_Type - 1] || '').trim().toUpperCase();
    if (!existingScope) existingScope = String(existingRowValues[colIdx.Project_ID - 1] || '').trim() === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT';
    if (existingScope !== scopeType) throw new Error('Escalation scope type cannot be changed after creation.');
    var existingProjectId = String(existingRowValues[colIdx.Project_ID - 1] || '').trim();
    if (scopeType === 'PROJECT' && existingProjectId !== targetPid) {
      throw new Error('Escalation does not belong to the selected Project scope.');
    }
    if (scopeType === 'PORTFOLIO') assertPortfolioEscalationAuthority_(ctx);
  }

  var record = {
    Escalation_ID: escId || ('ESC-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900)),
    Project_ID: scopeType === 'PORTFOLIO' ? '' : targetPid,
    Scope_Type: scopeType,
    Source_Type: String(p.Source_Type || 'MANUAL').trim().toUpperCase(),
    Severity: String(p.Severity || 'HIGH').trim().toUpperCase(),
    Title: title,
    Owner_Email: String(p.Owner_Email || actor).trim(),
    Status: String(p.Status || 'OPEN').trim().toUpperCase(),
    Notes: String(p.Notes || '').trim(),
    Created_By: actor,
    Created_At: nowIso,
    Updated_At: nowIso,
    Linked_Project_IDs: linkedProjectIds.slice()
  };
  if (existingRowValues) {
    record.Created_By = existingRowValues[colIdx.Created_By - 1] || actor;
    record.Created_At = existingRowValues[colIdx.Created_At - 1] || nowIso;
  }
  var rowValues = headers.map(function(h) { return record[h] !== undefined ? record[h] : ''; });

  var previousLinks = [];
  var linksReplaced = false;
  try {
    if (existingRowIndex > 0) {
      sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }
    previousLinks = replacePhase18Links_(record.Escalation_ID, linkedProjectIds, actor, nowIso);
    linksReplaced = true;
    writeAuditLog_(
      ctx,
      existingRowIndex > 0 ? 'UPDATE_ESCALATION' : 'CREATE_ESCALATION',
      'Escalations',
      record.Escalation_ID,
      existingRowValues ? existingRowValues : null,
      record,
      (existingRowIndex > 0 ? 'Updated' : 'Created') + ' ' + scopeType.toLowerCase() +
        ' escalation ' + record.Escalation_ID
    );
  } catch (writeError) {
    var rollbackCompleted = !/^UNKNOWN_DO_NOT_RETRY:/.test(String(writeError && writeError.message || writeError));
    try {
      if (existingRowIndex > 0 && existingRowValues) {
        sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([existingRowValues]);
      } else {
        var currentLastRow = sheet.getLastRow();
        if (currentLastRow >= 2) {
          var currentIds = sheet.getRange(2, colIdx.Escalation_ID, currentLastRow - 1, 1).getValues();
          for (var j = currentIds.length - 1; j >= 0; j--) {
            if (String(currentIds[j][0]).trim() === record.Escalation_ID) {
              sheet.deleteRow(j + 2);
              break;
            }
          }
        }
      }
    } catch (parentRollbackError) { rollbackCompleted = false; }
    try {
      if (linksReplaced) restorePhase18Links_(record.Escalation_ID, previousLinks);
      else if (previousLinks.length) restorePhase18Links_(record.Escalation_ID, previousLinks);
    } catch (linkRollbackError) { rollbackCompleted = false; }
    throw new Error((rollbackCompleted ? 'WRITE_ROLLED_BACK' : 'UNKNOWN_DO_NOT_RETRY') +
      ': Escalation save/audit did not complete cleanly. Record ' + record.Escalation_ID +
      '. Inspect the parent record, project links and audit history before retrying. ' + String(writeError && writeError.message || writeError));
  }

  try {
    var refreshed = apiGetEscalationsData(activeProjectId);
    refreshed.mutation = {
      success: true,
      status: existingRowIndex > 0 ? 'UPDATED' : 'CREATED',
      escalationId: record.Escalation_ID,
      scopeType: scopeType,
      projectId: record.Project_ID,
      linkedProjectIds: linkedProjectIds.slice()
    };
    return refreshed;
  } catch (refreshError) {
    throw new Error('SAVED_AUDITED_REFRESH_FAILED: Escalation ' + record.Escalation_ID +
      ' was saved and audited, but the refreshed list could not be loaded. Do not retry. ' + String(refreshError && refreshError.message || refreshError));
  }
}
