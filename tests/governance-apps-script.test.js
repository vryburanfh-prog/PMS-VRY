'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}
function runFunctions(names, context) {
  context = Object.assign({ assertExecutionProjectActive_: () => true }, context || {});
  vm.createContext(context);
  vm.runInContext(names.map(extract).join('\n'), context);
  return context;
}
const impacts = Object.fromEntries(['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality']
  .map(area => [area, { affected: false, summary: 'Assessed; no impact' }]));

test('change request transitions require source baseline, full impact assessment and ordered approvals', () => {
  const context = runFunctions(['governanceText_', 'governanceObject_', 'governanceImpactAssessment_',
    'governanceApprovalSummary_', 'governanceChangeTransition_'], {});
  const base = {
    Status: 'Draft', Title: 'Resequence activity', Rationale: 'Access restriction',
    Source_Baseline_ID: 'BL-1', Source_Baseline_Revision: 3,
    Impact_Assessment_JSON: JSON.stringify(impacts)
  };
  assert.equal(context.governanceChangeTransition_(base, 'Submitted', 'pm@example.com', '', [], null).to, 'Submitted');
  const approvals = [
    { Stage_Key: 'PMO', Stage_Order: 1, Status: 'Approved', Assigned_To: 'pmo@example.com', Decision_By: 'pmo@example.com' },
    { Stage_Key: 'Finance', Stage_Order: 2, Status: 'Approved', Assigned_To: 'finance@example.com', Decision_By: 'finance@example.com' }
  ];
  const approved = context.governanceChangeTransition_(
    { ...base, Status: 'InReview' }, 'Approved', 'pmo@example.com', 'Approved',
    approvals, { Baseline_ID: 'BL-2', Revision_Number: 4 }
  );
  assert.equal(approved.approvedBaselineId, 'BL-2');
  assert.equal(approved.approvedBaselineRevision, 4);
  assert.throws(() => context.governanceChangeTransition_(
    { ...base, Source_Baseline_ID: '', Source_Baseline_Revision: '' },
    'Submitted', 'pm@example.com', '', [], null
  ), /current approved source baseline/);
  assert.throws(() => context.governanceChangeTransition_(
    { ...base, Status: 'InReview' }, 'Approved', 'pmo@example.com', 'Approved',
    [{ ...approvals[0], Status: 'Pending' }], { Baseline_ID: 'BL-2', Revision_Number: 4 }
  ), /All required approval stages/);
  assert.throws(() => context.governanceApprovalSummary_([
    { Stage_Key: 'PMO', Stage_Order: 1, Status: 'Pending', Assigned_To: 'pmo@example.com' },
    { Stage_Key: 'Finance', Stage_Order: 2, Status: 'Approved',
      Assigned_To: 'finance@example.com', Decision_By: 'finance@example.com' }
  ]), /completed in order/);
});

test('governance evidence accepts only unique approved document revisions in the same project', () => {
  const documents = [
    { Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Approved' },
    { Project_ID: 'P-1', Document_Record_ID: 'DOC-DRAFT', Status: 'Draft' },
    { Project_ID: 'P-2', Document_Record_ID: 'DOC-OTHER', Status: 'Approved' }
  ];
  const context = runFunctions(['governanceText_', 'assertGovernanceDocumentEvidence_'], {
    DB_CONFIG: { TABS: { DOCUMENT_REGISTER: 'Document_Register' } },
    getTableRecords_: () => documents,
    assertRecordProjectOwnership_: (row, projectId, label) => {
      if (!row) throw new Error(label + ' not found');
      if (String(row.Project_ID) !== String(projectId)) throw new Error(label + ' project ownership mismatch');
      return row;
    }
  });
  assert.deepEqual(context.assertGovernanceDocumentEvidence_('P-1', ['DOC-1'], 'Evidence', true), ['DOC-1']);
  assert.throws(() => context.assertGovernanceDocumentEvidence_('P-1', ['DOC-DRAFT'], 'Evidence', true), /must be an approved revision/);
  assert.throws(() => context.assertGovernanceDocumentEvidence_('P-1', ['DOC-OTHER'], 'Evidence', true), /project ownership mismatch/);
  assert.throws(() => context.assertGovernanceDocumentEvidence_('P-1', ['MISSING'], 'Evidence', true), /missing or duplicated/);
  assert.throws(() => context.assertGovernanceDocumentEvidence_('P-1', ['DOC-1', 'DOC-1'], 'Evidence', true), /duplicate document references/);
});

test('governance read and approval authorization require strict boolean permissions', () => {
 const readStart = source.indexOf('function apiGetGovernanceData(');
 const readEnd = source.indexOf('\nfunction ', readStart + 10);
 assert.ok(readStart >= 0 && readEnd > readStart);
 const read = source.slice(readStart, readEnd);
 assert.match(read, /ctx\.isAdmin === true/);
 assert.match(read, /ctx\.permissions\[moduleName\]\.view === true/);
 assert.doesNotMatch(read, /Boolean\(ctx\.isAdmin \|\|/);

 const approvalStart = source.indexOf('function apiRecordChangeApproval(');
 assert.ok(approvalStart >= 0);
 const approvalEnd = source.indexOf('\nfunction ', approvalStart + 10);
 assert.ok(approvalEnd > approvalStart);
 const approval = source.slice(approvalStart, approvalEnd);
 assert.match(approval, /ctx\.isAdmin !== true/);
 assert.doesNotMatch(approval, /!ctx\.isAdmin/);
});

test('governance read endpoint distinguishes restricted, available and unmigrated modules', () => {
  const tabs = new Set(['Change_Requests', 'Change_Approvals', 'Unified_Actions', 'Meetings']);
  const context = runFunctions(['governanceAssertUniqueRows_', 'apiGetGovernanceData'], {
    getCurrentUserContext_: () => ({
      authenticated: true, isAdmin: false, assignedProjectIds: ['P-1'],
      permissions: { Change_Management: { view: true }, Approvals: { view: true }, Action_Register: { view: false }, Meeting_Management: { view: true }, Quality_Management: { view: true } }
    }),
    assertProjectAssignment_: () => true,
    getMasterSpreadsheet_: () => ({ getSheetByName: name => tabs.has(name) ? {} : null }),
    DB_CONFIG: { TABS: {
      CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals',
      UNIFIED_ACTIONS: 'Unified_Actions', MEETINGS: 'Meetings', DOCUMENT_REGISTER: 'Document_Register',
      QUALITY_INSPECTIONS: 'Quality_Inspections', QUALITY_NCR: 'Quality_NCR',
      QUALITY_ACTIONS: 'Quality_Actions', QUALITY_ACCEPTANCE: 'Quality_Acceptance'
    } },
    getTableRecords_: () => [{ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Change_Approval_ID: 'CA-1', Action_ID: 'ACT-1', Meeting_ID: 'MTG-1', Document_Record_ID: 'DOC-1', Inspection_ID: 'INSP-1', NCR_ID: 'NCR-1', Quality_Action_ID: 'QA-1', Acceptance_ID: 'QACC-1', Status: 'Pending', Due_At: '2026-12-02', _rowIndex: 7 }],
    Utilities: { formatDate: () => '2026-12-03' },
    Session: { getScriptTimeZone: () => 'Asia/Hong_Kong' }
  });
  const result = context.apiGetGovernanceData('P-1');
  assert.equal(result.changeRequests.length, 1);
  assert.equal(result.meetings.length, 1);
  assert.equal(result.coverage.Meetings, 'available');
  assert.equal(Object.prototype.hasOwnProperty.call(result.changeRequests[0], '_rowIndex'), false);
  assert.equal(result.actions, null);
  assert.equal(result.changeApprovals[0].Is_Overdue, true);
  assert.equal(Object.prototype.hasOwnProperty.call(result.changeApprovals[0], '_rowIndex'), false);
  assert.equal(result.coverage.Change_Approvals, 'available');
  assert.equal(result.ncrs, null);
  assert.equal(result.coverage.Quality_NCR, 'schema-not-migrated');
});

test('change request create endpoint stores a Draft linked to the latest project baseline', () => {
  const writes = [];
  const context = runFunctions(['governanceText_', 'governanceObject_', 'assertGovernanceDocumentEvidence_', 'apiSaveChangeRequest'], {
    assertPermission_: () => ({ email: 'pm@example.com' }),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', BASELINES: 'Baselines', CHANGE_REQUESTS: 'Change_Requests' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1' }),
    getTableRecords_: tab => tab === 'Baselines'
      ? [{ Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 3 }]
      : [],
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (tab, id, record) => { writes.push({ tab, id, record }); return 'CR-00001'; }
  });
  const result = context.apiSaveChangeRequest('P-1', {
    Title: 'Change route sequence', Rationale: 'Site access restriction',
    Impact_Assessment_JSON: impacts
  });
  assert.equal(result.changeRequestId, 'CR-00001');
  assert.equal(writes[0].record.Status, 'Draft');
  assert.equal(writes[0].record.Source_Baseline_ID, 'BL-1');
  assert.equal(writes[0].record.Source_Baseline_Revision, 3);
});

test('change requester cannot approve their own change; assigned approver can link the next baseline', () => {
  const current = {
    Project_ID: 'P-1', Change_Request_ID: 'CR-1', Status: 'InReview',
    Requested_By: 'requester@example.com', Source_Baseline_ID: 'BL-1', Source_Baseline_Revision: 1,
    Title: 'Resequence', Rationale: 'Access restriction', Impact_Assessment_JSON: JSON.stringify(impacts)
  };
  const approvals = [{
    Project_ID: 'P-1', Change_Request_ID: 'CR-1', Stage_Key: 'PMO', Stage_Order: 1,
    Required_Role: 'Project Manager', Assigned_To: 'approver@example.com',
    Status: 'Approved', Decision_By: 'approver@example.com'
  }];
  function makeContext(email) {
    let saved = null;
    const context = runFunctions([
      'governanceText_', 'governanceObject_', 'governanceImpactAssessment_',
      'governanceApprovalSummary_', 'governanceChangeTransition_', 'assertChangeApprovalBaselineSnapshot_', 'getApprovedProjectBaselines_', 'assertNoUnappliedApprovedChangeRequest_', 'apiTransitionChangeRequest'
    ], {
      assertPermission_: () => ({ email, role: 'Project Manager', isAdmin: false }),
      assertProjectAssignment_: () => true,
      getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
      LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
      DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', BASELINES: 'Project_Baselines', CHANGE_SET_JOURNAL: 'Change_Set_Journal' } },
      findRecordRowById_: (tab, key, id) => tab === 'Project_Baselines'
        ? (id === 'BL-1'
          ? { Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 1, Approved_By: 'pm@example.com', Approved_Date: '2026-12-02', Snapshot_JSON: "{\"schemaVersion\":3,\"mainWbs\":[],\"activities\":[],\"dependencies\":[],\"scheduleCalendar\":{\"status\":\"unassigned\",\"calendarId\":null,\"version\":null,\"assignmentVersion\":null,\"definitionHash\":null,\"applied\":false}}" }
          : { Project_ID: 'P-1', Baseline_ID: 'BL-2', Revision_Number: 2, Approved_By: 'pmo@example.com', Approved_Date: '2026-12-03', Snapshot_JSON: "{\"schemaVersion\":3,\"mainWbs\":[],\"activities\":[],\"dependencies\":[],\"scheduleCalendar\":{\"status\":\"unassigned\",\"calendarId\":null,\"version\":null,\"assignmentVersion\":null,\"definitionHash\":null,\"applied\":false}}" })
        : current,
      getTableRecords_: tab => tab === 'Project_Baselines' ? [
        { Project_ID: 'P-1', Baseline_ID: 'BL-1', Revision_Number: 1, Approved_By: 'pm@example.com', Approved_Date: '2026-12-02', Snapshot_JSON: "{\"schemaVersion\":3,\"mainWbs\":[],\"activities\":[],\"dependencies\":[],\"scheduleCalendar\":{\"status\":\"unassigned\",\"calendarId\":null,\"version\":null,\"assignmentVersion\":null,\"definitionHash\":null,\"applied\":false}}" },
        { Project_ID: 'P-1', Baseline_ID: 'BL-2', Revision_Number: 2, Approved_By: 'pmo@example.com', Approved_Date: '2026-12-03', Snapshot_JSON: "{\"schemaVersion\":3,\"mainWbs\":[],\"activities\":[],\"dependencies\":[],\"scheduleCalendar\":{\"status\":\"unassigned\",\"calendarId\":null,\"version\":null,\"assignmentVersion\":null,\"definitionHash\":null,\"applied\":false}}" }
      ] : tab === 'Change_Requests' ? [current] : tab === 'Change_Set_Journal' ? [] : approvals,
      assertRecordProjectOwnership_: () => true,
      getNowTimestamp_: () => '2026-12-03T00:00:00Z',
      saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'CR-1'; }
    });
    return { context, getSaved: () => saved };
  }
  const requester = makeContext('requester@example.com');
  assert.throws(() => requester.context.apiTransitionChangeRequest(
    'P-1', 'CR-1', 'Approved', 'Approved', 'BL-2'
  ), /cannot approve or reject their own/);
  const approver = makeContext('approver@example.com');
  const result = approver.context.apiTransitionChangeRequest(
    'P-1', 'CR-1', 'Approved', 'Approved', 'BL-2'
  );
  assert.equal(result.status, 'Approved');
  assert.equal(approver.getSaved()[2].Approved_Baseline_ID, 'BL-2');
  assert.equal(approver.getSaved()[2].Approved_Baseline_Revision, 2);
});

test('change approval baseline snapshots require complete schedule and calendar provenance', () => {
  const context = runFunctions(['assertChangeApprovalBaselineSnapshot_'], {});
  const valid = {
    schemaVersion: 3, mainWbs: [], activities: [], dependencies: [],
    scheduleCalendar: {
      status: 'unassigned', calendarId: null, version: null,
      assignmentVersion: null, definitionHash: null, applied: false
    }
  };
  assert.doesNotThrow(() => context.assertChangeApprovalBaselineSnapshot_({
    Snapshot_JSON: JSON.stringify(valid)
  }));
  assert.throws(() => context.assertChangeApprovalBaselineSnapshot_({
    Snapshot_JSON: JSON.stringify({ ...valid, schemaVersion: 2 })
  }), /schema-version 3/);
  assert.throws(() => context.assertChangeApprovalBaselineSnapshot_({
    Snapshot_JSON: JSON.stringify({ ...valid, activities: undefined })
  }), /activities must be an array/);
  assert.throws(() => context.assertChangeApprovalBaselineSnapshot_({
    Snapshot_JSON: JSON.stringify({
      ...valid,
      scheduleCalendar: {
        status: 'assigned', calendarId: 'CAL-1', version: 1,
        assignmentVersion: 2, definitionHash: 'short-hash', applied: true
      }
    })
  }), /calendar provenance/);
  assert.throws(() => context.assertChangeApprovalBaselineSnapshot_({
    Snapshot_JSON: JSON.stringify({
      ...valid,
      scheduleCalendar: { ...valid.scheduleCalendar, applied: true }
    })
  }), /must not contain an inferred calendar/);
});

test('approval stage recording rejects a role or assignee mismatch', () => {
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'other@example.com', role: 'Project Manager', isAdmin: false }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [{ User_ID: 'U-PMO', Email: 'pmo@example.com', Role_Name: 'PMO', Is_Active: true }] :
      tab === 'Project_Assignments' ? [{ User_ID: 'U-PMO', User_Email: 'pmo@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }] : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'PMO', Assigned_To: 'pmo@example.com', Status: 'Approved'
  }), /role is not authorized/);
});

test('governance approver eligibility fails closed on ambiguous users, blank flags, and duplicate active assignments', () => {
  const users = [{ User_ID: 'U-1', Email: 'approver@example.com', Is_Active: true }];
  const assignments = [{
    Assignment_ID: 'ASG-1', User_ID: 'U-1', User_Email: 'approver@example.com',
    Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true
  }];
  const context = runFunctions(['assertGovernanceProjectUser_'], {
    DB_CONFIG: { TABS: { USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    getTableRecords_: tab => tab === 'Users' ? users : assignments,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase())
  });
  assert.equal(context.assertGovernanceProjectUser_('P-1', 'approver@example.com', 'Approver').User_ID, 'U-1');
  assignments[0].Is_Active = '';
  assert.throws(() => context.assertGovernanceProjectUser_('P-1', 'approver@example.com', 'Approver'),
    /one explicitly active assignment/);
  assignments[0].Is_Active = true;
  assignments.push({ ...assignments[0], Assignment_ID: 'ASG-2' });
  assert.throws(() => context.assertGovernanceProjectUser_('P-1', 'approver@example.com', 'Approver'),
    /multiple active assignments/);
  assignments.splice(1, 1);
  users.push({ User_ID: 'U-2', Email: 'approver@example.com', Is_Active: true });
  assert.throws(() => context.assertGovernanceProjectUser_('P-1', 'approver@example.com', 'Approver'),
    /multiple active PMS users/);
});

test('Administrator cannot configure an approval stage for a user with a mismatched role', () => {
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'admin@example.com', role: 'Administrator', isAdmin: true }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    assertRecordProjectOwnership_: () => true,
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-PM', Email: 'pm@example.com', Role_Name: 'Project Manager', Is_Active: true }
    ] : tab === 'Project_Assignments' ? [
      { User_ID: 'U-PM', User_Email: 'pm@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }
    ] : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase())
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'PMO',
    Assigned_To: 'pm@example.com', Status: 'Pending'
  }), /must match the approval stage Required_Role/);
});

test('approval decisions require the assigned approver even when the caller is an Administrator', () => {
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'admin@example.com', role: 'Administrator', isAdmin: true }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-PM', Email: 'pm@example.com', Role_Name: 'Project Manager', Is_Active: true }
    ] : tab === 'Project_Assignments' ? [
      { User_ID: 'U-PM', User_Email: 'pm@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }
    ] : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'pm@example.com', Status: 'Approved'
  }), /Only the assigned approver can record/);
});

test('approval decision cannot skip an earlier pending stage', () => {
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'stage2@example.com', role: 'Project Manager', isAdmin: false }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-1', Email: 'stage1@example.com', Role_Name: 'Project Manager', Is_Active: true },
      { User_ID: 'U-2', Email: 'stage2@example.com', Role_Name: 'Project Manager', Is_Active: true }
    ] : tab === 'Project_Assignments' ? [
      { User_ID: 'U-1', User_Email: 'stage1@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true },
      { User_ID: 'U-2', User_Email: 'stage2@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }
    ] : [{ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Stage_Key: 'Stage1', Stage_Order: 1, Status: 'Pending' }],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'Stage2', Stage_Order: 2, Required_Role: 'Project Manager',
    Assigned_To: 'stage2@example.com', Status: 'Approved'
  }), /earlier stage is still pending or rejected/);
});

test('pending approval delegation preserves source assignee and validates due dates', () => {
  let saved = null;
  const existing = {
    Project_ID: 'P-1', Change_Request_ID: 'CR-1', Stage_Key: 'PMO',
    Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'pmo@example.com', Status: 'Pending'
  };
  const shared = {
    assertPermission_: () => ({ email: 'pmo@example.com', role: 'Project Manager', isAdmin: false }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-PMO', Email: 'pmo@example.com', Role_Name: 'Project Manager', Is_Active: true },
      { User_ID: 'U-FIN', Email: 'finance@example.com', Role_Name: 'Project Manager', Is_Active: true }
    ] : tab === 'Project_Assignments' ? [
      { User_ID: 'U-PMO', User_Email: 'pmo@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true },
      { User_ID: 'U-FIN', User_Email: 'finance@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }
    ] : [existing],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true,
    resolveExecutionParent_: (type, id) => ({ Main_WBS_ID: 'MW-1', Activity_ID: id, Sub_Activity_ID: '' }),
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'APR-1'; }
  };
  const context = runFunctions(['governanceText_', 'governanceDate_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], shared);
  const result = context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'finance@example.com', Status: 'Pending', Due_At: '2026-12-15',
    Comments: 'Delegated during leave'
  });
  assert.equal(result.status, 'Pending');
  assert.equal(saved[2].Delegated_From, 'pmo@example.com');
  assert.equal(saved[2].Assigned_To, 'finance@example.com');
  assert.equal(saved[2].Due_At, '2026-12-15');
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'finance@example.com', Status: 'Pending', Due_At: '2026-02-30'
  }), /real YYYY-MM-DD/);
});

test('approval stage API rejects duplicate keys and order numbers before writing', () => {
  const existingStages = [{
    Project_ID: 'P-1', Change_Request_ID: 'CR-1', Stage_Key: 'PMO',
    Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'pmo@example.com', Status: 'Pending'
  }];
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'editor@example.com', role: 'Project Manager', isAdmin: false }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [
      { User_ID: 'U-PMO', Email: 'pmo@example.com', Role_Name: 'Project Manager', Is_Active: true },
      { User_ID: 'U-FIN', Email: 'finance@example.com', Role_Name: 'Finance', Is_Active: true }
    ] : tab === 'Project_Assignments' ? [
      { User_ID: 'U-PMO', User_Email: 'pmo@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true },
      { User_ID: 'U-FIN', User_Email: 'finance@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }
    ] : existingStages,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'Finance', Stage_Order: 1, Required_Role: 'Finance',
    Assigned_To: 'finance@example.com', Status: 'Pending'
  }), /order is already assigned/);
  existingStages.push({ ...existingStages[0] });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'pmo@example.com', Status: 'Pending'
  }), /key is duplicated/);
});

test('recorded approval decisions cannot be overwritten or reset', () => {
  const context = runFunctions(['governanceText_', 'assertGovernanceProjectUser_', 'apiRecordChangeApproval'], {
    assertPermission_: () => ({ email: 'approver@example.com', role: 'Project Manager', isAdmin: false }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Status: 'InReview' }),
    getTableRecords_: tab => tab === 'Users' ? [{ User_ID: 'U-1', Email: 'approver@example.com', Role_Name: 'Project Manager', Is_Active: true }] :
      tab === 'Project_Assignments' ? [{ User_ID: 'U-1', User_Email: 'approver@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }] : [{
      Project_ID: 'P-1', Change_Request_ID: 'CR-1', Stage_Key: 'PMO',
      Stage_Order: 1, Required_Role: 'Project Manager',
      Assigned_To: 'approver@example.com', Status: 'Approved',
      Decision_By: 'approver@example.com'
    }],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true
  });
  assert.throws(() => context.apiRecordChangeApproval('P-1', 'CR-1', {
    Stage_Key: 'PMO', Stage_Order: 1, Required_Role: 'Project Manager',
    Assigned_To: 'approver@example.com', Status: 'Pending'
  }), /decisions are immutable/);
});

test('document revision follows Draft → UnderReview → Approved and requires reviewer attribution', () => {
  const doc = { Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Draft', Drive_File_ID: 'file-1' };
  let saved = null;
  const shared = {
    assertPermission_: () => ({ email: 'reviewer@example.com' }),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { DOCUMENT_REGISTER: 'Document_Register' } },
    findRecordRowById_: () => doc,
    getTableRecords_: () => [doc],
    assertRecordProjectOwnership_: () => true,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'DOC-1'; }
  };
  const submit = runFunctions(['apiSubmitDocumentRevisionForReview'], { ...shared });
  const submitted = submit.apiSubmitDocumentRevisionForReview('P-1', 'DOC-1');
  assert.equal(submitted.status, 'UnderReview');
  assert.equal(submitted.transmittalNumber, 'TR-DOC-1');
  assert.equal(saved[2].Status, 'UnderReview');
  assert.equal(saved[2].Transmittal_Number, 'TR-DOC-1');
  assert.equal(saved[2].Transmittal_Issued_By, 'reviewer@example.com');

  const draftApproval = runFunctions(['apiApproveDocumentRevision'], {
    ...shared, findRecordRowById_: () => ({ ...doc, Status: 'Draft' })
  });
  assert.throws(() => draftApproval.apiApproveDocumentRevision('P-1', 'DOC-1', 'Reviewed'), /Only UnderReview/);

  const approve = runFunctions(['apiApproveDocumentRevision'], {
    ...shared, findRecordRowById_: () => ({ ...doc, Status: 'UnderReview' })
  });
  const approved = approve.apiApproveDocumentRevision('P-1', 'DOC-1', 'Approved after review');
  assert.equal(approved.status, 'Approved');
  assert.equal(saved[2].Approved_By, 'reviewer@example.com');
  assert.equal(saved[2].Reviewed_By, 'reviewer@example.com');
  assert.equal(saved[2].Reviewer_Comments, 'Approved after review');

  const reject = runFunctions(['governanceText_', 'apiRejectDocumentRevision'], {
    ...shared, findRecordRowById_: () => ({ ...doc, Status: 'UnderReview' })
  });
  assert.throws(() => reject.apiRejectDocumentRevision('P-1', 'DOC-1', ''), /reviewerComments is required/);
  const rejected = reject.apiRejectDocumentRevision('P-1', 'DOC-1', 'Missing calibration certificate');
  assert.equal(rejected.status, 'Rejected');
  assert.equal(saved[2].Reviewed_By, 'reviewer@example.com');
  assert.equal(saved[2].Approved_By, undefined);
});

test('document transmittal receipt is acknowledged only by the authenticated project recipient', () => {
  let saved = null;
  const doc = {
    Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'UnderReview',
    Transmittal_Number: 'TR-DOC-1', Transmittal_Issued_At: '2026-12-03T00:00:00Z'
  };
  const context = runFunctions([
    'governanceText_', 'assertGovernanceProjectUser_', 'apiAcknowledgeDocumentTransmittal'
  ], {
    assertPermission_: () => ({ email: 'recipient@example.com', role: 'Project Manager', isAdmin: false }),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { DOCUMENT_REGISTER: 'Document_Register', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => doc,
    getTableRecords_: tab => tab === 'Users'
      ? [{ User_ID: 'U-RECIPIENT', Email: 'recipient@example.com', Is_Active: true }]
      : tab === 'Project_Assignments'
        ? [{ User_ID: 'U-RECIPIENT', User_Email: 'recipient@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }]
        : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; Object.assign(doc, args[2]); return 'DOC-1'; }
  });
  assert.throws(() => context.apiAcknowledgeDocumentTransmittal(
    'P-1', 'DOC-1', 'other@example.com', 'Received'
  ), /Only the authenticated transmittal recipient/);
  const result = context.apiAcknowledgeDocumentTransmittal(
    'P-1', 'DOC-1', 'recipient@example.com', 'Received with review package'
  );
  assert.equal(result.transmittalNumber, 'TR-DOC-1');
  assert.equal(saved[2].Transmittal_Received_By, 'recipient@example.com');
  assert.equal(saved[2].Transmittal_Receipt_Comments, 'Received with review package');
  assert.throws(() => context.apiAcknowledgeDocumentTransmittal(
    'P-1', 'DOC-1', 'recipient@example.com', 'Duplicate'
  ), /already been acknowledged/);
});

test('unified action updates follow allowed status transitions and record closure actor', () => {
  let saved = null;
  const context = runFunctions(['governanceText_', 'governanceDate_', 'assertGovernanceProjectUser_', 'assertGovernanceDocumentEvidence_', 'assertUnifiedActionSource_', 'apiUpsertUnifiedAction'], {
    assertPermission_: () => ({ email: 'owner@example.com' }),
    normalizeRoleName_: value => String(value || '').trim(),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { UNIFIED_ACTIONS: 'Unified_Actions', RISKS: 'Risks', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({
      Project_ID: 'P-1', Action_ID: 'ACT-1', Status: 'InProgress'
    }),
    getTableRecords_: tab => tab === 'Risks' ? [{ Project_ID: 'P-1', Risk_ID: 'R-1' }] :
      tab === 'Users' ? [{ User_ID: 'U-OWNER', Email: 'owner@example.com', Is_Active: true }] :
      tab === 'Project_Assignments' ? [{ User_ID: 'U-OWNER', User_Email: 'owner@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }] : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'ACT-1'; }
  });
  const result = context.apiUpsertUnifiedAction('P-1', {
    Action_ID: 'ACT-1', Source_Module: 'Risks', Source_Record_ID: 'R-1',
    Title: 'Close mitigation', Owner_Email: 'owner@example.com', Priority: 'High',
    Due_Date: '2026-12-15', Status: 'Completed'
  });
  assert.equal(result.status, 'Completed');
  assert.equal(saved[2].Closed_By, 'owner@example.com');
  assert.throws(() => context.apiUpsertUnifiedAction('P-1', {
    Action_ID: 'ACT-1', Source_Module: 'Risks', Source_Record_ID: 'R-1',
    Title: 'Reopen closed action', Owner_Email: 'owner@example.com', Priority: 'High',
    Due_Date: '2026-12-15', Status: 'Open'
  }), /Invalid action transition/);
});

test('meeting records are project-scoped and preserve agenda, attendees and chair attribution', () => {
  let saved = null;
  const context = runFunctions([
    'governanceText_', 'governanceDate_', 'governanceObject_',
    'assertGovernanceProjectUser_', 'apiSaveMeetingRecord'
  ], {
    assertPermission_: () => ({ email: 'pm@example.com', role: 'Project Manager', isAdmin: false }),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MEETINGS: 'Meetings', USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Project_Name: 'Test Project' }),
    getTableRecords_: tab => tab === 'Users'
      ? [{ User_ID: 'U-CHAIR', Email: 'chair@example.com', Is_Active: true }]
      : tab === 'Project_Assignments'
        ? [{ User_ID: 'U-CHAIR', User_Email: 'chair@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }]
        : [],
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'MTG-000001'; }
  });
  const result = context.apiSaveMeetingRecord('P-1', {
    Meeting_Type: 'Progress Review', Title: 'Weekly Site Review',
    Meeting_Date: '2026-12-04', Chair_Email: 'chair@example.com',
    Attendees: ['chair@example.com', 'sitelead@example.com'],
    Agenda_JSON: '{"topics":["schedule","quality"]}'
  });
  assert.equal(result.meetingId, 'MTG-000001');
  assert.equal(saved[0], 'Meetings');
  assert.equal(saved[2].Status, 'Scheduled');
  assert.equal(saved[2].Chair_Email, 'chair@example.com');
  assert.deepEqual(JSON.parse(saved[2].Attendees_JSON), ['chair@example.com', 'sitelead@example.com']);
  assert.deepEqual(JSON.parse(saved[2].Agenda_JSON), { topics: ['schedule', 'quality'] });
});

test('meeting status transitions require minutes and preserve audit attribution', () => {
  let saved = null;
  const context = runFunctions(['governanceText_', 'governanceObject_', 'apiTransitionMeetingRecord'], {
    assertPermission_: () => ({ email: 'pm@example.com', role: 'Project Manager', isAdmin: false }),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { MEETINGS: 'Meetings' } },
    findRecordRowById_: () => ({
      Project_ID: 'P-1', Meeting_ID: 'MTG-1', Status: 'Scheduled',
      Minutes: '', Decisions_JSON: '{}'
    }),
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'MTG-1'; }
  });
  assert.throws(() => context.apiTransitionMeetingRecord('P-1', 'MTG-1', 'Held', {}), /minutes are required/);
  const result = context.apiTransitionMeetingRecord('P-1', 'MTG-1', 'Held', {
    Minutes: 'Reviewed schedule and quality actions.',
    Decisions_JSON: '{"decisions":["recover two activities"]}'
  });
  assert.equal(result.status, 'Held');
  assert.equal(saved[2].Held_By, 'pm@example.com');
  assert.equal(saved[2].Status, 'Held');
  assert.equal(saved[2].Minutes, 'Reviewed schedule and quality actions.');
  assert.deepEqual(JSON.parse(saved[2].Decisions_JSON), { decisions: ['recover two activities'] });
  assert.throws(() => context.apiTransitionMeetingRecord('P-1', 'MTG-1', 'Cancelled', {}), /Cancellation_Reason/);
  const cancelled = context.apiTransitionMeetingRecord('P-1', 'MTG-1', 'Cancelled', {
    Cancellation_Reason: 'Site access restriction'
  });
  assert.equal(cancelled.status, 'Cancelled');
  assert.equal(saved[2].Cancellation_Reason, 'Site access restriction');
});

test('unified actions can link directly to a project meeting record', () => {
  const context = runFunctions(['governanceText_', 'assertUnifiedActionSource_'], {
    DB_CONFIG: { TABS: { MEETINGS: 'Meetings' } },
    getTableRecords_: tab => tab === 'Meetings'
      ? [{ Project_ID: 'P-1', Meeting_ID: 'MTG-1', Title: 'Weekly Review' }] : [],
    assertRecordProjectOwnership_: (row, projectId) => {
      if (!row || String(row.Project_ID) !== String(projectId)) throw new Error('Project ownership mismatch');
      return true;
    }
  });
  assert.equal(context.assertUnifiedActionSource_('P-1', 'Meetings', 'MTG-1').Title, 'Weekly Review');
  assert.throws(() => context.assertUnifiedActionSource_('P-2', 'Meetings', 'MTG-1'), /Project ownership mismatch/);
  const meeting = { Project_ID: 'P-1', Meeting_ID: 'MTG-1', Title: 'Weekly Review', Is_Archived: 'TRUE' };
  const archivedContext = runFunctions(['governanceText_', 'assertUnifiedActionSource_'], {
    DB_CONFIG: { TABS: { MEETINGS: 'Meetings' } },
    getTableRecords_: () => [meeting],
    assertRecordProjectOwnership_: row => row
  });
  assert.throws(() => archivedContext.assertUnifiedActionSource_('P-1', 'Meetings', 'MTG-1'), /Archived records/);
});

test('unified action source validation resolves every quality record type and rejects ambiguous IDs', () => {
  const tabs = {
    Inspections: [{ Project_ID: 'P-1', Inspection_ID: 'INSP-1' }],
    Ncrs: [{ Project_ID: 'P-1', NCR_ID: 'NCR-1' }],
    Actions: [{ Project_ID: 'P-1', Quality_Action_ID: 'QACT-1' }],
    Acceptances: [{ Project_ID: 'P-1', Acceptance_ID: 'ACC-1' }]
  };
  const context = runFunctions(['governanceText_', 'assertUnifiedActionSource_'], {
    DB_CONFIG: { TABS: {
      QUALITY_INSPECTIONS: 'Inspections', QUALITY_NCR: 'Ncrs',
      QUALITY_ACTIONS: 'Actions', QUALITY_ACCEPTANCE: 'Acceptances'
    } },
    getTableRecords_: tab => tabs[tab] || [],
    assertRecordProjectOwnership_: (row, projectId) => {
      if (!row || String(row.Project_ID) !== String(projectId)) throw new Error('Project ownership mismatch');
      return true;
    }
  });
  assert.equal(context.assertUnifiedActionSource_('P-1', 'Quality_Management', 'QACT-1').Quality_Action_ID, 'QACT-1');
  assert.equal(context.assertUnifiedActionSource_('P-1', 'Quality_Management', 'ACC-1').Acceptance_ID, 'ACC-1');
  assert.throws(() => context.assertUnifiedActionSource_('P-1', 'Quality_Management', 'MISSING'), /not found/);
  tabs.Inspections.push({ Project_ID: 'P-1', Inspection_ID: 'QACT-1' });
  assert.throws(() => context.assertUnifiedActionSource_('P-1', 'Quality_Management', 'QACT-1'), /ambiguous/);
  tabs.Inspections.pop();
  tabs.Actions[0].Project_ID = 'P-2';
  assert.throws(() => context.assertUnifiedActionSource_('P-1', 'Quality_Management', 'QACT-1'), /Project ownership mismatch/);
});

test('unified action transition API enforces terminal states and audit attribution', () => {
  let saved = null;
  const context = runFunctions(['governanceText_', 'apiTransitionUnifiedAction'], {
    assertPermission_: () => ({ email: 'owner@example.com' }),
    assertProjectAssignment_: () => true,
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { UNIFIED_ACTIONS: 'Unified_Actions' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Action_ID: 'ACT-1', Status: 'InProgress' }),
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'ACT-1'; }
  });
  const result = context.apiTransitionUnifiedAction('P-1', 'ACT-1', 'Completed');
  assert.equal(result.status, 'Completed');
  assert.equal(saved[2].Closed_By, 'owner@example.com');
  assert.throws(() => context.apiTransitionUnifiedAction('P-1', 'ACT-1', 'Open'), /Invalid action transition/);
});

test('quality WBS references resolve only to an active Main WBS in the same project', () => {
  const records = {
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1', Is_Archived: 'FALSE' }]
  };
  const context = runFunctions(['assertGovernanceWbsReference_'], {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS' } },
    getTableRecords_: tab => records[tab] || [],
    findRecordRowById_: (tab, field, id) => (records[tab] || []).find(row => String(row[field] || '') === String(id)) || null,
    assertRecordProjectOwnership_: (row, projectId, label) => {
      if (!row || String(row.Project_ID) !== String(projectId)) throw new Error(label + ' project ownership mismatch');
      return row;
    }
  });
  assert.equal(context.assertGovernanceWbsReference_('P-1', 'MW-1', 'WBS').Main_WBS_ID, 'MW-1');
  assert.equal(context.assertGovernanceWbsReference_('P-1', '', 'WBS'), null);
  assert.throws(() => context.assertGovernanceWbsReference_('P-1', 'SW-1', 'WBS'), /not found|project ownership mismatch/);
  records.Main_WBS[0].Is_Archived = 'TRUE';
  assert.throws(() => context.assertGovernanceWbsReference_('P-1', 'MW-1', 'WBS'), /archived/);
  records.Main_WBS[0].Is_Archived = 'FALSE';
  records.Main_WBS[0].Project_ID = 'P-2';
  assert.throws(() => context.assertGovernanceWbsReference_('P-1', 'MW-1', 'WBS'), /project ownership mismatch/);
});

test('quality inspection and NCR activity links reject archived Activity or Main WBS parents', () => {
  const records = {
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'MW-1', Is_Archived: 'FALSE' }],
    Main_WBS: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1', Is_Archived: 'FALSE' }]
  };
  const context = runFunctions(['assertGovernanceActiveExecutionReference_'], {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', MAIN_WBS: 'Main_WBS' } },
    findRecordRowById_: (tab, idField, id) => (records[tab] || []).find(row => String(row[idField]) === String(id)) || null,
    assertRecordProjectOwnership_: (row, projectId, label) => {
      if (!row || String(row.Project_ID) !== String(projectId)) throw new Error(label + ' project ownership mismatch');
      return row;
    }
  });
  assert.equal(context.assertGovernanceActiveExecutionReference_('P-1', 'ACT-1', 'Inspection Activity').Activity_ID, 'ACT-1');
  records.Activities[0].Is_Archived = 'TRUE';
  assert.throws(() => context.assertGovernanceActiveExecutionReference_('P-1', 'ACT-1', 'Inspection Activity'), /archived/);
  records.Activities[0].Is_Archived = 'FALSE';
  records.Main_WBS[0].Is_Archived = 'TRUE';
  assert.throws(() => context.assertGovernanceActiveExecutionReference_('P-1', 'ACT-1', 'NCR Activity'), /Main WBS is archived/);
});

test('quality corrective action lifecycle requires NCR linkage and evidence-backed verification', () => {
  let saved = null;
  const shared = {
    assertPermission_: () => ({ email: 'qa@example.com' }),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: {
      QUALITY_NCR: 'Quality_NCR', QUALITY_ACTIONS: 'Quality_Actions', DOCUMENT_REGISTER: 'Document_Register',
      USERS: 'Users', PROJECT_ASSIGNMENTS: 'Project_Assignments'
    } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', NCR_ID: 'NCR-1', Quality_Action_ID: 'QACT-1', Status: 'Open' }),
    getTableRecords_: tab => tab === 'Users'
      ? [{ User_ID: 'U-1', Email: 'owner@example.com', Is_Active: true }]
      : tab === 'Project_Assignments'
        ? [{ User_ID: 'U-1', User_Email: 'owner@example.com', Project_ID: 'P-1', Assignment_Status: 'Active', Is_Active: true }]
        : tab === 'Document_Register'
          ? [{ Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Approved' }]
          : [],
    assertRecordProjectOwnership_: () => true,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'QACT-1'; }
  };
  const create = runFunctions(['governanceText_', 'governanceDate_', 'assertGovernanceProjectUser_', 'apiCreateQualityAction'], { ...shared });
  const created = create.apiCreateQualityAction('P-1', {
    NCR_ID: 'NCR-1', Action_Type: 'Corrective', Description: 'Replace damaged duct', Owner_Email: 'owner@example.com',
    Due_Date: '2026-12-15', Verification_Method: 'Re-inspection'
  });
  assert.equal(created.status, 'Open');
  assert.equal(saved[2].NCR_ID, 'NCR-1');
  assert.equal(saved[2].Owner_Email, 'owner@example.com');
  assert.equal(saved[2].Owner_User_ID, 'U-1');

  const unassigned = runFunctions(['governanceText_', 'governanceDate_', 'assertGovernanceProjectUser_', 'apiCreateQualityAction'], {
    ...shared,
    getTableRecords_: tab => tab === 'Users'
      ? [{ User_ID: 'U-1', Email: 'owner@example.com', Is_Active: true }] : []
  });
  assert.throws(() => unassigned.apiCreateQualityAction('P-1', {
    NCR_ID: 'NCR-1', Action_Type: 'Corrective', Description: 'Unassigned owner',
    Owner_Email: 'owner@example.com', Due_Date: '2026-12-15', Verification_Method: 'Re-inspection'
  }), /must be assigned to this project/);

  const transition = runFunctions(['governanceText_', 'apiTransitionQualityAction'], { ...shared });
  assert.equal(transition.apiTransitionQualityAction('P-1', 'QACT-1', 'InProgress').status, 'InProgress');
  const verify = runFunctions(['governanceText_', 'assertGovernanceDocumentEvidence_', 'apiVerifyQualityAction'], { ...shared,
    findRecordRowById_: () => ({ Project_ID: 'P-1', Quality_Action_ID: 'QACT-1', Status: 'ReadyForVerification' })
  });
  assert.throws(() => verify.apiVerifyQualityAction('P-1', 'QACT-1', [], true), /requires at least one approved document/);
  assert.equal(verify.apiVerifyQualityAction('P-1', 'QACT-1', ['DOC-1'], true).status, 'Verified');
  assert.equal(saved[2].Status, 'Verified');
});

test('quality acceptance requires positive accepted quantity, activity ownership and evidence', () => {
  let saved = null;
  let rollbackCalls = 0;
  const context = runFunctions(['governanceText_', 'assertGovernanceDocumentEvidence_', 'apiRecordQualityAcceptance'], {
    assertPermission_: () => ({ email: 'qa@example.com' }),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities', QUALITY_ACCEPTANCE: 'Quality_Acceptance', DOCUMENT_REGISTER: 'Document_Register' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Activity_ID: 'A-1' }),
    getTableRecords_: tab => tab === 'Document_Register'
      ? [{ Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Approved' }] : [],
    assertRecordProjectOwnership_: () => true,
    resolveExecutionParent_: (type, id) => ({ Main_WBS_ID: 'MW-1', Activity_ID: id, Sub_Activity_ID: '' }),
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    recalculateProjectProgressEngine_: () => ({ projectId: 'P-1' }),
    rollbackExecutionMutationAndRecalculate_: () => { rollbackCalls++; },
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'QACC-1'; }
  });
  assert.throws(() => context.apiRecordQualityAcceptance('P-1', {
    Activity_ID: 'A-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 0,
    Unit: 'm', evidenceIds: ['DOC-1']
  }), /positive number/);
  assert.throws(() => context.apiRecordQualityAcceptance('P-1', {
    Activity_ID: 'A-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 10,
    Unit: 'm', evidenceIds: []
  }), /requires at least one approved document/);
  const result = context.apiRecordQualityAcceptance('P-1', {
    Activity_ID: 'A-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 10,
    Unit: 'm', evidenceIds: ['DOC-1']
  });
  assert.equal(result.acceptedQuantity, 10);
  assert.deepEqual(result.rollSummary, { projectId: 'P-1' });
  assert.equal(saved[2].Status, 'Accepted');
  context.recalculateProjectProgressEngine_ = () => { throw new Error('progress roll-up failed'); };
  assert.throws(() => context.apiRecordQualityAcceptance('P-1', {
    Activity_ID: 'A-1', Acceptance_Type: 'Installed Quantity', Accepted_Quantity: 11,
    Unit: 'm', evidenceIds: ['DOC-1']
  }), /progress roll-up failed/);
  assert.equal(rollbackCalls, 1, 'failed progress roll-up must compensate the new acceptance and audit entry');
});

test('quality inspection results require a valid date, allowed result and evidence', () => {
  let saved = null;
  const context = runFunctions(['governanceText_', 'governanceDate_', 'assertGovernanceDocumentEvidence_', 'apiRecordQualityInspectionResult'], {
    assertPermission_: () => ({ email: 'inspector@example.com' }),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { QUALITY_INSPECTIONS: 'Quality_Inspections', DOCUMENT_REGISTER: 'Document_Register' } },
    findRecordRowById_: () => ({ Project_ID: 'P-1', Inspection_ID: 'INSP-1', Status: 'Requested' }),
    getTableRecords_: () => [{ Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Approved' }],
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'INSP-1'; }
  });
  assert.throws(() => context.apiRecordQualityInspectionResult(
    'P-1', 'INSP-1', 'Pass', '2026-12-03', 'Inspector', []
  ), /requires at least one approved document/);
  const result = context.apiRecordQualityInspectionResult(
    'P-1', 'INSP-1', 'Pass', '2026-12-03', 'Inspector', ['DOC-1']
  );
  assert.equal(result.status, 'Completed');
  assert.equal(saved[2].Result, 'Pass');
  assert.equal(saved[2].Inspector, 'Inspector');
  assert.equal(saved[2].Evidence_Document_IDs_JSON, '["DOC-1"]');
});

test('quality NCR closure requires verification and evidence before a transactional status update', () => {
  let saved = null;
  const context = runFunctions(['governanceText_', 'assertGovernanceDocumentEvidence_', 'apiTransitionQualityNcr'], {
    assertPermission_: () => ({ email: 'qa@example.com' }),
    assertProjectAssignment_: () => true,
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    DB_CONFIG: { TABS: { QUALITY_NCR: 'Quality_NCR', DOCUMENT_REGISTER: 'Document_Register' } },
    findRecordRowById_: () => ({
      Project_ID: 'P-1', NCR_ID: 'NCR-1', Status: 'Verification', Description: 'Test'
    }),
    getTableRecords_: () => [{ Project_ID: 'P-1', Document_Record_ID: 'DOC-1', Status: 'Approved' }],
    assertRecordProjectOwnership_: () => true,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    saveRecordAndAuditUnderLock_: (...args) => { saved = args; return 'NCR-1'; }
  });
  assert.throws(() => context.apiTransitionQualityNcr('P-1', 'NCR-1', 'Closed', [], true), /requires at least one approved document/);
  const result = context.apiTransitionQualityNcr('P-1', 'NCR-1', 'Closed', ['DOC-1'], true);
  assert.equal(result.status, 'Closed');
  assert.equal(saved[2].Status, 'Closed');
  assert.equal(saved[2].Verified_By, 'qa@example.com');
});

test('approved project baseline history must be complete, sequential and snapshot-valid', () => {
 const source = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
 const start = source.indexOf('function getApprovedProjectBaselines_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
   if (source[i] === '{') depth++;
   if (source[i] === '}') {
     depth--;
     if (depth === 0) { end = i + 1; break; }
   }
 }
 assert.ok(end > start);
 const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { BASELINES: 'Baselines' } },
   getTableRecords_: () => [
     { Baseline_ID: 'BL-2', Project_ID: 'P-1', Revision_Number: 2, Approved_By: 'pm', Approved_Date: '2026-12-04', Snapshot_JSON: '{}' },
     { Baseline_ID: 'BL-1', Project_ID: 'P-1', Revision_Number: 1, Approved_By: 'pm', Approved_Date: '2026-12-03', Snapshot_JSON: '{}' }
   ],
   assertRecordProjectOwnership_: () => true,
   assertChangeApprovalBaselineSnapshot_: () => ({ schemaVersion: 3 })
 });
 assert.deepEqual(JSON.parse(JSON.stringify(fn('P-1').map(row => row.Baseline_ID))), ['BL-1', 'BL-2']);
 const legacySequence = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { BASELINES: 'Baselines' } },
   getTableRecords_: () => [
     { Baseline_ID: 'BL-4', Project_ID: 'P-1', Revision_Number: 4, Approved_By: 'pm', Approved_Date: '2026-12-03', Snapshot_JSON: '{}' },
     { Baseline_ID: 'BL-5', Project_ID: 'P-1', Revision_Number: 5, Approved_By: 'pm', Approved_Date: '2026-12-04', Snapshot_JSON: '{}' }
   ],
   assertRecordProjectOwnership_: () => true,
   assertChangeApprovalBaselineSnapshot_: () => ({ schemaVersion: 3 })
 });
 assert.equal(legacySequence('P-1').length, 2);
 const gap = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   DB_CONFIG: { TABS: { BASELINES: 'Baselines' } },
   getTableRecords_: () => [
     { Baseline_ID: 'BL-1', Project_ID: 'P-1', Revision_Number: 1, Approved_By: 'pm', Approved_Date: '2026-12-03', Snapshot_JSON: '{}' },
     { Baseline_ID: 'BL-3', Project_ID: 'P-1', Revision_Number: 3, Approved_By: 'pm', Approved_Date: '2026-12-04', Snapshot_JSON: '{}' }
   ],
   assertRecordProjectOwnership_: () => true,
   assertChangeApprovalBaselineSnapshot_: () => ({ schemaVersion: 3 })
 });
 assert.throws(() => gap('P-1'), /incomplete, duplicated, or out of sequence/);
});

test('an approved change request blocks a second request until its transaction is committed', () => {
 const requests = [{ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Status: 'Approved' }];
 const context = runFunctions(['assertNoUnappliedApprovedChangeRequest_'], {
   DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_SET_JOURNAL: 'Change_Set_Journal' } },
   getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
   getTableRecords_: tab => tab === 'Change_Requests' ? requests : []
 });
 assert.throws(() => context.assertNoUnappliedApprovedChangeRequest_('P-1', 'CR-2'), /has not been committed/);
 assert.equal(context.assertNoUnappliedApprovedChangeRequest_('P-1', 'CR-1'), true);
 const committed = runFunctions(['assertNoUnappliedApprovedChangeRequest_'], {
   DB_CONFIG: { TABS: { CHANGE_REQUESTS: 'Change_Requests', CHANGE_SET_JOURNAL: 'Change_Set_Journal' } },
   getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
   getTableRecords_: tab => tab === 'Change_Requests' ? requests : [
     { Project_ID: 'P-1', Change_Request_ID: 'CR-1', Change_Set_ID: 'CS-1', Request_Fingerprint: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', Status: 'Committed' }
   ]
 });
 assert.equal(committed.assertNoUnappliedApprovedChangeRequest_('P-1', 'CR-2'), true);
});

test('all governance write endpoints refresh module permission and project assignment after acquiring the script lock', () => {
 const names = [
  'apiSaveMeetingRecord','apiTransitionMeetingRecord','apiSaveChangeRequest','apiRecordChangeApproval',
  'apiTransitionChangeRequest','apiUpsertUnifiedAction','apiTransitionUnifiedAction',
  'apiCreateDocumentRevision','apiSubmitDocumentRevisionForReview','apiAcknowledgeDocumentTransmittal',
  'apiRejectDocumentRevision','apiApproveDocumentRevision','apiSaveQualityInspection',
  'apiRecordQualityInspectionResult','apiCreateQualityNcr','apiCreateQualityAction',
  'apiTransitionQualityAction','apiVerifyQualityAction','apiRecordQualityAcceptance','apiTransitionQualityNcr'
 ];
 for (const name of names) {
  const start = source.indexOf('function ' + name + '(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
   if (source[i] === '{') depth++;
   if (source[i] === '}') {
    depth--;
    if (depth === 0) { end = i + 1; break; }
   }
  }
  assert.ok(start >= 0 && end > start, name + ' must exist');
  const body = source.slice(start, end);
  const lockAt = body.indexOf('waitLock(15000)');
  const firstAuth = body.indexOf('assertPermission_(');
  const secondAuth = body.indexOf('assertPermission_(', firstAuth + 1);
  const secondAssignment = body.indexOf('assertProjectAssignment_(ctx, projectId)', secondAuth);
  assert.ok(lockAt > firstAuth && secondAuth > lockAt && secondAssignment > secondAuth,
    name + ' must refresh permission and project assignment after acquiring the lock');
  assert.ok(body.includes('let ctx = assertPermission_('), name + ' must retain the refreshed context');
 }
 const transmittalStart = source.indexOf('function apiAcknowledgeDocumentTransmittal(');
 const transmittalEnd = source.indexOf('\nfunction ', transmittalStart + 1);
 const transmittal = source.slice(transmittalStart, transmittalEnd);
 assert.ok(transmittal.lastIndexOf('recipient !== String(ctx.email') > transmittal.indexOf('waitLock(15000)'),
   'transmittal recipient identity must be rechecked under lock');
});

test('approved change requests block new schedule baselines until a fingerprinted transaction commits', () => {
 const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
 const start = code.indexOf('function apiCreateProjectBaseline(');
 const end = code.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const body = code.slice(start, end);
 const gate = body.indexOf('assertNoUnappliedApprovedChangeRequest_(pid');
 const insert = body.indexOf('insertRecordWithGeneratedId_');
 assert.ok(gate > body.indexOf('lock.waitLock(15000)') && insert > gate);
 assert.ok(source.includes('assertNoUnappliedApprovedChangeRequest_(projectId, current.Change_Request_ID)'));
 assert.ok(source.includes('latest approved source baseline'));
 assert.ok(source.includes('latest consecutive source and target baseline revisions'));
});


test('shared save/audit transaction removes a partially persisted generated-ID row when append throws', () => {
 const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
 const start = code.indexOf('function saveRecordAndAuditUnderLock_(');
 const open = code.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < code.length; i++) {
  if (code[i] === '{') depth++;
  if (code[i] === '}') {
   depth--;
   if (depth === 0) { end = i + 1; break; }
  }
 }
 assert.ok(start >= 0 && end > start, 'shared save/audit helper must exist');
 const tables = { Meetings: [], Audit_Logs: [
  { Audit_ID: 'AUD-OLD', Action: 'CREATE_MEETING', Module_Name: 'Meeting_Management', Record_ID: 'MTG-OLD' }
 ] };
 let auditWrites = 0;
 const context = {
  LockService: { getScriptLock: () => ({ hasLock: () => true }) },
  DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
  insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
   record[idField] = 'MTG-000001';
   tables[tab].push({ ...record });
   throw new Error('simulated partial Sheets append');
  },
  getTableRecords_: tab => tables[tab] || [],
  findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
  deleteRecordsByIds_: (tab, field, ids) => {
   tables[tab] = tables[tab].filter(row => !ids.includes(row[field]));
  },
  invalidateTableCache_: () => {},
  writeAuditLog_: () => { auditWrites++; throw new Error('audit must not run after failed append'); }
 };
 const save = vm.runInNewContext('(' + code.slice(start, end) + ')', context);
 assert.throws(() => save(
  'Meetings', 'Meeting_ID', { Title: 'Test meeting' }, false, null,
  'MTG', 6, { email: 'pm@example.com' }, 'CREATE_MEETING', '',
  'Meeting_Management', 'Created meeting', ''
 ), /simulated partial Sheets append/);
 assert.deepEqual(tables.Meetings, []);
 assert.equal(tables.Audit_Logs.length, 1);
 assert.equal(tables.Audit_Logs[0].Audit_ID, 'AUD-OLD');
 assert.equal(auditWrites, 0);
});

test('shared save/audit transaction removes only the new audit row when audit append partially persists then throws', () => {
 const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
 const start = code.indexOf('function saveRecordAndAuditUnderLock_(');
 const open = code.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < code.length; i++) {
  if (code[i] === '{') depth++;
  if (code[i] === '}') {
   depth--;
   if (depth === 0) { end = i + 1; break; }
  }
 }
 assert.ok(start >= 0 && end > start, 'shared save/audit helper must exist');
 const tables = { Meetings: [], Audit_Logs: [
  { Audit_ID: 'AUD-OLD', Action: 'CREATE_MEETING', Module_Name: 'Meeting_Management', Record_ID: 'MTG-OLD' }
 ] };
 const context = {
  LockService: { getScriptLock: () => ({ hasLock: () => true }) },
  DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
  insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
   record[idField] = 'MTG-000002';
   tables[tab].push({ ...record });
   return record[idField];
  },
  getTableRecords_: tab => tables[tab] || [],
  findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
  deleteRecordsByIds_: (tab, field, ids) => {
   tables[tab] = tables[tab].filter(row => !ids.includes(row[field]));
  },
  invalidateTableCache_: () => {},
  writeAuditLog_: () => {
   tables.Audit_Logs.push({
    Audit_ID: 'AUD-NEW', Action: 'CREATE_MEETING',
    Module_Name: 'Meeting_Management', Record_ID: 'MTG-000002'
   });
   throw new Error('simulated partial audit append');
  }
 };
 const save = vm.runInNewContext('(' + code.slice(start, end) + ')', context);
 assert.throws(() => save(
  'Meetings', 'Meeting_ID', { Title: 'Test meeting' }, false, null,
  'MTG', 6, { email: 'pm@example.com' }, 'CREATE_MEETING', '',
  'Meeting_Management', 'Created meeting', ''
 ), /simulated partial audit append/);
 assert.deepEqual(tables.Meetings, []);
 assert.deepEqual(tables.Audit_Logs, [{
  Audit_ID: 'AUD-OLD', Action: 'CREATE_MEETING',
  Module_Name: 'Meeting_Management', Record_ID: 'MTG-OLD'
 }]);
});


test('governance read endpoint rejects missing or duplicate identities in authorized visible module rows', () => {
  const tabs = new Set(['Change_Requests', 'Change_Approvals', 'Unified_Actions', 'Meetings']);
  const baseContext = {
    getCurrentUserContext_: () => ({
      authenticated: true, isAdmin: false, assignedProjectIds: ['P-1'],
      permissions: { Change_Management: { view: true }, Approvals: { view: true }, Action_Register: { view: false }, Meeting_Management: { view: true }, Quality_Management: { view: true } }
    }),
    assertProjectAssignment_: () => true,
    getMasterSpreadsheet_: () => ({ getSheetByName: name => tabs.has(name) ? {} : null }),
    DB_CONFIG: { TABS: {
      CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals',
      UNIFIED_ACTIONS: 'Unified_Actions', MEETINGS: 'Meetings', DOCUMENT_REGISTER: 'Document_Register',
      QUALITY_INSPECTIONS: 'Quality_Inspections', QUALITY_NCR: 'Quality_NCR',
      QUALITY_ACTIONS: 'Quality_Actions', QUALITY_ACCEPTANCE: 'Quality_Acceptance'
    } },
    Utilities: { formatDate: () => '2026-12-03' },
    Session: { getScriptTimeZone: () => 'Asia/Hong_Kong' }
  };
  const unique = {
    Project_ID: 'P-1', Change_Request_ID: 'CR-1', Change_Approval_ID: 'CA-1',
    Action_ID: 'ACT-1', Meeting_ID: 'MTG-1', Document_Record_ID: 'DOC-1',
    Inspection_ID: 'INSP-1', NCR_ID: 'NCR-1', Quality_Action_ID: 'QA-1',
    Acceptance_ID: 'QACC-1', Status: 'Pending'
  };
  const duplicateContext = runFunctions(['governanceAssertUniqueRows_', 'apiGetGovernanceData'], Object.assign({}, baseContext, {
    getTableRecords_: () => [
      Object.assign({}, unique, { Change_Approval_ID: 'CA-1', Meeting_ID: 'MTG-1' }),
      Object.assign({}, unique, { Change_Approval_ID: 'CA-2', Meeting_ID: 'MTG-2' })
    ]
  }));
  assert.throws(() => duplicateContext.apiGetGovernanceData('P-1'), /duplicate Change_Request_ID/);

  const missingContext = runFunctions(['governanceAssertUniqueRows_', 'apiGetGovernanceData'], Object.assign({}, baseContext, {
    getTableRecords_: () => [Object.assign({}, unique, { Change_Request_ID: '' })]
  }));
  assert.throws(() => missingContext.apiGetGovernanceData('P-1'), /missing Change_Request_ID/);
});
