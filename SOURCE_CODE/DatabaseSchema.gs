/**
 * PMS-VRY database header schema.
 *
 * Scope: ordered headers for the 25 DB_CONFIG tabs plus five
 * application-owned ancillary tabs with source-code sheet creation/read paths.
 * Existing workbook-backed headers are transcribed from the supplied sample workbook; Procurement and Financial Monitoring use the approved schema-v8 contracts;
 * PMO_Snapshots is sourced from its Phase 19 code-defined header array. Schema v8 aligns Procurement and Financial Monitoring with the approved canonical field contracts.
 *
 * IMPORTANT:
 * - This is a structural/header baseline, not yet a complete field-semantic
 *   contract. Types, requiredness, defaults, validation rules and formula
 *   expectations remain subject to WP-SI01 source/consumer audit.
 * - The PMO digest dispatch ledger is lazy-created on first dispatch and included in schema validation, backup/restore, and Start Fresh preservation. The internal blank-template builder is present for regression testing,
 *   but the PMO Tools endpoint is gated while field/API contracts remain
 *   inconsistent. Read-only diagnostics do not mutate existing databases.
 * - Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations, and PMO_Digest_Dispatches are lazy-created by
 *   application code and are optional in an existing database until used.
 * - Roles and Import_Export_History are workbook-only tabs with no confirmed
 *   application reader/writer/creation path; they remain excluded.
 */

const PMS_DATABASE_SCHEMA_VERSION_ = 8;
const PMS_DATABASE_SCHEMA_SOURCE_ = 'Approved canonical Procurement and Financial Monitoring headers plus application-owned source headers';
const PMS_DATABASE_SCHEMA_OPTIONAL_TABS_ = ['Escalations', 'Escalation_Project_Links', 'PMO_Snapshots', 'Client_Presentations', 'PMO_Digest_Dispatches'];
// Keep PMO Tools template creation blocked until all API/UI field contracts reconcile.
var PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false;

const PMS_DATABASE_SCHEMA_HEADERS_ = {
    "Users": ["User_ID","Email","Full_Name","Position","Department","Role_Name","Is_Active","Created_At","Updated_At","Assigned_Project_IDs"],
    "Escalations": ["Escalation_ID","Project_ID","Source_Type","Severity","Title","Owner_Email","Status","Notes","Created_By","Created_At","Updated_At","Scope_Type"],
    "Escalation_Project_Links": ["Link_ID","Escalation_ID","Project_ID","Link_Role","Created_By","Created_At"],
    "Auth_Credentials": ["Credential_ID","User_ID","Username","Password_Salt","Password_Hash","Is_Active","Failed_Attempts","Locked_Until","Created_At","Updated_At"],
    "Auth_Sessions": ["Session_ID","Token_Hash","User_ID","Username","Identity_Email","Auth_Method","Created_At","Expires_At","Revoked_At"],
    "Client_Presentations": ["Deck_ID","Project_ID","Deck_Title","Focus_Scope","Selected_WBS_JSON","Audience_Tone","Custom_Prompt","Deck_JSON","Share_Token","Created_By","Created_At","Updated_At","Status"],
    "Role_Permissions": ["Permission_ID","Role_Name","Module_Name","Can_View","Can_Create","Can_Edit","Can_Delete","Can_Approve","Can_Import","Can_Export"],
    "Project_Assignments": ["Assignment_ID","Project_ID","User_Email","Project_Role","Assigned_At","Is_Active","User_ID","Assigned_Role","Assignment_Status","Assigned_By","Assignment_Date","Last_Updated"],
    "Audit_Logs": ["Audit_ID","Timestamp","User_Email","User_Name","Action","Module_Name","Record_ID","Previous_Value","Updated_Value","Reason_For_Change"],
    "System_Settings": ["Setting_Key","Setting_Value","Category","Description","Updated_At","Updated_By"],
    "Projects": ["Project_ID","Project_Name","Client","Project_Description","Project_Category","Project_Manager","Project_Team","Project_Location","Contract_Value","Approved_Budget","Currency","Contract_Start_Date","Contract_Completion_Date","Actual_Start_Date","Forecast_Completion_Date","Actual_Completion_Date","Progress_Method","Overall_Planned_Progress","Overall_Actual_Progress","Project_Status","Project_Health","Priority","Is_Archived","Remarks","Created_At","Updated_At","WBS_Hierarchy_Depth","Rollup_Weight_Basis"],
    "Module": ["Main_WBS_ID","Project_ID","Module_Name","Module_Description","Responsible_Team_Lead","WBS_Weight","Baseline_Start_Date","Baseline_Finish_Date","Baseline_Duration","Actual_Start_Date","Actual_Finish_Date","Actual_Duration","Planned_Progress","Actual_Progress","Status","Is_Archived","Remarks","WBS_Code","WBS_Level","WBS_Type","Sequence","Parent_WBS_ID","Description","Created_By","Created_Date","Updated_By","Updated_Date"],
    "Activity": ["Sub_WBS_ID","Project_ID","Parent_Main_WBS_ID","Task_Name","Task_Description","Responsible_Person","WBS_Weight","Baseline_Start_Date","Baseline_Finish_Date","Baseline_Duration","Actual_Start_Date","Actual_Finish_Date","Actual_Duration","Predecessor_Activity","Dependency_Type","Lag_Or_Lead","Planned_Progress","Actual_Progress","Status","Is_Archived","Remarks","WBS_Code","WBS_Level","WBS_Type","Sequence","Parent_WBS_ID","Description","Created_By","Created_Date","Updated_By","Updated_Date","Progress_Measurement_Method","Target_Quantity","Actual_Quantity","Unit_Of_Measure"],
    "Task": ["Activity_ID","Project_ID","Main_WBS_ID","Sub_WBS_ID","Activity_Name","Responsible_Person","Activity_Weight","Target_Quantity","Actual_Quantity","Unit_Of_Measure","Baseline_Start_Date","Baseline_Finish_Date","Baseline_Duration","Forecast_Start_Date","Forecast_Finish_Date","Actual_Start_Date","Actual_Finish_Date","Actual_Duration","Planned_Progress","Actual_Progress","Schedule_Variance_Days","Is_Critical","Status","Is_Archived","Remarks","Sub_Sub_WBS_ID","Predecessor_ID","Dependency_Type","Lag_Or_Lead_Days","Created_By_Email","Updated_By_Email","Progress_Measurement_Method"],
    "Schedule_Dependencies": ["Dependency_ID","Project_ID","Predecessor_ID","Successor_ID","Dependency_Type","Lag_Or_Lead_Days","Remarks","Is_Active","Created_By","Created_At","Updated_By","Updated_At"],
    "Project_Baselines": ["Baseline_ID","Project_ID","Revision_Number","Baseline_Name","Approved_By","Approved_Date","Snapshot_JSON","Remarks"],
    "Progress_Updates": ["Log_ID","Project_ID","Main_WBS_ID","Sub_WBS_ID","Activity_ID","Log_Date","Quantity_Accomplished","Reported_Progress_Pct","Submitted_By","Approval_Status","Approved_By","Notes","Submitted_By_Email","Evidence_Reference"],
    "Milestones": ["Milestone_ID","Project_ID","Main_WBS_ID","Sub_WBS_ID","Milestone_Name","Description","Baseline_Date","Forecast_Date","Actual_Date","Responsible_Person","Milestone_Status","Remarks"],
    "Deliverables": ["Deliverable_ID","Project_ID","Main_WBS_ID","Sub_WBS_ID","Deliverable_Description","Responsible_Person","Revision_Number","Internal_Submission_Date","Client_Submission_Date","Actual_Submission_Date","Approval_Status","General_Status","Priority","Remarks"],
    "Permits": ["Permit_ID","Project_ID","Permit_Name","Permit_Category","Government_Agency","Related_Main_WBS_ID","Related_Sub_WBS_ID","Responsible_Person","Submission_Date","Required_Documents","Pending_Requirements","Expected_Approval_Date","Actual_Approval_Date","Validity_Start_Date","Expiration_Date","Permit_Status","Remarks"],
    "Risks": ["Risk_ID","Project_ID","Related_Main_WBS_ID","Related_Sub_WBS_ID","Risk_Description","Risk_Cause","Potential_Impact","Probability","Impact_Level","Risk_Rating","Mitigation_Plan","Contingency_Plan","Risk_Owner","Target_Resolution_Date","Current_Status","Remarks"],
    "Issues": ["Issue_ID","Project_ID","Related_Main_WBS_ID","Related_Sub_WBS_ID","Issue_Subject","Issue_Description","Impact","Responsible_Person","Course_Of_Action","Corrective_Action","Due_Date","Resolution_Date","Issue_Status","Priority","Remarks"],
    "Repository_Links": ["Repository_ID","Project_ID","Related_Main_WBS_ID","Repository_Name","Description","Repository_URL","Cloud_Storage_Provider","Responsible_Person","Access_Classification","Remarks"],
    "Weekly_Reports": ["Report_ID","Project_ID","Reporting_Week","Reporting_Period","Main_WBS_ID","Ongoing_Activities","Accomplishments","Pending_Activities","Issues_Encountered","Mitigation_Measures","Next_Steps","Responsible_Team_Lead","Overall_Planned_Progress","Overall_Actual_Progress","Management_Support_Required","Remarks","Project_Status","Key_Accomplishments","Activities_Completed","Planned_Activities","Major_Concerns","Risks_and_Issues","Management_Attention_Required","Submitted_By","Submission_Date","Report_Status","Voided_At","Voided_By","Void_Reason","Corrects_Report_ID","Snapshot_Source","Snapshot_As_Of"],
    "Team_Workload": ["Assignment_ID","Employee_ID","Employee_Name","Position","Department_Or_Team","Main_Scope_Of_Responsibility","Supporting_Scope","Assigned_Project_ID","Main_WBS_ID","Sub_WBS_ID","Assignment_Start_Date","Assignment_End_Date","Workload_Allocation_Pct","Assignment_Status","Project_Manager_Remarks"],
    "Approvals": ["Approval_ID","Project_ID","Approval_Category","Approval_Description","Related_Main_WBS_ID","Related_Sub_WBS_ID","Requesting_Person","Approving_Person_Or_Authority","Submission_Date","Required_Approval_Date","Actual_Approval_Date","Approval_Status","Priority","Pending_Requirements","Remarks"],
    "Procurement_Logistics": ["Procurement_ID","Project_ID","Main_WBS_ID","PO_Or_Reference","Item_Description","Item_Category","Vendor_Or_Carrier","Required_Quantity","Ordered_Quantity","Unit_Of_Measure","Delivered_Quantity","Outstanding_Quantity","Unit_Cost","Total_Cost","Expected_Delivery_Date","Actual_Delivery_Date","Manufacturing_Status","Delivery_Status","Logistics_Status","Remarks"],
    "Financial_Monitoring": ["Financial_ID","Project_ID","Main_WBS_ID","Cost_Category","Line_Item_Description","Budget_Amount","Committed_Amount","Actual_Spend","Forecast_Cost","Remaining_Budget","Cost_Variance","Financial_Status","Payment_Milestone","Payment_Status","Transaction_Date","Remarks"],
    "PMO_Snapshots": ["Snapshot_ID","Project_ID","Label","Captured_By","Captured_At","Total_Budget","Total_Committed","Total_Actual","Budget_Variance","Open_Escalations","Overdue_Items","High_Alerts","Notes","Request_Key"],
    "PMO_Digest_Dispatches": ["Request_Key","Dispatch_ID","Dispatch_Type","Project_ID","Status","Recipients_Count","Recipients_Fingerprint","Subject","Actor_Identity","Trigger_UID","Scheduled_Occurrence","Created_At","Updated_At","Send_Started_At","Sent_At","Error_Code","Reconciled_By","Reconciled_At","Reconciliation_Notes"]
};

/** Return a defensive copy of the ordered schema definition. */
function getPMSDatabaseSchema_() {
  return {
    version: PMS_DATABASE_SCHEMA_VERSION_,
    source: PMS_DATABASE_SCHEMA_SOURCE_,
    tabs: Object.keys(PMS_DATABASE_SCHEMA_HEADERS_).map(function(name) {
      return {
        name: name,
        headers: PMS_DATABASE_SCHEMA_HEADERS_[name].slice(),
        required: PMS_DATABASE_SCHEMA_OPTIONAL_TABS_.indexOf(name) === -1
      };
    })
  };
}

/**
 * Read-only structural comparison. No sheet, row, header or value is changed.
 * Missing lazy-created ancillary tabs are reported separately and do not fail
 * required-schema validation. Extra tabs are reported but do not invalidate it.
 */
function validatePMSDatabaseSchema_(spreadsheet) {
  var ss = spreadsheet || getMasterSpreadsheet_();
  var schema = getPMSDatabaseSchema_();
  var requiredNames = schema.tabs.map(function(tab) { return tab.name; });
  var actualNames = ss.getSheets().map(function(sheet) { return sheet.getName(); });
  var report = {
    schemaVersion: schema.version,
    source: schema.source,
    valid: true,
    missingTabs: [],
    missingOptionalTabs: [],
    extraTabs: [],
    headerMismatches: [],
    duplicateHeaders: [],
    blankHeaders: []
  };

  schema.tabs.forEach(function(tab) {
    var sheet = ss.getSheetByName(tab.name);
    if (!sheet) {
      if (tab.required) report.missingTabs.push(tab.name);
      else report.missingOptionalTabs.push(tab.name);
      return;
    }
    var lastCol = sheet.getLastColumn();
    if (lastCol < 1) {
      report.headerMismatches.push({ tab: tab.name, expected: tab.headers.slice(), actual: [] });
      return;
    }
    var actual = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function(v) {
      return String(v == null ? '' : v).trim();
    });
    var seen = {};
    var duplicates = [];
    actual.forEach(function(header, index) {
      if (!header) report.blankHeaders.push({ tab: tab.name, column: index + 1 });
      if (header && seen[header]) duplicates.push(header);
      if (header) seen[header] = true;
    });
    if (duplicates.length) report.duplicateHeaders.push({ tab: tab.name, headers: duplicates });
    if (actual.length !== tab.headers.length || actual.some(function(header, index) {
      return header !== tab.headers[index];
    })) {
      report.headerMismatches.push({ tab: tab.name, expected: tab.headers.slice(), actual: actual });
    }
  });

  report.extraTabs = actualNames.filter(function(name) {
    return requiredNames.indexOf(name) === -1;
  });
  report.valid = !report.missingTabs.length &&
    !report.headerMismatches.length &&
    !report.duplicateHeaders.length &&
    !report.blankHeaders.length;
  return report;
}

/**
 * Build a deterministic, read-only migration preflight for the narrowly
 * approved schema-v8 header additions. This function performs no I/O and
 * cannot mutate a Spreadsheet; callers must not treat READY as authorization.
 */
const PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_ = {
  Projects: ['Rollup_Weight_Basis'],
  Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
  Task: ['Progress_Measurement_Method'],
  Progress_Updates: ['Evidence_Reference'],
  Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']
};

function buildPMSDatabaseSchemaMigrationPreflight_(actualHeadersByTab) {
  var schema = getPMSDatabaseSchema_();
  var report = {
    schemaVersion: schema.version,
    status: 'BLOCKED',
    readyForStagingOnly: false,
    liveMutationAuthorized: false,
    blockers: [],
    tabs: [],
    operations: []
  };
  if (!actualHeadersByTab || typeof actualHeadersByTab !== 'object' || Array.isArray(actualHeadersByTab)) {
    report.blockers.push('ACTUAL_HEADERS_REQUIRED');
    return report;
  }

  Object.keys(PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_).forEach(function(tabName) {
    var expectedTab = schema.tabs.find(function(tab) { return tab.name === tabName; });
    var raw = actualHeadersByTab[tabName];
    if (!expectedTab || !Array.isArray(raw)) {
      report.blockers.push('MISSING_TARGET_HEADER_ARRAY:' + tabName);
      return;
    }

    var actual = raw.map(function(value) {
      return String(value == null ? '' : value).trim();
    });
    var expected = expectedTab.headers;
    var seen = Object.create(null);
    var duplicates = [];
    var blanks = [];
    var unexpected = [];
    actual.forEach(function(header, index) {
      if (!header) blanks.push(index + 1);
      else if (seen[header]) duplicates.push(header);
      else seen[header] = true;
      if (header && expected.indexOf(header) === -1) unexpected.push(header);
    });

    var cursor = 0;
    var ordered = actual.every(function(header) {
      if (!header) return true;
      var found = expected.indexOf(header, cursor);
      if (found < 0) return false;
      cursor = found + 1;
      return true;
    });
    var missing = expected.filter(function(header) { return !seen[header]; });
    var approved = PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_[tabName];
    var unapprovedMissing = missing.filter(function(header) { return approved.indexOf(header) === -1; });
    var tabBlockers = [];
    if (duplicates.length) tabBlockers.push('DUPLICATE_HEADERS');
    if (blanks.length) tabBlockers.push('BLANK_HEADERS');
    if (unexpected.length) tabBlockers.push('UNEXPECTED_HEADERS');
    if (!ordered) tabBlockers.push('EXISTING_HEADERS_NOT_CANONICALLY_ORDERED');
    if (unapprovedMissing.length) tabBlockers.push('MISSING_HEADERS_OUTSIDE_APPROVED_SCOPE');

    var tabReport = {
      tab: tabName,
      expectedHeaderCount: expected.length,
      actualHeaderCount: actual.length,
      missingHeaders: missing,
      duplicateHeaders: duplicates,
      blankHeaderColumns: blanks,
      unexpectedHeaders: unexpected,
      unapprovedMissingHeaders: unapprovedMissing,
      existingHeadersOrdered: ordered,
      blockers: tabBlockers
    };
    report.tabs.push(tabReport);
    tabBlockers.forEach(function(reason) { report.blockers.push(tabName + ':' + reason); });

    if (!tabBlockers.length) {
      missing.forEach(function(header) {
        var canonicalIndex = expected.indexOf(header);
        report.operations.push({
          tab: tabName,
          header: header,
          insertBeforeColumn: canonicalIndex + 1,
          canonicalPosition: canonicalIndex + 1,
          operation: 'INSERT_HEADER_ONLY'
        });
      });
    }
  });

  if (!report.blockers.length) {
    report.status = 'READY_FOR_STAGING_ONLY';
    report.readyForStagingOnly = true;
  } else {
    report.operations = [];
  }
  return report;
}

/**
 * Create a new blank template from the code-defined header manifest.
 * Does not read, copy, clear, or modify the active database.
 */
function createPMSDatabaseTemplateFromSchema_() {
  var schema = getPMSDatabaseSchema_();
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
  var template = SpreadsheetApp.create('PMO_DATABASE_TEMPLATE_' + stamp);
  var sheets = template.getSheets();
  var first = sheets[0];

  schema.tabs.forEach(function(tab, index) {
    var sheet;
    if (index === 0) {
      sheet = first;
      sheet.setName(tab.name);
    } else {
      sheet = template.insertSheet(tab.name);
    }
    sheet.getRange(1, 1, 1, tab.headers.length).setValues([tab.headers]);
    sheet.setFrozenRows(1);
  });

  return {
    success: true,
    id: template.getId(),
    name: template.getName(),
    url: template.getUrl(),
    schemaVersion: schema.version,
    tabCount: schema.tabs.length,
    headerCount: schema.tabs.reduce(function(total, tab) { return total + tab.headers.length; }, 0)
  };
}
