'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  IMPACT_AREAS, validateImpactAssessment, validateApprovalStages,
  transitionChangeRequest, normalizeAction, normalizeDocumentRevision, transitionNcr
} = require('../src/governance-contracts');

const completeImpacts = Object.fromEntries(IMPACT_AREAS.map(area => [area, {
  affected: area === 'schedule', summary: area === 'schedule' ? 'Update activity logic and forecast' : 'Assessed; no impact'
}]));

test('change request submission requires an explicit impact assessment across all governance areas', () => {
  const result = validateImpactAssessment(completeImpacts);
  assert.equal(result.complete, true);
  assert.deepEqual(result.missingAreas, []);
  const incomplete = { ...completeImpacts };
  delete incomplete.quality;
  const check = validateImpactAssessment(incomplete);
  assert.equal(check.complete, false);
  assert.deepEqual(check.missingAreas, ['quality']);
  const change = {
    changeRequestId: 'CR-1', projectId: 'P-1', title: 'Resequence commissioning',
    rationale: 'Access constraints require resequencing', status: 'Draft',
    baselineId: 'BL-1', baselineRevision: 4, impactAssessment: incomplete
  };
  assert.throws(() => transitionChangeRequest(change, 'Submitted', 'pm@example.test', {
    occurredAt: '2026-12-03T10:00:00Z'
  }), /impact assessment is incomplete/);
});

test('approved change requires complete approvals and a new immutable baseline reference', () => {
  const change = {
    changeRequestId: 'CR-2', projectId: 'P-1', title: 'Revise sequence',
    rationale: 'Approved site coordination change', status: 'InReview',
    baselineId: 'BL-1', baselineRevision: 4, impactAssessment: completeImpacts
  };
  const approvals = [
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Approved', assignedTo: 'pmo@example.test', decisionBy: 'pmo@example.test' },
    { stageKey: 'Finance', order: 2, requiredRole: 'Finance', status: 'Approved', assignedTo: 'finance@example.test', decisionBy: 'finance@example.test' }
  ];
  assert.throws(() => transitionChangeRequest(change, 'Approved', 'pmo@example.test', {
    occurredAt: '2026-12-03T10:00:00Z', approvalStages: [approvals[0], { ...approvals[1], status: 'Pending' }],
    approvedBaseline: { id: 'BL-2', revision: 5, snapshotHash: 'sha256:abc' }
  }), /All required approval stages/);
  assert.throws(() => transitionChangeRequest(change, 'Approved', 'pmo@example.test', {
    occurredAt: '2026-12-03T10:00:00Z', approvalStages: approvals,
    approvedBaseline: { id: 'BL-1', revision: 5, snapshotHash: 'sha256:abc' }
  }), /new immutable baseline revision/);
  const event = transitionChangeRequest(change, 'Approved', 'pmo@example.test', {
    occurredAt: '2026-12-03T10:00:00Z', approvalStages: approvals,
    approvedBaseline: { id: 'BL-2', revision: 5, snapshotHash: 'sha256:abc' }
  });
  assert.equal(event.baselineBefore.revision, 4);
  assert.equal(event.baselineAfter.revision, 5);
  assert.equal(event.baselineAfter.id, 'BL-2');
});

test('approval stages require unique keys and ordered stage numbers', () => {
  const stages = validateApprovalStages([
    { stageKey: 'Finance', order: 2, requiredRole: 'Finance', status: 'Pending', assignedTo: 'finance@example.test' },
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Approved', assignedTo: 'pmo@example.test', decisionBy: 'pmo@example.test' }
  ]);
  assert.deepEqual(stages.stages.map(item => item.stageKey), ['PMO', 'Finance']);
  assert.deepEqual(stages.pending, ['Finance']);
  assert.equal(stages.complete, false);
  assert.throws(() => validateApprovalStages([
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Approved' }
  ]), /assignedTo/);
  assert.throws(() => validateApprovalStages([
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Skipped', assignedTo: 'pmo@example.test', decisionBy: 'pmo@example.test' }
  ]), /require decisionBy and skipReason/);
  assert.throws(() => validateApprovalStages([
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Pending', assignedTo: 'pmo@example.test' },
    { stageKey: 'Finance', order: 2, requiredRole: 'Finance', status: 'Approved',
      assignedTo: 'finance@example.test', decisionBy: 'finance@example.test' }
  ]), /completed in order/);
  assert.throws(() => validateApprovalStages([
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', status: 'Approved',
      assignedTo: 'other@example.test', decisionBy: 'pmo@example.test' }
  ]), /assigned approver/);
  assert.throws(() => validateApprovalStages([
    { stageKey: 'PMO', order: 1, requiredRole: 'PMO', assignedTo: 'pmo@example.test' },
    { stageKey: 'Finance', order: 1, requiredRole: 'Finance', assignedTo: 'finance@example.test' }
  ]), /must be unique/);
});

test('unified action records require source linkage, ownership, priority and real due dates', () => {
  const action = normalizeAction({
    actionId: 'ACT-1', projectId: 'P-1', sourceModule: 'Risks', sourceRecordId: 'R-3',
    title: 'Mitigate access constraint', owner: 'site.manager@example.test',
    priority: 'High', dueDate: '2026-12-15', status: 'InProgress',
    evidenceIds: ['DOC-1', 'DOC-1']
  });
  assert.equal(action.status, 'InProgress');
  assert.deepEqual(action.evidenceIds, ['DOC-1']);
  assert.throws(() => normalizeAction({
    actionId: 'ACT-2', projectId: 'P-1', sourceModule: 'Issues', sourceRecordId: 'I-1',
    title: 'Resolve issue', owner: 'owner', priority: 'High', dueDate: '2026-02-30'
  }), /real YYYY-MM-DD date/);
});

test('approved document revisions are immutable and new revisions are sequential', () => {
  const first = normalizeDocumentRevision({
    documentId: 'DOC-1-R1', projectId: 'P-1', documentNumber: 'DWG-001',
    title: 'Fiber route drawing', revision: 1, driveFileId: 'file-1', status: 'Approved'
  });
  assert.equal(first.revision, 1);
  assert.throws(() => normalizeDocumentRevision({
    documentId: 'DOC-1-R1', projectId: 'P-1', documentNumber: 'DWG-001',
    title: 'Fiber route drawing', revision: 2, driveFileId: 'file-2'
  }, first), /immutable/);
  const second = normalizeDocumentRevision({
    documentId: 'DOC-1-R2', projectId: 'P-1', documentNumber: 'DWG-001',
    title: 'Fiber route drawing', revision: 2, driveFileId: 'file-2'
  }, first);
  assert.equal(second.supersedesDocumentId, 'DOC-1-R1');
  assert.equal(second.revision, 2);
});

test('NCR closure requires corrective verification and evidence', () => {
  const ncr = { ncrId: 'NCR-1', projectId: 'P-1', status: 'Verification', verificationPassed: false };
  assert.throws(() => transitionNcr(ncr, 'Closed', 'qa@example.test', ['PHOTO-1']), /passed verification/);
  const closed = transitionNcr({ ...ncr, verificationPassed: true }, 'Closed', 'qa@example.test', ['PHOTO-1']);
  assert.equal(closed.to, 'Closed');
  assert.deepEqual(closed.evidenceIds, ['PHOTO-1']);
  assert.throws(() => transitionNcr({ ...ncr, status: 'Closed' }, 'Open', 'qa@example.test', []), /Invalid NCR transition/);
});
