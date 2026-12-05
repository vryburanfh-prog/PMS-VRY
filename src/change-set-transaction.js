'use strict';

const { validateStructuredChangeSet } = require('./change-set-contract');

function requiredAdapter(adapter, method) {
  if (!adapter || typeof adapter[method] !== 'function') {
    throw new TypeError('Change-set adapter must implement ' + method);
  }
}
function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function canonicalJson(value) {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
    .map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
}
function changeSetFingerprint(changeSet) {
  return require('node:crypto').createHash('sha256').update(canonicalJson(changeSet), 'utf8').digest('hex');
}
function executeApprovedChangeSet(rawChangeSet, actor, adapter) {
  const changeSet = validateStructuredChangeSet(rawChangeSet);
  const actorId = String(actor || '').trim();
  if (!actorId) throw new TypeError('Authenticated actor is required');
  [
    'withLock', 'getTransaction', 'getChangeRequest', 'getApprovalSummary', 'getBaseline',
    'readRecord', 'writeJournal', 'createRecord', 'updateRecord', 'deleteRecord',
    'writeAudit'
  ].forEach(method => requiredAdapter(adapter, method));

  const requestFingerprint = changeSetFingerprint(changeSet);
  return adapter.withLock(() => {
    const prior = adapter.getTransaction(changeSet.changeSetId);
    if (prior && prior.Status === 'Committed') {
      if (!prior.Request_Fingerprint || prior.Request_Fingerprint !== requestFingerprint) {
        throw new Error('Committed change-set replay rejected: the transaction ID was reused with a different or unverifiable request fingerprint');
      }
      return { committed: true, replayed: true, changeSetId: changeSet.changeSetId };
    }
    if (prior && prior.Status === 'Prepared') {
      throw new Error('Change set is blocked because a prior execution remains Prepared; administrator reconciliation is required');
    }
    if (prior && prior.Status === 'Rollback_Failed') {
      throw new Error('Change set is blocked because a prior rollback failed; administrator reconciliation is required');
    }
    const request = adapter.getChangeRequest(changeSet.changeRequestId);
    if (!request || String(request.Project_ID || request.projectId || '') !== changeSet.projectId ||
        String(request.Status || request.status || '') !== 'Approved') {
      throw new Error('Change set requires an approved change request belonging to the same project');
    }
    const requestSourceId = String(request.Source_Baseline_ID || request.sourceBaselineId || '');
    const requestSourceRevision = Number(request.Source_Baseline_Revision != null ? request.Source_Baseline_Revision : request.sourceBaselineRevision);
    const requestTargetId = String(request.Approved_Baseline_ID || request.approvedBaselineId || '');
    const requestTargetRevision = Number(request.Approved_Baseline_Revision != null ? request.Approved_Baseline_Revision : request.approvedBaselineRevision);
    if (requestSourceId !== changeSet.sourceBaselineId || requestSourceRevision !== changeSet.sourceBaselineRevision ||
        requestTargetId !== changeSet.targetBaselineId || requestTargetRevision !== changeSet.targetBaselineRevision) {
      throw new Error('Change request source/approved baseline provenance does not match the change set');
    }
    const approval = adapter.getApprovalSummary(changeSet.changeRequestId, changeSet.projectId);
    if (!approval || approval.complete !== true || approval.rejected === true) {
      throw new Error('All required approval stages must be approved before applying a change set');
    }
    const source = adapter.getBaseline(changeSet.sourceBaselineId, changeSet.projectId);
    const target = adapter.getBaseline(changeSet.targetBaselineId, changeSet.projectId);
    if (!source || String(source.Status || source.status || '') !== 'Approved' || Number(source.Revision_Number || source.revision) !== changeSet.sourceBaselineRevision ||
        !target || Number(target.Revision_Number || target.revision) !== changeSet.targetBaselineRevision ||
        String(target.Status || target.status || '') !== 'Approved') {
      throw new Error('Source/target baseline identity, revision, or approval does not match the change set');
    }

    const prepared = changeSet.operations.map(operation => {
      const current = adapter.readRecord(operation.domain, operation.recordId, changeSet.projectId);
      if (operation.action === 'create') {
        if (current) throw new Error('Create target already exists: ' + operation.recordId);
      } else {
        if (!current) throw new Error('Change target does not exist: ' + operation.recordId);
        if (String(current.Project_ID || current.projectId || '') !== changeSet.projectId) {
          throw new Error('Change target belongs to another project: ' + operation.recordId);
        }
        const currentRevision = Number(current.Record_Revision || current.revision);
        if (!Number.isInteger(currentRevision) || currentRevision !== operation.expectedRevision) {
          throw new Error('Stale record revision for ' + operation.recordId);
        }
      }
      return { operation, before: clone(current) };
    });

    const journal = {
      Change_Set_ID: changeSet.changeSetId, Project_ID: changeSet.projectId,
      Change_Request_ID: changeSet.changeRequestId, Actor_ID: actorId,
      Request_Fingerprint: requestFingerprint,
      Status: 'Prepared', Operations_JSON: JSON.stringify(prepared),
      Created_At: new Date().toISOString(), Updated_At: new Date().toISOString()
    };
    adapter.writeJournal(journal);
    const applied = [];
    try {
      prepared.forEach(item => {
        const op = item.operation;
        const envelope = {
          Project_ID: changeSet.projectId, Record_Revision:
            op.action === 'create' ? 1 : op.expectedRevision + 1,
          Change_Set_ID: changeSet.changeSetId, Change_Request_ID: changeSet.changeRequestId,
          Updated_By: actorId
        };
        // Register the before-image before invoking the adapter. A Sheet/API write can
        // mutate storage and still throw (for example, during a later flush/response).
        // Compensate the attempted operation as well as earlier completed operations.
        applied.push(item);
        if (op.action === 'create') adapter.createRecord(op.domain, op.recordId, Object.assign({}, op.payload, envelope));
        else if (op.action === 'update') adapter.updateRecord(op.domain, op.recordId, Object.assign({}, op.payload, envelope));
        else adapter.deleteRecord(op.domain, op.recordId);
      });
      adapter.writeAudit({
        Project_ID: changeSet.projectId, Actor_ID: actorId,
        Event_Type: 'APPLY_APPROVED_CHANGE_SET', Change_Set_ID: changeSet.changeSetId,
        Change_Request_ID: changeSet.changeRequestId,
        Affected_Records_JSON: JSON.stringify(prepared.map(item => ({
          domain: item.operation.domain, recordId: item.operation.recordId,
          action: item.operation.action
        })))
      });
      adapter.writeJournal(Object.assign({}, journal, {
        Status: 'Committed', Updated_At: new Date().toISOString()
      }));
      return { committed: true, replayed: false, changeSetId: changeSet.changeSetId, affectedCount: applied.length };
    } catch (error) {
      const rollbackErrors = [];
      for (let index = applied.length - 1; index >= 0; index--) {
        const item = applied[index], op = item.operation;
        try {
          if (op.action === 'create') adapter.deleteRecord(op.domain, op.recordId);
          else if (op.action === 'update') adapter.restoreRecord
            ? adapter.restoreRecord(op.domain, op.recordId, item.before)
            : adapter.updateRecord(op.domain, op.recordId, item.before);
          else adapter.createRecord(op.domain, op.recordId, item.before);
        } catch (rollbackError) {
          rollbackErrors.push(String(rollbackError && rollbackError.message || rollbackError));
        }
      }
      let status = rollbackErrors.length ? 'Rollback_Failed' : 'Rolled_Back';
      try {
        adapter.writeJournal(Object.assign({}, journal, {
          Status: status, Failure_Message: String(error && error.message || error),
          Rollback_Errors_JSON: JSON.stringify(rollbackErrors),
          Updated_At: new Date().toISOString()
        }));
      } catch (journalError) {
        rollbackErrors.push('Unable to persist rollback result: ' + String(journalError && journalError.message || journalError));
        status = 'Rollback_Failed';
      }
      if (rollbackErrors.length) {
        const failure = new Error('Change-set application failed and rollback is incomplete: ' + rollbackErrors.join('; '));
        failure.rollbackFailed = true;
        throw failure;
      }
      throw new Error('Change-set application failed; all applied operations were rolled back: ' +
        String(error && error.message || error));
    }
  });
}

module.exports = { executeApprovedChangeSet };
