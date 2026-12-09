'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const changeSet = fs.readFileSync(path.join(__dirname, '..', 'ChangeSet.gs'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const presentationHtml = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');

test('versioned API dispatcher parses and wraps legacy RPC responses', () => {
 assert.doesNotThrow(() => new vm.Script(security));
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 assert.ok(start >= 0 && end > start);
 const body = security.slice(start, end);
 assert.ok(body.includes('apiDispatch(endpoint, args, token)'));
 assert.ok(body.includes("contract: 'pms-vry.apps-script-rpc'"));
 assert.ok(body.includes('schemaVersion: 1'));
 assert.ok(body.includes('requestId: requestId'));
});

test('versioned API dispatcher normalizes errors without returning stack traces', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 const body = security.slice(start, end);
 assert.ok(body.includes('contractErrorCode_(error)'));
 assert.ok(body.includes('retryable: retryable'));
 assert.ok(body.includes('catch (error)'));
 assert.ok(!body.includes('error.stack'));
});

test('legacy dispatcher remains available and V2 is an intentional gateway exception', () => {
 assert.ok(security.includes('function apiDispatch(functionName, args, token)'));
 assert.ok(security.includes('function apiDispatchV2(functionName, args, token, requestIdValue, idempotencyKeyValue)'));
 const auth = fs.readFileSync(path.join(__dirname, 'api-auth-coverage.test.js'), 'utf8');
 assert.ok(auth.includes("'apiDispatchV2'"));
});

test('V2 wraps legacy RPCs that only carry metadata instead of a full envelope', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 const body = security.slice(start, end);
 assert.ok(body.includes("typeof data.success === 'boolean'"));
 assert.ok(body.includes("Object.prototype.hasOwnProperty.call(data, 'data')"));
 assert.ok(body.includes("Object.prototype.hasOwnProperty.call(data, 'error')"));
});

test('V2 preserves existing envelope data while ensuring endpoint and request ID metadata', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 const body = security.slice(start, end);
 assert.ok(body.includes('endpoint: endpoint || \'unknown\', requestId: requestId'));
 assert.ok(body.includes('if (!Array.isArray(args)) throw new Error(\'API arguments must be an array.\')'));
 assert.ok(body.includes("/^[A-Za-z0-9._:-]{1,80}$/.test(suppliedRequestId) ? suppliedRequestId : Utilities.getUuid()"));
 assert.ok(body.includes('Object.assign({}, data.meta'));
});

test('V2 classifies reused request fingerprints as conflicts and uncertain transactions distinctly', () => {
 assert.match(security, /already been used\|duplicate\|conflict\|revision mismatch\|request fingerprint/);
 assert.match(security, /prior execution remains prepared\|administrator reconciliation is required/);
});

test('V2 rejects non-array argument payloads and replaces untrusted reserved envelope metadata', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 const body = security.slice(start, end);
 assert.ok(body.includes("if (!Array.isArray(args)) throw new Error('API arguments must be an array.')"));
 assert.ok(body.includes("endpoint: endpoint || 'unknown', requestId: requestId"));
 assert.ok(body.includes("contract: 'pms-vry.apps-script-rpc', schemaVersion: 1"));
});

test('V2 validates top-level argument count and types for Phase 3 APIs before dispatch', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 assert.ok(registryStart >= 0 && helperStart > registryStart && helperEnd > helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiAssignProjectCalendar', ['P-1', 'CAL-1', 2, 1]), true);
 assert.throws(() => context.validateApiV2Request_('apiAssignProjectCalendar', ['P-1', 'CAL-1', 'two', 1]), /Invalid integer argument/);
 assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1']), /Invalid argument count/);
 assert.throws(() => context.validateApiV2Request_('apiApplyApprovedChangeSet', ['P-1', []]), /Invalid object argument/);
 assert.equal(context.validateApiV2Request_('apiLegacyEndpoint', ['untyped', 1]), true);
 assert.equal(context.validateApiV2Request_('apiGetPortfolioControlsSummary', []), true);
 assert.equal(context.validateApiV2Request_('apiGetPortfolioControlsSummary', [null]), true);
 assert.equal(context.validateApiV2Request_('apiToggleUserStatus', ['U-1', false]), true, 'the audit reason is optional for existing two-argument callers');
 assert.equal(context.validateApiV2Request_('apiToggleUserStatus', ['U-1', false, 'Administrative review']), true);
 assert.throws(() => context.validateApiV2Request_('apiToggleUserStatus', ['U-1', false, 123]), /Invalid string argument/);
 const dispatcherStart = security.indexOf('function apiDispatchV2(');
 const dispatcherEnd = security.indexOf('function apiDispatch(', dispatcherStart);
 const dispatcher = security.slice(dispatcherStart, dispatcherEnd);
 assert.ok(dispatcher.indexOf('validateApiV2Request_(endpoint, args)') < dispatcher.indexOf('apiDispatch(endpoint, args, token)'));
});

test('V2 request schemas cover governance, calendar, change-set and EVM mutation endpoints', () => {
 const start = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const end = security.indexOf('function validateApiV2Request_(', start);
 const registry = security.slice(start, end);
 for (const endpoint of [
  'apiCreateProjectCalendarVersion','apiAssignProjectCalendar','apiSaveChangeRequest',
  'apiTransitionChangeRequest','apiApplyApprovedChangeSet','apiCreateEvmCostBaseline',
  'apiReviewEvmActualCost','apiSubmitEvmPeriodControl','apiRecordQualityAcceptance'
 ]) assert.ok(registry.includes(endpoint + ':'));
});

test('V2 validates nested Earned Value evidence payload fields before dispatch', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
  Measurement_Method: 'Units Complete', Evidence_Date: '2026-12-04',
  Control_Period: '2026-12', Earned_Value_Amount: '1250.00', Currency_Code: 'PHP',
  Activity_ID: 'ACT-1', Evidence_Document_IDs: []
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
  Evidence_Date: '2026-12-04', Control_Period: '2026-12',
  Earned_Value_Amount: 1250, Currency_Code: 'PHP'
 }]), /Missing required field Measurement_Method/);
 assert.throws(() => context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
  Measurement_Method: 'Units Complete', Evidence_Date: '2026-12-04',
  Control_Period: '2026-12', Earned_Value_Amount: 'not-a-number', Currency_Code: 'PHP'
 }]), /Invalid number field Earned_Value_Amount/);
 assert.throws(() => context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
  Measurement_Method: 'Units Complete', Evidence_Date: '2026-12-04',
  Control_Period: '2026-12', Earned_Value_Amount: 100, Currency_Code: 'PHP',
  Evidence_Document_IDs: 'DOC-1'
 }]), /Invalid array field Evidence_Document_IDs/);
});

test('V2 validates nested Actual Cost payload fields before dispatch', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiCreateEvmActualCost', ['P-1', {
  Cost_Date: '2026-12-04', Control_Period: '2026-12',
  Cost_Category: 'Materials', Actual_Cost_Amount: '875.50',
  Currency_Code: 'PHP', Evidence_Document_IDs: []
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiCreateEvmActualCost', ['P-1', {
  Cost_Date: '2026-12-04', Control_Period: '2026-12',
  Actual_Cost_Amount: 875.5, Currency_Code: 'PHP'
 }]), /Missing required field Cost_Category/);
 assert.throws(() => context.validateApiV2Request_('apiCreateEvmActualCost', ['P-1', {
  Cost_Date: '2026-12-04', Control_Period: '2026-12',
  Cost_Category: 'Materials', Actual_Cost_Amount: 'invalid',
  Currency_Code: 'PHP'
 }]), /Invalid number field Actual_Cost_Amount/);
});

test('V2 validates nested Change Request and Approval Stage payloads, including supported aliases', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
  title: 'Scope adjustment', rationale: 'Site access change',
  impactAssessment: { scheduleDays: 3 }, supportingDocumentIds: []
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
  title: 'Scope adjustment'
 }]), /Missing required field Rationale/);
 assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
  Title: 'Scope adjustment', Rationale: 'Reason',
  Impact_Assessment_JSON: 'not-an-object'
 }]), /Invalid object field Impact_Assessment_JSON/);
 assert.equal(context.validateApiV2Request_('apiRecordChangeApproval', ['P-1', 'CR-1', {
  stageKey: 'PMO', order: 1, requiredRole: 'Project Manager',
  assignedTo: 'pm@example.com', status: 'Pending'
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiRecordChangeApproval', ['P-1', 'CR-1', {
  stageKey: 'PMO', order: 'first', requiredRole: 'Project Manager',
  assignedTo: 'pm@example.com'
 }]), /Invalid number field Stage_Order/);
});

test('V2 converts legacy success:false results into stable error envelopes', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('\nfunction apiDispatch(', start);
 const context = {
  Utilities: { getUuid: () => 'generated-request-id' },
  validateApiV2Request_: () => true,
  apiDispatch: () => ({ success: false, message: 'Project not found for this request.', field: 'Project_ID' }),
  contractErrorCode_: error => /project not found/i.test(error.message) ? 'PROJECT_NOT_FOUND' : 'INTERNAL_ERROR'
 };
 vm.createContext(context);
 vm.runInContext(security.slice(start, end), context);
 const result = context.apiDispatchV2('apiGetProjectControlsInputs', ['P-1'], 'token', 'request-1');
 assert.equal(result.success, false);
 assert.equal(result.data, null);
 assert.equal(result.error.code, 'PROJECT_NOT_FOUND');
 assert.equal(result.error.details.field, 'Project_ID');
 assert.equal(result.meta.requestId, 'request-1');
});

test('V2 replaces unsafe caller request IDs before returning the envelope', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('\nfunction apiDispatch(', start);
 const context = {
  Utilities: { getUuid: () => 'safe-generated-id' },
  validateApiV2Request_: () => true,
  apiDispatch: () => ({ ok: true }),
  contractErrorCode_: () => 'INTERNAL_ERROR'
 };
 vm.createContext(context);
 vm.runInContext(security.slice(start, end), context);
 const result = context.apiDispatchV2('legacyEndpoint', [], 'token', 'bad\nrequest');
 assert.equal(result.meta.requestId, 'safe-generated-id');
});

function countCallArguments_(source, openIndex) {
 let parens = 1, braces = 0, brackets = 0, quote = null, escaped = false;
 let lineComment = false, blockComment = false, commas = 0, hasArgument = false;
 for (let i = openIndex + 1; i < source.length; i++) {
  const ch = source[i], next = source[i + 1];
  if (lineComment) { if (ch === '\n') lineComment = false; continue; }
  if (blockComment) { if (ch === '*' && next === '/') { blockComment = false; i++; } continue; }
  if (quote) {
   if (escaped) { escaped = false; continue; }
   if (ch === '\\') { escaped = true; continue; }
   if (ch === quote) quote = null;
   continue;
  }
  if (ch === '/' && next === '/') { lineComment = true; i++; continue; }
  if (ch === '/' && next === '*') { blockComment = true; i++; continue; }
  if (ch === "'" || ch === '"' || ch === '`') { quote = ch; hasArgument = true; continue; }
  if (ch === '(') { parens++; hasArgument = true; continue; }
  if (ch === ')') { parens--; if (parens === 0) return commas + (hasArgument ? 1 : 0); hasArgument = true; continue; }
  if (ch === '{') { braces++; hasArgument = true; continue; }
  if (ch === '}') { braces--; hasArgument = true; continue; }
  if (ch === '[') { brackets++; hasArgument = true; continue; }
  if (ch === ']') { brackets--; hasArgument = true; continue; }
  if (ch === ',' && parens === 1 && braces === 0 && brackets === 0) { commas++; hasArgument = false; continue; }
  if (!/\s/.test(ch)) hasArgument = true;
 }
 return -1;
}

test('main PMO RPC adapter uses V2 and preserves legacy success/failure callback semantics', () => {
 const start = indexHtml.indexOf('const PMS_SERVER_RUN =');
 const end = indexHtml.indexOf('window.addEventListener', start);
 const adapter = indexHtml.slice(start, end);
 assert.ok(start >= 0 && end > start);
 assert.ok(adapter.includes(".apiDispatchV2(prop, args, token, '', idempotencyKey)"));
 assert.ok(adapter.includes("result.meta.contract === 'pms-vry.apps-script-rpc'"));
 assert.ok(adapter.includes('ok(result.data)'));
 assert.ok(adapter.includes('success: false'));
 assert.ok(adapter.includes('Object.assign({}, apiError.details || {}, {'));
 assert.ok(adapter.includes('errorCode: String(apiError.code || \'INTERNAL_ERROR\')'));
 assert.ok(!adapter.includes('.apiDispatch(prop, args, token)'));
});

test('all main and presentation client calls match their V2 top-level argument schemas', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 const schemas = vm.runInContext('API_V2_REQUEST_SCHEMAS_', context);
 for (const [clientName, source] of [['main', indexHtml], ['presentation', presentationHtml]]) {
  const calls = [...source.matchAll(/\.((?:api)[A-Za-z0-9_]+)\s*\(/g)];
  const checked = [];
  const usedEndpoints = new Set(calls.map(match => match[1]).filter(endpoint => endpoint !== 'apiDispatch' && endpoint !== 'apiDispatchV2'));
  const missingSchemas = [...usedEndpoints].filter(endpoint => !schemas[endpoint]);
  assert.deepEqual(missingSchemas, [], 'every ' + clientName + '-client API endpoint must have a V2 request schema');
  for (const match of calls) {
   const endpoint = match[1], schema = schemas[endpoint];
   if (!schema) continue;
   const open = match.index + match[0].lastIndexOf('(');
   const count = countCallArguments_(source, open);
   const minimum = schema.args.filter(spec => spec.optional !== true).length;
   assert.ok(count >= minimum && count <= schema.args.length,
    clientName + ' client: ' + endpoint + ' at line ' + (source.slice(0, open).split('\n').length) + ' has ' + count +
    ' args; V2 expects ' + minimum + '..' + schema.args.length);
   checked.push(endpoint);
  }
  assert.equal(new Set(checked).size, usedEndpoints.size, 'every ' + clientName + '-client API endpoint must be checked against its V2 schema');
 }
});

test('Presentation dashboard routes every API call through its V2 adapter', () => {
 const start = presentationHtml.indexOf('const PMS_SERVER_RUN = (() =>');
 const endMarker = '    })();';
 const end = presentationHtml.indexOf(endMarker, start) + endMarker.length;
 assert.ok(start >= 0 && end > start, 'Presentation V2 adapter must be present');
 const adapter = presentationHtml.slice(start, end);
 assert.ok(adapter.includes(".apiDispatchV2(prop, args, token, '', idempotencyKey)"));
 assert.ok(adapter.includes("result.meta.contract === 'pms-vry.apps-script-rpc'"));
 assert.ok(!presentationHtml.slice(end).includes('google.script.run'),
  'all Presentation dashboard RPC calls outside the adapter must use PMS_SERVER_RUN');
 assert.ok(presentationHtml.slice(end).includes('PMS_SERVER_RUN.withSuccessHandler'),
  'Presentation client calls must use the V2 proxy');
});

test('change-set nested validation runs only after project authorization', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 assert.ok(helperStart >= 0 && helperEnd > helperStart);
 assert.ok(!security.slice(helperStart, helperEnd).includes('validateAppsScriptChangeSet_'),
  'the V2 pre-auth request-shape validator must not inspect nested change-set fields');
 const start = changeSet.indexOf('function apiApplyApprovedChangeSet(');
 const end = changeSet.indexOf('\nfunction executeApprovedChangeSetAppsScript_(', start);
 assert.ok(start >= 0 && end > start);
 const endpoint = changeSet.slice(start, end);
 assert.ok(endpoint.indexOf('changeSetRequireProject_(projectId)') < endpoint.indexOf('validateAppsScriptChangeSet_(rawChangeSet)'),
  'the nested change-set validator must run after project authorization');
});

test('main client authentication, session and logout calls use the V2 adapter', () => {
 const start = indexHtml.indexOf('const PMS_SERVER_RUN = (() =>');
 const end = indexHtml.indexOf('    })();', start) + '    })();'.length;
 assert.ok(start >= 0 && end > start);
 const adapter = indexHtml.slice(start, end);
 assert.ok(adapter.includes("prop === 'apiLoginWithGoogleCredential'"));
 assert.ok(adapter.includes("prop === 'apiLoginWithPassword'"));
 assert.ok(indexHtml.includes('.apiLoginWithGoogleCredential(response.credential)'));
 assert.ok(indexHtml.includes('.apiLoginWithPassword('));
 assert.ok(indexHtml.includes('.apiGetSessionContext()'));
 assert.ok(indexHtml.includes('.apiLogout()'));
 assert.ok(!indexHtml.includes('.apiDispatch('), 'the browser must not call the legacy generic dispatcher directly');
 assert.ok(!indexHtml.slice(end).includes('google.script.run'), 'all main-client RPCs outside the adapter must use V2');
});

test('V2 login schemas preserve legacy empty-field handling', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiLoginWithGoogleCredential', ['']), true);
 assert.equal(context.validateApiV2Request_('apiLoginWithPassword', ['', '']), true);
 assert.equal(context.validateApiV2Request_('apiLogout', []), true);
 assert.throws(() => context.validateApiV2Request_('apiLoginWithPassword', ['user']), /argument count/);
});


test('V2 validates already-versioned success and failure envelope invariants before pass-through', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('function apiDispatch(', start);
 const dispatcher = security.slice(start, end);
 const makeContext = payload => ({
  Utilities: { getUuid: () => 'generated-request-id' },
  validateApiV2Request_: () => true,
  apiDispatch: () => payload,
  contractErrorCode_: error => /malformed versioned response/i.test(error.message) ? 'INTERNAL_ERROR' : 'VALIDATION_ERROR'
 });
 const validSuccess = {
  success: true, data: { progress: 0, rows: [] }, error: null,
  meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'apiGet', requestId: 'inner-id' }
 };
 let context = makeContext(validSuccess);
 vm.createContext(context);
 vm.runInContext(dispatcher, context);
 let result = context.apiDispatchV2('apiGetProjectControlsInputs', [], 'token', 'outer-id');
 assert.equal(result.success, true);
 assert.deepEqual(JSON.parse(JSON.stringify(result.data)), { progress: 0, rows: [] });
 assert.equal(result.meta.endpoint, 'apiGetProjectControlsInputs');
 assert.equal(result.meta.requestId, 'outer-id');

 const validFailure = {
  success: false, data: null,
  error: { code: 'CONFLICT', message: 'Stale revision.', retryable: false },
  meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'apiSave', requestId: 'inner-id' }
 };
 context = makeContext(validFailure);
 vm.createContext(context);
 vm.runInContext(dispatcher, context);
 result = context.apiDispatchV2('apiSaveProgressLog', [], 'token', 'outer-id');
 assert.equal(result.success, false);
 assert.equal(result.error.code, 'CONFLICT');

 const malformed = [
  Object.assign({}, validSuccess, { error: { code: 'CONFLICT' } }),
  Object.assign({}, validFailure, { data: { partial: true } }),
  Object.assign({}, validFailure, { error: { code: 'CONFLICT', message: ' ', retryable: false } }),
  Object.assign({}, validFailure, { error: { code: 'CONFLICT', message: 'Stale', retryable: 'no' } })
 ];
 for (const payload of malformed) {
  context = makeContext(payload);
  vm.createContext(context);
  vm.runInContext(dispatcher, context);
  result = context.apiDispatchV2('apiSaveProgressLog', [], 'token', 'outer-id');
  assert.equal(result.success, false);
  assert.equal(result.error.code, 'INTERNAL_ERROR');
  assert.match(result.error.message, /malformed versioned response/i);
 }
});


test('V2 validates nested interactive Gantt date, progress and status fields before dispatch', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiQuickUpdateGanttActivity', ['ACT-1', {
  Baseline_Start_Date: '2026-12-01', Forecast_Finish_Date: '2026-12-15',
  Planned_Progress: 35, Actual_Progress: 0, Status: 'In Progress', Is_Critical: false
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiQuickUpdateGanttActivity', ['ACT-1', {
  Forecast_Finish_Date: 123
 }]), /Invalid string field Forecast_Finish_Date/);
 assert.throws(() => context.validateApiV2Request_('apiQuickUpdateGanttActivity', ['ACT-1', {
  Actual_Progress: 'ahead'
 }]), /Invalid number field Actual_Progress/);
 assert.throws(() => context.validateApiV2Request_('apiQuickUpdateGanttActivity', ['ACT-1', {
  Is_Critical: 'false'
 }]), /Invalid boolean field Is_Critical/);
});


test('V2 validates nested Project create and update payload types before dispatch', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Request_('apiCreateProject', [{
  Project_Name: 'Fiber Network Upgrade', Client: 'Customer A',
  Contract_Value: '1250000', Approved_Budget: 1000000,
  Overall_Planned_Progress: 0, Overall_Actual_Progress: 0,
  Contract_Start_Date: '2026-12-01'
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiCreateProject', [{
  Client: 'Customer A'
 }]), /Missing required field Project_Name/);
 assert.throws(() => context.validateApiV2Request_('apiCreateProject', [{
  Project_Name: 'Fiber Network Upgrade', Contract_Value: 'not-a-number'
 }]), /Invalid number field Contract_Value/);
 assert.equal(context.validateApiV2Request_('apiUpdateProject', ['P-1', {
  Approved_Budget: '500000', Overall_Actual_Progress: 0, Project_Status: 'In Progress'
 }, 'approved correction']), true);
 assert.throws(() => context.validateApiV2Request_('apiUpdateProject', ['P-1', {
  Overall_Actual_Progress: 'ahead'
 }, 'correction']), /Invalid number field Overall_Actual_Progress/);
});


test('V2 validates execution hierarchy Main WBS, Activity, Sub-Activity and optional Task payloads', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);

 assert.equal(context.validateApiV2Request_('apiSaveMainWbs', [{
  Project_ID: 'P-1', Module_Name: 'Network Deployment', WBS_Code: '1.0',
  WBS_Weight: 0, Planned_Progress: 0, Actual_Progress: 0, Sequence: 1
 }]), true);
 // WBS_Code may be omitted for a new record; apiSaveMainWbs assigns it from the generated ID.
 assert.equal(context.validateApiV2Request_('apiSaveMainWbs', [{
  Project_ID: 'P-1', Module_Name: 'Network Deployment'
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiSaveMainWbs', [{
  Project_ID: 'P-1', Module_Name: 'Network Deployment', WBS_Code: '1.0',
  WBS_Weight: 'heavy'
 }]), /Invalid number field WBS_Weight/);
 assert.throws(() => context.validateApiV2Request_('apiSaveMainWbs', [{
  Project_ID: 'P-1', WBS_Code: '1.0'
 }]), /Missing required field Module_Name/);

 assert.equal(context.validateApiV2Request_('apiSaveActivity', [{
  Project_ID: 'P-1', Main_WBS_ID: 'MWBS-1', Activity_Name: 'Install ODF',
  Activity_Weight: '25', Planned_Progress: 0, Actual_Progress: 0,
  Lag_Or_Lead_Days: 0, Baseline_Start_Date: '2026-12-01'
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiSaveActivity', [{
  Project_ID: 'P-1', Main_WBS_ID: 'MWBS-1', Activity_Name: 'Install ODF',
  Actual_Progress: 'not-a-percent'
 }]), /Invalid number field Actual_Progress/);

 assert.equal(context.validateApiV2Request_('apiSaveSubActivity', [{
  Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_Name: 'Splice feeder',
  Activity_Weight: 0, Actual_Progress: 0, Target_Quantity: '10'
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiSaveSubActivity', [{
  Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_Name: 'Splice feeder',
  Actual_Quantity: 'many'
 }]), /Invalid number field Actual_Quantity/);

 // Task parent fields remain optional for updates of legacy records whose
 // parent can be resolved from the persisted record; new-record ancestry is
 // still enforced by apiSaveTask after authorization.
 assert.equal(context.validateApiV2Request_('apiSaveTask', [{
  Project_ID: 'P-1', Task_ID: 'TSK-1', Task_Name: 'Terminate fibers',
  Actual_Progress: 0, Task_Weight: 0
 }]), true);
 assert.equal(context.validateApiV2Request_('apiSaveTask', [{
  Project_ID: 'P-1', Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SAC-1',
  Task_Name: 'Terminate fibers', Actual_Progress: 0
 }]), true);
 assert.throws(() => context.validateApiV2Request_('apiSaveTask', [{
  Project_ID: 'P-1', Task_Name: 'New Task'
 }]), /Missing required field Parent_Type for new Task/);
 assert.throws(() => context.validateApiV2Request_('apiSaveTask', [{
  Project_ID: 'P-1', Task_Name: 'Terminate fibers', Task_Weight: 'large'
 }]), /Invalid number field Task_Weight/);
 assert.throws(() => context.validateApiV2Request_('apiSaveTask', [{
  Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Parent_ID: 'ACT-1'
 }]), /Missing required field Task_Name/);
});


test('V2 validates hierarchy mutation response payloads and required execution identity', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);

 assert.equal(context.validateApiV2Response_('apiSaveMainWbs', {
  success: true, mainWbs: { Main_WBS_ID: 'MWBS-1', Project_ID: 'P-1', WBS_Code: '1.0', Module_Name: 'Deployment' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveActivity', {
  success: true, activity: { Activity_ID: 'ACT-1', Project_ID: 'P-1', Main_WBS_ID: 'MWBS-1', Activity_Name: 'Install ODF' },
  rollSummary: { projectId: 'P-1' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveSubActivity', {
  success: true, subActivity: { Sub_Activity_ID: 'SAC-1', Project_ID: 'P-1', Activity_ID: 'ACT-1', Sub_Activity_Name: 'Splice feeder' },
  rollSummary: null
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveTask', {
  success: true, task: { Task_ID: 'TSK-1', Project_ID: 'P-1', Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SAC-1', Task_Name: 'Fusion splice' },
  rollSummary: {}
 }), true);
 assert.equal(context.validateApiV2Response_('apiArchiveExecutionRecord', {
  success: true, recordType: 'TASK', recordId: 'TSK-1', isArchived: true
 }), true);

 assert.throws(() => context.validateApiV2Response_('apiSaveActivity', {
  success: true, activity: { Activity_ID: 'ACT-1', Project_ID: 'P-1', Activity_Name: 'Missing WBS' }
 }), /Missing response field activity.Main_WBS_ID/);
 assert.throws(() => context.validateApiV2Response_('apiSaveTask', {
  success: true, task: { Task_ID: 'TSK-1', Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Task_Name: 'Missing parent ID' }
 }), /Missing response field task.Parent_ID/);
 assert.throws(() => context.validateApiV2Response_('apiArchiveExecutionRecord', {
  success: true, recordType: 'TASK', recordId: 'TSK-1', isArchived: 'true'
 }), /Invalid response field isArchived/);
});

test('V2 validates progress, weekly report, workload, financial and dependency response records', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);

 assert.equal(context.validateApiV2Response_('apiSaveProgressLog', {
  success: true, log: { Log_ID: 'LOG-1', Project_ID: 'P-1', Log_Date: '2026-12-04', Approval_Status: 'Submitted' },
  rollupSummary: null
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveWeeklyReport', {
  success: true, report: { Report_ID: 'WKR-1', Project_ID: 'P-1', Reporting_Period: 'December 2026' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveTeamWorkloadAssignment', {
  success: true, assignment: { Assignment_ID: 'WASG-1', Assigned_Project_ID: 'P-1', Employee_Name: 'Engineer A' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveFinancialItem', {
  success: true, item: { Financial_ID: 'FIN-1', Project_ID: 'P-1', Cost_Category: 'Materials' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveExecutionDependency', {
  success: true, dependency: null, cleared: 1
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiSaveProgressLog', {
  success: true, log: { Log_ID: 'LOG-1', Project_ID: 'P-1', Approval_Status: 'Submitted' }
 }), /Missing response field log.Log_Date/);
 assert.throws(() => context.validateApiV2Response_('apiSaveWeeklyReport', {
  success: true, report: { Report_ID: 'WKR-1', Project_ID: 'P-1' }
 }), /Missing one of response fields Reporting_Week or Reporting_Period/);
 assert.throws(() => context.validateApiV2Response_('apiSaveExecutionDependency', {
  success: true, dependency: { Dependency_ID: 'DEP-1', Project_ID: 'P-1', Dependency_Type: 'FS' }
 }), /Missing response field dependency.Successor_ID/);
});


test('V2 validates successful governance, document and quality mutation response identities', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 const cases = [
  ['apiSaveMeetingRecord', { meetingId: 'MTG-1', status: 'Scheduled' }],
  ['apiTransitionMeetingRecord', { meetingId: 'MTG-1', status: 'Completed' }],
  ['apiSaveChangeRequest', { changeRequestId: 'CR-1', status: 'Draft' }],
  ['apiRecordChangeApproval', { approvalId: 'APR-1', status: 'Pending' }],
  ['apiTransitionChangeRequest', { changeRequestId: 'CR-1', status: 'Submitted' }],
  ['apiUpsertUnifiedAction', { actionId: 'ACTN-1', status: 'Open' }],
  ['apiTransitionUnifiedAction', { actionId: 'ACTN-1', status: 'Closed' }],
  ['apiCreateDocumentRevision', { documentRecordId: 'DOC-1', revision: 1 }],
  ['apiSubmitDocumentRevisionForReview', { documentRecordId: 'DOC-1', status: 'UnderReview', transmittalNumber: 'TR-1' }],
  ['apiAcknowledgeDocumentTransmittal', { documentRecordId: 'DOC-1', transmittalNumber: 'TR-1', receivedAt: '2026-12-04' }],
  ['apiRejectDocumentRevision', { documentRecordId: 'DOC-1', status: 'Rejected' }],
  ['apiApproveDocumentRevision', { documentRecordId: 'DOC-1', status: 'Approved' }],
  ['apiSaveQualityInspection', { inspectionId: 'INSP-1', status: 'Requested' }],
  ['apiRecordQualityInspectionResult', { inspectionId: 'INSP-1', status: 'Completed', result: 'Pass' }],
  ['apiCreateQualityNcr', { ncrId: 'NCR-1', status: 'Open' }],
  ['apiCreateQualityAction', { qualityActionId: 'QA-1', status: 'Open' }],
  ['apiTransitionQualityAction', { qualityActionId: 'QA-1', status: 'In Progress' }],
  ['apiVerifyQualityAction', { qualityActionId: 'QA-1', status: 'Verified' }],
  ['apiRecordQualityAcceptance', { acceptanceId: 'QACC-1', status: 'Accepted', acceptedQuantity: 12 }],
  ['apiTransitionQualityNcr', { ncrId: 'NCR-1', status: 'Closed' }]
 ];
 for (const [endpoint, payload] of cases) {
  assert.equal(context.validateApiV2Response_(endpoint, Object.assign({ success: true }, payload)), true, endpoint);
  const missing = Object.assign({ success: true }, payload);
  delete missing[Object.keys(payload)[0]];
  assert.throws(() => context.validateApiV2Response_(endpoint, missing), /Missing response field/ , endpoint);
 }
 assert.throws(() => context.validateApiV2Response_('apiSaveMeetingRecord', {
  success: true, meetingId: ' ', status: 'Scheduled'
 }), /Missing response field meetingId/);
});


test('V2 validates EVM baseline, evidence, actual-cost and period-control response contracts', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);

 assert.equal(context.validateApiV2Response_('apiCreateEvmCostBaseline', {
  success: true, item: { Cost_Baseline_ID: 'EVM-CB-1', Project_ID: 'P-1', Baseline_Revision: 1, Status: 'Draft', Currency_Code: 'PHP' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateEvmEarnedValueEvidence', {
  success: true, item: { EV_Evidence_ID: 'EVM-EV-1', Project_ID: 'P-1', Cost_Baseline_ID: 'EVM-CB-1', Control_Period: '2026-12', Approval_Status: 'Submitted' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateEvmActualCost', {
  success: true, item: { Actual_Cost_ID: 'EVM-AC-1', Project_ID: 'P-1', Cost_Baseline_ID: 'EVM-CB-1', Control_Period: '2026-12', Approval_Status: 'Submitted' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSubmitEvmPeriodControl', {
  success: true, item: { EVM_Control_ID: 'EVM-PC-1', Project_ID: 'P-1', Cost_Baseline_ID: 'EVM-CB-1', Control_Period: '2026-12', Status: 'Submitted' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiApproveEvmPeriodControl', {
  success: true, id: 'EVM-PC-1', status: 'Approved', reconciledCount: 2, reconciledTotal: 100,
  reconciledEarnedValueCount: 1, reconciledEarnedValueTotal: 80
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiCreateEvmActualCost', {
  success: true, item: { Actual_Cost_ID: 'EVM-AC-1', Project_ID: 'P-1', Control_Period: '2026-12', Approval_Status: 'Submitted' }
 }), /Missing response field item.Cost_Baseline_ID/);
 assert.throws(() => context.validateApiV2Response_('apiApproveEvmPeriodControl', {
  success: true, id: 'EVM-PC-1', status: 'Approved', reconciledCount: 2
 }), /Missing response field reconciledTotal/);
});


test('V2 validates scoped CSV export response shape and explicit missing-tab reporting', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiExportScopedDatasetCsv', {
  success: true, dataset: 'schedule', module: 'WBS_Schedule', rowCount: 0,
  filename: 'schedule_P-1.csv', csvContent: 'No_Records\n', missingTabs: ['Tasks']
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiExportScopedDatasetCsv', {
  success: true, dataset: 'schedule', module: 'WBS_Schedule', rowCount: '0',
  filename: 'schedule_P-1.csv', csvContent: 'No_Records\n', missingTabs: []
 }), /Invalid response field rowCount/);
 assert.throws(() => context.validateApiV2Response_('apiExportScopedDatasetCsv', {
  success: true, dataset: 'schedule', module: 'WBS_Schedule', rowCount: 0,
  filename: 'schedule_P-1.csv', csvContent: 'No_Records\n', missingTabs: 'Tasks'
 }), /Invalid response field missingTabs/);
});


test('V2 validates project, Gantt, baseline and procurement mutation responses', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiCreateProject', {
  success: true, project: { Project_ID: 'P-1', Project_Name: 'Fiber Upgrade' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiUpdateProject', {
  success: true, project: { Project_ID: 'P-1', Project_Name: 'Fiber Upgrade' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiArchiveProject', {
  success: true, project: { Project_ID: 'P-1', Project_Name: 'Fiber Upgrade', Project_Status: 'Archived' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSetWbsRecordArchived', {
  success: true, recordType: 'activity', recordId: 'ACT-1', isArchived: false, rollSummary: null
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateProjectBaseline', {
  success: true, baseline: { Baseline_ID: 'BL-001', Project_ID: 'P-1', Revision_Number: 1, Baseline_Name: 'Approved Baseline' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiQuickUpdateGanttActivity', {
  success: true, activity: { Activity_ID: 'ACT-1', Project_ID: 'P-1', Main_WBS_ID: 'MWBS-1', Activity_Name: 'Install ODF' },
  rollSummary: {}
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveProcurementItem', {
  success: true, item: { Procurement_ID: 'PROC-1', Project_ID: 'P-1', Item_Description: 'Fiber cable' }
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiCreateProject', {
  success: true, project: { Project_ID: 'P-1' }
 }), /Missing response field project.Project_Name/);
 assert.throws(() => context.validateApiV2Response_('apiSetWbsRecordArchived', {
  success: true, recordType: 'activity', recordId: 'ACT-1', isArchived: 'false'
 }), /Invalid response field isArchived/);
});


test('V2 validates admin, calendar, project-control and database-transfer response contracts', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);

 assert.equal(context.validateApiV2Response_('apiCreateUser', {
  success: true, user: { User_ID: 'U-1', Email: 'pm@example.test' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiAdminDeleteUser', {
  success: true, deletedUserId: 'U-1', retainedAuditHistory: true
 }), true);
 assert.equal(context.validateApiV2Response_('apiDeleteWbsRecord', {
  success: true, recordType: 'ACTIVITY', recordId: 'A-1'
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveProjectWbsDepth', {
  success: true, depth: 2, fixed: true
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateProjectCalendarVersion', {
  success: true, result: { calendarId: 'CAL-1', version: 2 }
 }), true);
 assert.equal(context.validateApiV2Response_('apiAssignProjectCalendar', {
  success: true, result: { projectId: 'P-1', calendarId: 'CAL-1', version: 2 }
 }), true);
 assert.equal(context.validateApiV2Response_('apiSaveProjectControlRecord', {
  success: true, record: { Record_ID: 'CTRL-1' }
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateDatabaseBackupCopy', {
  success: true, id: 'FILE-1', name: 'PMO_DATABASE_BACKUP', url: 'https://drive.google.test/file/1'
 }), true);
 assert.equal(context.validateApiV2Response_('apiCreateDatabaseTemplateCopy', {
  success: true, id: 'FILE-2', name: 'PMO_DATABASE_TEMPLATE', url: 'https://drive.google.test/file/2'
 }), true);
 assert.equal(context.validateApiV2Response_('apiImportDatabaseFromGoogleSheet', {
  success: true, updated: [{ tab: 'Projects', rows: 2 }],
  backupUrl: 'https://drive.google.test/file/3', backupId: 'FILE-3'
 }), true);

 assert.throws(() => context.validateApiV2Response_('apiCreateUser', {
  success: true, user: null
 }), /Malformed user response record/);
 assert.throws(() => context.validateApiV2Response_('apiCreateUser', {
  success: true, user: { Email: 'pm@example.test' }
 }), /Missing response field user.User_ID/);
 assert.throws(() => context.validateApiV2Response_('apiUpdateUser', {
  success: true, user: { Email: 'pm@example.test' }
 }), /Missing response field user.User_ID/);
 assert.equal(context.validateApiV2Response_('apiUpdateUser', {
  success: true, user: { User_ID: 'U-1' }
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiAdminDeleteUser', {
  success: true, deletedUserId: 'U-1', retainedAuditHistory: 'true'
 }), /Invalid response field retainedAuditHistory/);
 assert.throws(() => context.validateApiV2Response_('apiSaveProjectWbsDepth', {
  success: true, depth: '2', fixed: true
 }), /Invalid response field depth/);
 assert.throws(() => context.validateApiV2Response_('apiCreateProjectCalendarVersion', {
  success: true, result: []
 }), /Invalid response field result/);
 assert.throws(() => context.validateApiV2Response_('apiCreateDatabaseBackupCopy', {
  success: true, id: 'FILE-1', name: 'Backup', url: ''
 }), /Missing response field url/);
 assert.throws(() => context.validateApiV2Response_('apiImportDatabaseFromGoogleSheet', {
  success: true, updated: 'Projects', backupUrl: 'https://drive.google.test/file/3', backupId: 'FILE-3'
 }), /Invalid response field updated/);
});


test('V2 validates reviewed Progress Log response identity', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiReviewProgressLog', {
  success: true, log: { Log_ID: 'LOG-1', Project_ID: 'P-1', Approval_Status: 'Approved' },
  rollupSummary: null
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiReviewProgressLog', {
  success: true, log: { Log_ID: 'LOG-1', Approval_Status: 'Approved' }
 }), /Missing response field log.Project_ID/);
});


test('V2 validates calculated EVM snapshot identity and baseline linkage', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiCalculateEvmPeriod', {
  success: true, item: {
   EVM_Period_ID: 'EVM-P-1', Project_ID: 'P-1', Cost_Baseline_ID: 'EVM-CB-1',
   Control_Period: '2026-12', Status: 'Calculated'
  }
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiCalculateEvmPeriod', {
  success: true, item: { EVM_Period_ID: 'EVM-P-1', Project_ID: 'P-1', Status: 'Calculated' }
 }), /Missing response field item.Cost_Baseline_ID/);
});


test('V2 validates digest-trigger, escalation and PMO snapshot response shapes', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiSaveDigestTriggerConfig', {
  success: true, isAdmin: true, activeTriggerCount: 1,
  config: { enabled: true, frequency: 'WEEKLY' }, history: []
 }), true);
 assert.equal(context.validateApiV2Response_('apiUpsertEscalationItem', {
  success: true, escalations: [], candidates: [], counts: { total: 0, open: 0, criticalOrHigh: 0, suggested: 0 }
 }), true);
 assert.equal(context.validateApiV2Response_('apiCapturePmoSnapshot', {
  success: true, current: { totalBudget: 0 }, snapshots: []
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiSaveDigestTriggerConfig', {
  success: true, isAdmin: 'true', activeTriggerCount: 1, config: {}, history: []
 }), /Invalid response field isAdmin/);
 assert.throws(() => context.validateApiV2Response_('apiUpsertEscalationItem', {
  success: true, escalations: [], candidates: [], counts: []
 }), /Invalid response field counts/);
 assert.throws(() => context.validateApiV2Response_('apiCapturePmoSnapshot', {
  success: true, current: {}, snapshots: 'none'
 }), /Invalid response field snapshots/);
});


test('V2 validates approved change-set commit and replay response identities', () => {
 const registryStart = security.indexOf('const API_V2_REQUEST_SCHEMAS_ =');
 const helperStart = security.indexOf('function validateApiV2Request_(', registryStart);
 const helperEnd = security.indexOf('\nfunction apiDispatchV2(', helperStart);
 const context = {};
 vm.createContext(context);
 vm.runInContext(security.slice(registryStart, helperEnd), context);
 assert.equal(context.validateApiV2Response_('apiApplyApprovedChangeSet', {
  success: true, replayed: false, changeSetId: 'CS-1', affectedCount: 2
 }), true);
 assert.equal(context.validateApiV2Response_('apiApplyApprovedChangeSet', {
  success: true, replayed: true, changeSetId: 'CS-1'
 }), true);
 assert.throws(() => context.validateApiV2Response_('apiApplyApprovedChangeSet', {
  success: true, replayed: 'true', changeSetId: 'CS-1'
 }), /Invalid response field replayed/);
 assert.throws(() => context.validateApiV2Response_('apiApplyApprovedChangeSet', {
  success: true, replayed: false, changeSetId: ''
 }), /Missing response field changeSetId/);
});
