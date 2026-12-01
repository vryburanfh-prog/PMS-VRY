const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'InitialSetup.gs'), 'utf8');

function createHarness(initialProperties = {}, setter) {
  const values = Object.assign({}, initialProperties);
  const saved = [];
  let lockHeld = false;
  const events = [];
  const lock = {
    hasLock: () => lockHeld,
    waitLock: ms => { events.push('lock:' + ms); lockHeld = true; },
    releaseLock: () => { events.push('unlock'); lockHeld = false; }
  };
  const context = {
    LockService: { getScriptLock: () => lock },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null,
        deleteProperty: key => { delete values[key]; }
      })
    },
    getTrustedAdminEmails_: () => [],
    setPMSuperAdminEmails_: emails => {
      events.push('set-allowlist-under-lock:' + lockHeld);\n      saved.push(Array.from(emails));
      if (setter) return setter(emails);
      return { success: true };
    },
    Logger: { log: () => {} }
  };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'InitialSetup.gs' });
  return { context, values, saved, events };
}

test('administrator bootstrap contains no committed email addresses and parses as JavaScript', () => {
  assert.doesNotMatch(source, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  assert.doesNotMatch(source, /const trustedAdminEmails\s*=\s*\[/);
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'InitialSetup.gs' }));
});

test('bootstrap requires an explicit script property and does not write when absent', () => {
  const h = createHarness();
  assert.throws(() => h.context.initializeFirstAdministrator(), /PM_INITIAL_ADMIN_EMAILS/);
  assert.equal(h.saved.length, 0);
});

test('bootstrap refuses to overwrite an existing trusted Administrator allowlist', () => {
  const h = createHarness({ PM_INITIAL_ADMIN_EMAILS: 'admin-one@example.invalid' });
  h.context.getTrustedAdminEmails_ = () => ['existing@example.invalid'];
  assert.throws(() => h.context.initializeFirstAdministrator(), /already configured/);
  assert.equal(h.saved.length, 0);
  assert.equal(h.values.PM_INITIAL_ADMIN_EMAILS, 'admin-one@example.invalid');
});

test('bootstrap saves normalized addresses and deletes the one-time property after success', () => {
  const h = createHarness({ PM_INITIAL_ADMIN_EMAILS: ' Admin-One@example.invalid ; admin-two@example.invalid\nADMIN-ONE@example.invalid ' });
  const result = h.context.initializeFirstAdministrator();
  assert.deepEqual(h.saved, [['admin-one@example.invalid', 'admin-two@example.invalid', 'admin-one@example.invalid']]);
  assert.equal(h.values.PM_INITIAL_ADMIN_EMAILS, undefined);
  assert.equal(result.success, true);
  assert.equal(result.administratorCount, 3);
});

test('bootstrap preserves the one-time property if the trusted-admin setter fails', () => {
  const h = createHarness({ PM_INITIAL_ADMIN_EMAILS: 'admin-one@example.invalid' }, () => { throw new Error('simulated save failure'); });
  assert.throws(() => h.context.initializeFirstAdministrator(), /simulated save failure/);
  assert.equal(h.values.PM_INITIAL_ADMIN_EMAILS, 'admin-one@example.invalid');
});

test('bootstrap serializes allowlist check, write, and one-time property removal under ScriptLock', () => {
  const h = createHarness({ PM_INITIAL_ADMIN_EMAILS: 'admin@example.invalid' });
  h.context.initializeFirstAdministrator();
  assert.ok(h.events.includes('lock:10000'));
  assert.ok(h.events.includes('set-allowlist-under-lock:true'));
  assert.ok(h.events.includes('unlock'));
  assert.equal(h.events.at(-1), 'unlock');
});
