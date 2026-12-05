'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const requestStart = source.indexOf('const API_V2_REQUEST_SCHEMAS_');
const objectStart = source.indexOf('const API_V2_OBJECT_SCHEMAS_', requestStart);
const validatorStart = source.indexOf('function validateApiV2Request_(', objectStart);
const validatorOpen = source.indexOf('{', validatorStart);
let depth = 0, validatorEnd = -1;
for (let i = validatorOpen; i < source.length; i += 1) {
  if (source[i] === '{') depth += 1;
  if (source[i] === '}') {
    depth -= 1;
    if (depth === 0) { validatorEnd = i + 1; break; }
  }
}
assert.ok(requestStart >= 0 && objectStart > requestStart && validatorEnd > validatorStart);
const responseSchemaStart = source.indexOf('const API_V2_RESPONSE_SCHEMAS_');
const responseValidatorStart = source.indexOf('function validateApiV2Response_(', responseSchemaStart);
const responseValidatorOpen = source.indexOf('{', responseValidatorStart);
let responseDepth = 0, responseValidatorEnd = -1;
for (let i = responseValidatorOpen; i < source.length; i += 1) {
  if (source[i] === '{') responseDepth += 1;
  if (source[i] === '}') {
    responseDepth -= 1;
    if (responseDepth === 0) { responseValidatorEnd = i + 1; break; }
  }
}
assert.ok(responseSchemaStart >= 0 && responseValidatorEnd > responseValidatorStart);
const context = vm.createContext({});
vm.runInContext(
  source.slice(requestStart, objectStart) +
  source.slice(objectStart, validatorStart) +
  source.slice(validatorStart, validatorEnd) +
  source.slice(responseSchemaStart, responseValidatorStart) +
  source.slice(responseValidatorStart, responseValidatorEnd),
  context
);

test('V2 Quality Acceptance contract accepts one child execution target and validates quantity fields', () => {
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Sub_Activity_ID: 'SA-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12,
    Unit: 'm', evidenceIds: ['DOC-1']
  }]), true);
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Activity_ID: 'A-1', Sub_Activity_ID: 'SA-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), /exactly one Activity/);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Sub_Activity_ID: 'SA-1', Task_ID: 'T-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 12
  }]), /exactly one Activity/);
  assert.throws(() => context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Task_ID: 'T-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: ''
  }]), /Missing required field Accepted_Quantity/);
  assert.equal(context.validateApiV2Request_('apiRecordQualityAcceptance', ['P-1', {
    Activity_ID: 'A-1', WBS_ID: '', Unit: '', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 1
  }]), true);
});

test('V2 EVM evidence contract accepts child references and rejects ambiguous child targets', () => {
  const payload = {
    Measurement_Method: 'Physical Measurement', Evidence_Date: '2026-12-04',
    Control_Period: '2026-12', Earned_Value_Amount: 100, Currency_Code: 'PHP',
    Task_ID: 'T-1', Source_Acceptance_ID: 'QACC-1'
  };
  assert.equal(context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', payload]), true);
  assert.equal(context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
    ...payload, Activity_ID: '', WBS_ID: '', Sub_Activity_ID: ''
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateEvmEarnedValueEvidence', ['P-1', {
    ...payload, Sub_Activity_ID: 'SA-1'
  }]), /cannot identify both a Sub-Activity and a Task/);
});

test('V2 execution dependency schema permits an empty predecessor to clear a managed link', () => {
  assert.equal(context.validateApiV2Request_('apiSaveExecutionDependency', ['P-1', {
    Predecessor_ID: '', Successor_ID: 'T-2', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0
  }]), true);
});


test('V2 nested schemas validate required workload, procurement and financial fields', () => {
  assert.equal(context.validateApiV2Request_('apiSaveTeamWorkloadAssignment', ['P-1', {
    Employee_Name: 'Engineer A', Workload_Allocation_Pct: 50, Main_WBS_ID: 'WBS-1', Sub_WBS_ID: ''
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveTeamWorkloadAssignment', ['P-1', {
    Workload_Allocation_Pct: 50
  }]), /Missing required field Employee_Name/);
  assert.throws(() => context.validateApiV2Request_('apiSaveTeamWorkloadAssignment', ['P-1', {
    Employee_Name: 'Engineer A', Workload_Allocation_Pct: 'many'
  }]), /Invalid number field Workload_Allocation_Pct/);

  assert.equal(context.validateApiV2Request_('apiSaveProcurementItem', ['P-1', {
    Item_Description: 'Fiber cable', Quantity: 10, Unit_Cost: 25, Main_WBS_ID: 'WBS-1'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveProcurementItem', ['P-1', {
    Item_Description: 'Fiber cable', Quantity: 'ten'
  }]), /Invalid number field Quantity/);

  assert.equal(context.validateApiV2Request_('apiSaveFinancialItem', ['P-1', {
    Cost_Category: 'Materials', Budget_Amount: 1000, Committed_Amount: 250, Actual_Spend: 125
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveFinancialItem', ['P-1', {
    Budget_Amount: 1000
  }]), /Missing required field Cost_Category/);
});

test('V2 nested schemas validate Unified Action and quality inspection/NCR required fields', () => {
  assert.equal(context.validateApiV2Request_('apiUpsertUnifiedAction', ['P-1', {
    sourceModule: 'WBS_Schedule', sourceRecordId: 'ACT-1', title: 'Resolve interface issue',
    owner: 'owner@example.com', priority: 'High', dueDate: '2026-12-10', status: 'Open'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiUpsertUnifiedAction', ['P-1', {
    Source_Module: 'WBS_Schedule', Source_Record_ID: 'ACT-1', Title: 'Resolve interface issue'
  }]), /Missing required field Owner_Email/);

  assert.equal(context.validateApiV2Request_('apiSaveQualityInspection', ['P-1', {
    inspectionType: 'Incoming Material', activityId: 'ACT-1', evidenceIds: ['DOC-1']
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveQualityInspection', ['P-1', {
    Activity_ID: 'ACT-1'
  }]), /Missing required field Inspection_Type/);

  assert.equal(context.validateApiV2Request_('apiCreateQualityNcr', ['P-1', {
    description: 'Damaged material', severity: 'Major', inspectionId: 'INSP-1'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateQualityNcr', ['P-1', {
    Description: 'Damaged material'
  }]), /Missing required field Severity/);
});


test('V2 Quality corrective action schema validates NCR, owner and verification fields', () => {
  assert.equal(context.validateApiV2Request_('apiCreateQualityAction', ['P-1', {
    ncrId: 'NCR-1', actionType: 'Corrective', description: 'Replace damaged connector',
    ownerEmail: 'qa@example.com', dueDate: '2026-12-12', verificationMethod: 'Reinspection'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateQualityAction', ['P-1', {
    NCR_ID: 'NCR-1', Action_Type: 'Corrective', Description: 'Replace damaged connector',
    Owner_Email: 'qa@example.com', Due_Date: '2026-12-12'
  }]), /Missing required field Verification_Method/);
});


test('V2 EVM baseline schema requires currency, BAC and time-phased periods', () => {
  assert.equal(context.validateApiV2Request_('apiCreateEvmCostBaseline', ['P-1', {
    Currency_Code: 'PHP', Budget_At_Completion: 125000,
    Time_Phased_Periods: [{ controlPeriod: '2026-12', startDate: '2026-12-01', endDate: '2026-12-31', plannedValue: 125000 }]
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateEvmCostBaseline', ['P-1', {
    Currency_Code: 'PHP', Budget_At_Completion: 125000
  }]), /Missing required field Time_Phased_Periods/);
  assert.throws(() => context.validateApiV2Request_('apiCreateEvmCostBaseline', ['P-1', {
    Currency_Code: 'PHP', Budget_At_Completion: 'unknown', Time_Phased_Periods: []
  }]), /Invalid number field Budget_At_Completion/);
});

test('V2 EVM period-control schema validates all reconciliation declarations and calculation basis', () => {
  const control = {
    Control_Period: '2026-12', Currency_Code: 'PHP', As_Of_Date: '2026-12-31',
    Period_Start: '2026-12-01', Period_End: '2026-12-31', Measurement_Method: 'Physical Measurement',
    Declared_EV_Evidence_Count: 2, Declared_Earned_Value_Total: 1000,
    Declared_Actual_Cost_Count: 3, Declared_Actual_Cost_Total: 800,
    Reconciliation_Note: 'All approved source records reconciled.', Evidence_Document_IDs: ['DOC-1']
  };
  assert.equal(context.validateApiV2Request_('apiSubmitEvmPeriodControl', ['P-1', control]), true);
  assert.throws(() => context.validateApiV2Request_('apiSubmitEvmPeriodControl', ['P-1', {
    ...control, Declared_Actual_Cost_Count: 'three'
  }]), /Invalid number field Declared_Actual_Cost_Count/);
  assert.throws(() => context.validateApiV2Request_('apiSubmitEvmPeriodControl', ['P-1', {
    ...control, Reconciliation_Note: ''
  }]), /Missing required field Reconciliation_Note/);

  assert.equal(context.validateApiV2Request_('apiCalculateEvmPeriod', ['P-1', {
    Control_Period: '2026-12', Period_Start: '2026-12-01', Period_End: '2026-12-31',
    As_Of_Date: '2026-12-31', Measurement_Method: 'Physical Measurement'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCalculateEvmPeriod', ['P-1', {
    Control_Period: '2026-12', Period_Start: '2026-12-01', Period_End: '2026-12-31',
    As_Of_Date: '2026-12-31'
  }]), /Missing required field Measurement_Method/);
});


test('V2 meeting and progress-log schemas validate required fields and optional numeric inputs', () => {
  assert.equal(context.validateApiV2Request_('apiSaveMeetingRecord', ['P-1', {
    meetingType: 'Progress Review', title: 'Weekly coordination', meetingDate: '2026-12-04',
    chairEmail: 'chair@example.com', attendees: ['pm@example.com'], agenda: { items: ['Schedule'] }
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveMeetingRecord', ['P-1', {
    meetingType: 'Progress Review', meetingDate: '2026-12-04'
  }]), /Missing required field Title/);

  assert.equal(context.validateApiV2Request_('apiSaveProgressLog', ['P-1', {
    Activity_ID: 'ACT-1', Quantity_Accomplished: 12, Reported_Progress_Pct: 0
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveProgressLog', ['P-1', {
    Activity_ID: 'ACT-1', Reported_Progress_Pct: 'complete'
  }]), /Invalid number field Reported_Progress_Pct/);
});

test('V2 weekly-report schema requires a reporting week or reporting period', () => {
  assert.equal(context.validateApiV2Request_('apiSaveWeeklyReport', ['P-1', {
    Reporting_Week: '2026-W49', Overall_Planned_Progress: 80, Overall_Actual_Progress: 75
  }]), true);
  assert.equal(context.validateApiV2Request_('apiSaveWeeklyReport', ['P-1', {
    Reporting_Period: 'December 2026', Overall_Actual_Progress: 0
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveWeeklyReport', ['P-1', {
    Overall_Actual_Progress: 75
  }]), /Reporting_Week or Reporting_Period/);
  assert.throws(() => context.validateApiV2Request_('apiSaveWeeklyReport', ['P-1', {
    Reporting_Week: '2026-W49', Overall_Actual_Progress: 'unknown'
  }]), /Invalid number field Overall_Actual_Progress/);
});


test('V2 document revision schema validates identity, sequential revision input and file reference', () => {
  assert.equal(context.validateApiV2Request_('apiCreateDocumentRevision', ['P-1', {
    documentNumber: 'DOC-001', title: 'As-Built Drawing', documentType: 'Drawing',
    revision: 2, driveFileId: 'DRIVE-FILE-2', expiryDate: '2027-12-31'
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiCreateDocumentRevision', ['P-1', {
    Document_Number: 'DOC-001', Title: 'As-Built Drawing', Document_Type: 'Drawing',
    Revision: 2
  }]), /Missing required field Drive_File_ID/);
  assert.throws(() => context.validateApiV2Request_('apiCreateDocumentRevision', ['P-1', {
    Document_Number: 'DOC-001', Title: 'As-Built Drawing', Document_Type: 'Drawing',
    Revision: 'next', Drive_File_ID: 'DRIVE-FILE-2'
  }]), /Invalid number field Revision/);
});


test('V2 meeting transition schema validates conditional minutes, cancellation and decisions payloads', () => {
  assert.equal(context.validateApiV2Request_('apiTransitionMeetingRecord', [
    'P-1', 'MTG-1', 'Held', { minutes: 'Coordination completed.', decisions: { items: ['Proceed'] } }
  ]), true);
  assert.equal(context.validateApiV2Request_('apiTransitionMeetingRecord', [
    'P-1', 'MTG-1', 'Cancelled', { cancellationReason: 'Meeting superseded.' }
  ]), true);
  assert.throws(() => context.validateApiV2Request_('apiTransitionMeetingRecord', [
    'P-1', 'MTG-1', 'Held', { decisions: 'not-an-object' }
  ]), /Invalid object field Decisions_JSON/);
  assert.throws(() => context.validateApiV2Request_('apiTransitionMeetingRecord', [
    'P-1', 'MTG-1', 'Held', { minutes: 42 }
  ]), /Invalid string field Minutes/);
});

test('V2 change approval schema validates delegated approver identity, role and stage order', () => {
  assert.equal(context.validateApiV2Request_('apiRecordChangeApproval', [
    'P-1', 'CR-1', {
      stageKey: 'technical-review', order: 1, requiredRole: 'Project Manager',
      assignedTo: 'pm@example.test', status: 'Pending', dueAt: '2026-12-12',
      comments: 'Initial assignment.'
    }
  ]), true);
  assert.throws(() => context.validateApiV2Request_('apiRecordChangeApproval', [
    'P-1', 'CR-1', { stageKey: 'technical-review', order: 'first', requiredRole: 'Project Manager', assignedTo: 'pm@example.test' }
  ]), /Invalid number field Stage_Order/);
  assert.throws(() => context.validateApiV2Request_('apiRecordChangeApproval', [
    'P-1', 'CR-1', { stageKey: 'technical-review', order: 1, requiredRole: 'Project Manager' }
  ]), /Missing required field Assigned_To/);
  assert.throws(() => context.validateApiV2Request_('apiRecordChangeApproval', [
    'P-1', 'CR-1', { stageKey: 'technical-review', order: 1, requiredRole: 'Project Manager', assignedTo: 'pm@example.test', skipReason: 12 }
  ]), /Invalid string field Skip_Reason/);
});


test('V2 change request schema validates required rationale and structured impact/evidence inputs', () => {
  assert.equal(context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
    title: 'Revise deployment sequence', rationale: 'Site access window changed.',
    description: 'Move the fiber pull to the approved night window.',
    impactAssessment: { schedule: 'No critical-path delay' },
    supportingDocumentIds: ['DOC-1']
  }]), true);
  assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
    title: 'Revise deployment sequence'
  }]), /Missing required field Rationale/);
  assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
    title: 'Revise deployment sequence', rationale: 'Changed access window.',
    impactAssessment: 'not-an-object'
  }]), /Invalid object field Impact_Assessment_JSON/);
  assert.throws(() => context.validateApiV2Request_('apiSaveChangeRequest', ['P-1', {
    title: 'Revise deployment sequence', rationale: 'Changed access window.',
    supportingDocumentIds: 'DOC-1'
  }]), /Invalid array field Supporting_Document_IDs_JSON/);
});


test('V2 read-response schemas validate stable containers for EVM, calendar, reporting and PMO reads', () => {
  const valid = {
    apiGetEvmProjectData: {
      baselines: [], earnedValueEvidence: [], actualCosts: [], periodControls: [], periodSnapshots: []
    },
    apiGetProjectCalendar: { scheduleCalendar: { version: 2, weekdays: [1, 2, 3, 4, 5] } },
    apiGetProjectModuleReportData: {
      project: { id: 'P-1', name: 'Project' }, module: 'Project Progress',
      generatedAt: '2026-12-05 10:00', records: []
    },
    apiGetProjectRegisterData: { projects: [], includeArchived: false },
    apiGetCrossModuleWorkData: { items: [], restrictedModules: [], counts: { total: 0, overdue: 0 } },
    apiGetSnapshotsAndTemplatesData: { current: {}, snapshots: [] },
    apiGetPresentationScopeOptions: { mainWbs: [], subWbs: [], counts: {}, decks: [] },
    apiGetSystemReadinessStatus: { tabChecks: [] },
    apiGetGovernanceData: { coverage: {}, changeRequests: null, actions: null }
  };
  Object.entries(valid).forEach(([endpoint, payload]) => {
    assert.equal(context.validateApiV2Response_(endpoint, { success: true, ...payload }), true, endpoint);
  });
  assert.throws(() => context.validateApiV2Response_('apiGetEvmProjectData', {
    success: true, baselines: {}, earnedValueEvidence: [], actualCosts: [], periodControls: [], periodSnapshots: []
  }), /Invalid response field baselines/);
  assert.throws(() => context.validateApiV2Response_('apiGetProjectCalendar', {
    success: true, scheduleCalendar: []
  }), /Invalid response field scheduleCalendar/);
  assert.throws(() => context.validateApiV2Response_('apiGetProjectModuleReportData', {
    success: true, project: {}, module: 'Project Progress', generatedAt: '2026-12-05', records: {}
  }), /Invalid response field records/);
  assert.throws(() => context.validateApiV2Response_('apiGetProjectRegisterData', {
    success: true, projects: [], includeArchived: 'false'
  }), /Invalid response field includeArchived/);
});


test('V2 response schemas enforce stable container types across dashboard and reporting reads', () => {
  const valid = {
    apiGetGanttAndBaselines: { project: {}, mainWbs: [], subWbs: [], activities: [], subActivities: [], tasks: [], dependencies: [], baselines: [], canEdit: false, canManageControls: true, canApprove: false },
    apiGetProjectWbsAndSchedule: { mainWbs: [], subWbs: [], activities: [], subActivities: [], tasks: [], dependencies: [] },
    apiGetProgressAndWeeklyReports: { logs: [], weeklyReports: [], mainWbs: [], subWbs: [], activities: [], activeHierarchy: [], wbsHierarchyDepth: 4, legacySubWbsActive: false, permissions: {} },
    apiGetTeamWorkloadData: { assignments: [], resourceRollup: [], allocationCoverage: {}, mainWbs: [], subWbs: [], permissions: {} },
    apiGetProcurementFinancialData: { procurementItems: [], financialItems: [], mainWbs: [], summary: {}, permissions: {} },
    apiGetExecutiveDashboardData: { projectRows: [], workloadData: {}, auditLogs: [], reportText: '', summary: {} },
    apiGetAlertThresholdsData: { thresholds: {}, workloadData: {}, financialData: {}, procurementData: {}, alerts: [], counts: {}, digestText: '' },
    apiGetScheduleRiskData: { items: [], restrictedModules: [], counts: {}, digestText: '' },
    apiGetDigestTriggerStatus: { isAdmin: false, config: {}, activeTriggerCount: 0, history: [] },
    apiGetEscalationsData: { escalations: [], candidates: [], counts: {} },
    apiGetProjectEmployeeDirectory: { employees: [] },
    apiGetProjectReferenceNames: { project: {}, mainWbs: {}, subWbs: {}, activities: {}, employees: {} },
    apiGetUsersList: { users: [], actor: 'admin@example.test' },
    apiGetPortfolioData: { projects: [], filterOptions: {}, kpis: {}, moduleVisibility: {} },
    apiGetProjectControlRegistry: { registryKey: 'risks', idCol: 'Risk_ID', records: [], mainWbs: [], subWbs: [], permissions: {} },
    apiGetPortfolioControlsSummary: { projects: [] }
  };
  Object.entries(valid).forEach(([endpoint, payload]) => {
    assert.equal(context.validateApiV2Response_(endpoint, { success: true, ...payload }), true, endpoint);
  });
  assert.throws(() => context.validateApiV2Response_('apiGetGanttAndBaselines', {
    success: true, project: {}, mainWbs: {}, subWbs: [], activities: [], subActivities: [], tasks: [], dependencies: [], baselines: [], canEdit: false, canManageControls: true, canApprove: false
  }), /Invalid response field mainWbs/);
  assert.throws(() => context.validateApiV2Response_('apiGetProgressAndWeeklyReports', {
    success: true, logs: [], weeklyReports: [], mainWbs: [], subWbs: [], activities: [], activeHierarchy: [], wbsHierarchyDepth: '4', legacySubWbsActive: false, permissions: {}
  }), /Invalid response field wbsHierarchyDepth/);
});


test('V2 response schemas cover bootstrap, controls, presentation and digest endpoints', () => {
  const valid = {
    apiBuildUnifiedPmoDigest: { digestText: '', counts: {} },
    apiDispatchPmoDigestEmail: { recipients: ['pmo@example.test'], subject: 'PMO digest', auditWarning: '' },
    apiGenerateClientPresentation: { deckId: 'DECK-1', shareToken: 'opaque-token', shareUrl: 'https://example.test/deck', deck: {} },
    apiGetBootstrapData: { context: {}, scope: {}, settings: {}, users: [] },
    apiGetRoleAccessAdminData: { isAdmin: false, currentUser: 'Member', currentRole: 'Project Team Member', rolePermissions: [], userAssignments: [] },
    apiGetProjectControlsInputs: { project: {}, statusDate: '2026-12-05', access: {}, mainWbs: [], subWbs: [], activities: [], subActivities: [], tasks: [], dependencies: [], baselines: [], milestones: [], risks: [], issues: [], financialItems: [], qualityAcceptances: [] },
    apiGetProjectOverviewData: { project: {}, mainWbs: [], subWbs: [], activities: [], subActivities: [], tasks: [], weeklyNarratives: [] }
  };
  Object.entries(valid).forEach(([endpoint, payload]) => {
    assert.equal(context.validateApiV2Response_(endpoint, { success: true, ...payload }), true, endpoint);
  });
  assert.throws(() => context.validateApiV2Response_('apiGetBootstrapData', {
    success: true, context: {}, scope: {}, settings: [], users: []
  }), /Invalid response field settings/);
  assert.throws(() => context.validateApiV2Response_('apiGenerateClientPresentation', {
    success: true, deckId: 'D-1', shareToken: 't', shareUrl: 'u', deck: []
  }), /Invalid response field deck/);
});


test('V2 response schemas validate session, progress recalculation, public deck and database reset payloads', () => {
  const valid = {
    apiGetSessionContext: { context: { authenticated: true, user: 'member@example.test' } },
    apiRecalculateWeightedProgress: { summary: { projectId: 'P-1', updated: 3 } },
    apiGetPublishedClientDeckByToken: { deck: { deckTitle: 'Client Update', slides: [] } },
    apiStartFreshDatabase: { backupName: 'PMS backup', backupUrl: 'https://example.test/backup', clearedTabs: [], rowsCleared: 0, preserved: ['Users', 'Audit_Logs'] }
  };
  Object.entries(valid).forEach(([endpoint, payload]) => {
    assert.equal(context.validateApiV2Response_(endpoint, { success: true, ...payload }), true, endpoint);
  });
  assert.throws(() => context.validateApiV2Response_('apiGetSessionContext', {
    success: true, context: []
  }), /Invalid response field context/);
  assert.throws(() => context.validateApiV2Response_('apiGetPublishedClientDeckByToken', {
    success: true, deck: []
  }), /Invalid response field deck/);
  assert.throws(() => context.validateApiV2Response_('apiStartFreshDatabase', {
    success: true, backupName: 'backup', backupUrl: 'url', clearedTabs: [], rowsCleared: '0', preserved: []
  }), /Invalid response field rowsCleared/);
});
