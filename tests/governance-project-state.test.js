'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const governance = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');

function extractFunction(name) {
  const start = governance.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = governance.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < governance.length; index += 1) {
    if (governance[index] === '{') depth += 1;
    if (governance[index] === '}') {
      depth -= 1;
      if (depth === 0) return governance.slice(start, index + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

test('new governance work is blocked after project archival before target reads or writes', () => {
  const cases = [
    ['apiSaveMeetingRecord', 'const pid ='],
    ['apiSaveChangeRequest', 'const pid ='],
    ['apiUpsertUnifiedAction', 'const status ='],
    ['apiCreateDocumentRevision', 'const input ='],
    ['apiSubmitDocumentRevisionForReview', 'const existing =']
  ];
  for (const [name, nextStep] of cases) {
    const body = extractFunction(name);
    const authorization = body.lastIndexOf('assertProjectAssignment_(ctx, projectId)');
    const activeGuard = body.indexOf('assertExecutionProjectActive_(projectId)', authorization);
    const followingStep = body.indexOf(nextStep, authorization);
    assert.ok(authorization >= 0 && activeGuard > authorization && followingStep > activeGuard,
      name + ' must authorize, reject archived projects, then continue');
  }
});

test('governance close-out transitions remain available for archived projects', () => {
  const pendingApproval = extractFunction('apiRecordChangeApproval');
  assert.match(pendingApproval, /if \(!decisionAction\) assertExecutionProjectActive_\(projectId\)/,
    'new Pending approval stages are blocked while final approval decisions remain close-out actions');

  const changeTransition = extractFunction('apiTransitionChangeRequest');
  assert.match(changeTransition, /\['Approved', 'Rejected', 'Withdrawn'\].*indexOf\(String\(nextStatus/);
  assert.match(changeTransition, /assertExecutionProjectActive_\(projectId\)/);

  const actionTransition = extractFunction('apiTransitionUnifiedAction');
  assert.match(actionTransition, /\['Completed', 'Cancelled'\].*indexOf\(String\(nextStatus/);
  assert.match(actionTransition, /assertExecutionProjectActive_\(projectId\)/);

  for (const name of ['apiTransitionMeetingRecord', 'apiAcknowledgeDocumentTransmittal',
    'apiRejectDocumentRevision', 'apiApproveDocumentRevision']) {
    assert.doesNotMatch(extractFunction(name), /assertExecutionProjectActive_\(projectId\)/,
      name + ' remains available for controlled close-out of existing governance records');
  }
});
