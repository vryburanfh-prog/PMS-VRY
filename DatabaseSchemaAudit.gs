/**
 * Read-only owner-controlled audit of a specific database spreadsheet.
 *
 * Run from the Apps Script editor as the configured database owner. Supply an
 * explicit ID or set PM_TEST_DATABASE_SPREADSHEET_ID for a no-argument editor run.
 * This function opens only that target, verifies Drive
 * ownership, and compares every tab and ordered header against the canonical
 * source manifest. It does not bind, repoint, initialize, or modify a sheet.
 */
function auditPmsDatabaseSchemaReadOnly_(spreadsheetId) {
  const manifest = validateFreshDatabaseManifest_(PMS_DATABASE_SCHEMA_MANIFEST_);
  const properties = PropertiesService.getScriptProperties();
  const expectedOwner = String(properties.getProperty('PM_DATABASE_BINDING_OWNER_EMAIL') || '').trim().toLowerCase();
  const effectiveEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  const activeEmail = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!expectedOwner || effectiveEmail !== expectedOwner || activeEmail !== expectedOwner) {
    throw new Error('Database schema audit is restricted to the configured owner running from the Apps Script editor.');
  }

  const targetId = String(spreadsheetId || properties.getProperty('PM_TEST_DATABASE_SPREADSHEET_ID') || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(targetId)) {
    throw new Error('Provide a valid spreadsheet ID or set PM_TEST_DATABASE_SPREADSHEET_ID for the read-only database schema audit.');
  }

  const spreadsheet = SpreadsheetApp.openById(targetId);
  if (!spreadsheet || String(spreadsheet.getId() || '') !== targetId) {
    throw new Error('Read-only database audit target identity verification failed.');
  }
  const fileOwner = DriveApp.getFileById(targetId).getOwner();
  const fileOwnerEmail = fileOwner ? String(fileOwner.getEmail() || '').trim().toLowerCase() : '';
  if (!fileOwnerEmail || fileOwnerEmail !== expectedOwner) {
    throw new Error('Read-only database audit target is not owned by the configured database owner.');
  }

  const actualSheets = spreadsheet.getSheets();
  const expectedNames = manifest.tables.map(table => table.sheetName).sort();
  const actualNames = Array.isArray(actualSheets)
    ? actualSheets.map(sheet => String(sheet.getName() || '')).sort()
    : [];
  const missingTabs = expectedNames.filter(name => actualNames.indexOf(name) === -1);
  const unexpectedTabs = actualNames.filter(name => expectedNames.indexOf(name) === -1);

  function hashHeaders_(headers) {
    const digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      JSON.stringify(headers),
      Utilities.Charset.UTF_8
    );
    return digest.map(value => ('0' + ((value + 256) % 256).toString(16)).slice(-2)).join('');
  }

  const tables = manifest.tables.map(table => {
    const sheet = spreadsheet.getSheetByName(table.sheetName);
    if (!sheet) {
      return {
        tableKey: table.tableKey,
        sheetName: table.sheetName,
        status: 'MISSING',
        expectedHeaderCount: table.headers.length,
        actualHeaderCount: 0,
        headerMatch: false,
        expectedHeaderHash: hashHeaders_(table.headers),
        actualHeaderHash: '',
        rowCount: null
      };
    }
    const lastColumn = sheet.getLastColumn();
    const actualHeaders = lastColumn > 0
      ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(value => String(value || '').trim())
      : [];
    const headerMatch = JSON.stringify(actualHeaders) === JSON.stringify(table.headers);
    const rowCount = Math.max(0, sheet.getLastRow() - 1);
    return {
      tableKey: table.tableKey,
      sheetName: table.sheetName,
      status: headerMatch ? 'MATCH' : 'HEADER_MISMATCH',
      expectedHeaderCount: table.headers.length,
      actualHeaderCount: actualHeaders.length,
      headerMatch: headerMatch,
      expectedHeaderHash: hashHeaders_(table.headers),
      actualHeaderHash: hashHeaders_(actualHeaders),
      rowCount: rowCount
    };
  });

  const hierarchy = manifest.architecture && manifest.architecture.executionHierarchy || [];
  const expectedHierarchy = ['Project', 'Module', 'Activity', 'Task', 'Sub-Task'];
  const hierarchyMatch = JSON.stringify(hierarchy) === JSON.stringify(expectedHierarchy);
  function readRecordsByKey_(tableKey) {
    const definition = manifest.tables.find(table => table.tableKey === tableKey);
    if (!definition) return null;
    const sheet = spreadsheet.getSheetByName(definition.sheetName);
    if (!sheet) return null;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    const values = sheet.getRange(1, 1, lastRow, sheet.getLastColumn()).getValues();
    const headers = values[0].map(value => String(value || '').trim());
    if (JSON.stringify(headers) !== JSON.stringify(definition.headers)) return null;
    return values.slice(1).filter(row => row.some(value => value !== '' && value !== null)).map(row => {
      const record = {};
      headers.forEach((header, index) => { record[header] = row[index]; });
      return record;
    });
  }
  const hierarchyDataIssues = [];
  const modules = readRecordsByKey_('MAIN_WBS');
  const activities = readRecordsByKey_('ACTIVITIES');
  const tasks = readRecordsByKey_('SUB_ACTIVITIES');
  const subTasks = readRecordsByKey_('TASKS');
  if ([modules, activities, tasks, subTasks].some(rows => rows === null)) {
    hierarchyDataIssues.push('Hierarchy data audit could not run because one or more required tabs are missing or have mismatched headers.');
  } else {
    const moduleById = new Map(modules.map(row => [String(row.Main_WBS_ID || '').trim(), row]));
    const activityById = new Map(activities.map(row => [String(row.Activity_ID || '').trim(), row]));
    const taskById = new Map(tasks.map(row => [String(row.Sub_Activity_ID || '').trim(), row]));
    activities.forEach(row => {
      const moduleId = String(row.Main_WBS_ID || '').trim();
      const module = moduleById.get(moduleId);
      if (!moduleId || !module || String(module.Project_ID || '').trim() !== String(row.Project_ID || '').trim()) {
        hierarchyDataIssues.push('Activity ' + String(row.Activity_ID || '(missing ID)') + ' has a missing, invalid, or cross-project Module parent.');
      }
    });
    tasks.forEach(row => {
      const activityId = String(row.Activity_ID || '').trim();
      const activity = activityById.get(activityId);
      const expectedModuleId = activity ? String(activity.Main_WBS_ID || '').trim() : '';
      if (!activityId || !activity || String(activity.Project_ID || '').trim() !== String(row.Project_ID || '').trim() ||
          !expectedModuleId || String(row.Main_WBS_ID || '').trim() !== expectedModuleId) {
        hierarchyDataIssues.push('Task ' + String(row.Sub_Activity_ID || '(missing ID)') + ' has a missing or inconsistent Activity/Module ancestry.');
      }
    });
    subTasks.forEach(row => {
      const taskId = String(row.Sub_Activity_ID || '').trim();
      const parentType = String(row.Parent_Type || '').trim().toUpperCase();
      const parentId = String(row.Parent_ID || '').trim();
      const task = taskById.get(taskId);
      const activity = task ? activityById.get(String(task.Activity_ID || '').trim()) : null;
      const moduleId = activity ? String(activity.Main_WBS_ID || '').trim() : '';
      if (parentType !== 'SUB_ACTIVITY' || !parentId || parentId !== taskId || !task ||
          String(task.Project_ID || '').trim() !== String(row.Project_ID || '').trim() ||
          String(row.Activity_ID || '').trim() !== String(task.Activity_ID || '').trim() ||
          !moduleId || String(row.Main_WBS_ID || '').trim() !== moduleId) {
        hierarchyDataIssues.push('Sub-Task ' + String(row.Task_ID || '(missing ID)') + ' violates the required single Task parent or has inconsistent ancestry.');
      }
    });
  }
  const hierarchyDataMatch = hierarchyDataIssues.length === 0;
  const headerMismatchTables = tables.filter(table => table.status === 'HEADER_MISMATCH').map(table => table.sheetName);
  const totalDataRows = tables.reduce((sum, table) => sum + (table.rowCount || 0), 0);
  return {
    success: missingTabs.length === 0 && unexpectedTabs.length === 0 && headerMismatchTables.length === 0 && hierarchyMatch && hierarchyDataMatch,
    hierarchyMatch: hierarchyMatch,
    expectedExecutionHierarchy: expectedHierarchy,
    actualExecutionHierarchy: hierarchy,
    hierarchyDataMatch: hierarchyDataMatch,
    hierarchyDataIssues: hierarchyDataIssues,
    readOnly: true,
    schemaVersion: manifest.manifestVersion,
    expectedTabCount: manifest.tables.length,
    actualTabCount: actualNames.length,
    missingTabs: missingTabs,
    unexpectedTabs: unexpectedTabs,
    headerMismatchTables: headerMismatchTables,
    totalDataRows: totalDataRows,
    tables: tables
  };
}


/**
 * Public Apps Script editor entry point for the read-only TEST database audit.
 * Results are written to the execution log for easy review and sharing.
 */
function runPmsDatabaseSchemaAudit() {
  const result = auditPmsDatabaseSchemaReadOnly_();
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}
