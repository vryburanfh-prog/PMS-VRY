/**
 * Read-only database record-identifier integrity verification.
 *
 * Uses explicit schema-v8 identifier columns. Reports blank and duplicate
 * identifiers only; it never repairs, deletes, or rewrites business records.
 * Structural tab/header completeness remains owned by the Cutover audit.
 */
var PMS_DATABASE_PRIMARY_KEY_COLUMNS_ = {
  Users:'User_ID',
  Escalations:'Escalation_ID',
  Escalation_Project_Links:'Link_ID',
  Auth_Credentials:'Credential_ID',
  Auth_Sessions:'Session_ID',
  Client_Presentations:'Deck_ID',
  Role_Permissions:'Permission_ID',
  Project_Assignments:'Assignment_ID',
  Audit_Logs:'Audit_ID',
  System_Settings:'Setting_Key',
  Projects:'Project_ID',
  Module:'Main_WBS_ID',
  Activity:'Sub_WBS_ID',
  Task:'Activity_ID',
  Schedule_Dependencies:'Dependency_ID',
  Project_Baselines:'Baseline_ID',
  Progress_Updates:'Log_ID',
  Milestones:'Milestone_ID',
  Deliverables:'Deliverable_ID',
  Permits:'Permit_ID',
  Risks:'Risk_ID',
  Issues:'Issue_ID',
  Repository_Links:'Repository_ID',
  Weekly_Reports:'Report_ID',
  Team_Workload:'Assignment_ID',
  Approvals:'Approval_ID',
  Procurement_Logistics:'Procurement_ID',
  Financial_Monitoring:'Financial_ID',
  PMO_Snapshots:'Snapshot_ID',
  PMO_Digest_Dispatches:'Request_Key'
};

function apiVerifyDatabaseIntegrity() {
  assertDatabaseTransferAdmin_();
  var ss = getMasterSpreadsheet_();
  var schema = getPMSDatabaseSchema_();
  if (!schema || schema.version !== 8 || !Array.isArray(schema.tabs) || schema.tabs.length !== 30) {
    throw new Error('The canonical schema-v8 manifest is unavailable or incomplete. Integrity verification was not run.');
  }
  var result = {
    success:true, schemaVersion:schema.version, auditedAt:new Date().toISOString(),
    tabCount:0, checkedRowCount:0, duplicateKeyCount:0, blankKeyCount:0,
    skippedOptionalTabs:[], issues:[]
  };
  schema.tabs.forEach(function(tab) {
    var sheet = ss.getSheetByName(tab.name);
    if (!sheet) {
      if (tab.required) result.issues.push({type:'MISSING_REQUIRED_TAB',tab:tab.name});
      else result.skippedOptionalTabs.push(tab.name);
      return;
    }
    var keyColumn = PMS_DATABASE_PRIMARY_KEY_COLUMNS_[tab.name];
    if (!keyColumn) {
      result.issues.push({type:'PRIMARY_KEY_CONTRACT_MISSING',tab:tab.name});
      return;
    }
    var lastRow = sheet.getLastRow(), lastColumn = sheet.getLastColumn();
    if (lastRow < 1 || lastColumn < 1) {
      result.issues.push({type:'HEADER_ROW_UNAVAILABLE',tab:tab.name});
      return;
    }
    var headers = sheet.getRange(1,1,1,lastColumn).getDisplayValues()[0].map(function(value){return String(value == null ? '' : value).trim();});
    var keyIndex = headers.indexOf(keyColumn);
    if (keyIndex < 0 || headers.lastIndexOf(keyColumn) !== keyIndex) {
      result.issues.push({type:'PRIMARY_KEY_HEADER_INVALID',tab:tab.name,column:keyColumn});
      return;
    }
    result.tabCount++;
    if (lastRow < 2) return;
    var values = sheet.getRange(2,1,lastRow-1,lastColumn).getValues();
    var firstRowByKey = Object.create(null);
    var duplicateRowsByKey = Object.create(null);
    values.forEach(function(row,index) {
      if (row.every(function(value){return value === '' || value === null;})) return;
      result.checkedRowCount++;
      var key = String(row[keyIndex] == null ? '' : row[keyIndex]).trim();
      var rowNumber = index + 2;
      if (!key) {
        result.blankKeyCount++;
        result.issues.push({type:'BLANK_PRIMARY_KEY',tab:tab.name,column:keyColumn,row:rowNumber});
        return;
      }
      if (Object.prototype.hasOwnProperty.call(firstRowByKey,key)) {
        if (!duplicateRowsByKey[key]) duplicateRowsByKey[key] = [firstRowByKey[key]];
        duplicateRowsByKey[key].push(rowNumber);
      } else {
        firstRowByKey[key] = rowNumber;
      }
    });
    Object.keys(duplicateRowsByKey).forEach(function(key) {
      result.duplicateKeyCount++;
      result.issues.push({
        type:'DUPLICATE_PRIMARY_KEY',tab:tab.name,column:keyColumn,
        value:key,rows:duplicateRowsByKey[key].slice(0,25)
      });
    });
  });
  result.issueCount = result.issues.length;
  var outcome = result.issueCount ? 'ISSUES_FOUND' : 'COMPLETED';
  var historyWarning = '';
  try {
    appendDatabaseLifecycleHistory_({
      operationId:'INT-' + Utilities.getUuid(),
      operation:'INTEGRITY_VERIFICATION', outcome:outcome,
      completedAt:result.auditedAt, tabCount:result.tabCount,
      dataRowCount:result.checkedRowCount,
      issueCount:result.issueCount,
      duplicateKeyCount:result.duplicateKeyCount,
      blankKeyCount:result.blankKeyCount,
      error:result.issueCount ? 'Read-only identifier integrity check found issues; no records were changed.' : ''
    });
  } catch (historyError) {
    historyWarning = 'Integrity verification completed, but operation history could not be updated.';
  }
  result.historyWarning = historyWarning;
  return result;
}
