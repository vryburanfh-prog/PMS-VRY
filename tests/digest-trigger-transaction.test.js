'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

test('digest trigger changes fail closed when existing triggers have no recoverable saved schedule', () => {
  let propertyWrites = 0;
  let triggerDeletes = 0;
  let triggerCreates = 0;
  const existingTrigger = { getHandlerFunction: () => 'runPmoDigestTrigger' };
  const context = {
    PHASE17_PROP_KEY_: 'PMO_DIGEST_CONFIG',
    PHASE17_TRIGGER_HANDLER_: 'runPmoDigestTrigger',
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ role: 'Administrator' }),
    isPhase17Admin_: () => true,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: () => '{malformed',
      setProperty: () => { propertyWrites++; },
      deleteProperty: () => { propertyWrites++; }
    }) },
    ScriptApp: {
      getProjectTriggers: () => [existingTrigger],
      deleteTrigger: () => { triggerDeletes++; },
      newTrigger: () => { triggerCreates++; throw new Error('must not create a replacement'); }
    }
  };
  const fn = vm.runInNewContext('(' + extractFunction('apiSaveDigestTriggerConfig') + ')', context);
  assert.throws(() => fn({ enabled: false, frequency: 'WEEKLY', hourOfDay: 8 }, ''),
    /Existing digest triggers are present but their saved schedule is missing or invalid/);
  assert.equal(propertyWrites, 0, 'saved configuration must remain untouched');
  assert.equal(triggerDeletes, 0, 'the existing trigger must not be deleted');
  assert.equal(triggerCreates, 0, 'no replacement trigger should be created');
});

test('digest trigger preflight accepts a valid persisted schedule for controlled replacement', () => {
  const fn = extractFunction('apiSaveDigestTriggerConfig');
  const preflight = fn.indexOf('if (oldTriggerCount > 0)');
  const propertyWrite = fn.indexOf('properties.setProperty(PHASE17_PROP_KEY_');
  assert.ok(preflight >= 0 && propertyWrite > preflight,
    'existing trigger schedule must be validated before properties or triggers are changed');
  assert.match(fn, /oldConfig\.enabled === true/);
  assert.match(fn, /oldConfig\.frequency === 'DAILY' \|\| oldConfig\.frequency === 'WEEKLY'/);
  assert.match(fn, /Number\.isInteger\(oldHour\) && oldHour >= 0 && oldHour <= 23/);
});

test('digest trigger preflight rejects null, blank, string, and missing persisted hours', () => {
  const fn = extractFunction('apiSaveDigestTriggerConfig');
  const preflight = fn.slice(fn.indexOf('if (oldTriggerCount > 0)'), fn.indexOf("var auditAction"));
  assert.match(preflight, /typeof oldHour === 'number'/,
    'persisted hour must be a JSON number, not a coercible value');
  assert.match(preflight, /Number\.isInteger\(oldHour\) && oldHour >= 0 && oldHour <= 23/);
  for (const raw of [
    '{"enabled":true,"frequency":"DAILY","hourOfDay":null}',
    '{"enabled":true,"frequency":"DAILY","hourOfDay":""}',
    '{"enabled":true,"frequency":"DAILY","hourOfDay":"8"}',
    '{"enabled":true,"frequency":"DAILY"}'
  ]) {
    const context = {
      PHASE17_PROP_KEY_: 'PMO_DIGEST_CONFIG',
      PHASE17_TRIGGER_HANDLER_: 'runPmoDigestTrigger',
      LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
      assertPermission_: () => ({ role: 'Administrator' }),
      isPhase17Admin_: () => true,
      PropertiesService: { getScriptProperties: () => ({
        getProperty: () => raw,
        setProperty: () => { throw new Error('must not change saved configuration'); },
        deleteProperty: () => { throw new Error('must not change saved configuration'); }
      }) },
      ScriptApp: {
        getProjectTriggers: () => [{ getHandlerFunction: () => 'runPmoDigestTrigger' }],
        deleteTrigger: () => { throw new Error('must preserve existing trigger'); },
        newTrigger: () => { throw new Error('must not create replacement trigger'); }
      }
    };
    const run = vm.runInNewContext('(' + extractFunction('apiSaveDigestTriggerConfig') + ')', context);
    assert.throws(() => run({ enabled: false, frequency: 'WEEKLY', hourOfDay: 8 }, ''),
      /Existing digest triggers are present but their saved schedule is missing or invalid/,
      'invalid persisted hour must fail closed: ' + raw);
  }
});

test('digest trigger rollback preserves pre-existing audit history when the cache was stale', () => {
  const fn = extractFunction('apiSaveDigestTriggerConfig');
  const handler = 'runPmoDigestTrigger';
  let raw = JSON.stringify({ enabled: true, frequency: 'DAILY', hourOfDay: 8, recipients: 'ops@example.com', projectId: '' });
  const priorAudit = {
    Audit_ID: 'AUD-OLD', Action: 'ENABLE_DIGEST_TRIGGER',
    Module_Name: 'PMO_Digest_Trigger', Record_ID: 'PORTFOLIO',
    User_Email: 'admin@example.com', Updated_Value: '{}'
  };
  const auditRows = [priorAudit];
  let cacheFresh = false;
  const triggers = [{ getHandlerFunction: () => handler }];
  const properties = {
    getProperty: () => raw,
    setProperty: (_key, value) => { raw = value; },
    deleteProperty: () => { raw = null; }
  };
  const context = {
    PHASE17_PROP_KEY_: 'PMO_DIGEST_CONFIG',
    PHASE17_TRIGGER_HANDLER_: handler,
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ role: 'Administrator', email: 'admin@example.com' }),
    isPhase17Admin_: () => true,
    PropertiesService: { getScriptProperties: () => properties },
    ScriptApp: {
      WeekDay: { MONDAY: 'MONDAY' },
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: trigger => {
        const index = triggers.indexOf(trigger);
        if (index >= 0) triggers.splice(index, 1);
      },
      newTrigger: name => {
        const builder = {
          timeBased: () => builder,
          everyDays: () => builder,
          everyWeeks: () => builder,
          onWeekDay: () => builder,
          atHour: () => builder,
          create: () => {
            const trigger = { getHandlerFunction: () => name };
            triggers.push(trigger);
            return trigger;
          }
        };
        return builder;
      }
    },
    invalidateTableCache_: () => { cacheFresh = true; },
    getTableRecords_: () => cacheFresh ? auditRows.slice() : [],
    writeAuditLog_: (_ctx, action, moduleName, recordId, _before, event) => {
      auditRows.push({
        Audit_ID: 'AUD-NEW', Action: action, Module_Name: moduleName, Record_ID: recordId,
        User_Email: 'admin@example.com', Updated_Value: JSON.stringify(event)
      });
      throw new Error('simulated audit append response loss');
    },
    deleteRecordsByIds_: (_tab, _field, ids) => {
      for (let i = auditRows.length - 1; i >= 0; i--) {
        if (ids.includes(auditRows[i].Audit_ID)) auditRows.splice(i, 1);
      }
    }
  };
  const run = vm.runInNewContext('(' + fn + ')', context);
  assert.throws(() => run({
    enabled: false, frequency: 'WEEKLY', hourOfDay: 9, recipients: 'new@example.com'
  }, ''), /simulated audit append response loss/);
  assert.equal(raw, JSON.stringify({
    enabled: true, frequency: 'DAILY', hourOfDay: 8,
    recipients: 'ops@example.com', projectId: ''
  }), 'failed configuration must restore the original property');
  assert.equal(auditRows.length, 1);
  assert.equal(auditRows[0].Audit_ID, 'AUD-OLD',
    'rollback must preserve the pre-existing audit row captured before mutation');
  assert.equal(triggers.length, 1, 'rollback must restore the prior trigger schedule');
});
