'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const presentationHtml = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');

function extract(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

const exportSource = extract(code, 'apiExportScopedDatasetCsv');

function assertUniqueExportRows(rows, field, label) {
  const seen = new Set();
  (Array.isArray(rows) ? rows : []).forEach((row, index) => {
    const id = String(row && row[field] || '').trim();
    if (!id) throw new Error(label + ' cannot continue: a visible row is missing ' + field + ' (row index ' + index + ').');
    if (seen.has(id)) throw new Error(label + ' cannot continue: duplicate ' + field + ' "' + id + '" (row index ' + index + ').');
    seen.add(id);
  });
  return true;
}

function runExport(dataset, rowsByTab, options) {
  const reads = [];
  const audits = [];
  const permissionCalls = [];
  const context = {
    DB_CONFIG: { TABS: {
      MAIN_WBS: 'Main_WBS', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'Sub_Activities',
      TASKS: 'Tasks', DEPENDENCIES: 'Dependencies', BASELINES: 'Baselines',
      PROJECT_CALENDAR_ASSIGNMENTS: 'Project_Calendar_Assignments', MILESTONES: 'Milestones', DELIVERABLES: 'Deliverables',
      PROGRESS_UPDATES: 'Progress_Updates', WEEKLY_REPORTS: 'Weekly_Reports',
      QUALITY_INSPECTIONS: 'Quality_Inspections', QUALITY_NCR: 'Quality_NCR',
      QUALITY_ACTIONS: 'Quality_Actions', QUALITY_ACCEPTANCE: 'Quality_Acceptance',
      EVM_COST_BASELINES: 'EVM_Cost_Baselines', EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence',
      EVM_ACTUAL_COSTS: 'EVM_Actual_Costs', EVM_PERIOD_CONTROLS: 'EVM_Period_Controls',
      EVM_PERIOD_SNAPSHOTS: 'EVM_Period_Snapshots'
    } },
    assertPermission_: (module, action, projectId) => {
      permissionCalls.push([module, action, projectId]);
      if (options && options.deny) throw new Error('Permission Denied');
      return { email: 'pm@example.test', permissions: { Projects: { export: true } }, assignedProjectIds: ['P-1'] };
    },
    getTableRecords_: tab => {
      reads.push(tab);
      if (options && options.readErrorTab === tab) throw new Error('simulated source read failure');
      return rowsByTab[tab] || [];
    },
    getMasterSpreadsheet_: () => ({
      getSheetByName: tab => (options && options.missingTabs || []).includes(tab) ? null : ({})
    }),
    convertRecordsToCsv_: rows => JSON.stringify(rows),
    writeAuditLog_: (...args) => audits.push(args),
    isPhase12AdminCtx_: () => false,
    resolvePhase12TabName_: kind => kind,
    resolvePhase10PermCtx_: () => ({ email: 'pm@example.test' }),
    assertUniqueProcurementIdsForRollup_: rows => assertUniqueExportRows(rows, 'Procurement_ID', 'Procurement CSV export'),
    assertUniqueFinancialIdsForRollup_: rows => assertUniqueExportRows(rows, 'Financial_ID', 'Financial CSV export'),
    assertUniqueProjectIdsForRollup_: rows => assertUniqueExportRows(rows, 'Project_ID', 'Portfolio CSV export'),
    assertUniqueWorkloadAssignmentIds_: rows => assertUniqueExportRows(rows, 'Assignment_ID', 'Team Workload CSV export')
  };
  vm.createContext(context);
  const fn = vm.runInContext('(' + exportSource + ')', context);
  let result = null, error = null;
  try { result = fn(dataset, 'P-1'); } catch (caught) { error = caught; }
  return { result, error, reads, audits, permissionCalls };
}

test('schedule CSV export includes hierarchy and baseline rows but filters every row to the selected project', () => {
  const result = runExport('schedule', {
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }, { Project_ID: 'P-2', Main_WBS_ID: 'MW-2' }],
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1' }],
    Sub_Activities: [{ Project_ID: 'P-1', Sub_Activity_ID: 'SA-1' }],
    Sub-Tasks: [{ Project_ID: 'P-1', Task_ID: 'T-1' }],
    Dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'A-1', Successor_ID: 'T-1' }],
    Baselines: [{ Project_ID: 'P-1', Baseline_ID: 'BL-1' }],
    Project_Calendar_Assignments: [{ Project_ID: 'P-1', Calendar_ID: 'CAL-1' }],
    Milestones: [{ Project_ID: 'P-1', Milestone_ID: 'M-1' }],
    Deliverables: [{ Project_ID: 'P-1', Deliverable_ID: 'D-1' }]
  });
  assert.equal(result.result.rowCount, 9);
  assert.deepEqual(JSON.parse(result.result.csvContent).map(row => row.Export_Record_Type),
    ['Main_WBS', 'Activity', 'Sub_Activity', 'Sub-Task', 'Dependency', 'Schedule_Baseline', 'Project_Calendar_Assignment', 'Milestone', 'Deliverable']);
  assert.ok(result.reads.includes('Main_WBS'));
  assert.deepEqual(result.permissionCalls, [['WBS_Schedule', 'export', 'P-1']]);
  assert.equal(result.audits.length, 1);
});

test('Quality and EVM CSV exports use their own permission domains and include project-scoped records', () => {
  const quality = runExport('quality', {
    Quality_Inspections: [{ Project_ID: 'P-1', Inspection_ID: 'I-1' }],
    Quality_NCR: [{ Project_ID: 'P-1', NCR_ID: 'N-1' }],
    Quality_Actions: [{ Project_ID: 'P-1', Quality_Action_ID: 'QA-1' }],
    Quality_Acceptance: [{ Project_ID: 'P-2', Acceptance_ID: 'Q-2' }]
  });
  assert.equal(quality.result.rowCount, 3);
  assert.deepEqual(quality.permissionCalls, [['Quality_Management', 'export', 'P-1']]);
  const evm = runExport('evm', {
    EVM_Cost_Baselines: [{ Project_ID: 'P-1', Cost_Baseline_ID: 'CB-1' }],
    EVM_Earned_Value_Evidence: [{ Project_ID: 'P-1', EV_Evidence_ID: 'EV-1' }],
    EVM_Actual_Costs: [{ Project_ID: 'P-1', Actual_Cost_ID: 'AC-1' }],
    EVM_Period_Controls: [{ Project_ID: 'P-1', EVM_Control_ID: 'PC-1' }],
    EVM_Period_Snapshots: [{ Project_ID: 'P-1', EVM_Period_ID: 'EP-1' }]
  });
  assert.equal(evm.result.rowCount, 5);
  assert.deepEqual(evm.permissionCalls, [['Financials', 'export', 'P-1']]);
});

test('Progress and weekly report exports remain separately permission-scoped', () => {
  const progress = runExport('progress', { Progress_Updates: [{ Project_ID: 'P-1', Log_ID: 'L-1' }] });
  const weekly = runExport('weekly_reports', { Weekly_Reports: [{ Project_ID: 'P-1', Report_ID: 'WR-1' }] });
  assert.deepEqual(progress.permissionCalls, [['Progress', 'export', 'P-1']]);
  assert.deepEqual(weekly.permissionCalls, [['Weekly_Reports', 'export', 'P-1']]);
  assert.equal(progress.result.rowCount, 1);
  assert.equal(weekly.result.rowCount, 1);
});

test('new scoped export paths authorize before reading source tables', () => {
  const result = runExport('schedule', { Main_WBS: [{ Project_ID: 'P-1' }] }, { deny: true });
  assert.match(result.error.message, /Permission Denied/);
  assert.equal(result.reads.length, 0);
  assert.equal(result.audits.length, 0);
});

test('both dashboard clients expose matching scoped Phase 3 export choices', () => {
  for (const [name, html] of [['main', indexHtml], ['presentation', presentationHtml]]) {
    for (const key of ['schedule', 'progress', 'weekly_reports', 'quality', 'evm']) {
      assert.ok(html.includes("exportScopedDataset('" + key + "')"), name + ' client must expose ' + key + ' export');
    }
  }
});


test('scoped schedule exports report unmigrated tabs instead of silently treating them as empty', () => {
  const result = runExport('schedule', {
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }]
  }, { missingTabs: ['Sub_Activities', 'Tasks'] });
  assert.deepEqual(Array.from(result.result.missingTabs), ['Sub_Activities', 'Tasks']);
  assert.equal(result.result.rowCount, 1);
  assert.equal(result.reads.includes('Sub_Activities'), false);
  assert.equal(result.reads.includes('Tasks'), false);
});

test('both clients warn when an export has incomplete database schema coverage', () => {
  for (const [name, html] of [['main', indexHtml], ['presentation', presentationHtml]]) {
    assert.ok(html.includes('res.missingTabs'), name + ' client must surface missing export tabs');
    assert.ok(html.includes('incomplete schema coverage'), name + ' client must explain partial export coverage');
  }
});


test('scoped exports flag missing workload, procurement, financial and portfolio source tabs', () => {
  const workload = runExport('workload', {}, { missingTabs: ['workload'] });
  assert.deepEqual(Array.from(workload.result.missingTabs), ['workload']);
  assert.equal(workload.result.rowCount, 0);
  const procurement = runExport('procurement', {}, { missingTabs: ['procurement'] });
  assert.deepEqual(Array.from(procurement.result.missingTabs), ['procurement']);
  const financials = runExport('financials', {}, { missingTabs: ['financials'] });
  assert.deepEqual(Array.from(financials.result.missingTabs), ['financials']);
  const portfolio = runExport('portfolio', {}, { missingTabs: ['projects'] });
  assert.deepEqual(Array.from(portfolio.result.missingTabs), ['projects']);
});

test('scoped exports fail rather than silently returning an empty dataset when a source read fails', () => {
  const result = runExport('schedule', {
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }]
  }, { readErrorTab: 'Activities' });
  assert.match(result.error.message, /Unable to read export source table "Activities": simulated source read failure/);
  assert.equal(result.audits.length, 0);
});


test('project module report exports reject ambiguous procurement and financial row identities after access and project scoping', () => {
  const report = extract(code, 'apiGetProjectModuleReportData');
  const permission = report.indexOf('var reportCtx = assertPermission_(spec[0], \'export\', pid);');
  const read = report.indexOf('var rows = getTableRecords_(spec[1]).filter');
  const procurement = report.indexOf("assertUniqueProcurementIdsForRollup_(rows, 'Project module report export');");
  const financial = report.indexOf("assertUniqueFinancialIdsForRollup_(rows, 'Project module report export');");
  const sanitize = report.indexOf('rows = rows.map(function(r)');
  assert.ok(permission >= 0 && read > permission && procurement > read && financial > procurement && sanitize > financial,
    'exports must authorize first, scope rows, reject missing/duplicate source identities, then project output fields');
  assert.match(report, /spec\[0\] === 'Procurement_Logistics'/);
  assert.match(report, /spec\[0\] === 'Financial_Monitoring'/);
});


test('scoped Procurement and Financial CSV exports reject ambiguous source IDs before serialization', () => {
  const exportFn = extract(code, 'apiExportScopedDatasetCsv');
  const procurementFilter = exportFn.indexOf("rows = readExportRows(resolvePhase12TabName_('procurement')).filter");
  const procurementGuard = exportFn.indexOf("assertUniqueProcurementIdsForRollup_(rows, 'Procurement CSV export');");
  const financialFilter = exportFn.indexOf("rows = readExportRows(resolvePhase12TabName_('financials')).filter");
  const financialGuard = exportFn.indexOf("assertUniqueFinancialIdsForRollup_(rows, 'Financial CSV export');");
  const serialize = exportFn.indexOf('const csvText = convertRecordsToCsv_(rows);');
  assert.ok(procurementFilter >= 0 && procurementGuard > procurementFilter &&
    financialFilter > procurementFilter && financialGuard > financialFilter && serialize > financialGuard,
    'each export must scope records, validate unique source identities, and only then serialize CSV');
  assert.match(exportFn, /resolvePhase10PermCtx_\('export', pid, \['Procurement_Logistics'/);
  assert.match(exportFn, /resolvePhase10PermCtx_\('export', pid, \['Financial_Monitoring'/);
});


test('Procurement and Financial CSV exports reject missing and duplicate visible source identities', () => {
  const duplicateProcurement = runExport('procurement', {
    procurement: [
      { Project_ID: 'P-1', Procurement_ID: 'PROC-1' },
      { Project_ID: 'P-1', Procurement_ID: 'PROC-1' }
    ]
  });
  assert.match(duplicateProcurement.error.message, /duplicate Procurement_ID/);
  const missingProcurement = runExport('procurement', {
    procurement: [{ Project_ID: 'P-1', Procurement_ID: '' }]
  });
  assert.match(missingProcurement.error.message, /missing Procurement_ID/);

  const duplicateFinancial = runExport('financials', {
    financials: [
      { Project_ID: 'P-1', Financial_ID: 'FIN-1' },
      { Project_ID: 'P-1', Financial_ID: 'FIN-1' }
    ]
  });
  assert.match(duplicateFinancial.error.message, /duplicate Financial_ID/);
  const missingFinancial = runExport('financials', {
    financials: [{ Project_ID: 'P-1', Financial_ID: '' }]
  });
  assert.match(missingFinancial.error.message, /missing Financial_ID/);
});


test('portfolio CSV export rejects duplicate visible Project_ID values before serialization', () => {
  const duplicatePortfolio = runExport('portfolio', {
    projects: [
      { Project_ID: 'P-1', Project_Name: 'Project One' },
      { Project_ID: 'P-1', Project_Name: 'Duplicate Project One' }
    ]
  });
  assert.match(duplicatePortfolio.error.message, /duplicate Project_ID/);
  const exportFn = extract(code, 'apiExportScopedDatasetCsv');
  const filter = exportFn.indexOf('rows = allProjs.filter');
  const guard = exportFn.indexOf("assertUniqueProjectIdsForRollup_(rows, 'Portfolio CSV export');");
  const serialize = exportFn.indexOf('const csvText = convertRecordsToCsv_(rows);');
  assert.ok(filter >= 0 && guard > filter && serialize > guard,
    'portfolio project identity validation must follow visibility filtering and precede CSV serialization');
});
