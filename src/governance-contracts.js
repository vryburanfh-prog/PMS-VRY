'use strict';

const IMPACT_AREAS = Object.freeze(['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality']);
const CHANGE_STATUSES = Object.freeze(['Draft', 'Submitted', 'InReview', 'Approved', 'Rejected', 'Withdrawn']);
const ACTION_STATUSES = Object.freeze(['Open', 'InProgress', 'Blocked', 'Completed', 'Cancelled']);
const DOCUMENT_STATUSES = Object.freeze(['Draft', 'UnderReview', 'Approved', 'Rejected', 'Superseded']);
const NCR_STATUSES = Object.freeze(['Open', 'Containment', 'CorrectiveAction', 'Verification', 'Closed']);

function record(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(label + ' must be an object');
  return value;
}
function requiredText(value, label) {
  const result = String(value == null ? '' : value).trim();
  if (!result) throw new TypeError(label + ' is required');
  return result;
}
function positiveInteger(value, label) {
  const number = Number(value);
  if (value == null || String(value).trim() === '' || !Number.isInteger(number) || number < 1) {
    throw new TypeError(label + ' must be a positive integer');
  }
  return number;
}
function isoDate(value, label) {
  const result = requiredText(value, label);
  let normalized = '';
  try { normalized = new Date(result + 'T00:00:00Z').toISOString().slice(0, 10); } catch (_) {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || normalized !== result) {
    throw new TypeError(label + ' must be a real YYYY-MM-DD date');
  }
  return result;
}
function validateImpactAssessment(value) {
  const impacts = record(value, 'impactAssessment');
  const missing = IMPACT_AREAS.filter(area => {
    const item = impacts[area];
    return !item || typeof item !== 'object' || Array.isArray(item) ||
      typeof item.affected !== 'boolean' || !String(item.summary || '').trim();
  });
  return { complete: missing.length === 0, missingAreas: missing };
}
function validateApprovalStages(stages) {
  if (!Array.isArray(stages) || !stages.length) throw new TypeError('At least one approval stage is required');
  const seenKeys = new Set();
  const seenOrders = new Set();
  const ordered = stages.map(stage => {
    record(stage, 'approval stage');
    const key = requiredText(stage.stageKey, 'stageKey');
    const order = positiveInteger(stage.order, 'stage order');
    const role = requiredText(stage.requiredRole, 'requiredRole');
    const status = String(stage.status || 'Pending').trim();
    if (!['Pending', 'Approved', 'Rejected', 'Skipped'].includes(status)) {
      throw new TypeError('Invalid approval stage status: ' + status);
    }
    const assignedTo = stage.assignedTo ? requiredText(stage.assignedTo, 'assignedTo').toLowerCase() : null;
    const decisionBy = stage.decisionBy ? requiredText(stage.decisionBy, 'decisionBy').toLowerCase() : null;
    if (['Approved', 'Rejected'].includes(status) && (!decisionBy || !assignedTo)) {
      throw new Error(status + ' approval stages require assignedTo and decisionBy audit attribution');
    }
    if (['Approved', 'Rejected'].includes(status) && assignedTo !== decisionBy) {
      throw new Error('Approval decisions must be recorded by the assigned approver');
    }
    if (status === 'Skipped' && (!decisionBy || !String(stage.skipReason || '').trim())) {
      throw new Error('Skipped approval stages require decisionBy and skipReason');
    }
    if (seenKeys.has(key) || seenOrders.has(order)) {
      throw new Error('Approval stage keys and order values must be unique');
    }
    seenKeys.add(key);
    seenOrders.add(order);
    return { stageKey: key, order, requiredRole: role, assignedTo, status, decisionBy, skipReason: stage.skipReason || null };
  }).sort((a, b) => a.order - b.order);
  let earlierStagesComplete = true;
  ordered.forEach(stage => {
    if (['Approved', 'Skipped'].includes(stage.status) && !earlierStagesComplete) {
      throw new Error('Approval stages must be completed in order');
    }
    if (!['Approved', 'Skipped'].includes(stage.status)) earlierStagesComplete = false;
  });
  return {
    stages: ordered,
    complete: ordered.every(stage => stage.status === 'Approved' || stage.status === 'Skipped'),
    rejected: ordered.some(stage => stage.status === 'Rejected'),
    pending: ordered.filter(stage => stage.status === 'Pending').map(stage => stage.stageKey)
  };
}
function transitionChangeRequest(currentValue, nextStatusValue, actorValue, contextValue) {
  const current = record(currentValue, 'changeRequest');
  const context = contextValue || {};
  const currentStatus = String(current.status || 'Draft');
  const nextStatus = requiredText(nextStatusValue, 'nextStatus');
  const actor = requiredText(actorValue, 'actor');
  if (!CHANGE_STATUSES.includes(currentStatus) || !CHANGE_STATUSES.includes(nextStatus)) {
    throw new TypeError('Unsupported change request status');
  }
  const allowed = {
    Draft: ['Submitted', 'Withdrawn'],
    Submitted: ['InReview', 'Withdrawn'],
    InReview: ['Approved', 'Rejected', 'Withdrawn'],
    Approved: [], Rejected: [], Withdrawn: []
  };
  if (!allowed[currentStatus].includes(nextStatus)) {
    throw new Error('Invalid change request transition: ' + currentStatus + ' -> ' + nextStatus);
  }
  const event = {
    changeRequestId: requiredText(current.changeRequestId, 'changeRequestId'),
    projectId: requiredText(current.projectId, 'projectId'),
    from: currentStatus, to: nextStatus, actor,
    occurredAt: requiredText(context.occurredAt, 'occurredAt'),
    baselineBefore: current.baselineId ? {
      id: String(current.baselineId), revision: positiveInteger(current.baselineRevision, 'baselineRevision')
    } : null
  };
  if (nextStatus === 'Submitted') {
    requiredText(current.title, 'title');
    requiredText(current.rationale, 'rationale');
    const impact = validateImpactAssessment(current.impactAssessment);
    if (!impact.complete) throw new Error('Change request impact assessment is incomplete: ' + impact.missingAreas.join(', '));
  }
  if (nextStatus === 'Approved') {
    const approvals = validateApprovalStages(context.approvalStages);
    if (approvals.rejected || !approvals.complete) throw new Error('All required approval stages must be approved before change approval');
    const target = record(context.approvedBaseline, 'approvedBaseline');
    event.baselineAfter = {
      id: requiredText(target.id, 'approvedBaseline.id'),
      revision: positiveInteger(target.revision, 'approvedBaseline.revision'),
      snapshotHash: requiredText(target.snapshotHash, 'approvedBaseline.snapshotHash')
    };
    if (!event.baselineBefore || event.baselineAfter.revision !== event.baselineBefore.revision + 1 ||
        event.baselineAfter.id === event.baselineBefore.id) {
      throw new Error('Approval must reference a new immutable baseline revision; the prior baseline cannot be overwritten');
    }
  }
  return event;
}
function normalizeAction(value) {
  const input = record(value, 'action');
  const status = String(input.status || 'Open').trim();
  if (!ACTION_STATUSES.includes(status)) throw new TypeError('Unsupported action status');
  return {
    actionId: requiredText(input.actionId, 'actionId'),
    projectId: requiredText(input.projectId, 'projectId'),
    sourceModule: requiredText(input.sourceModule, 'sourceModule'),
    sourceRecordId: requiredText(input.sourceRecordId, 'sourceRecordId'),
    title: requiredText(input.title, 'title'),
    owner: requiredText(input.owner, 'owner'),
    priority: requiredText(input.priority, 'priority'),
    dueDate: isoDate(input.dueDate, 'dueDate'),
    status,
    evidenceIds: Array.isArray(input.evidenceIds) ? [...new Set(input.evidenceIds.map(x => requiredText(x, 'evidenceId')))] : []
  };
}
function normalizeDocumentRevision(value, priorApprovedValue) {
  const input = record(value, 'document');
  const revision = positiveInteger(input.revision, 'revision');
  const prior = priorApprovedValue || null;
  if (prior) {
    record(prior, 'priorApprovedDocument');
    if (String(prior.status) !== 'Approved') throw new Error('Prior revision must be approved before superseding');
    if (revision !== positiveInteger(prior.revision, 'prior revision') + 1) {
      throw new Error('Document revisions must increase sequentially');
    }
    if (String(input.documentId || '') === String(prior.documentId || '')) {
      throw new Error('An approved document revision is immutable; create a new revision record');
    }
  } else if (revision !== 1) {
    throw new Error('The first document revision must be revision 1');
  }
  const status = String(input.status || 'Draft');
  if (!DOCUMENT_STATUSES.includes(status)) throw new TypeError('Unsupported document status');
  return {
    documentId: requiredText(input.documentId, 'documentId'),
    projectId: requiredText(input.projectId, 'projectId'),
    documentNumber: requiredText(input.documentNumber, 'documentNumber'),
    title: requiredText(input.title, 'title'),
    revision,
    status,
    driveFileId: requiredText(input.driveFileId, 'driveFileId'),
    supersedesDocumentId: prior ? requiredText(prior.documentId, 'prior documentId') : null
  };
}
function transitionNcr(currentValue, nextStatusValue, actorValue, evidenceIdsValue) {
  const current = record(currentValue, 'ncr');
  const currentStatus = String(current.status || 'Open');
  const nextStatus = requiredText(nextStatusValue, 'nextStatus');
  const actor = requiredText(actorValue, 'actor');
  const allowed = {
    Open: ['Containment'],
    Containment: ['CorrectiveAction'],
    CorrectiveAction: ['Verification'],
    Verification: ['CorrectiveAction', 'Closed'],
    Closed: []
  };
  if (!NCR_STATUSES.includes(currentStatus) || !allowed[currentStatus].includes(nextStatus)) {
    throw new Error('Invalid NCR transition: ' + currentStatus + ' -> ' + nextStatus);
  }
  const evidenceIds = Array.isArray(evidenceIdsValue) ? [...new Set(evidenceIdsValue.map(x => requiredText(x, 'evidenceId')))] : [];
  if (nextStatus === 'Closed' && (!current.verificationPassed || !evidenceIds.length)) {
    throw new Error('NCR closure requires passed verification and recorded evidence');
  }
  return {
    ncrId: requiredText(current.ncrId, 'ncrId'),
    projectId: requiredText(current.projectId, 'projectId'),
    from: currentStatus, to: nextStatus, actor, evidenceIds
  };
}

module.exports = {
  IMPACT_AREAS, CHANGE_STATUSES, ACTION_STATUSES, DOCUMENT_STATUSES, NCR_STATUSES,
  validateImpactAssessment, validateApprovalStages, transitionChangeRequest,
  normalizeAction, normalizeDocumentRevision, transitionNcr
};
