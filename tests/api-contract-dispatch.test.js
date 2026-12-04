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
 assert.ok(body.includes('(suppliedRequestId || Utilities.getUuid()).slice(0, 80)'));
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
