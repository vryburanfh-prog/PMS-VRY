'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Missing function: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}
const endpointSource = extractFunction(code, 'apiExportScopedDatasetCsv');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const contexts = {
    'PRJ-1': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' }),
    'PRJ-2': Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-2' })
  };
  const projects = [
    { Project_ID: 'PRJ-1', Project_Name: 'Project One', Progress_Method: 'Quantity-Based Accomplishment' },
    { Project_ID: 'PRJ-2', Project_Name: 'Project Two', Progress_Method: 'Quantity-Based Accomplishment' }
  ];
  const auditContext = {
    isGlobalViewer: opts.globalViewer === true,
    isAdmin: opts.isAdmin === true,
    assignedProjectIds: opts.assignedProjectIds || ['PRJ-1', 'PRJ-2'],
    permissions: {
      Projects: { view: true, export: opts.projectsExport !== false },
      WBS_Schedule: { view: opts.wbsView !== false },
      Team_Workload: { export: true },
      Procurement_Logistics: { export: true },
      Financial_Monitoring: { export: true }
    }
  };
  const data = {
    'PRJ-1': {
      Team_Workload: [
        { Employee_ID: 'E-1', Assigned_Project_ID: 'PRJ-1', Allocated_Hours: 20, _rowIndex: 2 },
        { Employee_ID: 'E-2', Assigned_Project_ID: 'PRJ-2', Allocated_Hours: 99, _rowIndex: 3 }
      ],
      Procurement_Logistics: [{ Project_ID: 'PRJ-1', Procurement_ID: 'PO-1', Total_Cost: 100, _rowIndex: 2 }],
      Financial_Monitoring: [{ Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Actual_Spend: 400, _rowIndex: 2 }],
      Module: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'M-1', Is_Archived: false }],
      Activity: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'A-1', Is_Archived: false }],
      Task: [{ Project_ID: 'PRJ-1', Activity_ID: 'T-1', Is_Archived: false }],
      Progress_Updates: [{ Project_ID: 'PRJ-1', Log_ID: 'L-1' }]
    },
    'PRJ-2': {
      Team_Workload: [{ Employee_ID: 'E-3', Assigned_Project_ID: 'PRJ-2', Allocated_Hours: 30, _rowIndex: 2 }],
      Procurement_Logistics: [{ Project_ID: 'PRJ-2', Procurement_ID: 'PO-2', Total_Cost: 200, _rowIndex: 2 }],
      Financial_Monitoring: [{ Project_ID: 'PRJ-2', Financial_ID: 'FIN-2', Actual_Spend: 500, _rowIndex: 2 }],
      Module: [{ Project_ID: 'PRJ-2', Main_WBS_ID: 'M-2', Is_Archived: false }],
      Activity: [{ Project_ID: 'PRJ-2', Sub_WBS_ID: 'A-2', Is_Archived: false }],
      Task: [{ Project_ID: 'PRJ-2', Activity_ID: 'T-2', Is_Archived: false }],
      Progress_Updates: [{ Project_ID: 'PRJ-2', Log_ID: 'L-2' }]
    }
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: auditContext };
    },
    resolveProjectDatabaseContext_(centralContext, authContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve', projectId, moduleName, action });
      if (opts.resolveErrorProject === projectId) throw new Error('RESOLVE_FAILED:' + projectId);
      assert.equal(centralContext, central);
      assert.equal(authContext, auditContext);
      return contexts[projectId];
    },
    assertPmsDatabaseContext_(context, kind) {
      assert.equal(context.kind, kind);
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ type: 'read', context, tableName });
      if (opts.readErrorProject === context.projectId && opts.readErrorTable === tableName) {
        throw new Error('READ_FAILED:' + context.projectId + ':' + tableName);
      }
      if (tableName === 'Projects') {
        assert.equal(context, central);
        return opts.duplicateProject ? projects.concat([projects[0]]) : projects;
      }
      assert.equal(context.kind, 'PROJECT');
      return data[context.projectId][tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'resolvePhase10PermCtx_', 'resolvePhase12TabName_',
    'resolvePhase10TabName_', 'isPhase12AdminCtx_', 'isTruthySheetFlag_',
    'buildProjectWbsProgressProjection_', 'calculateProjectProgressSummaryFromProjection_',
    'getProjectRollupWeightBasis_', 'getScopedCsvHeaders_', 'convertRecordsToCsv_',
    'writeAuditLog_',
    endpointSource + '\nreturn apiExportScopedDatasetCsv;'
  )(
    host,
    { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROGRESS_UPDATES: 'Progress_Updates' } },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError === moduleName) throw new Error('PERMISSION_DENIED:' + moduleName);
      return auditContext;
    },
    (action, projectId, moduleNames) => {
      calls.push({ type: 'phase10-permission', action, projectId, moduleNames });
      if (opts.permissionError === moduleNames[0]) throw new Error('PERMISSION_DENIED:' + moduleNames[0]);
      return auditContext;
    },
    kind => ({ projects: 'Projects', workload: 'Team_Workload', procurement: 'Procurement_Logistics', financials: 'Financial_Monitoring' }[kind]),
    kind => ({ procurement: 'Procurement_Logistics', financials: 'Financial_Monitoring' }[kind]),
    context => context.isAdmin,
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase()),
    (project, mains, activities, tasks, evidence) => {
      calls.push({ type: 'projection', projectId: project.Project_ID, evidence });
      return { rollupWeightBasis: 'TECHNICAL' };
    },
    project => {
      if (opts.progressUnavailableProject === project.Project_ID) throw new Error('PROGRESS_UNAVAILABLE');
      return { available: true, overallPlanned: 50, overallActual: 40, rollupWeightBasis: 'TECHNICAL', orphanTaskCount: 0 };
    },
    () => 'TECHNICAL',
    key => key === 'workload' ? ['Employee_ID', 'Assigned_Project_ID', 'Allocated_Hours'] :
      (key === 'procurement' ? ['Project_ID', 'Procurement_ID', 'Total_Cost'] :
      (key === 'financials' ? ['Project_ID', 'Financial_ID', 'Actual_Spend'] :
      ['Project_ID', 'Project_Name', 'Effective_Overall_Actual_Progress', 'Progress_Data_Quality'])),
    (records, headers) => {
      calls.push({ type: 'csv', count: records.length, headers });
      return headers.join(',') + '\n' + records.map(record => headers.map(header => record[header] == null ? '' : String(record[header])).join(',')).join('\n');
    },
    (context, action, module, recordId, before, after, reason) => {
      calls.push({ type: 'audit', action, module, recordId, reason });
      if (opts.auditError) throw new Error('AUDIT_WRITE_FAILED');
      return true;
    }
  );
  return { endpoint, calls, central, contexts, projects, data, auditContext };
}

test('Team Workload export reads only the selected PROJECT context and filters Assigned_Project_ID', () => {
  const h = makeHarness();
  const result = h.endpoint('workload', 'PRJ-1');
  const read = h.calls.find(call => call.type === 'read');
  assert.equal(read.tableName, 'Team_Workload');
  assert.equal(read.context, h.contexts['PRJ-1']);
  assert.equal(result.rowCount, 1);
  assert.equal(result.filename, 'team_workload_PRJ-1.csv');
});

test('Procurement and Financial CSV exports use their matching PROJECT contexts', () => {
  const procurement = makeHarness();
  const p = procurement.endpoint('procurement', 'PRJ-1');
  assert.equal(procurement.calls.find(call => call.type === 'resolve').moduleName, 'Procurement_Logistics');
  assert.equal(p.rowCount, 1);
  const financial = makeHarness();
  const f = financial.endpoint('financials', 'PRJ-1');
  assert.equal(financial.calls.find(call => call.type === 'resolve').moduleName, 'Financial_Monitoring');
  assert.equal(f.rowCount, 1);
});

test('Portfolio CSV reads CENTRAL Projects and per-Project WBS/progress sources', () => {
  const h = makeHarness({ globalViewer: true });
  const result = h.endpoint('portfolio', '');
  const reads = h.calls.filter(call => call.type === 'read');
  assert.equal(reads[0].tableName, 'Projects');
  assert.equal(reads[0].context, h.central);
  assert.equal(reads.length, 9);
  assert.equal(reads.slice(1).every(call => call.context.kind === 'PROJECT'), true);
  assert.equal(new Set(reads.slice(1).map(call => call.context.projectId)).size, 2);
  assert.equal(h.calls.filter(call => call.type === 'projection').length, 2);
  assert.equal(result.rowCount, 2);
});

test('Portfolio progress projection receives each Project-local Progress_Updates snapshot', () => {
  const h = makeHarness({ globalViewer: true });
  h.endpoint('portfolio', '');
  const projections = h.calls.filter(call => call.type === 'projection');
  assert.equal(projections.find(call => call.projectId === 'PRJ-1').evidence[0].Project_ID, 'PRJ-1');
  assert.equal(projections.find(call => call.projectId === 'PRJ-2').evidence[0].Project_ID, 'PRJ-2');
});

test('required project IDs are rejected before permission checks', () => {
  const workload = makeHarness();
  assert.throws(() => workload.endpoint('workload', ' '), /Project_ID is required/);
  assert.equal(workload.calls.length, 0);
  const procurement = makeHarness();
  assert.throws(() => procurement.endpoint('procurement', ''), /Project_ID is required/);
  assert.equal(procurement.calls.length, 0);
});

test('unsupported dataset keys fail before permission checks', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint('Workload', 'PRJ-1'), /Unsupported CSV dataset key/);
  assert.equal(h.calls.length, 0);
});

test('module export permissions precede PROJECT resolution', () => {
  const h = makeHarness({ permissionError: 'Team_Workload' });
  assert.throws(() => h.endpoint('workload', 'PRJ-1'), /PERMISSION_DENIED:Team_Workload/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('Portfolio export requires WBS view and Projects export before PROJECT resolution', () => {
  const a = makeHarness({ wbsView: false });
  assert.throws(() => a.endpoint('portfolio', ''), /WBS\/Schedule portfolio data/);
  assert.equal(a.calls.some(call => call.type === 'resolve'), false);
  const b = makeHarness({ projectsExport: false });
  assert.throws(() => b.endpoint('portfolio', ''), /Export is not enabled for Portfolio Projects/);
  assert.equal(b.calls.some(call => call.type === 'resolve'), false);
});

test('duplicate CENTRAL Project_ID records fail closed before portfolio fan-out', () => {
  const h = makeHarness({ globalViewer: true, duplicateProject: true });
  assert.throws(() => h.endpoint('portfolio', ''), /CENTRAL_PROJECT_ID_DUPLICATE/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('project source read failures abort CSV preparation and prevent success audit', () => {
  const h = makeHarness({ globalViewer: true, readErrorProject: 'PRJ-2', readErrorTable: 'Task' });
  assert.throws(() => h.endpoint('portfolio', ''), /READ_FAILED:PRJ-2:Task/);
  assert.equal(h.calls.some(call => call.type === 'audit'), false);
  assert.equal(h.calls.some(call => call.type === 'csv'), false);
});

test('progress calculation failures retain UNAVAILABLE status but still export the portfolio row', () => {
  const h = makeHarness({ globalViewer: true, progressUnavailableProject: 'PRJ-2' });
  const result = h.endpoint('portfolio', '');
  assert.equal(result.rowCount, 2);
  assert.match(result.csvContent, /UNAVAILABLE/);
});

test('audit persistence failure returns uncertain export and does not claim success', () => {
  const h = makeHarness({ auditError: true });
  const result = h.endpoint('procurement', 'PRJ-1');
  assert.equal(result.success, false);
  assert.equal(result.uncertain, true);
  assert.match(result.error, /Do not treat this as a verified export/);
});

test('audit logging occurs only after CSV serialization succeeds', () => {
  const h = makeHarness();
  h.endpoint('workload', 'PRJ-1');
  const csvIndex = h.calls.findIndex(call => call.type === 'csv');
  const auditIndex = h.calls.findIndex(call => call.type === 'audit');
  assert.ok(csvIndex >= 0 && auditIndex > csvIndex);
});

test('scoped CSV export no longer uses legacy active-workbook readers', () => {
  assert.doesNotMatch(endpointSource, /safePhase12Rows_|getTableRecords_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /getPmsContextTableRecords_/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
});
