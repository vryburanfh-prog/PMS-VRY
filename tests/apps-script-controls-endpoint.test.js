'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { calculateCpm } = require('../src/project-controls');
const { calculateRelationshipCpm } = require('../src/relationship-cpm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const indexSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const presentationSource = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, name + ' must exist in Code.gs');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function: ' + name);
}


function extractObjectDeclaration(sourceText, name) {
  const marker = 'const ' + name + ' =';
  const declarationStart = sourceText.indexOf(marker);
  assert.notEqual(declarationStart, -1, name + ' must be declared');
  const open = sourceText.indexOf('{', declarationStart);
  assert.notEqual(open, -1, name + ' must have an object literal');
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = open; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return vm.runInNewContext('(' + sourceText.slice(open, i + 1) + ')');
      }
    }
  }
  throw new Error('Unterminated object declaration: ' + name);
}

test('server-side registry configuration matches every UI registry and canonical database tab', () => {
  const config = extractObjectDeclaration(source, 'CONTROLS_REGISTRY_CONFIG');
  const uiSchemas = extractObjectDeclaration(indexSource, 'REGISTRY_SCHEMAS');
  const expected = {
    Milestones: { idCol: 'Milestone_ID', module: 'Milestones', tab: 'Milestones', prefix: 'MIL', pad: 4 },
    Deliverables: { idCol: 'Deliverable_ID', module: 'Deliverables', tab: 'Deliverables', prefix: 'DEL', pad: 4 },
    Permits: { idCol: 'Permit_ID', module: 'Permits', tab: 'Permits', prefix: 'PER', pad: 4 },
    Risks: { idCol: 'Risk_ID', module: 'Risks', tab: 'Risks', prefix: 'RSK', pad: 4 },
    Issues: { idCol: 'Issue_ID', module: 'Issues', tab: 'Issues', prefix: 'ISS', pad: 4 },
    Repository: { idCol: 'Repository_ID', module: 'Repository', tab: 'Repository_Links', prefix: 'REP', pad: 4 },
    Approvals: { idCol: 'Approval_ID', module: 'Approvals', tab: 'Approvals', prefix: 'APR', pad: 4 }
  };
  assert.deepEqual(JSON.parse(JSON.stringify(config)), expected);
  assert.deepEqual(Object.keys(config).sort(), Object.keys(uiSchemas).sort());

  const reads = [];
  const context = {
    CONTROLS_REGISTRY_CONFIG: config,
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS' } },
    assertPermission_: () => ({ isAdmin: false, permissions: { Repository: { view: true } } }),
    assertUniqueVisibleRowIds_: () => {},
    getTableRecords_: tab => { reads.push(tab); return []; }
  };
  const getRegistry = vm.runInNewContext('(' + extractFunction('apiGetProjectControlRegistry') + ')', context);
  getRegistry('P-1', 'Repository');
  assert.deepEqual(reads, ['Repository_Links']);

  let savedArgs = null;
  let locked = false;
  const saveContext = {
    CONTROLS_REGISTRY_CONFIG: config,
    LockService: {
      getScriptLock: () => ({
        hasLock: () => locked,
        waitLock: () => { locked = true; },
        releaseLock: () => { locked = false; }
      })
    },
    assertPermission_: () => ({ email: 'owner@example.test' }),
    assertExecutionProjectActive_: () => {},
    findRecordRowById_: () => null,
    saveRecordAndAuditUnderLock_: (...args) => { savedArgs = args; return 'REP-0001'; }
  };
  const saveRegistry = vm.runInNewContext('(' + extractFunction('apiSaveProjectControlRecord') + ')', saveContext);
  saveRegistry('P-1', 'Repository', { Repository_Name: 'Project folder', Repository_URL: 'https://example.test/folder' });
  assert.equal(savedArgs[0], 'Repository_Links');
  assert.equal(savedArgs[1], 'Repository_ID');
  assert.equal(savedArgs[5], 'REP');
  assert.equal(savedArgs[6], 4);
});

function runPortfolioData(options) {
  const opts = options || {};
  const fn = extractFunction('apiGetPortfolioData');
  const tabs = {
    PROJECTS: 'Projects', PROJECT_ASSIGNMENTS: 'Assignments', MILESTONES: 'Milestones',
    RISKS: 'Risks', ISSUES: 'Issues', DELIVERABLES: 'Deliverables', PERMITS: 'Permits',
    APPROVALS: 'Approvals', TEAM_WORKLOAD: 'Workload', PROCUREMENT: 'Procurement', FINANCIAL: 'Financial'
  };
  const ctx = opts.context || {
    isAdmin: false, isGlobalViewer: true, assignedProjectIds: [],
    role: 'Viewer', permissions: {}
  };
  const context = {
    DB_CONFIG: { TABS: tabs },
    assertUniqueProjectIdsForRollup_: () => true,
    assertUniqueFinancialIdsForRollup_: () => true,
    assertUniqueWorkloadAssignmentIds_: vm.runInNewContext('(' + extractFunction('assertUniqueWorkloadAssignmentIds_') + ')'),
    isActiveTeamWorkloadAssignment_: vm.runInNewContext('(' + extractFunction('isActiveTeamWorkloadAssignment_') + ')'),
    assertPermission_: () => ctx,
    isPrivilegedProjectRole_: () => false,
    getTableRecords_: tab => (opts.datasets || {})[tab] || [],
    Utilities: { formatDate: () => '2026-12-02' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    getConsistentProjectCurrency_: projects => {
      if (!Array.isArray(projects) || !projects.length) return null;
      const currencies = projects.map(project => String(project && project.Currency || '').trim().toUpperCase());
      if (currencies.some(currency => !currency)) return null;
      const unique = Array.from(new Set(currencies));
      return unique.length === 1 ? unique[0] : null;
    },
    sumNullableNonNegativeField_: (rows, field) => {
      if (!Array.isArray(rows) || !rows.length) return null;
      let total = 0;
      for (const row of rows) {
        const amount = Number(row && row[field]);
        if (row[field] == null || String(row[field]).trim() === '' || !Number.isFinite(amount) || amount < 0) return null;
        total += amount;
      }
      return Number.isFinite(total) ? total : null;
    }
  };
  return vm.runInNewContext('(' + fn + ')', context)(opts.filters || {});
}

function runProjectControlsEndpoint(options) {
  const opts = options || {};
  const fn = extractFunction('apiGetProjectControlsInputs');
  const reads = [];
  const tabs = {
    PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', DEPENDENCIES: 'Dependencies',
    BASELINES: 'Baselines', MILESTONES: 'Milestones', RISKS: 'Risks',
    ISSUES: 'Issues', FINANCIAL: 'Financial', QUALITY_ACCEPTANCE: 'Quality_Acceptance'
  };
  const datasets = opts.datasets || {};
  const context = {
    DB_CONFIG: { TABS: tabs },
    assertPermission_: function (moduleName, action, projectId) {
      if (opts.denyProject) throw new Error('Permission denied');
      assert.equal(moduleName, 'Projects');
      assert.equal(action, 'view');
      assert.equal(projectId, opts.expectedProjectId || 'P-1');
      return opts.context || { isAdmin: false, permissions: {} };
    },
    findRecordRowById_: function (tab, key, id) {
      assert.equal(tab, 'Projects');
      assert.equal(key, 'Project_ID');
      return (datasets.Projects || []).find(row => String(row.Project_ID) === String(id)) || null;
    },
    isTruthySheetFlag_: function (value) {
      return value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase());
    },
    getTableRecords_: function (tab) { reads.push(tab); return datasets[tab] || []; },
    getMasterSpreadsheet_: function () { return { getSheetByName: function (name) { return Object.prototype.hasOwnProperty.call(datasets, name) ? {} : null; } }; },
    Utilities: { formatDate: () => '2026-11-25' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' }
  };
  context.buildAppsScriptCpmSummary_ = vm.runInNewContext(
    '(' + extractFunction('buildAppsScriptCpmSummary_') + ')',
    { isTruthySheetFlag_: context.isTruthySheetFlag_ }
  );
  context.buildAppsScriptBaselineSummary_ = vm.runInNewContext(
    '(' + extractFunction('buildAppsScriptBaselineSummary_') + ')',
    { isTruthySheetFlag_: context.isTruthySheetFlag_ }
  );
  return { result: vm.runInNewContext('(' + fn + ')', context)(opts.projectId || 'P-1'), reads };
}

function runProcurementFinancialData(options) {
  const opts = options || {};
  const datasets = opts.datasets || {};
  const ctx = opts.context || {
    permissions: {
      Procurement_Logistics: { view: true, create: false, edit: false, delete: false },
      Financial_Monitoring: { view: true, create: false, edit: false, delete: false }
    }
  };
  const nullableNumber = value => {
    if (value == null || String(value).trim() === '') return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
  };
  const sumField = (rows, field) => {
    if (!Array.isArray(rows) || !rows.length) return null;
    let total = 0;
    for (const row of rows) {
      const amount = nullableNumber(row && row[field]);
      if (amount === null) return null;
      total += amount;
      if (!Number.isFinite(total)) return null;
    }
    return total;
  };
  const context = {
    assertUniqueProcurementIdsForRollup_: () => true,
    assertUniqueFinancialIdsForRollup_: () => true,
    DB_CONFIG: { TABS: { MAIN_WBS: 'MainWbs' } },
    assertPermission_: (moduleName, action, projectId) => {
      assert.equal(action, 'view');
      assert.equal(projectId, opts.projectId || 'P-1');
      assert.ok(ctx.permissions[moduleName] && ctx.permissions[moduleName].view);
      return ctx;
    },
    resolvePhase10TabName_: kind => kind === 'procurement' ? 'Procurement' : 'Financial',
    safeGetRecordsBySheetName_: tab => datasets[tab] || [],
    nullableNonNegativeNumber_: nullableNumber,
    sumNullableNonNegativeField_: sumField,
    getConsistentProjectCurrency_: projects => {
      if (!Array.isArray(projects) || !projects.length) return null;
      const currencies = projects.map(project => String(project && project.Currency || '').trim().toUpperCase());
      if (currencies.some(currency => !currency)) return null;
      const unique = Array.from(new Set(currencies));
      return unique.length === 1 ? unique[0] : null;
    }
  };
  return vm.runInNewContext('(' + extractFunction('apiGetProcurementFinancialData') + ')', context)(opts.projectId || 'P-1');
}

function runExecutiveDashboardData(options) {
  const opts = options || {};
  const datasets = opts.datasets || {};
  const ctx = opts.context || {
    isGlobalViewer: true, isAdmin: false, assignedProjectIds: [], userEmail: '',
    permissions: { Financial_Monitoring: { view: true }, Procurement_Logistics: { view: true } }
  };
  const nullableNumber = value => {
    if (value == null || String(value).trim() === '') return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
  };
  const sumField = (rows, field) => {
    if (!Array.isArray(rows) || !rows.length) return null;
    let total = 0;
    for (const row of rows) {
      const amount = nullableNumber(row && row[field]);
      if (amount === null) return null;
      total += amount;
      if (!Number.isFinite(total)) return null;
    }
    return total;
  };
  const context = {
    assertUniqueProjectIdsForRollup_: () => true,
    assertUniqueFinancialIdsForRollup_: () => true,
    assertUniqueWorkloadAssignmentIds_: vm.runInNewContext('(' + extractFunction('assertUniqueWorkloadAssignmentIds_') + ')'),
    isActiveTeamWorkloadAssignment_: vm.runInNewContext('(' + extractFunction('isActiveTeamWorkloadAssignment_') + ')'),
    assertPermission_: () => ctx,
    resolvePhase11TabName_: kind => ({
      projects: 'Projects', workload: 'Workload', financials: 'Financial',
      procurement: 'Procurement', progress: 'Progress', weekly: 'Weekly', audit: 'Audit'
    })[kind],
    safePhase11Records_: tab => datasets[tab] || [],
    nullableNonNegativeNumber_: nullableNumber,
    sumNullableNonNegativeField_: sumField,
    getConsistentProjectCurrency_: projects => {
      if (!Array.isArray(projects) || !projects.length) return null;
      const currencies = projects.map(project => String(project && project.Currency || '').trim().toUpperCase());
      if (currencies.some(currency => !currency)) return null;
      const unique = Array.from(new Set(currencies));
      return unique.length === 1 ? unique[0] : null;
    }
  };
  context.buildExecutiveReportText_ = vm.runInNewContext(
    '(' + extractFunction('buildExecutiveReportText_') + ')', context
  );
  return vm.runInNewContext('(' + extractFunction('apiGetExecutiveDashboardData') + ')', context)(opts.projectId || '');
}

test('new baseline snapshots preserve the exact assigned calendar version or explicit unassigned state', () => {
  const fn = extractFunction('buildProjectBaselineSnapshotUnderLock_');
  assert.match(fn, /schemaVersion:\s*3/);
  assert.match(fn, /getProjectCalendarForProject_\(pid\)/);
  assert.match(fn, /status:\s*assignedCalendar \? 'assigned' : 'unassigned'/);
  assert.match(fn, /calendarId:\s*assignedCalendar \? calendarState\.calendar\.calendarId : null/);
  assert.match(fn, /version:\s*assignedCalendar \? calendarState\.calendar\.version : null/);
  assert.match(fn, /assignmentVersion:/);
  assert.match(fn, /definitionHash:/);
  assert.match(fn, /applied:\s*assignedCalendar/);
  assert.match(fn, /Assigned project calendar is unavailable/);
});

test('accepted-quantity progress method requires Quality Management permission', () => {
  const fn = extractFunction('apiRecalculateWeightedProgress');
  assert.match(fn, /Accepted Quantity-Based Accomplishment/);
  assert.match(fn, /assertPermission_\('Quality_Management', 'view', pid\)/);
});

test('project-controls endpoint is syntactically valid and read-only', () => {
  const fn = extractFunction('apiGetProjectControlsInputs');
  assert.doesNotThrow(() => new Function(fn));
  assert.match(fn, /assertPermission_\('Projects', 'view', pid\)/);
  assert.doesNotMatch(fn, /insertRecord_|updateRecordById_|deleteRecordById_|writeAuditLog_/);
});

test('project-controls endpoint independently gates every module dataset', () => {
  const fn = extractFunction('apiGetProjectControlsInputs');
  for (const moduleName of ['WBS_Schedule', 'Milestones', 'Risks', 'Issues', 'Financial_Monitoring', 'Quality_Management']) {
    assert.ok(fn.includes("canView('" + moduleName + "')"), 'missing permission gate: ' + moduleName);
  }
  for (const tabName of ['MAIN_WBS', 'SUB_WBS', 'ACTIVITIES', 'DEPENDENCIES', 'BASELINES', 'MILESTONES', 'RISKS', 'ISSUES', 'FINANCIAL', 'QUALITY_ACCEPTANCE']) {
    assert.ok(fn.includes('DB_CONFIG.TABS.' + tabName), 'missing scoped dataset: ' + tabName);
  }
  assert.match(fn, /String\(row\.Project_ID \|\| ''\)\.trim\(\) === pid/);
  assert.match(fn, /if \(!permitted\) return null/);
  assert.match(fn, /key !== '_rowIndex'/);
});



test('runtime: project endpoint scopes every returned dataset and strips internal row metadata', () => {
  const rows = { Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha', Progress_Method: 'Quantity-Based Accomplishment', Is_Archived: false }] };
  for (const tab of ['MainWbs','SubWbs','Activities','Dependencies','Baselines','Milestones','Risks','Issues','Financial','Quality_Acceptance']) {
    rows[tab] = [
      { Project_ID: 'P-1', Record_ID: tab + '-1', Is_Archived: false, _rowIndex: 9 },
      { Project_ID: 'P-2', Record_ID: tab + '-2', Is_Archived: false, _rowIndex: 10 }
    ];
  }
  const { result } = runProjectControlsEndpoint({ datasets: rows, context: { isAdmin: true, permissions: {} } });
  assert.equal(result.success, true);
  assert.equal(result.project.Progress_Method, 'Quantity-Based Accomplishment');
  for (const key of ['mainWbs','subWbs','activities','dependencies','baselines','milestones','risks','issues','financialItems','qualityAcceptances']) {
    assert.equal(result[key].length, 1, key + ' must be project scoped');
    assert.equal(result[key][0]._rowIndex, undefined);
  }
});

test('runtime: denied module permissions return null without reading that module', () => {
  const rows = { Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha' }], Activities: [{ Project_ID: 'P-1' }] };
  const { result, reads } = runProjectControlsEndpoint({ datasets: rows, context: { isAdmin: false, permissions: { WBS_Schedule: { view: true } } } });
  assert.equal(JSON.stringify(result.access), JSON.stringify({ schedule: true, milestones: false, risks: false, issues: false, financialMonitoring: false, qualityManagement: false }));
  assert.equal(result.activities.length, 1);
  assert.equal(result.mainWbs.length, 0);
  assert.equal(result.subWbs.length, 0);
  for (const key of ['milestones','risks','issues','financialItems','qualityAcceptances']) assert.equal(result[key], null);
  assert.ok(reads.includes('MainWbs') && reads.includes('SubWbs'));
  assert.ok(!reads.includes('Milestones') && !reads.includes('Risks') && !reads.includes('Issues') && !reads.includes('Financial') && !reads.includes('Quality_Acceptance'));
});

test('runtime: archived rows and archived projects are excluded', () => {
  const rows = {
    Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha', Is_Archived: false }],
    MainWbs: [{ Project_ID: 'P-1', Is_Archived: false }, { Project_ID: 'P-1', Is_Archived: true }],
    SubWbs: [{ Project_ID: 'P-1', Is_Archived: false }, { Project_ID: 'P-1', Is_Archived: true }],
    Activities: [{ Project_ID: 'P-1', Is_Archived: false }, { Project_ID: 'P-1', Is_Archived: true }],
    Milestones: [{ Project_ID: 'P-1', Is_Archived: true }]
  };
  const { result } = runProjectControlsEndpoint({ datasets: rows, context: { isAdmin: true, permissions: {} } });
  assert.equal(result.mainWbs.length, 1);
  assert.equal(result.subWbs.length, 1);
  assert.equal(result.activities.length, 1);
  assert.equal(result.milestones.length, 0);
  assert.throws(() => runProjectControlsEndpoint({
    datasets: { Projects: [{ Project_ID: 'P-1', Is_Archived: true }] },
    context: { isAdmin: true, permissions: {} }
  }), /Project not found or archived/);
});

test('runtime: rejects blank IDs and stops before any module reads when project access is denied', () => {
  assert.throws(() => runProjectControlsEndpoint({ projectId: '   ' }), /Project_ID is required/);
  const rows = { Projects: [{ Project_ID: 'P-1', Is_Archived: false }] };
  assert.throws(() => runProjectControlsEndpoint({ datasets: rows, denyProject: true }), /Permission denied/);
});

test('portfolio API withholds schedule progress fields and KPIs without WBS permission', () => {
  const result = runPortfolioData({
    datasets: { Projects: [{
      Project_ID: 'P-1', Project_Name: 'Alpha',
      Overall_Planned_Progress: 70, Overall_Actual_Progress: 55
    }] },
    context: { isAdmin: false, isGlobalViewer: true, assignedProjectIds: [], role: 'Viewer', permissions: {} }
  });
  assert.equal(Object.prototype.hasOwnProperty.call(result.projects[0], 'Overall_Planned_Progress'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(result.projects[0], 'Overall_Actual_Progress'), false);
  assert.equal(result.kpis.projectsAhead, null);
  assert.equal(result.kpis.projectsBehind, null);
  assert.equal(result.kpis.avgPortfolioProgress, null);
});

test('portfolio progress rollups require complete values across all visible projects', () => {
  const context = {
    isAdmin: false, isGlobalViewer: true, assignedProjectIds: [], role: 'Viewer',
    permissions: { WBS_Schedule: { view: true } }
  };
  const incomplete = runPortfolioData({
    context,
    datasets: { Projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: 30, Overall_Actual_Progress: 20 },
      { Project_ID: 'P-2', Overall_Planned_Progress: 70, Overall_Actual_Progress: '' }
    ] }
  });
  assert.equal(incomplete.kpis.projectsAhead, null);
  assert.equal(incomplete.kpis.projectsBehind, null);
  assert.equal(incomplete.kpis.avgPortfolioProgress, null);

  const complete = runPortfolioData({
    context,
    datasets: { Projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: 30, Overall_Actual_Progress: 20 },
      { Project_ID: 'P-2', Overall_Planned_Progress: 70, Overall_Actual_Progress: 80 }
    ] }
  });
  assert.equal(complete.kpis.projectsAhead, 1);
  assert.equal(complete.kpis.projectsBehind, 1);
  assert.equal(complete.kpis.avgPortfolioProgress, 50);

  const invalid = runPortfolioData({
    context,
    datasets: { Projects: [
      { Project_ID: 'P-1', Overall_Planned_Progress: '70%', Overall_Actual_Progress: 101 }
    ] }
  });
  assert.equal(invalid.kpis.projectsAhead, null);
  assert.equal(invalid.kpis.projectsBehind, null);
  assert.equal(invalid.kpis.avgPortfolioProgress, null);
});

test('legacy portfolio milestone KPI validates forecast dates and completed statuses', () => {
  const result = runPortfolioData({
    context: {
      isAdmin: false, isGlobalViewer: true, assignedProjectIds: [], role: 'Viewer',
      permissions: { Milestones: { view: true } }
    },
    datasets: {
      Projects: [{ Project_ID: 'P-1' }],
      Milestones: [
        { Project_ID: 'P-1', Milestone_Status: 'Complete', Forecast_Date: '2026-11-01' },
        { Project_ID: 'P-1', Milestone_Status: 'Closed', Forecast_Date: '2026-11-01' },
        { Project_ID: 'P-1', Milestone_Status: 'In Progress', Target_Date: '2026-11-20' },
        { Project_ID: 'P-1', Milestone_Status: 'In Progress', Forecast_Date: '2026-02-31' }
      ]
    }
  });
  assert.equal(result.kpis.delayedMilestones, 1);
});

test('legacy portfolio endpoint gates schedule progress fields and KPIs by WBS permission', () => {
  const fn = extractFunction('apiGetPortfolioData');
  assert.match(fn, /canViewSchedule = canViewModule\('WBS_Schedule'\)/);
  assert.match(fn, /ctx\.isAdmin === true/);
  assert.match(fn, /ctx\.permissions\[moduleName\]\.view === true/);
  assert.match(fn, /if \(canViewSchedule\) \{[\s\S]*progressSum \+= actual/);
  assert.match(fn, /projects: ctx\.role === 'Client'[\s\S]*visibleProjects\.map\(sanitizeClientProjectSummary_\)/);
  assert.match(fn, /delete safeProject\.Overall_Planned_Progress/);
  assert.match(fn, /delete safeProject\.Overall_Actual_Progress/);
  assert.match(fn, /progressCount\+\+/);
  assert.match(fn, /progressCoverageComplete = canViewSchedule && progressCount === totalProjects/);
  assert.match(fn, /projectsAhead: progressCoverageComplete \? aheadCount : null/);
  assert.match(fn, /avgPortfolioProgress: avgPortfolioProgress/);
  assert.match(indexSource, /k\.avgPortfolioProgress == null \? '—'/);
  assert.match(indexSource, /k\.projectsAhead == null \|\| k\.projectsBehind == null \? '—'/);
  assert.match(indexSource, /formatOverviewProgress_\(p\.Overall_Actual_Progress, 1\)/);
  assert.match(indexSource, /formatOverviewProgress_\(p\.Overall_Planned_Progress, 1\)/);
});

test('portfolio controls endpoint derives projects from the authorized portfolio API', () => {
  const fn = extractFunction('apiGetPortfolioControlsSummary');
  assert.doesNotThrow(() => new Function(fn));
  assert.match(fn, /apiGetPortfolioData\(filters \|\| \{\}\)/);
  assert.match(fn, /ids\.has\(id\)/);
  assert.match(fn, /readScoped\(DB_CONFIG\.TABS\.RISKS, 'Risks'/);
  assert.match(fn, /readScoped\(DB_CONFIG\.TABS\.ISSUES, 'Issues'/);
  assert.match(fn, /readScoped\(DB_CONFIG\.TABS\.MILESTONES, 'Milestones'/);
  assert.match(fn, /readScoped\(DB_CONFIG\.TABS\.ACTIVITIES, 'WBS_Schedule'/);
  assert.match(fn, /readScoped\(DB_CONFIG\.TABS\.FINANCIAL, 'Financial_Monitoring'/);
  assert.doesNotMatch(fn, /insertRecord_|updateRecordById_|deleteRecordById_|writeAuditLog_/);
  assert.doesNotMatch(fn, /canViewRisks|canViewIssues/);
});

test('portfolio controls endpoint returns aggregate indicators, not source records', () => {
  const fn = extractFunction('apiGetPortfolioControlsSummary');
  for (const key of ['criticalRisks', 'openIssues', 'overdueMilestones', 'delayedActivities', 'projectsOverBudget', 'projectsOverCommitted']) {
    assert.ok(fn.includes(key), 'missing portfolio indicator: ' + key);
  }
  assert.match(fn, /return \{\s*success: true/);
  assert.match(fn, /availability:/);
  assert.match(fn, /schemaVersion: 1/);
  assert.match(fn, /endpoint: 'portfolio-controls-summary'/);
});

test('project-controls endpoint denies inaccessible projects before reading datasets', () => {
  const fn = extractFunction('apiGetProjectControlsInputs');
  const projectGate = fn.indexOf("assertPermission_('Projects', 'view', pid)");
  const firstRead = fn.indexOf('readRows(DB_CONFIG.TABS.');
  assert.ok(projectGate >= 0 && firstRead > projectGate);
  assert.match(fn, /Project not found or archived/);
});


test('portfolio dashboard renders and refreshes the project-controls watchlist', () => {
  assert.match(indexSource, /id="project-controls-kpi-grid"/);
  assert.match(indexSource, /id="project-controls-project-rows"/);
  assert.match(indexSource, /<th class="py-2 px-3">Baseline Drift<\/th>/);
  assert.match(indexSource, /project\.baselineDriftActivities/);
  assert.match(indexSource, /project\.unbaselinedActivities/);
  assert.match(indexSource, /Array\.isArray\(data\.projects\)/);
  assert.match(indexSource, /function renderProjectControlsKPIs\(data\)/);
  assert.match(indexSource, /\.apiGetPortfolioControlsSummary\(\{ includeArchived: includeArchived \}\)/);
  for (const label of ['High / Critical Risks', 'Open Issues', 'Overdue Milestones', 'Delayed Activities', 'Baseline-drifted Projects', 'Execution Nodes with Baseline Date Changes', 'Active Execution Nodes Missing from Baseline', 'Baseline-only Execution Nodes', 'Activity-only Baseline Date Changes', 'Activity-only Coverage Exceptions', 'Projects Over Budget', 'Projects Over-committed']) {
    assert.ok(indexSource.includes(label), 'missing watchlist KPI: ' + label);
  }
});


test('portfolio watchlist opens a permission-aware project controls drill-down', () => {
  assert.match(indexSource, /openProjectControlsDrilldown_\(/);
  assert.match(indexSource, /apiGetProjectControlsInputs\(pid\)/);
  assert.match(indexSource, /ensureProjectControlsDrilldown_/);
  assert.match(indexSource, /res\.access\.financialMonitoring/);
  assert.match(indexSource, /Restricted/);
  assert.match(indexSource, /Counts reflect records visible to your account/);
  assert.match(indexSource, /escapeHtmlSafe_\(project\.Project_Name/);
  assert.match(indexSource, /activeProjectControlsDrilldownId_ !== pid/);
  assert.match(indexSource, /activeProjectControlsDrilldownId_ = null/);
});

test('legacy portfolio KPI response hides module metrics without view permission', () => {
  assert.match(source, /const canViewModule = function \(moduleName\)/);
  assert.match(source, /const canViewMilestones = canViewModule\('Milestones'\)/);
  assert.match(source, /const canViewRisks = canViewModule\('Risks'\)/);
  assert.match(source, /const canViewIssues = canViewModule\('Issues'\)/);
  assert.match(source, /delayedMilestones: canViewMilestones \? delayedMilestones : null/);
  assert.match(source, /criticalRisks: canViewRisks \? criticalRisks : null/);
  assert.match(source, /openIssues: canViewIssues \? openIssues : null/);
  assert.match(indexSource, /k\.criticalRisks == null \? '—'/);
  assert.match(indexSource, /k\.openIssues == null \? '—'/);
});



function runPortfolioControlsSummary(options) {
  const opts = options || {};
  const fn = extractFunction('apiGetPortfolioControlsSummary');
  const reads = [];
  const tabs = {
    RISKS: 'Risks', ISSUES: 'Issues', MILESTONES: 'Milestones',
    ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', BASELINES: 'Baselines', FINANCIAL: 'Financial'
  };
  const context = {
    DB_CONFIG: { TABS: tabs },
    apiGetPortfolioData: function (filters) {
      assert.deepEqual(JSON.parse(JSON.stringify(filters)), opts.filters || {});
      return { context: opts.context || { isAdmin: false, permissions: {} }, projects: opts.projects || [] };
    },
    getTableRecords_: function (tab) { reads.push(tab); return (opts.datasets || {})[tab] || []; },
    isTruthySheetFlag_: function (value) {
      return value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase());
    },
    buildAppsScriptBaselineSummary_: vm.runInNewContext(
      '(' + extractFunction('buildAppsScriptBaselineSummary_') + ')',
      { isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase()) }
    ),
    Utilities: { formatDate: () => opts.today || '2026-11-25' },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    Date
  };
  return { result: vm.runInNewContext('(' + fn + ')', context)(opts.filters || {}), reads };
}

test('portfolio finance alerts treat missing or invalid amounts as unavailable, not zero', () => {
  const projects = [{ Project_ID: 'P-1', Project_Name: 'Alpha' }];
  const permissions = { Financial_Monitoring: { view: true } };
  const datasets = {
    Financial: [{ Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 50, Actual_Spend: '' }]
  };
  const { result } = runPortfolioControlsSummary({
    projects, datasets, context: { isAdmin: false, permissions }
  });
  assert.equal(result.projects[0].overBudget, null);
  assert.equal(result.projects[0].overCommitment, false);
  assert.ok(result.projects[0].alerts.some(alert => alert.code === 'FINANCIAL_DATA_INCOMPLETE'));
  assert.equal(result.projectsOverBudget, null);
  assert.equal(result.projectsOverCommitted, 0);
  assert.equal(result.totalActionableAlerts, 0);
});

test('portfolio finance alerts reject non-finite and negative amounts without fabricating totals', () => {
  for (const invalid of ['not-a-number', -1, '']) {
    const { result } = runPortfolioControlsSummary({
      projects: [{ Project_ID: 'P-1' }],
      datasets: { Financial: [{ Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 0, Actual_Spend: invalid }] },
      context: { isAdmin: false, permissions: { Financial_Monitoring: { view: true } } }
    });
    assert.equal(result.projects[0].overBudget, null);
    assert.ok(result.projects[0].alerts.some(alert => alert.code === 'FINANCIAL_DATA_INCOMPLETE'));
  }
});

test('portfolio watchlist renders escaped early-warning summaries and severity classes', () => {
  assert.match(indexSource, /Actionable Early Warnings/);
  assert.match(indexSource, /severityClasses = \{ critical:/);
  assert.match(indexSource, /escapeHtmlSafe_\(alert\.message/);
  assert.match(indexSource, /Early Warnings/);
});

test('runtime: portfolio summary only reads authorized modules and scopes rows to authorized portfolio projects', () => {
  const projects = [{ Project_ID: 'P-1', Project_Name: 'Alpha' }];
  const datasets = {
    Risks: [
      { Project_ID: 'P-1', Risk_Rating: '10 - High', Current_Status: 'Open' },
      { Project_ID: 'P-1', Risk_Rating: '15 - Critical', Current_Status: 'Closed' },
      { Project_ID: 'P-2', Risk_Rating: '15 - Critical', Current_Status: 'Open' }
    ],
    Issues: [{ Project_ID: 'P-1', Issue_Status: 'Open' }, { Project_ID: 'P-2', Issue_Status: 'Open' }],
    Milestones: [{ Project_ID: 'P-1', Milestone_Status: 'In Progress', Forecast_Date: '2026-11-24' }],
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1', Baseline_Start_Date: '2026-11-01', Baseline_Finish_Date: '2026-11-10', Status: 'In Progress', Forecast_Finish_Date: '2026-11-20' }],
    Baselines: [{ Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 1, Snapshot_JSON: JSON.stringify({ activities: [{ Activity_ID: 'A-1', Baseline_Start_Date: '2026-11-01', Baseline_Finish_Date: '2026-11-10' }] }) }],
    Financial: [{ Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 120, Actual_Spend: 110 }]
  };
  const permissions = Object.fromEntries(['Risks','Issues','Milestones','WBS_Schedule','Financial_Monitoring'].map(k => [k, { view: true }]));
  const { result, reads } = runPortfolioControlsSummary({ projects, datasets, context: { isAdmin: false, permissions }, filters: { includeArchived: false } });
  assert.deepEqual(reads, ['Risks','Issues','Milestones','Activities','SubActivities','Tasks','Baselines','Financial']);
  assert.equal(result.projectCount, 1);
  assert.equal(result.criticalRisks, 1);
  assert.equal(result.openIssues, 1);
  assert.equal(result.overdueMilestones, 1);
  assert.equal(result.delayedActivities, 1);
  assert.equal(result.baselineDriftActivities, 0);
  assert.equal(result.unbaselinedActivities, 0);
  assert.equal(result.snapshotOnlyActivities, 0);
  assert.equal(result.projectsWithBaselineDrift, 0);
  assert.equal(result.projectsOverBudget, 1);
  assert.equal(result.projectsOverCommitted, 1);
  assert.equal(result.projects[0].projectId, 'P-1');
  assert.deepEqual(JSON.parse(JSON.stringify(result.projects[0].alerts.map(alert => alert.code))), [
    'HIGH_CRITICAL_RISK', 'OPEN_ISSUES', 'OVERDUE_MILESTONE',
    'DELAYED_ACTIVITY', 'BUDGET_OVERRUN', 'OVER_COMMITMENT'
  ]);
  assert.equal(result.projects[0].alerts[0].id, 'P-1:HIGH_CRITICAL_RISK');
  assert.equal(result.totalActionableAlerts, 6);
  assert.equal(result.warningCounts.high, 4);
  assert.equal(result.warningCounts.medium, 2);
  assert.equal(result.warningCounts.info, 0);
  assert.equal(JSON.stringify(result).includes('Risk_Rating'), false);
  assert.equal(JSON.stringify(result).includes('Issue_Status'), false);
});

test('runtime: portfolio summary performs no source-tab reads for an empty authorized portfolio', () => {
  const { result, reads } = runPortfolioControlsSummary({ projects: [] });
  assert.equal(result.projectCount, 0);
  assert.equal(result.totalAlerts, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(result.warningCounts)), { critical: 0, high: 0, medium: 0, low: 0, info: 0 });
  assert.deepEqual(reads, []);
});

test('runtime: inaccessible modules are not read and their indicators remain unavailable', () => {
  const projects = [{ Project_ID: 'P-1', Project_Name: 'Alpha' }];
  const { result, reads } = runPortfolioControlsSummary({
    projects,
    context: { isAdmin: false, permissions: { Risks: { view: true } } },
    datasets: { Risks: [{ Project_ID: 'P-1', Risk_Rating: '15 - Critical', Current_Status: 'Open' }] }
  });
  assert.deepEqual(reads, ['Risks']);
  assert.equal(result.criticalRisks, 1);
  for (const key of ['openIssues','overdueMilestones','delayedActivities']) assert.equal(result[key], null);
  assert.equal(result.projects[0].availability.issues, false);
  assert.ok(result.projects[0].alerts.some(alert => alert.code === 'HIGH_CRITICAL_RISK'));
  assert.ok(result.projects[0].alerts.some(alert => alert.code === 'ISSUES_UNAVAILABLE'));
  assert.equal(result.totalActionableAlerts, 1);
  assert.equal(result.warningCounts.info, 4);
  assert.equal(result.projects[0].overBudget, null);
  assert.equal(result.projectsOverBudget, null);
});

test('runtime: archived records are excluded and financial aggregates remain null without finance rows', () => {
  const projects = [{ Project_ID: 'P-1', Project_Name: 'Alpha' }];
  const permissions = Object.fromEntries(['Risks','Issues','Milestones','WBS_Schedule','Financial_Monitoring'].map(k => [k, { view: true }]));
  const { result } = runPortfolioControlsSummary({
    projects, context: { isAdmin: false, permissions },
    datasets: {
      Risks: [{ Project_ID: 'P-1', Risk_Rating: '15 - Critical', Current_Status: 'Open', Is_Archived: true }],
      Baselines: [],
      Issues: [], Milestones: [], Activities: [], Financial: []
    }
  });
  assert.equal(result.criticalRisks, 0);
  assert.equal(result.openIssues, 0);
  assert.equal(result.overdueMilestones, 0);
  assert.equal(result.delayedActivities, 0);
  assert.equal(result.projects[0].overBudget, null);
  assert.equal(result.projectsOverBudget, null);
});


test('project controls drill-down renders derived progress, exception and financial indicators', () => {
  for (const indicator of [
    'projectProgress(res.project.Overall_Planned_Progress)',
    'projectProgress(res.project.Overall_Actual_Progress)',
    'overdue(executionRows, \'Forecast_Finish_Date\', \'Status\')',
    'overdue(milestoneRows, \'Forecast_Date\', \'Milestone_Status\')',
    'Open high / critical:',
    'Open: ',
    'Budget: ',
    'Committed: ',
    'Spent: ',
    'Currency not inferred',
    'matchedExecutionNodeCount',
    'missingExecutionNodeCount',
    'snapshotOnlyExecutionNodeCount',
    'changedExecutionNodeCount',
    'Execution nodes (Activities, Sub-Activities, Tasks)',
    'critical execution nodes',
    'Array.isArray(cpm.criticalNodeIds)',
    'rowsFor(\'subActivities\')',
    'rowsFor(\'tasks\')'
  ]) assert.ok(indexSource.includes(indicator), 'missing drill-down indicator: ' + indicator);
  assert.match(indexSource, /const highCritical = riskRows\.filter/);
  assert.match(indexSource, /const openIssues = issueRows\.filter/);
});


function runAppsScriptCpm(activities, dependencies, projectId) {
  const fn = extractFunction('buildAppsScriptCpmSummary_');
  const context = {
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase())
  };
  return vm.runInNewContext('(' + fn + ')', context)(activities, dependencies, projectId || 'P-1');
}


test('project drill-down labels critical path nodes by execution level and name', () => {
  assert.match(indexSource, /criticalNodeIds\.slice\(0, 8\)\.map/);
  assert.match(indexSource, /node\.nodeType/);
  assert.match(indexSource, /node\.nodeName/);
  assert.match(indexSource, /criticalNodeIds\.length > 8/);
});

test('Apps Script CPM calculates duration, float and critical activities', () => {
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 3 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 4 },
    { Project_ID: 'P-1', Activity_ID: 'C', Baseline_Duration: 2 }
  ];
  const result = runAppsScriptCpm(activities, [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 },
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'C', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 }
  ]);
  assert.equal(result.available, true);
  assert.equal(result.durationWorkingDays, 7);
  assert.equal(result.criticalActivityCount, 2);
  assert.deepEqual(Array.from(result.criticalActivityIds), ['A', 'B']);
  assert.equal(result.activities.find(row => row.activityId === 'C').totalFloat, 2);
});

test('Node and Apps Script CPM engines conform on normalized activity results', () => {
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 3 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 4 },
    { Project_ID: 'P-1', Activity_ID: 'C', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'D', Baseline_Duration: 1 },
    { Project_ID: 'P-1', Activity_ID: 'E', Baseline_Duration: 0 }
  ];
  const dependencies = [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 },
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'C', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 },
    { Project_ID: 'P-1', Predecessor_ID: 'B', Successor_ID: 'D', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 },
    { Project_ID: 'P-1', Predecessor_ID: 'C', Successor_ID: 'D', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 }
  ];
  const nodeInput = activities.map(activity => ({
    id: activity.Activity_ID,
    duration: activity.Baseline_Duration,
    predecessors: dependencies.filter(link => link.Successor_ID === activity.Activity_ID)
      .map(link => link.Predecessor_ID)
  }));
  const node = calculateCpm(nodeInput);
  const appsScript = runAppsScriptCpm(activities, dependencies);
  assert.equal(appsScript.durationWorkingDays, node.projectDuration);
  const nodeById = new Map(node.activities.map(row => [row.id, row]));
  for (const row of appsScript.activities) {
    const expected = nodeById.get(row.activityId);
    assert.ok(expected, 'Apps Script activity must exist in Node CPM output');
    assert.equal(row.earlyStart, expected.es, row.activityId + ' early start');
    assert.equal(row.earlyFinish, expected.ef, row.activityId + ' early finish');
    assert.equal(row.lateStart, expected.ls, row.activityId + ' late start');
    assert.equal(row.lateFinish, expected.lf, row.activityId + ' late finish');
    assert.equal(row.totalFloat, expected.totalFloat, row.activityId + ' total float');
    assert.equal(row.isCritical, expected.critical, row.activityId + ' critical membership');
  }
  assert.deepEqual(Array.from(appsScript.criticalActivityIds).sort(), node.criticalActivities.slice().sort());
});

test('inactive normalized dependencies are not reactivated by stale legacy predecessor fields', () => {
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 3, Predecessor_ID: 'A' }
  ];
  const result = runAppsScriptCpm(activities, [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
      Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'FALSE' }
  ]);
  assert.equal(result.available, true);
  assert.equal(result.durationWorkingDays, 3);
  assert.equal(result.activities.find(row => row.activityId === 'B').earlyStart, 0);
});

test('Node and Apps Script CPM engines produce identical normalized relationship results', () => {
  const fixtures = [
    {
      activities: [
        { id: 'A', duration: 4, predecessors: [] },
        { id: 'B', duration: 2, predecessors: [{ id: 'A', type: 'SS', lag: 1 }] },
        { id: 'C', duration: 3, predecessors: [{ id: 'B', type: 'FF', lag: 0 }] }
      ]
    },
    {
      activities: [
        { id: 'A', duration: 2, predecessors: [] },
        { id: 'B', duration: 3, predecessors: [{ id: 'A', type: 'FS', lag: -1 }] },
        { id: 'C', duration: 1, predecessors: [{ id: 'B', type: 'SF', lag: 2 }] }
      ]
    },
    {
      activities: [
        { id: 'A', duration: 3, predecessors: [] },
        { id: 'B', duration: 4, predecessors: [{ id: 'A', type: 'FF', lag: 2 }] },
        { id: 'C', duration: 2, predecessors: [{ id: 'A', type: 'SS', lag: 1 }, { id: 'B', type: 'FS', lag: 0 }] }
      ]
    }
  ];
  fixtures.forEach(fixture => {
    const node = calculateRelationshipCpm(fixture.activities);
    const rows = fixture.activities.map(item => ({
      Project_ID: 'P-1', Activity_ID: item.id, Baseline_Duration: item.duration
    }));
    const dependencies = fixture.activities.flatMap(item => item.predecessors.map(rel => ({
      Project_ID: 'P-1', Predecessor_ID: rel.id, Successor_ID: item.id,
      Dependency_Type: rel.type, Lag_Or_Lead_Days: rel.lag, Is_Active: 'TRUE'
    })));
    const apps = runAppsScriptCpm(rows, dependencies);
    const normalizedApps = apps.activities.map(item => ({
      id: item.activityId, es: item.earlyStart, ef: item.earlyFinish,
      ls: item.lateStart, lf: item.lateFinish, totalFloat: item.totalFloat,
      critical: item.isCritical
    })).sort((a, b) => a.id.localeCompare(b.id));
    const normalizedNode = node.activities.map(item => ({
      id: item.id, es: item.es, ef: item.ef, ls: item.ls, lf: item.lf,
      totalFloat: item.totalFloat, critical: item.critical
    })).sort((a, b) => a.id.localeCompare(b.id));
    assert.equal(apps.durationWorkingDays, node.projectDuration);
    assert.equal(JSON.stringify(normalizedApps), JSON.stringify(normalizedNode));
  });
});

test('Apps Script CPM rejects invalid links, cycles and incomplete durations', () => {
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 3 }
  ];
  assert.throws(() => runAppsScriptCpm(activities, [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'XX', Lag_Or_Lead_Days: 0 }
  ]), /must be FS, SS, FF, or SF/);
  assert.throws(() => runAppsScriptCpm(activities, [
    { Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 },
    { Project_ID: 'P-1', Predecessor_ID: 'B', Successor_ID: 'A', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 }
  ]), /cycle detected/);
  assert.throws(() => runAppsScriptCpm([
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: '' }
  ], []), /invalid Baseline_Duration/);
  assert.throws(() => runAppsScriptCpm([
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 1.5 }
  ], []), /invalid Baseline_Duration/);
});

test('project controls API exposes CPM only when schedule permission is granted', () => {
  const fn = extractFunction('apiGetProjectControlsInputs');
  assert.match(fn, /buildAppsScriptCpmSummary_\(activities, dependencies, pid\)/);
  assert.match(fn, /cpm: cpm/);
  assert.match(fn, /if \(scheduleAllowed\)/);
});

test('project drill-down displays a bounded CPM critical-path sequence', () => {
  assert.match(indexSource, /criticalNodeIds\.slice\(0, 8\)\.map/);
  assert.match(indexSource, /node\.nodeType/);
  assert.match(indexSource, /node\.nodeName/);
  assert.match(indexSource, /Critical path:/);
  assert.match(indexSource, /criticalNodeIds\.length > 8/);
});


function runAppsScriptBaseline(activities, baselines, projectId) {
  const fn = extractFunction('buildAppsScriptBaselineSummary_');
  const context = {
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase())
  };
  return vm.runInNewContext('(' + fn + ')', context)(activities, baselines, projectId || 'P-1');
}

test('baseline summary reports matching, missing and changed activity baselines', () => {
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-03' },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Start_Date: '2026-01-04', Baseline_Finish_Date: '2026-01-08' },
    { Project_ID: 'P-1', Activity_ID: 'C', Is_Archived: true }
  ];
  const baselines = [
    { Project_ID: 'P-1', Baseline_ID: 'BL-2', Revision_Number: 2, Approved_Date: '2026-01-10',
      Snapshot_JSON: JSON.stringify({ activities: [
        { Activity_ID: 'A', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-02' },
        { Activity_ID: 'B', Baseline_Start_Date: '2026-01-04', Baseline_Finish_Date: '2026-01-08' }
      ] }) },
    { Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 1,
      Snapshot_JSON: JSON.stringify({ activities: [] }) }
  ];
  const result = runAppsScriptBaseline(activities, baselines);
  assert.equal(result.available, true);
  assert.equal(result.baselineId, 'BL-2');
  assert.equal(result.matchedActivityCount, 2);
  assert.equal(result.missingActivityCount, 0);
  assert.equal(result.snapshotOnlyActivityCount, 0);
  assert.equal(result.changedBaselineStartCount, 0);
  assert.equal(result.changedBaselineFinishCount, 1);
});

test('baseline summary distinguishes missing, malformed and incomplete snapshots', () => {
  assert.equal(runAppsScriptBaseline([], []).available, false);
  assert.match(runAppsScriptBaseline([], [{ Project_ID: 'P-1', Snapshot_JSON: '{bad' }]).reason, /invalid/);
  assert.match(runAppsScriptBaseline([], [{ Project_ID: 'P-1', Snapshot_JSON: '{}' }]).reason, /activities array/);
});

test('project controls API includes baseline quality only behind schedule permission', () => {
  const fn = extractFunction('apiGetProjectControlsInputs');
  assert.match(fn, /buildAppsScriptBaselineSummary_\(activities, baselines, pid, subActivities \|\| \[\], tasks \|\| \[\]\)/);
  assert.match(fn, /subActivities: subActivities/);
  assert.match(fn, /tasks: tasks/);
  assert.match(fn, /baselineSummary: baselineSummary/);
  assert.match(fn, /if \(scheduleAllowed\)/);
  assert.match(indexSource, /Baseline quality:/);
});

test('baseline summary rejects duplicate and unidentified snapshot activities', () => {
  const duplicate = [{ Project_ID: 'P-1', Snapshot_JSON: JSON.stringify({ activities: [
    { Activity_ID: 'A' }, { Activity_ID: 'A' }
  ] }) }];
  const unidentified = [{ Project_ID: 'P-1', Snapshot_JSON: JSON.stringify({ activities: [{}] }) }];
  assert.match(runAppsScriptBaseline([], duplicate).reason, /duplicate Activity_ID/);
  assert.match(runAppsScriptBaseline([], unidentified).reason, /without Activity_ID/);
});

test('baseline summary counts snapshot-only activities', () => {
  const result = runAppsScriptBaseline([
    { Project_ID: 'P-1', Activity_ID: 'A' }
  ], [{ Project_ID: 'P-1', Snapshot_JSON: JSON.stringify({ activities: [
    { Activity_ID: 'A' }, { Activity_ID: 'REMOVED' }
  ] }) }]);
  assert.equal(result.matchedActivityCount, 1);
  assert.equal(result.snapshotOnlyActivityCount, 1);
});

test('portfolio baseline indicators count date drift, missing active rows and stale snapshot rows', () => {
  const permissions = { WBS_Schedule: { view: true } };
  const { result } = runPortfolioControlsSummary({
    projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha' }],
    context: { isAdmin: false, permissions },
    datasets: {
      Activities: [
        { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-05' },
        { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Start_Date: '2026-01-06', Baseline_Finish_Date: '2026-01-10' }
      ],
      SubActivities: [
        { Project_ID: 'P-1', Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-01', Baseline_Finish_Date: '2026-02-05' },
        { Project_ID: 'P-1', Sub_Activity_ID: 'SA-2', Baseline_Start_Date: '2026-02-06', Baseline_Finish_Date: '2026-02-10' }
      ],
      Tasks: [{ Project_ID: 'P-1', Task_ID: 'T-1', Baseline_Start_Date: '2026-03-01', Baseline_Finish_Date: '2026-03-03' }],
      Baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: JSON.stringify({
        activities: [
          { Activity_ID: 'A', Baseline_Start_Date: '2026-01-02', Baseline_Finish_Date: '2026-01-05' },
          { Activity_ID: 'REMOVED', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-02' }
        ],
        subActivities: [{ Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-02', Baseline_Finish_Date: '2026-02-05' }],
        tasks: []
      }) }]
    }
  });
  assert.equal(result.baselineDriftActivities, 1);
  assert.equal(result.unbaselinedActivities, 1);
  assert.equal(result.snapshotOnlyActivities, 1);
  assert.equal(result.baselineDriftExecutionNodes, 2);
  assert.equal(result.unbaselinedExecutionNodes, 3);
  assert.equal(result.snapshotOnlyExecutionNodes, 1);
  assert.equal(result.projectsWithBaselineDrift, 1);
  assert.equal(result.projects[0].baselineQualityAvailable, true);
});


test('portfolio baseline drift is reported when only a child execution node changes', () => {
  const { result } = runPortfolioControlsSummary({
    projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha' }],
    context: { isAdmin: false, permissions: { WBS_Schedule: { view: true } } },
    datasets: {
      Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-10' }],
      SubActivities: [{ Project_ID: 'P-1', Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-02', Baseline_Finish_Date: '2026-02-10' }],
      Tasks: [{ Project_ID: 'P-1', Task_ID: 'T-1', Baseline_Start_Date: '2026-03-01', Baseline_Finish_Date: '2026-03-05' }],
      Baselines: [{ Project_ID: 'P-1', Revision_Number: 1, Snapshot_JSON: JSON.stringify({
        activities: [{ Activity_ID: 'A-1', Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-10' }],
        subActivities: [{ Sub_Activity_ID: 'SA-1', Baseline_Start_Date: '2026-02-01', Baseline_Finish_Date: '2026-02-10' }],
        tasks: [{ Task_ID: 'T-1', Baseline_Start_Date: '2026-03-01', Baseline_Finish_Date: '2026-03-05' }]
      }) }]
    }
  });
  assert.equal(result.baselineDriftActivities, 0);
  assert.equal(result.baselineDriftExecutionNodes, 1);
  assert.equal(result.projectsWithBaselineDrift, 1);
  assert.ok(result.projects[0].alerts.some(alert => alert.code === 'BASELINE_DRIFT' && alert.metric === 'baselineDriftExecutionNodes'));
});

test('portfolio early warnings validate dates and recognize completed milestone statuses', () => {
  const projects = [{ Project_ID: 'P-1', Project_Name: 'Alpha' }];
  const permissions = Object.fromEntries(['Milestones', 'WBS_Schedule'].map(key => [key, { view: true }]));
  const datasets = {
    Milestones: [
      { Project_ID: 'P-1', Milestone_ID: 'M-COMPLETE', Milestone_Status: 'Complete', Forecast_Date: '2026-11-01' },
      { Project_ID: 'P-1', Milestone_ID: 'M-CLOSED', Milestone_Status: 'Closed', Forecast_Date: '2026-11-01' },
      { Project_ID: 'P-1', Milestone_ID: 'M-FALLBACK', Milestone_Status: 'In Progress', Target_Date: '2026-11-20' },
      { Project_ID: 'P-1', Milestone_ID: 'M-INVALID', Milestone_Status: 'In Progress', Forecast_Date: '2026-02-31' }
    ],
    Activities: [
      { Project_ID: 'P-1', Activity_ID: 'A-COMPLETE', Status: 'Completed', Forecast_Finish_Date: '2026-11-01' },
      { Project_ID: 'P-1', Activity_ID: 'A-INVALID', Status: 'In Progress', Forecast_Finish_Date: '2026-02-31' },
      { Project_ID: 'P-1', Activity_ID: 'A-LATE', Status: 'In Progress', Forecast_Finish_Date: '2026-11-20' }
    ],
    Baselines: []
  };
  const { result } = runPortfolioControlsSummary({
    projects, datasets, context: { isAdmin: false, permissions }, today: '2026-11-25'
  });
  assert.equal(result.overdueMilestones, 1);
  assert.equal(result.delayedActivities, 1);
  assert.equal(result.projects[0].alerts.filter(alert => alert.code === 'OVERDUE_MILESTONE').length, 1);
  assert.equal(result.projects[0].alerts.filter(alert => alert.code === 'DELAYED_ACTIVITY').length, 1);
});

test('portfolio baseline indicators remain unavailable when schedule permission is missing', () => {
  const { result, reads } = runPortfolioControlsSummary({
    projects: [{ Project_ID: 'P-1' }],
    context: { isAdmin: false, permissions: {} }
  });
  assert.deepEqual(reads, []);
  assert.equal(result.baselineDriftActivities, null);
  assert.equal(result.unbaselinedActivities, null);
  assert.equal(result.projectsWithBaselineDrift, null);
});


test('procurement financial API preserves valid zero and complete financial totals', () => {
  const result = runProcurementFinancialData({
    datasets: {
      Financial: [
        { Project_ID: 'P-1', Budget_Amount: 1000, Committed_Amount: 500, Actual_Spend: 300 },
        { Project_ID: 'P-1', Budget_Amount: 0, Committed_Amount: 0, Actual_Spend: 0 }
      ],
      Procurement: [
        { Project_ID: 'P-1', Total_Cost: 250 },
        { Project_ID: 'P-1', Total_Cost: '', Quantity: 2, Unit_Cost: 100 }
      ],
      MainWbs: []
    }
  });
  assert.equal(result.summary.totalBudget, 1000);
  assert.equal(result.summary.totalCommitted, 500);
  assert.equal(result.summary.totalActual, 300);
  assert.equal(result.summary.totalVariance, 700);
  assert.equal(result.summary.overallBurnPct, 30);
  assert.equal(result.summary.totalProcurementValue, 450);
  assert.equal(result.financialItems[1].Budget_Amount, 0);
  assert.equal(result.financialItems[1].Burn_Pct, null);
});

test('procurement financial API withholds totals when any source amount is incomplete', () => {
  const result = runProcurementFinancialData({
    datasets: {
      Financial: [
        { Project_ID: 'P-1', Budget_Amount: '', Committed_Amount: 200, Actual_Spend: 50 },
        { Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 100, Actual_Spend: 25 }
      ],
      MainWbs: []
    }
  });
  assert.equal(result.summary.totalBudget, null);
  assert.equal(result.summary.totalCommitted, 300);
  assert.equal(result.summary.totalActual, 75);
  assert.equal(result.summary.totalVariance, null);
  assert.equal(result.summary.overallBurnPct, null);
  assert.equal(result.financialItems[0].Budget_Amount, null);
  assert.equal(result.financialItems[0].Variance_Amount, null);
  assert.equal(result.financialItems[0].Burn_Pct, null);
});

test('procurement value rollup is unavailable when a source line cannot be measured', () => {
  const result = runProcurementFinancialData({
    datasets: {
      Financial: [],
      Procurement: [
        { Project_ID: 'P-1', Total_Cost: 100 },
        { Project_ID: 'P-1', Total_Cost: '', Quantity: '', Unit_Cost: 25 }
      ],
      MainWbs: []
    }
  });
  assert.equal(result.summary.totalProcurementValue, null);
});

test('procurement financial API reports no records and invalid amounts as unavailable', () => {
  const empty = runProcurementFinancialData({ datasets: { Financial: [], MainWbs: [] } });
  assert.equal(empty.summary.totalBudget, null);
  assert.equal(empty.summary.totalCommitted, null);
  assert.equal(empty.summary.totalActual, null);
  assert.equal(empty.summary.totalVariance, null);
  assert.equal(empty.summary.overallBurnPct, null);

  const invalid = runProcurementFinancialData({
    datasets: { Financial: [{ Project_ID: 'P-1', Budget_Amount: -1, Committed_Amount: 'bad', Actual_Spend: 5 }], MainWbs: [] }
  });
  assert.equal(invalid.summary.totalBudget, null);
  assert.equal(invalid.summary.totalCommitted, null);
  assert.equal(invalid.summary.totalActual, 5);
  assert.equal(invalid.financialItems[0].Budget_Amount, null);
  assert.equal(invalid.financialItems[0].Committed_Amount, null);
});

test('financial UI displays unavailable amounts instead of formatting them as zero', () => {
  assert.match(indexSource, /if \(val == null \|\| String\(val\)\.trim\(\) === ''\) return '—'/);
  assert.match(indexSource, /sum\.overallBurnPct == null \? '—'/);
  assert.match(indexSource, /f\.Burn_Pct == null \? '—'/);
});


test('executive portfolio financial totals remain unavailable when source rows are incomplete', () => {
  const result = runExecutiveDashboardData({
    datasets: {
      Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha', Currency: 'USD' }, { Project_ID: 'P-2', Project_Name: 'Beta', Currency: 'USD' }],
      Financial: [
        { Project_ID: 'P-1', Budget_Amount: '', Actual_Spend: 50 },
        { Project_ID: 'P-2', Budget_Amount: 200, Actual_Spend: 100 }
      ]
    }
  });
  assert.equal(result.projectRows[0].Budget_Amount, null);
  assert.equal(result.projectRows[1].Budget_Amount, 200);
  assert.equal(result.summary.portfolioBudget, null);
  assert.equal(result.summary.portfolioActual, 150);
  assert.equal(result.summary.portfolioVariance, null);
  assert.match(result.reportText, /Portfolio Budget vs\. Actual: Not available/);
  assert.match(result.reportText, /Budget \/ Actual \/ Variance: Not available/);
});

test('executive portfolio totals are unavailable across mixed project currencies', () => {
  const result = runExecutiveDashboardData({
    datasets: {
      Projects: [
        { Project_ID: 'P-1', Project_Name: 'Alpha', Currency: 'USD' },
        { Project_ID: 'P-2', Project_Name: 'Beta', Currency: 'PHP' }
      ],
      Financial: [
        { Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 80, Actual_Spend: 50 },
        { Project_ID: 'P-2', Budget_Amount: 200, Committed_Amount: 100, Actual_Spend: 150 }
      ]
    }
  });
  assert.equal(result.summary.portfolioCurrency, null);
  assert.equal(result.summary.portfolioBudget, null);
  assert.equal(result.summary.portfolioCommitted, null);
  assert.equal(result.summary.portfolioActual, null);
  assert.equal(result.summary.portfolioVariance, null);
  assert.equal(result.projectRows[0].Budget_Amount, 100);
  assert.equal(result.projectRows[1].Budget_Amount, 200);
});

test('executive portfolio financial totals preserve genuine zero and complete sums', () => {
  const result = runExecutiveDashboardData({
    datasets: {
      Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha', Currency: 'USD' }, { Project_ID: 'P-2', Project_Name: 'Beta', Currency: 'USD' }],
      Financial: [
        { Project_ID: 'P-1', Budget_Amount: 100, Actual_Spend: 50 },
        { Project_ID: 'P-2', Budget_Amount: 0, Actual_Spend: 0 }
      ]
    }
  });
  assert.equal(result.summary.portfolioBudget, 100);
  assert.equal(result.summary.portfolioActual, 50);
  assert.equal(result.summary.portfolioVariance, 50);
  assert.equal(result.projectRows[1].Budget_Amount, 0);
  assert.match(result.reportText, /Portfolio Budget vs\. Actual: 100\.00 \/ 50\.00/);
});

test('executive dashboard UI formats missing portfolio and project amounts as unavailable', () => {
  assert.ok(indexSource.includes('formatCurrencyNum(sum.portfolioBudget)'));
  assert.ok(indexSource.includes('formatCurrencyNum(sum.portfolioActual)'));
  assert.ok(indexSource.includes('formatCurrencyNum(r.Budget_Amount)'));
  assert.ok(indexSource.includes('formatCurrencyNum(r.Actual_Spend)'));
  assert.ok(indexSource.includes("pVar === null ? 'text-slate-600'"));
});


test('project reference names enforce each source module view permission before reading data', () => {
  const fn = extractFunction('apiGetProjectReferenceNames');
  const tabs = {
    PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs',
    ACTIVITIES: 'Activities', TEAM_WORKLOAD: 'Workload'
  };
  const datasets = {
    Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha' }],
    MainWbs: [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'Main' }],
    SubWbs: [{ Project_ID: 'P-1', Sub_WBS_ID: 'S-1', Task_Name: 'Sub' }],
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1', Activity_Name: 'Activity' }],
    Workload: [{ Assigned_Project_ID: 'P-1', Employee_ID: 'E-1', Employee_Name: 'Engineer' }]
  };
  function run(permissions) {
    const reads = [];
    const context = {
      DB_CONFIG: { TABS: tabs },
      getCurrentUserContext_: () => ({ authenticated: true, isAdmin: false, permissions }),
      assertProjectAssignment_: () => true,
      assertUniqueVisibleRowIds_: vm.runInNewContext('(' + extractFunction('assertUniqueVisibleRowIds_') + ')'),
      getTableRecords_: tab => { reads.push(tab); return datasets[tab] || []; },
      isTruthySheetFlag_: value => String(value).toUpperCase() === 'TRUE'
    };
    const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
    return { result, reads };
  }

  const restricted = run({});
  assert.equal(JSON.stringify(restricted.result), JSON.stringify({
    project: {}, mainWbs: {}, subWbs: {}, activities: {}, employees: {}
  }));
  assert.deepEqual(restricted.reads, [],
    'no source module should be read when the caller has no module view permissions');

  const scheduleOnly = run({ WBS_Schedule: { view: true } });
  assert.deepEqual(Object.keys(scheduleOnly.result.mainWbs), ['M-1']);
  assert.deepEqual(Object.keys(scheduleOnly.result.subWbs), ['S-1']);
  assert.deepEqual(Object.keys(scheduleOnly.result.activities), ['A-1']);
  assert.equal(JSON.stringify(scheduleOnly.result.project), '{}');
  assert.equal(JSON.stringify(scheduleOnly.result.employees), '{}');
  assert.deepEqual(scheduleOnly.reads.sort(), ['Activities', 'MainWbs', 'SubWbs']);

  const workloadOnly = run({ Team_Workload: { view: true } });
  assert.equal(JSON.stringify(workloadOnly.result.employees), JSON.stringify({ 'E-1': 'Engineer' }));
  assert.equal(JSON.stringify(workloadOnly.result.mainWbs), '{}');
  assert.deepEqual(workloadOnly.reads, ['Workload']);
});


test('progress reports do not read schedule, weekly-report, or project data without their module view permissions', () => {
  const fn = extractFunction('apiGetProgressAndWeeklyReports');
  const tabs = {
    PROGRESS_UPDATES: 'Progress', WEEKLY_REPORTS: 'Weekly',
    MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities',
    PROJECTS: 'Projects'
  };
  const datasets = {
    Progress: [{ Project_ID: 'P-1', Log_ID: 'L-1', Actual_Progress: 25 }],
    Weekly: [{ Project_ID: 'P-1', Report_ID: 'W-1' }],
    MainWbs: [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'Main' }],
    SubWbs: [{ Project_ID: 'P-1', Sub_WBS_ID: 'S-1', Task_Name: 'Sub' }],
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1', Activity_Name: 'Activity', Status: 'In Progress', Actual_Progress: 25 }],
    Projects: [{ Project_ID: 'P-1', Project_Name: 'Alpha' }]
  };
  function run(permissions) {
    const reads = [];
    const context = {
      DB_CONFIG: { TABS: tabs },
      assertPermission_: (moduleName, action, projectId) => {
        assert.equal(moduleName, 'Progress');
        assert.equal(action, 'view');
        assert.equal(projectId, 'P-1');
        return { isAdmin: false, role: 'Viewer', email: 'viewer@example.test', permissions };
      },
      getTableRecords_: tab => { reads.push(tab); return datasets[tab] || []; },
      findRecordRowById_: (tab, field, id) => {
        reads.push(tab + ':find');
        return (datasets[tab] || []).find(row => String(row[field]) === String(id)) || null;
      },
      normalizeRoleName_: role => role,
      nullableProgressPercent_: value => value == null || value === '' ? null : Number(value),
      nullableNonNegativeNumber_: value => value == null || value === '' ? null : Number(value)
    };
    return { result: vm.runInNewContext('(' + fn + ')', context)('P-1'), reads };
  }

  const progressOnly = run({ Progress: { view: true } });
  assert.deepEqual(progressOnly.reads, ['Progress']);
  assert.equal(progressOnly.result.logs.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(progressOnly.result.weeklyReports)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(progressOnly.result.mainWbs)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(progressOnly.result.subWbs)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(progressOnly.result.activities)), []);
  assert.equal(progressOnly.result.project, null);

  const scheduleAccess = run({ Progress: { view: true }, WBS_Schedule: { view: true } });
  assert.ok(scheduleAccess.reads.includes('MainWbs'));
  assert.ok(scheduleAccess.reads.includes('SubWbs'));
  assert.ok(scheduleAccess.reads.includes('Activities'));
  assert.ok(!scheduleAccess.reads.includes('Projects:find'));
  assert.equal(scheduleAccess.result.project, null);
  assert.equal(scheduleAccess.result.activities.length, 1);

  const projectAccess = run({ Progress: { view: true }, Projects: { view: true } });
  assert.ok(projectAccess.reads.includes('Projects:find'));
  assert.equal(projectAccess.result.project.Project_Name, 'Alpha');
  assert.deepEqual(JSON.parse(JSON.stringify(projectAccess.result.mainWbs)), []);
});


test('project control registry does not read WBS references without WBS schedule view permission', () => {
  const fn = extractFunction('apiGetProjectControlRegistry');
  const reads = [];
  const context = {
    CONTROLS_REGISTRY_CONFIG: { risk: { module: 'Risks', tab: 'Risks', idCol: 'Risk_ID' } },
    DB_CONFIG: { TABS: { RISKS: 'Risks', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs' } },
    assertPermission_: () => ({ isAdmin: false, permissions: { Risks: { view: true } } }),
    assertUniqueVisibleRowIds_: vm.runInNewContext('(' + extractFunction('assertUniqueVisibleRowIds_') + ')'),
    getTableRecords_: tab => { reads.push(tab); return [{ Project_ID: 'P-1', Risk_ID: 'R-1' }]; }
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1', 'risk');
  assert.deepEqual(reads, ['Risks']);
  assert.equal(result.records.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(result.mainWbs)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.subWbs)), []);
});

test('schedule dependency inputs validate supported relationship types and whole-day lag/lead values', () => {
  const fn = extractFunction('normalizeScheduleDependencyInput_');
  const normalize = vm.runInNewContext('(' + fn + ')', {});
  assert.deepEqual(JSON.parse(JSON.stringify(normalize('', '0'))), { type: 'FS', lag: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(normalize('ss', '-2'))), { type: 'SS', lag: -2 });
  assert.deepEqual(JSON.parse(JSON.stringify(normalize('FF', '3'))), { type: 'FF', lag: 3 });
  assert.throws(() => normalize('XX', 0), /must be FS, SS, FF, or SF/);
  assert.throws(() => normalize('SF', 'not-a-number'), /whole number of working days/);
  assert.throws(() => normalize('FS', 1.5), /whole number of working days/);
});

test('Progress Log linkage is immutable after creation while omitted legacy fields are preserved', () => {
  const scopeFn = extractFunction('assertProgressLogScopeImmutable_');
  const scope = vm.runInNewContext('(' + scopeFn + ')', {})(
    { Main_WBS_ID: 'M-1', Sub_WBS_ID: 'S-1', Activity_ID: 'A-1' },
    { Notes: 'Corrected note' }
  );
  assert.equal(scope.Main_WBS_ID, 'M-1');
  assert.equal(scope.Sub_WBS_ID, 'S-1');
  assert.equal(scope.Activity_ID, 'A-1');
  assert.equal(scope.Notes, 'Corrected note');
  assert.throws(() => vm.runInNewContext('(' + scopeFn + ')', {})(
    { Main_WBS_ID: 'M-1', Sub_WBS_ID: 'S-1', Activity_ID: 'A-1' },
    { Activity_ID: 'A-2' }
  ), /cannot be changed after a Progress Log is created/);
});

test('approved and rejected Progress Log decisions cannot be reversed through ordinary review or edit calls', () => {
  const transitionFn = extractFunction('assertProgressLogDecisionTransition_');
  const check = vm.runInNewContext('(' + transitionFn + ')', {});
  assert.doesNotThrow(() => check('Submitted', 'Approved'));
  assert.doesNotThrow(() => check('Approved', 'Approved'));
  assert.doesNotThrow(() => check('Rejected', 'Rejected'));
  assert.throws(() => check('Approved', 'Rejected'), /controlled correction process/);
  assert.throws(() => check('Rejected', 'Approved'), /controlled correction process/);
});

test('only approved Progress Logs can synchronize to the schedule', () => {
  const fn = extractFunction('shouldApplyProgressLogToSchedule_');
  const shouldApply = vm.runInNewContext('(' + fn + ')', {});
  assert.equal(shouldApply(true, 'Submitted', true), false);
  assert.equal(shouldApply(true, 'Approved', true), true);
  assert.equal(shouldApply(true, 'Approved', false), false);
  assert.equal(shouldApply(true, 'Approved', undefined), true);
  assert.equal(shouldApply(false, 'Approved', true), false);
});

test('ordinary Progress Log save endpoint blocks edits to all reviewed records', () => {
  const saveFn = extractFunction('apiSaveProgressLog');
  assert.match(saveFn, /if \(isUpdate && \['Approved', 'Rejected'\]\.includes\(String\(existing\.Approval_Status/);
  assert.match(saveFn, /Reviewed Daily Progress Logs cannot be edited through the ordinary save endpoint/);
});

test('repeating the same Progress Log review decision is idempotent and does not create another audit entry', () => {
  const reviewFn = extractFunction('apiReviewProgressLog');
  assert.match(reviewFn, /if \(String\(existing\.Approval_Status \|\| 'Submitted'\)\.trim\(\) === normalized\)/);
  assert.match(reviewFn, /idempotent: true/);
});

test('Progress review revalidates saved WBS hierarchy against the linked activity', () => {
  const reviewFn = extractFunction('apiReviewProgressLog');
  assert.match(reviewFn, /Progress log Main WBS no longer matches the linked activity/);
  assert.match(reviewFn, /Progress log legacy Sub WBS no longer matches the linked activity/);
  assert.match(reviewFn, /assertRecordProjectOwnership_\(mainWbs, pid, 'Progress Main WBS'\)/);
  assert.match(reviewFn, /assertRecordProjectOwnership_\(subWbs, pid, 'Legacy Progress Sub WBS'\)/);
  assert.match(reviewFn, /subWbs\.Parent_Main_WBS_ID/);
});

test('Progress Log save and review endpoints enforce the immutable scope and decision guards', () => {
  const saveFn = extractFunction('apiSaveProgressLog');
  const reviewFn = extractFunction('apiReviewProgressLog');
  assert.match(saveFn, /assertProgressLogScopeImmutable_\(existing, payload\)/);
  assert.match(saveFn, /assertProgressLogDecisionTransition_\(existing\.Approval_Status, statusVal\)/);
  assert.match(reviewFn, /assertProgressLogDecisionTransition_\(existing\.Approval_Status, normalized\)/);
});

test('WBS schedule RPC exposes the revised execution hierarchy and legacy compatibility fields', () => {
  const fn = extractFunction('apiGetProjectWbsAndSchedule');
  const context = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', DEPENDENCIES: 'Dependencies' } },
    assertPermission_: () => ({ role: 'Project Manager', permissions: {
      WBS_Schedule: { view: true, create: true, edit: true }
    } }),
    findRecordRowById_: () => ({ Project_ID: 'P-1', Progress_Method: 'Approved Activity Weights' }),
    getMasterSpreadsheet_: () => ({ getSheetByName: () => true }),
    getTableRecords_: tab => tab === 'MainWbs'
      ? [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1' }]
      : tab === 'SubWbs'
        ? [{ Project_ID: 'P-1', Sub_WBS_ID: 'S-1' }]
        : tab === 'Activities'
          ? [{ Project_ID: 'P-1', Activity_ID: 'A-1' }]
          : tab === 'Dependencies' ? [{ Project_ID: 'P-1', Predecessor_ID: 'A-1', Successor_ID: 'A-2' }] : [],
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase()),
    isActiveDependencyRecord_: () => true,
    buildAppsScriptCpmSummary_: () => ({
      available: true, durationWorkingDays: 4, criticalActivityIds: ['A-1'],
      activities: [{ activityId: 'A-1', isCritical: true, totalFloat: 0 }]
    }),
    isPrivilegedProjectRole_: () => true
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.equal(result.meta.contract, 'pms-vry.apps-script-rpc');
  assert.equal(result.meta.schemaVersion, 1);
  assert.equal(result.meta.endpoint, 'project-wbs-and-schedule');
  assert.equal(result.meta.wbsHierarchyDepth, 4);
  assert.equal(result.meta.legacySubWbsActive, false);
  assert.equal(result.meta.childHierarchySchemaAvailable, true);
  assert.equal(result.meta.calendarApplied, false);
  assert.equal(result.meta.cpmAvailable, true);
  assert.equal(result.cpm.available, true);
  assert.deepEqual(Array.from(result.cpm.criticalActivityIds), ['A-1']);
  assert.equal(result.mainWbs.length, 1);
  assert.equal(result.subWbs.length, 1);
  assert.equal(result.subActivities.length, 0);
  assert.equal(result.tasks.length, 0);
  assert.equal(result.legacySubWbs.length, 1);
  assert.equal(result.wbsHierarchyDepth, 4);
});

test('WBS schedule endpoint uses accepted quality quantities only with Quality Management permission', () => {
  const fn = extractFunction('apiGetProjectWbsAndSchedule');
  const rows = [
    { Project_ID: 'P-1', Activity_ID: 'A-1', Actual_Quantity: 999 },
    { Project_ID: 'P-1', Activity_ID: 'A-2', Actual_Quantity: 999 }
  ];
  const context = {
    DB_CONFIG: { TABS: {
      PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs',
      ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies', QUALITY_ACCEPTANCE: 'Quality_Acceptance'
    } },
    assertPermission_: (moduleName) => {
      if (moduleName === 'Quality_Management') return { permissions: { Quality_Management: { view: true } } };
      return { role: 'Project Manager', permissions: { WBS_Schedule: { view: true } } };
    },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Progress_Method: 'Accepted Quantity-Based Accomplishment' }),
    getTableRecords_: tab => tab === 'Activities' ? rows :
      tab === 'Quality_Acceptance' ? [
        { Project_ID: 'P-1', Acceptance_ID: 'QA-1', Activity_ID: 'A-1', Accepted_Quantity: 40, Status: 'Accepted' },
        { Project_ID: 'P-1', Acceptance_ID: 'QA-2', Activity_ID: 'A-1', Accepted_Quantity: 10, Status: 'Accepted' },
        { Project_ID: 'P-1', Acceptance_ID: 'QA-3', Activity_ID: 'A-2', Accepted_Quantity: 5, Status: 'Pending' }
      ] : [],
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase()),
    isActiveDependencyRecord_: () => true,
    isPrivilegedProjectRole_: () => true
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.equal(result.meta.qualityAcceptanceStatus, 'available');
  assert.equal(result.activities[0].Actual_Quantity, 50);
  assert.equal(result.activities[1].Actual_Quantity, 0);
  assert.equal(rows[0].Actual_Quantity, 999);
});

test('WBS schedule endpoint withholds accepted quantity when Quality Management permission is denied', () => {
  const fn = extractFunction('apiGetProjectWbsAndSchedule');
  const context = {
    DB_CONFIG: { TABS: {
      PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs',
      ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies', QUALITY_ACCEPTANCE: 'Quality_Acceptance'
    } },
    assertPermission_: moduleName => {
      if (moduleName === 'Quality_Management') throw new Error('Permission denied');
      return { role: 'Project Manager', permissions: { WBS_Schedule: { view: true } } };
    },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Progress_Method: 'Accepted Quantity-Based Accomplishment' }),
    getTableRecords_: tab => tab === 'Activities' ? [{ Project_ID: 'P-1', Activity_ID: 'A-1', Actual_Quantity: 999 }] : [],
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase()),
    isActiveDependencyRecord_: () => true,
    isPrivilegedProjectRole_: () => true
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.equal(result.meta.qualityAcceptanceStatus, 'unavailable');
  assert.equal(result.activities[0].Actual_Quantity, null);
});

test('Gantt endpoint withholds schedule and project details when their module view permissions are absent', () => {
  const fn = extractFunction('apiGetGanttAndBaselines');
  const reads = [];
  const context = {
    DB_CONFIG: { TABS: {
      MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities',
      DEPENDENCIES: 'Dependencies', BASELINES: 'Baselines', PROJECTS: 'Projects'
    } },
    assertPermission_: () => ({ isAdmin: false, role: 'Viewer', permissions: { Gantt_Chart: { view: true } } }),
    findRecordRowById_: tab => { reads.push(tab + ':find'); return { Project_ID: 'P-1', Project_Name: 'Alpha' }; },
    getTableRecords_: tab => { reads.push(tab); return [{ Project_ID: 'P-1' }]; },
    isActiveDependencyRecord_: () => true,
    isPrivilegedProjectRole_: () => false
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.deepEqual(reads, []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.project)), { Project_ID: 'P-1', Project_Name: '', Progress_Method: '', Overall_Planned_Progress: null, Overall_Actual_Progress: null });
  for (const key of ['mainWbs', 'subWbs', 'activities', 'dependencies', 'baselines']) {
    assert.deepEqual(JSON.parse(JSON.stringify(result[key])), []);
  }
  assert.equal(result.canEdit, false);
  assert.deepEqual(JSON.parse(JSON.stringify(result.cpm)), {
    available: false, reason: 'WBS Schedule view permission is required',
    calendar: { available: false, reason: 'WBS Schedule view permission is required' }
  });
  assert.equal(result.meta.schemaVersion, 1);
  assert.equal(result.meta.endpoint, 'gantt-and-baselines');
  assert.equal(result.meta.calendarApplied, false);
});

test('Gantt endpoint returns the server-calculated CPM summary when schedule permission is granted', () => {
  const fn = extractFunction('apiGetGanttAndBaselines');
  assert.match(fn, /buildAppsScriptCpmSummary_\(activities, dependencies, pid\)/);
  assert.match(fn, /cpm: cpm/);
  let calls = 0;
  const context = {
    DB_CONFIG: { TABS: {
      MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities',
      DEPENDENCIES: 'Dependencies', BASELINES: 'Baselines', PROJECTS: 'Projects'
    } },
    assertPermission_: () => ({ isAdmin: false, role: 'Project Manager', permissions: {
      Gantt_Chart: { view: true }, WBS_Schedule: { view: true, edit: true, approve: true },
      Projects: { view: true }
    } }),
    findRecordRowById_: () => ({ Project_ID: 'P-1', Project_Name: 'Alpha' }),
    getTableRecords_: tab => tab === 'Activities'
      ? [{ Project_ID: 'P-1', Activity_ID: 'A-1', Baseline_Duration: 3 }]
      : [],
    isActiveDependencyRecord_: () => true,
    isPrivilegedProjectRole_: () => false,
    buildAppsScriptCpmSummary_: (activities, dependencies, projectId) => {
      calls += 1;
      assert.equal(projectId, 'P-1');
      assert.equal(activities.length, 1);
      assert.equal(dependencies.length, 0);
      return { available: true, durationWorkingDays: 3, activities: [
        { activityId: 'A-1', isCritical: true, totalFloat: 0 }
      ] };
    }
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.equal(calls, 1);
  assert.equal(result.cpm.available, true);
  assert.equal(result.cpm.activities[0].isCritical, true);
  assert.equal(result.cpm.activities[0].totalFloat, 0);
  assert.equal(result.meta.schemaVersion, 1);
  assert.equal(result.meta.cpmDurationUnit, 'working-days');
});

test('Apps Script CPM applies all four relationship types and signed whole-working-day lag/lead', () => {
  const fn = extractFunction('buildAppsScriptCpmSummary_');
  const calculate = vm.runInNewContext('(' + fn + ')', {
    isTruthySheetFlag_: value => value === true || ['true', 'yes', '1'].includes(String(value || '').toLowerCase())
  });
  const activities = [
    { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 2 },
    { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 3 }
  ];
  const ss = calculate(activities, [{
    Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
    Dependency_Type: 'SS', Lag_Or_Lead_Days: 1, Is_Active: 'TRUE'
  }], 'P-1');
  const byId = new Map(ss.activities.map(item => [item.activityId, item]));
  assert.equal(ss.durationWorkingDays, 4);
  assert.equal(byId.get('B').earlyStart, 1);
  assert.equal(byId.get('B').earlyFinish, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(ss.relationshipTypes)), ['FS', 'SS', 'FF', 'SF']);
  assert.equal(ss.lagLeadUnit, 'working-days');

  const ff = calculate(activities, [{
    Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
    Dependency_Type: 'FF', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE'
  }], 'P-1');
  const ffById = new Map(ff.activities.map(item => [item.activityId, item]));
  assert.equal(ffById.get('B').earlyFinish, 3);

  const lead = calculate(activities, [{
    Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
    Dependency_Type: 'FS', Lag_Or_Lead_Days: -1, Is_Active: 'TRUE'
  }], 'P-1');
  assert.equal(lead.activities.find(item => item.activityId === 'B').earlyStart, 1);

  assert.throws(() => calculate(activities, [{
    Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
    Dependency_Type: 'XX', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE'
  }], 'P-1'), /must be FS, SS, FF, or SF/);
  assert.throws(() => calculate(activities, [{
    Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
    Dependency_Type: 'FS', Lag_Or_Lead_Days: 1.5, Is_Active: 'TRUE'
  }], 'P-1'), /whole working-day value/);
});

test('project calendar APIs enforce schedule and administrator authorization boundaries', () => {
  const getFn = extractFunction('apiGetProjectCalendar');
  let permission = null, assignmentCheck = null;
  const getResult = vm.runInNewContext('(' + getFn + ')', {
    assertPermission_: (moduleName, action, projectId) => {
      permission = [moduleName, action, projectId];
      return { isAdmin: false };
    },
    assertProjectAssignment_: (ctx, projectId) => { assignmentCheck = [ctx.isAdmin, projectId]; },
    getProjectCalendarForProject_: projectId => ({ assigned: false, projectId })
  })('P-1');
  assert.deepEqual(permission, ['WBS_Schedule', 'view', 'P-1']);
  assert.deepEqual(assignmentCheck, [false, 'P-1']);
  assert.equal(getResult.scheduleCalendar.projectId, 'P-1');

  const createFn = extractFunction('apiCreateProjectCalendarVersion');
  let adminChecked = false;
  const createResult = vm.runInNewContext('(' + createFn + ')', {
    assertAdministrator_: () => { adminChecked = true; return { email: 'admin@example.test' }; },
    createProjectCalendarVersion_: (definition, reason, ctx) => ({ definition, reason, actor: ctx.email })
  })({ calendarId: 'CAL-1' }, 'New work calendar');
  assert.equal(adminChecked, true);
  assert.equal(createResult.result.actor, 'admin@example.test');

  const assignFn = extractFunction('apiAssignProjectCalendar');
  const assignResult = vm.runInNewContext('(' + assignFn + ')', {
    assignProjectCalendarToProject_: (...args) => args
  })('P-1', 'CAL-1', 2, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(assignResult.result)), ['P-1', 'CAL-1', 2, 3]);
});

test('Gantt endpoint applies assigned calendar dates to CPM forecast fields', () => {
  const fn = extractFunction('apiGetGanttAndBaselines');
  const context = {
    DB_CONFIG: { TABS: {
      MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs', ACTIVITIES: 'Activities',
      DEPENDENCIES: 'Dependencies', BASELINES: 'Baselines', PROJECTS: 'Projects'
    } },
    assertPermission_: () => ({ isAdmin: false, role: 'Project Manager', permissions: {
      Gantt_Chart: { view: true }, WBS_Schedule: { view: true }, Projects: { view: true }
    } }),
    assertProjectAssignment_: () => true,
    findRecordRowById_: () => ({ Project_ID: 'P-1', Project_Name: 'Alpha' }),
    getTableRecords_: tab => tab === 'Activities'
      ? [{ Project_ID: 'P-1', Activity_ID: 'A-1', Baseline_Duration: 2, Baseline_Start_Date: '2026-12-24' }]
      : [],
    isActiveDependencyRecord_: () => true,
    isPrivilegedProjectRole_: () => false,
    buildAppsScriptCpmSummary_: () => ({
      available: true, durationWorkingDays: 2, activities: [
        { activityId: 'A-1', earlyStart: 0, earlyFinish: 2, lateStart: 0, lateFinish: 2, totalFloat: 0, isCritical: true }
      ]
    }),
    getProjectCalendarForProject_: () => ({
      assigned: true, assignment: { calendarId: 'CAL-1', calendarVersion: 1 },
      calendar: { calendarId: 'CAL-1', version: 1, timeZone: 'Asia/Manila' }
    }),
    mapAppsScriptCpmActivityDates_: (rows, startDate, calendar) => {
      assert.equal(startDate, '2026-12-24');
      assert.equal(calendar.calendarId, 'CAL-1');
      return [{ activityId: 'A-1', earlyStartDate: '2026-12-24', earlyFinishDate: '2026-12-25' }];
    }
  };
  const result = vm.runInNewContext('(' + fn + ')', context)('P-1');
  assert.equal(result.meta.calendarAssigned, true);
  assert.equal(result.meta.calendarApplied, true);
  assert.equal(result.cpm.calendar.available, true);
  assert.equal(result.cpm.activities[0].earlyStartDate, '2026-12-24');
  assert.equal(result.scheduleCalendar.assigned, true);
});

test('both Gantt views render calculated CPM criticality and float separately from manual flags', () => {
  for (const source of [indexSource, presentationSource]) {
    assert.match(source, /getGanttCpmActivity_\(activityId\)/);
    assert.match(source, /cpmActivity && cpmActivity\.earlyStartDate/);
    assert.match(source, /cpmActivity && cpmActivity\.earlyFinishDate/);
    assert.match(source, /Boolean\(cpmActivity && cpmActivity\.isCritical\)/);
    assert.match(source, /isManuallyMarkedCritical: String\(a\.Is_Critical\)/);
    assert.match(source, /CPM Critical/);
    assert.match(source, /Float .*wd/);
    assert.match(source, /bg-amber-500/);
  }
});

test('module report exports omit project metadata unless Projects view permission is granted', () => {
  const fn = extractFunction('apiGetProjectModuleReportData');
  function run(permissions) {
    const reads = [];
    const context = {
      DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress', PROJECTS: 'Projects' } },
      assertPermission_: (moduleName, action) => {
        assert.equal(action, 'export');
        return { isAdmin: false, role: 'Viewer', email: 'viewer@example.test', permissions };
      },
      findRecordRowById_: tab => { reads.push(tab + ':find'); return { Project_ID: 'P-1', Project_Name: 'Alpha' }; },
      getTableRecords_: tab => { reads.push(tab); return [{ Project_ID: 'P-1', Log_ID: 'L-1' }]; },
      normalizeRoleName_: role => role,
      Utilities: { formatDate: () => '2026-12-03 00:00' }
    };
    return { result: vm.runInNewContext('(' + fn + ')', context)('P-1', 'Project Progress'), reads };
  }
  const restricted = run({ Progress: { view: true, export: false } });
  assert.deepEqual(restricted.reads, ['Progress']);
  assert.deepEqual(JSON.parse(JSON.stringify(restricted.result.project)), { id: 'P-1', name: '' });
  const allowed = run({ Progress: { view: true, export: true }, Projects: { view: true } });
  assert.deepEqual(allowed.reads, ['Projects:find', 'Progress']);
  assert.equal(allowed.result.project.name, 'Alpha');
});

test('financial drill-down never aggregates amounts across missing or mixed currencies', () => {
 assert.ok(indexSource.includes("String(row.Currency_Code || row.Currency || '').trim().toUpperCase()"));
 assert.ok(indexSource.includes('Mixed currencies — totals not combined'));
 assert.ok(indexSource.includes('Currency not inferred'));
 assert.ok(indexSource.includes('if (!financeRows.length || !financeCurrency) return null'));
 assert.ok(indexSource.includes('Budget: Not available · Committed: Not available · Spent: Not available'));
});


test('project-control registry validates every supplied WBS reference before saving all registry families', () => {
  const configs = {
    Milestones: { idCol: 'Milestone_ID', module: 'Milestones', tab: 'Milestones', prefix: 'MIL', pad: 4 },
    Deliverables: { idCol: 'Deliverable_ID', module: 'Deliverables', tab: 'Deliverables', prefix: 'DEL', pad: 4 },
    Permits: { idCol: 'Permit_ID', module: 'Permits', tab: 'Permits', prefix: 'PER', pad: 4 },
    Risks: { idCol: 'Risk_ID', module: 'Risks', tab: 'Risks', prefix: 'RSK', pad: 4 },
    Issues: { idCol: 'Issue_ID', module: 'Issues', tab: 'Issues', prefix: 'ISS', pad: 4 },
    Repository: { idCol: 'Repository_ID', module: 'Repository', tab: 'Repository', prefix: 'REP', pad: 4 },
    Approvals: { idCol: 'Approval_ID', module: 'Approvals', tab: 'Approvals', prefix: 'APR', pad: 4 }
  };
  const validations = [];
  let locked = false;
  const context = {
    CONTROLS_REGISTRY_CONFIG: configs,
    LockService: { getScriptLock: () => ({ hasLock: () => locked, waitLock: () => { locked = true; }, releaseLock: () => { locked = false; } }) },
    assertPermission_: () => ({ email: 'pm@example.test' }),
    assertExecutionProjectActive_: projectId => assert.equal(projectId, 'P-1'),
    findRecordRowById_: () => null,
    changeSetValidateProjectReferences_: (domain, projectId, record) => validations.push({ domain, projectId, record: { ...record } }),
    computeRiskRatingLabel_: () => ({ label: '3 - Medium' }),
    saveRecordAndAuditUnderLock_: (tab, idCol, record) => { record[idCol] = 'NEW-1'; return 'NEW-1'; }
  };
  const save = vm.runInNewContext('(' + extractFunction('apiSaveProjectControlRecord') + ')', context);
  const cases = [
    ['Milestones', { Main_WBS_ID: 'MW-1', Sub_WBS_ID: 'SW-1' }],
    ['Deliverables', { Main_WBS_ID: 'MW-1', Sub_WBS_ID: 'SW-1' }],
    ['Permits', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }],
    ['Risks', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }],
    ['Issues', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }],
    ['Repository', { Related_Main_WBS_ID: 'MW-1' }],
    ['Approvals', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }]
  ];
  for (const [key, references] of cases) {
    save('P-1', key, { ...references, Description: 'Reference test' });
  }
  assert.equal(validations.length, cases.length, 'every registry module carrying WBS fields must validate them');
  for (const validation of validations) {
    assert.equal(validation.domain, 'risk');
    assert.equal(validation.projectId, 'P-1');
  }
  assert.equal(locked, false, 'registry mutation lock must be released');
});


test('project reference name maps reject duplicate WBS IDs and conflicting employee names', () => {
  const fn = extractFunction('apiGetProjectReferenceNames');
  const tabs = {
    PROJECTS: 'Projects', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs',
    ACTIVITIES: 'Activities', TEAM_WORKLOAD: 'Workload'
  };
  function run(permissions, datasets) {
    const context = {
      DB_CONFIG: { TABS: tabs },
      getCurrentUserContext_: () => ({ authenticated: true, isAdmin: false, assignedProjectIds: ['P-1'], permissions }),
      assertProjectAssignment_: () => true,
      assertUniqueVisibleRowIds_: vm.runInNewContext('(' + extractFunction('assertUniqueVisibleRowIds_') + ')'),
      getTableRecords_: tab => datasets[tab] || [],
      getOptionalTableRecords_: tab => datasets[tab] || [],
      isTruthySheetFlag_: value => value === true || String(value || '').toLowerCase() === 'true'
    };
    return vm.runInNewContext('(' + fn + ')', context)('P-1');
  }
  assert.throws(() => run({ WBS_Schedule: { view: true } }, {
    MainWbs: [
      { Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'Main A' },
      { Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'Main B' }
    ]
  }), /duplicate Main_WBS_ID/);
  assert.throws(() => run({ Team_Workload: { view: true } }, {
    Workload: [
      { Assigned_Project_ID: 'P-1', Employee_ID: 'E-1', Employee_Name: 'Alice' },
      { Assigned_Project_ID: 'P-1', Employee_ID: 'E-1', Employee_Name: 'Alicia' }
    ]
  }), /conflicting Employee_Name values/);
});


test('Project Controls registry rejects duplicate registry and WBS reference identities', () => {
  const fn = extractFunction('apiGetProjectControlRegistry');
  const base = {
    CONTROLS_REGISTRY_CONFIG: { risk: { module: 'Risks', tab: 'Risks', idCol: 'Risk_ID' } },
    DB_CONFIG: { TABS: { RISKS: 'Risks', MAIN_WBS: 'MainWbs', SUB_WBS: 'SubWbs' } },
    assertPermission_: () => ({ isAdmin: false, permissions: { Risks: { view: true }, WBS_Schedule: { view: true } } }),
    assertUniqueVisibleRowIds_: vm.runInNewContext('(' + extractFunction('assertUniqueVisibleRowIds_') + ')'),
    getOptionalTableRecords_: tab => datasets[tab] || []
  };
  let datasets = {
    Risks: [
      { Project_ID: 'P-1', Risk_ID: 'R-1' },
      { Project_ID: 'P-1', Risk_ID: 'R-1' }
    ],
    MainWbs: [], SubWbs: []
  };
  let context = Object.assign({}, base, { getTableRecords_: tab => datasets[tab] || [] });
  assert.throws(() => vm.runInNewContext('(' + fn + ')', context)('P-1', 'risk'), /duplicate Risk_ID/);

  datasets = {
    Risks: [{ Project_ID: 'P-1', Risk_ID: 'R-1' }],
    MainWbs: [
      { Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'A' },
      { Project_ID: 'P-1', Main_WBS_ID: 'M-1', Module_Name: 'B' }
    ],
    SubWbs: []
  };
  context = Object.assign({}, base, { getTableRecords_: tab => datasets[tab] || [] });
  assert.throws(() => vm.runInNewContext('(' + fn + ')', context)('P-1', 'risk'), /duplicate Main_WBS_ID/);
});
