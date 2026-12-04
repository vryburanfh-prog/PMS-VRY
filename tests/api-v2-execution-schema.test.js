'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const requestStart = source.indexOf('const API_V2_REQUEST_SCHEMAS_');
const objectStart = source.indexOf('const API_V2_OBJECT_SCHEMAS_', requestStart);
const validatorStart = source.indexOf('function validateApiV2Request_(', objectStart);
const validatorOpen = source.indexOf('{', validatorStart);
let depth = 0, validatorEnd = -1;
for (let i = validatorOpen; i < source.length; i += 1) {
  if (source[i] === '{') depth += 1;
  if (source[i] === '}') {
    depth -= 1;
    if (depth === 0) { validatorEnd = i + 1; break; }
  }
}
assert.ok(requestStart >= 0 && objectStart > requestStart && validatorEnd > validatorStart);
const context = vm.createContext({});
vm.runInContext(
  source.slice(requestStart, objectStart) +
  source.slice(objectStart, validatorStart) +
  source.slice(validatorStart, validatorEnd),
  context
);

test('V2 Quality Acceptance contract accepts one child execution target and validates quantity fields', () => {
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Sub_Activity_ID: 'SA-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12,
    Unit: 'm', evidenceIds: ['DOC-1']
  }]), true);
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Activity_ID: 'A-1', Sub_Activity_ID: 'SA-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), /exactly one Activity/);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Sub_Activity_ID: 'SA-1', Task_ID: 'T-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), /exactly one Activity/);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Task_ID: 'T-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: ''
  }]), /Missing required field Accepted_Quantity/);
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Activity_ID: 'A-1', WBS_ID: '', Unit: '', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 1
  }]), true);
});

test('V2 EVM evidence contract accepts child references and rejects ambiguous child targets', () => {
  const payload = {
    Measurement_Method: 'Physical Measurement', Evidence_Date: '2026-12-04',
    Control_Period: '2026-12', Earned_Value_Amount: 100, Currency_Code: 'PHP',
    Task_ID: 'T-1', Source_Acceptance_ID: 'QACC-1'
  };
  assert.equal(context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', payload]), true);
  assert.equal(context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
    ...payload, Activity_ID: '', WBS_ID: '', Sub_Activity_ID: ''
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
    ...payload, Sub_Activity_ID: 'SA-1'
  }]), /cannot identify both a Sub-Activity and a Task/);
});

test('V2 execution dependency schema permits an empty predecessor to clear a managed link', () => {
  assert.equal(context.validateApiV2Request_('apiSaveExecutionDependency', ['P-1', {
    Predecessor_ID: '', Successor_ID: 'T-2', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0
  }]), true);
});
