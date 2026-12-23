/**
 * Owner-run, read-only database schema evidence collector.
 *
 * Run manually from the container-bound master spreadsheet's Apps Script
 * editor. This function reads sheet names, dimensions and row-1 headers only.
 * It does not write cells, create files, acquire locks, send mail, or mutate
 * spreadsheet structure/data.
 *
 * The result is evidence for review, not migration authorization.
 */
function runPMSDatabaseSchemaReadOnlyAudit() {
  var ss = getMasterSpreadsheet_();
  if (!ss || typeof ss.getSheets !== 'function') {
    throw new Error('BOUND_SPREADSHEET_UNAVAILABLE');
  }

  var schema = getPMSDatabaseSchema_();
  var actualSheets = ss.getSheets();
  var actualNames = actualSheets.map(function(sheet) { return sheet.getName(); });
  var sheetByName = {};
  actualSheets.forEach(function(sheet) { sheetByName[sheet.getName()] = sheet; });

  var inventory = [];
  var headersByTab = {};
  var tabReports = [];

  schema.tabs.forEach(function(tab) {
    var sheet = sheetByName[tab.name];
    if (!sheet) {
      tabReports.push({
        name: tab.name,
        required: tab.required,
        present: false,
        lastRow: 0,
        lastColumn: 0,
        headers: [],
        headerCount: 0
      });
      if (['Projects', 'Activity', 'Task', 'Progress_Updates', 'Weekly_Reports'].indexOf(tab.name) !== -1) {
        headersByTab[tab.name] = null;
      }
      return;
    }

    var lastRow = sheet.getLastRow();
    var lastColumn = sheet.getLastColumn();
    var headers = lastColumn > 0
      ? sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(function(value) {
          return String(value == null ? '' : value).trim();
        })
      : [];

    var item = {
      name: tab.name,
      required: tab.required,
      present: true,
      lastRow: lastRow,
      lastColumn: lastColumn,
      dataRowCount: Math.max(0, lastRow - 1),
      headers: headers,
      headerCount: headers.length,
      expectedHeaderCount: tab.headers.length,
      headerMatch: headers.length === tab.headers.length &&
        headers.every(function(header, index) { return header === tab.headers[index]; })
    };
    inventory.push(item);
    tabReports.push(item);
    if (['Projects', 'Activity', 'Task', 'Progress_Updates', 'Weekly_Reports'].indexOf(tab.name) !== -1) {
      headersByTab[tab.name] = headers;
    }
  });

  var migrationPreflight = buildPMSDatabaseSchemaMigrationPreflight_(headersByTab);
  var workbookOnlyNames = ['Roles', 'Import_Export_History'];
  var workbookOnly = workbookOnlyNames.map(function(name) {
    var sheet = sheetByName[name];
    return {
      name: name,
      present: Boolean(sheet),
      lastRow: sheet ? sheet.getLastRow() : 0,
      lastColumn: sheet ? sheet.getLastColumn() : 0
    };
  });

  var missingOptionalTabs = schema.tabs.filter(function(tab) {
    return !tab.required && actualNames.indexOf(tab.name) === -1;
  }).map(function(tab) { return tab.name; });
  var missingRequiredTabs = schema.tabs.filter(function(tab) {
    return tab.required && actualNames.indexOf(tab.name) === -1;
  }).map(function(tab) { return tab.name; });
  var extraTabs = actualNames.filter(function(name) {
    return schema.tabs.every(function(tab) { return tab.name !== name; });
  });

  var mismatchDetails = tabReports.filter(function(tab) {
    return tab.present && !tab.headerMatch;
  }).map(function(tab) {
    var expected = schema.tabs.filter(function(item) { return item.name === tab.name; })[0].headers;
    var actual = tab.headers;
    var expectedSet = {};
    var actualSet = {};
    expected.forEach(function(value) { expectedSet[value] = true; });
    actual.forEach(function(value) { actualSet[value] = true; });
    var seen = {};
    var duplicates = actual.filter(function(value) {
      if (seen[value]) return true;
      seen[value] = true;
      return false;
    });
    return {
      name: tab.name,
      expectedHeaderCount: expected.length,
      actualHeaderCount: actual.length,
      missingHeaders: expected.filter(function(value) { return !actualSet[value]; }),
      unexpectedHeaders: actual.filter(function(value) { return value && !expectedSet[value]; }),
      blankHeaderPositions: actual.map(function(value, index) { return value ? null : index + 1; }).filter(function(value) { return value !== null; }),
      duplicateHeaders: duplicates,
      expectedHeaders: expected,
      actualHeaders: actual
    };
  });

  var report = {
    auditType: 'PMS_DATABASE_SCHEMA_READ_ONLY_AUDIT',
    auditVersion: 1,
    schemaVersion: schema.version,
    schemaSource: schema.source,
    auditedAt: new Date().toISOString(),
    spreadsheet: {
      name: ss.getName(),
      id: ss.getId(),
      url: ss.getUrl()
    },
    executionMode: 'READ_ONLY',
    mutationPerformed: false,
    liveMutationAuthorized: false,
    summary: {
      applicationTabCountExpected: schema.tabs.length,
      applicationTabsPresent: inventory.length,
      missingRequiredTabs: missingRequiredTabs,
      missingOptionalTabs: missingOptionalTabs,
      extraTabs: extraTabs,
      schemaHeaderMismatches: mismatchDetails.map(function(item) { return item.name; })
    },
    applicationTabs: tabReports,
    workbookOnlyTabs: workbookOnly,
    headerMismatchDetails: mismatchDetails,
    migrationPreflight: migrationPreflight
  };

  // Keep Apps Script execution logs readable. The returned report still
  // contains the complete 30-tab inventory and all ordered header arrays.
  var logReport = {
    auditType: report.auditType,
    auditVersion: report.auditVersion,
    schemaVersion: report.schemaVersion,
    auditedAt: report.auditedAt,
    spreadsheet: report.spreadsheet,
    executionMode: report.executionMode,
    mutationPerformed: report.mutationPerformed,
    liveMutationAuthorized: report.liveMutationAuthorized,
    summary: report.summary,
    workbookOnlyTabs: report.workbookOnlyTabs,
    headerMismatchDetails: report.headerMismatchDetails,
    migrationPreflight: report.migrationPreflight
  };
  Logger.log('PMS_DATABASE_SCHEMA_READ_ONLY_AUDIT_SUMMARY ' + JSON.stringify(logReport));
  return report;
}
