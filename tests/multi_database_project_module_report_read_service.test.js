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
const endpointSource = extractFunction(code, 'apiGetProjectModuleReportData');

function makeHarness(options) {
  const opts = options || {};
  const calls = [];
  const central = Object.freeze({ kind: 'CENTRAL' });
  const project = Object.freeze({ kind: 'PROJECT', projectId: 'PRJ-1' });
  const ctx = {
    role: opts.role || 'Project Manager', email: 'pm@example.com',
    isAdmin: opts.isAdmin === true,
    permissions: { Progress: { view: true, export: true }, WBS_Schedule: { view: true } },
    assignedProjectIds: ['PRJ-1']
  };
  const rows = {
    Projects: [{ Project_ID: 'PRJ-1', Project_Name: 'Project One' }],
    Progress_Updates: [
      { Project_ID: 'PRJ-1', Log_ID: 'LOG-1', Submitted_By_Email: 'pm@example.com', Submitted_By: 'pm@example.com' },
      { Project_ID: 'PRJ-1', Log_ID: 'LOG-2', Submitted_By_Email: 'other@example.com', Submitted_By: 'other@example.com' }
    ],
    Module: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Module_Name: 'Module One', WBS_Weight: 100, Is_Archived: false }],
    Activity: [], Task: [],
    Risks: [
      { Project_ID: 'PRJ-1', Risk_ID: 'R-1', _rowIndex: 2 },
      { Project_ID: 'PRJ-2', Risk_ID: 'R-2', _rowIndex: 3 }
    ],
    Weekly_Reports: [{ Project_ID: 'PRJ-1', Report_ID: 'WR-1', Reporting_Week: '2026-W52' }],
    Procurement_Logistics: [{ Project_ID: 'PRJ-1', Procurement_ID: 'PO-1', Related_Main_WBS_ID: 'MOD-1', _rowIndex: 2 }],
    Financial_Monitoring: [{ Project_ID: 'PRJ-1', Financial_ID: 'FIN-1', Budget_Category: 'Materials', _rowIndex: 2 }]
  };
  const manifest = {
    tabs: [
      { name: 'Procurement_Logistics', headers: ['Project_ID', 'Procurement_ID', 'Main_WBS_ID', 'Related_Main_WBS_ID', 'PO_Or_Reference', 'Purchase_Order_Number', 'Vendor_Or_Carrier', 'Supplier_Or_Vendor'] },
      { name: 'Financial_Monitoring', headers: ['Project_ID', 'Financial_ID', 'Financial_Record_ID', 'Cost_Category', 'Budget_Category', 'Budget_Amount', 'Approved_Budget', 'Actual_Spend', 'Actual_Expenditure'] }
    ]
  };
  const host = {
    getOrCreatePmsCentralRequestContext_() {
      calls.push({ type: 'central-context' });
      return { centralContext: central, authenticatedUserContext: { user: { userId: 'U-1' } } };
    },
    resolveProjectDatabaseContext_(centralContext, authContext, projectId, moduleName, action) {
      calls.push({ type: 'resolve', centralContext, authContext, projectId, moduleName, action });
      if (opts.resolveError) throw opts.resolveError;
      assert.equal(centralContext, central);
      assert.equal(projectId, 'PRJ-1');
      assert.equal(action, 'export');
      return project;
    },
    assertPmsDatabaseContext_(context, kind) {
      calls.push({ type: 'assert-context', context, kind });
      assert.equal(context, project);
      assert.equal(kind, 'PROJECT');
      return context;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ type: 'read', context, tableName });
      if (opts.readError === tableName) throw new Error('READ_FAILED:' + tableName);
      if (tableName === 'Projects') {
        assert.equal(context, central);
        if (opts.duplicateProject) return rows.Projects.concat(rows.Projects);
      } else {
        assert.equal(context, project);
      }
      return rows[tableName] || [];
    }
  };
  const endpoint = new Function(
    'globalThis', 'DB_CONFIG', 'assertPermission_', 'isTruthySheetFlag_',
    'normalizeRoleName_', 'normalizeWeeklyReportRecord_', 'withPhase10MutationLock_',
    'getPmsDatabaseRoleManifest_', 'normalizePhase10Record_', 'buildProjectWbsProgressProjection_',
    'calculateProjectProgressSummaryFromProjection_', 'validateTaskParentChain_',
    'getProjectRollupWeightBasis_', 'getProjectRollupWeight_', 'normalizeProgressMethod_',
    'Utilities', 'Session',
    endpointSource + '\nreturn apiGetProjectModuleReportData;'
  )(
    host,
    { TABS: {
      PROJECTS: 'Projects', PROGRESS_UPDATES: 'Progress_Updates', MAIN_WBS: 'Module',
      SUB_WBS: 'Activity', ACTIVITIES: 'Task', RISKS: 'Risks', WEEKLY_REPORTS: 'Weekly_Reports',
      PROCUREMENT: 'Procurement_Logistics', FINANCIAL: 'Financial_Monitoring'
    } },
    (moduleName, action, projectId) => {
      calls.push({ type: 'permission', moduleName, action, projectId });
      if (opts.permissionError === action || opts.permissionError === moduleName + ':' + action) throw new Error('PERMISSION_DENIED:' + moduleName + ':' + action);
      return ctx;
    },
    value => value === true || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase()),
    value => value,
    record => Object.assign({ Report_Status: 'Submitted' }, record),
    callback => { calls.push({ type: 'phase10-lock' }); return callback(); },
    () => manifest,
    (kind, record, contract) => {
      calls.push({ type: 'phase10-normalize', kind, contract });
      const copy = Object.assign({}, record);
      if (kind === 'procurement' && !copy.Main_WBS_ID) copy.Main_WBS_ID = copy.Related_Main_WBS_ID || '';
      if (kind === 'financials' && !copy.Cost_Category) copy.Cost_Category = copy.Budget_Category || '';
      delete copy._rowIndex;
      return copy;
    },
    (projectRow, mainRows, activityRows, taskRows, evidenceRows) => {
      calls.push({ type: 'projection', evidenceRows });
      return { rollupWeightBasis: 'TECHNICAL', method: 'Quantity-Based Accomplishment', orphanTasks: [] };
    },
    () => ({ available: true, overallPlanned: 50, overallActual: 40, rollupWeightBasis: 'TECHNICAL', orphanTaskCount: 0 }),
    () => ({ activeMainRows: [], activeSubRows: [], validTasks: [], orphanTasks: [] }),
    () => 'TECHNICAL',
    () => 1,
    () => 'Quantity-Based Accomplishment',
    { formatDate: date => date instanceof Date ? date.toISOString().slice(0, 10) : '2026-12-26' },
    { getScriptTimeZone: () => 'Asia/Manila' }
  );
  return { endpoint, calls, rows, central, project, ctx };
}

test('Project Module Report reads project identity from CENTRAL and report data from the selected PROJECT context', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1', 'Risks');
  const reads = h.calls.filter(call => call.type === 'read');
  assert.deepEqual(reads.map(call => call.tableName), ['Projects', 'Risks']);
  assert.equal(reads[0].context, h.central);
  assert.equal(reads[1].context, h.project);
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0]._rowIndex, undefined);
});

test('blank Project_ID is rejected before permission checks or context creation', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint(' ', 'Risks'), /Project_ID is required/);
  assert.equal(h.calls.length, 0);
});

test('unsupported report module is rejected before context creation', () => {
  const h = makeHarness();
  assert.throws(() => h.endpoint('PRJ-1', 'Unknown'), /not available/);
  assert.equal(h.calls.some(call => call.type === 'central-context'), false);
});

test('view and export permission checks precede PROJECT database resolution', () => {
  const h = makeHarness({ permissionError: 'export' });
  assert.throws(() => h.endpoint('PRJ-1', 'Risks'), /PERMISSION_DENIED:export/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('Project Progress retains its additional WBS_Schedule.view gate before PROJECT resolution', () => {
  const h = makeHarness({ permissionError: 'WBS_Schedule:view' });
  assert.throws(() => h.endpoint('PRJ-1', 'Project Progress'), /PERMISSION_DENIED:WBS_Schedule:view/);
  assert.equal(h.calls.some(call => call.type === 'resolve'), false);
});

test('duplicate CENTRAL project identity fails closed', () => {
  const h = makeHarness({ duplicateProject: true });
  assert.throws(() => h.endpoint('PRJ-1', 'Risks'), /duplicated/);
  assert.equal(h.calls.some(call => call.type === 'read' && call.tableName === 'Risks'), false);
});

test('Project Team Member report rows remain owner-filtered while all PROJECT evidence feeds current progress', () => {
  const h = makeHarness({ role: 'Project Team Member' });
  const result = h.endpoint('PRJ-1', 'Project Progress');
  const projection = h.calls.find(call => call.type === 'projection');
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].Log_ID, 'LOG-1');
  assert.equal(projection.evidenceRows.length, 2);
  assert.equal(result.currentProgress.actual, 40);
});

test('weekly report normalization and response contract remain unchanged', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1', 'Weekly Reports');
  assert.equal(result.records[0].Report_Status, 'Submitted');
  assert.equal(result.project.id, 'PRJ-1');
  assert.equal(result.module, 'Weekly Reports');
  assert.equal(typeof result.generatedAt, 'string');
});

test('Procurement report uses PROJECT manifest contract and typed reads under existing lock', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1', 'Procurement and Logistics');
  assert.ok(h.calls.some(call => call.type === 'phase10-lock'));
  const normalized = h.calls.find(call => call.type === 'phase10-normalize');
  assert.equal(normalized.kind, 'procurement');
  assert.equal(normalized.contract.tab, 'Procurement_Logistics');
  assert.deepEqual(normalized.contract.identityHeaders, ['Procurement_ID']);
  assert.equal(result.records[0].Main_WBS_ID, 'MOD-1');
  assert.equal(h.calls.some(call => call.type === 'read' && call.tableName === 'Procurement_Logistics' && call.context === h.project), true);
});

test('Financial report uses PROJECT manifest identity and legacy alias normalization', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1', 'Financial Monitoring');
  const normalized = h.calls.find(call => call.type === 'phase10-normalize');
  assert.equal(normalized.kind, 'financials');
  assert.deepEqual(normalized.contract.identityHeaders, ['Financial_ID', 'Financial_Record_ID']);
  assert.equal(result.records[0].Cost_Category, 'Materials');
});

test('typed Project Progress WBS reads preserve current progress output and avoid generic fallbacks', () => {
  const h = makeHarness();
  const result = h.endpoint('PRJ-1', 'Project Progress');
  const reads = h.calls.filter(call => call.type === 'read').map(call => call.tableName);
  assert.deepEqual(reads, ['Projects', 'Progress_Updates', 'Module', 'Activity', 'Task']);
  assert.equal(result.currentProgress.planned, 50);
  assert.equal(result.currentProgress.actual, 40);
  assert.doesNotMatch(endpointSource, /getTableRecords_|findRecordRowById_|getMasterSpreadsheet_|SpreadsheetApp\.openById|\bgetPhase10StorageContract_\s*\(/);
});

test('Date values retain legacy yyyy-MM-dd serialization for project and report records', () => {
  const h = makeHarness();
  h.rows.Projects[0].Contract_Start_Date = new Date('2026-12-26T00:00:00Z');
  h.rows.Risks[0].Risk_Date = new Date('2026-12-27T00:00:00Z');
  const result = h.endpoint('PRJ-1', 'Risks');
  assert.equal(result.project.Contract_Start_Date, '2026-12-26');
  assert.equal(result.records[0].Risk_Date, '2026-12-27');
});
