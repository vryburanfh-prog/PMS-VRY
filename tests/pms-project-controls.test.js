'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPmsProjectControlsReport, buildPmsProjectControlsReportFromApi, buildPmsPortfolioControlsSummary } = require('../src/pms-project-controls');

const project = { Project_ID: 'P-1', Project_Name: 'Sample' };
const activities = [
  { Project_ID: 'P-1', Activity_ID: 'A', Baseline_Duration: 2, Activity_Weight: 60, Planned_Progress: 50, Actual_Progress: 40, Baseline_Start_Date: '2026-01-01', Baseline_Finish_Date: '2026-01-03' },
  { Project_ID: 'P-1', Activity_ID: 'B', Baseline_Duration: 3, Activity_Weight: 40, Planned_Progress: 25, Actual_Progress: 20, Baseline_Start_Date: '2026-01-03', Baseline_Finish_Date: '2026-01-06' }
];
const dependencies = [{ Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE' }];
const baseline = { Project_ID: 'P-1', Baseline_ID: 'BL-001', Revision_Number: 1, Baseline_Name: 'Approved', Approved_Date: '2026-01-01',
  Snapshot_JSON: JSON.stringify({ activities: activities.map(x => ({ ...x })) }) };

test('adapts real PMS activity, dependency, baseline and financial row fields', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies, baselines: [baseline],
    financialItems: [{ Project_ID: 'P-1', Budget_Amount: 1000, Committed_Amount: 400, Actual_Spend: 300 }]
  });
  assert.equal(report.schedule.durationInWorkingDays, 5);
  assert.deepEqual(report.schedule.criticalActivities, ['A', 'B']);
  assert.equal(report.progress.planned.value, 40);
  assert.equal(report.progress.actual.value, 32);
  assert.equal(report.progress.variancePercentagePoints, -8);
  assert.equal(report.baseline.id, 'BL-001');
  assert.equal(report.baselineComparison.every(x => x.hasSnapshotMatch), true);
  assert.equal(report.finance.remainingBudgetAfterActual, 700);
  assert.ok(report.warnings.some(x => x.includes('EVM is unavailable:')));
});

test('EVM remains unavailable without approved time-phased valuation provenance', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies
  });
  assert.equal(report.evm.available, false);
  assert.match(report.evm.reason, /No approved time-phased cost baseline/);
});

test('EVM becomes available only with approved baseline, period values and evidence', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies,
    evmPeriod: {
      baseline: { baselineId: 'BL-COST-1', revision: 1, status: 'Approved',
        timePhased: true, currencyCode: 'PHP', bac: 1000000,
        periods: [
          { controlPeriod: '2026-02', startDate: '2026-02-01', endDate: '2026-02-28', plannedValue: 100000 },
          { controlPeriod: '2026-03', startDate: '2026-03-01', endDate: '2026-03-31', plannedValue: 900000 }
        ] },
      controlPeriod: '2026-02', periodStart: '2026-02-01', periodEnd: '2026-02-28',
      asOfDate: '2026-02-28', measurementMethod: 'Accepted Quantity',
      earnedValueEvidenceIds: ['QA-1'], actualCostSource: 'Approved cost ledger',
      pv: 100000, ev: 90000, ac: 95000
    }
  });
  assert.equal(report.evm.available, true);
  assert.equal(report.evm.metrics.spi.value, 0.9);
  assert.equal(report.evm.metrics.cpi.value, 90000 / 95000);
});

test('accepted-quantity progress rolls up only approved quality acceptance records', () => {
  const acceptedProject = { ...project, Progress_Method: 'Accepted Quantity-Based Accomplishment' };
  const acceptedActivities = [
    { ...activities[0], Target_Quantity: 100 },
    { ...activities[1], Target_Quantity: 50 }
  ];
  const qualityAcceptances = [
    { Project_ID: 'P-1', Acceptance_ID: 'QA-1', Activity_ID: 'A', Accepted_Quantity: 40, Status: 'Accepted' },
    { Project_ID: 'P-1', Acceptance_ID: 'QA-2', Activity_ID: 'B', Accepted_Quantity: 25, Status: 'Accepted' },
    { Project_ID: 'P-1', Acceptance_ID: 'QA-3', Activity_ID: 'A', Accepted_Quantity: 50, Status: 'Pending' }
  ];
  const report = buildPmsProjectControlsReport({
    project: acceptedProject, statusDate: '2026-02-01', activities: acceptedActivities,
    dependencies, qualityAcceptances
  });
  assert.equal(report.progress.actual.available, true);
  assert.equal(report.progress.actual.value, 43.33);
  assert.equal(report.progress.planned.value, 41.67);
});

test('accepted-quantity progress fails closed when quality permission or accepted records are invalid', () => {
  const acceptedProject = { ...project, Progress_Method: 'Accepted Quantity-Based Accomplishment' };
  const acceptedActivities = activities.map(row => ({ ...row, Target_Quantity: 100 }));
  const denied = buildPmsProjectControlsReport({
    project: acceptedProject, statusDate: '2026-02-01', activities: acceptedActivities,
    dependencies, qualityAcceptances: null
  });
  assert.equal(denied.progress.actual.available, false);
  assert.match(denied.progress.actual.reason, /Quality Management permission/);
  const crossProject = buildPmsProjectControlsReport({
    project: acceptedProject, statusDate: '2026-02-01', activities: acceptedActivities,
    dependencies, qualityAcceptances: [
      { Project_ID: 'P-2', Acceptance_ID: 'QA-1', Activity_ID: 'A', Accepted_Quantity: 5, Status: 'Accepted' }
    ]
  });
  assert.equal(crossProject.progress.actual.available, false);
  const noAcceptance = buildPmsProjectControlsReport({
    project: acceptedProject, statusDate: '2026-02-01', activities: acceptedActivities,
    dependencies, qualityAcceptances: []
  });
  assert.equal(noAcceptance.progress.actual.value, 0);
});

test('API adapter gates accepted-quantity progress on Quality Management permission', () => {
  const apiData = {
    success: true, project: { ...project, Progress_Method: 'Accepted Quantity-Based Accomplishment' },
    statusDate: '2026-02-01', activities: activities.map(row => ({ ...row, Target_Quantity: 100 })),
    mainWbs: [], subWbs: [], dependencies: [],
    qualityAcceptances: [{ Project_ID: 'P-1', Acceptance_ID: 'QA-1', Activity_ID: 'A', Accepted_Quantity: 10, Status: 'Accepted' }],
    access: { schedule: true, qualityManagement: false, financialMonitoring: false }
  };
  const denied = buildPmsProjectControlsReportFromApi(apiData);
  assert.equal(denied.progress.actual.available, false);
  const allowed = buildPmsProjectControlsReportFromApi({
    ...apiData, access: { ...apiData.access, qualityManagement: true }
  });
  assert.equal(allowed.progress.actual.available, true);
  assert.equal(allowed.progress.actual.value, 5);
});

test('CPM calendar dates are unavailable without an explicit project calendar', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies
  });
  assert.equal(report.schedule.calendar.available, false);
  assert.match(report.schedule.calendar.reason, /No explicit versioned project calendar/);
  assert.equal(report.schedule.calendarDates, undefined);
});

test('CPM offsets map to inclusive Gantt dates only with an explicit versioned calendar', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies,
    projectStartDate: '2026-01-01',
    calendar: {
      calendarId: 'CAL-TEST', version: 1, timeZone: 'Asia/Manila',
      workingDays: [1, 2, 3, 4, 5], hoursPerDay: 8,
      holidays: ['2026-01-01'], exceptions: []
    }
  });
  assert.equal(report.schedule.calendar.available, true);
  assert.equal(report.schedule.calendar.calendarId, 'CAL-TEST');
  const dates = new Map(report.schedule.calendarDates.map(row => [row.activityId, row]));
  assert.equal(dates.get('A').earlyStartDate, '2026-01-02');
  assert.equal(dates.get('A').earlyFinishDate, '2026-01-05');
  assert.equal(dates.get('B').earlyStartDate, '2026-01-06');
  assert.equal(dates.get('B').earlyFinishDate, '2026-01-08');
});

test('invalid project calendar is reported unavailable without inventing calendar dates', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities, dependencies,
    projectStartDate: '2026-01-01',
    calendar: { calendarId: 'BAD', version: 1, timeZone: 'Invalid/Zone',
      workingDays: [1, 2, 3, 4, 5], hoursPerDay: 8, holidays: [], exceptions: [] }
  });
  assert.equal(report.schedule.calendar.available, false);
  assert.match(report.schedule.calendar.reason, /IANA timezone/);
  assert.equal(report.schedule.calendarDates, undefined);
});

test('rejects cross-project dependencies and unsupported relationship types', () => {
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'OTHER', Successor_ID: 'B', Dependency_Type: 'FS' }]
  }), /outside the active project schedule/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Dependency_Type: 'XX' }]
  }), /must be FS, SS, FF, or SF/);
});

test('project controls adapter applies relationship types and signed whole-working-day lag/lead', () => {
  const ss = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
      Dependency_Type: 'SS', Lag_Or_Lead_Days: 1 }]
  });
  const ssById = new Map(ss.schedule.activities.map(item => [item.id, item]));
  assert.equal(ss.schedule.durationInWorkingDays, 4);
  assert.equal(ssById.get('B').es, 1);
  assert.equal(ssById.get('B').ef, 4);

  const fsLead = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B',
      Dependency_Type: 'FS', Lag_Or_Lead_Days: -1 }]
  });
  const leadById = new Map(fsLead.schedule.activities.map(item => [item.id, item]));
  assert.equal(leadById.get('B').es, 1);
  assert.equal(fsLead.schedule.durationInWorkingDays, 4);
});

test('isolates projects and ignores archived activities and inactive dependencies', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01',
    activities: [...activities, { Project_ID: 'P-1', Activity_ID: 'ARCH', Is_Archived: 'TRUE' },
      { Project_ID: 'P-2', Activity_ID: 'OTHER', Baseline_Duration: 1 }],
    dependencies: [{ Project_ID: 'P-1', Predecessor_ID: 'A', Successor_ID: 'B', Is_Active: 'FALSE' }]
  });
  assert.equal(report.schedule.activities.length, 2);
  assert.deepEqual(report.schedule.criticalActivities, ['B']);
});

test('weighted progress is unavailable when any activity weight or progress value is missing or invalid', () => {
  const missingActual = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01',
    activities: [activities[0], { ...activities[1], Actual_Progress: '' }]
  });
  assert.equal(missingActual.progress.actual.available, false);
  assert.equal(missingActual.progress.actual.value, null);
  assert.match(missingActual.progress.actual.reason, /missing or outside/);

  const invalidProgress = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01',
    activities: [activities[0], { ...activities[1], Planned_Progress: 101 }]
  });
  assert.equal(invalidProgress.progress.planned.available, false);
  assert.equal(invalidProgress.progress.planned.value, null);

  const missingWeight = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01',
    activities: [activities[0], { ...activities[1], Activity_Weight: '' }]
  });
  assert.equal(missingWeight.progress.actual.available, false);
  assert.match(missingWeight.progress.actual.reason, /Activity_Weight/);
});

test('API adapter withholds EVM when schedule or financial permission is absent', () => {
  const evmPeriod = {
    baseline: { baselineId: 'BL-COST-1', revision: 1, status: 'Approved',
      timePhased: true, currencyCode: 'PHP', bac: 1000000,
      periods: [
        { controlPeriod: '2026-02', startDate: '2026-02-01', endDate: '2026-02-28', plannedValue: 100000 },
        { controlPeriod: '2026-03', startDate: '2026-03-01', endDate: '2026-03-31', plannedValue: 900000 }
      ] },
    controlPeriod: '2026-02', periodStart: '2026-02-01', periodEnd: '2026-02-28',
    asOfDate: '2026-02-28', measurementMethod: 'Accepted Quantity',
    earnedValueEvidenceIds: ['QA-1'], actualCostSource: 'Approved cost ledger',
    pv: 100000, ev: 90000, ac: 95000
  };
  const restricted = buildPmsProjectControlsReportFromApi({
    success: true, project, statusDate: '2026-02-01', evmPeriod,
    access: { schedule: true, financialMonitoring: false }
  });
  assert.equal(restricted.evm.available, false);
  const authorized = buildPmsProjectControlsReportFromApi({
    success: true, project, statusDate: '2026-02-01', evmPeriod,
    access: { schedule: true, financialMonitoring: true }
  });
  assert.equal(authorized.evm.available, true);
});

test('reports missing baseline and missing weights as data-quality gaps', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01',
    activities: activities.map(x => ({ ...x, Activity_Weight: 0 }))
  });
  assert.equal(report.progress.actual.available, false);
  assert.equal(report.baseline, null);
  assert.ok(report.warnings.length >= 3);
});


function hierarchyInput(method) {
  return {
    project: { Project_ID: 'P-1', Project_Name: 'Hierarchy sample', Progress_Method: method },
    statusDate: '2026-02-01',
    mainWbs: [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1', WBS_Weight: 100, Target_Quantity: 100, Baseline_Duration: 10 }],
    subWbs: [{ Project_ID: 'P-1', Sub_WBS_ID: 'S-1', Parent_Main_WBS_ID: 'M-1',
      WBS_Weight: 40, Target_Quantity: 40, Baseline_Duration: 4 }],
    activities: [
      { Project_ID: 'P-1', Activity_ID: 'A-SUB', Main_WBS_ID: 'M-1', Sub_WBS_ID: 'S-1',
        Activity_Weight: 100, Target_Quantity: 40, Actual_Quantity: 20, Baseline_Duration: 4,
        Planned_Progress: 60, Actual_Progress: 10 },
      { Project_ID: 'P-1', Activity_ID: 'A-DIRECT', Main_WBS_ID: 'M-1',
        Activity_Weight: 60, Target_Quantity: 60, Actual_Quantity: 30, Baseline_Duration: 6,
        Planned_Progress: 40, Actual_Progress: 10 }
    ]
  };
}

test('approved activity weights roll up consistently through Sub WBS, Main WBS and Project', () => {
  const report = buildPmsProjectControlsReport(hierarchyInput('Approved Activity Weights'));
  assert.equal(report.progress.planned.available, true);
  assert.equal(report.progress.planned.value, 48);
  assert.equal(report.progress.actual.value, 10);
});

test('quantity-based accomplishment uses quantities as weights and actual quantity as earned progress', () => {
  const report = buildPmsProjectControlsReport(hierarchyInput('Quantity-Based Accomplishment'));
  assert.equal(report.progress.planned.value, 48);
  assert.equal(report.progress.actual.value, 50);
});

test('duration-based weighting uses baseline duration at each WBS level', () => {
  const report = buildPmsProjectControlsReport(hierarchyInput('Duration-Based Weighting'));
  assert.equal(report.progress.planned.value, 48);
  assert.equal(report.progress.actual.value, 10);
});

test('manually approved WBS weights require complete 100-percent sibling allocations', () => {
  const input = hierarchyInput('Manually Approved WBS Weights');
  const valid = buildPmsProjectControlsReport(input);
  assert.equal(valid.progress.planned.value, 48);
  assert.equal(valid.progress.actual.value, 10);

  const invalid = buildPmsProjectControlsReport({
    ...input,
    activities: input.activities.map(row => row.Activity_ID === 'A-DIRECT'
      ? { ...row, Activity_Weight: 50 } : row)
  });
  assert.equal(invalid.progress.planned.available, false);
  assert.equal(invalid.progress.actual.available, false);
  assert.match(invalid.progress.actual.reason, /total exactly 100/);
});

test('hierarchical progress is unavailable when a child references a missing or cross-project parent', () => {
  const input = hierarchyInput('Approved Activity Weights');
  input.subWbs[0].Parent_Main_WBS_ID = 'M-OTHER';
  const report = buildPmsProjectControlsReport(input);
  assert.equal(report.progress.planned.available, false);
  assert.equal(report.progress.actual.available, false);
  assert.match(report.progress.actual.reason, /cross-project Main WBS parent/);
});

test('permission-aware API adapter passes the authorized WBS hierarchy and selected method to progress calculation', () => {
  const input = hierarchyInput('Quantity-Based Accomplishment');
  const report = buildPmsProjectControlsReportFromApi({
    success: true,
    project: input.project,
    statusDate: input.statusDate,
    access: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true },
    mainWbs: input.mainWbs,
    subWbs: input.subWbs,
    activities: input.activities,
    dependencies: [],
    baselines: [],
    milestones: [],
    risks: [],
    issues: [],
    financialItems: []
  });
  assert.equal(report.progress.planned.value, 48);
  assert.equal(report.progress.actual.value, 50);
  assert.equal(report.availability.schedule, true);
});

test('reports schedule slippage, overdue milestones and financial overruns', () => {
  const delayedActivities = activities.map((row, index) => ({
    ...row,
    Forecast_Finish_Date: index === 0 ? '2026-01-10' : '2026-01-06',
    Actual_Finish_Date: '',
    Status: 'In Progress'
  }));
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-01-05',
    activities: delayedActivities,
    baselines: [baseline],
    milestones: [
      { Project_ID: 'P-1', Milestone_ID: 'M-1', Milestone_Name: 'Approval', Forecast_Date: '2026-01-04', Milestone_Status: 'In Progress' },
      { Project_ID: 'P-1', Milestone_ID: 'M-2', Milestone_Name: 'Handover', Forecast_Date: '2026-01-12', Milestone_Status: 'Not Started' }
    ],
    financialItems: [{ Project_ID: 'P-1', Budget_Amount: 100, Committed_Amount: 120, Actual_Spend: 130 }]
  });
  assert.equal(report.scheduleAlerts.overdueMilestoneCount, 1);
  assert.equal(report.scheduleAlerts.delayedActivityCount, 1);
  assert.equal(report.scheduleAlerts.overdueMilestones[0].id, 'M-1');
  assert.equal(report.finance.overBudget, true);
  assert.equal(report.finance.overCommitment, true);
  assert.ok(report.warnings.some(x => x.includes('Actual spending exceeds')));
});

test('project financial adapter keeps incomplete or invalid amounts unavailable', () => {
  for (const invalid of ['', 'not-a-number', -1]) {
    const report = buildPmsProjectControlsReport({
      project, statusDate: '2026-02-01', activities,
      financialItems: [{
        Project_ID: 'P-1', Budget_Amount: invalid,
        Committed_Amount: 50, Actual_Spend: 130
      }]
    });
    assert.equal(report.finance.budget, null);
    assert.equal(report.finance.overBudget, null);
    assert.equal(report.finance.overCommitment, null);
    assert.ok(report.warnings.some(message => message.includes('missing or invalid budget')));
    const summary = buildPmsPortfolioControlsSummary([{
      projectId: 'P-1', finance: report.finance,
      availability: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true },
      riskSummary: { highOrCriticalOpen: 0 }, issueSummary: { open: 0 },
      scheduleAlerts: { delayedActivityCount: 0, overdueMilestoneCount: 0 }
    }]);
    assert.equal(summary.projects[0].overBudget, null);
    assert.equal(summary.projects[0].overCommitment, null);
  }
});

test('does not flag completed milestones as overdue', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    milestones: [{ Project_ID: 'P-1', Milestone_ID: 'M-1', Forecast_Date: '2026-01-01', Milestone_Status: 'Completed' }]
  });
  assert.equal(report.scheduleAlerts.overdueMilestoneCount, 0);
});


test('summarizes open risks, high/critical exposure and unresolved issues', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    risks: [
      { Project_ID: 'P-1', Risk_ID: 'R-1', Risk_Rating: '15 - Critical', Current_Status: 'Open' },
      { Project_ID: 'P-1', Risk_ID: 'R-2', Risk_Rating: '10 - High', Current_Status: 'Mitigating' },
      { Project_ID: 'P-1', Risk_ID: 'R-3', Risk_Rating: '20 - Critical', Current_Status: 'Closed' },
      { Project_ID: 'P-2', Risk_ID: 'R-4', Risk_Rating: '25 - Critical', Current_Status: 'Open' }
    ],
    issues: [
      { Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open' },
      { Project_ID: 'P-1', Issue_ID: 'I-2', Issue_Status: 'Resolved' },
      { Project_ID: 'P-2', Issue_ID: 'I-3', Issue_Status: 'Open' }
    ]
  });
  assert.equal(report.riskSummary.total, 3);
  assert.equal(report.riskSummary.open, 2);
  assert.equal(report.riskSummary.highOrCriticalOpen, 2);
  assert.equal(report.issueSummary.total, 2);
  assert.equal(report.issueSummary.open, 1);
  assert.ok(report.warnings.some(x => x.includes('high/critical risks')));
  assert.ok(report.warnings.some(x => x.includes('open issues')));
});


test('parses numeric-only PMS risk ratings into the configured severity bands', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    risks: [
      { Project_ID: 'P-1', Risk_ID: 'R-15', Risk_Rating: '15', Current_Status: 'Open' },
      { Project_ID: 'P-1', Risk_ID: 'R-10', Risk_Rating: '10', Current_Status: 'Open' },
      { Project_ID: 'P-1', Risk_ID: 'R-05', Risk_Rating: '5', Current_Status: 'Open' }
    ]
  });
  assert.deepEqual(report.riskSummary.records.map(row => row.band), ['critical', 'high', 'medium']);
  assert.deepEqual(report.riskSummary.records.map(row => row.score), [15, 10, 5]);
  assert.equal(report.riskSummary.highOrCriticalOpen, 2);
});

test('excludes archived risks and issues from management summaries', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    risks: [{ Project_ID: 'P-1', Risk_ID: 'R-1', Risk_Rating: '15 - Critical', Current_Status: 'Open', Is_Archived: 'TRUE' }],
    issues: [{ Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open', Is_Archived: 'TRUE' }]
  });
  assert.equal(report.riskSummary.total, 0);
  assert.equal(report.issueSummary.total, 0);
});



test('adapts permission-aware Apps Script API data without treating denied modules as zero', () => {
  const apiData = {
    success: true, project, statusDate: '2026-02-01',
    access: { schedule: false, milestones: false, risks: false, issues: true, financialMonitoring: false },
    // Even if a caller accidentally supplies rows, denied module data must not
    // be converted into schedule/baseline/progress measurements.
    activities, dependencies, baselines: [baseline], milestones: null, risks: null,
    issues: [{ Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open' }],
    financialItems: null
  };
  const report = buildPmsProjectControlsReportFromApi(apiData);
  assert.equal(report.schedule, null);
  assert.equal(report.baseline, null);
  assert.equal(report.baselineComparison, null);
  assert.equal(report.progress.planned.available, false);
  assert.equal(report.progress.planned.value, null);
  assert.equal(report.progress.actual.available, false);
  assert.equal(report.progress.variancePercentagePoints, null);
  assert.equal(report.scheduleAlerts.delayedActivityCount, null);
  assert.equal(report.riskSummary, null);
  assert.equal(report.milestones, null);
  assert.equal(report.scheduleAlerts.overdueMilestoneCount, null);
  assert.equal(report.issueSummary.open, 1);
  assert.equal(report.finance, null);
  assert.equal(report.availability.schedule, false);
  assert.equal(report.availability.issues, true);
});

test('fails closed when module access flags are truthy non-booleans', () => {
  const report = buildPmsProjectControlsReportFromApi({
    success: true, project, statusDate: '2026-02-01',
    access: { schedule: 'false', milestones: 1, risks: 'true', issues: true, financialMonitoring: 'yes' },
    activities, dependencies, baselines: [baseline],
    milestones: [{ Project_ID: 'P-1', Milestone_ID: 'M-1', Forecast_Date: '2026-01-01' }],
    risks: [{ Project_ID: 'P-1', Risk_ID: 'R-1', Risk_Rating: '15 - Critical', Current_Status: 'Open' }],
    issues: [{ Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open' }],
    financialItems: [{ Project_ID: 'P-1', Budget_Amount: 1000, Committed_Amount: 500, Actual_Spend: 300 }]
  });
  assert.equal(report.availability.schedule, false);
  assert.equal(report.availability.milestones, false);
  assert.equal(report.availability.risks, false);
  assert.equal(report.availability.issues, true);
  assert.equal(report.availability.financialMonitoring, false);
  assert.equal(report.schedule, null);
  assert.equal(report.riskSummary, null);
  assert.equal(report.milestones, null);
  assert.equal(report.issueSummary.open, 1);
  assert.equal(report.finance, null);
});


test('adapts all authorized Apps Script datasets into a controls report', () => {
  const report = buildPmsProjectControlsReportFromApi({
    success: true, project, statusDate: '2026-02-01',
    access: { schedule: true, milestones: true, risks: true, issues: true, financialMonitoring: true },
    activities, dependencies, baselines: [baseline],
    milestones: [{ Project_ID: 'P-1', Milestone_ID: 'M-1', Forecast_Date: '2026-01-01', Milestone_Status: 'In Progress' }],
    risks: [{ Project_ID: 'P-1', Risk_ID: 'R-1', Risk_Rating: '15 - Critical', Current_Status: 'Open' }],
    issues: [{ Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open' }],
    financialItems: [{ Project_ID: 'P-1', Budget_Amount: 1000, Committed_Amount: 500, Actual_Spend: 300 }]
  });
  assert.equal(report.availability.schedule, true);
  assert.equal(report.schedule.durationInWorkingDays, 5);
  assert.equal(report.riskSummary.highOrCriticalOpen, 1);
  assert.equal(report.issueSummary.open, 1);
  assert.equal(report.scheduleAlerts.overdueMilestoneCount, 1);
  assert.equal(report.finance.budget, 1000);
});

test('portfolio summaries preserve unavailable module values as null', () => {
  const summary = buildPmsPortfolioControlsSummary([{
    projectId: 'P-1',
    availability: { schedule: false, milestones: false, risks: false, issues: true, financialMonitoring: false },
    riskSummary: null, issueSummary: { open: 2 },
    scheduleAlerts: { overdueMilestoneCount: null, delayedActivityCount: 0 },
    finance: null
  }]);
  const row = summary.projects[0];
  assert.equal(row.highOrCriticalOpenRisks, null);
  assert.equal(row.overdueMilestones, null);
  assert.equal(row.openIssues, 2);
  assert.equal(row.overBudget, null);
  assert.equal(summary.highOrCriticalOpenRisks, null);
  assert.equal(summary.overdueMilestones, null);
  assert.equal(summary.openIssues, 2);
});

test('portfolio financial exception counts remain unavailable when no project has financial data', () => {
  const summary = buildPmsPortfolioControlsSummary([
    { projectId: 'P-1', availability: { financialMonitoring: false }, finance: null },
    { projectId: 'P-2', availability: { financialMonitoring: false }, finance: null }
  ]);
  assert.equal(summary.projectsOverBudget, null);
  assert.equal(summary.projectsOverCommitted, null);
});

test('portfolio financial exception counts distinguish zero from unavailable projects', () => {
  const summary = buildPmsPortfolioControlsSummary([
    { projectId: 'P-1', finance: { overBudget: false, overCommitment: false } },
    { projectId: 'P-2', finance: null }
  ]);
  assert.equal(summary.projectsOverBudget, 0);
  assert.equal(summary.projectsOverCommitted, 0);
});

test('continues risk and issue reporting when an authorized schedule has no activities', () => {
  const report = buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities: [],
    risks: [{ Project_ID: 'P-1', Risk_ID: 'R-1', Risk_Rating: '15 - Critical', Current_Status: 'Open' }],
    issues: [{ Project_ID: 'P-1', Issue_ID: 'I-1', Issue_Status: 'Open' }]
  });
  assert.equal(report.schedule, null);
  assert.equal(report.riskSummary.highOrCriticalOpen, 1);
  assert.equal(report.issueSummary.open, 1);
  assert.ok(report.warnings.some(message => message.includes('No active schedule activities')));
});

test('builds a portfolio dashboard summary from project-scoped reports', () => {
  const summary = buildPmsPortfolioControlsSummary([
    { projectId: 'P-1', projectName: 'One',
      riskSummary: { highOrCriticalOpen: 2 }, issueSummary: { open: 1 },
      scheduleAlerts: { overdueMilestoneCount: 1, delayedActivityCount: 3 },
      finance: { overBudget: true, overCommitment: false } },
    { projectId: 'P-2', projectName: 'Two',
      riskSummary: { highOrCriticalOpen: 0 }, issueSummary: { open: 0 },
      scheduleAlerts: { overdueMilestoneCount: 0, delayedActivityCount: 0 },
      finance: null }
  ]);
  assert.equal(summary.projectCount, 2);
  assert.equal(summary.projectsWithAlerts, 1);
  assert.equal(summary.highOrCriticalOpenRisks, 2);
  assert.equal(summary.openIssues, 1);
  assert.equal(summary.overdueMilestones, 1);
  assert.equal(summary.delayedActivities, 3);
  assert.equal(summary.projectsOverBudget, 1);
  assert.equal(summary.projects[1].hasFinancialData, false);
});

test('rejects duplicate project reports in portfolio aggregation', () => {
  assert.throws(() => buildPmsPortfolioControlsSummary([
    { projectId: 'P-1' }, { projectId: 'P-1' }
  ]), /Duplicate project report/);
});

test('rejects impossible calendar dates instead of normalizing them', () => {
  assert.throws(() => buildPmsProjectControlsReport({ project, statusDate: '2026-02-31', activities }), /real calendar date/);
  assert.throws(() => buildPmsProjectControlsReport({ project, statusDate: '2025-02-29', activities }), /real calendar date/);
  assert.doesNotThrow(() => buildPmsProjectControlsReport({ project, statusDate: '2024-02-29', activities }));
});

test('validates status date and malformed baseline JSON', () => {
  assert.throws(() => buildPmsProjectControlsReport({ project, statusDate: '02/01/2026', activities }), /YYYY-MM-DD/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: '{bad' }]
  }), /Snapshot_JSON is invalid/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: JSON.stringify({}) }]
  }), /no activities array/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: JSON.stringify({ activities: [
      { Activity_ID: 'A' }, { Activity_ID: 'A' }
    ] }) }]
  }), /duplicate Activity_ID/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: JSON.stringify({ activities: [{}] }) }]
  }), /without Activity_ID/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: 'null' }]
  }), /snapshot is invalid/);
  assert.throws(() => buildPmsProjectControlsReport({
    project, statusDate: '2026-02-01', activities,
    baselines: [{ Project_ID: 'P-1', Revision_Number: 2, Snapshot_JSON: '' }]
  }), /no Snapshot_JSON/);
});
