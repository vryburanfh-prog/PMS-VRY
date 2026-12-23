// WP-SI02 ancillary snapshot test harness updated.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8')].join('\n');
const database = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProgressMeasurement.gs'), 'utf8');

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
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  if (source === code && typeof sandbox.stripInternalSheetRowIndex_ !== 'function') {
    new vm.Script(extractFunction(code, 'stripInternalSheetRowIndex_')).runInContext(sandbox);
  }
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const normalize = loadFunction(database, 'normalizeProgressMethod_', {});
const validate = loadFunction(database, 'assertValidProgressMethod_', { normalizeProgressMethod_: normalize });
const noOverrides = loadFunction(code, 'assertNoProjectProgressOverrides_', {});

test('Approved Task Weights is a read alias for canonical Approved Activity Weights', () => {
  assert.equal(normalize('Approved Task Weights'), 'Approved Activity Weights');
  assert.equal(normalize('Approved Activity Weights'), 'Approved Activity Weights');
  assert.equal(normalize('Quantity-Based Accomplishment'), 'Quantity-Based Accomplishment');
  assert.equal(validate('Approved Task Weights'), 'Approved Activity Weights');
  assert.throws(() => validate('Unknown Weight Method'), /Unsupported Progress_Method/);
});

test('Project progress override validation enforces numeric 0-100 then rejects direct writes', () => {
  assert.equal(noOverrides({ Project_Name: 'New project' }, 'create'), undefined);
  for (const field of ['Overall_Planned_Progress', 'Overall_Actual_Progress']) {
    for (const value of [0, 25.5, 100]) {
      assert.throws(() => noOverrides({ [field]: value }, 'Project Register update'), /derived from the WBS and is read-only/);
    }
    for (const value of [-1, 101, 'not-a-number']) {
      assert.throws(() => noOverrides({ [field]: value }, 'Project Register update'), /numeric value between 0 and 100/);
    }
  }
});

test('Project create rejects direct progress values before ID generation or any write', () => {
  let idGeneration = 0, writes = 0;
  const create = loadFunction(code, 'apiCreateProjectLocked_', {
    assertPermission_: () => ({ user: { email: 'pm@example.invalid', userId: 'USR-1' }, role: 'Project Manager' }),
    assertNoProjectProgressOverrides_: noOverrides,
    generateNextId_: () => { idGeneration++; return 'PRJ-001'; },
    findRecordRowById_: () => null,
    insertRecord_: () => { writes++; }
  });
  assert.throws(() => create({ Project_Name: 'Test', Overall_Actual_Progress: 25 }), /read-only/);
  assert.throws(() => create({ Project_Name: 'Test', Overall_Planned_Progress: 101 }), /numeric value between 0 and 100/);
  assert.equal(idGeneration, 0);
  assert.equal(writes, 0);
});

test('Project Register update rejects direct progress values before looking up the project', () => {
  let projectReads = 0, writes = 0;
  const update = loadFunction(code, 'apiUpdateProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPermission_: () => ({ role: 'Project Manager' }),
    assertNoProjectProgressOverrides_: noOverrides,
    findRecordRowById_: () => { projectReads++; return { Project_ID: 'PRJ-1' }; },
    updateRecordById_: () => { writes++; }
  });
  assert.throws(() => update('PRJ-1', { Overall_Actual_Progress: 25 }), /read-only/);
  assert.throws(() => update('PRJ-1', { Overall_Planned_Progress: -1 }), /numeric value between 0 and 100/);
  assert.equal(projectReads, 0);
  assert.equal(writes, 0);
});

test('Project Register treats the Task/Activity label alias as the same method and preserves the stored label', () => {
  for (const [stored, submitted] of [
    ['Approved Activity Weights', 'Approved Task Weights'],
    ['Approved Task Weights', 'Approved Activity Weights']
  ]) {
    let patch = null, rollupCalls = 0;
    const before = { Project_ID: 'PRJ-1', Project_Name: 'Before', Progress_Method: stored };
    const update = loadFunction(code, 'apiUpdateProjectLocked_', {
      DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
      assertPermission_: (moduleName) => {
        if (moduleName === 'WBS_Schedule') throw new Error('No method change should be detected');
        return { role: 'Project Manager' };
      },
      assertNoProjectProgressOverrides_: noOverrides,
      normalizeProgressMethod_: normalize,
      assertValidProgressMethod_: validate,
      getNowTimestamp_: () => '2026-12-19T00:00:00Z',
      findRecordRowById_: () => before,
      updateRecordById_: (tab, idColumn, id, updates) => {
        patch = Object.assign({}, updates);
        return { previous: before, updated: Object.assign({}, before, updates) };
      },
      recalculateProjectProgressEngine_: () => { rollupCalls++; return {}; },
      writeAuditLog_: () => {}
    });
    const result = update('PRJ-1', { Project_Name: 'After', Progress_Method: submitted }, 'test');
    assert.equal(result.success, true);
    assert.equal(patch.Progress_Method, undefined);
    assert.equal(rollupCalls, 0);
  }
});

test('Project Register recalculates only when a genuinely different approved method is selected', () => {
  let patch = null, rollupCalls = 0, wbsPermissionCalls = 0, baselineCalls = 0, requestedAction = '';
  const before = { Project_ID: 'PRJ-1', Project_Name: 'Before', Progress_Method: 'Approved Task Weights' };
  const update = loadFunction(code, 'apiUpdateProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPermission_: (moduleName, action) => {
      if (moduleName === 'WBS_Schedule') { wbsPermissionCalls++; requestedAction = action; }
      return { role: 'Project Manager' };
    },
    assertNoProjectProgressOverrides_: noOverrides,
    normalizeProgressMethod_: normalize,
    assertValidProgressMethod_: validate,
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    findRecordRowById_: () => before,
    updateRecordById_: (tab, idColumn, id, updates) => {
      patch = Object.assign({}, updates);
      return { previous: before, updated: Object.assign({}, before, updates) };
    },
    recalculateProjectProgressEngine_: () => { rollupCalls++; return { overallActual: 12 }; },
    writeAuditLog_: () => {},
    apiCreateProjectBaselineLocked_: (id, name, remarks) => { baselineCalls++; return { success: true, baseline: { Baseline_ID: 'BL-001', Baseline_Name: name } }; }
  });
  const result = update('PRJ-1', { Progress_Method: 'Quantity-Based Accomplishment' }, 'change method');
  assert.equal(result.success, true);
  assert.equal(patch.Progress_Method, 'Quantity-Based Accomplishment');
  assert.equal(wbsPermissionCalls, 1);
  assert.equal(requestedAction, 'approve');
  assert.equal(rollupCalls, 1);
  assert.equal(baselineCalls, 1);
  assert.equal(result.baselineCapture.success, true);
  assert.equal(result.baselineCapture.baseline.Baseline_ID, 'BL-001');
});

test('Explicit weighted recalculation accepts the legacy alias without rewriting the stored label', () => {
  let writes = 0, rollups = 0;
  const before = { Project_ID: 'PRJ-1', Progress_Method: 'Approved Activity Weights' };
  const recalc = loadFunction(code, 'apiRecalculateWeightedProgressLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPermission_: () => ({ role: 'Project Manager' }),
    normalizeProgressMethod_: normalize,
    assertValidProgressMethod_: validate,
    findRecordRowById_: () => before,
    updateRecordById_: () => { writes++; },
    recalculateProjectProgressEngine_: () => { rollups++; return { overallActual: 10 }; },
    captureWeightedRecalculationBaselineIfChanged_: () => ({ required: true, success: true, baseline: { Baseline_ID: 'BL-REC' } }),
    writeAuditLog_: () => {},
    getNowTimestamp_: () => '2026-12-19T00:00:00Z'
  });
  const result = recalc('PRJ-1', 'Approved Task Weights');
  assert.equal(result.success, true);
  assert.equal(writes, 0);
  assert.equal(rollups, 1);
});

test('Project Register read projection canonicalizes the alias without mutating stored records', () => {
  const stored = { Project_ID: 'PRJ-1', Progress_Method: 'Approved Task Weights', Is_Archived: 'FALSE' };
  const read = loadFunction(code, 'apiGetProjectRegisterData', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPageAccess_: () => ({ isAdmin: true, assignedProjectIds: [] }),
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    getTableRecords_: () => [stored],
    normalizeProgressMethod_: normalize
  });
  const result = read({});
  assert.equal(result.projects[0].Progress_Method, 'Approved Activity Weights');
  assert.equal(stored.Progress_Method, 'Approved Task Weights');
});

test('Project create/update/recalculation and read APIs use canonical method normalization', () => {
  const create = extractFunction(code, 'apiCreateProjectLocked_');
  const update = extractFunction(code, 'apiUpdateProjectLocked_');
  const recalc = extractFunction(code, 'apiRecalculateWeightedProgressLocked_');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  const report = extractFunction(code, 'apiGetProjectModuleReportData');
  const engine = extractFunction(database, 'recalculateProjectProgressEngine_');
  assert.match(create, /const requestedProgressMethod = assertValidProgressMethod_\(payload\.Progress_Method\)/);
  assert.match(create, /assertPermission_\('WBS_Schedule', 'edit', null\)/);
  assert.match(create, /Progress_Method: requestedProgressMethod/);
  assert.match(update, /normalizeProgressMethod_\(previousMethodRaw\)/);
  assert.match(recalc, /normalizeProgressMethod_\(previousMethodRaw\)/);
  assert.match(overview, /Progress_Method: normalizeProgressMethod_\(project\.Progress_Method\)/);
  assert.match(gantt, /const progressMethod = normalizeProgressMethod_\(project\.Progress_Method\)/);
  assert.match(gantt, /Progress_Method: progressMethod/);
  assert.match(report, /method: normalizeProgressMethod_\(project\.Progress_Method\)/);
  assert.match(engine, /const method = normalizeProgressMethod_\(project\.Progress_Method\)/);
});

test('Project Register UI hides legacy progress-method controls and preserves server-owned progress policy', () => {
  assert.doesNotMatch(html, /id="p-planned"|id="p-actual"/);
  assert.doesNotMatch(html, /Approved Task Weights/);
  assert.doesNotMatch(html, /id="p-method"|id="p-method-note"/);
  assert.doesNotMatch(html, /Overall planned and actual progress are calculated from the approved WBS/);
  assert.doesNotMatch(html, /payload\.Progress_Method\s*=/);
  assert.match(html, /payload\.Rollup_Weight_Basis = document\.getElementById\('p-rollup-basis'\)\.value/);
  assert.match(html, /Progress_Method is intentionally omitted/);
  assert.match(html, /Determines how approved child weights combine into parent progress/);
  assert.match(html, /Project identity/);
  assert.match(html, /Ownership & location/);
  assert.match(html, /Commercial & schedule dates/);
  assert.match(html, /Progress & governance/);
  assert.match(html, /Description & notes/);
  assert.match(html, /<textarea id="p-desc"/);
  assert.match(html, /<textarea id="p-remarks"/);
  assert.match(html, /grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3/);
});


test('Blank Project Register method selection preserves an unknown historical value', () => {
  let patch = null, rollupCalls = 0;
  const before = { Project_ID: 'PRJ-1', Project_Name: 'Before', Progress_Method: 'Legacy Custom Weighting' };
  const update = loadFunction(code, 'apiUpdateProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPermission_: () => ({ role: 'Project Manager' }),
    assertNoProjectProgressOverrides_: noOverrides,
    normalizeProgressMethod_: normalize,
    assertValidProgressMethod_: validate,
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    findRecordRowById_: () => before,
    updateRecordById_: (tab, idColumn, id, updates) => {
      patch = Object.assign({}, updates);
      return { previous: before, updated: Object.assign({}, before, updates) };
    },
    recalculateProjectProgressEngine_: () => { rollupCalls++; return {}; },
    writeAuditLog_: () => {}
  });
  const result = update('PRJ-1', { Project_Name: 'After', Progress_Method: '' }, 'preserve legacy');
  assert.equal(result.success, true);
  assert.equal(patch.Progress_Method, undefined);
  assert.equal(rollupCalls, 0);
});


test('Gantt read API uses the shared WBS projection and returns orphan diagnostics', () => {
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  assert.match(gantt, /buildProjectWbsProgressProjection_\(project, mainWbs, subWbs, activities\)/);
  assert.match(gantt, /Effective_Actual_Progress/);
  assert.match(gantt, /Is_Orphan: Boolean\(orphan\)/);
  assert.match(gantt, /progressIntegrity/);
});


function loadSnapshotMetrics(execData) {
  return loadFunction(code, 'computePhase19CurrentMetrics_', {
    apiGetExecutiveDashboardData: () => execData,
    apiGetAlertThresholdsData: () => ({ alerts: [], counts: { high: 0 } }),
    apiGetScheduleRiskData: () => ({ items: [], counts: { overdue: 0 } }),
    apiGetEscalationsData: () => ({ escalations: [], counts: { open: 0 } })
  });
}

test('Project snapshot preserves legitimate zero budget and actual instead of substituting portfolio totals', () => {
  const compute = loadSnapshotMetrics({
    projectRows: [{ Project_ID: 'PRJ-ZERO', Budget_Amount: 0, Committed_Amount: 0, Committed_Available: true, Actual_Spend: 0 }],
    summary: { portfolioBudget: 900000, portfolioCommitted: 120000, committedAvailable: true, portfolioActual: 500000, portfolioVariance: 400000 }
  });
  const result = compute('PRJ-ZERO');
  assert.equal(result.totalBudget, 0);
  assert.equal(result.totalCommitted, 0);
  assert.equal(result.totalActual, 0);
  assert.equal(result.budgetVariance, 0);
});

test('Project snapshot uses the selected project values while portfolio scope uses portfolio summary', () => {
  const compute = loadSnapshotMetrics({
    projectRows: [{ Project_ID: 'PRJ-1', Budget_Amount: 120000, Committed_Amount: 35000, Committed_Available: true, Actual_Spend: 45000 }],
    summary: { portfolioBudget: 900000, portfolioCommitted: 120000, portfolioActual: 500000, portfolioVariance: 400000 }
  });
  const project = compute('PRJ-1');
  assert.equal(project.totalBudget, 120000);
  assert.equal(project.totalCommitted, 35000);
  assert.equal(project.totalActual, 45000);
  assert.equal(project.budgetVariance, 75000);

  const portfolio = compute('');
  assert.equal(portfolio.totalBudget, 900000);
  assert.equal(portfolio.totalCommitted, 120000);
  assert.equal(portfolio.totalActual, 500000);
  assert.equal(portfolio.budgetVariance, 400000);
});

test('Missing project row is distinct from a valid zero-value project and blocks snapshot capture', () => {
  const compute = loadSnapshotMetrics({
    projectRows: [],
    summary: { portfolioBudget: 900000, portfolioActual: 500000, portfolioVariance: 400000 }
  });
  assert.throws(() => compute('PRJ-MISSING'), /was not found in the authorized Executive Dashboard result/);

  let sheetCreated = false;
  const capture = loadFunction(code, 'apiCapturePmoSnapshotLocked_', {
    assertPrivilegedManagementRole_: () => ({}),
    assertPermission_: () => ({ userEmail: 'admin@example.test' }),
    assertPhase19PortfolioSnapshotScope_: () => {},
    computePhase19CurrentMetrics_: () => { throw new Error('selected Project_ID was not found'); },
    ensurePhase19Sheet_: () => { sheetCreated = true; throw new Error('must not create snapshot sheet'); }
  });
  assert.throws(() => capture({ Project_ID: 'PRJ-MISSING' }, ''), /selected Project_ID was not found/);
  assert.equal(sheetCreated, false);
});

test('Project snapshot calculator uses portfolio totals only for explicit portfolio scope', () => {
  const calculator = extractFunction(code, 'computePhase19CurrentMetrics_');
  assert.match(calculator, /if \(pid\) \{/);
  assert.match(calculator, /\} else \{/);
  assert.doesNotMatch(calculator, /budget === 0 && actual === 0/);
});


function loadExecutiveDashboardFixture(options = {}) {
  const reads = [];
  const ctx = {
    isGlobalViewer: true,
    isAdmin: false,
    assignedProjectIds: [],
    userEmail: 'viewer@example.test',
    permissions: {
      Financial_Monitoring: { view: options.canViewFinancial !== false },
      Procurement_Logistics: { view: true }
    }
  };
  const data = {
    Projects: options.projects || [
      { Project_ID: 'PRJ-1', Project_Name: 'Project One', Overall_Actual_Progress: 0 },
      { Project_ID: 'PRJ-2', Project_Name: 'Project Two', Overall_Actual_Progress: 0 }
    ],
    Team_Workload: [],
    Financial_Monitoring: options.financialRows || [],
    Procurement_Logistics: options.procurementRows || [],
    Progress_Logs: options.progressRows || [],
    Weekly_Reports: options.weeklyRows || [],
    Audit_Logs: []
  };
  const names = {
    projects: 'Projects', workload: 'Team_Workload', financials: 'Financial_Monitoring',
    procurement: 'Procurement_Logistics', progress: 'Progress_Logs', weekly: 'Weekly_Reports', audit: 'Audit_Logs'
  };
  const summarize = loadFunction(code, 'summarizePhase10CommittedAmounts_');
  const dashboard = loadFunction(code, 'apiGetExecutiveDashboardData', {
    assertPermission_: () => ctx,
    assertCompositeSourcePermissions_: () => {},
    DB_CONFIG: { TABS: { MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task' } },
    getTableRecords_: tab => tab === 'Module' ? (options.mainRows || []) : tab === 'Activity' ? (options.activityRows || []) : tab === 'Task' ? (options.taskRows || []) : [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    buildProjectWbsProgressProjection_: () => options.progressProjection || ({ rollupWeightBasis: 'LEGACY_COMPATIBILITY', mainWeightById: {}, subWeightById: {}, subProgressById: {}, activityWeightById: {}, activityProgressById: {}, orphanTasks: [] }),
    resolvePhase11TabName_: kind => names[kind],
    safePhase11Records_: name => { reads.push(name); return data[name] || []; },
    getPhase10StorageContract_: () => ({ headers: options.financialHeaders || ['Financial_ID', 'Project_ID', 'Committed_Amount'] }),
    summarizePhase10CommittedAmounts_: summarize,
    buildExecutiveReportText_: () => 'report'
  });
  return { result: dashboard(options.projectId || ''), reads };
}

test('Financial committed aggregation uses canonical or approved legacy Financial headers only', () => {
  const summarize = loadFunction(code, 'summarizePhase10CommittedAmounts_');
  const canonical = summarize([{ Committed_Amount: 0 }, { Committed_Amount: 25.5 }], ['Financial_ID', 'Committed_Amount']);
  assert.equal(canonical.available, true);
  assert.equal(canonical.total, 25.5);

  const legacy = summarize([{ Committed_Cost: 40 }], ['Financial_Record_ID', 'Committed_Cost']);
  assert.equal(legacy.available, false);
  assert.equal(legacy.total, null);
  assert.equal(legacy.reason, 'FIELD_NOT_PRESENT');

  const missing = summarize([{ Committed_Amount: 40 }], ['Financial_ID', 'Project_ID']);
  assert.equal(missing.available, false);
  assert.equal(missing.total, null);
  assert.equal(missing.reason, 'FIELD_NOT_PRESENT');

  const conflict = summarize([{ Committed_Amount: 40, _phase10AliasConflicts: [{ canonical: 'Committed_Amount', legacy: 'Committed_Cost' }] }], ['Committed_Amount', 'Committed_Cost']);
  assert.equal(conflict.available, false);
  assert.equal(conflict.total, null);
  assert.equal(conflict.reason, 'ALIAS_CONFLICT');

  const blank = summarize([{ Committed_Amount: '' }], ['Committed_Amount']);
  assert.equal(blank.available, false);
  assert.equal(blank.reason, 'MISSING_VALUE');

  const negative = summarize([{ Committed_Amount: -1 }], ['Committed_Amount']);
  assert.equal(negative.available, false);
  assert.equal(negative.reason, 'NEGATIVE_VALUE');

  const invalid = summarize([{ Committed_Amount: 'not-a-number' }], ['Committed_Amount']);
  assert.equal(invalid.available, false);
  assert.equal(invalid.reason, 'NON_NUMERIC_VALUE');
});

test('Executive current progress remains WBS-derived while submitted logs and reports contribute counts only', () => {
  const fixture = loadExecutiveDashboardFixture({
    progressRows: [{ Project_ID: 'PRJ-1', Reported_Progress_Pct: 99 }],
    weeklyRows: [{ Project_ID: 'PRJ-1', Overall_Actual_Progress: 88, Overall_Planned_Progress: 95 }],
    mainRows: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'M1', WBS_Weight: 100 }],
    activityRows: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', WBS_Weight: 100, Planned_Progress: 60 }],
    progressProjection: {
      rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT', mainWeightById: { M1: 100 },
      subWeightById: { A1: 100 }, subProgressById: { A1: 42.5 },
      activityWeightById: {}, activityProgressById: {}, orphanTasks: []
    }
  });
  const project = fixture.result.projectRows.find(row => row.Project_ID === 'PRJ-1');
  assert.equal(project.Progress_Logs_Count, 1);
  assert.equal(project.Weekly_Reports_Count, 1);
  assert.equal(project.Latest_Progress, 42.5);
  assert.equal(project.Planned_Progress, 60);
  assert.notEqual(project.Latest_Progress, 99);
  assert.notEqual(project.Latest_Progress, 88);
});

test('Executive project rows and portfolio summary expose committed amounts from Financial_Monitoring only', () => {
  const fixture = loadExecutiveDashboardFixture({
    financialHeaders: ['Financial_ID', 'Project_ID', 'Committed_Amount'],
    financialRows: [
      { Project_ID: 'PRJ-1', Budget_Amount: 100, Committed_Amount: 25, Actual_Spend: 10 },
      { Project_ID: 'PRJ-2', Budget_Amount: 200, Committed_Amount: 40, Actual_Spend: 20 }
    ],
    procurementRows: [{ Project_ID: 'PRJ-1', Committed_Amount: 999999 }]
  });
  assert.equal(fixture.result.projectRows[0].Committed_Amount, 25);
  assert.equal(fixture.result.projectRows[1].Committed_Amount, 40);
  assert.equal(fixture.result.summary.portfolioCommitted, 65);
  assert.equal(fixture.result.summary.committedAvailable, true);
  assert.equal(fixture.result.moduleVisibility.committed, true);
});

test('Executive committed summary distinguishes missing headers and conflicting aliases from zero', () => {
  const missing = loadExecutiveDashboardFixture({
    financialHeaders: ['Financial_ID', 'Project_ID', 'Budget_Amount', 'Actual_Spend'],
    financialRows: [{ Project_ID: 'PRJ-1', Budget_Amount: 100, Committed_Amount: 0, Actual_Spend: 10 }]
  });
  assert.equal(missing.result.projectRows[0].Committed_Amount, null);
  assert.equal(missing.result.projectRows[0].Committed_Available, false);
  assert.equal(missing.result.summary.portfolioCommitted, null);
  assert.equal(missing.result.summary.committedAvailable, false);

  const conflict = loadExecutiveDashboardFixture({
    financialHeaders: ['Financial_ID', 'Project_ID', 'Committed_Amount', 'Committed_Cost'],
    financialRows: [{ Project_ID: 'PRJ-1', Committed_Amount: 25, Committed_Cost: 30,
      _phase10AliasConflicts: [{ canonical: 'Committed_Amount', legacy: 'Committed_Cost' }] }]
  });
  assert.equal(conflict.result.projectRows[0].Committed_Amount, null);
  assert.equal(conflict.result.summary.portfolioCommitted, null);
  assert.equal(conflict.result.summary.committedUnavailableReason, 'ALIAS_CONFLICT');
});

test('Executive committed values remain unavailable and Financial_Monitoring is not read without view permission', () => {
  const fixture = loadExecutiveDashboardFixture({ canViewFinancial: false, financialRows: [{ Project_ID: 'PRJ-1', Committed_Amount: 99 }] });
  assert.equal(fixture.result.projectRows[0].Committed_Amount, null);
  assert.equal(fixture.result.summary.portfolioCommitted, null);
  assert.equal(fixture.result.summary.committedUnavailableReason, 'PERMISSION_DENIED');
  assert.equal(fixture.reads.includes('Financial_Monitoring'), false);
});

test('PMO snapshot preserves unavailable committed values and reports them as unavailable in templates', () => {
  const compute = loadSnapshotMetrics({
    projectRows: [{ Project_ID: 'PRJ-1', Budget_Amount: 100, Committed_Amount: null, Committed_Available: false, Actual_Spend: 50 }],
    summary: { portfolioBudget: 100, portfolioCommitted: null, committedAvailable: false, portfolioActual: 50, portfolioVariance: 50 }
  });
  assert.equal(compute('PRJ-1').totalCommitted, null);
  assert.equal(compute('').totalCommitted, null);

  const template = loadFunction(html, 'buildPhase19TemplateText_');
  const text = template('financial', { totalBudget: 100, totalCommitted: null, totalActual: 50, budgetVariance: 50 }, 'PRJ-1');
  assert.match(text, /Committed Spend:\s+Unavailable/);
  const zeroText = template('financial', { totalBudget: 100, totalCommitted: 0, totalActual: 50, budgetVariance: 50 }, 'PRJ-1');
  assert.match(zeroText, /Committed Spend:\s+0\.00/);
  const report = loadFunction(code, 'buildExecutiveReportText_')([
    { Project_ID: 'PRJ-1', Project_Name: 'Project One', Status: 'Active', Budget_Amount: 100,
      Committed_Amount: null, Committed_Available: false, Actual_Spend: 50, Variance_Amount: 50,
      Burn_Pct: 50, Procurement_Count: 0, Progress_Logs_Count: 0, Weekly_Reports_Count: 0, Overallocated_Resources: 0 }
  ], null, []);
  assert.match(report, /Portfolio Committed: Unavailable/);
  assert.match(html, /Current Committed/);
  assert.match(html, /const committedDisplay = sum\.totalCommitted === null/);
  assert.match(html, /s\.Total_Committed === null/);
});

test('Core Apps Script source parses after Financial committed aggregation changes', () => {
  assert.doesNotThrow(() => new vm.Script(code, { filename: 'Code.gs' }));
});


test('Snapshot capture persists unavailable committed value as blank/null, not zero', () => {
  let appended = null;
  const headers = ['Snapshot_ID', 'Project_ID', 'Label', 'Captured_By', 'Captured_At', 'Total_Budget',
    'Total_Committed', 'Total_Actual', 'Budget_Variance', 'Open_Escalations', 'Overdue_Items', 'High_Alerts', 'Notes', 'Request_Key'];
  const sheet = {
    getLastColumn: () => headers.length,
    getLastRow: () => 2,
    getRange: () => ({ getValues: () => [headers] }),
    appendRow: row => { appended = row; }
  };
  const capture = loadFunction(code, 'apiCapturePmoSnapshotLocked_', {
    assertPrivilegedManagementRole_: () => ({}),
    assertPermission_: () => ({ userEmail: 'admin@example.test' }),
    assertPhase19PortfolioSnapshotScope_: () => {},
    computePhase19CurrentMetrics_: () => ({
      totalBudget: 100, totalCommitted: null, totalActual: 50, budgetVariance: 50,
      openEscalations: 0, overdueItems: 0, highAlerts: 0
    }),
    ensurePhase19Sheet_: () => sheet,
    PHASE19_HEADERS_: headers,
    resolvePhase19TabName_: () => 'PMO_Snapshots',
    assertAncillarySheetHeaders_: () => true,
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    Utilities: { formatDate: () => '2026-12-19 10:00' },
    writeAuditLog_: () => {},
    apiGetSnapshotsAndTemplatesData: () => ({ success: true })
  });
  capture({ Project_ID: 'PRJ-1', Label: 'No committed field' }, '');
  assert.ok(Array.isArray(appended));
  assert.equal(appended[headers.indexOf('Total_Committed')], null);
});


test('Project-scoped Financial API shares committed availability rules with Executive aggregation', () => {
  function loadFinancialApi(headers, committedValue) {
    const ctx = { permissions: { Financial_Monitoring: { view: true }, Procurement_Logistics: { view: true } } };
    const financialRows = [{ Project_ID: 'PRJ-1', Budget_Amount: 100, Committed_Amount: committedValue, Actual_Spend: 50 }];
    const summarize = loadFunction(code, 'summarizePhase10CommittedAmounts_');
    return loadFunction(code, 'apiGetProcurementFinancialData', {
      DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS' } },
      withPhase10MutationLock_: fn => fn(),
      assertPermission_: () => ctx,
      resolvePhase10TabName_: kind => kind === 'financials' ? 'Financial_Monitoring' : 'Procurement_Logistics',
      safeGetRecordsBySheetName_: name => name === 'Financial_Monitoring' ? financialRows : [],
      getPhase10WriteCompatibility_: kind => ({ availableHeaders: kind === 'financials' ? headers : [], canWrite: true, unsupportedFields: [] }),
      summarizePhase10CommittedAmounts_: summarize,
      summarizePhase10ProcurementStatus_: () => ({ openShipmentsCount: 0, unclassifiedDeliveryStatusCount: 0, delayedLogisticsCount: 0 }),
      getTableRecords_: () => [],
      buildPhase10SchemaDiagnostics_: () => ({ aliasConflictCount: 0, identityConflictCount: 0, duplicateIdentityCount: 0 }),
    })( 'PRJ-1');
  }

  const missing = loadFinancialApi(['Financial_ID', 'Project_ID', 'Budget_Amount', 'Actual_Spend'], 0);
  assert.equal(missing.summary.totalCommitted, null);
  assert.equal(missing.summary.committedAvailable, false);
  assert.equal(missing.financialItems[0].Committed_Amount, null);

  const available = loadFinancialApi(['Financial_ID', 'Project_ID', 'Committed_Amount'], 0);
  assert.equal(available.summary.totalCommitted, 0);
  assert.equal(available.summary.committedAvailable, true);
  assert.equal(available.financialItems[0].Committed_Amount, 0);
});


test('Project creation serializes ID generation and Project/assignment/audit writes with the shared script mutation lock', () => {
  let held = false;
  const events = [];
  const lock = {
    hasLock: () => held,
    waitLock: timeout => { events.push('wait:' + timeout); held = true; },
    releaseLock: () => { events.push('release'); held = false; }
  };
  const withLock = loadFunction(code, 'withWbsExecutionMutationLock_', {
    LockService: { getScriptLock: () => lock }
  });
  const create = loadFunction(code, 'apiCreateProject', {
    withWbsExecutionMutationLock_: withLock,
    apiCreateProjectLocked_: payload => {
      assert.equal(held, true, 'Project writes must execute while the script lock is held');
      events.push('create:' + payload.Project_Name);
      return { success: true, project: { Project_Name: payload.Project_Name } };
    }
  });

  const result = create({ Project_Name: 'Concurrent creation test' });
  assert.deepEqual(result, { success: true, project: { Project_Name: 'Concurrent creation test' } });
  assert.deepEqual(events, ['wait:30000', 'create:Concurrent creation test', 'release']);
  assert.equal(held, false);

  // The shared helper must preserve an already-held script lock for nested workflows.
  held = true;
  events.length = 0;
  create({ Project_Name: 'Nested creation test' });
  assert.deepEqual(events, ['create:Nested creation test']);
  assert.equal(held, true);
});


test('Project progress summary indexes active Activities by parent Module before roll-up', () => {
  const summary = extractFunction(progressMeasurement, 'calculateProjectProgressSummaryFromProjection_');
  assert.match(summary, /const activitiesByParentModuleId = Object\.create\(null\)/);
  assert.match(summary, /activitiesByParentModuleId\[parentModuleId\]\.push\(activity\)/);
  assert.match(summary, /const childActivities = activitiesByParentModuleId\[mainId\] \|\| \[\]/);
  assert.doesNotMatch(summary, /const childActivities = activities\.filter\(/);
});
