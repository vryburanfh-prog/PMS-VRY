'use strict';

// Pure validation contract only. This module deliberately performs no spreadsheet writes.
// Apps Script orchestration must re-read and re-authorize all records under ScriptLock,
// persist a compensating journal, and roll back before claiming atomic application.

const CHANGE_SET_SCHEMA = 'pms-vry.change-set';
const CHANGE_SET_VERSION = 1;
const CHANGE_DOMAINS = Object.freeze(['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality']);
const OPERATIONS = Object.freeze(['create', 'update', 'delete']);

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
    const result = { operationId, domain, action, recordId };
    if (action === 'create') {
      if (item.expectedRevision != null) throw new Error('Create operations must not claim an existing record revision');
      result.payload = object(item.payload, 'create payload');
    } else {
      result.expectedRevision = revision(item.expectedRevision, 'expectedRevision');
      if (action === 'update') result.payload = object(item.payload, 'update payload');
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
  validateStructuredChangeSet
};
