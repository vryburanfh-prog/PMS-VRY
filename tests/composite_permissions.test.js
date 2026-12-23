'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ClientPresentation.gs'), 'utf8')].join('\n');
const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');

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

const normalizeRole = role => String(role || '').trim();
const isPrivileged = role => ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager'].includes(normalizeRole(role));
const truthy = value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase());
const modules = [
  'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure', 'Task', 'Dependencies', 'Gantt_Chart', 'Progress', 'Milestones',
  'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository', 'Weekly_Reports', 'Team_Workload', 'Approvals',
  'Procurement_Logistics', 'Financial_Monitoring', 'Excel_Import_Export', 'Users_Admin', 'Audit_Logs', 'Client_Presentation_Export'
];
const actions = ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'];

const ceiling = loadFunction(security, 'getRolePermissionCeiling_', {
  normalizeRoleName_: normalizeRole,
  isPrivilegedProjectRole_: isPrivileged
});

test('Client presentation export has a distinct, privileged-role ceiling', () => {
  const pm = ceiling('Project Manager', 'Client_Presentation_Export');
  assert.equal(pm.view, true);
  assert.equal(pm.export, true);
  assert.equal(pm.create, false);
  assert.equal(ceiling('Management', 'Client_Presentation_Export').view, false);
  assert.equal(ceiling('Project Team Member', 'Client_Presentation_Export').export, false);
});

test('Client presentation export remains denied until an explicit Role_Permissions grant exists', () => {
  const effective = loadFunction(security, 'getEffectiveRolePermissions_', {
    normalizeRoleName_: normalizeRole,
    isTruthySheetFlag_: truthy,
    getRolePermissionCeiling_: ceiling,
    SYSTEM_MODULES: modules,
    PERMISSION_ACTIONS_: actions
  });
  for (const role of ['Administrator', 'Project Manager']) {
    const absent = effective(role, []);
    assert.equal(absent.Client_Presentation_Export.view, false, role + ' must not inherit presentation view');
    assert.equal(absent.Client_Presentation_Export.export, false, role + ' must not inherit presentation export');
  }
  const granted = effective('Project Manager', [{
    Role_Name: 'Project Manager',
    Module_Name: 'Client_Presentation_Export',
    Can_View: true,
    Can_Export: true
  }]);
  assert.equal(granted.Client_Presentation_Export.view, true);
  assert.equal(granted.Client_Presentation_Export.export, true);
  const adminDenied = effective('Administrator', [{
    Role_Name: 'Administrator',
    Module_Name: 'Client_Presentation_Export',
    Can_View: false,
    Can_Export: false
  }]);
  assert.equal(adminDenied.Client_Presentation_Export.view, false);
  assert.equal(adminDenied.Client_Presentation_Export.export, false);
});

test('Administrator permission bypass does not bypass the explicit presentation export entitlement', () => {
  const ctx = {
    authenticated: true,
    isAdmin: true,
    permissions: { Client_Presentation_Export: { view: false, export: false } }
  };
  const assertPermission = loadFunction(security, 'assertPermission_', {
    getCurrentUserContext_: () => ctx,
    PERMISSION_ACTIONS_: actions,
    assertProjectAssignment_: () => true
  });
  assert.throws(() => assertPermission('Client_Presentation_Export', 'export', 'PRJ-1'), /Permission denied/);
  assert.equal(assertPermission('Projects', 'view', 'PRJ-1'), ctx);
});

test('composite source permission helper denies any missing source module view grant', () => {
  const check = loadFunction(code, 'assertCompositeSourcePermissions_', {});
  const ctx = { permissions: { Risks: { view: true }, Milestones: { view: true } } };
  assert.equal(check(ctx, ['Risks', 'Milestones']), true);
  assert.throws(() => check(ctx, ['Risks', 'Milestones', 'Permits']), /Permits/);
});

test('composite endpoints declare their source-module permission requirements', () => {
  const expectations = {
    apiGetProjectOverviewData: ['WBS_Schedule', 'Deliverables', 'Risks', 'Issues', 'Milestones', 'Weekly_Reports'],
    apiGetExecutiveDashboardData: ['Team_Workload', 'Progress', 'Weekly_Reports', 'WBS_Schedule'],
    apiGetAlertThresholdsData: ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics'],
    apiGetScheduleRiskData: ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits'],
    apiGetCrossModuleWorkData: ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits'],
    apiGetProjectReferenceNames: ['WBS_Schedule', 'Team_Workload'],
    apiGetEscalationsDataLocked_: ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits']
  };
  for (const [name, required] of Object.entries(expectations)) {
    const body = extractFunction(code, name);
    assert.match(body, /assertCompositeSourcePermissions_/);
    for (const moduleName of required) assert.ok(body.includes("'" + moduleName + "'"), name + ' must gate ' + moduleName);
  }
  const portfolio = extractFunction(code, 'apiGetPortfolioData');
  for (const moduleName of ['WBS_Schedule', 'Milestones', 'Risks', 'Issues', 'Deliverables']) {
    assert.ok(portfolio.includes("'" + moduleName + "'"), 'Portfolio must gate ' + moduleName);
  }
});

test('client presentation options and generation require explicit export permission and selected source grants', () => {
  const options = extractFunction(code, 'apiGetPresentationScopeOptions');
  const generation = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(options, /assertPermission_\('Client_Presentation_Export', 'view', pid\)/);
  assert.match(generation, /assertPermission_\('Client_Presentation_Export', 'export', pid\)/);
  assert.match(generation, /assertCompositeSourcePermissions_\(ctx, requiredPresentationModules\)/);
  assert.match(generation, /focusScope === 'OVERALL'[\s\S]*?requiredPresentationModules\.push\('WBS_Schedule', 'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues'\)/);
});

test('restricted financial and procurement dashboard values are not returned as zero', () => {
  const portfolio = extractFunction(code, 'apiGetPortfolioData');
  const executive = extractFunction(code, 'apiGetExecutiveDashboardData');
  assert.doesNotMatch(portfolio, /totalBudget|totalActualSpend|totalProcurementItems|delayedProcurementItems|canViewFinancial|canViewProcurement/);
  assert.match(executive, /Budget_Amount: canViewFinancial \? Number\(budget\.toFixed\(2\)\) : null/);
  assert.match(executive, /Procurement_Count: canViewProcurement \? pProc\.length : null/);
  assert.match(executive, /portfolioBudget: canViewFinancial \? Number\(portfolioBudget\.toFixed\(2\)\) : null/);
});


test('Alert Thresholds, Schedule Risk, Cross-Module Work and Escalations deny before restricted source reads', () => {
  const sourceGuard = loadFunction(code, 'assertCompositeSourcePermissions_', {});
  const cases = [
    {
      name: 'apiGetAlertThresholdsData',
      reader: 'safePhase14Rows_',
      resolver: 'resolvePhase14TabName_',
      missing: 'Team_Workload'
    },
    {
      name: 'apiGetScheduleRiskData',
      reader: 'safePhase15Rows_',
      resolver: 'resolvePhase15TabName_',
      missing: 'WBS_Schedule'
    },
    {
      name: 'apiGetCrossModuleWorkData',
      reader: 'safePhase11Records_',
      resolver: 'resolvePhase11TabName_',
      missing: 'WBS_Schedule'
    },
    {
      name: 'apiGetEscalationsDataLocked_',
      reader: 'readPhase18RowsSafe_',
      resolver: 'resolvePhase18TabName_',
      missing: 'WBS_Schedule'
    }
  ];
  for (const item of cases) {
    let reads = 0;
    const ctx = { permissions: { Projects: { view: true } }, assignedProjectIds: ['PRJ-1'] };
    const globals = {
      assertPrivilegedManagementRole_: () => true,
      assertPermission_: () => ctx,
      assertCompositeSourcePermissions_: sourceGuard,
      [item.reader]: () => { reads++; return []; },
      [item.resolver]: name => name
    };
    const endpoint = loadFunction(code, item.name, globals);
    assert.throws(() => endpoint('PRJ-1'), new RegExp(item.missing));
    assert.equal(reads, 0, item.name + ' must reject before reading restricted sources');
  }
});

test('Unified PMO Digest propagates a denied Alert Thresholds source permission', () => {
  const ctx = { userEmail: 'manager@example.invalid' };
  let scheduleCalled = false;
  const digest = loadFunction(code, 'apiBuildUnifiedPmoDigest', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ctx,
    apiGetExecutiveDashboardData: () => ({ summary: { visibleProjectsCount: 1 } }),
    apiGetAlertThresholdsData: () => { throw new Error('Permission denied: Financial_Monitoring.view'); },
    apiGetScheduleRiskData: () => { scheduleCalled = true; return { counts: {} }; }
  });
  assert.throws(() => digest('PRJ-1'), /Financial_Monitoring\.view/);
  assert.equal(scheduleCalled, false);
});

test('Snapshot metric calculation propagates denied source permission without producing metrics', () => {
  const metrics = loadFunction(code, 'computePhase19CurrentMetrics_', {
    apiGetExecutiveDashboardData: () => ({ summary: {}, projectRows: [{ Project_ID: 'PRJ-1', Budget_Amount: 0, Actual_Spend: 0 }] }),
    apiGetAlertThresholdsData: () => { throw new Error('Permission denied: Procurement_Logistics.view'); },
    apiGetScheduleRiskData: () => ({ counts: {} }),
    apiGetEscalationsData: () => ({ counts: {} })
  });
  assert.throws(() => metrics('PRJ-1'), /Procurement_Logistics\.view/);
});

test('Snapshot capture validates source metrics before creating or mutating the snapshot sheet', () => {
  let sheetCreated = false;
  const capture = loadFunction(code, 'apiCapturePmoSnapshotLocked_', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ userEmail: 'manager@example.invalid' }),
    assertPhase19PortfolioSnapshotScope_: () => {},
    computePhase19CurrentMetrics_: () => { throw new Error('Permission denied: Financial_Monitoring.view'); },
    ensurePhase19Sheet_: () => { sheetCreated = true; throw new Error('must not create sheet'); }
  });
  assert.throws(() => capture({ Project_ID: 'PRJ-1' }, 'PRJ-1'), /Financial_Monitoring\.view/);
  assert.equal(sheetCreated, false);
});


test('Escalations checks financial/procurement/workload permissions before reading stored escalation rows', () => {
  const sourceGuard = loadFunction(code, 'assertCompositeSourcePermissions_', {});
  let escalationReads = 0;
  const ctx = { permissions: {
    WBS_Schedule: { view: true }, Milestones: { view: true }, Deliverables: { view: true }, Permits: { view: true },
    Team_Workload: { view: true }, Financial_Monitoring: { view: false }, Procurement_Logistics: { view: true }
  } };
  const endpoint = loadFunction(code, 'apiGetEscalationsDataLocked_', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ctx,
    assertCompositeSourcePermissions_: sourceGuard,
    readPhase18RowsSafe_: () => { escalationReads++; return []; },
    safePhase11Records_: () => []
  });
  assert.throws(() => endpoint('PRJ-1'), /Financial_Monitoring/);
  assert.equal(escalationReads, 0);
});

test('Snapshot retrieval checks source metrics before reading saved snapshot rows', () => {
  let projectReads = 0, snapshotReads = 0;
  const endpoint = loadFunction(code, 'apiGetSnapshotsAndTemplatesData', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => ({ isGlobalViewer: true, assignedProjectIds: [] }),
    computePhase19CurrentMetrics_: () => { throw new Error('Permission denied: Financial_Monitoring.view'); },
    safePhase11Records_: () => { projectReads++; return []; },
    resolvePhase11TabName_: name => name,
    readPhase19RowsSafe_: () => { snapshotReads++; return []; }
  });
  assert.throws(() => endpoint('PRJ-1'), /Financial_Monitoring\.view/);
  assert.equal(projectReads, 0);
  assert.equal(snapshotReads, 0);
});

test('Portfolio and presentation UI render restricted states rather than false zero values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const formatter = loadFunction(html, 'formatPortfolioKpiValue_', {});
  assert.equal(formatter(null), '—');
  assert.equal(formatter(undefined), '—');
  assert.match(extractFunction(code, 'buildExecutiveReportText_'), /Restricted \(Financial_Monitoring\.view required\)/);
  assert.match(html, /Failed to load scope options:/);
  assert.match(html, /Error generating deck:/);
});


test('global viewers do not bypass source permissions, while fully authorized global viewers can proceed', () => {
  const sourceGuard = loadFunction(code, 'assertCompositeSourcePermissions_', {});
  let deniedReads = 0;
  const restrictedGlobal = { isGlobalViewer: true, permissions: {
    Team_Workload: { view: true },
    Financial_Monitoring: { view: false },
    Procurement_Logistics: { view: true }
  } };
  const denied = loadFunction(code, 'apiGetAlertThresholdsData', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => restrictedGlobal,
    assertCompositeSourcePermissions_: sourceGuard,
    safePhase14Rows_: () => { deniedReads++; return []; },
    resolvePhase14TabName_: name => name
  });
  assert.throws(() => denied(''), /Financial_Monitoring/);
  assert.equal(deniedReads, 0);

  let allowedReads = 0;
  const authorizedGlobal = { isGlobalViewer: true, assignedProjectIds: [], permissions: {
    Team_Workload: { view: true },
    Financial_Monitoring: { view: true },
    Procurement_Logistics: { view: true }
  } };
  const allowed = loadFunction(code, 'apiGetAlertThresholdsData', {
    assertPrivilegedManagementRole_: () => true,
    assertPermission_: () => authorizedGlobal,
    assertCompositeSourcePermissions_: sourceGuard,
    safePhase14Rows_: () => { allowedReads++; return []; },
    resolvePhase14TabName_: name => name
  });
  const result = allowed('');
  assert.equal(result.success, true);
  assert.equal(allowedReads, 4);
});


test('Project Overview approval summary honors Administrator bypass and explicit Approvals.view for other roles', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overview, /const canViewApprovals = ctx\.isAdmin === true \|\| Boolean\(ctx\.permissions && ctx\.permissions\.Approvals && ctx\.permissions\.Approvals\.view === true\)/);
  assert.match(overview, /const approvalSummary = canViewApprovals[\s\S]*?summarizeProjectApprovals_/);
  assert.match(overview, /approvals: approvalSummary/);
});

test('Overview and Gantt retain their primary-module permission gates while sharing WBS diagnostics', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  assert.match(overview, /assertPermission_\('Projects', 'view'/);
  assert.match(overview, /assertCompositeSourcePermissions_\(ctx, \[.*'WBS_Schedule'/);
  assert.match(overview, /validateTaskParentChain_/);
  assert.match(gantt, /assertPermission_\('Gantt_Chart', 'view'/);
  assert.match(gantt, /buildProjectWbsProgressProjection_/);
  assert.match(gantt, /progressIntegrity/);
});
