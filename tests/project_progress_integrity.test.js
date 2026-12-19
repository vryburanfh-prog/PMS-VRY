'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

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
  const create = loadFunction(code, 'apiCreateProject', {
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
  let patch = null, rollupCalls = 0, wbsPermissionCalls = 0;
  const before = { Project_ID: 'PRJ-1', Project_Name: 'Before', Progress_Method: 'Approved Task Weights' };
  const update = loadFunction(code, 'apiUpdateProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    assertPermission_: (moduleName) => {
      if (moduleName === 'WBS_Schedule') wbsPermissionCalls++;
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
    writeAuditLog_: () => {}
  });
  const result = update('PRJ-1', { Progress_Method: 'Quantity-Based Accomplishment' }, 'change method');
  assert.equal(result.success, true);
  assert.equal(patch.Progress_Method, 'Quantity-Based Accomplishment');
  assert.equal(wbsPermissionCalls, 1);
  assert.equal(rollupCalls, 1);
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
  const create = extractFunction(code, 'apiCreateProject');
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

test('Project Register UI removes direct progress inputs and preserves unknown legacy method values', () => {
  assert.doesNotMatch(html, /id="p-planned"|id="p-actual"/);
  assert.doesNotMatch(html, /Approved Task Weights/);
  assert.match(html, /Overall planned and actual progress are calculated from the approved WBS/);
  assert.match(html, /The stored method is not in the approved list/);
  assert.match(html, /if \(selectedProgressMethod\) payload\.Progress_Method = selectedProgressMethod/);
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
  const capture = loadFunction(code, 'apiCapturePmoSnapshot', {
    assertPrivilegedManagementRole_: () => ({}),
    assertPermission_: () => ({ userEmail: 'admin@example.test' }),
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
