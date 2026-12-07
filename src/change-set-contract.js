'use strict';

// Pure validation contract only. This module deliberately performs no spreadsheet writes.
// Apps Script orchestration must re-read and re-authorize all records under ScriptLock,
// persist a compensating journal, and roll back before claiming atomic application.

const CHANGE_SET_SCHEMA = 'pms-vry.change-set';
const CHANGE_SET_VERSION = 1;
const CHANGE_DOMAINS = Object.freeze(['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality']);
const OPERATIONS = Object.freeze(['create', 'update', 'delete']);
const CHANGE_SET_RESERVED_FIELDS = Object.freeze([
  'Project_ID', 'Record_Revision', 'Change_Set_ID', 'Change_Request_ID',
  'Created_By', 'Created_At', 'Updated_By', 'Updated_At',
  'Approved_By', 'Approved_At', 'Approved_Date', 'Reviewed_By', 'Reviewed_At', 'Reviewed_Date',
  'Submitted_By', 'Submitted_At', 'Requested_By', 'Requested_At',
  'Verified_By', 'Verified_At', 'Accepted_By', 'Accepted_At', 'Closed_By', 'Closed_At'
]);
const CHANGE_SET_DOMAIN_ID_FIELDS = Object.freeze({
  scope: 'Main_WBS_ID', schedule: 'Activity_ID', cost: 'Financial_ID',
  resources: 'Assignment_ID', risk: 'Risk_ID', documents: 'Document_Record_ID', quality: 'Inspection_ID'
});
const CHANGE_SET_DOMAIN_BLOCKED_FIELDS = Object.freeze({
  scope: Object.freeze(['WBS_Code', 'Sequence', 'WBS_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date', 'Planned_Progress', 'Actual_Progress', 'Status', 'Is_Archived']),
  schedule: Object.freeze(['Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days', 'Dependency_ID', 'Schedule_Dependency_ID', 'Activity_Code', 'Sequence', 'Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date', 'Forecast_Start_Date', 'Forecast_Finish_Date', 'Activity_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Planned_Progress', 'Actual_Progress', 'Actual_Quantity', 'Actual_Start_Date', 'Actual_Finish_Date', 'Is_Critical', 'Schedule_Variance_Days', 'Status']),
  cost: Object.freeze(['Budget_Amount', 'Committed_Amount', 'Actual_Spend', 'Currency_Code', 'Financial_Status', 'Status']),
  resources: Object.freeze(['Employee_ID', 'Assignment_Start_Date', 'Assignment_End_Date', 'Workload_Allocation_Pct', 'Assignment_Status', 'Status']),
  risk: Object.freeze(['Probability', 'Impact_Level', 'Risk_Rating', 'Risk_Score', 'Status', 'Current_Status', 'Target_Resolution_Date', 'Mitigation_Status']),
  documents: Object.freeze([
    'Status', 'Result', 'Document_Number', 'Revision', 'Supersedes_Document_Record_ID',
    'Transmittal_Number', 'Transmittal_Issued_By', 'Transmittal_Issued_At',
    'Transmittal_Received_By', 'Transmittal_Received_At', 'Transmittal_Receipt_Comments', 'Reviewer_Comments'
  ]),
  quality: Object.freeze([
    'Status', 'Result', 'Evidence_Document_IDs_JSON', 'Inspection_Result', 'Activity_ID', 'WBS_ID', 'Main_WBS_ID', 'Sub_WBS_ID',
    'Requested_By', 'Requested_At', 'Verified_By', 'Verified_At', 'Accepted_By', 'Accepted_At'
  ])
});

function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(label + ' must be an object');
  }
  return value;
}
function text(value, label) {
  const result = String(value == null ? '' : value).trim();
  if (!result) throw new TypeError(label + ' is required');
  return result;
}
function revision(value, label) {
  if (!Number.isInteger(Number(value)) || Number(value) < 1 || value == null || String(value).trim() === '') {
    throw new TypeError(label + ' must be a positive integer');
  }
  return Number(value);
}
function validatePayloadFields(domain, payload) {
  const blocked = CHANGE_SET_DOMAIN_BLOCKED_FIELDS[domain] || [];
  Object.keys(payload).forEach(function (key) {
    if (CHANGE_SET_RESERVED_FIELDS.includes(key) || CHANGE_SET_DOMAIN_ID_FIELDS[domain] === key ||
        (domain === 'resources' && key === 'Assigned_Project_ID')) {
      throw new Error('Change-set payload cannot set reserved system or workflow field: ' + key);
    }
    if (blocked.includes(key)) {
      throw new Error('Change-set payload cannot set dedicated workflow field for ' + domain + ': ' + key);
    }
  });
}
function validateStructuredChangeSet(value) {
  const input = object(value, 'changeSet');
  if (input.schema !== CHANGE_SET_SCHEMA) throw new TypeError('Unsupported change-set schema');
  if (input.schemaVersion !== CHANGE_SET_VERSION) throw new TypeError('Unsupported change-set schemaVersion');
  const changeSetId = text(input.changeSetId, 'changeSetId');
  const projectId = text(input.projectId, 'projectId');
  const changeRequestId = text(input.changeRequestId, 'changeRequestId');
  const sourceBaselineId = text(input.sourceBaselineId, 'sourceBaselineId');
  const sourceBaselineRevision = revision(input.sourceBaselineRevision, 'sourceBaselineRevision');
  const targetBaselineId = text(input.targetBaselineId, 'targetBaselineId');
  const targetBaselineRevision = revision(input.targetBaselineRevision, 'targetBaselineRevision');
  if (sourceBaselineId === targetBaselineId || targetBaselineRevision !== sourceBaselineRevision + 1) {
    throw new Error('Change set must target a new baseline at exactly the next revision');
  }
  if (!Array.isArray(input.operations) || input.operations.length === 0) {
    throw new TypeError('Change set must contain at least one operation');
  }
  const seen = new Set();
  const seenTargets = new Set();
  const operations = input.operations.map((raw, index) => {
    const item = object(raw, 'operations[' + index + ']');
    const operationId = text(item.operationId, 'operationId');
    if (seen.has(operationId)) throw new Error('Change-set operation IDs must be unique');
    seen.add(operationId);
    const domain = text(item.domain, 'domain');
    if (!CHANGE_DOMAINS.includes(domain)) throw new TypeError('Unsupported change-set domain: ' + domain);
    const action = text(item.action, 'action');
    if (!OPERATIONS.includes(action)) throw new TypeError('Unsupported change-set action: ' + action);
    const recordId = text(item.recordId, 'recordId');
    const targetKey = domain + ':' + recordId;
    if (seenTargets.has(targetKey)) throw new Error('Each domain record may appear only once in a change set');
    seenTargets.add(targetKey);
    const result = { operationId, domain, action, recordId };
    if (action === 'create') {
      if (item.expectedRevision != null) throw new Error('Create operations must not claim an existing record revision');
      if (domain === 'documents' || domain === 'quality') {
        throw new Error('Document revisions and quality inspection requests must use their dedicated creation endpoints');
      }
      result.payload = object(item.payload, 'create payload');
      validatePayloadFields(domain, result.payload);
    } else {
      result.expectedRevision = revision(item.expectedRevision, 'expectedRevision');
      if (action === 'update') {
        result.payload = object(item.payload, 'update payload');
        validatePayloadFields(domain, result.payload);
      }
      if (action === 'delete' && item.payload != null) throw new Error('Delete operations must not include a replacement payload');
    }
    return result;
  });
  return {
    schema: CHANGE_SET_SCHEMA, schemaVersion: CHANGE_SET_VERSION,
    changeSetId, projectId, changeRequestId,
    sourceBaselineId, sourceBaselineRevision, targetBaselineId, targetBaselineRevision,
    operations
  };
}

module.exports = {
  CHANGE_SET_SCHEMA, CHANGE_SET_VERSION, CHANGE_DOMAINS, OPERATIONS,
  CHANGE_SET_RESERVED_FIELDS, CHANGE_SET_DOMAIN_ID_FIELDS, CHANGE_SET_DOMAIN_BLOCKED_FIELDS, validateStructuredChangeSet
};
