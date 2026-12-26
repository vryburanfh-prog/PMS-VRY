'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const authorizationSource = fs.readFileSync(
  path.join(__dirname, '..', 'SOURCE_CODE', 'MultiDatabaseAuthorization.gs'),
  'utf8'
);

function extractTopLevelFunction(name) {
  const marker = 'function ' + name + '(';
  const start = authorizationSource.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = authorizationSource.indexOf('\nfunction ', start + 10);
  return authorizationSource.slice(start, next < 0 ? authorizationSource.length : next);
}

const helperSource = extractTopLevelFunction('getOrCreatePmsCentralRequestContext_');

function createHarness(options) {
  const opts = options || {};
  const calls = [];
  let current = opts.initialContext || null;
  const host = {
    AUTH_CALL_TOKEN_: opts.token === undefined ? ' rpc-token ' : opts.token,
    getPmsCurrentCentralRequestContext_() {
      calls.push('get-current');
      return current;
    },
    resolveCentralDatabaseContext_() {
      calls.push('resolve-central');
      if (opts.centralError) throw opts.centralError;
      return opts.centralContext || { kind: 'CENTRAL', marker: 'central-1' };
    },
    getPmsCentralAuthenticatedUserContext_(central, authOptions) {
      calls.push('authenticate');
      calls.push('token:' + authOptions.token);
      if (opts.authError) throw opts.authError;
      return opts.userContext || { authenticated: true, marker: 'user-1' };
    },
    setPmsCentralRequestContext_(central, user) {
      calls.push('set-request');
      if (opts.setError) throw opts.setError;
      if (opts.skipSet) return null;
      current = opts.createdContext || { centralContext: central, authenticatedUserContext: user };
      return current;
    }
  };
  const getOrCreate = new Function(
    'globalThis',
    helperSource + '\nreturn getOrCreatePmsCentralRequestContext_;'
  )(host);
  return { getOrCreate, calls, host, getCurrent: () => current };
}

test('existing branded request context is reused without a second CENTRAL resolve or authentication', () => {
  const existing = Object.freeze({
    centralContext: { kind: 'CENTRAL' },
    authenticatedUserContext: { user: { userId: 'USR-001' } }
  });
  const harness = createHarness({ initialContext: existing });
  assert.equal(harness.getOrCreate(), existing);
  assert.deepEqual(harness.calls, ['get-current']);
});

test('missing request context creates CENTRAL and authenticated-user contexts then verifies the stored context', () => {
  const harness = createHarness();
  const result = harness.getOrCreate();
  assert.equal(result, harness.getCurrent());
  assert.equal(result.centralContext.kind, 'CENTRAL');
  assert.equal(result.authenticatedUserContext.authenticated, true);
  assert.deepEqual(harness.calls, [
    'get-current', 'resolve-central', 'authenticate', 'token:rpc-token',
    'set-request', 'get-current'
  ]);
});

test('fallback authentication uses the current RPC bearer token after trimming', () => {
  const harness = createHarness({ token: '  bearer-123  ' });
  harness.getOrCreate();
  assert.equal(harness.calls.includes('token:bearer-123'), true);
});

test('CENTRAL resolution failure stops before authentication or request-context creation', () => {
  const harness = createHarness({ centralError: new Error('CENTRAL_CONFIGURATION_MISSING') });
  assert.throws(() => harness.getOrCreate(), /CENTRAL_CONFIGURATION_MISSING/);
  assert.deepEqual(harness.calls, ['get-current', 'resolve-central']);
  assert.equal(harness.getCurrent(), null);
});

test('CENTRAL authentication failure stops before request-context creation', () => {
  const harness = createHarness({ authError: new Error('CENTRAL_AUTH_DENIED') });
  assert.throws(() => harness.getOrCreate(), /CENTRAL_AUTH_DENIED/);
  assert.deepEqual(harness.calls, ['get-current', 'resolve-central', 'authenticate', 'token:rpc-token']);
  assert.equal(harness.getCurrent(), null);
});

test('request-context creation fails closed if no valid context is observable after setting', () => {
  const harness = createHarness({ skipSet: true });
  assert.throws(
    () => harness.getOrCreate(),
    /CENTRAL_REQUEST_CONTEXT_CREATION_FAILED/
  );
});
