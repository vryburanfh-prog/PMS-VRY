'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..', 'SOURCE_CODE');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = [fs.readFileSync(path.join(root, 'Code.gs'), 'utf8'), fs.readFileSync(path.join(root, 'PmoDigestTriggers.gs'), 'utf8'), fs.readFileSync(path.join(root, 'ClientPresentation.gs'), 'utf8')].join('\n');
const ledger = fs.readFileSync(path.join(root, 'DigestDispatchLedger.gs'), 'utf8');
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
function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}
test('F14: digest trigger status counts only the configured UID and exposes stale cleanup', () => {
  const getStatus = loadFunction(code, 'apiGetDigestTriggerStatus', {
    assertPrivilegedManagementRole_: () => ({}),
    assertPermission_: () => ({ isGlobalViewer: true, assignedProjectIds: [] }),
    isPhase17Admin_: () => true,
    safePhase11Records_: () => [],
    resolvePhase11TabName_: () => 'Projects',
    ScriptApp: { getProjectTriggers: () => [
      { getHandlerFunction: () => 'handler', getUniqueId: () => 'CURRENT' },
      { getHandlerFunction: () => 'handler', getUniqueId: () => 'STALE' }
    ] },
    PHASE17_TRIGGER_HANDLER_: 'handler',
    readPhase17Config_: () => ({ enabled: true, triggerUid: 'CURRENT', hourOfDay: 8, configStatus: 'VALID', configError: '' }),
    getPhase17History_: () => []
  });
  const result = getStatus('');
  assert.equal(result.activeTriggerCount, 1);
  assert.equal(result.staleTriggerCount, 1);
  assert.match(result.cleanupWarning, /stale digest triggers/i);
});
test('F15: blank digest hour defaults to 8 while explicit zero remains valid', () => {
  assert.match(html, /hourOfDay: \(document\.getElementById\('sched-trig-hour'\)\?\.value \?\? ''\)\.trim\(\) === '' \? 8 : Number\(document\.getElementById\('sched-trig-hour'\)\.value\)/);
  assert.match(extractFunction(code, 'apiSaveDigestTriggerConfigLocked_'), /p\.hourOfDay === undefined \|\| p\.hourOfDay === null \|\| p\.hourOfDay === '' \? 8 : Number\(p\.hourOfDay\)/);
});
test('F16: Client Presentation rejects 201 WBS IDs and UI prevents over-selection', () => {
  const generate = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(generate, /selectedWbsIds\.length > 200/);
  assert.doesNotMatch(generate, /wbsIds\)\.map\(String\)\.slice\(0, 200\)/);
  assert.match(html, /enforceDeckWbsSelectionLimit_\(this\)/);
  assert.match(html, /wbsIds\.length > 200/);
});
test('F17: active User Admin status refresh distinguishes confirmed mutation from refresh failure', () => {
  const toggle = extractFunction(html, 'handleToggleUserStatus');
  const reload = extractFunction(html, 'reloadAdminUsersList_');
  assert.match(toggle, /reloadAdminUsersList_\(true\)/);
  assert.match(reload, /mutationConfirmed/);
  assert.match(reload, /status change was confirmed, but the user list could not be refreshed/i);
  assert.match(reload, /Could not load users/);
});
test('F18: Gantt Task quick edit verifies exact schedule update identity and never edits progress', () => {
  const submit = extractFunction(html, 'submitGanttQuickEdit');
  assert.match(submit, /const confirmed = !!res && res\.success === true && !!record/);
  assert.match(submit, /record\.Activity_ID/);
  assert.match(submit, /record\.Project_ID/);
  assert.match(submit, /res\.rollSummary/);
  assert.match(submit, /apiQuickUpdateGanttActivity\(actId, updates\)/);
  assert.doesNotMatch(submit, /Actual_Progress|Planned_Progress/);
  assert.match(extractFunction(code, 'apiQuickUpdateGanttActivityLocked_'), /rollSummary:\s*rollSummary/);
});
test('F19: WBS archive/delete responses include Project scope and all UI confirmations compare it', () => {
  assert.match(extractFunction(code, 'apiSetWbsRecordArchivedLocked_'), /projectId: pid/);
  assert.match(extractFunction(code, 'apiDeleteWbsRecordLocked_'), /projectId: pid/);
  assert.match(html, /String\(res\.projectId \|\| ''\) === requestedProjectId/);
  assert.match(html, /String\(res\.log\.Project_ID \|\| ''\) === requestedProjectId/);
  assert.match(html, /String\(baseline\.Project_ID \|\| ''\) === requestedProjectId/);
});
test('F20: digest reconciliation returns and UI verifies key, status and dispatch identity', () => {
  assert.match(extractFunction(ledger, 'apiReconcilePmoDigestDispatch'), /requestKey:key,status:state,dispatchId:result\.record\.Dispatch_ID/);
  assert.match(html, /result\.requestKey \|\| ''\) !== String\(requestKey \|\| ''\)/);
  assert.match(html, /result\.status \|\| ''\) !== String\(resolution \|\| ''\)/);
  assert.match(html, /!String\(result\.dispatchId \|\| ''\)\.trim\(\)/);
});
test('F21: migration and Start Fresh UIs fail closed on untyped or incomplete success responses', () => {
  assert.match(extractFunction(html, 'migrateDatabaseSchemaV7_'), /r\.success !== true/);
  assert.match(html, /\['ALREADY_CURRENT', 'MIGRATED'\]\.includes/);
  assert.match(extractFunction(html, 'startFreshDatabase_'), /r\.success !== true/);
  assert.match(extractFunction(code, 'apiStartFreshDatabase'), /backupId:backupId/);
  assert.match(extractFunction(code, 'apiStartFreshDatabase'), /backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS'/);
  assert.match(html, /Array\.isArray\(r\.clearedTabs\)/);
  assert.match(html, /Array\.isArray\(r\.optionalTabsNotPresent\)/);
  assert.match(html, /do not retry blindly/i);
});

test('F22: backup/template creation validates file references and preserves audit uncertainty', () => {
  const backup = extractFunction(code, 'apiCreateDatabaseBackupCopy');
  assert.match(backup, /lock\.waitLock\(30000\)/);
  assert.ok(backup.indexOf('lock.waitLock(30000)') < backup.indexOf('makeCopy('));
  assert.ok(backup.indexOf('makeCopy(') < backup.indexOf('verifyDatabaseBackupCopy_('));
  assert.match(backup, /catch \(auditError\)/);
  assert.match(backup, /auditWarning/);
  assert.match(backup, /manifest: manifest/);
  assert.match(backup, /lock\.releaseLock\(\)/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /r\.success!==true/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /r\.id/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /r\.manifest\.verified!==true/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /r\.manifest\.tabCount/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /Do not retry/);
  assert.match(extractFunction(html, 'createDatabaseBackupCopy_'), /historyWarning/);
  assert.match(extractFunction(html, 'createDatabaseTemplateCopy_'), /r\.schemaVersion/);
  assert.match(extractFunction(html, 'createDatabaseTemplateCopy_'), /r\.tabCount/);
  assert.match(extractFunction(html, 'createDatabaseTemplateCopy_'), /r\.headerCount/);
});
test('F23: restore progress uses the actual preflight application-tab count', () => {
  assert.match(extractFunction(html, 'importDatabaseFromGoogleSheet_'), /journaled replacement/);
  assert.match(extractFunction(html, 'importDatabaseFromGoogleSheet_'), /preflight\.importedTabCount\+' application tabs/);
  assert.doesNotMatch(extractFunction(html, 'importDatabaseFromGoogleSheet_'), /29-tab replacement/);
});
test('F24: approved Progress Log distinguishes skipped schedule application', () => {
  const callAt = html.indexOf('.apiReviewProgressLog(requestedProjectId');
  const reviewStart = html.lastIndexOf('function ', callAt);
  const reviewEnd = html.indexOf('\n    function ', reviewStart + 9);
  const review = html.slice(reviewStart, reviewEnd > reviewStart ? reviewEnd : undefined);
  assert.match(review, /res\.application\.applied !== true/);
  assert.match(review, /Progress Log approved, but schedule progress was NOT applied/);
  assert.match(review, /res\.application\.reason/);
});
test('F25: restore UI fails closed unless operation, backup, arrays and counts reconcile', () => {
  const restore = extractFunction(html, 'importDatabaseFromGoogleSheet_');
  assert.match(restore, /validRestoreSuccess/);
  assert.match(restore, /result\.operationId/);
  assert.match(restore, /result\.backupId/);
  assert.match(restore, /result\.backupUrl/);
  assert.match(restore, /Array\.isArray\(result\.updated\)/);
  assert.match(restore, /Array\.isArray\(result\.preservedWorkbookOnlyTabs\)/);
  assert.match(restore, /Number\(result\.restoredTabCount\)===Number\(preflight\.importedTabCount\)/);
  assert.match(restore, /Number\(result\.headerCount\)===Number\(preflight\.expectedHeaderCount\)/);
});
test('F26: active User Admin status handler verifies exact user identity and requested state', () => {
  const toggle = extractFunction(html, 'handleToggleUserStatus');
  assert.match(toggle, /isConfirmedUserStatusResponse_\(res, userId, setActive\)/);
  assert.match(toggle, /reloadAdminUsersList_\(\)/);
});

test('F29: cross-module Activity filter value matches API rows and renders Activity records', () => {
  const renderer = extractFunction(html, 'renderCrossWorkContent_');
  const state = {
    crossWorkState: {
      moduleFilter: 'Activity',
      riskFilter: 'ALL',
      onlyActiveProject: false,
      searchQuery: '',
      data: {
        items: [{
          module: 'Activity', label: 'Activity', projectId: 'P-TEST', projectName: 'Test Project',
          recordId: 'ACT-001', title: 'API Activity survives filter', startDate: '2026-12-01',
          endDate: '2026-12-02', daysDelta: 0, owner: 'Test Owner', progressPct: 25,
          status: 'In Progress', riskState: 'ON_TRACK'
        }],
        counts: { total: 1, overdue: 0, dueSoon: 0, done: 0 }
      }
    },
    selectedProjectId: 'P-TEST'
  };
  const body = { innerHTML: '' };
  const sandbox = {
    APP_STATE: state,
    document: { getElementById: id => id === 'cross-work-body' ? body : null },
    escapeHtmlSafe_: value => String(value == null ? '' : value),
    Math
  };
  vm.createContext(sandbox);
  new vm.Script(renderer + '\nrenderCrossWorkContent_();').runInContext(sandbox);
  assert.match(body.innerHTML, /API Activity survives filter/);
  assert.match(body.innerHTML, /<option value="Activity" selected>Activity<\/option>/);
  assert.doesNotMatch(body.innerHTML, /No items match the active filters/);
});
