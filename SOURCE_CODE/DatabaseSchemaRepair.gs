/**
 * Controlled schema-v8 repair.
 *
 * The repair plan is derived from the complete canonical schema manifest.
 * It creates eligible missing required tabs, initializes genuinely empty
 * non-security schema tabs, and inserts every safe, unambiguous missing
 * expected header in canonical position. Existing rows are shifted with their columns;
 * values are not rewritten. Unknown workbook-only tabs are left untouched.
 * The production endpoint is hard-gated until final live-database acceptance.
 */

function buildPMSDatabaseSchemaRepairPlan_(spreadsheet) {
  var ss = spreadsheet || getMasterSpreadsheet_();
  var schema = getPMSDatabaseSchema_();
  var report = {
    schemaVersion:schema && schema.version, status:'BLOCKED', blockers:[],
    missingRequiredTabs:[], missingOptionalTabs:[], extraTabs:[],
    headerFindings:[], operations:[]
  };
  if (!schema || !Array.isArray(schema.tabs) || !schema.tabs.length) {
    report.blockers.push('CANONICAL_SCHEMA_MANIFEST_UNAVAILABLE');
    return report;
  }
  var actualSheets = ss.getSheets();
  var actualNames = actualSheets.map(function(sheet) { return sheet.getName(); });
  var sheetsByName = {};
  actualSheets.forEach(function(sheet) { sheetsByName[sheet.getName()] = sheet; });
  var securityCriticalTabs = ['Users','Auth_Credentials','Auth_Sessions','Role_Permissions','Audit_Logs'];
  var createOperations = [], initializeOperations = [], headerOperations = [];

  schema.tabs.forEach(function(tab) {
    var sheet = sheetsByName[tab.name];
    if (!sheet) {
      if (tab.required) {
        report.missingRequiredTabs.push(tab.name);
        if (securityCriticalTabs.indexOf(tab.name) !== -1) {
          report.blockers.push(tab.name + ':SECURITY_TAB_MISSING_REQUIRES_CONTROLLED_RECOVERY');
        } else {
          createOperations.push({type:'CREATE_REQUIRED_TAB',tab:tab.name,headers:tab.headers.slice(),expectedAfter:tab.headers.slice()});
        }
      } else {
        report.missingOptionalTabs.push(tab.name);
      }
      return;
    }
    var lastRow = sheet.getLastRow(), lastColumn = sheet.getLastColumn();
    if (lastRow < 1 && lastColumn < 1) {
      if (securityCriticalTabs.indexOf(tab.name) !== -1) {
        report.blockers.push(tab.name + ':EMPTY_SECURITY_TAB_REQUIRES_CONTROLLED_RECOVERY');
      } else {
        initializeOperations.push({type:'INITIALIZE_EMPTY_TAB',tab:tab.name,headers:tab.headers.slice(),expectedAfter:tab.headers.slice()});
      }
      return;
    }
    if (lastRow < 1 || lastColumn < 1) {
      report.blockers.push(tab.name + ':HEADER_ROW_MISSING_WITH_EXISTING_CONTENT');
      report.headerFindings.push({tab:tab.name,category:'MISSING_HEADER_ROW'});
      return;
    }
    var actual = sheet.getRange(1,1,1,lastColumn).getDisplayValues()[0].map(function(v){return String(v == null ? '' : v).trim();});
    var seen = {};
    var duplicate = actual.filter(function(h){if(seen[h]) return true; seen[h]=true; return false;});
    var blankPositions = actual.map(function(h,i){return h ? null : i+1;}).filter(function(v){return v !== null;});
    var unexpected = actual.filter(function(h){return h && tab.headers.indexOf(h) === -1;});
    var previousExpectedIndex = -1, outOfOrder = [];
    actual.forEach(function(h){
      if (!h || tab.headers.indexOf(h) === -1) return;
      var idx = tab.headers.indexOf(h);
      if (idx <= previousExpectedIndex) outOfOrder.push(h);
      previousExpectedIndex = idx;
    });
    var missing = tab.headers.filter(function(h){return actual.indexOf(h) === -1;});
    if (duplicate.length || blankPositions.length || unexpected.length || outOfOrder.length) {
      report.headerFindings.push({tab:tab.name,category:'UNSAFE_HEADER_LAYOUT',missingHeaders:missing,duplicateHeaders:duplicate,blankHeaderPositions:blankPositions,unexpectedHeaders:unexpected,outOfOrderHeaders:outOfOrder});
      report.blockers.push(tab.name + ':UNSAFE_HEADER_LAYOUT_REQUIRES_RECONCILIATION');
      return;
    }
    if (missing.length) {
      var working = actual.slice();
      missing.forEach(function(header){
        var canonical = tab.headers.indexOf(header), insertAt = 0;
        for (var i=0;i<working.length;i++) {
          if (tab.headers.indexOf(working[i]) < canonical) insertAt = i+1;
        }
        var before = working.slice();
        working.splice(insertAt,0,header);
        headerOperations.push({type:'INSERT_SCHEMA_HEADER',tab:tab.name,header:header,insertBeforeColumn:insertAt+1,canonicalPosition:canonical+1,expectedBefore:before,expectedAfter:working.slice()});
      });
      report.headerFindings.push({tab:tab.name,category:'MISSING_HEADERS',missingHeaders:missing});
    }
  });
  report.extraTabs = actualNames.filter(function(name){return schema.tabs.every(function(tab){return tab.name !== name;});});
  if (report.blockers.length) {
    report.status='BLOCKED';
    return report;
  }
  report.operations = createOperations.concat(initializeOperations,headerOperations);
  report.status = report.operations.length ? 'READY_FOR_CONTROLLED_REPAIR' : 'ALREADY_CURRENT';
  return report;
}

function readSchemaRepairHeaders_(sheet) {
  var lastColumn = sheet.getLastColumn();
  return lastColumn > 0
    ? sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0].map(function(value) {
        return String(value == null ? '' : value).trim();
      })
    : [];
}

function writeSchemaRepairHeaders_(sheet, headers) {
  var currentMax = sheet.getMaxColumns();
  if (headers.length > currentMax) sheet.insertColumnsAfter(currentMax, headers.length - currentMax);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

var PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = false;

function apiRepairDatabaseSchemaV8(confirmationText) {
  assertDatabaseTransferAdmin_();
  if (PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ !== true) {
    var disabledOperationId = 'SCH-' + Utilities.getUuid();
    var disabledHistoryWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:disabledOperationId, operation:'SCHEMA_REPAIR', outcome:'BLOCKED',
        completedAt:new Date().toISOString(), persistenceStage:'SAFETY_GATE',
        error:'Repair remains disabled pending final live-database acceptance; no database changes were made.'
      });
    } catch (historyError) { disabledHistoryWarning = ' Lifecycle history could not be updated.'; }
    throw new Error('SCHEMA_REPAIR_DISABLED_PENDING_FINAL_LIVE_ACCEPTANCE. No database changes were made.' + disabledHistoryWarning);
  }
  if (String(confirmationText || '').trim() !== 'REPAIR DATABASE STRUCTURE') {
    throw new Error('Confirmation text must be exactly REPAIR DATABASE STRUCTURE. No database changes were made.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = getMasterSpreadsheet_();
    var plan = buildPMSDatabaseSchemaRepairPlan_(ss);
    if (plan.status === 'BLOCKED') {
      var blockedHistoryWarning = '';
      try {
        appendDatabaseLifecycleHistory_({
          operationId:'SCH-' + Utilities.getUuid(), operation:'SCHEMA_REPAIR', outcome:'BLOCKED',
          completedAt:new Date().toISOString(), persistenceStage:'PREFLIGHT',
          error:'Schema repair preflight blocked; no database changes were made.'
        });
      } catch (historyError) { blockedHistoryWarning = ' Lifecycle history could not be updated.'; }
      return { success:false, status:'BLOCKED', historyWarning:blockedHistoryWarning, message:'Schema repair preflight blocked. No database changes were made.' + blockedHistoryWarning, report:plan };
    }
    if (plan.status === 'ALREADY_CURRENT') {
      var currentHistoryWarning = '';
      try {
        appendDatabaseLifecycleHistory_({
          operationId:'SCH-' + Utilities.getUuid(), operation:'SCHEMA_REPAIR', outcome:'ALREADY_CURRENT',
          completedAt:new Date().toISOString(), persistenceStage:'PREFLIGHT',
          error:'No schema repair was necessary; no database changes were made.'
        });
      } catch (historyError) { currentHistoryWarning = ' Lifecycle history could not be updated.'; }
      return { success:true, status:'ALREADY_CURRENT', noChanges:true, historyWarning:currentHistoryWarning, report:plan };
    }

    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var backup = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_SCHEMA_V8_REPAIR_BACKUP_' + stamp);
    var backupId = backup && backup.getId ? backup.getId() : '';
    if (!backupId) throw new Error('Schema repair backup creation did not return a file ID. No schema changes were attempted.');
    try {
      var backupCheck = verifyDatabaseBackupCopy_(ss, backupId);
      if (!backupCheck || backupCheck.verified !== true) throw new Error('Structural backup verifier did not confirm the copy.');
    } catch (backupError) {
      throw new Error('SCHEMA_REPAIR_BACKUP_NOT_VERIFIED_NO_CHANGE: Backup ' + backupId +
        ' was created but not structurally verified. Reconcile this copy before retrying. ' +
        String(backupError && backupError.message || backupError));
    }

    var operationId = 'SCH-' + Utilities.getUuid();
    var journalKey = 'PMS_DATABASE_SCHEMA_REPAIR_OPERATION';
    var journal = {
      operationId:operationId, status:'IN_PROGRESS', backupId:backupId,
      startedAt:new Date().toISOString(),
      plannedOperations:plan.operations.map(function(operation) {
        return { type:operation.type, tab:operation.tab, header:operation.header || '' };
      }),
      completedOperations:[], attemptedOperation:null
    };
    try {
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    } catch (journalStartError) {
      throw new Error('SCHEMA_REPAIR_JOURNAL_NOT_STARTED_NO_CHANGE: Backup ' + backupId + ' is structurally verified, but the operation journal could not be started. No schema changes were made. Inspect the backup before retrying.');
    }

    var createdTabs = [], initializedTabs = [], insertedHeaders = [];
    try {
      plan.operations.forEach(function(operation, index) {
        journal.attemptedOperation = {
          index:index + 1, type:operation.type, tab:operation.tab,
          header:operation.header || ''
        };
        journal.updatedAt = new Date().toISOString();
        PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));

        var sheet = ss.getSheetByName(operation.tab);
        if (operation.type === 'CREATE_REQUIRED_TAB') {
          if (sheet) throw new Error('Required tab appeared after preflight: ' + operation.tab);
          sheet = ss.insertSheet(operation.tab);
          writeSchemaRepairHeaders_(sheet, operation.headers);
          if (JSON.stringify(readSchemaRepairHeaders_(sheet)) !== JSON.stringify(operation.expectedAfter)) {
            throw new Error('Created tab header verification failed: ' + operation.tab);
          }
          createdTabs.push(operation.tab);
        } else if (operation.type === 'INITIALIZE_EMPTY_TAB') {
          if (!sheet || sheet.getLastRow() > 0 || sheet.getLastColumn() > 0) {
            throw new Error('Empty-tab precondition changed before initialization: ' + operation.tab);
          }
          writeSchemaRepairHeaders_(sheet, operation.headers);
          if (JSON.stringify(readSchemaRepairHeaders_(sheet)) !== JSON.stringify(operation.expectedAfter)) {
            throw new Error('Initialized tab header verification failed: ' + operation.tab);
          }
          initializedTabs.push(operation.tab);
        } else if (operation.type === 'INSERT_SCHEMA_HEADER') {
          if (!sheet) throw new Error('Target tab disappeared during repair: ' + operation.tab);
          var current = readSchemaRepairHeaders_(sheet);
          if (JSON.stringify(current) !== JSON.stringify(operation.expectedBefore)) {
            throw new Error('Target headers changed after preflight: ' + operation.tab + '. No further headers will be inserted.');
          }
          var insertAt = operation.insertBeforeColumn;
          var maxColumns = sheet.getMaxColumns();
          if (insertAt > maxColumns) sheet.insertColumnAfter(sheet.getLastColumn());
          else sheet.insertColumnBefore(insertAt);
          sheet.getRange(1, insertAt).setValue(operation.header);
          var verified = readSchemaRepairHeaders_(sheet);
          if (JSON.stringify(verified) !== JSON.stringify(operation.expectedAfter)) {
            throw new Error('Inserted header read-back verification failed: ' + operation.tab + ' / ' + operation.header);
          }
          insertedHeaders.push({ tab:operation.tab, header:operation.header, column:insertAt });
        } else {
          throw new Error('Unsupported schema repair operation: ' + operation.type);
        }

        if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(operation.tab);
        journal.completedOperations.push({
          type:operation.type, tab:operation.tab, header:operation.header || ''
        });
        journal.attemptedOperation = null;
        journal.updatedAt = new Date().toISOString();
        PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
      });
    } catch (repairError) {
      journal.status = 'PARTIAL_UNKNOWN';
      journal.error = String(repairError && repairError.message || repairError);
      journal.updatedAt = new Date().toISOString();
      try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal)); } catch (journalWriteError) {}
      try {
        appendDatabaseLifecycleHistory_({
          operationId:operationId, operation:'SCHEMA_REPAIR', outcome:'UNCERTAIN',
          completedAt:new Date().toISOString(), backupId:backupId,
          tabCount:createdTabs.length + initializedTabs.length,
          headerCount:insertedHeaders.length,
          attemptedTab:journal.attemptedOperation && journal.attemptedOperation.tab || '',
          completedTabCount:journal.completedOperations.length,
          error:journal.error
        });
      } catch (historyError) {}
      throw new Error('SCHEMA_REPAIR_PARTIAL_UNKNOWN_DO_NOT_RETRY: Repair may have applied only part of the schema plan. Backup ' +
        backupId + '. Inspect the operation journal and actual headers; reconcile before any retry. ' + journal.error);
    }

    var validation = validatePMSDatabaseSchema_(ss);
    if (!validation || validation.valid !== true) {
      journal.status = 'POSTCONDITION_FAILED';
      journal.error = 'Schema read-back validation failed: ' + JSON.stringify(validation);
      journal.updatedAt = new Date().toISOString();
      try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal)); } catch (journalWriteError) {}
      try {
        appendDatabaseLifecycleHistory_({
          operationId:operationId, operation:'SCHEMA_REPAIR', outcome:'POSTCONDITION_FAILED',
          completedAt:new Date().toISOString(), backupId:backupId,
          tabCount:createdTabs.length + initializedTabs.length,
          headerCount:insertedHeaders.length, error:journal.error
        });
      } catch (historyError) {}
      throw new Error('SCHEMA_REPAIR_POSTCONDITION_FAILED_DO_NOT_RETRY: Header repair writes completed but schema read-back validation failed. Backup ' +
        backupId + '. Reconcile before any retry.');
    }

    var historyWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:operationId, operation:'SCHEMA_REPAIR', outcome:'COMPLETED',
        completedAt:new Date().toISOString(), backupId:backupId,
        tabCount:createdTabs.length + initializedTabs.length,
        headerCount:insertedHeaders.length
      });
    } catch (historyError) {
      historyWarning = 'Schema repair completed and verified, but lifecycle history could not be updated. Inspect the operation journal.';
    }

    journal.status = 'COMPLETED';
    journal.completedAt = new Date().toISOString();
    journal.schemaValidation = {
      valid:validation.valid, schemaVersion:validation.schemaVersion,
      missingTabs:validation.missingTabs.length,
      headerMismatches:validation.headerMismatches.length
    };
    journal.historyWarning = historyWarning;
    try {
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    } catch (journalError) {
      throw new Error('SCHEMA_REPAIR_COMPLETED_JOURNAL_FAILED_DO_NOT_RETRY: Schema repair completed and verified; lifecycle history was ' +
        (historyWarning ? 'not confirmed' : 'recorded') + ', but the operation journal finalization failed. Backup ' + backupId +
        '. Inspect the schema and lifecycle history before any retry.');
    }

    return {
      success:true, status:'COMPLETED', operationId:operationId,
      backupId:backupId, backupUrl:backup.getUrl(),
      createdTabs:createdTabs, initializedTabs:initializedTabs,
      insertedHeaders:insertedHeaders, schemaValidation:validation,
      historyWarning:historyWarning
    };
  } finally {
    lock.releaseLock();
  }
}
