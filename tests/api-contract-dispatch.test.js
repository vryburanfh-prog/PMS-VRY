'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');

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
 assert.ok(security.includes('function apiDispatchV2(functionName, args, token, requestIdValue)'));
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

test('V2 converts legacy success:false results into stable error envelopes', () => {
 const start = security.indexOf('function apiDispatchV2(');
 const end = security.indexOf('\nfunction apiDispatch(', start);
 const context = {
  Utilities: { getUuid: () => 'generated-request-id' },
  validateApiV2Request_: () => true,
  apiDispatch: () => ({ success: false, message: 'Project not found for this request.' }),
  contractErrorCode_: error => /project not found/i.test(error.message) ? 'PROJECT_NOT_FOUND' : 'INTERNAL_ERROR'
 };
 vm.createContext(context);
 vm.runInContext(security.slice(start, end), context);
 const result = context.apiDispatchV2('apiGetProjectControlsInputs', ['P-1'], 'token', 'request-1');
 assert.equal(result.success, false);
 assert.equal(result.data, null);
 assert.equal(result.error.code, 'PROJECT_NOT_FOUND');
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
