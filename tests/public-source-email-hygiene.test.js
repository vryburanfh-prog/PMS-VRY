const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const sourceFiles = [
  'Code.gs',
  'Database.gs',
  'Security.gs',
  'InitialSetup.gs',
  'WbsDiagnostic.gs',
  'index.html',
  'Presentation.html'
];

test('public application source contains no real email literals', () => {
  const emailPattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  for (const relativePath of sourceFiles) {
    const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
    const addresses = source.match(emailPattern) || [];
    for (const address of addresses) {
      assert.match(address, /^[A-Z0-9._%+-]+@example\.com$/i,
        relativePath + ' must use generic example.com email placeholders only');
    }
  }
});

test('trusted-admin readiness warning points to the property-based bootstrap', () => {
  const database = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
  assert.ok(database.includes('PM_INITIAL_ADMIN_EMAILS'));
  assert.ok(database.includes('initializeFirstAdministrator'));
  assert.ok(!database.includes('setPMSuperAdminEmails_([\\''));
});
