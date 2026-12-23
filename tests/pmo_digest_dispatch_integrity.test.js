'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'Code.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoDigestTriggers.gs'), 'utf8')].join('\n');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const ledgerCode = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DigestDispatchLedger.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

function createLedgerGlobals() {
  let rows = [];
  const sheet = {
    getLastRow: () => rows.length,
    getLastColumn: () => rows.length ? rows[0].length : 0,
    setFrozenRows: () => {},
    getRange: (r, c, nr, nc) => ({
      getDisplayValues: () => rows.slice(r - 1, r - 1 + nr).map(row => row.slice(c - 1, c - 1 + nc).map(v => v instanceof Date ? v.toISOString() : String(v == null ? '' : v))),
      getValues: () => rows.slice(r - 1, r - 1 + nr).map(row => row.slice(c - 1, c - 1 + nc)),
      setValues: values => values.forEach((value, i) => { rows[r - 1 + i] = value.slice(); })
    })
  };
  const ss = { getSheetByName: () => rows.length ? sheet : null, insertSheet: () => sheet };
  return {
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ss,
    SpreadsheetApp: { flush: () => {} },
    Utilities: { getUuid: () => 'fixed-id', DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' }, computeDigest: () => Array(32).fill(1) }
  };
}
function loadFunction(name, globals) {
  const defaults = createLedgerGlobals();
  const defaultUtilities = defaults.Utilities;
  const supplied = globals || {};
  const sandbox = Object.assign(defaults, supplied);
  sandbox.Utilities = Object.assign({}, defaultUtilities, supplied.Utilities || {});
  vm.createContext(sandbox);
  new vm.Script(ledgerCode + '\n' + extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Digest dispatch ignores caller-supplied body and sends a fresh server-generated digest', () => {
  let sent = null, built = 0, audited = null;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ userEmail: 'manager@example.invalid' }),
    apiBuildUnifiedPmoDigest: (pid, options) => { built++; assert.equal(pid, 'P1'); assert.deepEqual(JSON.parse(JSON.stringify(options)), { maxAllocPct: 125, budgetWarnPct: 90, lookaheadDays: 14 }); return { digestText: 'SERVER DIGEST' }; },
    Utilities: { getUuid: () => 'fixed-id' },
    MailApp: { sendEmail: (to, subject, body) => { sent = { to, subject, body }; } },
    writeAuditLog_: (...args) => { audited = args; }
  });
  const result = dispatch('one@example.invalid,two@example.invalid', 'Weekly PMO', 'ATTACKER CONTROLLED BODY', 'P1', { maxAllocPct: 125, budgetWarnPct: 90, lookaheadDays: 14 }, '123e4567-e89b-42d3-a456-426614174000');
  assert.equal(built, 1);
  assert.deepEqual(sent, { to: 'one@example.invalid,two@example.invalid', subject: 'Weekly PMO', body: 'SERVER DIGEST' });
  assert.equal(result.status, 'SENT');
  assert.equal(result.dispatchId, 'DIG-fixed-id');
  assert.equal(result.recipientsCount, 2);
  assert.equal(audited[5].Dispatch_ID, 'DIG-fixed-id');
  assert.equal(audited[5].Recipients_Count, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(audited[5], 'Body'), false);
});

test('Unified digest builder clamps preview options and returns the effective values for dispatch parity', () => {
  const build = loadFunction('apiBuildUnifiedPmoDigest', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ userEmail: 'manager@example.invalid' }),
    apiGetExecutiveDashboardData: () => ({ summary: {}, projectRows: [] }),
    apiGetAlertThresholdsData: (_pid, options) => {
      assert.equal(options.maxAllocPct, 1000);
      assert.equal(options.budgetWarnPct, 1);
      return { alerts: [], counts: {} };
    },
    apiGetScheduleRiskData: (_pid, options) => {
      assert.equal(options.lookaheadDays, 90);
      return { items: [], counts: {} };
    }
  });
  const result = build('P1', { maxAllocPct: 5000, budgetWarnPct: -5, lookaheadDays: 999 });
  assert.deepEqual(JSON.parse(JSON.stringify(result.options)), {
    maxAllocPct: 1000, budgetWarnPct: 1, lookaheadDays: 90
  });
});

test('F06: digest UI accepts only a typed SENT response with a dispatch identity', () => {
  assert.match(html, /res\.success !== true/);
  assert.match(html, /res\.status === 'SENT' \|\| res\.status === 'ALREADY_SENT'/);
  assert.match(html, /isConfirmedPmoDigestDispatchResponse_\(res, requestKey, requestedProjectId\)/);
  assert.match(html, /typeof res\.dispatchId !== 'string' \|\| !\/\^DIG-\[0-9a-f-\]\{36\}\$\/i\.test\(res\.dispatchId\)/);
  assert.match(html, /res\.requestKey !== String\(requestedRequestKey \|\| ''\)/);
  assert.match(html, /res\.projectId !== projectId/);
  assert.match(html, /Dispatch ID: ' \+ res\.dispatchId/);
  assert.match(html, /verification before retrying/);
  assert.match(html, /RECONCILED_NOT_SENT/);
  assert.match(html, /apiGetPmoDigestDispatchLedger/);
  assert.match(html, /apiReconcilePmoDigestDispatch/);
  assert.match(html, /function reconcilePmoDigestDispatch_/);
});

test('F07: digest preview is read-only and the same bounded options are passed to manual dispatch', () => {
  assert.match(html, /Read-only Dispatch Preview/);
  assert.match(html, /readonly aria-readonly="true"/);
  assert.match(html, /data-max-alloc-pct=/);
  assert.match(html, /data-budget-warn-pct=/);
  assert.match(html, /data-lookahead-days=/);
  assert.match(html, /requestedProjectId = String\(APP_STATE\.selectedProjectId \|\| ''\)\.trim\(\)/);
  assert.match(html, /apiDispatchPmoDigestEmail\(toVal, subjVal, '', requestedProjectId, digestOptions, requestKey\)/);
  assert.match(code, /apiBuildUnifiedPmoDigest\(pid, options\)/);
});

test('Digest dispatch does not send when server-side source permission checks fail', () => {
  let sent = false;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => { throw new Error('Permission denied: Financial_Monitoring.view'); },
    Utilities: { getUuid: () => 'unused' },
    MailApp: { sendEmail: () => { sent = true; } },
    writeAuditLog_: () => {}
  });
  assert.throws(() => dispatch('manager@example.invalid', '', 'caller body', 'P1', {}, '123e4567-e89b-42d3-a456-426614174000'), /Financial_Monitoring\.view/);
  assert.equal(sent, false);
});

test('Digest dispatch reports SENT_AUDIT_FAILED without suggesting resend after email succeeds', () => {
  let sent = false;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => ({ digestText: 'SERVER DIGEST' }),
    Utilities: { getUuid: () => 'audit-failure' },
    MailApp: { sendEmail: () => { sent = true; } },
    writeAuditLog_: () => { throw new Error('audit unavailable'); }
  });
  assert.throws(() => dispatch('manager@example.invalid', '', 'ignored', '', {}, '123e4567-e89b-42d3-a456-426614174000'), /SENT_AUDIT_FAILED.*Do not resend/);
  assert.equal(sent, true);
});

test('Digest dispatch rejects invalid recipients before building or sending', () => {
  let built = 0, sent = 0;
  const dispatch = loadFunction('apiDispatchPmoDigestEmail', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({}),
    apiBuildUnifiedPmoDigest: () => { built++; return { digestText: 'x' }; },
    Utilities: { getUuid: () => 'unused' },
    MailApp: { sendEmail: () => { sent++; } },
    writeAuditLog_: () => {}
  });
  assert.throws(() => dispatch('not-an-email', '', 'ignored', '', {}, '123e4567-e89b-42d3-a456-426614174000'), /Invalid digest recipient/);
  assert.equal(built, 0);
  assert.equal(sent, 0);
});

test('Digest trigger configuration preserves hour zero and ignores stale trigger identities', () => {
  const readConfig = loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => JSON.stringify({
      enabled: true, frequency: 'DAILY', hourOfDay: 0, recipients: 'ops@example.invalid', projectId: 'P1', triggerUid: 'new-uid'
    }) }) }
  });
  assert.equal(readConfig().hourOfDay, 0);
  const sendCalls = [];
  const run = loadFunction('runScheduledPmoDigestTrigger_', {
    readPhase17Config_: readConfig,
    apiBuildUnifiedPmoDigest: () => ({ digestText: 'SCHEDULED SERVER DIGEST' }),
    Utilities: { getUuid: () => 'scheduled-id' },
    MailApp: { sendEmail: (...args) => sendCalls.push(args) },
    getSafeActiveUserEmail_: () => 'owner@example.invalid',
    writeAuditLog_: () => {}
  });
  assert.equal(run('old-uid').status, 'STALE_TRIGGER_IGNORED');
  assert.equal(sendCalls.length, 0);
  const result = run('new-uid', { year: 2026, month: 12, 'day-of-month': 20, hour: 8, minute: 30, second: 0, timezone: 'Asia/Manila', triggerUid: 'new-uid' });
  assert.equal(result.status, 'SENT');
  assert.equal(sendCalls.length, 1);
  assert.equal(sendCalls[0][2], 'SCHEDULED SERVER DIGEST');
});

test('Digest trigger replacement installs and persists the new trigger before deleting old triggers', () => {
  const oldTrigger = { getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'old-uid' };
  const newTrigger = { getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'new-uid' };
  let savedConfig = null, deleted = [], hour = null, audited = null;
  const builder = {
    everyDays: () => builder,
    everyWeeks: () => builder,
    onWeekDay: () => builder,
    atHour: value => { hour = value; return builder; },
    create: () => newTrigger
  };
  const save = loadFunction('apiSaveDigestTriggerConfigLocked_', {
    assertPermission_: () => ({ role: 'Administrator' }),
    isPhase17Admin_: () => true,
    PHASE17_TRIGGER_HANDLER_: 'runScheduledPmoDigestTrigger',
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    ScriptApp: {
      WeekDay: { MONDAY: 'MONDAY' },
      getProjectTriggers: () => [oldTrigger],
      newTrigger: () => ({ timeBased: () => builder }),
      deleteTrigger: trigger => deleted.push(trigger.getUniqueId())
    },
    PropertiesService: { getScriptProperties: () => ({ setProperty: (_key, value) => { savedConfig = JSON.parse(value); } }) },
    writeAuditLog_: (...args) => { audited = args; },
    apiGetDigestTriggerStatus: () => ({ success: true, config: savedConfig })
  });
  const result = save({ enabled: true, frequency: 'DAILY', hourOfDay: 0, recipients: 'ops@example.invalid', projectId: 'P1' }, 'P1');
  assert.equal(hour, 0);
  assert.equal(savedConfig.hourOfDay, 0);
  assert.equal(savedConfig.triggerUid, 'new-uid');
  assert.deepEqual(deleted, ['old-uid']);
  assert.equal(result.success, true);
  assert.equal(audited[5].recipientsCount, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(audited[5], 'recipients'), false);
});

test('Digest trigger configuration failure removes the replacement and retains old trigger', () => {
  const oldTrigger = { getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'old-uid' };
  const newTrigger = { getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'new-uid' };
  let deleted = [];
  const builder = {
    everyDays: () => builder, everyWeeks: () => builder, onWeekDay: () => builder,
    atHour: () => builder, create: () => newTrigger
  };
  const save = loadFunction('apiSaveDigestTriggerConfigLocked_', {
    assertPermission_: () => ({ role: 'Administrator' }),
    isPhase17Admin_: () => true,
    PHASE17_TRIGGER_HANDLER_: 'runScheduledPmoDigestTrigger',
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    ScriptApp: {
      WeekDay: { MONDAY: 'MONDAY' },
      getProjectTriggers: () => [oldTrigger],
      newTrigger: () => ({ timeBased: () => builder }),
      deleteTrigger: trigger => deleted.push(trigger.getUniqueId())
    },
    PropertiesService: { getScriptProperties: () => ({ setProperty: () => { throw new Error('property store unavailable'); } }) },
    writeAuditLog_: () => {}
  });
  assert.throws(() => save({ enabled: true, recipients: 'ops@example.invalid' }, ''), /CONFIG_SAVE_FAILED/);
  assert.deepEqual(deleted, ['new-uid']);
});


test('Digest trigger configuration replacement executes under the shared script mutation lock', () => {
  let held = false;
  const events = [];
  const save = loadFunction('apiSaveDigestTriggerConfig', {
    withWbsExecutionMutationLock_: callback => {
      assert.equal(held, false);
      events.push('acquire');
      held = true;
      try { return callback(); }
      finally { held = false; events.push('release'); }
    },
    apiSaveDigestTriggerConfigLocked_: (payload, projectId) => {
      assert.equal(held, true, 'Trigger creation, config persistence and cleanup must be serialized');
      events.push('save:' + String(payload.enabled) + ':' + projectId);
      return { success: true, config: payload };
    }
  });
  const result = save({ enabled: true }, 'PRJ-1');
  assert.equal(result.success, true);
  assert.deepEqual(events, ['acquire', 'save:true:PRJ-1', 'release']);
  assert.equal(held, false);
});

test('Digest configuration distinguishes unconfigured, invalid and unavailable Script Properties', () => {
  const missing = loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }
  });
  assert.equal(missing().configStatus, 'NOT_CONFIGURED');
  assert.equal(missing().enabled, false);

  const malformed = loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => '{bad-json' }) }
  });
  assert.equal(malformed().configStatus, 'INVALID');

  const unavailable = loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => { throw new Error('access denied'); } }) }
  });
  assert.equal(unavailable().configStatus, 'UNAVAILABLE');

  const enabledWithoutUid = loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => JSON.stringify({
      enabled: true, frequency: 'DAILY', hourOfDay: 8, recipients: 'ops@example.invalid', projectId: 'P1', triggerUid: ''
    }) }) }
  });
  assert.equal(enabledWithoutUid().configStatus, 'INVALID');
});

test('Scheduled digest fails closed on invalid or unavailable stored configuration', () => {
  let sends = 0;
  const runInvalid = loadFunction('runScheduledPmoDigestTrigger_', {
    readPhase17Config_: () => ({ configStatus: 'INVALID', enabled: false }),
    MailApp: { sendEmail: () => { sends++; } },
    apiBuildUnifiedPmoDigest: () => ({ digestText: 'must not send' })
  });
  assert.throws(() => runInvalid('trigger-1'), /SCHEDULED_DISPATCH_CONFIG_INVALID/);

  const runUnavailable = loadFunction('runScheduledPmoDigestTrigger_', {
    readPhase17Config_: () => ({ configStatus: 'UNAVAILABLE', enabled: false }),
    MailApp: { sendEmail: () => { sends++; } },
    apiBuildUnifiedPmoDigest: () => ({ digestText: 'must not send' })
  });
  assert.throws(() => runUnavailable('trigger-1'), /SCHEDULED_DISPATCH_CONFIG_UNAVAILABLE/);
  assert.equal(sends, 0);
});

test('Digest trigger status preserves unknown trigger inventory and invalid config states', () => {
  const getStatus = loadFunction('apiGetDigestTriggerStatus', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ role: 'Administrator', isGlobalViewer: true, assignedProjectIds: [] }),
    isPhase17Admin_: () => true,
    safePhase11Records_: () => [],
    resolvePhase11TabName_: () => 'Projects',
    getPhase17History_: () => [],
    PHASE17_TRIGGER_HANDLER_: 'runScheduledPmoDigestTrigger',
    readPhase17Config_: () => ({
      enabled: true, frequency: 'DAILY', hourOfDay: 8, recipients: 'ops@example.invalid',
      projectId: 'P1', triggerUid: 'configured-uid', configStatus: 'VALID', configError: ''
    }),
    ScriptApp: { getProjectTriggers: () => { throw new Error('trigger inventory denied'); } }
  });
  const result = getStatus('P1');
  assert.equal(result.triggerInventoryAvailable, false);
  assert.equal(result.triggerInventoryScope, 'CURRENT_USER');
  assert.equal(result.activeTriggerCount, null);
  assert.equal(result.staleTriggerCount, null);
  assert.match(result.cleanupWarning, /inventory is unavailable/i);

  const invalidConfigStatus = loadFunction('apiGetDigestTriggerStatus', {
    assertPrivilegedManagementRole_: () => ({}),
    assertPermission_: () => ({ role: 'Administrator', isGlobalViewer: true, assignedProjectIds: [] }),
    isPhase17Admin_: () => true,
    safePhase11Records_: () => [],
    resolvePhase11TabName_: () => 'Projects',
    getPhase17History_: () => [],
    PHASE17_TRIGGER_HANDLER_: 'runScheduledPmoDigestTrigger',
    readPhase17Config_: () => ({ enabled: false, configStatus: 'INVALID', configError: 'Malformed config' }),
    ScriptApp: { getProjectTriggers: () => [{ getHandlerFunction: () => 'runScheduledPmoDigestTrigger', getUniqueId: () => 'old' }] }
  });
  const invalid = invalidConfigStatus('P1');
  assert.equal(invalid.triggerInventoryAvailable, true);
  assert.equal(invalid.configStatus, 'INVALID');
  assert.equal(invalid.activeTriggerCount, null);
  assert.equal(invalid.staleTriggerCount, null);
  assert.equal(invalid.cleanupWarning, '', 'Config validation belongs in configError and must not be duplicated as cleanup warning');
});

test('Digest schedule UI rejects false-zero inventory and does not claim saved trigger verification', () => {
  const statusSource = extractFunction(html, 'isConfirmedDigestTriggerStatusResponse_');
  const saveSource = extractFunction(html, 'isConfirmedDigestTriggerSaveResponse_');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(statusSource + '\n' + saveSource +
    '\nglobalThis.validateStatus = isConfirmedDigestTriggerStatusResponse_;' +
    '\nglobalThis.validateSave = isConfirmedDigestTriggerSaveResponse_;', sandbox);

  const response = {
    success: true, activeProjectId: 'P1', isAdmin: true,
    triggerInventoryAvailable: false, triggerInventoryScope: 'CURRENT_USER',
    configStatus: 'UNAVAILABLE', configError: 'Properties unavailable',
    activeTriggerCount: null, staleTriggerCount: null, cleanupWarning: 'Trigger inventory unavailable',
    config: { enabled: false, frequency: 'WEEKLY', hourOfDay: 8, recipients: '', projectId: '' },
    history: []
  };
  assert.equal(sandbox.validateStatus(response, 'P1', 'P1'), true);
  assert.equal(sandbox.validateStatus({ ...response, activeTriggerCount: 0 }, 'P1', 'P1'), false);

  const requested = { enabled: true, frequency: 'DAILY', hourOfDay: 8, projectId: 'P1', recipients: 'ops@example.invalid' };
  const savedButUnverified = {
    ...response,
    configStatus: 'VALID',
    configError: '',
    triggerInventoryAvailable: false,
    config: { enabled: true, frequency: 'DAILY', hourOfDay: 8, recipients: 'ops@example.invalid', projectId: 'P1' }
  };
  assert.equal(sandbox.validateSave(savedButUnverified, 'P1', 'P1', requested), false);
  assert.match(html, /Trigger inventory unavailable/);
  assert.match(html, /Configuration unverified/);
  assert.match(html, /current user's visible triggers/);
  assert.match(html, /Not Configured/);
  assert.match(html, /id="sched-trig-enabled" \$\{cfg\.enabled \? 'checked' : ''\}/);
  assert.match(html, /configError \|\| 'Stored digest configuration is not verified/);
});

test('Executive Dashboard and PMO digest resolve progress records from the canonical Progress_Updates table', () => {
  const resolver = loadFunction('resolvePhase11TabName_', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } }
  });
  assert.equal(resolver('progress'), 'Progress_Updates');
  assert.doesNotMatch(extractFunction(code, 'resolvePhase11TabName_'), /PROGRESS_LOGS|Progress_Logs/);
  assert.match(extractFunction(code, 'apiGetExecutiveDashboardData'), /safePhase11Records_\(resolvePhase11TabName_\('progress'\)\)/);
  assert.match(extractFunction(code, 'apiBuildUnifiedPmoDigest'), /apiGetExecutiveDashboardData\(pid\)/);
});

test('Disabled legacy digest configuration may omit triggerUid; enabled schedules report precise missing fields', () => {
  const readConfig = raw => loadFunction('readPhase17Config_', {
    PHASE17_PROP_KEY_: 'PHASE17_DIGEST_SCHEDULE_CONFIG',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => raw }) }
  })();
  const disabledLegacy = readConfig(JSON.stringify({
    enabled: false, frequency: 'WEEKLY', hourOfDay: 8, recipients: '', projectId: ''
  }));
  assert.equal(disabledLegacy.configStatus, 'VALID');
  assert.equal(disabledLegacy.triggerUid, '');

  const enabledMissingUid = readConfig(JSON.stringify({
    enabled: true, frequency: 'DAILY', hourOfDay: 8, recipients: 'ops@example.invalid', projectId: ''
  }));
  assert.equal(enabledMissingUid.configStatus, 'INVALID');
  assert.equal(enabledMissingUid.enabled, true, 'Invalid state must preserve the stored enabled intent for display');
  assert.equal(enabledMissingUid.frequency, 'DAILY');
  assert.equal(enabledMissingUid.hourOfDay, 8);
  assert.equal(enabledMissingUid.recipients, 'ops@example.invalid');
  assert.equal(enabledMissingUid.triggerUid, '');
  assert.match(enabledMissingUid.configError, /triggerUid is required when the schedule is enabled/);
  assert.match(enabledMissingUid.configError, /displayed settings are retained for review/);

  const malformedHour = readConfig(JSON.stringify({
    enabled: false, frequency: 'WEEKLY', hourOfDay: 24, recipients: '', projectId: '', triggerUid: ''
  }));
  assert.match(malformedHour.configError, /hourOfDay must be a whole number from 0 to 23/);
});
