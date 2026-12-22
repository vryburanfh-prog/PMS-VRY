const DB_CONFIG = {
  TABS: {
    USERS: 'Users',
    AUTH_CREDENTIALS: 'Auth_Credentials',
    AUTH_SESSIONS: 'Auth_Sessions',
    ROLE_PERMISSIONS: 'Role_Permissions',
    PROJECT_ASSIGNMENTS: 'Project_Assignments',
    AUDIT_LOGS: 'Audit_Logs',
    SYSTEM_SETTINGS: 'System_Settings',
    PROJECTS: 'Projects',
    MAIN_WBS: 'Module',
    SUB_WBS: 'Activity',
    ACTIVITIES: 'Task',
    DEPENDENCIES: 'Schedule_Dependencies',
    BASELINES: 'Project_Baselines',
    PROGRESS_UPDATES: 'Progress_Updates',
    MILESTONES: 'Milestones',
    DELIVERABLES: 'Deliverables',
    PERMITS: 'Permits',
    RISKS: 'Risks',
    ISSUES: 'Issues',
    REPOSITORY: 'Repository_Links',
    WEEKLY_REPORTS: 'Weekly_Reports',
    TEAM_WORKLOAD: 'Team_Workload',
    APPROVALS: 'Approvals',
    PROCUREMENT: 'Procurement_Logistics',
    FINANCIAL: 'Financial_Monitoring'
  }
};

/**
 * Resolve the database from the spreadsheet containing this bound script.
 * This allows a copied spreadsheet + bound script to use its own database.
 * No Script Property or hardcoded spreadsheet ID is required.
 */
function getMasterSpreadsheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      'Unable to resolve the database spreadsheet. This PMS must run from its ' +
      'container-bound Google Sheet. Open the spreadsheet and launch the Web App ' +
      'deployment associated with its bound Apps Script project.'
    );
  }
  return ss;
}

function getMasterSpreadsheetId_() {
  return getMasterSpreadsheet_().getId();
}

// Short-lived cache for low-volatility reference tables only. Sensitive tables
// (Users, credentials, sessions, assignments) are deliberately never cached here.
const DB_CACHE_TTL_SECONDS_ = 45;
const DB_CACHEABLE_TABS_ = ['Role_Permissions', 'System_Settings'];
function invalidateTableCache_(tabName) {
  if (DB_CACHEABLE_TABS_.indexOf(String(tabName || '')) === -1) return;
  try { CacheService.getScriptCache().remove('table:' + String(tabName)); } catch (e) { Logger.log('Cache invalidation warning: ' + e.message); }
}
function getCachedTableRecords_(tabName) {
  const name = String(tabName || '');
  if (DB_CACHEABLE_TABS_.indexOf(name) === -1) return getTableRecords_(name);
  const cache = CacheService.getScriptCache();
  const key = 'table:' + name;
  try {
    const cached = cache.get(key);
    if (cached) return JSON.parse(cached);
  } catch (e) { Logger.log('Cache read warning for ' + name + ': ' + e.message); }
  const records = getTableRecords_(name);
  try {
    const payload = JSON.stringify(records);
    if (payload.length < 95000) cache.put(key, payload, DB_CACHE_TTL_SECONDS_);
  } catch (e) { Logger.log('Cache write warning for ' + name + ': ' + e.message); }
  return records;
}

function getTableRecords_(tabName) {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    throw new Error('Database table not found: ' + tabName);
  }

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) {
    return [];
  }

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(h => String(h).trim());
  const records = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (row.every(cell => cell === '' || cell === null)) continue;

    const obj = { _rowIndex: r + 1 };
    for (let c = 0; c < headers.length; c++) {
      let val = row[c];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      obj[headers[c]] = val;
    }
    records.push(obj);
  }
  return records;
}

function insertRecord_(tabName, recordObj) {
  // Serialize row appends so simultaneous requests cannot race on the target row.
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ss.getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);

    const lastCol = sheet.getLastColumn();
    if (lastCol < 1) throw new Error('Database table has no header row: ' + tabName);
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
    if (!headers.some(Boolean)) throw new Error('Database table has an empty header row: ' + tabName);

    const newRow = headers.map(header => recordObj && recordObj[header] !== undefined ? recordObj[header] : '');
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length).setValues([newRow]);
    invalidateTableCache_(tabName);
    return recordObj;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}


/** Appends multiple records to one sheet with a single range write. */
function insertRecords_(tabName, records) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  if (!list.length) return 0;
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastCol = sheet.getLastColumn();
    if (lastCol < 1) throw new Error('Database table has no header row: ' + tabName);
    const headers = sheet.getRange(1,1,1,lastCol).getValues()[0].map(h => String(h).trim());
    const rows = list.map(record => headers.map(header => record[header] !== undefined ? record[header] : ''));
    sheet.getRange(sheet.getLastRow()+1,1,rows.length,headers.length).setValues(rows);
    return rows.length;
  } finally { if (ownsLock) lock.releaseLock(); }
}

function updateRecordById_(tabName, idColumn, recordId, updatesObj) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) throw new Error('No records found in ' + tabName);
    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idIndex]).trim() !== String(recordId).trim()) continue;
      const previous = {}, updated = {}, changed = [];
      headers.forEach((header, c) => {
        previous[header] = values[r][c];
        const next = updatesObj && Object.prototype.hasOwnProperty.call(updatesObj, header) ? updatesObj[header] : values[r][c];
        updated[header] = next;
        if (updatesObj && Object.prototype.hasOwnProperty.call(updatesObj, header)) changed.push({ index:c, value:next });
      });
      // Write contiguous changed-column runs only; preserve formulas and avoid one RPC per cell.
      changed.sort((a,b) => a.index-b.index);
      let i = 0;
      while (i < changed.length) {
        let j = i;
        while (j + 1 < changed.length && changed[j + 1].index === changed[j].index + 1) j++;
        sheet.getRange(r + 1, changed[i].index + 1, 1, j - i + 1).setValues([changed.slice(i,j+1).map(x => x.value)]);
        i = j + 1;
      }
      invalidateTableCache_(tabName);
      return { previous:previous, updated:updated };
    }
    throw new Error('Record with ' + idColumn + ' "' + recordId + '" not found in ' + tabName);
  } finally { if (ownsLock) lock.releaseLock(); }
}

/** Deletes a set of records with one table read and contiguous bottom-up row deletions. */
function deleteRecordsByIds_(tabName, idColumn, recordIds) {
  const ids = (recordIds || []).map(v => String(v || '').trim()).filter(Boolean);
  if (!ids.length) return 0;
  const wanted = new Set(ids);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return 0;
    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    const rowNums = [];
    for (let r = 1; r < values.length; r++) if (wanted.has(String(values[r][idIndex]).trim())) rowNums.push(r + 1);
    rowNums.sort((a,b) => b-a);
    let deleted = 0, i = 0;
    while (i < rowNums.length) {
      let top = rowNums[i], bottom = top;
      while (i + 1 < rowNums.length && rowNums[i + 1] === top - 1) { i++; top = rowNums[i]; }
      sheet.deleteRows(top, bottom - top + 1);
      deleted += bottom - top + 1;
      i++;
    }
    if (deleted) invalidateTableCache_(tabName);
    return deleted;
  } finally { if (ownsLock) lock.releaseLock(); }
}


/** Physically removes one record by ID under a script lock. */
function deleteRecordById_(tabName, idColumn, recordId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) throw new Error('No records found in ' + tabName);
    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idIndex]).trim() === String(recordId).trim()) {
        const previous = {};
        headers.forEach((h, c) => previous[h] = values[r][c]);
        sheet.deleteRow(r + 1);
        // Compact fully empty rows below the header after a physical deletion.
        // A row is considered blank only when every cell has neither a value nor a formula.
        const compactLastRow = sheet.getLastRow();
        const compactLastCol = sheet.getLastColumn();
        if (compactLastRow >= 2 && compactLastCol >= 1) {
          const compactRange = sheet.getRange(2, 1, compactLastRow - 1, compactLastCol);
          const compactValues = compactRange.getValues();
          const compactFormulas = compactRange.getFormulas();
          for (let i = compactValues.length - 1; i >= 0; i--) {
            const hasContent = compactValues[i].some(v => v !== '' && v !== null) || compactFormulas[i].some(f => !!f);
            if (!hasContent) sheet.deleteRow(i + 2);
          }
        }
        invalidateTableCache_(tabName);
        return previous;
      }
    }
    throw new Error('Record with ' + idColumn + ' "' + recordId + '" not found in ' + tabName);
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function generateNextId_(tabName, idColumn, prefix, padLength) {
  const records = getTableRecords_(tabName);
  let maxNum = 0;
  const regex = new RegExp('^' + prefix + '-(\\d+)$');

  records.forEach(rec => {
    const val = String(rec[idColumn] || '').trim();
    const match = val.match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  const nextNum = String(maxNum + 1).padStart(padLength || 3, '0');
  return prefix + '-' + nextNum;
}

function getNowTimestamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

function findRecordRowById_(tabName, idColumn, recordId) {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(tabName);
  if (!sheet) throw new Error('Database table not found: ' + tabName);

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return null;

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(h => String(h).trim());
  const idColIndex = headers.indexOf(idColumn);
  if (idColIndex === -1) throw new Error('Column "' + idColumn + '" not found in ' + tabName);

  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idColIndex]).trim() === String(recordId).trim()) {
      const record = { _rowIndex: r + 1 };
      for (let c = 0; c < headers.length; c++) {
        let val = values[r][c];
        if (val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        }
        record[headers[c]] = val;
      }
      return record;
    }
  }
  return null;
}

/**
 * Calculates calendar or working-day duration between two YYYY-MM-DD dates.
 * Returns integer days (minimum 0 if end < start).
 */
function calculateDurationDays_(startDateStr, endDateStr, workingDaysOnly, workweekStr) {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(String(startDateStr).slice(0, 10) + 'T00:00:00');
  const end = new Date(String(endDateStr).slice(0, 10) + 'T00:00:00');
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  if (end < start) return 0;

  if (!workingDaysOnly) {
    const diffMs = end.getTime() - start.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1;
  }

  const dayMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const allowedDays = String(workweekStr || 'Mon,Tue,Wed,Thu,Fri')
    .split(',')
    .map(d => d.trim());

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const dayName = dayMap[cursor.getDay()];
    if (allowedDays.includes(dayName)) {
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

/**
 * Calculates schedule variance in days:
 * Positive means behind baseline (forecast/actual finish is later than baseline finish).
 * Negative means ahead of baseline.
 */
function calculateScheduleVarianceDays_(baselineFinishStr, currentOrActualFinishStr) {
  function toCalendarDay_(value) {
    if (value === null || value === undefined || value === '') return null;
    let text = '';
    if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
      text = Utilities.formatDate(value, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
    } else {
      text = String(value).trim().slice(0, 10);
    }
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const epoch = Date.UTC(year, month - 1, day);
    const date = new Date(epoch);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return epoch;
  }
  const baselineDay = toCalendarDay_(baselineFinishStr);
  const comparisonDay = toCalendarDay_(currentOrActualFinishStr);
  if (baselineDay === null || comparisonDay === null) return null;
  return (comparisonDay - baselineDay) / 86400000;
}

/**
 * Batch-updates multiple rows in a table by matching idColumn in a single spreadsheet write.
 * updatesList: Array of { id: '...', updates: { ColA: val, ColB: val } }
 */
function batchUpdateRecordsById_(tabName, idColumn, updatesList) {
  if (!updatesList || !updatesList.length) return 0;

  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ss.getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);

    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return 0;

    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map(h => String(h).trim());
    const idColIndex = headers.indexOf(idColumn);
    if (idColIndex === -1) throw new Error('Column "' + idColumn + '" not found in ' + tabName);

    const updateMap = {};
    updatesList.forEach(item => {
      if (!item || item.id === undefined || item.id === null || !item.updates) return;
      updateMap[String(item.id).trim()] = item.updates;
    });

    let updatedCount = 0;
    for (let r = 1; r < values.length; r++) {
      const rowId = String(values[r][idColIndex]).trim();
      const patch = updateMap[rowId];
      if (!patch) continue;

      const changedColumns = [];
      Object.keys(patch).forEach(header => {
        const colIndex = headers.indexOf(header);
        if (colIndex >= 0) changedColumns.push({ index: colIndex, value: patch[header] });
      });
      changedColumns.sort((a, b) => a.index - b.index);
      if (!changedColumns.length) continue;

      // Write only patched columns. Rewriting the entire row/table with getValues()
      // and setValues() would replace any existing formulas with their calculated values.
      let runStart = 0;
      while (runStart < changedColumns.length) {
        let runEnd = runStart;
        while (runEnd + 1 < changedColumns.length &&
          changedColumns[runEnd + 1].index === changedColumns[runEnd].index + 1) {
          runEnd++;
        }
        const run = changedColumns.slice(runStart, runEnd + 1);
        sheet.getRange(r + 1, run[0].index + 1, 1, run.length)
          .setValues([run.map(item => item.value)]);
        runStart = runEnd + 1;
      }
      updatedCount++;
    }
    return updatedCount;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

/**
 * Configurable Weighted Progress Roll-Up Engine:
 * Rolls up Planned_Progress and Actual_Progress from Activities -> Sub_WBS -> Main_WBS -> Projects
 * according to the project's Progress_Method.
 */
/**
 * Derives a parent WBS status from its active child records.
 * Cancelled children are excluded from completion because they are no longer
 * part of the executable scope. Empty/all-cancelled groups preserve the
 * existing parent status rather than being treated as vacuously complete.
 */
function deriveWbsRollupStatus_(children, currentStatus) {
  const statuses = (children || [])
    .filter(function (child) {
      return String(child.Status || '').trim().toLowerCase() !== 'cancelled';
    })
    .map(function (child) {
      return String(child.Status || '').trim().toLowerCase();
    });

  if (!statuses.length) return currentStatus || 'Not Started';
  const isComplete = function (status) {
    return status === 'completed' || status === 'closed';
  };
  if (statuses.every(isComplete)) return 'Completed';
  if (statuses.some(function (status) { return status === 'on hold'; }) &&
      !statuses.some(function (status) { return status === 'in progress' || isComplete(status); })) {
    return 'On Hold';
  }
  if (statuses.some(function (status) { return status === 'in progress' || isComplete(status); })) {
    return 'In Progress';
  }
  if (statuses.every(function (status) { return status === 'not started'; })) return 'Not Started';
  return currentStatus || 'Not Started';
}

function deriveEmptyWbsParentStatus_(currentStatus) {
  const current = String(currentStatus || '').trim();
  return ['On Hold', 'Cancelled', 'Closed'].some(status => status.toLowerCase() === current.toLowerCase())
    ? current
    : 'Not Started';
}

/**
 * Canonical progress-method projection. "Approved Task Weights" is accepted
 * as a historical alias for "Approved Activity Weights"; callers must not
 * rewrite the persisted legacy value unless the user selects a genuinely
 * different weighting method.
 */
function normalizeProgressMethod_(value) {
  const raw = String(value || 'Approved Activity Weights').trim();
  return raw.toLowerCase() === 'approved task weights'
    ? 'Approved Activity Weights'
    : raw;
}

function assertValidProgressMethod_(value) {
  const method = normalizeProgressMethod_(value);
  const allowed = [
    'Approved Activity Weights',
    'Quantity-Based Accomplishment',
    'Duration-Based Weighting',
    'Manually Approved WBS Weights'
  ];
  if (allowed.indexOf(method) === -1) {
    throw new Error('Unsupported Progress_Method: ' + method + '. Choose one of the approved weighting methods.');
  }
  return method;
}

/**
 * Shared, non-mutating WBS progress projection.
 * This is the calculation/classification contract used by the roll-up engine,
 * Project Overview and Gantt. It never writes derived values to source rows.
 */
function getWbsProgressWeight_(item, isActivity, method) {
  return getEffectiveProgressWeightBasis_(item, isActivity, method);
}

function buildProjectWbsProgressProjection_(project, mainWbsList, subWbsList, activities) {
  const method = normalizeProgressMethod_(project && project.Progress_Method);
  const rollupBasis = getProjectRollupWeightBasis_(project);
  const useManualWeights = rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL || (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && method === 'Manually Approved WBS Weights');
  const weightMethod = method;
  const projectWeight = function(item, isActivity) { return getProjectRollupWeight_(item, isActivity, rollupBasis, weightMethod); };
  const assertManualAllocation = function(items, getWeight, label) {
    if (!items.length) return;
    const total = items.reduce(function(sum, item) {
      const weight = Number(getWeight(item));
      if (!Number.isFinite(weight) || weight < 0 || weight > 100) throw new Error(label + ' contains an invalid manual percentage weight.');
      return sum + weight;
    }, 0);
    if (Math.abs(total - 100) > 0.01) throw new Error(label + ' manual sibling weights must total exactly 100%. Current total: ' + total + '%.');
  };
  const validation = validateTaskParentChain_(
    String(project && project.Project_ID || '').trim(),
    mainWbsList || [],
    subWbsList || [],
    activities || []
  );
  const mains = validation.activeMainRows;
  const subs = validation.activeSubRows;
  const tasksInput = (activities || []).filter(function (task) {
    return String(task.Project_ID || '').trim() === String(project && project.Project_ID || '').trim() &&
      !isTruthySheetFlag_(task.Is_Archived);
  });
  const tasksBySubId = validation.tasksBySubId;
  const directTasksByMainId = validation.directTasksByMainId;
  const orphanTasks = validation.orphanTasks.map(function (task) {
    return {
      activityId: String(task.Activity_ID || ''),
      mainWbsId: String(task.Main_WBS_ID || ''),
      subWbsId: String(task.Sub_WBS_ID || ''),
      reason: task.Orphan_Reason || 'INVALID_PARENT_CHAIN'
    };
  });
  const validTasks = validation.validTasks;
  const mainWeightById = Object.create(null);
  const subWeightById = Object.create(null);
  const activityWeightById = Object.create(null);
  const activityProgressById = Object.create(null);
  const subProgressById = Object.create(null);
  const basisTotal = mains.reduce(function (sum, item) { return sum + projectWeight(item, false); }, 0);
  if (useManualWeights) assertManualAllocation(mains, function(item) { return projectWeight(item, false); }, 'Project Modules');
  if (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL && mains.length && basisTotal <= 0) throw new Error('Project has no positive total technical Module weight. Assign comparable positive WBS_Weight values before recalculation.');
  mains.forEach(function (main) {
    const mainId = String(main.Main_WBS_ID || '').trim();
    const mainWeight = useManualWeights
      ? Math.max(0, Number(main.WBS_Weight) || 0)
      : (basisTotal > 0 ? projectWeight(main, false) / basisTotal * 100 : 0);
    mainWeightById[mainId] = mainWeight;

    const childSubs = subs.filter(function (sub) { return String(sub.Parent_Main_WBS_ID || '').trim() === mainId; });
    const directTasks = directTasksByMainId[mainId] || [];
    const peers = childSubs.map(function (item) { return { item: item, isActivity: false }; })
      .concat(directTasks.map(function (item) { return { item: item, isActivity: true }; }));
    const peerTotal = peers.reduce(function (sum, peer) {
      return sum + (useManualWeights
        ? Math.max(0, Number(peer.item[peer.isActivity ? 'Activity_Weight' : 'WBS_Weight']) || 0)
        : projectWeight(peer.item, peer.isActivity));
    }, 0);
    if (useManualWeights) assertManualAllocation(peers, function(peer) { return projectWeight(peer.item, peer.isActivity); }, 'Module ' + mainId + ' child WBS/Tasks');
    if (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL && peers.length && peerTotal <= 0) throw new Error('Module ' + mainId + ' has no positive total technical WBS weight. Assign comparable positive sibling weights before recalculation.');
    peers.forEach(function (peer) {
      const rawWeight = useManualWeights
        ? Math.max(0, Number(peer.item[peer.isActivity ? 'Activity_Weight' : 'WBS_Weight']) || 0)
        : projectWeight(peer.item, peer.isActivity);
      const share = useManualWeights
        ? rawWeight / 100
        : (peerTotal > 0 ? rawWeight / peerTotal : 0);
      const assigned = mainWeight * share;
      if (!peer.isActivity) {
        const subId = String(peer.item.Sub_WBS_ID || '').trim();
        subWeightById[subId] = assigned;
        const childTasks = tasksBySubId[subId] || [];
        if (!childTasks.length) {
          const activityProgress = getEffectiveExecutionProgress_(peer.item, 'ACTIVITY', method);
          if (!activityProgress.valid) throw new Error('Activity ' + subId + ' progress is unavailable: ' + activityProgress.reason);
          subProgressById[subId] = activityProgress.progress;
        }
        const taskTotal = childTasks.reduce(function (sum, task) {
          return sum + (useManualWeights
            ? Math.max(0, Number(task.Activity_Weight) || 0)
            : projectWeight(task, true));
        }, 0);
        if (useManualWeights) assertManualAllocation(childTasks, function(task) { return projectWeight(task, true); }, 'Activity ' + subId + ' Tasks');
        if (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL && childTasks.length && taskTotal <= 0) throw new Error('Activity ' + subId + ' has no positive total technical Task weight. Assign comparable positive Activity_Weight values before recalculation.');
        childTasks.forEach(function (task) {
          const taskId = String(task.Activity_ID || '').trim();
          const taskWeight = useManualWeights
            ? Math.max(0, Number(task.Activity_Weight) || 0)
            : projectWeight(task, true);
          const taskShare = useManualWeights
            ? taskWeight / 100
            : (taskTotal > 0 ? taskWeight / taskTotal : 0);
          activityWeightById[taskId] = assigned * taskShare;
          activityProgressById[taskId] = getEffectiveTaskActualProgress_(task, method);
        });
      } else {
        const taskId = String(peer.item.Activity_ID || '').trim();
        activityWeightById[taskId] = assigned;
        activityProgressById[taskId] = getEffectiveTaskActualProgress_(peer.item, method);
      }
    });
  });

  orphanTasks.forEach(function (orphan) {
    const task = tasksInput.find(function (item) { return String(item.Activity_ID || '') === orphan.activityId; });
    if (task) activityProgressById[orphan.activityId] = getEffectiveTaskActualProgress_(task, method);
    activityWeightById[orphan.activityId] = 0;
  });
  return {
    method: method,
    rollupWeightBasis: rollupBasis,
    mainWbs: mains,
    subWbs: subs,
    activities: tasksInput,
    validActivities: validTasks,
    tasksBySubId: tasksBySubId,
    directTasksByMainId: directTasksByMainId,
    orphanTasks: orphanTasks,
    orphanTaskIds: orphanTasks.map(function (item) { return item.activityId; }),
    mainWeightById: mainWeightById,
    subWeightById: subWeightById,
    subProgressById: subProgressById,
    activityWeightById: activityWeightById,
    activityProgressById: activityProgressById
  };
}

/**
 * Shared Task progress projection used by the roll-up engine, Project Overview
 * and Gantt. The persisted Task.Actual_Progress value is never modified here.
 */
function hasApprovedProgressEvidenceForTask_(task) {
  const taskId = String(task && task.Activity_ID || '').trim();
  if (!taskId) return false;
  return (getTableRecords_(DB_CONFIG.TABS.PROGRESS_UPDATES) || []).some(function(log) {
    return String(log.Activity_ID || '').trim() === taskId &&
      String(log.Project_ID || '').trim() === String(task.Project_ID || '').trim() &&
      String(log.Approval_Status || '').trim() === 'Approved' &&
      Boolean(String(log.Evidence_Reference || log.Notes || '').trim()) &&
      Number(log.Reported_Progress_Pct) === 100;
  });
}

function getEffectiveActivityActualProgress_(activity, legacyProgressMethod, hasActiveTasks) {
  let taskBearing = hasActiveTasks;
  if (taskBearing === undefined) {
    const tasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(function(task) {
      return String(task.Sub_WBS_ID || '').trim() === String(activity && activity.Sub_WBS_ID || '').trim() &&
        String(task.Project_ID || '').trim() === String(activity && activity.Project_ID || '').trim() &&
        !isTruthySheetFlag_(task.Is_Archived);
    });
    taskBearing = tasks.length > 0;
  }
  if (taskBearing) return Math.max(0, Math.min(100, Number(activity && activity.Actual_Progress) || 0));
  const result = getEffectiveExecutionProgress_(activity, 'ACTIVITY', legacyProgressMethod);
  if (!result.valid) throw new Error('Activity ' + String(activity && activity.Sub_WBS_ID || '') + ' progress is unavailable: ' + result.reason);
  return result.progress;
}

function getEffectiveTaskActualProgress_(task, method) {
  const explicitMethod = String(task && task.Progress_Measurement_Method || '').trim();
  if (explicitMethod) {
    const evidenceApproved = explicitMethod === 'MILESTONE_BINARY' &&
      Number(task && task.Actual_Progress) === 100 && hasApprovedProgressEvidenceForTask_(task);
    const result = getEffectiveExecutionProgress_(task, 'TASK', method, { evidenceApproved: evidenceApproved });
    if (!result.valid) throw new Error('Task ' + String(task && task.Activity_ID || '') + ' progress is unavailable: ' + result.reason);
    return result.progress;
  }
  const progressMethod = normalizeProgressMethod_(method);
  let actual = Math.max(0, Math.min(100, parseFloat(task && task.Actual_Progress) || 0));
  if (progressMethod === 'Manually Approved WBS Weights') return actual;
  if (progressMethod === 'Quantity-Based Accomplishment') {
    const targetQuantity = parseFloat(task && task.Target_Quantity) || 0;
    const actualQuantity = parseFloat(task && task.Actual_Quantity) || 0;
    if (targetQuantity > 0 && actualQuantity > 0) {
      actual = Math.min(100, Number(((actualQuantity / targetQuantity) * 100).toFixed(2)));
    }
  }
  if (String((task && task.Status) || '').trim() === 'Completed' && actual === 0) actual = 100;
  return actual;
}

function getEffectiveProgressWeightBasis_(item, isActivity, method) {
  const progressMethod = normalizeProgressMethod_(method);
  const weight = parseFloat(item && (isActivity ? item.Activity_Weight : item.WBS_Weight)) || 0;
  if (progressMethod === 'Manually Approved WBS Weights') return Math.max(0, weight);
  if (progressMethod === 'Quantity-Based Accomplishment') {
    const quantity = parseFloat(item && item.Target_Quantity);
    if (!isNaN(quantity) && quantity > 0) return quantity;
  }
  if (progressMethod === 'Duration-Based Weighting') {
    const duration = parseFloat(item && item.Baseline_Duration);
    if (!isNaN(duration) && duration > 0) return duration;
  }
  return weight > 0 ? weight : 1;
}


/**
 * One parent-chain validator for roll-up, Overview and Gantt. A blank
 * Sub_WBS_ID is a valid direct Module->Task link. A nonblank invalid,
 * archived, cross-project or mismatched Activity parent is always an orphan.
 */
function validateTaskParentChain_(projectId, mainRows, subRows, taskRows) {
  const pid = String(projectId || '').trim();
  const activeMainRows = (mainRows || []).filter(function(main) {
    return String(main.Project_ID || '').trim() === pid &&
      !isTruthySheetFlag_(main.Is_Archived);
  });
  const activeMainById = Object.create(null);
  activeMainRows.forEach(function(main) {
    const id = String(main.Main_WBS_ID || '').trim();
    if (id) activeMainById[id] = main;
  });
  const activeSubRows = (subRows || []).filter(function(sub) {
    const parentId = String(sub.Parent_Main_WBS_ID || '').trim();
    return String(sub.Project_ID || '').trim() === pid &&
      !isTruthySheetFlag_(sub.Is_Archived) &&
      Boolean(activeMainById[parentId]);
  });
  const activeSubById = Object.create(null);
  activeSubRows.forEach(function(sub) {
    const id = String(sub.Sub_WBS_ID || '').trim();
    if (id) activeSubById[id] = sub;
  });
  const activeTasks = (taskRows || []).filter(function(task) {
    return String(task.Project_ID || '').trim() === pid &&
      !isTruthySheetFlag_(task.Is_Archived);
  });
  const validTasks = [];
  const orphanTasks = [];
  const orphanTaskIds = [];
  const tasksBySubId = Object.create(null);
  const directTasksByMainId = Object.create(null);
  activeTasks.forEach(function(task) {
    const mainId = String(task.Main_WBS_ID || '').trim();
    const subId = String(task.Sub_WBS_ID || '').trim();
    if (!mainId || !activeMainById[mainId]) {
      orphanTasks.push(Object.assign({}, task, { Orphan_Reason: 'MISSING_OR_INACTIVE_MAIN_WBS' }));
      orphanTaskIds.push(String(task.Activity_ID || ''));
      return;
    }
    if (!subId) {
      validTasks.push(task);
      if (!directTasksByMainId[mainId]) directTasksByMainId[mainId] = [];
      directTasksByMainId[mainId].push(task);
      return;
    }
    const sub = activeSubById[subId];
    if (!sub || String(sub.Project_ID || '').trim() !== pid ||
        String(sub.Parent_Main_WBS_ID || '').trim() !== mainId) {
      orphanTasks.push(Object.assign({}, task, { Orphan_Reason: 'MISSING_INACTIVE_OR_MISMATCHED_SUB_WBS' }));
      orphanTaskIds.push(String(task.Activity_ID || ''));
      return;
    }
    validTasks.push(task);
    if (!tasksBySubId[subId]) tasksBySubId[subId] = [];
    tasksBySubId[subId].push(task);
  });
  return {
    activeMainRows: activeMainRows,
    activeSubRows: activeSubRows,
    activeMainById: activeMainById,
    activeSubById: activeSubById,
    validTasks: validTasks,
    orphanTasks: orphanTasks,
    orphanTaskIds: orphanTaskIds,
    tasksBySubId: tasksBySubId,
    directTasksByMainId: directTasksByMainId
  };
}

function recalculateProjectProgressEngine_(projectId) {
  const pid = String(projectId).trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found: ' + pid);

  // Preserve the project's existing Progress_Method setting and behavior.
  // The roll-up hierarchy is two-tier: Main WBS -> Sub WBS -> Activities,
  // with direct activities also allowed under Main WBS.
  const method = normalizeProgressMethod_(project.Progress_Method);
  const rollupBasis = getProjectRollupWeightBasis_(project);
  const useManualWeights = rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL || (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && method === 'Manually Approved WBS Weights');
  const weightMethod = method;
  const getProjectWeight = (item, isActivity) => getProjectRollupWeight_(item, isActivity, rollupBasis, weightMethod);

  const parentValidation = validateTaskParentChain_(
    pid,
    getTableRecords_(DB_CONFIG.TABS.MAIN_WBS),
    getTableRecords_(DB_CONFIG.TABS.SUB_WBS),
    getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
  );
  const mainWbsList = parentValidation.activeMainRows;
  const subWbsList = parentValidation.activeSubRows;
  const activeMainById = parentValidation.activeMainById;
  const activeSubsById = parentValidation.activeSubById;
  const activities = parentValidation.validTasks;
  const tasksBySubId = parentValidation.tasksBySubId;
  const directTasksByMainId = parentValidation.directTasksByMainId;
  const orphanTaskIds = parentValidation.orphanTaskIds;
  // Manual allocation method follows the BSCS workbook: child weights are
  // percentages of their immediate parent and must total exactly 100%.
  if (useManualWeights) {
    const pct = v => Math.max(0, Math.min(100, Number(v) || 0));
    const weight = (item, field) => Number(item[field] || 0);
    const assert100 = (items, field, label, required) => {
      if (!items.length) return;
      const total = items.reduce((sum, item) => sum + weight(item, field), 0);
      if (items.some(item => item[field] === null || item[field] === undefined || String(item[field]).trim() === '' || !Number.isFinite(Number(item[field])) || Number(item[field]) < 0 || Number(item[field]) > 100)) {
        throw new Error(label + ': weights must be numeric values between 0 and 100%.');
      }
      if (required && Math.abs(total - 100) > 0.01) {
        throw new Error(label + ': manually assigned sibling weights total ' + total.toFixed(2) + '%. They must total exactly 100%. No automatic normalization was applied.');
      }
    };
    assert100(mainWbsList, 'WBS_Weight', 'Module allocation', true);
    mainWbsList.forEach(main => {
      const mid = String(main.Main_WBS_ID || '').trim();
      const childSubs = subWbsList.filter(sub => String(sub.Parent_Main_WBS_ID || '').trim() === mid);
      const directActs = (directTasksByMainId[mid] || []);
      directActs.forEach(a => { if (a.Activity_Weight === null || a.Activity_Weight === undefined || String(a.Activity_Weight).trim() === '' || !Number.isFinite(Number(a.Activity_Weight)) || Number(a.Activity_Weight) < 0 || Number(a.Activity_Weight) > 100) throw new Error('Activity ' + a.Activity_ID + ': weight must be a numeric value between 0 and 100%.'); });
      // Direct activities use Activity_Weight, Sub WBS uses WBS_Weight.
      childSubs.forEach(sub => {
        const sw = Number(sub.WBS_Weight);
        if (sub.WBS_Weight === null || sub.WBS_Weight === undefined || String(sub.WBS_Weight).trim() === '' || !Number.isFinite(sw) || sw < 0 || sw > 100) throw new Error('Activity ' + sub.Sub_WBS_ID + ': weight must be a numeric value between 0 and 100%.');
      });
      const directTotal = directActs.reduce((sum, a) => sum + weight(a, 'Activity_Weight'), 0);
      const subTotal = childSubs.reduce((sum, sub) => sum + weight(sub, 'WBS_Weight'), 0);
      if (directActs.length + childSubs.length && Math.abs(directTotal + subTotal - 100) > 0.01) {
        throw new Error('Children of Module ' + mid + ': direct Task and Activity weights total ' + (directTotal + subTotal).toFixed(2) + '%. They must total exactly 100%.');
      }
      childSubs.forEach(sub => {
        const acts = (tasksBySubId[String(sub.Sub_WBS_ID || '').trim()] || []);
        assert100(acts, 'Activity_Weight', 'Tasks under Activity ' + sub.Sub_WBS_ID, true);
      });
    });

    const weightedChildren = (items, field) => items.reduce((sum, item) => {
      const earnedPct = field === 'Actual_Progress' ? getEffectiveTaskActualProgress_(item, method) : pct(item[field]);
      return sum + weight(item, 'Activity_Weight') * earnedPct / 100;
    }, 0);
    const subUpdates = [];
    subWbsList.forEach(sub => {
      const childActs = (tasksBySubId[String(sub.Sub_WBS_ID || '').trim()] || []);
      if (!childActs.length) return;
      const actual = weightedChildren(childActs, 'Actual_Progress');
      const planned = weightedChildren(childActs, 'Planned_Progress');
      sub.Actual_Progress = Number(actual.toFixed(2));
      sub.Planned_Progress = Number(planned.toFixed(2));
      sub.Status = deriveWbsRollupStatus_(childActs, sub.Status);
      subUpdates.push({ id: sub.Sub_WBS_ID, updates: { Actual_Progress: sub.Actual_Progress, Planned_Progress: sub.Planned_Progress, Status: sub.Status } });
    });
    batchUpdateRecordsById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subUpdates);

    const mainUpdates = [];
    mainWbsList.forEach(main => {
      const mid = String(main.Main_WBS_ID || '').trim();
      const childSubs = subWbsList.filter(sub => String(sub.Parent_Main_WBS_ID || '').trim() === mid);
      const directActs = (directTasksByMainId[mid] || []);
      const hasChildren = childSubs.length + directActs.length > 0;
      const childlessActual = hasChildren ? null : getEffectiveExecutionProgress_(main, 'MODULE', method);
      if (!hasChildren && (!childlessActual || !childlessActual.valid)) throw new Error('Module ' + mid + ' progress is unavailable: ' + (childlessActual && childlessActual.reason || 'invalid measurement method'));
      const earned = hasChildren
        ? childSubs.reduce((sum, sub) => sum + weight(sub, 'WBS_Weight') * getEffectiveActivityActualProgress_(sub, method, Boolean((tasksBySubId[String(sub.Sub_WBS_ID || '').trim()] || []).length)) / 100, 0)
          + directActs.reduce((sum, a) => sum + weight(a, 'Activity_Weight') * getEffectiveTaskActualProgress_(a, method) / 100, 0)
        : weight(main, 'WBS_Weight') * childlessActual.progress / 100;
      const planned = hasChildren
        ? childSubs.reduce((sum, sub) => sum + weight(sub, 'WBS_Weight') * pct(sub.Planned_Progress) / 100, 0)
          + directActs.reduce((sum, a) => sum + weight(a, 'Activity_Weight') * pct(a.Planned_Progress) / 100, 0)
        : weight(main, 'WBS_Weight') * pct(main.Planned_Progress) / 100;
      main.Actual_Progress = Number((hasChildren ? earned : childlessActual.progress).toFixed(2));
      main.Planned_Progress = Number((hasChildren ? planned : pct(main.Planned_Progress)).toFixed(2));
      main.Status = hasChildren ? deriveWbsRollupStatus_(childSubs.concat(directActs), main.Status) : (main.Status || 'Not Started');
      mainUpdates.push({ id: main.Main_WBS_ID, updates: { Actual_Progress: main.Actual_Progress, Planned_Progress: main.Planned_Progress, Status: main.Status } });
    });
    batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainUpdates);

    const overallEarned = mainWbsList.reduce((sum, main) => sum + weight(main, 'WBS_Weight') * pct(main.Actual_Progress) / 100, 0);
    const overallPlanned = mainWbsList.reduce((sum, main) => sum + weight(main, 'WBS_Weight') * pct(main.Planned_Progress) / 100, 0);
    const overallProgress = overallEarned; // With 100% project-level allocation, this equals the weighted roll-up.
    updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
      Overall_Planned_Progress: Number(overallPlanned.toFixed(2)),
      Overall_Actual_Progress: Number(overallProgress.toFixed(2)),
      Updated_At: getNowTimestamp_()
    });
    return { projectId: pid, method: method, overallPlanned: Number(overallPlanned.toFixed(2)),
      overallActual: Number(overallProgress.toFixed(2)), overallEarnedWeight: Number(overallEarned.toFixed(2)),
      mainUpdated: mainUpdates.length, subUpdated: subUpdates.length, subSubUpdated: 0, orphanTaskCount: orphanTaskIds.length, orphanTaskIds: orphanTaskIds };
  }

  // Keep the existing Progress_Method weight basis unchanged for all other methods.
  const getItemWeight = (item, isActivity) => getProjectWeight(item, isActivity);

const computeWeightedAvg = (items, isActivity) => {
    if (!items || !items.length) return null;
    let weightSum = 0;
    let plannedWeighted = 0;
    let actualWeighted = 0;

    items.forEach(it => {
      const w = getItemWeight(it, isActivity);
      const pPct = Math.min(100, Math.max(0, parseFloat(it.Planned_Progress) || 0));
      const aPct = isActivity
        ? getEffectiveTaskActualProgress_(it, method)
        : Math.min(100, Math.max(0, parseFloat(it.Actual_Progress) || 0));

      weightSum += w;
      plannedWeighted += pPct * w;
      actualWeighted += aPct * w;
    });

    if (weightSum <= 0) {
      if (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL && items.length) throw new Error('Technical WBS weight denominator is zero. Assign at least one positive comparable sibling weight.');
      return { planned: 0, actual: 0 };
    }
    return {
      planned: Number((plannedWeighted / weightSum).toFixed(2)),
      actual: Number((actualWeighted / weightSum).toFixed(2))
    };
  };

  // 1. Activities -> Sub WBS.
  const subUpdates = [];
  subWbsList.forEach(sub => {
    const sid = String(sub.Sub_WBS_ID || '').trim();
    const childActs = (tasksBySubId[sid] || []);
    const roll = computeWeightedAvg(childActs, true);
    if (roll) {
      sub.Planned_Progress = roll.planned;
      sub.Actual_Progress = roll.actual;
      subUpdates.push({
        id: sub.Sub_WBS_ID,
        updates: { Planned_Progress: roll.planned, Actual_Progress: roll.actual, Status: (sub.Status = deriveWbsRollupStatus_(childActs, sub.Status)) }
      });
    }
  });
  batchUpdateRecordsById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subUpdates);

  // 2. Sub WBS + direct Main WBS activities -> Main WBS.
  const mainUpdates = [];
  mainWbsList.forEach(main => {
    const mid = String(main.Main_WBS_ID || '').trim();
    const childSubs = subWbsList.filter(s => String(s.Parent_Main_WBS_ID || '').trim() === mid);
    const directActs = (directTasksByMainId[mid] || []);

    const combined = [
      ...childSubs.map(s => ({
        Planned_Progress: s.Planned_Progress,
        Actual_Progress: getEffectiveActivityActualProgress_(s, method, Boolean((tasksBySubId[String(s.Sub_WBS_ID || '').trim()] || []).length)),
        WBS_Weight: s.WBS_Weight,
        Baseline_Duration: s.Baseline_Duration,
        Status: s.Status
      })),
      ...directActs.map(a => ({
        Planned_Progress: a.Planned_Progress,
        Actual_Progress: getEffectiveTaskActualProgress_(a, method),
        WBS_Weight: a.Activity_Weight,
        Baseline_Duration: a.Baseline_Duration,
        Status: a.Status
      }))
    ];

    const roll = computeWeightedAvg(combined, false);
    if (roll) {
      main.Planned_Progress = roll.planned;
      main.Actual_Progress = roll.actual;
      mainUpdates.push({
        id: main.Main_WBS_ID,
        updates: { Planned_Progress: roll.planned, Actual_Progress: roll.actual, Status: (main.Status = deriveWbsRollupStatus_(childSubs.concat(directActs), main.Status)) }
      });
    } else {
      const ownProgress = getEffectiveExecutionProgress_(main, 'MODULE', method);
      if (!ownProgress.valid) throw new Error('Module ' + mid + ' progress is unavailable: ' + ownProgress.reason);
      main.Planned_Progress = Number(Math.min(100, Math.max(0, Number(main.Planned_Progress) || 0)).toFixed(2));
      main.Actual_Progress = Number(ownProgress.progress.toFixed(2));
      main.Status = main.Status || 'Not Started';
      mainUpdates.push({ id: main.Main_WBS_ID,
        updates: { Planned_Progress: main.Planned_Progress, Actual_Progress: main.Actual_Progress, Status: main.Status } });
    }
  });
  batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainUpdates);

  // 3. Main WBS -> Project, using the same configured Progress_Method.
  let projRoll = computeWeightedAvg(mainWbsList, false);
  const finalPlanned = projRoll ? projRoll.planned : 0;
  const finalActual = projRoll ? projRoll.actual : 0;

  updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
    Overall_Planned_Progress: finalPlanned,
    Overall_Actual_Progress: finalActual,
    Updated_At: getNowTimestamp_()
  });

  return {
    projectId: pid,
    method: method,
    rollupWeightBasis: rollupBasis,
    overallPlanned: finalPlanned,
    overallActual: finalActual,
    mainUpdated: mainUpdates.length,
    subUpdated: subUpdates.length,
    subSubUpdated: 0,
    orphanTaskCount: orphanTaskIds.length,
    orphanTaskIds: orphanTaskIds
  };
}

/**
 * Additive, repeatable schema migration for the RBAC and three-level WBS
 * enhancement. Run manually from the Apps Script editor after reviewing the
 * backup copy created by this function. Existing headers and records are kept.
 */
function buildLegacyDependencyReview_(activityRows, dependencyRows) {
  const tasks = activityRows || [];
  const dependencies = dependencyRows || [];
  const taskById = Object.create(null);
  tasks.forEach(function (task) { taskById[String(task.Activity_ID || '').trim()] = task; });
  const pending = [];
  const conflicts = [];
  const aligned = [];
  tasks.forEach(function (task) {
    const taskId = String(task.Activity_ID || '').trim();
    const legacyPredecessorId = String(task.Predecessor_ID || '').trim();
    if (!legacyPredecessorId) return;
    const activeEdges = dependencies.filter(function (edge) {
      const active = edge.Is_Active === undefined || edge.Is_Active === '' || isTruthySheetFlag_(edge.Is_Active);
      return active && String(edge.Project_ID || '').trim() === String(task.Project_ID || '').trim() &&
        String(edge.Successor_ID || '').trim() === taskId;
    });
    if (!activeEdges.length) {
      pending.push({ Task_ID: taskId, Legacy_Predecessor_ID: legacyPredecessorId, Reason: 'LEGACY_MIRROR_WITHOUT_NORMALIZED_EDGE' });
    } else if (activeEdges.length > 1) {
      conflicts.push({ Task_ID: taskId, Legacy_Predecessor_ID: legacyPredecessorId,
        Dependency_IDs: activeEdges.map(function (edge) { return String(edge.Dependency_ID || ''); }),
        Reason: 'MULTIPLE_ACTIVE_RELATIONS' });
    } else if (String(activeEdges[0].Predecessor_ID || '').trim() !== legacyPredecessorId) {
      conflicts.push({ Task_ID: taskId, Legacy_Predecessor_ID: legacyPredecessorId,
        Normalized_Predecessor_ID: String(activeEdges[0].Predecessor_ID || '').trim(),
        Dependency_ID: String(activeEdges[0].Dependency_ID || ''), Reason: 'TASK_MIRROR_MISMATCH' });
    } else {
      aligned.push(taskId);
    }
  });
  dependencies.forEach(function (edge) {
    const active = edge.Is_Active === undefined || edge.Is_Active === '' || isTruthySheetFlag_(edge.Is_Active);
    if (!active) return;
    const predecessorId = String(edge.Predecessor_ID || '').trim();
    const successorId = String(edge.Successor_ID || '').trim();
    const predecessor = taskById[predecessorId];
    const successor = taskById[successorId];
    if (!predecessor || !successor ||
        String(predecessor.Project_ID || '').trim() !== String(edge.Project_ID || '').trim() ||
        String(successor.Project_ID || '').trim() !== String(edge.Project_ID || '').trim() ||
        predecessorId === successorId) {
      conflicts.push({ Task_ID: successorId, Predecessor_ID: predecessorId,
        Dependency_ID: String(edge.Dependency_ID || ''), Reason: 'INVALID_ORPHAN_OR_CROSS_PROJECT_EDGE' });
    }
  });
  return { pendingReview: pending, conflicts: conflicts, alignedTaskIds: aligned,
    pendingCount: pending.length, conflictCount: conflicts.length, alignedCount: aligned.length };
}

function runPMSecurityMigration_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    const backupName = ss.getName() + '_PRE_RBAC_MIGRATION_' + stamp;
    const backupFile = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy(backupName);
    const report = { backupName: backupName, backupId: backupFile.getId(), createdSheets: [], addedColumns: {}, permissionSeed: '', trustedAdminAllowlistSeeded: false, legacyDependenciesMigrated: 0, legacyDependenciesPendingReview: 0, legacyDependencyConflicts: 0 };
    const requiredExistingTabs = [DB_CONFIG.TABS.PROJECTS, DB_CONFIG.TABS.USERS, DB_CONFIG.TABS.MAIN_WBS, DB_CONFIG.TABS.SUB_WBS, DB_CONFIG.TABS.ACTIVITIES, DB_CONFIG.TABS.DEPENDENCIES, DB_CONFIG.TABS.PROGRESS_UPDATES, DB_CONFIG.TABS.WEEKLY_REPORTS];
    const missingExistingTabs = requiredExistingTabs.filter(function (name) { return !ss.getSheetByName(name); });
    if (missingExistingTabs.length) throw new Error('Migration preflight failed. Required existing sheets are missing: ' + missingExistingTabs.join(', ') + '. No schema changes were applied.');
    const scriptProps = PropertiesService.getScriptProperties();
    if (!scriptProps.getProperty('PM_ADMIN_EMAILS')) {
      // Never bootstrap trusted administrator identity from editable sheet data.
      // A project maintainer must explicitly establish the allowlist from the
      // Apps Script editor using setPMSuperAdminEmails_([...]).
      report.trustedAdminAllowlistSeeded = false;
      report.trustedAdminWarning = "Trusted administrator allowlist is not configured. Before deployment, run setPMSuperAdminEmails_([\'authorized-admin@yourcompany.com\']) from the Apps Script editor as the trusted project maintainer. Database Role_Name values are not accepted as proof of administrator identity.";
    } else {
      report.trustedAdminAllowlistConfigured = true;
    }

    const ensureSheetAndHeaders = function (sheetName, headers, createIfMissing) {
      let sh = ss.getSheetByName(sheetName);
      if (!sh) {
        if (!createIfMissing) throw new Error('Required existing sheet not found: ' + sheetName);
        sh = ss.insertSheet(sheetName);
        report.createdSheets.push(sheetName);
      }
      const lastCol = Math.max(sh.getLastColumn(), 1);
      let current = sh.getLastRow() > 0 ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (v) { return String(v || '').trim(); }) : [];
      if (!current.some(Boolean)) {
        sh.getRange(1, 1, 1, headers.length).setValues([headers]);
        report.addedColumns[sheetName] = headers.slice();
        return;
      }
      const missing = headers.filter(function (h) { return current.indexOf(h) === -1; });
      if (missing.length) {
        sh.insertColumnsAfter(current.length, missing.length);
        sh.getRange(1, current.length + 1, 1, missing.length).setValues([missing]);
        report.addedColumns[sheetName] = missing;
      } else {
        report.addedColumns[sheetName] = [];
      }
    };

    ensureSheetAndHeaders(DB_CONFIG.TABS.PROJECTS, ['WBS_Hierarchy_Depth'], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.ROLE_PERMISSIONS, [
      'Permission_ID', 'Role_Name', 'Module_Name', 'Can_View', 'Can_Create',
      'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.USERS, [
      'User_ID', 'Email', 'Full_Name', 'Role_Name', 'Department', 'Position',
      'Assigned_Project_IDs', 'Is_Active', 'Created_At', 'Updated_At'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, [
      'Assignment_ID', 'User_ID', 'User_Email', 'Project_ID', 'Project_Role',
      'Assigned_Role', 'Assignment_Status', 'Is_Active', 'Assigned_By',
      'Assigned_At', 'Assignment_Date', 'Last_Updated'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.ROLE_PERMISSIONS, [
      'Permission_ID', 'Role_Name', 'Module_Name', 'Can_View', 'Can_Create',
      'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.MAIN_WBS, [
      'WBS_Code', 'WBS_Level', 'WBS_Type', 'Sequence', 'Parent_WBS_ID',
      'Description', 'Created_By', 'Created_Date', 'Updated_By', 'Updated_Date'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.SUB_WBS, [
      'WBS_Code', 'WBS_Level', 'WBS_Type', 'Sequence', 'Parent_WBS_ID',
      'Description', 'Created_By', 'Created_Date', 'Updated_By', 'Updated_Date'
    ], false);
    // Fixed two-tier WBS: do not create a third WBS level.
    // Keep existing legacy Activity columns untouched for backward compatibility.
    ensureSheetAndHeaders(DB_CONFIG.TABS.ACTIVITIES, [
      'Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days', 'Created_By_Email', 'Updated_By_Email'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.DEPENDENCIES, [
      'Is_Active', 'Created_By', 'Created_At', 'Updated_By', 'Updated_At'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROGRESS_UPDATES, [
      'Submitted_By_Email'
    ], false);
    // WP-SI03 schema-v3 additive progress measurement contract.
    // WP-SI05 schema-v4 Weekly Report retention metadata is appended below.
    // These fields are appended; existing column order and values are preserved.
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROJECTS, ['Rollup_Weight_Basis'], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.SUB_WBS, [
      'Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.ACTIVITIES, ['Progress_Measurement_Method'], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROGRESS_UPDATES, ['Evidence_Reference'], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.WEEKLY_REPORTS, [
      'Project_Status', 'Key_Accomplishments', 'Activities_Completed',
      'Planned_Activities', 'Major_Concerns', 'Risks_and_Issues',
      'Management_Attention_Required', 'Submitted_By', 'Submission_Date',
      'Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID'
    ], false);

    // Backfill only blank metadata fields. Existing populated values are preserved.
    const fillBlankFields = function (sheetName, keyField, row, values) {
      const patch = {};
      Object.keys(values || {}).forEach(function (field) {
        const current = row[field];
        if (current === undefined || current === null || current === '') {
          const value = values[field];
          if (value !== undefined && value !== null && value !== '') patch[field] = value;
        }
      });
      if (Object.keys(patch).length && row[keyField] !== undefined && row[keyField] !== '') {
        updateRecordById_(sheetName, keyField, row[keyField], patch);
      }
    };

    const projectRows = getTableRecords_(DB_CONFIG.TABS.PROJECTS) || [];
    projectRows.forEach(function (r) {
      fillBlankFields(DB_CONFIG.TABS.PROJECTS, 'Project_ID', r, { WBS_Hierarchy_Depth: 2 });
    });

    const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || [];
    mainRows.forEach(function (r) {
      fillBlankFields(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', r, {
        WBS_Code: r.Main_WBS_ID, WBS_Level: 1, WBS_Type: 'Main WBS',
        Sequence: Math.max(0, Number(r._rowIndex || 2) - 2), Description: r.Module_Description || r.Remarks || ''
      });
    });

    const subRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || [];
    subRows.forEach(function (r) {
      fillBlankFields(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', r, {
        WBS_Code: r.Sub_WBS_ID, WBS_Level: 2, WBS_Type: 'Sub WBS',
        Sequence: Math.max(0, Number(r._rowIndex || 2) - 2),
        Parent_WBS_ID: r.Parent_Main_WBS_ID, Description: r.Task_Description || ''
      });
    });

    const usersByEmail = {};
    const usersForAssignments = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
    usersForAssignments.forEach(function (u) {
      if (u.Email) usersByEmail[String(u.Email).trim().toLowerCase()] = u;
    });

    // Backfill legacy Assigned_Project_IDs only if a user has no active
    // normalized assignments. Re-running migration will not duplicate rows.
    const projectIdsKnown = {};
    projectRows.forEach(function (p) { if (p.Project_ID) projectIdsKnown[String(p.Project_ID).trim()] = true; });
    const currentAssignments = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
    usersForAssignments.forEach(function (u) {
      const uid = String(u.User_ID || '').trim();
      const email = String(u.Email || '').trim().toLowerCase();
      const hasActiveAssignment = currentAssignments.some(function (a) {
        const matches = (uid && String(a.User_ID || '').trim() === uid) ||
          (email && String(a.User_Email || '').trim().toLowerCase() === email);
        return matches && isProjectAssignmentActive_(a);
      });
      if (hasActiveAssignment) return;
      let legacyIds = u.Assigned_Project_IDs || '';
      let parsed = [];
      if (Array.isArray(legacyIds)) parsed = legacyIds;
      else {
        const raw = String(legacyIds || '').trim();
        if (raw) {
          try {
            const json = JSON.parse(raw);
            parsed = Array.isArray(json) ? json : raw.split(/[;,\n]/);
          } catch (e) { parsed = raw.split(/[;,\n]/); }
        }
      }
      parsed.map(function (x) { return String(x || '').trim(); })
        .filter(function (pid, i, all) { return pid && projectIdsKnown[pid] && all.indexOf(pid) === i; })
        .forEach(function (pid) {
          insertRecord_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, {
            Assignment_ID: generateNextId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', 'ASG', 4),
            User_ID: uid, User_Email: email, Project_ID: pid,
            Project_Role: normalizeRoleName_(u.Role_Name || u.Role_ID),
            Assigned_Role: normalizeRoleName_(u.Role_Name || u.Role_ID),
            Assignment_Status: 'Active', Is_Active: 'TRUE', Assigned_By: 'Migration',
            Assigned_At: getNowTimestamp_(), Assignment_Date: getNowTimestamp_(), Last_Updated: getNowTimestamp_()
          });
          report.legacyAssignmentsMigrated = (report.legacyAssignmentsMigrated || 0) + 1;
        });
    });

    (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).forEach(function (a) {
      const u = usersByEmail[String(a.User_Email || '').trim().toLowerCase()] || {};
      const active = isProjectAssignmentActive_(a);
      fillBlankFields(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', a, {
        User_ID: u.User_ID || '', Assigned_Role: a.Project_Role || u.Role_Name || '',
        Assignment_Status: active ? 'Active' : 'Inactive',
        Assignment_Date: a.Assigned_At || '', Last_Updated: a.Assigned_At || ''
      });
    });

    (getTableRecords_(DB_CONFIG.TABS.PROGRESS_UPDATES) || []).forEach(function (r) {
      const match = String(r.Submitted_By || '').match(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
      fillBlankFields(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', r, { Submitted_By_Email: match ? match[1].toLowerCase() : '' });
    });

    // Read-only reconciliation only. Do not create normalized dependency rows
    // from legacy Task.Predecessor_ID mirrors without explicit review/approval.
    const dependencyRows = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
    const activityRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || [];
    const dependencyReview = buildLegacyDependencyReview_(activityRows, dependencyRows);
    report.legacyDependenciesMigrated = 0;
    report.legacyDependenciesPendingReview = dependencyReview.pendingCount;
    report.legacyDependencyConflicts = dependencyReview.conflictCount;
    report.legacyDependencyReview = dependencyReview;

    // Weekly Report historical aliases are read through normalizeWeeklyReportRecord_.
    // Do not bulk backfill canonical or legacy narrative columns from this migration.
    const weeklyRowsForReview = getTableRecords_(DB_CONFIG.TABS.WEEKLY_REPORTS) || [];
    report.weeklyReportAliasRowsForReview = weeklyRowsForReview.filter(function (row) {
      return (!String(row.Ongoing_Activities || '').trim() && String(row.Activities_Completed || '').trim()) ||
        (!String(row.Pending_Activities || '').trim() && String(row.Pending_Tasks || '').trim()) ||
        (!String(row.Management_Attention_Required || '').trim() &&
          (String(row.Management_Support_Required || '').trim() || String(row.Management_Support_Needed || '').trim()));
    }).length;

    if (typeof seedDefaultPermissions_ === 'function') {
      report.permissionSeed = seedDefaultPermissions_();
    }
    SpreadsheetApp.flush();
    report.success = true;
    report.message = 'Migration completed. No existing rows were deleted or overwritten.';
    Logger.log(JSON.stringify(report));
    return report;
  } catch (err) {
    Logger.log('PM migration failed: ' + err.message);
    throw new Error('PM migration failed. No rollback was automatically attempted; inspect the backup copy and execution log. Details: ' + err.message);
  } finally {
    lock.releaseLock();
  }
}
