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
    MAIN_WBS: 'Main_WBS',
    ACTIVITIES: 'Activities_Schedule',
    SUB_ACTIVITIES: 'Sub_Activities',
    TASKS: 'Tasks',
    DEPENDENCIES: 'Schedule_Dependencies',
    BASELINES: 'Project_Baselines',
    PROJECT_CALENDARS: 'Project_Calendars',
    PROJECT_CALENDAR_ASSIGNMENTS: 'Project_Calendar_Assignments',
    CHANGE_REQUESTS: 'Change_Requests',
    CHANGE_APPROVALS: 'Change_Approvals',
    UNIFIED_ACTIONS: 'Unified_Actions',
    MEETINGS: 'Meetings',
    DOCUMENT_REGISTER: 'Document_Register',
    QUALITY_INSPECTIONS: 'Quality_Inspections',
    QUALITY_NCR: 'Quality_NCR',
    QUALITY_ACTIONS: 'Quality_Actions',
    QUALITY_ACCEPTANCE: 'Quality_Acceptance',
    EVM_COST_BASELINES: 'EVM_Cost_Baselines',
    EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence',
    EVM_ACTUAL_COSTS: 'EVM_Actual_Costs',
    EVM_PERIOD_SNAPSHOTS: 'EVM_Period_Snapshots',
    EVM_PERIOD_CONTROLS: 'EVM_Period_Controls',
    CHANGE_SET_JOURNAL: 'Change_Set_Journal',
    API_REQUEST_LEDGER: 'API_Request_Ledger',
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
 * Resolve the explicitly configured PM database.
 *
 * The WebApp retains the original USER_ACCESSING execution model. Therefore
 * SpreadsheetApp.openById runs under the accessing Google user's identity and
 * that user must have Editor access to the configured spreadsheet and grant
 * the Apps Script scopes required by the application.
 *
 * PM_DATABASE_BINDING_OWNER_EMAIL is intentionally not an access gate here:
 * owner-only setup, schema-audit, and first-Administrator operations enforce
 * their own owner checks at their entry points.
 */
function getMasterSpreadsheet_() {
  const properties = PropertiesService.getScriptProperties();
  const configuredId = String(properties.getProperty('PM_DATABASE_SPREADSHEET_ID') || '').trim();

  // A configured target always takes precedence. Never fall back to another
  // spreadsheet if the ID is invalid or the accessing user cannot open it.
  if (configuredId) {
    if (!/^[A-Za-z0-9_-]{20,}$/.test(configuredId)) {
      throw new Error('PM_DATABASE_SPREADSHEET_ID is invalid. Database access was blocked.');
    }

    let database;
    try {
      // Under USER_ACCESSING this call uses the current WebApp visitor's Google authorization.
      database = SpreadsheetApp.openById(configuredId);
    } catch (error) {
      throw new Error(
        'The configured PM_DATABASE_SPREADSHEET_ID could not be opened by the current Apps Script user. ' +
        'Confirm that this Google account has Editor access to the TEST database and has authorized the required Google services.'
      );
    }
    if (!database || typeof database.getId !== 'function' || String(database.getId()) !== configuredId) {
      throw new Error('Database binding identity mismatch. No fallback database was selected.');
    }
    return database;
  }

  // The active-container fallback is for editor, menu, sidebar, and trigger
  // contexts only. Apps Script does not expose the active spreadsheet to WebApps.
  const activeSpreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!activeSpreadsheet) {
    throw new Error(
      'No PM_DATABASE_SPREADSHEET_ID is configured and no active container spreadsheet is available. ' +
      'Configure the explicit TEST database spreadsheet ID before using the Web App.'
    );
  }
  return activeSpreadsheet;
}

function getMasterSpreadsheetId_() {
  return getMasterSpreadsheet_().getId();
}

// Legacy/optional tabs are read only when they already exist. This keeps
// compatibility with historical data without making retired sheets migration prerequisites.
function getOptionalTableRecords_(tabName) {
  const spreadsheet = getMasterSpreadsheet_();
  if (!spreadsheet.getSheetByName(tabName)) return [];
  return getTableRecords_(tabName) || [];
}

function findOptionalRecordRowById_(tabName, keyField, recordId) {
  if (recordId == null || String(recordId).trim() === '') return null;
  const spreadsheet = getMasterSpreadsheet_();
  if (!spreadsheet.getSheetByName(tabName)) return null;
  return findRecordRowById_(tabName, keyField, recordId);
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

function formatDatabaseCellValue_(value, header, spreadsheetTimeZone) {
  if (!(value instanceof Date)) return value;
  // Google Sheets stores Date values as instants but interprets entered
  // date/time strings in the spreadsheet timezone. Read them back in that
  // same timezone (not merely the Apps Script project timezone) so timestamp
  // after-images remain stable even when the two timezone settings differ.
  const normalizedHeader = String(header || '').trim();
  const isTimestampColumn = /(?:_At|_Updated|_Timestamp|_Until|_Time)$/i.test(normalizedHeader) ||
    normalizedHeader === 'Assignment_Date';
  const timeZone = String(spreadsheetTimeZone || '').trim() || Session.getScriptTimeZone();
  return Utilities.formatDate(value, timeZone,
    isTimestampColumn ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd');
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
  const spreadsheetTimeZone = ss.getSpreadsheetTimeZone();
  const headers = values[0].map(h => String(h).trim());
  const records = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (row.every(cell => cell === '' || cell === null)) continue;

    const obj = { _rowIndex: r + 1 };
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      const val = formatDatabaseCellValue_(row[c], header, spreadsheetTimeZone);
      obj[header] = val;
      // Keep the Users API's canonical field contract when an older sheet has
      // a casing-only variant such as Is_active. Preserve the physical key too.
      if (tabName === DB_CONFIG.TABS.USERS && header.toLowerCase() === 'is_active') {
        if (Object.prototype.hasOwnProperty.call(obj, 'Is_Active') && header !== 'Is_Active') {
          throw new Error('Users sheet contains ambiguous Is_Active columns.');
        }
        obj.Is_Active = val;
      }
    }
    records.push(obj);
  }
  return records;
}

function normalizeProjectCalendarDefinition_(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Calendar definition must be an object.');
  const calendarId = String(value.calendarId || '').trim();
  const version = Number(value.version);
  const timeZone = String(value.timeZone || '').trim();
  if (!calendarId || !Number.isInteger(version) || version < 1) throw new Error('Calendar identity and positive version are required.');
  if (!timeZone) throw new Error('Calendar IANA timezone is required.');
  try { Utilities.formatDate(new Date(0), timeZone, 'yyyy-MM-dd'); }
  catch (error) { throw new Error('Calendar timezone is invalid: ' + timeZone); }
  if (!Array.isArray(value.workingDays) || !value.workingDays.length) throw new Error('Calendar workingDays must be a non-empty weekday array.');
  const workingDays = value.workingDays.map(Number);
  if (workingDays.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
      new Set(workingDays).size !== workingDays.length) {
    throw new Error('Calendar workingDays must contain unique weekday numbers from 0 to 6.');
  }
  const hoursPerDay = Number(value.hoursPerDay);
  if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) {
    throw new Error('Calendar hoursPerDay must be greater than 0 and no more than 24.');
  }
  const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) &&
    !Number.isNaN(Date.parse(String(date) + 'T00:00:00Z')) &&
    new Date(String(date) + 'T00:00:00Z').toISOString().slice(0, 10) === String(date);
  const holidays = Array.isArray(value.holidays) ? value.holidays.map(String) : [];
  if (holidays.some(date => !validDate(date)) || new Set(holidays).size !== holidays.length) {
    throw new Error('Calendar holidays must be unique real YYYY-MM-DD dates.');
  }
  const exceptions = Array.isArray(value.exceptions) ? value.exceptions.map(item => {
    if (!item || typeof item !== 'object' || typeof item.isWorkingDay !== 'boolean' || !validDate(item.date)) {
      throw new Error('Calendar exceptions require a real date and boolean isWorkingDay.');
    }
    return { date: String(item.date), isWorkingDay: item.isWorkingDay };
  }) : [];
  if (new Set(exceptions.map(item => item.date)).size !== exceptions.length) {
    throw new Error('Calendar exception dates must be unique.');
  }
  return {
    calendarId: calendarId, version: version, timeZone: timeZone,
    workingDays: workingDays.slice().sort((a, b) => a - b),
    hoursPerDay: hoursPerDay, holidays: holidays.slice().sort(),
    exceptions: exceptions.slice().sort((a, b) => a.date.localeCompare(b.date))
  };
}

function validateProjectCalendarAssignmentHistory_(assignmentRows, projectIdValue) {
  const projectId = String(projectIdValue || '').trim();
  const allRows = assignmentRows || [];
  const globalIds = new Set();
  allRows.forEach(function (row) {
    const id = String(row && row.Calendar_Assignment_ID || '').trim();
    if (!id || globalIds.has(id)) {
      throw new Error('Project calendar assignment identity is missing or duplicated across projects.');
    }
    globalIds.add(id);
  });
  const rows = allRows.filter(row => String(row.Project_ID || '').trim() === projectId)
    .slice().sort(function (a, b) {
      return Number(a.Assignment_Version) - Number(b.Assignment_Version);
    });
  const seenIds = {};
  let previousId = '';
  rows.forEach(function (row, index) {
    const assignmentId = String(row.Calendar_Assignment_ID || '').trim();
    const version = Number(row.Assignment_Version);
    const supersedes = String(row.Supersedes_Assignment_ID || '').trim();
    if (!assignmentId || seenIds[assignmentId] ||
        String(row.Project_ID || '').trim() !== projectId ||
        !Number.isInteger(version) || version !== index + 1 ||
        (index === 0 ? Boolean(supersedes) : supersedes !== previousId)) {
      throw new Error('Project calendar assignment history is missing, duplicated, or out of sequence.');
    }
    seenIds[assignmentId] = true;
    previousId = assignmentId;
  });
  return rows;
}

/**
 * Reads the latest explicit project calendar assignment. Missing schema or
 * missing assignment is represented as unassigned; no default workweek is used.
 */
function getProjectCalendarForProject_(projectIdValue) {
  const projectId = String(projectIdValue || '').trim();
  if (!projectId) throw new Error('Project_ID is required.');
  const ss = getMasterSpreadsheet_();
  const calendarTab = DB_CONFIG.TABS.PROJECT_CALENDARS;
  const assignmentTab = DB_CONFIG.TABS.PROJECT_CALENDAR_ASSIGNMENTS;
  if (!ss.getSheetByName(calendarTab) || !ss.getSheetByName(assignmentTab)) {
    return { assigned: false, assignment: null, calendar: null, reason: 'Project calendar schema has not been migrated.' };
  }
  const assignments = validateProjectCalendarAssignmentHistory_(
    (getTableRecords_(assignmentTab) || []),
    projectId
  );
  if (!assignments.length) {
    return { assigned: false, assignment: null, calendar: null, reason: 'No explicit project calendar is assigned.' };
  }
  const assignment = assignments[assignments.length - 1];
  const latestVersion = Number(assignment.Assignment_Version);
  if (String(assignment.Status || '').trim() !== 'Active') {
    return { assigned: false, assignment: assignment, calendar: null, reason: 'The latest project calendar assignment is not active.' };
  }
  const calendarId = String(assignment.Calendar_ID || '').trim();
  const calendarVersion = Number(assignment.Calendar_Version);
  const versions = (getTableRecords_(calendarTab) || []).filter(row =>
    String(row.Calendar_ID || '').trim() === calendarId && Number(row.Version) === calendarVersion);
  if (versions.length !== 1) throw new Error('Assigned project calendar version is missing or duplicated.');
  let definition;
  try { definition = JSON.parse(String(versions[0].Definition_JSON || '')); }
  catch (_) { throw new Error('Stored project calendar definition is invalid JSON.'); }
  const calendar = normalizeProjectCalendarDefinition_(definition);
  if (calendar.calendarId !== calendarId || calendar.version !== calendarVersion) {
    throw new Error('Stored project calendar identity does not match its catalog key.');
  }
  const expectedHash = projectCalendarDefinitionHash_(JSON.stringify(calendar));
  const storedHash = String(versions[0].Definition_Hash || '').trim();
  if (!storedHash || storedHash !== expectedHash) {
    throw new Error('Stored project calendar definition hash does not match its immutable catalog record.');
  }
  return {
    assigned: true,
    assignment: {
      projectId: projectId, calendarId: calendarId, calendarVersion: calendarVersion,
      assignmentVersion: latestVersion, assignmentId: assignment.Calendar_Assignment_ID
    },
    calendar: calendar,
    definitionHash: String(versions[0].Definition_Hash || '')
  };
}

function parseCalendarDateOnly_(value, label) {
  const raw = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + ' must use YYYY-MM-DD.');
  const date = new Date(raw + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw new Error(label + ' must be a real YYYY-MM-DD date.');
  }
  return date;
}
function isWorkingCalendarDate_(date, calendar) {
  const key = date.toISOString().slice(0, 10);
  const exception = calendar.exceptions.find(item => item.date === key);
  if (exception) return exception.isWorkingDay;
  if (calendar.holidays.indexOf(key) !== -1) return false;
  return calendar.workingDays.indexOf(date.getUTCDay()) !== -1;
}
function addWorkingDaysForCalendar_(startDateValue, offsetValue, calendarValue) {
  const calendar = normalizeProjectCalendarDefinition_(calendarValue);
  const offset = Number(offsetValue);
  if (!Number.isInteger(offset) || offset < 0) throw new Error('CPM calendar offsets must be non-negative whole working days.');
  const date = parseCalendarDateOnly_(startDateValue, 'projectStartDate');
  while (!isWorkingCalendarDate_(date, calendar)) date.setUTCDate(date.getUTCDate() + 1);
  let remaining = offset;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (isWorkingCalendarDate_(date, calendar)) remaining -= 1;
  }
  return date.toISOString().slice(0, 10);
}
function mapAppsScriptCpmActivityDates_(cpmActivities, projectStartDate, calendarValue) {
  if (!Array.isArray(cpmActivities)) throw new Error('CPM activities must be an array.');
  const calendar = normalizeProjectCalendarDefinition_(calendarValue);
  parseCalendarDateOnly_(projectStartDate, 'projectStartDate');
  return cpmActivities.map(activity => {
    const id = String(activity.activityId || '').trim();
    if (!id) throw new Error('CPM activity ID is required for calendar date mapping.');
    const es = Number(activity.earlyStart), ef = Number(activity.earlyFinish);
    const ls = Number(activity.lateStart), lf = Number(activity.lateFinish);
    if (![es, ef, ls, lf].every(Number.isInteger) || es < 0 || ef < es || ls < 0 || lf < ls) {
      throw new Error('CPM offsets must be non-negative whole working days for ' + id);
    }
    const duration = ef - es;
    if (lf - ls !== duration) throw new Error('CPM early/late duration mismatch for ' + id);
    const earlyStartDate = addWorkingDaysForCalendar_(projectStartDate, es, calendar);
    const lateStartDate = addWorkingDaysForCalendar_(projectStartDate, ls, calendar);
    const earlyFinishDate = duration === 0 ? earlyStartDate :
      addWorkingDaysForCalendar_(projectStartDate, ef - 1, calendar);
    const lateFinishDate = duration === 0 ? lateStartDate :
      addWorkingDaysForCalendar_(projectStartDate, lf - 1, calendar);
    return {
      activityId: id, durationWorkingDays: duration,
      earlyStartDate: earlyStartDate, earlyFinishDate: earlyFinishDate,
      lateStartDate: lateStartDate, lateFinishDate: lateFinishDate
    };
  });
}

function projectCalendarDefinitionHash_(definitionJson) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, definitionJson, Utilities.Charset.UTF_8);
  return bytes.map(value => ('0' + (value & 255).toString(16)).slice(-2)).join('');
}

/** Creates an immutable calendar definition version under ScriptLock. */
function createProjectCalendarVersion_(definitionValue, changeReasonValue, actorContext) {
  let ctx = assertAdministrator_(actorContext);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertAdministrator_();
    const ss = getMasterSpreadsheet_();
    const tab = DB_CONFIG.TABS.PROJECT_CALENDARS;
    if (!ss.getSheetByName(tab)) throw new Error('Project calendar schema has not been migrated.');
    const calendar = normalizeProjectCalendarDefinition_(definitionValue);
    const rows = getTableRecords_(tab) || [];
    const matching = rows.filter(row => String(row.Calendar_ID || '').trim() === calendar.calendarId &&
      Number(row.Version) === calendar.version);
    const definitionJson = JSON.stringify(calendar);
    if (matching.length > 1) throw new Error('Calendar version key is duplicated.');
    if (calendar.version > 1) {
      const previousVersions = rows.filter(row =>
        String(row.Calendar_ID || '').trim() === calendar.calendarId && Number(row.Version) === calendar.version - 1);
      if (previousVersions.length !== 1) {
        throw new Error('The previous calendar version must exist exactly once before creating this version.');
      }
      const previousJson = String(previousVersions[0].Definition_JSON || '');
      if (projectCalendarDefinitionHash_(previousJson) !== String(previousVersions[0].Definition_Hash || '').trim().toLowerCase()) {
        throw new Error('Previous calendar version definition hash does not match its immutable catalog record.');
      }
      let previousDefinition;
      try { previousDefinition = normalizeProjectCalendarDefinition_(JSON.parse(previousJson)); }
      catch (_) { throw new Error('Previous calendar version definition is invalid.'); }
      if (previousDefinition.calendarId !== calendar.calendarId || previousDefinition.version !== calendar.version - 1) {
        throw new Error('Previous calendar version identity does not match its catalog key.');
      }
    }
    if (matching.length === 1) {
      const storedJson = String(matching[0].Definition_JSON || '');
      if (projectCalendarDefinitionHash_(storedJson) !== String(matching[0].Definition_Hash || '').trim().toLowerCase()) {
        throw new Error('Existing calendar version definition hash does not match its stored definition.');
      }
      let stored;
      try { stored = normalizeProjectCalendarDefinition_(JSON.parse(storedJson)); }
      catch (_) { throw new Error('Existing calendar version definition is invalid.'); }
      if (JSON.stringify(stored) !== definitionJson) {
        throw new Error('Calendar versions are immutable; create the next version instead.');
      }
      return { created: false, calendar: stored, recordId: matching[0].Calendar_Version_ID };
    }
    if (calendar.version === 1 && rows.some(row => String(row.Calendar_ID || '').trim() === calendar.calendarId)) {
      throw new Error('Calendar version 1 already exists; create the next sequential version.');
    }
    const record = {
      Calendar_ID: calendar.calendarId,
      Version: calendar.version,
      Definition_JSON: definitionJson,
      Definition_Hash: projectCalendarDefinitionHash_(definitionJson),
      Created_By: String(ctx.email || ''),
      Created_At: getNowTimestamp_(),
      Change_Reason: String(changeReasonValue || '').trim()
    };
    if (!record.Change_Reason) throw new Error('Calendar version change reason is required.');
    const recordId = saveRecordAndAuditUnderLock_(
      tab, 'Calendar_Version_ID', record, false, null, 'CALV', 6, ctx,
      'CREATE_PROJECT_CALENDAR_VERSION', '', 'Project_Calendars',
      'Created immutable project calendar version', ''
    );
    return { created: true, calendar: calendar, recordId: recordId, definitionHash: record.Definition_Hash };
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

/** Appends a versioned project-calendar assignment using compare-and-set. */
function assignProjectCalendarToProject_(projectIdValue, calendarIdValue, calendarVersionValue,
    expectedAssignmentVersionValue, actorContext) {
  const projectId = String(projectIdValue || '').trim();
  if (!projectId) throw new Error('Project_ID is required.');
  let ctx = assertPermission_('WBS_Schedule', 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('WBS_Schedule', 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    if (!findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId)) {
      throw new Error('Project not found: ' + projectId);
    }
    // Calendar assignment is a project mutation; archived projects remain read-only.
    assertExecutionProjectActive_(projectId);
    const calendarId = String(calendarIdValue || '').trim();
    const calendarVersion = Number(calendarVersionValue);
    if (!calendarId || calendarVersionValue == null || String(calendarVersionValue).trim() === '' ||
        !Number.isInteger(calendarVersion) || calendarVersion < 1) {
      throw new Error('A valid Calendar_ID and positive calendar version are required.');
    }
    const expectedVersion = expectedAssignmentVersionValue == null ? 0 : Number(expectedAssignmentVersionValue);
    if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
      throw new Error('Expected assignment version must be a non-negative integer.');
    }
    const ss = getMasterSpreadsheet_();
    const calendarTab = DB_CONFIG.TABS.PROJECT_CALENDARS;
    const assignmentTab = DB_CONFIG.TABS.PROJECT_CALENDAR_ASSIGNMENTS;
    if (!ss.getSheetByName(calendarTab) || !ss.getSheetByName(assignmentTab)) {
      throw new Error('Project calendar schema has not been migrated.');
    }
    const calendarRows = getTableRecords_(calendarTab) || [];
    const matchingCalendars = calendarRows.filter(row => String(row.Calendar_ID || '').trim() === calendarId &&
      Number(row.Version) === calendarVersion);
    if (matchingCalendars.length !== 1) throw new Error('Requested calendar version is missing or duplicated.');
    const storedDefinitionJson = String(matchingCalendars[0].Definition_JSON || '');
    if (projectCalendarDefinitionHash_(storedDefinitionJson) !== String(matchingCalendars[0].Definition_Hash || '').trim().toLowerCase()) {
      throw new Error('Requested calendar definition hash does not match its stored definition.');
    }
    let calendar;
    try { calendar = normalizeProjectCalendarDefinition_(JSON.parse(storedDefinitionJson)); }
    catch (error) { throw new Error('Requested calendar definition is invalid: ' + error.message); }
    if (calendar.calendarId !== calendarId || calendar.version !== calendarVersion) {
      throw new Error('Requested calendar definition identity does not match its catalog key.');
    }
    const assignments = validateProjectCalendarAssignmentHistory_(
      (getTableRecords_(assignmentTab) || []).filter(row => String(row.Project_ID || '').trim() === projectId),
      projectId
    );
    const previous = assignments.length ? assignments[assignments.length - 1] : null;
    const maxVersion = previous ? Number(previous.Assignment_Version) : 0;
    if (maxVersion !== expectedVersion) {
      throw new Error('Project calendar assignment changed; reload before retrying.');
    }
    const record = {
      Project_ID: projectId,
      Calendar_ID: calendarId,
      Calendar_Version: calendarVersion,
      Assignment_Version: maxVersion + 1,
      Status: 'Active',
      Effective_From: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
      Effective_To: '',
      Assigned_By: String(ctx.email || ''),
      Assigned_At: getNowTimestamp_(),
      Supersedes_Assignment_ID: previous ? String(previous.Calendar_Assignment_ID || '') : ''
    };
    const recordId = saveRecordAndAuditUnderLock_(
      assignmentTab, 'Calendar_Assignment_ID', record, false, null, 'CALASG', 6, ctx,
      'ASSIGN_PROJECT_CALENDAR', '', 'WBS_Schedule',
      'Assigned project calendar version', ''
    );
    return {
      assignment: {
        projectId: projectId, calendarId: calendarId, calendarVersion: calendarVersion,
        assignmentVersion: maxVersion + 1, assignmentId: recordId
      },
      calendar: calendar
    };
  } finally {
    if (ownsLock) lock.releaseLock();
  }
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
    const startRow = sheet.getLastRow() + 1;
    let writeAttempted = false;
    try {
      writeAttempted = true;
      sheet.getRange(startRow, 1, rows.length, headers.length).setValues(rows);
      invalidateTableCache_(tabName);
      return rows.length;
    } catch (error) {
      let rollbackError = null;
      if (writeAttempted) {
        try {
          const currentLastRow = sheet.getLastRow();
          if (currentLastRow >= startRow + rows.length - 1) {
            const currentRows = sheet.getRange(startRow, 1, rows.length, headers.length).getValues();
            const sameCell = function (a, b) {
              if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
              return a === b;
            };
            const exactAppend = rows.every(function (expected, rowIndex) {
              return expected.every(function (value, colIndex) {
                return sameCell(value, currentRows[rowIndex][colIndex]);
              });
            });
            if (!exactAppend) {
              throw new Error('Appended rows no longer match the attempted insert; refusing to delete potentially unrelated data');
            }
            sheet.deleteRows(startRow, rows.length);
          } else if (currentLastRow >= startRow) {
            throw new Error('Only part of the attempted bulk append is visible; Administrator review is required');
          }
        } catch (compensationError) {
          rollbackError = compensationError;
        }
        invalidateTableCache_(tabName);
      }
      if (rollbackError) {
        throw new Error('Bulk insert failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback error: ' +
          String(rollbackError && rollbackError.message || rollbackError));
      }
      throw error;
    }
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
    const matchingRows = [];
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idIndex]).trim() === String(recordId).trim()) matchingRows.push(r);
    }
    if (matchingRows.length === 0) throw new Error('Record with ' + idColumn + ' "' + recordId + '" not found in ' + tabName);
    if (matchingRows.length !== 1) throw new Error('Duplicate ' + idColumn + ' "' + recordId + '" found in ' + tabName);
    if (updatesObj && Object.prototype.hasOwnProperty.call(updatesObj, idColumn) &&
        String(updatesObj[idColumn]).trim() !== String(recordId).trim()) {
      throw new Error('Primary key column "' + idColumn + '" is immutable in ' + tabName + '.');
    }
    const r = matchingRows[0];
    const previous = {}, updated = {}, changed = [];
    const activeHeaderMatches = tabName === DB_CONFIG.TABS.USERS
      ? headers.map((header, index) => ({ header: header, index: index }))
          .filter(item => item.header.toLowerCase() === 'is_active')
      : [];
    if (tabName === DB_CONFIG.TABS.USERS && activeHeaderMatches.length > 1) {
      throw new Error('Users sheet contains ambiguous Is_Active columns.');
    }
    headers.forEach((header, c) => {
      previous[header] = values[r][c];
      const hasExactUpdate = updatesObj && Object.prototype.hasOwnProperty.call(updatesObj, header);
      const isCanonicalActiveUpdate = tabName === DB_CONFIG.TABS.USERS &&
        header.toLowerCase() === 'is_active' && updatesObj &&
        Object.prototype.hasOwnProperty.call(updatesObj, 'Is_Active');
      const next = hasExactUpdate ? updatesObj[header] :
        (isCanonicalActiveUpdate ? updatesObj.Is_Active : values[r][c]);
      updated[header] = next;
      if (hasExactUpdate || isCanonicalActiveUpdate) {
        changed.push({ index:c, value:next });
      }
    });
    if (tabName === DB_CONFIG.TABS.USERS && activeHeaderMatches.length === 1) {
      const activeHeader = activeHeaderMatches[0].header;
      previous.Is_Active = previous[activeHeader];
      updated.Is_Active = updated[activeHeader];
    }
    // Build contiguous changed-column runs so formulas and untouched cells remain intact.
    changed.sort((a,b) => a.index-b.index);
    const runs = [];
    let i = 0;
    while (i < changed.length) {
      let j = i;
      while (j + 1 < changed.length && changed[j + 1].index === changed[j].index + 1) j++;
      runs.push(changed.slice(i, j + 1));
      i = j + 1;
    }

    // A Sheets write can persist and still throw. Mark each run attempted before
    // calling setValues, then restore every attempted run in reverse order.
    const attemptedRuns = [];
    try {
      runs.forEach(function (run) {
        attemptedRuns.push(run);
        sheet.getRange(r + 1, run[0].index + 1, 1, run.length)
          .setValues([run.map(function (item) { return item.value; })]);
      });
    } catch (error) {
      const rollbackErrors = [];
      attemptedRuns.slice().reverse().forEach(function (run) {
        try {
          const targetRange = sheet.getRange(r + 1, run[0].index + 1, 1, run.length);
          const currentValues = targetRange.getValues()[0];
          const beforeValues = run.map(function (item) { return values[r][item.index]; });
          const expectedValues = run.map(function (item) { return item.value; });
          const sameCell = function (left, right) {
            if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
            return left === right;
          };
          const matches = function (actual, expected) {
            return actual.length === expected.length && actual.every(function (value, index) {
              return sameCell(value, expected[index]);
            });
          };
          if (matches(currentValues, beforeValues)) return;
          if (!matches(currentValues, expectedValues)) {
            throw new Error('Target cells changed after the attempted write; automatic compensation was refused.');
          }
          targetRange.setValues([beforeValues]);
        } catch (rollbackError) {
          rollbackErrors.push(String(rollbackError && rollbackError.message || rollbackError));
        }
      });
      if (attemptedRuns.length) invalidateTableCache_(tabName);
      if (rollbackErrors.length) {
        throw new Error('Record update failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
    if (attemptedRuns.length) invalidateTableCache_(tabName);
    return { previous:previous, updated:updated };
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
    const matchCounts = Object.create(null);
    for (let r = 1; r < values.length; r++) {
      const rowId = String(values[r][idIndex]).trim();
      if (!wanted.has(rowId)) continue;
      matchCounts[rowId] = (matchCounts[rowId] || 0) + 1;
      if (matchCounts[rowId] > 1) throw new Error('Duplicate ' + idColumn + ' "' + rowId + '" found in ' + tabName);
      rowNums.push(r + 1);
    }
    if (!rowNums.length) return 0;

    // Capture formulas as well as displayed values: deleted rows may contain
    // calculated cells that must not be restored as static results.
    const formulas = sheet.getRange(1, 1, lastRow, lastCol).getFormulas();
    rowNums.sort((a,b) => b-a);
    const blocks = [];
    let i = 0;
    while (i < rowNums.length) {
      let top = rowNums[i], bottom = top;
      while (i + 1 < rowNums.length && rowNums[i + 1] === top - 1) { i++; top = rowNums[i]; }
      const snapshots = [];
      for (let rowNumber = top; rowNumber <= bottom; rowNumber++) {
        snapshots.push({
          rowNumber: rowNumber,
          values: values[rowNumber - 1].slice(),
          formulas: formulas[rowNumber - 1].slice()
        });
      }
      blocks.push({ top: top, count: bottom - top + 1, rows: snapshots });
      i++;
    }

    const attemptedBlocks = [];
    let deleted = 0;
    try {
      blocks.forEach(function (block) {
        attemptedBlocks.push(block);
        sheet.deleteRows(block.top, block.count);
        deleted += block.count;
      });
    } catch (error) {
      const rollbackErrors = [];
      function sameCell(a, b) {
        if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
        return a === b;
      }
      function rowAlreadyPresent(snapshot) {
        const currentLastRow = sheet.getLastRow();
        if (currentLastRow < 2) return false;
        const currentValues = sheet.getRange(1, 1, currentLastRow, lastCol).getValues();
        const currentFormulas = sheet.getRange(1, 1, currentLastRow, lastCol).getFormulas();
        const matches = [];
        for (let row = 1; row < currentValues.length; row++) {
          if (String(currentValues[row][idIndex] || '').trim() ===
              String(snapshot.values[idIndex] || '').trim()) matches.push(row);
        }
        if (matches.length > 1) throw new Error('Cannot safely restore ambiguous ' + idColumn + ' "' +
          snapshot.values[idIndex] + '" in ' + tabName);
        if (!matches.length) return false;
        const row = matches[0];
        for (let col = 0; col < lastCol; col++) {
          if (snapshot.formulas[col]) {
            if (currentFormulas[row][col] !== snapshot.formulas[col]) {
              throw new Error('Existing ' + idColumn + ' "' + snapshot.values[idIndex] +
                '" differs from its deleted-row formula snapshot');
            }
          } else if (!sameCell(currentValues[row][col], snapshot.values[col])) {
            throw new Error('Existing ' + idColumn + ' "' + snapshot.values[idIndex] +
              '" differs from its deleted-row value snapshot');
          }
        }
        return true;
      }
      function restoreRow(snapshot) {
        if (rowAlreadyPresent(snapshot)) return;
        const maxRows = sheet.getMaxRows();
        const insertionRow = snapshot.rowNumber > maxRows ? maxRows + 1 : snapshot.rowNumber;
        if (snapshot.rowNumber > maxRows) sheet.insertRowsAfter(maxRows, 1);
        else sheet.insertRowsBefore(insertionRow, 1);
        sheet.getRange(insertionRow, 1, 1, lastCol).setValues([snapshot.values]);
        snapshot.formulas.forEach(function (formula, col) {
          if (formula) sheet.getRange(insertionRow, col + 1).setFormula(formula);
        });
      }
      attemptedBlocks.slice().reverse().forEach(function (block) {
        // Restore in ascending original row order so subsequent original row
        // numbers remain valid as rows are reinserted.
        block.rows.forEach(function (snapshot) {
          try { restoreRow(snapshot); } catch (rollbackError) {
            rollbackErrors.push(idColumn + ' "' + snapshot.values[idIndex] + '": ' +
              String(rollbackError && rollbackError.message || rollbackError));
          }
        });
      });
      invalidateTableCache_(tabName);
      if (rollbackErrors.length) {
        throw new Error('Bulk deletion failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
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
    const range = sheet.getRange(1, 1, lastRow, lastCol);
    const values = range.getValues();
    const formulas = range.getFormulas();
    const headers = values[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    const matchingRows = [];
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idIndex]).trim() === String(recordId).trim()) matchingRows.push(r);
    }
    if (matchingRows.length === 0) throw new Error('Record with ' + idColumn + ' "' + recordId + '" not found in ' + tabName);
    if (matchingRows.length !== 1) throw new Error('Duplicate ' + idColumn + ' "' + recordId + '" found in ' + tabName);
    const rowIndex = matchingRows[0];
    const rowNumber = rowIndex + 1;
    const rowValues = values[rowIndex].slice();
    const rowFormulas = formulas[rowIndex].slice();
    const previous = {};
    headers.forEach((h, c) => previous[h] = rowValues[c]);

    try {
      // A physical row deletion may persist before the Sheets call reports failure.
      sheet.deleteRow(rowNumber);
    } catch (error) {
      let rollbackError = null;
      try {
        const currentLastRow = sheet.getLastRow();
        let matches = [];
        if (currentLastRow >= 2) {
          const currentValues = sheet.getRange(1, 1, currentLastRow, lastCol).getValues();
          const currentFormulas = sheet.getRange(1, 1, currentLastRow, lastCol).getFormulas();
          for (let r = 1; r < currentValues.length; r++) {
            if (String(currentValues[r][idIndex] || '').trim() === String(rowValues[idIndex] || '').trim()) {
              matches.push({ values: currentValues[r], formulas: currentFormulas[r] });
            }
          }
        }
        if (matches.length > 1) throw new Error('Cannot safely restore ambiguous ' + idColumn + ' "' + recordId + '"');
        if (matches.length === 1) {
          for (let c = 0; c < lastCol; c++) {
            if (rowFormulas[c]) {
              if (matches[0].formulas[c] !== rowFormulas[c]) throw new Error('Existing record formula differs from deletion snapshot');
            } else {
              const before = rowValues[c], current = matches[0].values[c];
              const equal = before instanceof Date && current instanceof Date
                ? before.getTime() === current.getTime() : before === current;
              if (!equal) throw new Error('Existing record value differs from deletion snapshot');
            }
          }
        } else {
          const maxRows = sheet.getMaxRows();
          const insertionRow = rowNumber > maxRows ? maxRows + 1 : rowNumber;
          if (rowNumber > maxRows) sheet.insertRowsAfter(maxRows, 1);
          else sheet.insertRowsBefore(insertionRow, 1);
          sheet.getRange(insertionRow, 1, 1, lastCol).setValues([rowValues]);
          rowFormulas.forEach(function (formula, col) {
            if (formula) sheet.getRange(insertionRow, col + 1).setFormula(formula);
          });
        }
      } catch (compensationError) {
        rollbackError = compensationError;
      }
      invalidateTableCache_(tabName);
      if (rollbackError) {
        throw new Error('Record deletion failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback error: ' +
          String(rollbackError && rollbackError.message || rollbackError));
      }
      throw error;
    }
    invalidateTableCache_(tabName);
    return previous;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}
function insertRecordWithGeneratedId_(tabName, idColumn, prefix, padLength, recordObj, prepareRecordFn, afterIdGeneratedFn) {
  if (!recordObj || typeof recordObj !== 'object') throw new Error('A record object is required.');
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastCol = sheet.getLastColumn();
    if (lastCol < 1) throw new Error('Database table has no header row: ' + tabName);
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    const lastRow = sheet.getLastRow();
    const dataRows = lastRow > 1 && typeof prepareRecordFn === 'function'
      ? sheet.getRange(2, 1, lastRow - 1, lastCol).getValues()
      : [];
    const existingIds = lastRow > 1
      ? (typeof prepareRecordFn === 'function'
          ? dataRows.map(r => String(r[idIndex] || '').trim())
          : sheet.getRange(2, idIndex + 1, lastRow - 1, 1).getValues().map(r => String(r[0] || '').trim()))
      : [];
    if (typeof prepareRecordFn === 'function') prepareRecordFn(recordObj, headers, dataRows);
    const regex = new RegExp('^' + String(prefix) + '-(\\d+)$');
    let maxNum = 0;
    existingIds.forEach(function(id) {
      const match = id.match(regex);
      if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10) || 0);
    });
    let candidate;
    do {
      maxNum++;
      candidate = String(prefix) + '-' + String(maxNum).padStart(padLength || 3, '0');
    } while (existingIds.indexOf(candidate) !== -1);
    recordObj[idColumn] = candidate;
    if (typeof afterIdGeneratedFn === 'function') afterIdGeneratedFn(recordObj, candidate, headers, dataRows);
    const row = headers.map(header => recordObj[header] !== undefined ? recordObj[header] : '');
    const targetRow = sheet.getLastRow() + 1;
    let writeAttempted = false;
    try {
      // Track before calling Sheets: an append may persist and still report failure.
      writeAttempted = true;
      sheet.getRange(targetRow, 1, 1, headers.length).setValues([row]);
      invalidateTableCache_(tabName);
      return candidate;
    } catch (error) {
      let rollbackError = null;
      if (writeAttempted) {
        try {
          const currentLastRow = sheet.getLastRow();
          if (currentLastRow > 1) {
            const currentIds = sheet.getRange(2, idIndex + 1, currentLastRow - 1, 1).getValues();
            const matches = [];
            currentIds.forEach(function (item, index) {
              if (String(item[0] || '').trim() === candidate) matches.push(index + 2);
            });
            if (matches.length > 1) throw new Error('Generated ID became ambiguous during failed insert: ' + candidate);
            if (matches.length === 1) {
              const persistedValues = sheet.getRange(matches[0], 1, 1, headers.length).getValues()[0];
              const sameCell = function (left, right) {
                if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
                return left === right;
              };
              if (!persistedValues || persistedValues.length !== row.length ||
                  !persistedValues.every(function (value, index) { return sameCell(value, row[index]); })) {
                throw new Error('Generated-ID row changed after failed insert; automatic deletion was refused: ' + candidate);
              }
              sheet.deleteRow(matches[0]);
            }
          }
        } catch (compensationError) {
          rollbackError = compensationError;
        }
        invalidateTableCache_(tabName);
      }
      if (rollbackError) {
        const failure = new Error('Generated-ID insert failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback error: ' +
          String(rollbackError && rollbackError.message || rollbackError));
        failure.rollbackFailed = true;
        throw failure;
      }
      throw error;
    }
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

/**
 * Inserts a record with a caller-supplied ID while holding a script lock.
 * The ID uniqueness check and append are performed in one critical section.
 */
function insertRecordWithProvidedId_(tabName, idColumn, providedId, recordObj) {
  const id = String(providedId || '').trim();
  if (!id) throw new Error('A caller-supplied ID is required.');
  if (!recordObj || typeof recordObj !== 'object') throw new Error('A record object is required.');
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Database table not found: ' + tabName);
    const lastCol = sheet.getLastColumn();
    if (lastCol < 1) throw new Error('Database table has no header row: ' + tabName);
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
    const idIndex = headers.indexOf(idColumn);
    if (idIndex < 0) throw new Error('Column "' + idColumn + '" not found in ' + tabName);
    const lastRow = sheet.getLastRow();
    const existingIds = lastRow > 1
      ? sheet.getRange(2, idIndex + 1, lastRow - 1, 1).getValues().map(r => String(r[0] || '').trim())
      : [];
    if (existingIds.indexOf(id) !== -1) throw new Error('Duplicate ID "' + id + '" in ' + tabName);
    recordObj[idColumn] = id;
    const row = headers.map(header => recordObj[header] !== undefined ? recordObj[header] : '');
    const targetRow = sheet.getLastRow() + 1;
    let writeAttempted = false;
    try {
      writeAttempted = true;
      sheet.getRange(targetRow, 1, 1, headers.length).setValues([row]);
      invalidateTableCache_(tabName);
      return id;
    } catch (error) {
      let rollbackError = null;
      if (writeAttempted) {
        try {
          const currentLastRow = sheet.getLastRow();
          if (currentLastRow > 1) {
            const currentIds = sheet.getRange(2, idIndex + 1, currentLastRow - 1, 1).getValues();
            const matches = [];
            currentIds.forEach(function (item, index) {
              if (String(item[0] || '').trim() === id) matches.push(index + 2);
            });
            if (matches.length > 1) throw new Error('Caller-supplied ID became ambiguous during failed insert: ' + id);
            if (matches.length === 1) {
              const persistedValues = sheet.getRange(matches[0], 1, 1, headers.length).getValues()[0];
              const sameCell = function (left, right) {
                if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
                return left === right;
              };
              if (!persistedValues || persistedValues.length !== row.length ||
                  !persistedValues.every(function (value, index) { return sameCell(value, row[index]); })) {
                throw new Error('Caller-ID row changed after failed insert; automatic deletion was refused: ' + id);
              }
              sheet.deleteRow(matches[0]);
            }
          }
        } catch (compensationError) {
          rollbackError = compensationError;
        }
        invalidateTableCache_(tabName);
      }
      if (rollbackError) {
        const failure = new Error('Caller-ID insert failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback error: ' +
          String(rollbackError && rollbackError.message || rollbackError));
        failure.rollbackFailed = true;
        throw failure;
      }
      throw error;
    }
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
  // Database timestamp strings must be generated in the same timezone used
  // when Date cells are normalized by getTableRecords_(). Otherwise a
  // successful Sheets write/read-back can produce a different after-image
  // when the Apps Script and spreadsheet timezone settings differ.
  const spreadsheet = getMasterSpreadsheet_();
  const timeZone = String(spreadsheet.getSpreadsheetTimeZone() || '').trim() ||
    Session.getScriptTimeZone();
  return Utilities.formatDate(new Date(), timeZone, 'yyyy-MM-dd HH:mm:ss');
}

function assertUniqueRecordIdsForMutation_(tabName, idColumn, records) {
  const requested = records || [];
  if (!requested.length) return true;
  const allRecords = getTableRecords_(tabName) || [];
  const seen = Object.create(null);
  requested.forEach(function (record) {
    const id = String(record && record[idColumn] || '').trim();
    if (!id) throw new Error('A record is missing ' + idColumn + ' in ' + tabName + '; Administrator review is required.');
    if (seen[id]) throw new Error('Duplicate ' + idColumn + ' in the requested ' + tabName + ' mutation: "' + id + '".');
    seen[id] = true;
    const matches = allRecords.filter(function (row) {
      return String(row[idColumn] || '').trim() === id;
    });
    if (matches.length !== 1) throw new Error('The requested ' + idColumn + ' "' + id + '" is missing or duplicated in ' + tabName + '.');
  });
  return true;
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

  const matchingRows = [];
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idColIndex]).trim() === String(recordId).trim()) matchingRows.push(r);
  }
  if (matchingRows.length > 1) throw new Error('Duplicate ' + idColumn + ' "' + recordId + '" found in ' + tabName);
  if (matchingRows.length === 0) return null;

  const r = matchingRows[0];
  const record = { _rowIndex: r + 1 };
  const activeHeaderMatches = tabName === DB_CONFIG.TABS.USERS
    ? headers.map((header, index) => ({ header: header, index: index }))
        .filter(item => item.header.toLowerCase() === 'is_active')
    : [];
  if (tabName === DB_CONFIG.TABS.USERS && activeHeaderMatches.length > 1) {
    throw new Error('Users sheet contains ambiguous Is_Active columns.');
  }
  for (let c = 0; c < headers.length; c++) {
    let val = values[r][c];
    if (val instanceof Date) {
      val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    }
    record[headers[c]] = val;
  }
  if (activeHeaderMatches.length === 1) {
    record.Is_Active = record[activeHeaderMatches[0].header];
  }
  return record;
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
  if (!baselineFinishStr || !currentOrActualFinishStr) return 0;
  const baseDate = new Date(String(baselineFinishStr).slice(0, 10) + 'T00:00:00');
  const compDate = new Date(String(currentOrActualFinishStr).slice(0, 10) + 'T00:00:00');
  if (isNaN(baseDate.getTime()) || isNaN(compDate.getTime())) return 0;
  return Math.round((compDate.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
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

    const updateMap = Object.create(null);
    updatesList.forEach(item => {
      if (!item || item.id === undefined || item.id === null || !item.updates) return;
      const id = String(item.id).trim();
      if (Object.prototype.hasOwnProperty.call(updateMap, id)) throw new Error('Duplicate ' + idColumn + ' in bulk update request: "' + id + '".');
      if (Object.prototype.hasOwnProperty.call(item.updates, idColumn) &&
          String(item.updates[idColumn]).trim() !== id) {
        throw new Error('Primary key column "' + idColumn + '" is immutable in ' + tabName + '.');
      }
      updateMap[id] = item.updates;
    });

    const matchCounts = Object.create(null);
    for (let r = 1; r < values.length; r++) {
      const rowId = String(values[r][idColIndex]).trim();
      if (!Object.prototype.hasOwnProperty.call(updateMap, rowId)) continue;
      matchCounts[rowId] = (matchCounts[rowId] || 0) + 1;
      if (matchCounts[rowId] > 1) throw new Error('Duplicate ' + idColumn + ' "' + rowId + '" found in ' + tabName);
    }

    // Prebuild all row/range writes so a later failure can compensate earlier rows too.
    const plannedWrites = [];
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

      // Write only patched columns. Rewriting entire rows would replace formulas
      // with calculated values, so compensation also restores only touched ranges.
      let runStart = 0;
      while (runStart < changedColumns.length) {
        let runEnd = runStart;
        while (runEnd + 1 < changedColumns.length &&
          changedColumns[runEnd + 1].index === changedColumns[runEnd].index + 1) {
          runEnd++;
        }
        plannedWrites.push({ rowIndex:r, run:changedColumns.slice(runStart, runEnd + 1) });
        runStart = runEnd + 1;
      }
      updatedCount++;
    }

    const attemptedWrites = [];
    try {
      plannedWrites.forEach(function (planned) {
        attemptedWrites.push(planned);
        sheet.getRange(planned.rowIndex + 1, planned.run[0].index + 1, 1, planned.run.length)
          .setValues([planned.run.map(function (item) { return item.value; })]);
      });
    } catch (error) {
      const rollbackErrors = [];
      attemptedWrites.slice().reverse().forEach(function (planned) {
        try {
          const targetRange = sheet.getRange(planned.rowIndex + 1, planned.run[0].index + 1, 1, planned.run.length);
          const currentValues = targetRange.getValues()[0];
          const beforeValues = planned.run.map(function (item) { return values[planned.rowIndex][item.index]; });
          const expectedValues = planned.run.map(function (item) { return item.value; });
          const sameCell = function (left, right) {
            if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
            return left === right;
          };
          const matches = function (actual, expected) {
            return actual.length === expected.length && actual.every(function (value, index) {
              return sameCell(value, expected[index]);
            });
          };
          // Do not compensate over an intervening manual/external edit. A write
          // that is already back at its before-image needs no further action.
          if (matches(currentValues, beforeValues)) return;
          if (!matches(currentValues, expectedValues)) {
            throw new Error('Target cells changed after the attempted write; automatic compensation was refused.');
          }
          targetRange.setValues([beforeValues]);
        } catch (rollbackError) {
          rollbackErrors.push(String(rollbackError && rollbackError.message || rollbackError));
        }
      });
      if (attemptedWrites.length) invalidateTableCache_(tabName);
      if (rollbackErrors.length) {
        throw new Error('Bulk record update failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '; rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
    if (attemptedWrites.length) invalidateTableCache_(tabName);
    return updatedCount;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function assertExecutionChildOwnership_(projectId, mainRows, activityRows) {
  const pid = String(projectId || '').trim();
  const ss = getMasterSpreadsheet_();
  const mainIds = new Set((mainRows || []).map(row => String(row.Main_WBS_ID || '').trim()).filter(Boolean));
  const activityIds = new Set((activityRows || []).map(row => String(row.Activity_ID || '').trim()).filter(Boolean));
  const activitySheet = ss.getSheetByName(DB_CONFIG.TABS.ACTIVITIES);
  if (activitySheet) {
    (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).forEach(row => {
      if (!mainIds.has(String(row.Main_WBS_ID || '').trim())) return;
      if (String(row.Project_ID || '').trim() !== pid) {
        throw new Error('Activity ' + String(row.Activity_ID || '') + ' has missing or cross-project ownership while referencing this project Main WBS.');
      }
    });
  }
  const subSheet = ss.getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES);
  const allSubActivities = subSheet ? (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []) : [];
  const subIds = new Set(allSubActivities.filter(row => String(row.Project_ID || '').trim() === pid)
    .map(row => String(row.Sub_Activity_ID || '').trim()).filter(Boolean));
  allSubActivities.forEach(row => {
    const referencesProjectParent = activityIds.has(String(row.Activity_ID || '').trim()) ||
      mainIds.has(String(row.Main_WBS_ID || '').trim());
    if (!referencesProjectParent) return;
    if (String(row.Project_ID || '').trim() !== pid) {
      throw new Error('Sub-Activity ' + String(row.Sub_Activity_ID || '') + ' has missing or cross-project ownership while referencing this project hierarchy.');
    }
  });
  const taskSheet = ss.getSheetByName(DB_CONFIG.TABS.TASKS);
  const allTasks = taskSheet ? (getTableRecords_(DB_CONFIG.TABS.TASKS) || []) : [];
  allTasks.forEach(row => {
    const parentType = String(row.Parent_Type || '').trim().toUpperCase();
    const parentId = String(row.Parent_ID || '').trim();
    const referencesProjectParent = mainIds.has(String(row.Main_WBS_ID || '').trim()) ||
      activityIds.has(String(row.Activity_ID || '').trim()) ||
      subIds.has(String(row.Sub_Activity_ID || '').trim()) ||
      (parentType === 'MAIN_WBS' && mainIds.has(parentId)) ||
      (parentType === 'ACTIVITY' && activityIds.has(parentId)) ||
      (parentType === 'SUB_ACTIVITY' && subIds.has(parentId));
    if (!referencesProjectParent) return;
    if (String(row.Project_ID || '').trim() !== pid) {
      throw new Error('Task ' + String(row.Task_ID || '') + ' has missing or cross-project ownership while referencing this project hierarchy.');
    }
  });
}

function initializeExecutionProgressInputs_(tabName, idField, rows) {
  const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
  if (!sheet) throw new Error('Execution progress schema is unavailable: ' + tabName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(value => String(value).trim());
  ['Reported_Planned_Progress', 'Reported_Actual_Progress', 'Progress_Input_Initialized'].forEach(field => {
    if (headers.indexOf(field) < 0) throw new Error('Execution progress schema is missing ' + field + ' in ' + tabName + '. Run the additive Phase 3 migration.');
  });
  const pending = (rows || []).filter(row =>
    row.Progress_Input_Initialized !== true && String(row.Progress_Input_Initialized || '').toUpperCase() !== 'TRUE');
  if (!pending.length) return 0;
  return batchUpdateRecordsById_(tabName, idField, pending.map(row => ({
    id: row[idField],
    updates: {
      Reported_Planned_Progress: row.Planned_Progress == null ? '' : row.Planned_Progress,
      Reported_Actual_Progress: row.Actual_Progress == null ? '' : row.Actual_Progress,
      Progress_Input_Initialized: true
    }
  })));
}

/**
 * Configurable Weighted Progress Roll-Up Engine:
 * Rolls up Planned_Progress and Actual_Progress from Activities -> Main_WBS -> Projects
 * according to the project's Progress_Method.
 */
function restoreProgressRowsIfUnchanged_(tabName, idField, snapshots, expectedById, projectId) {
  const rollbackUpdates = [];
  const expectedProjectId = String(projectId || '').trim();
  if (!expectedProjectId) throw new Error('Project_ID is required for progress rollback ownership verification.');
  // Re-read the table after cache invalidation. A first-match ID lookup is not
  // sufficient for compensation because duplicate or re-owned IDs must fail closed.
  invalidateTableCache_(tabName);
  const tableRows = getTableRecords_(tabName) || [];
  (snapshots || []).forEach(function (before) {
    const id = String(before[idField] || '').trim();
    if (!id || String(before.Project_ID || '').trim() !== expectedProjectId) {
      throw new Error(tabName + ' before-image identity or project ownership is inconsistent during progress rollback.');
    }
    const expected = expectedById && expectedById[id] || {};
    const matches = tableRows.filter(function (row) {
      return String(row[idField] || '').trim() === id;
    });
    if (matches.length !== 1) {
      throw new Error(tabName + ' record ' + id + ' is missing or duplicated during progress rollback.');
    }
    const current = matches[0];
    if (String(current.Project_ID || '').trim() !== expectedProjectId) {
      throw new Error(tabName + ' record ' + id + ' changed project ownership during progress rollback; automatic restoration was refused.');
    }
    const restore = {};
    Object.keys(expected).forEach(function (field) {
      const beforeValue = before[field];
      const currentValue = current[field];
      const expectedValue = expected[field];
      const equal = function (left, right) {
        if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
        return left === right || (left == null && right == null);
      };
      if (equal(currentValue, beforeValue)) return;
      if (!equal(currentValue, expectedValue)) {
        throw new Error(tabName + ' record ' + id + ' field ' + field +
          ' changed outside the recalculation; automatic restoration was refused.');
      }
      restore[field] = beforeValue == null ? '' : beforeValue;
    });
    if (Object.keys(restore).length) rollbackUpdates.push({ id: id, updates: restore });
  });
  if (rollbackUpdates.length) batchUpdateRecordsById_(tabName, idField, rollbackUpdates);
  return rollbackUpdates.length;
}

function recalculateProjectProgressEngine_(projectId) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  let progressSnapshots = null;
  let progressExpectedAfter = { project: {}, mainWbs: {}, activities: {}, subActivities: {}, tasks: {} };
  let acceptedQuantityByExecutionNode = {};
  let pid = '';
  try {
    pid = String(projectId || '').trim();
    if (!pid) throw new Error('Project_ID is required.');
    const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (!project) throw new Error('Project not found: ' + pid);

    // Progress method selects the measurement/weight basis; it never changes
    // the meaning of a missing progress value or creates an implicit weight.
    const method = String(project.Progress_Method || 'Approved Activity Weights').trim();
    const supportedMethods = ['Approved Activity Weights', 'Manually Approved WBS Weights',
      'Quantity-Based Accomplishment', 'Accepted Quantity-Based Accomplishment', 'Duration-Based Weighting'];
    if (supportedMethods.indexOf(method) === -1) {
      throw new Error('Unsupported Progress_Method: ' + method + '. Supported methods are: ' + supportedMethods.join(', '));
    }
    const mainWbsList = (getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || [])
      .filter(m => String(m.Project_ID || '').trim() === pid && String(m.Is_Archived || '').toUpperCase() !== 'TRUE');
    // Activities must reference their authoritative Main WBS directly.
    // Activity records must identify their direct Main WBS parent.
    let activities = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || [])
      .filter(a => String(a.Project_ID || '').trim() === pid && String(a.Is_Archived || '').toUpperCase() !== 'TRUE');



    // Validate project-scoped hierarchy before any progress write. Orphaned or
    // cross-project links must never be silently excluded from a roll-up.
    const assertUniqueIds = (items, field, label) => {
      const seen = new Set();
      items.forEach(item => {
        const id = String(item[field] || '').trim();
        if (!id || seen.has(id)) throw new Error(label + ' IDs are missing or duplicated.');
        seen.add(id);
      });
      return seen;
    };
    const mainIds = assertUniqueIds(mainWbsList, 'Main_WBS_ID', 'Main WBS');
    if (mainWbsList.length) {
      activities.forEach(activity => {
        const mainId = String(activity.Main_WBS_ID || '').trim();
        if (!mainId || !mainIds.has(mainId)) {
          throw new Error('Activity ' + String(activity.Activity_ID || '') + ' has a missing or cross-project Main WBS parent.');
        }
        activity.__Effective_Main_WBS_ID = mainId;
      });
    }

    const executionSubActivities = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES)
      ? (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).filter(row =>
          String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived))
      : [];
    const executionTasks = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.TASKS)
      ? (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).filter(row =>
          String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived))
      : [];
    assertExecutionChildOwnership_(pid, mainWbsList, activities);
    if (method === 'Accepted Quantity-Based Accomplishment') {
      const spreadsheet = getMasterSpreadsheet_();
      const acceptanceTab = DB_CONFIG.TABS.QUALITY_ACCEPTANCE;
      if (!spreadsheet.getSheetByName(acceptanceTab)) {
        throw new Error('Quality acceptance schema is not available for the selected progress method.');
      }
      const activityById = new Map(activities.map(row => [String(row.Activity_ID || '').trim(), row]));
      const subById = new Map(executionSubActivities.map(row => [String(row.Sub_Activity_ID || '').trim(), row]));
      const taskById = new Map(executionTasks.map(row => [String(row.Task_ID || '').trim(), row]));
      const acceptanceIds = new Set();
      const acceptedByExecutionNode = {};
      (getTableRecords_(acceptanceTab) || []).filter(row =>
        String(row.Project_ID || '').trim() === pid && String(row.Status || '').trim() === 'Accepted'
      ).forEach(row => {
        const acceptanceId = String(row.Acceptance_ID || '').trim();
        const subActivityId = String(row.Sub_Activity_ID || '').trim();
        const taskId = String(row.Task_ID || '').trim();
        const activityId = String(row.Activity_ID || '').trim();
        const refs = subActivityId ? [['SUB_ACTIVITY', subActivityId, subById]] :
          taskId ? [['TASK', taskId, taskById]] :
          activityId ? [['ACTIVITY', activityId, activityById]] : [];
        const quantity = Number(row.Accepted_Quantity);
        if (!acceptanceId || acceptanceIds.has(acceptanceId)) throw new Error('Accepted quality quantity records have missing or duplicate Acceptance_ID values.');
        if (refs.length !== 1 || !refs[0][2].has(refs[0][1])) {
          throw new Error('Accepted quality quantity ' + acceptanceId + ' references a missing, archived, ambiguous, or cross-project execution record.');
        }
        const nodeType = refs[0][0];
        const nodeId = refs[0][1];
        if (row.Execution_Node_Type && String(row.Execution_Node_Type).trim() !== nodeType) {
          throw new Error('Accepted quality quantity ' + acceptanceId + ' has inconsistent Execution_Node_Type.');
        }
        if (row.Execution_Node_ID && String(row.Execution_Node_ID).trim() !== nodeId) {
          throw new Error('Accepted quality quantity ' + acceptanceId + ' has inconsistent Execution_Node_ID.');
        }
        const targetRow = refs[0][2].get(nodeId);
        if (nodeType === 'ACTIVITY') {
          const hasSubActivities = executionSubActivities.some(child => String(child.Activity_ID || '').trim() === nodeId);
          const hasDirectTasks = executionTasks.some(child => {
            const parentType = String(child.Parent_Type || '').trim().toUpperCase() ||
              (String(child.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
               String(child.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
            const parentId = String(child.Parent_ID || '').trim() ||
              (parentType === 'ACTIVITY' ? String(child.Activity_ID || '').trim() : '');
            return parentType === 'ACTIVITY' && parentId === nodeId;
          });
          if (hasSubActivities || hasDirectTasks) {
            throw new Error('Accepted quality quantity ' + acceptanceId + ' targets a non-leaf Activity with active child work.');
          }
        }
        if (nodeType === 'SUB_ACTIVITY') {
          const hasTasks = executionTasks.some(child => {
            const parentType = String(child.Parent_Type || '').trim().toUpperCase() ||
              (String(child.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
               String(child.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
            const parentId = String(child.Parent_ID || '').trim() ||
              (parentType === 'SUB_ACTIVITY' ? String(child.Sub_Activity_ID || '').trim() : '');
            return parentType === 'SUB_ACTIVITY' && parentId === nodeId;
          });
          if (hasTasks) {
            throw new Error('Accepted quality quantity ' + acceptanceId + ' targets a non-leaf Sub-Activity with active Tasks.');
          }
        }
        if (nodeType === 'SUB_ACTIVITY' && String(row.Activity_ID || '').trim() !== String(targetRow.Activity_ID || '').trim()) {
          throw new Error('Accepted quality quantity ' + acceptanceId + ' has inconsistent Activity ancestry.');
        }
        if (nodeType === 'TASK' && String(row.Activity_ID || '').trim() !== String(targetRow.Activity_ID || '').trim()) {
          throw new Error('Accepted quality quantity ' + acceptanceId + ' has inconsistent Task Activity ancestry.');
        }
        if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Accepted quality quantity ' + acceptanceId + ' must be finite and positive.');
        const key = refs[0][0] + ':' + refs[0][1];
        acceptedByExecutionNode[key] = (acceptedByExecutionNode[key] || 0) + quantity;
        acceptanceIds.add(acceptanceId);
      });
      acceptedQuantityByExecutionNode = acceptedByExecutionNode;
    }


    // Child-level progress uses a separate preserved input value so recalculated
    // parent progress never destroys the last user-reported value.
    if (executionSubActivities.length || executionTasks.length) {
      progressSnapshots = {
        project: Object.assign({}, project),
        mainWbs: mainWbsList.map(row => Object.assign({}, row)),
        activities: activities.map(row => Object.assign({}, row)),
        subActivities: executionSubActivities.map(row => Object.assign({}, row)),
        tasks: executionTasks.map(row => Object.assign({}, row))
      };
      [
        [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activities, progressExpectedAfter.activities],
        [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', executionSubActivities, progressExpectedAfter.subActivities],
        [DB_CONFIG.TABS.TASKS, 'Task_ID', executionTasks, progressExpectedAfter.tasks]
      ].forEach(function (entry) {
        entry[2].forEach(function (row) {
          if (row.Progress_Input_Initialized === true || String(row.Progress_Input_Initialized || '').toUpperCase() === 'TRUE') return;
          entry[3][String(row[entry[1]])] = {
            Reported_Planned_Progress: row.Planned_Progress == null ? '' : row.Planned_Progress,
            Reported_Actual_Progress: row.Actual_Progress == null ? '' : row.Actual_Progress,
            Progress_Input_Initialized: true
          };
        });
        initializeExecutionProgressInputs_(entry[0], entry[1], entry[2]);
      });

      const hierarchyResult = calculateExecutionHierarchyProgress_(
        pid, method, mainWbsList, activities, executionSubActivities, executionTasks, acceptedQuantityByExecutionNode
      );
      [
        [hierarchyResult.activityUpdates, progressExpectedAfter.activities],
        [hierarchyResult.subActivityUpdates, progressExpectedAfter.subActivities],
        [hierarchyResult.mainUpdates, progressExpectedAfter.mainWbs]
      ].forEach(function (entry) {
        entry[0].forEach(function (item) {
          const id = String(item.id || '').trim();
          entry[1][id] = Object.assign({}, entry[1][id] || {}, item.updates || {});
        });
      });
      if (hierarchyResult.activityUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', hierarchyResult.activityUpdates);
      if (hierarchyResult.subActivityUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', hierarchyResult.subActivityUpdates);
      if (hierarchyResult.mainUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', hierarchyResult.mainUpdates);
      const projectProgressPatch = {
        Overall_Planned_Progress: hierarchyResult.overallPlanned,
        Overall_Actual_Progress: hierarchyResult.overallActual,
        Updated_At: getNowTimestamp_()
      };
      progressExpectedAfter.project[pid] = projectProgressPatch;
      updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, projectProgressPatch);
      return {
        projectId: pid, method: method,
        overallPlanned: hierarchyResult.overallPlanned, overallActual: hierarchyResult.overallActual,
        mainUpdated: hierarchyResult.mainUpdated, activityUpdated: hierarchyResult.activityUpdated,
        subActivityUpdated: hierarchyResult.subActivityUpdated, taskCount: hierarchyResult.taskCount
      };
    }

    progressSnapshots = {
      project: Object.assign({}, project),
      mainWbs: mainWbsList.map(row => Object.assign({}, row)),
      // Only active Main WBS and Activity progress snapshots are restored.
    };

    const progressValue = value => {
      if (value === null || value === undefined || String(value).trim() === '') return null;
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric >= 0 && numeric <= 100 ? numeric : null;
    };
    const nonNegativeValue = value => {
      if (value === null || value === undefined || String(value).trim() === '') return null;
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
    };
    const positiveValue = value => {
      const numeric = nonNegativeValue(value);
      return numeric !== null && numeric > 0 ? numeric : null;
    };

    // A weighted metric is unavailable if any included child lacks either
    // its required weight or its measured progress. Zero is a valid value.
    const weightedMetric = (items, weightField, progressField) => {
      if (!items || !items.length) return null;
      let weightSum = 0;
      let earned = 0;
      for (const item of items) {
        const weight = nonNegativeValue(item && item[weightField]);
        const progress = progressValue(item && item[progressField]);
        if (weight === null || progress === null) return null;
        weightSum += weight;
        earned += weight * progress;
      }
      if (!Number.isFinite(weightSum) || weightSum <= 0 || !Number.isFinite(earned)) return null;
      return Number((earned / weightSum).toFixed(2));
    };

    if (method === 'Manually Approved WBS Weights') {
      // Sibling allocations are percentages of their immediate parent.
      const assert100 = (items, field, label) => {
        if (!items.length) return;
        let total = 0;
        for (const item of items) {
          const value = nonNegativeValue(item && item[field]);
          if (value === null || value > 100) {
            throw new Error(label + ': weights must be numeric values between 0 and 100%.');
          }
          total += value;
        }
        if (!Number.isFinite(total) || Math.abs(total - 100) > 0.01) {
          throw new Error(label + ': manually assigned sibling weights total ' +
            total.toFixed(2) + '%. They must total exactly 100%. No automatic normalization was applied.');
        }
      };

      assert100(mainWbsList, 'WBS_Weight', 'Main WBS allocation');
      const mainUpdates = [];
      mainWbsList.forEach(main => {
        const mid = String(main.Main_WBS_ID || '').trim();
        const childRows = activities.filter(activity =>
          String(activity.__Effective_Main_WBS_ID || activity.Main_WBS_ID || '').trim() === mid
        ).map(activity => ({
          weight: activity.Activity_Weight,
          planned: activity.Planned_Progress,
          actual: activity.Actual_Progress
        }));
        if (childRows.length) {
          assert100(childRows, 'weight', 'Children of Main WBS ' + mid);
          main.Planned_Progress = weightedMetric(childRows.map(row => ({
            weight: row.weight, progress: row.planned
          })), 'weight', 'progress');
          main.Actual_Progress = weightedMetric(childRows.map(row => ({
            weight: row.weight, progress: row.actual
          })), 'weight', 'progress');
        } else {
          main.Planned_Progress = null;
          main.Actual_Progress = null;
        }
        mainUpdates.push({ id: main.Main_WBS_ID, updates: {
          Planned_Progress: main.Planned_Progress, Actual_Progress: main.Actual_Progress
        }});
      });
      mainUpdates.forEach(function (item) {
        progressExpectedAfter.mainWbs[String(item.id || '').trim()] = Object.assign(
          {}, progressExpectedAfter.mainWbs[String(item.id || '').trim()] || {}, item.updates || {});
      });
      if (mainUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainUpdates);

      const overallPlanned = weightedMetric(mainWbsList, 'WBS_Weight', 'Planned_Progress');
      const overallActual = weightedMetric(mainWbsList, 'WBS_Weight', 'Actual_Progress');
      const projectProgressPatch = {
        Overall_Planned_Progress: overallPlanned,
        Overall_Actual_Progress: overallActual,
        Updated_At: getNowTimestamp_()
      };
      progressExpectedAfter.project[pid] = projectProgressPatch;
      updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, projectProgressPatch);
      return {
        projectId: pid, method: method,
        overallPlanned: overallPlanned, overallActual: overallActual,
        overallEarnedWeight: overallActual,
        mainUpdated: mainUpdates.length, subUpdated: 0, subSubUpdated: 0
      };
    }

    const getItemWeight = (item, isActivity) => {
      if (method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment') return positiveValue(item && item.Target_Quantity);
      if (method === 'Duration-Based Weighting') return positiveValue(item && item.Baseline_Duration);
      return nonNegativeValue(item && (isActivity ? item.Activity_Weight : item.WBS_Weight));
    };

    const computeWeightedAvg = (items, isActivity) => {
      if (!items || !items.length) return null;
      const calculate = field => {
        let weightSum = 0;
        let weighted = 0;
        for (const item of items) {
          const weight = getItemWeight(item, isActivity);
          if (weight === null) return null;
          let progress = progressValue(item && item[field]);
          if (field === 'Actual_Progress' && (isActivity || item.__isActivity === true) &&
              (method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment')) {
            const target = positiveValue(item && item.Target_Quantity);
            const actualQuantity = method === 'Accepted Quantity-Based Accomplishment'
              ? nonNegativeValue(acceptedQuantityByExecutionNode['ACTIVITY:' + String(item.Activity_ID || '').trim()] == null
                ? 0 : acceptedQuantityByExecutionNode['ACTIVITY:' + String(item.Activity_ID || '').trim()])
              : nonNegativeValue(item && item.Actual_Quantity);
            if (target === null || actualQuantity === null) return null;
            progress = Math.min(100, Number(((actualQuantity / target) * 100).toFixed(2)));
          }
          if (progress === null) return null;
          weightSum += weight;
          weighted += progress * weight;
        }
        if (!Number.isFinite(weightSum) || weightSum <= 0 || !Number.isFinite(weighted)) return null;
        return Number((weighted / weightSum).toFixed(2));
      };
      return { planned: calculate('Planned_Progress'), actual: calculate('Actual_Progress') };
    };

    // Activity-level records roll directly into Main WBS.
    const mainUpdates = [];
    mainWbsList.forEach(main => {
      const mid = String(main.Main_WBS_ID || '').trim();
      const combined = activities.filter(activity =>
        String(activity.__Effective_Main_WBS_ID || activity.Main_WBS_ID || '').trim() === mid
      ).map(activity => ({
        Activity_ID: activity.Activity_ID,
        Planned_Progress: activity.Planned_Progress, Actual_Progress: activity.Actual_Progress,
        WBS_Weight: activity.Activity_Weight, Target_Quantity: activity.Target_Quantity,
        Actual_Quantity: activity.Actual_Quantity, Baseline_Duration: activity.Baseline_Duration, __isActivity: true
      }));
      const roll = computeWeightedAvg(combined, false);
      main.Planned_Progress = roll ? roll.planned : null;
      main.Actual_Progress = roll ? roll.actual : null;
      mainUpdates.push({ id: main.Main_WBS_ID, updates: {
        Planned_Progress: main.Planned_Progress, Actual_Progress: main.Actual_Progress
      }});
    });
    mainUpdates.forEach(function (item) {
      progressExpectedAfter.mainWbs[String(item.id || '').trim()] = Object.assign(
        {}, progressExpectedAfter.mainWbs[String(item.id || '').trim()] || {}, item.updates || {});
    });
    if (mainUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainUpdates);

    // Main WBS -> Project. No active work or incomplete inputs means unavailable,
    // not a stale value or an invented zero.
    let projectRoll = computeWeightedAvg(mainWbsList, false);
    if (!mainWbsList.length && activities.length) projectRoll = computeWeightedAvg(activities, true);
    const finalPlanned = projectRoll ? projectRoll.planned : null;
    const finalActual = projectRoll ? projectRoll.actual : null;
    const projectProgressPatch = {
      Overall_Planned_Progress: finalPlanned,
      Overall_Actual_Progress: finalActual,
      Updated_At: getNowTimestamp_()
    };
    progressExpectedAfter.project[pid] = projectProgressPatch;
    updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, projectProgressPatch);
    return {
      projectId: pid, method: method,
      overallPlanned: finalPlanned, overallActual: finalActual,
      mainUpdated: mainUpdates.length, subUpdated: 0, subSubUpdated: 0
    };
  } catch (error) {
    const rollbackErrors = [];
    function attemptProgressRollback(label, action) {
      try { action(); } catch (rollbackError) {
        rollbackErrors.push(label + ': ' + rollbackError.message);
      }
    }
    if (progressSnapshots) {
      attemptProgressRollback('Main WBS progress', function () {
        restoreProgressRowsIfUnchanged_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID',
          progressSnapshots.mainWbs, progressExpectedAfter.mainWbs, pid);
      });
      attemptProgressRollback('Activity progress and preserved inputs', function () {
        restoreProgressRowsIfUnchanged_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID',
          progressSnapshots.activities, progressExpectedAfter.activities, pid);
      });
      attemptProgressRollback('Sub-Activity progress and preserved inputs', function () {
        restoreProgressRowsIfUnchanged_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID',
          progressSnapshots.subActivities, progressExpectedAfter.subActivities, pid);
      });
      attemptProgressRollback('Task preserved inputs', function () {
        restoreProgressRowsIfUnchanged_(DB_CONFIG.TABS.TASKS, 'Task_ID',
          progressSnapshots.tasks, progressExpectedAfter.tasks, pid);
      });
      attemptProgressRollback('Project progress', function () {
        const before = [progressSnapshots.project];
        restoreProgressRowsIfUnchanged_(DB_CONFIG.TABS.PROJECTS, 'Project_ID',
          before, progressExpectedAfter.project, pid);
      });
    }
    if (rollbackErrors.length) {
      throw new Error('Project progress recalculation failed and rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Additive, repeatable schema migration for RBAC and the revised execution
 * hierarchy. Run manually from the Apps Script editor after reviewing the
 * backup copy created by this function. Existing headers and records are kept.
 */
/**
 * Additive Phase 4 ledger-only migration. This deliberately avoids DriveApp,
 * backup creation, destructive reset routines, and changes to existing tables.
 * Run only against an explicitly selected non-production test spreadsheet
 * until a separately authorized database migration window is approved.
 */
function runPMPhase4IdempotencyMigration_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const name = DB_CONFIG.TABS.API_REQUEST_LEDGER;
    const headers = [
      'Request_ID', 'Scope_Key', 'Endpoint', 'Actor_ID', 'Project_ID', 'Idempotency_Key',
      'Payload_Fingerprint', 'Status', 'Response_JSON', 'Created_At', 'Updated_At',
      'Expires_At', 'Failure_Message'
    ];
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      return { success: true, created: true, sheet: name, headers: headers.slice(), rowsPreserved: 0 };
    }
    if (sheet.getLastRow() === 0 && sheet.getLastColumn() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      return { success: true, created: false, initialized: true, sheet: name, headers: headers.slice(), rowsPreserved: 0 };
    }
    const width = sheet.getLastColumn();
    if (width !== headers.length) {
      throw new Error('API_Request_Ledger already exists with an unexpected column count. No changes were made.');
    }
    const actual = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (v) { return String(v || '').trim(); });
    if (headers.some(function (header, index) { return actual[index] !== header; })) {
      throw new Error('API_Request_Ledger header mismatch. No changes were made.');
    }
    return {
      success: true, created: false, initialized: false, sheet: name,
      headers: headers.slice(), rowsPreserved: Math.max(0, sheet.getLastRow() - 1)
    };
  } finally {
    lock.releaseLock();
  }
}

function runPMSecurityMigration_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    const backupName = ss.getName() + '_PRE_RBAC_MIGRATION_' + stamp;
    const backupFile = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy(backupName);
    const report = { backupName: backupName, backupId: backupFile.getId(), createdSheets: [], addedColumns: {}, permissionSeed: '', trustedAdminAllowlistSeeded: false, legacyDependenciesMigrated: 0 };
    const requiredExistingTabs = [DB_CONFIG.TABS.PROJECTS, DB_CONFIG.TABS.USERS, DB_CONFIG.TABS.MAIN_WBS, DB_CONFIG.TABS.ACTIVITIES, DB_CONFIG.TABS.DEPENDENCIES, DB_CONFIG.TABS.PROGRESS_UPDATES, DB_CONFIG.TABS.WEEKLY_REPORTS];
    const missingExistingTabs = requiredExistingTabs.filter(function (name) { return !ss.getSheetByName(name); });
    if (missingExistingTabs.length) throw new Error('Migration preflight failed. Required existing sheets are missing: ' + missingExistingTabs.join(', ') + '. No schema changes were applied.');
    const scriptProps = PropertiesService.getScriptProperties();
    if (!scriptProps.getProperty('PM_ADMIN_EMAILS')) {
      // Never bootstrap trusted administrator identity from editable sheet data.
      // A project maintainer must set PM_INITIAL_ADMIN_EMAILS in Script Properties
      // and run initializeFirstAdministrator from the Apps Script editor.
      report.trustedAdminAllowlistSeeded = false;
      report.trustedAdminWarning = "Trusted administrator allowlist is not configured. Before deployment, set the PM_INITIAL_ADMIN_EMAILS Script Property and run initializeFirstAdministrator from the Apps Script editor as the script owner. Database Role_Name values are not accepted as proof of administrator identity.";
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
      'Assigned_Project_IDs', 'Is_Active', 'Created_At', 'Updated_At',
      'Role_ID', 'Department_Or_Team'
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
    // Revised execution hierarchy: Project > Main WBS > Activity > Sub-Activity > Task.
    // Migration writes are limited to current source-defined hierarchy tables.
    // Existing Activity rows remain stable schedule/control records at level 2.
    ensureSheetAndHeaders(DB_CONFIG.TABS.ACTIVITIES, [
      'Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days', 'Created_By_Email', 'Updated_By_Email',
      'Reported_Planned_Progress', 'Reported_Actual_Progress', 'Progress_Input_Initialized'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.SUB_ACTIVITIES, [
      'Sub_Activity_ID', 'Project_ID', 'Main_WBS_ID', 'Activity_ID', 'Sub_Activity_Code',
      'Sub_Activity_Name', 'Description', 'Sequence', 'Responsible_Person', 'Unit',
      'Target_Quantity', 'Actual_Quantity', 'Activity_Weight', 'Baseline_Start_Date',
      'Baseline_Finish_Date', 'Baseline_Duration', 'Actual_Start_Date', 'Actual_Finish_Date',
      'Actual_Duration', 'Planned_Progress', 'Actual_Progress', 'Status', 'Is_Archived',
      'Created_By', 'Created_At', 'Updated_By', 'Updated_At',
      'Reported_Planned_Progress', 'Reported_Actual_Progress', 'Progress_Input_Initialized'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.TASKS, [
      'Task_ID', 'Project_ID', 'Parent_Type', 'Parent_ID', 'Main_WBS_ID', 'Activity_ID', 'Sub_Activity_ID', 'Task_Code',
      'Task_Name', 'Description', 'Sequence', 'Assigned_To_User_ID', 'Assigned_To_Email',
      'Unit', 'Target_Quantity', 'Actual_Quantity', 'Task_Weight', 'Baseline_Start_Date',
      'Baseline_Finish_Date', 'Baseline_Duration', 'Actual_Start_Date', 'Actual_Finish_Date',
      'Actual_Duration', 'Planned_Progress', 'Actual_Progress', 'Status', 'Is_Archived',
      'Created_By', 'Created_At', 'Updated_By', 'Updated_At',
      'Reported_Planned_Progress', 'Reported_Actual_Progress', 'Progress_Input_Initialized'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.DEPENDENCIES, [
      'Is_Active', 'Created_By', 'Created_At', 'Updated_By', 'Updated_At'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROGRESS_UPDATES, [
      'Submitted_By_Email'
    ], false);
    ensureSheetAndHeaders(DB_CONFIG.TABS.WEEKLY_REPORTS, [
      'Project_Status', 'Key_Accomplishments', 'Activities_Completed',
      'Planned_Activities', 'Major_Concerns', 'Risks_and_Issues',
      'Management_Attention_Required', 'Submitted_By', 'Submission_Date'
    ], false);

    // Phase 3 calendar catalog and project assignment history are additive.
    // Definitions are immutable by Calendar_ID + Version; assignments are append-only.
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROJECT_CALENDARS, [
      'Calendar_Version_ID', 'Calendar_ID', 'Version', 'Definition_JSON',
      'Definition_Hash', 'Created_By', 'Created_At', 'Change_Reason'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.PROJECT_CALENDAR_ASSIGNMENTS, [
      'Calendar_Assignment_ID', 'Project_ID', 'Calendar_ID', 'Calendar_Version',
      'Assignment_Version', 'Status', 'Effective_From', 'Effective_To',
      'Assigned_By', 'Assigned_At', 'Supersedes_Assignment_ID'
    ], true);

    ensureSheetAndHeaders(DB_CONFIG.TABS.CHANGE_REQUESTS, [
      'Change_Request_ID', 'Project_ID', 'Title', 'Description', 'Rationale', 'Status',
      'Requested_By', 'Requested_At', 'Impact_Assessment_JSON', 'Supporting_Document_IDs_JSON',
      'Source_Baseline_ID', 'Source_Baseline_Revision', 'Approved_Baseline_ID',
      'Approved_Baseline_Revision', 'Decision', 'Decision_By', 'Decision_At',
      'Created_At', 'Updated_At'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.CHANGE_APPROVALS, [
      'Change_Approval_ID', 'Project_ID', 'Change_Request_ID', 'Stage_Key', 'Stage_Order',
      'Required_Role', 'Assigned_To', 'Status', 'Decision', 'Decision_By', 'Decision_At',
      'Comments', 'Delegated_From', 'Due_At', 'Skip_Reason'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.UNIFIED_ACTIONS, [
      'Action_ID', 'Project_ID', 'Source_Module', 'Source_Record_ID', 'Action_Type',
      'Title', 'Description', 'Owner_User_ID', 'Owner_Email', 'Priority', 'Due_Date',
      'Status', 'Escalation_Level', 'Evidence_Document_IDs_JSON', 'Created_By',
      'Created_At', 'Updated_By', 'Updated_At', 'Closed_By', 'Closed_At'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.MEETINGS, [
      'Meeting_ID', 'Project_ID', 'Meeting_Type', 'Title', 'Meeting_Date',
      'Chair_Email', 'Attendees_JSON', 'Agenda_JSON', 'Minutes', 'Decisions_JSON',
      'Status', 'Cancellation_Reason', 'Created_By', 'Created_At', 'Updated_By', 'Updated_At',
      'Held_By', 'Held_At', 'Closed_By', 'Closed_At'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.DOCUMENT_REGISTER, [
      'Document_Record_ID', 'Project_ID', 'Document_Number', 'Title', 'Document_Type',
      'Revision', 'Status', 'Transmittal_Number', 'Transmittal_Issued_By', 'Transmittal_Issued_At',
      'Transmittal_Received_By', 'Transmittal_Received_At', 'Transmittal_Receipt_Comments',
      'Reviewer_Comments', 'Submitted_By', 'Submitted_At',
      'Reviewed_By', 'Reviewed_At', 'Approved_By', 'Approved_At', 'Expiry_Date', 'Drive_File_ID', 'Supersedes_Document_Record_ID',
      'Created_By', 'Created_At', 'Updated_At'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_INSPECTIONS, [
      'Inspection_ID', 'Project_ID', 'Activity_ID', 'WBS_ID', 'ITP_Reference',
      'Checklist_Revision', 'Inspection_Type', 'Requested_By', 'Requested_At',
      'Inspection_Date', 'Inspector', 'Result', 'Evidence_Document_IDs_JSON', 'Status'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_NCR, [
      'NCR_ID', 'Project_ID', 'Inspection_ID', 'Activity_ID', 'WBS_ID',
      'Description', 'Severity', 'Containment_Status', 'Root_Cause', 'Disposition',
      'Status', 'Raised_By', 'Raised_At', 'Verified_By', 'Verified_At',
      'Closure_Evidence_JSON'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_ACTIONS, [
      'Quality_Action_ID', 'Project_ID', 'NCR_ID', 'Action_Type', 'Description',
      'Owner_User_ID', 'Owner_Email', 'Due_Date', 'Status', 'Verification_Method', 'Verified_By',
      'Verified_At', 'Evidence_Document_IDs_JSON'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_ACCEPTANCE, [
      'Acceptance_ID', 'Project_ID', 'Activity_ID', 'Sub_Activity_ID', 'Task_ID', 'Execution_Node_Type', 'Execution_Node_ID', 'WBS_ID', 'Acceptance_Type',
      'Accepted_Quantity', 'Unit', 'Accepted_By', 'Accepted_At',
      'Evidence_Document_IDs_JSON', 'Status'
    ], true);

    // Governed EVM source records are separate from aggregate Financial_Monitoring
    // totals. They preserve approved time-phased PV, objective EV evidence, and
    // period-dated AC in an explicit currency; no aggregate is silently reused.
    ensureSheetAndHeaders(DB_CONFIG.TABS.EVM_COST_BASELINES, [
      'Cost_Baseline_ID', 'Project_ID', 'Baseline_Revision', 'Status',
      'Currency_Code', 'Budget_At_Completion', 'Time_Phased_Periods_JSON', 'Definition_Hash',
      'Source_Change_Request_ID', 'Approved_By', 'Approved_At',
      'Created_By', 'Created_At', 'Updated_At', 'Supersedes_Cost_Baseline_ID',
      'Record_Revision'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, [
      'EV_Evidence_ID', 'Project_ID', 'Cost_Baseline_ID', 'Baseline_Revision', 'Activity_ID', 'Sub_Activity_ID', 'Task_ID', 'WBS_ID',
      'Control_Period', 'Evidence_Date', 'Measurement_Method',
      'Earned_Value_Amount', 'Currency_Code', 'Source_Acceptance_ID',
      'Evidence_Document_IDs_JSON', 'Approval_Status', 'Submitted_By',
      'Submitted_At', 'Approved_By', 'Approved_At', 'Record_Revision'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.EVM_ACTUAL_COSTS, [
      'Actual_Cost_ID', 'Project_ID', 'Cost_Baseline_ID', 'Baseline_Revision', 'Cost_Date', 'Control_Period',
      'Cost_Category', 'Description', 'Actual_Cost_Amount', 'Currency_Code',
      'Source_Financial_ID', 'Evidence_Document_IDs_JSON', 'Approval_Status',
      'Submitted_By', 'Submitted_At', 'Approved_By', 'Approved_At',
      'Record_Revision'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS, [
      'EVM_Period_ID', 'Project_ID', 'Cost_Baseline_ID', 'Baseline_Revision',
      'Control_Period', 'Period_Start', 'Period_End', 'As_Of_Date',
      'Measurement_Method', 'Metric_Basis', 'Earned_Value_Evidence_IDs_JSON',
      'Actual_Cost_Record_IDs_JSON', 'Currency_Code', 'Planned_Value',
      'Earned_Value', 'Actual_Cost', 'Schedule_Variance', 'Cost_Variance',
      'Schedule_Performance_Index', 'Cost_Performance_Index',
      'Estimate_At_Completion', 'Estimate_To_Complete', 'Variance_At_Completion', 'Forecast_Method',
      'Status', 'Calculated_By', 'Calculated_At', 'Record_Revision'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, [
      'EVM_Control_ID', 'Project_ID', 'Cost_Baseline_ID', 'Baseline_Revision',
      'Control_Period', 'Period_Start', 'Period_End', 'As_Of_Date', 'Currency_Code',
      'Measurement_Method', 'Declared_EV_Evidence_Count', 'Declared_Earned_Value_Total',
      'Declared_Actual_Cost_Count', 'Declared_Actual_Cost_Total', 'Reconciliation_Note',
      'Evidence_Document_IDs_JSON', 'Status', 'Submitted_By', 'Submitted_At',
      'Approved_By', 'Approved_At', 'Record_Revision'
    ], true);
    ensureSheetAndHeaders(DB_CONFIG.TABS.CHANGE_SET_JOURNAL, [
      'Change_Set_ID', 'Project_ID', 'Change_Request_ID', 'Actor_ID', 'Status',
      'Operations_JSON', 'Request_Fingerprint', 'Failure_Message', 'Rollback_Errors_JSON',
      'Created_At', 'Updated_At', 'Before_Images_Hash', 'Reconciliation_Outcome', 'Reconciliation_Evidence_Hash',
      'Reconciliation_Previous_Status', 'Reconciled_By', 'Reconciled_At'
    ], true);

    // Phase 4 durable replay ledger. Existing operational data is not modified.
    ensureSheetAndHeaders(DB_CONFIG.TABS.API_REQUEST_LEDGER, [
      'Request_ID', 'Scope_Key', 'Endpoint', 'Actor_ID', 'Project_ID', 'Idempotency_Key',
      'Payload_Fingerprint', 'Status', 'Response_JSON', 'Created_At', 'Updated_At',
      'Expires_At', 'Failure_Message'
    ], true);

    // Optimistic revisions and change provenance are additive metadata on the
    // seven canonical module tables used by the approved change-set adapter.
    const changeSetRevisionTables = [
      [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'],
      [DB_CONFIG.TABS.FINANCIAL, 'Financial_ID'],
      [DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID'],
      [DB_CONFIG.TABS.RISKS, 'Risk_ID'],
      [DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID'],
      [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID']
    ];
    changeSetRevisionTables.forEach(function (entry) {
      ensureSheetAndHeaders(entry[0], [
        'Record_Revision', 'Change_Set_ID', 'Change_Request_ID', 'Updated_By', 'Updated_At'
      ], false);
      (getTableRecords_(entry[0]) || []).forEach(function (row) {
        const recordId = String(row[entry[1]] || '').trim();
        if (!recordId) return;
        if (!Number.isInteger(Number(row.Record_Revision)) || Number(row.Record_Revision) < 1) {
          updateRecordById_(entry[0], entry[1], recordId, { Record_Revision: 1 });
        }
      });
    });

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

    // Migration does not import or transform retired hierarchy data.
    // Compatibility readers resolve them only when an existing Activity still references one.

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
        const status = String(a.Assignment_Status || 'Active').trim().toLowerCase();
        const flag = a.Is_Active === undefined || a.Is_Active === '' ? true : isTruthySheetFlag_(a.Is_Active);
        return matches && flag && !['inactive', 'revoked', 'removed', 'false', '0'].includes(status);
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
      const active = a.Is_Active === undefined || a.Is_Active === '' ? true : isTruthySheetFlag_(a.Is_Active);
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

    // Migrate legacy predecessor fields into the normalized dependency table without duplicating active links.
    const dependencyRows = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
    const activityRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || [];
    const activityById = {};
    activityRows.forEach(function (a) { activityById[String(a.Activity_ID)] = a; });
    activityRows.forEach(function (a) {
      const predecessorId = String(a.Predecessor_ID || '').trim();
      if (!predecessorId) return;
      const predecessor = activityById[predecessorId];
      if (!predecessor || String(predecessor.Project_ID) !== String(a.Project_ID)) return;
      const hasActive = dependencyRows.some(function (d) {
        const active = d.Is_Active === undefined || d.Is_Active === '' || isTruthySheetFlag_(d.Is_Active);
        return active && String(d.Project_ID) === String(a.Project_ID) && String(d.Predecessor_ID) === predecessorId && String(d.Successor_ID) === String(a.Activity_ID);
      });
      if (hasActive) return;
      insertRecord_(DB_CONFIG.TABS.DEPENDENCIES, {
        Dependency_ID: generateNextId_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', 'DEP', 4),
        Project_ID: a.Project_ID, Predecessor_ID: predecessorId, Successor_ID: a.Activity_ID,
        Dependency_Type: a.Dependency_Type || 'FS', Lag_Or_Lead_Days: Number(a.Lag_Or_Lead_Days) || 0,
        Is_Active: 'TRUE', Created_By: a.Created_By_Email || '', Created_At: a.Created_Date || getNowTimestamp_(),
        Updated_By: a.Updated_By_Email || '', Updated_At: a.Updated_Date || getNowTimestamp_(),
        Remarks: 'Migrated from legacy Schedule Activity predecessor field'
      });
      report.legacyDependenciesMigrated++;
    });

    const projectStatusById = {};
    projectRows.forEach(function (r) { projectStatusById[String(r.Project_ID)] = r.Project_Status || ''; });
    (getTableRecords_(DB_CONFIG.TABS.WEEKLY_REPORTS) || []).forEach(function (r) {
      fillBlankFields(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', r, {
        Project_Status: projectStatusById[String(r.Project_ID)] || '',
        Key_Accomplishments: r.Accomplishments || '',
        Activities_Completed: r.Ongoing_Activities || '',
        Planned_Activities: r.Next_Steps || r.Pending_Activities || '',
        Major_Concerns: r.Issues_Encountered || '',
        Risks_and_Issues: r.Issues_Encountered || '',
        Management_Attention_Required: r.Management_Support_Needed || '',
        Submitted_By: r.Responsible_Team_Lead || '',
        Submission_Date: r.Created_At || r.Updated_At || ''
      });
    });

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


/**
 * Public Apps Script editor entry point for the controlled Phase 3 schema migration.
 * Keep the implementation private so callers use this explicit reviewed entry point.
 * This function performs writes and must only be run against a disposable test copy
 * until the test-copy acceptance checks and release approval are complete.
 */
function runPMSecurityMigration() {
  return runPMSecurityMigration_();
}
