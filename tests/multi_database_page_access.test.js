'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'SOURCE_CODE', 'MultiDatabaseAuthorization.gs'),
  'utf8'
);

function extractTopLevelFunction(name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const assertionSource = extractTopLevelFunction('assertPmsAuthenticatedUserContext_');
const pageGateSource = extractTopLevelFunction('assertPmsPageAccess_');

function createTrustedUser(pageAccess) {
  const brand = {};
  const factory = new Function(
    'PMS_AUTHENTICATED_USER_BRAND_',
    assertionSource + '\n' + pageGateSource + '\nreturn assertPmsPageAccess_;'
  );
  const assertPageAccess = factory(brand);
  const user = {
    authenticated: true,
    user: { userId: 'USR-001' },
    pageAccess: Object.freeze(Object.assign({}, pageAccess || {}))
  };
  Object.defineProperty(user, '__pmsAuthenticatedUserBrand__', {
    value: brand, enumerable: false, writable: false, configurable: false
  });
  Object.freeze(user);
  return { user, assertPageAccess };
}

test('trusted central page access accepts a role-authorized page', () => {
  const harness = createTrustedUser({ Project_Register: true });
  assert.equal(harness.assertPageAccess(harness.user, 'Project_Register'), harness.user);
});

test('trusted central page access rejects a page absent from the role policy', () => {
  const harness = createTrustedUser({ Project_Register: false });
  assert.throws(
    () => harness.assertPageAccess(harness.user, 'Project_Register'),
    /CENTRAL_PAGE_ACCESS_DENIED/
  );
});

test('trusted central page access fails closed for blank or unknown page names', () => {
  const harness = createTrustedUser({ Project_Register: true });
  assert.throws(
    () => harness.assertPageAccess(harness.user, '  '),
    /CENTRAL_PAGE_ACCESS_DENIED/
  );
  assert.throws(
    () => harness.assertPageAccess(harness.user, 'Unregistered_Page'),
    /CENTRAL_PAGE_ACCESS_DENIED/
  );
});

test('caller-created or JSON-like authentication context cannot pass the page gate', () => {
  const harness = createTrustedUser({ Project_Register: true });
  assert.throws(
    () => harness.assertPageAccess({
      authenticated: true,
      user: { userId: 'USR-001' },
      pageAccess: { Project_Register: true }
    }, 'Project_Register'),
    /CENTRAL_AUTH_CONTEXT_UNTRUSTED/
  );
});
