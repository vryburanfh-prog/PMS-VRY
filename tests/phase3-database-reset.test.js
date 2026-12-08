'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
function extractDatabaseFunction(name) {
  const start = databaseSource.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = databaseSource.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < databaseSource.length; index++) {
    if (databaseSource[index] === '{') depth++;
    if (databaseSource[index] === '}') {
      depth--;
      if (depth === 0) return databaseSource.slice(start, index + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index++) {
    if (source[index] === '{') depth++;
    if (source[index] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

test('Additive migration declares every Phase 3 calendar and governance sheet with stable IDs', () => {
  const fn = extractDatabaseFunction('runPMSecurityMigration_');
  const schemas = {
    PROJECT_CALENDARS: ['Calendar_Version_ID', 'Calendar_ID', 'Version', 'Definition_JSON', 'Definition_Hash'],
    PROJECT_CALENDAR_ASSIGNMENTS: ['Calendar_Assignment_ID', 'Project_ID', 'Calendar_ID', 'Calendar_Version', 'Assignment_Version'],
    CHANGE_REQUESTS: ['Change_Request_ID', 'Project_ID', 'Source_Baseline_ID'],
    CHANGE_APPROVALS: ['Change_Approval_ID', 'Project_ID', 'Change_Request_ID', 'Stage_Key', 'Assigned_To'],
    UNIFIED_ACTIONS: ['Action_ID', 'Project_ID', 'Source_Module', 'Source_Record_ID'],
    MEETINGS: ['Meeting_ID', 'Project_ID', 'Meeting_Type', 'Meeting_Date', 'Minutes', 'Cancellation_Reason'],
    DOCUMENT_REGISTER: ['Document_Record_ID', 'Project_ID', 'Document_Number', 'Revision', 'Transmittal_Number', 'Transmittal_Issued_By', 'Transmittal_Issued_At', 'Transmittal_Received_By', 'Transmittal_Received_At', 'Transmittal_Receipt_Comments'],
    QUALITY_INSPECTIONS: ['Inspection_ID', 'Project_ID'],
    QUALITY_NCR: ['NCR_ID', 'Project_ID'],
    QUALITY_ACTIONS: ['Quality_Action_ID', 'Project_ID', 'NCR_ID', 'Owner_Email'],
    QUALITY_ACCEPTANCE: ['Acceptance_ID', 'Project_ID', 'Activity_ID']
  };
  for (const [tab, headers] of Object.entries(schemas)) {
    assert.match(fn, new RegExp('DB_CONFIG\.TABS\\.' + tab));
    for (const header of headers) assert.ok(fn.includes("'" + header + "'"), tab + ' missing header ' + header);
  }
});

test('Start Fresh includes Phase 3 project-scoped records when their additive sheets exist', () => {
  const fn = extractFunction('apiStartFreshDatabase');
  for (const tab of [
    'SUB_ACTIVITIES', 'TASKS', 'PROJECT_CALENDAR_ASSIGNMENTS', 'CHANGE_REQUESTS', 'CHANGE_APPROVALS',
    'UNIFIED_ACTIONS', 'MEETINGS', 'DOCUMENT_REGISTER', 'QUALITY_INSPECTIONS',
    'QUALITY_NCR', 'QUALITY_ACTIONS', 'QUALITY_ACCEPTANCE', 'EVM_COST_BASELINES',
    'EVM_EARNED_VALUE_EVIDENCE', 'EVM_ACTUAL_COSTS', 'EVM_PERIOD_SNAPSHOTS',
    'EVM_PERIOD_CONTROLS', 'CHANGE_SET_JOURNAL'
  ]) {
    assert.match(fn, new RegExp('DB_CONFIG\.TABS\\.' + tab));
  }
  assert.match(fn, /phase3ResetTabs\.filter\(function\(name\) \{/);
  assert.match(fn, /resolvePhase18TabName_\(\)/);
  assert.match(fn, /resolvePhase19TabName_\(\)/);
  assert.match(fn, /CLIENT_DECKS_SHEET_/);
  assert.match(fn, /DB_CONFIG\.TABS\.API_REQUEST_LEDGER/,
    'idempotency request history must be preserved across Start Fresh');
  // Calendar definitions are organization-level immutable reference data and survive project resets.
  assert.doesNotMatch(fn, /DB_CONFIG\.TABS\.PROJECT_CALENDARS/);
});

test('Start Fresh validates all selected tabs and creates a backup before clearing records', () => {
  const fn = extractFunction('apiStartFreshDatabase');
  assert.ok(fn.indexOf('var plan = allResetTabs.map') < fn.indexOf('makeCopy('));
  assert.ok(fn.indexOf('makeCopy(') < fn.indexOf('dataRange.clearContent()'));
  assert.match(fn, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(fn, /Confirmation text must be exactly START FRESH/);
});


test('database import rejects populated source/target tables missing on the other side', () => {
  const helper = extractFunction('assertDatabaseImportCoverage_');
  const tabs = [
    'USERS', 'AUTH_CREDENTIALS', 'AUTH_SESSIONS', 'ROLE_PERMISSIONS', 'AUDIT_LOGS', 'SYSTEM_SETTINGS',
    'PROJECT_CALENDARS', 'PROJECTS', 'PROJECT_ASSIGNMENTS', 'MAIN_WBS', 'SUB_WBS', 'ACTIVITIES',
    'DEPENDENCIES', 'BASELINES', 'PROGRESS_UPDATES', 'MILESTONES', 'DELIVERABLES',
    'PERMITS', 'RISKS', 'ISSUES', 'REPOSITORY', 'WEEKLY_REPORTS', 'TEAM_WORKLOAD',
    'APPROVALS', 'PROCUREMENT', 'FINANCIAL',
    'SUB_ACTIVITIES', 'TASKS', 'PROJECT_CALENDAR_ASSIGNMENTS', 'CHANGE_REQUESTS',
    'CHANGE_APPROVALS', 'UNIFIED_ACTIONS', 'MEETINGS', 'DOCUMENT_REGISTER',
    'QUALITY_INSPECTIONS', 'QUALITY_NCR', 'QUALITY_ACTIONS', 'QUALITY_ACCEPTANCE',
    'EVM_COST_BASELINES', 'EVM_EARNED_VALUE_EVIDENCE', 'EVM_ACTUAL_COSTS',
    'EVM_PERIOD_SNAPSHOTS', 'EVM_PERIOD_CONTROLS', 'CHANGE_SET_JOURNAL', 'API_REQUEST_LEDGER'
  ];
  const names = Object.fromEntries(tabs.map(key => [key, key]));
  const makeSpreadsheet = entries => ({
    getSheetByName: name => Object.prototype.hasOwnProperty.call(entries, name)
      ? { getLastRow: () => entries[name] } : null
  });
  const context = { DB_CONFIG: { TABS: names }, resolvePhase18TabName_: () => 'Escalations', resolvePhase19TabName_: () => 'PMO_Snapshots', CLIENT_DECKS_SHEET_: 'Client_Presentations' };
  vm.createContext(context);
  vm.runInContext(helper, context);
  const completeSource = makeSpreadsheet({ TASKS: 1, SUB_ACTIVITIES: 1 });
  const completeTarget = makeSpreadsheet({ TASKS: 1, SUB_ACTIVITIES: 1 });
  assert.equal(context.assertDatabaseImportCoverage_(completeSource, completeTarget), true);
  assert.throws(() => context.assertDatabaseImportCoverage_(
    makeSpreadsheet({ SUB_ACTIVITIES: 1 }),
    makeSpreadsheet({ SUB_ACTIVITIES: 1, TASKS: 3 })
  ), /source is missing populated database tabs: TASKS/);
  assert.throws(() => context.assertDatabaseImportCoverage_(
    makeSpreadsheet({ TASKS: 4 }),
    makeSpreadsheet({})
  ), /target is missing populated database tabs: TASKS/);
  assert.equal(context.assertDatabaseImportCoverage_(
    makeSpreadsheet({}),
    makeSpreadsheet({ TASKS: 1 })
  ), true, 'an empty destination-only additive sheet does not make the import incomplete');
  assert.equal(context.assertDatabaseImportCoverage_(
    makeSpreadsheet({ API_REQUEST_LEDGER: 5 }),
    makeSpreadsheet({})
  ), true, 'source idempotency history is instance-specific and is not part of imported business data');
  assert.equal(context.assertDatabaseImportCoverage_(
    makeSpreadsheet({}),
    makeSpreadsheet({ API_REQUEST_LEDGER: 5 })
  ), true, 'target idempotency history is preserved independently of the source database');
  const importer = extractFunction('apiImportDatabaseFromGoogleSheet');
  const sourceVersionCheck = importer.indexOf('sourceLastUpdatedBeforePlan');
  const sourceVersionRecheck = importer.indexOf('sourceLastUpdatedAfterPlan');
  assert.ok(sourceVersionCheck > importer.indexOf('assertDatabaseImportCoverage_(source, target)'));
  assert.ok(sourceVersionRecheck > importer.indexOf('if (!plan.length)'));
  assert.ok(sourceVersionRecheck < importer.indexOf('makeCopy('),
    'source modifications during multi-tab plan capture must be detected before backup or target writes');
  assert.match(importer, /Source spreadsheet changed while the import plan was being captured/);
  assert.ok(importer.indexOf('assertDatabaseImportCoverage_(source, target)') <
    importer.indexOf('var plan = []'));
  assert.ok(importer.indexOf('assertDatabaseImportCoverage_(source, target)') <
    importer.indexOf('makeCopy('), 'coverage must be checked before creating the backup or changing data');
  assert.match(importer, /resolvePhase18TabName_\(\)/);
  assert.match(importer, /resolvePhase19TabName_\(\)/);
  assert.match(importer, /CLIENT_DECKS_SHEET_/);
  assert.match(importer, /addImportPlanForTab_\(tabName\)/);
});


test('import coverage treats populated auxiliary PMO sheets as part of the project dataset', () => {
  const helper = extractFunction('assertDatabaseImportCoverage_');
  const names = {};
  const context = {
    DB_CONFIG: { TABS: names },
    resolvePhase18TabName_: () => 'Escalations',
    resolvePhase19TabName_: () => 'PMO_Snapshots',
    CLIENT_DECKS_SHEET_: 'Client_Presentations'
  };
  vm.createContext(context);
  vm.runInContext(helper, context);
  const makeSpreadsheet = entries => ({
    getSheetByName: name => Object.prototype.hasOwnProperty.call(entries, name)
      ? { getLastRow: () => entries[name] } : null
  });
  assert.throws(() => context.assertDatabaseImportCoverage_(
    makeSpreadsheet({ Escalations: 2 }), makeSpreadsheet({})
  ), /target is missing populated database tabs: Escalations/);
  assert.throws(() => context.assertDatabaseImportCoverage_(
    makeSpreadsheet({}), makeSpreadsheet({ PMO_Snapshots: 3 })
  ), /source is missing populated database tabs: PMO_Snapshots/);
});


test('Start Fresh snapshots the idempotency ledger, invalidates only completed replay responses, and restores it on rollback', () => {
  const fn = extractFunction('apiStartFreshDatabase');
  const snapshot = fn.indexOf('ledgerSnapshot = {');
  const backup = fn.indexOf('makeCopy(');
  const clear = fn.indexOf('dataRange.clearContent()');
  const invalidate = fn.indexOf('invalidateCompletedIdempotencyReplays_(');
  const audit = fn.indexOf('writeAuditLog_(ctx, action, moduleName, recordId');
  const rollback = fn.indexOf("restoreDatabaseSheetSnapshot_(ledgerSnapshot)");
  assert.ok(snapshot >= 0 && backup > snapshot && clear > backup);
  assert.ok(invalidate > clear && audit > invalidate,
    'completed replay responses must be invalidated only after backup and operational reset');
  assert.ok(rollback > fn.indexOf('} catch (error) {'),
    'the original ledger snapshot must be restored if reset fails');
  assert.match(fn, /idempotencyReplayResponsesInvalidated: invalidatedIdempotencyRows/);
});

test('database import invalidates completed replay responses after importing the ledger and restores the plan on failure', () => {
  const fn = extractFunction('apiImportDatabaseFromGoogleSheet');
  const ledgerSnapshot = fn.indexOf('ledgerSnapshot = {');
  const invalidate = fn.indexOf('invalidateCompletedIdempotencyReplays_(');
  const audit = fn.indexOf("writeAuditLog_(ctx, action, moduleName, recordId");
  const rollback = fn.indexOf("restoreDatabaseSheetSnapshot_(ledgerSnapshot)");
  assert.ok(ledgerSnapshot >= 0 && invalidate > ledgerSnapshot && audit > invalidate);
  assert.match(fn, /key !== 'API_REQUEST_LEDGER'/,
    'the source ledger must not overwrite the target-instance idempotency history');
  assert.ok(rollback > fn.indexOf('} catch (error) {'),
    'import rollback must restore the target ledger snapshot');
  assert.match(fn, /idempotencyReplayResponsesInvalidated: invalidatedIdempotencyRows/);
});


test('database import snapshots every target tab and creates a backup before destructive replacement', () => {
  const fn = extractFunction('apiImportDatabaseFromGoogleSheet');
  const snapshotValues = fn.indexOf('snapshotValues =');
  const snapshotFormulas = fn.indexOf('snapshotFormulas =');
  const planPush = fn.indexOf('plan.push({ tab:');
  const backup = fn.indexOf('makeCopy(');
  const clear = fn.indexOf('clearContent()');
  const write = fn.indexOf('.setValues(item.rows)');
  const rollback = fn.indexOf('plan.forEach(function(item) { attempt(\'restore \' + item.tab');
  assert.ok(snapshotValues >= 0 && snapshotFormulas > snapshotValues && planPush > snapshotFormulas);
  assert.ok(backup > planPush && clear > backup && write > clear,
    'the full import plan and backup must exist before any target data is cleared or replaced');
  assert.ok(rollback > fn.indexOf('} catch (error) {'),
    'a failed import must restore every planned target tab before reporting failure');
  assert.match(fn, /restoreDatabaseSheetSnapshot_\(ledgerSnapshot\)/,
    'the target-instance idempotency ledger must be restored on import failure');
});


test('database snapshot restoration restores values, formulas, expanded rows, and invalidates the restored table cache', () => {
  const helper = extractFunction('restoreDatabaseSheetSnapshot_');
  const grid = [
    ['ID', 'Value'],
    ['NEW-1', 'replacement'],
    ['NEW-2', 'replacement'],
    ['NEW-3', 'replacement']
  ];
  const formulas = [
    ['', ''],
    ['', ''],
    ['', ''],
    ['', '']
  ];
  let maxRows = 4;
  const writes = [];
  const sheet = {
    getLastRow: () => grid.length,
    getMaxRows: () => maxRows,
    insertRowsAfter: (after, count) => {
      for (let i = 0; i < count; i++) { grid.push(Array(2).fill('')); formulas.push(Array(2).fill('')); }
      maxRows += count;
    },
    getRange: (row, col, rows, cols) => ({
      clearContent: () => {
        for (let r = row - 1; r < row - 1 + rows; r++) {
          for (let c = col - 1; c < col - 1 + cols; c++) { grid[r][c] = ''; formulas[r][c] = ''; }
        }
      },
      setValues: values => {
        writes.push({ row, col, values });
        values.forEach((valuesRow, ri) => valuesRow.forEach((value, ci) => { grid[row - 1 + ri][col - 1 + ci] = value; }));
      },
      setFormula: formula => { formulas[row - 1][col - 1] = formula; }
    })
  };
  let invalidated = null;
  const context = { invalidateTableCache_: name => { invalidated = name; } };
  vm.createContext(context);
  vm.runInContext(helper, context);
  context.restoreDatabaseSheetSnapshot_({
    name: 'Projects', sheet, lastCol: 2,
    values: [['P-OLD-1', 'Original'], ['P-OLD-2', 'Formula result'], ['P-OLD-3', 'Tail']],
    formulas: [['', ''], ['', '=SUM(1,1)'], ['', '']]
  });
  assert.deepEqual(grid.slice(1, 4), [
    ['P-OLD-1', 'Original'],
    ['P-OLD-2', 'Formula result'],
    ['P-OLD-3', 'Tail']
  ]);
  assert.equal(formulas[2][1], '=SUM(1,1)');
  assert.equal(invalidated, 'Projects');
  assert.equal(writes.length, 1);
});

test('database snapshot restoration invalidates cache even when a restore write fails', () => {
  let invalidated = null;
  const sheet = {
    getLastRow: () => 2,
    getMaxRows: () => 2,
    getRange: () => ({
      clearContent: () => {},
      setValues: () => { throw new Error('simulated Sheets write failure'); },
      setFormula: () => {}
    })
  };
  const context = { invalidateTableCache_: name => { invalidated = name; } };
  vm.createContext(context);
  vm.runInContext(extractFunction('restoreDatabaseSheetSnapshot_'), context);
  assert.throws(() => context.restoreDatabaseSheetSnapshot_({
    name: 'System_Settings', sheet, lastCol: 2,
    values: [['setting', 'value']], formulas: [['', '']]
  }), /simulated Sheets write failure/);
  assert.equal(invalidated, 'System_Settings',
    'cache invalidation must be attempted even when snapshot restoration is incomplete');
});

test('database snapshot restoration expands a shortened target before restoring its original row count', () => {
  const helper = extractFunction('restoreDatabaseSheetSnapshot_');
  const grid = [['ID', 'Value'], ['P-NEW', 'New']];
  let maxRows = 2;
  const sheet = {
    getLastRow: () => grid.length,
    getMaxRows: () => maxRows,
    insertRowsAfter: (after, count) => {
      for (let i = 0; i < count; i++) grid.push(['', '']);
      maxRows += count;
    },
    getRange: (row, col, rows, cols) => ({
      clearContent: () => {
        for (let r = row - 1; r < row - 1 + rows; r++) for (let c = col - 1; c < col - 1 + cols; c++) grid[r][c] = '';
      },
      setValues: values => values.forEach((valuesRow, ri) => valuesRow.forEach((value, ci) => { grid[row - 1 + ri][col - 1 + ci] = value; })),
      setFormula: () => {}
    })
  };
  const context = { invalidateTableCache_: () => {} };
  vm.createContext(context);
  vm.runInContext(helper, context);
  context.restoreDatabaseSheetSnapshot_({
    name: 'Projects', sheet, lastCol: 2,
    values: [['P-1', 'One'], ['P-2', 'Two'], ['P-3', 'Three']],
    formulas: [['', ''], ['', ''], ['', '']]
  });
  assert.equal(grid.length, 4);
  assert.deepEqual(grid.slice(1), [['P-1', 'One'], ['P-2', 'Two'], ['P-3', 'Three']]);
});


test('project baseline creation rejects archived or missing projects before snapshot or write', () => {
  const fn = extractFunction('apiCreateProjectBaseline');
  for (const message of ['Archived projects cannot receive new or updated execution records; restore the project first.', 'Project not found: P-1']) {
    let insertCalls = 0;
    let snapshotCalls = 0;
    const context = {
      LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
      DB_CONFIG: { TABS: { BASELINES: 'Project_Baselines', AUDIT_LOGS: 'Audit_Logs' } },
      assertPermission_: () => ({ user: { fullName: 'PM', email: 'pm@example.test' } }),
      assertExecutionProjectActive_: () => { throw new Error(message); },
      insertRecordWithGeneratedId_: () => { insertCalls++; },
      buildProjectBaselineSnapshotUnderLock_: () => { snapshotCalls++; },
      getTableRecords_: () => [],
      getNowTimestamp_: () => 'now',
      Utilities: { formatDate: () => '2026-12-06' },
      Session: { getScriptTimeZone: () => 'UTC' }
    };
    vm.createContext(context);
    vm.runInContext(fn, context);
    assert.throws(() => context.apiCreateProjectBaseline('P-1', 'Baseline', ''), error => error.message === message);
    assert.equal(insertCalls, 0, 'baseline row must not be written for a missing or archived project');
    assert.equal(snapshotCalls, 0, 'snapshot capture must not run for a missing or archived project');
  }
});


test('Start Fresh explicitly classifies every configured database table as reset, preserved, or immutable', () => {
  const configStart = databaseSource.indexOf('const DB_CONFIG = {');
  const configEnd = databaseSource.indexOf('\n};', configStart);
  assert.ok(configStart >= 0 && configEnd > configStart, 'database table registry must exist');
  const registry = databaseSource.slice(configStart, configEnd);
  const configuredKeys = [...registry.matchAll(/^\s{4}([A-Z0-9_]+):\s*'[^']+'/gm)].map(match => match[1]);
  assert.ok(configuredKeys.length > 0, 'configured database table registry must be readable');

  const fn = extractFunction('apiStartFreshDatabase');
  const arraysEnd = fn.indexOf('var lock = LockService.getScriptLock()');
  assert.ok(arraysEnd > 0, 'Start Fresh reset and optional table lists must precede lock acquisition');
  const resetLists = fn.slice(0, arraysEnd);
  const resetKeys = new Set([...resetLists.matchAll(/DB_CONFIG\.TABS\.([A-Z0-9_]+)/g)].map(match => match[1]));
  const preservedKeys = new Set([
    'USERS', 'AUTH_CREDENTIALS', 'AUTH_SESSIONS', 'ROLE_PERMISSIONS',
    'SYSTEM_SETTINGS', 'AUDIT_LOGS', 'API_REQUEST_LEDGER'
  ]);
  const immutableKeys = new Set(['PROJECT_CALENDARS']);

  for (const key of configuredKeys) {
    const classifications = [resetKeys.has(key), preservedKeys.has(key), immutableKeys.has(key)].filter(Boolean).length;
    assert.equal(classifications, 1, key + ' must have exactly one explicit Start Fresh lifecycle classification');
  }
  for (const key of [...resetKeys, ...preservedKeys, ...immutableKeys]) {
    assert.ok(configuredKeys.includes(key), key + ' must exist in DB_CONFIG.TABS');
  }
  assert.equal(resetKeys.has('PROJECT_CALENDARS'), false,
    'immutable organization-level calendar definitions must survive project reset');
  assert.equal(resetKeys.has('API_REQUEST_LEDGER'), false,
    'target-instance idempotency history must be preserved and invalidated selectively');
});


test('database import sanitizes formula-like strings while preserving typed source values', () => {
  const helper = extractFunction('sanitizeImportedSheetRows_');
  const context = { Array, TypeError };
  vm.createContext(context);
  vm.runInContext(helper, context);
  const date = new Date('2026-12-08T00:00:00.000Z');
  const input = [
    ['=1+1', '+SUM(A1:A2)', '  -2', '@cmd', '\t=HYPERLINK("https://example.invalid")', 'plain text'],
    [42, -5, true, date, null]
  ];
  const result = context.sanitizeImportedSheetRows_(input);
  assert.deepEqual(Array.from(result[0]), [
    "'=1+1", "'+SUM(A1:A2)", "'  -2", "'@cmd",
    "'\t=HYPERLINK(\"https://example.invalid\")", 'plain text'
  ]);
  assert.equal(result[1][0], 42);
  assert.equal(result[1][1], -5);
  assert.equal(result[1][2], true);
  assert.equal(result[1][3], date);
  assert.equal(result[1][4], null);
  assert.equal(input[0][0], '=1+1', 'sanitization must not mutate the source snapshot');
});

test('database import sanitizes source rows before adding them to the replacement plan', () => {
  const fn = extractFunction('apiImportDatabaseFromGoogleSheet');
  const read = fn.indexOf("var rows = srcLast > 1 ? src.getRange(2, 1, srcLast - 1, srcCols).getValues() : [];");
  const sanitize = fn.indexOf('rows = sanitizeImportedSheetRows_(rows);');
  const plan = fn.indexOf('plan.push({ tab: tabName');
  assert.ok(read >= 0 && sanitize > read && plan > sanitize,
    'formula-like source text must be sanitized after reading and before the import plan is stored');
  assert.match(fn, /item\.dst\.getRange\(2, 1, item\.rows\.length, item\.cols\)\.setValues\(item\.rows\)/);
});


test('database import accepts standard Google Sheets IDs and full spreadsheet URLs', () => {
  const importer = extractFunction('apiImportDatabaseFromGoogleSheet');
  const spreadsheetId = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
  function runImport(input) {
    const openedIds = [];
    const context = {
      assertDatabaseTransferAdmin_: () => ({ authenticated: true, isAdmin: true }),
      SpreadsheetApp: {
        openById: id => {
          openedIds.push(id);
          return { getId: () => id };
        }
      },
      getMasterSpreadsheet_: () => ({ getId: () => 'different-target-spreadsheet-id' }),
      LockService: {
        getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} })
      },
      assertDatabaseImportCoverage_: () => { throw new Error('stop after source open'); }
    };
    vm.createContext(context);
    vm.runInContext(importer, context);
    assert.throws(() => context.apiImportDatabaseFromGoogleSheet(input), /stop after source open/);
    return openedIds;
  }

  assert.deepEqual(runImport(spreadsheetId), [spreadsheetId],
    'a valid raw spreadsheet ID must be extracted and opened');
  assert.deepEqual(runImport('https://docs.google.com/spreadsheets/d/' + spreadsheetId + '/edit#gid=0'), [spreadsheetId],
    'a valid Google Sheets URL must yield its spreadsheet ID');
});


test('database rollback restores captured columns but reports uncaptured concurrent columns for manual review', () => {
  const helper = extractFunction('restoreDatabaseSheetSnapshot_');
  const grid = [['ID', 'Value', 'Uncaptured'], ['P-NEW', 'New', 'manual concurrent value']];
  const formulas = [['', '', ''], ['', '', '']];
  let invalidated = null;
  const sheet = {
    getLastRow: () => grid.length,
    getLastColumn: () => 3,
    getMaxRows: () => 2,
    getRange: (row, col, rows, cols) => ({
      clearContent: () => {
        for (let r = row - 1; r < row - 1 + rows; r++) {
          for (let c = col - 1; c < col - 1 + cols; c++) {
            grid[r][c] = '';
            formulas[r][c] = '';
          }
        }
      },
      setValues: values => values.forEach((valuesRow, ri) =>
        valuesRow.forEach((value, ci) => { grid[row - 1 + ri][col - 1 + ci] = value; })),
      setFormula: formula => { formulas[row - 1][col - 1] = formula; }
    })
  };
  const context = { invalidateTableCache_: name => { invalidated = name; } };
  vm.createContext(context);
  vm.runInContext(helper, context);

  assert.throws(() => context.restoreDatabaseSheetSnapshot_({
    name: 'Projects', sheet, lastCol: 2,
    values: [['P-ORIGINAL', 'Original']],
    formulas: [['', '']]
  }), /additional columns were preserved for manual review/);
  assert.deepEqual(grid[1], ['P-ORIGINAL', 'Original', 'manual concurrent value'],
    'rollback must restore the captured range without overwriting uncaptured concurrent data');
  assert.equal(invalidated, 'Projects',
    'cache invalidation must still occur when rollback reports uncaptured columns');
});
