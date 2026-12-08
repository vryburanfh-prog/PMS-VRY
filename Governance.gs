'use strict';

function governanceText_(value, label) {
  const result = String(value == null ? '' : value).trim();
  if (!result) throw new Error(label + ' is required.');
  return result;
}
function governanceObject_(value, label) {
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch (_) { throw new Error(label + ' must be valid JSON.'); }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(label + ' must be an object.');
  return value;
}
function governanceDate_(value, label) {
  const raw = governanceText_(value, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + ' must use YYYY-MM-DD.');
  const parsed = new Date(raw + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw new Error(label + ' must be a real YYYY-MM-DD date.');
  }
  return raw;
}
function governanceImpactAssessment_(value) {
  const impacts = governanceObject_(value, 'Impact_Assessment_JSON');
  const areas = ['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality'];
  const missing = areas.filter(area => {
    const item = impacts[area];
    return !item || typeof item !== 'object' || typeof item.affected !== 'boolean' ||
      !String(item.summary || '').trim();
  });
  return { impacts: impacts, complete: missing.length === 0, missingAreas: missing };
}
function governanceApprovalSummary_(rows) {
  const stages = (rows || []).slice().sort((a, b) => Number(a.Stage_Order) - Number(b.Stage_Order));
  if (!stages.length) throw new Error('At least one approval stage is required.');
  const keys = new Set(), orders = new Set();
  let earlierStagesComplete = true;
  stages.forEach(stage => {
    const key = governanceText_(stage.Stage_Key, 'Stage_Key');
    const order = Number(stage.Stage_Order);
    if (!Number.isInteger(order) || order < 1 || keys.has(key) || orders.has(order)) {
      throw new Error('Approval stage keys and order values must be unique positive integers.');
    }
    keys.add(key); orders.add(order);
    const status = String(stage.Status || 'Pending');
    if (!['Pending', 'Approved', 'Rejected', 'Skipped'].includes(status)) throw new Error('Invalid approval stage status.');
    if (!String(stage.Assigned_To || '').trim()) throw new Error('Every approval stage requires a named Assigned_To approver.');
    if (['Approved', 'Rejected'].includes(status) && !String(stage.Decision_By || '').trim()) {
      throw new Error('Approved/rejected approval stages require Decision_By.');
    }
    if (['Approved', 'Rejected'].includes(status) &&
        String(stage.Assigned_To || '').trim().toLowerCase() !== String(stage.Decision_By || '').trim().toLowerCase()) {
      throw new Error('Approval decisions must be recorded by the assigned approver.');
    }
    if (['Approved', 'Rejected', 'Skipped'].includes(status) && !earlierStagesComplete) {
      throw new Error('Approval stages must be completed in order; an earlier stage is still pending or rejected.');
    }
    if (status === 'Skipped' && (!String(stage.Decision_By || '').trim() || !String(stage.Skip_Reason || '').trim())) {
      throw new Error('Skipped approval stages require Decision_By and Skip_Reason.');
    }
    if (!['Approved', 'Skipped'].includes(status)) earlierStagesComplete = false;
  });
  return {
    complete: stages.every(stage => ['Approved', 'Skipped'].includes(String(stage.Status || 'Pending'))),
    rejected: stages.some(stage => String(stage.Status || '') === 'Rejected'),
    pending: stages.filter(stage => String(stage.Status || 'Pending') === 'Pending')
  };
}
function governanceChangeTransition_(current, nextStatus, actor, reason, approvals, approvedBaseline) {
  const from = String(current.Status || 'Draft');
  const to = governanceText_(nextStatus, 'nextStatus');
  const allowed = {
    Draft: ['Submitted', 'Withdrawn'],
    Submitted: ['InReview', 'Withdrawn'],
    InReview: ['Approved', 'Rejected', 'Withdrawn'],
    Approved: [], Rejected: [], Withdrawn: []
  };
  if (!allowed[from] || allowed[from].indexOf(to) === -1) throw new Error('Invalid change request transition: ' + from + ' -> ' + to);
  const result = { from: from, to: to, actor: governanceText_(actor, 'actor'), reason: String(reason || '').trim() };
  if (to === 'Submitted') {
    governanceText_(current.Title, 'Title');
    governanceText_(current.Rationale, 'Rationale');
    if (!String(current.Source_Baseline_ID || '').trim() || Number(current.Source_Baseline_Revision) < 1) {
      throw new Error('A current approved source baseline is required before submitting a change request.');
    }
    const assessment = governanceImpactAssessment_(current.Impact_Assessment_JSON);
    if (!assessment.complete) throw new Error('Impact assessment is incomplete: ' + assessment.missingAreas.join(', '));
  }
  if (to === 'Rejected' && !result.reason) throw new Error('A rejection reason is required.');
  if (to === 'Approved') {
    const summary = governanceApprovalSummary_(approvals);
    if (summary.rejected || !summary.complete) throw new Error('All required approval stages must be approved before change approval.');
    const target = governanceObject_(approvedBaseline, 'approvedBaseline');
    const targetId = governanceText_(target.Baseline_ID || target.id, 'approvedBaseline.Baseline_ID');
    const targetRevision = Number(target.Revision_Number != null ? target.Revision_Number : target.revision);
    const sourceRevision = Number(current.Source_Baseline_Revision);
    if (!Number.isInteger(sourceRevision) || sourceRevision < 1 ||
        !Number.isInteger(targetRevision) || targetRevision !== sourceRevision + 1 ||
        targetId === String(current.Source_Baseline_ID || '')) {
      throw new Error('Approval must reference the next immutable baseline revision.');
    }
    result.approvedBaselineId = targetId;
    result.approvedBaselineRevision = targetRevision;
  }
  return result;
}

function assertGovernanceProjectUser_(projectId, emailValue, label) {
  const email = String(emailValue || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(label + ' must be a valid email address.');
  }
  const user = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).find(row =>
    String(row.Email || '').trim().toLowerCase() === email && isTruthySheetFlag_(row.Is_Active));
  if (!user || !String(user.User_ID || '').trim()) {
    throw new Error(label + ' must be an active registered PMS user.');
  }
  const userId = String(user.User_ID).trim();
  const assigned = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).some(row => {
    const sameUser = String(row.User_ID || '').trim() === userId ||
      String(row.User_Email || '').trim().toLowerCase() === email;
    const activeStatus = !['inactive', 'revoked', 'removed', 'false', '0'].includes(
      String(row.Assignment_Status || 'Active').trim().toLowerCase());
    const activeFlag = row.Is_Active == null || row.Is_Active === ''
      ? true : isTruthySheetFlag_(row.Is_Active);
    return sameUser && activeStatus && activeFlag &&
      String(row.Project_ID || '').trim() === String(projectId);
  });
  if (!assigned) throw new Error(label + ' must be assigned to this project.');
  return user;
}

function assertGovernanceWbsReference_(projectId, wbsIdValue, label) {
  const wbsId = String(wbsIdValue || '').trim();
  if (!wbsId) return null;
  const mainMatches = (getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).filter(row =>
    String(row.Main_WBS_ID || '').trim() === wbsId);
  const subMatches = ((typeof getOptionalTableRecords_ === 'function' ? getOptionalTableRecords_(DB_CONFIG.TABS.SUB_WBS) : (getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || [])) || []).filter(row =>
    String(row.Sub_WBS_ID || '').trim() === wbsId);
  const matches = mainMatches.concat(subMatches);
  if (matches.length > 1) throw new Error(label + ' is ambiguous across Main WBS and Sub WBS records.');
  const record = matches[0] || null;
  assertRecordProjectOwnership_(record, projectId, label);
  if (record.Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(record.Is_Archived || '').trim().toUpperCase()) !== -1) {
    throw new Error(label + ' is archived and cannot receive new or updated links.');
  }
  if (record.Sub_WBS_ID) {
    const parentMainId = String(record.Parent_Main_WBS_ID || record.Main_WBS_ID || record.Parent_WBS_ID || '').trim();
    if (!parentMainId) throw new Error(label + ' legacy Sub WBS has no parent Main WBS.');
    const parents = (getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).filter(row =>
      String(row.Main_WBS_ID || '').trim() === parentMainId);
    if (parents.length !== 1) throw new Error(label + ' legacy Sub WBS parent Main WBS is missing or ambiguous.');
    assertRecordProjectOwnership_(parents[0], projectId, label + ' parent Main WBS');
    if (parents[0].Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(parents[0].Is_Archived || '').trim().toUpperCase()) !== -1) {
      throw new Error(label + ' parent Main WBS is archived.');
    }
  }
  return record;
}

function assertGovernanceActiveExecutionReference_(projectId, activityIdValue, label) {
  const activityId = String(activityIdValue || '').trim();
  if (!activityId) return null;
  const activity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId);
  assertRecordProjectOwnership_(activity, projectId, label);
  if (activity.Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(activity.Is_Archived || '').trim().toUpperCase()) !== -1) {
    throw new Error(label + ' is archived and cannot receive new or updated quality records.');
  }
  const mainId = String(activity.Main_WBS_ID || '').trim();
  if (!mainId) throw new Error(label + ' has no Main WBS parent.');
  const main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
  assertRecordProjectOwnership_(main, projectId, label + ' Main WBS');
  if (main.Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(main.Is_Archived || '').trim().toUpperCase()) !== -1) {
    throw new Error(label + ' Main WBS is archived.');
  }
  return activity;
}

function assertGovernanceDocumentEvidence_(projectId, evidenceIdsValue, label, required) {
  const raw = evidenceIdsValue == null ? [] : evidenceIdsValue;
  if (!Array.isArray(raw)) throw new Error(label + ' must be an array of Document_Record_ID values.');
  const ids = raw.map(value => governanceText_(value, label + ' Document_Record_ID'));
  if (new Set(ids).size !== ids.length) throw new Error(label + ' contains duplicate document references.');
  if (required && !ids.length) throw new Error(label + ' requires at least one approved document reference.');
  const documents = getTableRecords_(DB_CONFIG.TABS.DOCUMENT_REGISTER) || [];
  ids.forEach(id => {
    const matches = documents.filter(row => String(row.Document_Record_ID || '').trim() === id);
    if (matches.length !== 1) {
      throw new Error(label + ' document ' + id + ' is missing or duplicated.');
    }
    const document = matches[0];
    assertRecordProjectOwnership_(document, projectId, label + ' document');
    if (String(document.Status || '') !== 'Approved') {
      throw new Error(label + ' document ' + id + ' must be an approved revision.');
    }
  });
  return ids;
}

function governanceAssertUniqueRows_(rows, idColumn, label) {
  const seen = new Set();
  (Array.isArray(rows) ? rows : []).forEach(function (row, index) {
    const id = String(row && row[idColumn] || '').trim();
    if (!id) {
      throw new Error(String(label || 'Governance read') +
        ' contains a visible row with missing ' + idColumn + ' (row index ' + index + ').');
    }
    if (seen.has(id)) {
      throw new Error(String(label || 'Governance read') +
        ' contains duplicate ' + idColumn + ' "' + id + '" (row index ' + index + ').');
    }
    seen.add(id);
  });
  return true;
}

function apiGetGovernanceData(projectId) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error('Authentication required.');
  assertProjectAssignment_(ctx, projectId);
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const canView = moduleName => ctx.isAdmin === true ||
    Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  const ss = getMasterSpreadsheet_();
  const coverage = {};
  const read = (allowed, tab, idColumn) => {
    if (!allowed) { coverage[tab] = 'restricted'; return null; }
    if (!ss.getSheetByName(tab)) { coverage[tab] = 'schema-not-migrated'; return null; }
    coverage[tab] = 'available';
    const rows = (getTableRecords_(tab) || [])
      .filter(row => String(row.Project_ID || '').trim() === pid);
    governanceAssertUniqueRows_(rows, idColumn, tab);
    return rows.map(row => {
      const clean = {};
      Object.keys(row).forEach(key => { if (key !== '_rowIndex') clean[key] = row[key]; });
      return clean;
    });
  };
  const approvalRows = read(canView('Approvals'), DB_CONFIG.TABS.CHANGE_APPROVALS, 'Change_Approval_ID');
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const changeApprovals = Array.isArray(approvalRows) ? approvalRows.map(row => Object.assign({}, row, {
    Is_Overdue: String(row.Status || 'Pending') === 'Pending' &&
      Boolean(String(row.Due_At || '').trim()) && String(row.Due_At).slice(0, 10) < today
  })) : approvalRows;
  return {
    success: true,
    meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'governance-data' },
    coverage: coverage,
    changeRequests: read(canView('Change_Management'), DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID'),
    changeApprovals: changeApprovals,
    actions: read(canView('Action_Register'), DB_CONFIG.TABS.UNIFIED_ACTIONS, 'Action_ID'),
    meetings: read(canView('Meeting_Management'), DB_CONFIG.TABS.MEETINGS, 'Meeting_ID'),
    documents: read(canView('Document_Control'), DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID'),
    inspections: read(canView('Quality_Management'), DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID'),
    ncrs: read(canView('Quality_Management'), DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID'),
    qualityActions: read(canView('Quality_Management'), DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID'),
    acceptances: read(canView('Quality_Management'), DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Acceptance_ID')
  };
}

function apiSaveMeetingRecord(projectId, payload) {
  let ctx = assertPermission_('Meeting_Management', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Meeting_Management', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const pid = String(projectId || '').trim();
    if (!pid) throw new Error('Project_ID is required.');
    if (!findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid)) throw new Error('Project not found.');
    const input = payload || {};
    const meetingType = governanceText_(input.Meeting_Type || input.meetingType, 'Meeting_Type');
    const title = governanceText_(input.Title || input.title, 'Title');
    const meetingDate = governanceDate_(input.Meeting_Date || input.meetingDate, 'Meeting_Date');
    const chairEmail = String(input.Chair_Email || input.chairEmail || '').trim().toLowerCase();
    if (chairEmail) assertGovernanceProjectUser_(pid, chairEmail, 'Meeting chair');
    const attendees = Array.isArray(input.Attendees || input.attendees)
      ? (input.Attendees || input.attendees).map(value => governanceText_(value, 'Attendee')).slice(0, 100)
      : [];
    if ((input.Attendees || input.attendees || []).length > 100) throw new Error('A meeting may list at most 100 attendees.');
    const agenda = governanceObject_(input.Agenda_JSON || input.agenda || {}, 'Agenda_JSON');
    const decisions = governanceObject_(input.Decisions_JSON || input.decisions || {}, 'Decisions_JSON');
    const now = getNowTimestamp_();
    const record = {
      Project_ID: pid, Meeting_Type: meetingType, Title: title,
      Meeting_Date: meetingDate, Chair_Email: chairEmail,
      Attendees_JSON: JSON.stringify(attendees),
      Agenda_JSON: JSON.stringify(agenda),
      Minutes: String(input.Minutes || input.minutes || '').trim(),
      Decisions_JSON: JSON.stringify(decisions),
      Status: 'Scheduled', Created_By: String(ctx.email || ''),
      Created_At: now, Updated_By: String(ctx.email || ''), Updated_At: now
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.MEETINGS, 'Meeting_ID', record, false, null, 'MTG', 6, ctx,
      'CREATE_MEETING', '', 'Meeting_Management', 'Created project meeting record', ''
    );
    return { success: true, meetingId: id, status: 'Scheduled' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiTransitionMeetingRecord(projectId, meetingId, nextStatus, payload) {
  const targetStatus = governanceText_(nextStatus, 'nextStatus');
  let ctx = assertPermission_('Meeting_Management', targetStatus === 'Closed' ? 'approve' : 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Meeting_Management', targetStatus === 'Closed' ? 'approve' : 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.MEETINGS, 'Meeting_ID', meetingId);
    assertRecordProjectOwnership_(existing, projectId, 'Meeting');
    const from = String(existing.Status || 'Scheduled');
    const allowed = { Scheduled: ['Held', 'Cancelled'], Held: ['Closed'], Cancelled: [], Closed: [] };
    if (!allowed[from] || allowed[from].indexOf(targetStatus) === -1) {
      throw new Error('Invalid meeting transition: ' + from + ' -> ' + targetStatus);
    }
    const input = payload || {};
    const updates = {
      Status: targetStatus,
      Updated_By: String(ctx.email || ''),
      Updated_At: getNowTimestamp_()
    };
    if (targetStatus === 'Cancelled') {
      updates.Cancellation_Reason = governanceText_(
        input.Cancellation_Reason || input.cancellationReason, 'Cancellation_Reason'
      );
    }
    if (targetStatus === 'Held' || targetStatus === 'Closed') {
      const minutes = String(input.Minutes || input.minutes || existing.Minutes || '').trim();
      if (!minutes) throw new Error('Meeting minutes are required before marking a meeting Held or Closed.');
      updates.Minutes = minutes;
      if (input.Decisions_JSON || input.decisions) {
        updates.Decisions_JSON = JSON.stringify(governanceObject_(input.Decisions_JSON || input.decisions, 'Decisions_JSON'));
      }
      if (targetStatus === 'Held') {
        updates.Held_By = String(ctx.email || '');
        updates.Held_At = getNowTimestamp_();
      } else {
        updates.Closed_By = String(ctx.email || '');
        updates.Closed_At = getNowTimestamp_();
      }
    }
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.MEETINGS, 'Meeting_ID', updates, true, existing,
      '', 0, ctx, '', 'TRANSITION_MEETING', 'Meeting_Management', '',
      'Changed meeting status to ' + targetStatus
    );
    return { success: true, meetingId: String(meetingId), status: targetStatus };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSaveChangeRequest(projectId, payload) {
  let ctx = assertPermission_('Change_Management', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Change_Management', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const pid = String(projectId || '').trim();
    if (!pid) throw new Error('Project_ID is required.');
    if (!findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid)) throw new Error('Project not found.');
    const input = payload || {};
    const title = governanceText_(input.Title || input.title, 'Title');
    const rationale = governanceText_(input.Rationale || input.rationale, 'Rationale');
    const impact = input.Impact_Assessment_JSON || input.impactAssessment || {};
    const impactJson = JSON.stringify(governanceObject_(impact, 'Impact_Assessment_JSON'));
    const baselines = (getTableRecords_(DB_CONFIG.TABS.BASELINES) || [])
      .filter(row => String(row.Project_ID || '').trim() === pid)
      .sort((a, b) => Number(b.Revision_Number || 0) - Number(a.Revision_Number || 0));
    const sourceBaseline = baselines[0] || null;
    const now = getNowTimestamp_();
    const record = {
      Project_ID: pid, Title: title,
      Description: String(input.Description || input.description || '').trim(),
      Rationale: rationale, Status: 'Draft',
      Requested_By: String(ctx.email || ''), Requested_At: now,
      Impact_Assessment_JSON: impactJson,
      Supporting_Document_IDs_JSON: JSON.stringify(assertGovernanceDocumentEvidence_(pid, input.supportingDocumentIds, 'Change Request supporting evidence', false)),
      Source_Baseline_ID: sourceBaseline ? sourceBaseline.Baseline_ID : '',
      Source_Baseline_Revision: sourceBaseline ? Number(sourceBaseline.Revision_Number) : '',
      Created_At: now, Updated_At: now
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', record, false, null, 'CR', 5, ctx,
      'CREATE_CHANGE_REQUEST', '', 'Change_Management', 'Created change request', ''
    );
    return { success: true, changeRequestId: id, status: 'Draft' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiRecordChangeApproval(projectId, changeRequestId, stagePayload) {
  const input = stagePayload || {};
  const status = String(input.Status || input.status || 'Pending');
  const decisionAction = ['Approved', 'Rejected', 'Skipped'].includes(status);
  let ctx = assertPermission_('Approvals', decisionAction ? 'approve' : 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Approvals', decisionAction ? 'approve' : 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    if (!decisionAction) assertExecutionProjectActive_(projectId);
    const change = findRecordRowById_(DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', changeRequestId);
    assertRecordProjectOwnership_(change, projectId, 'Change Request');
    if (String(change.Status || '') !== 'InReview') throw new Error('Change approvals can only be recorded while the request is InReview.');
    const stageKey = governanceText_(input.Stage_Key || input.stageKey, 'Stage_Key');
    const stageOrder = Number(input.Stage_Order != null ? input.Stage_Order : input.order);
    if (!Number.isInteger(stageOrder) || stageOrder < 1) throw new Error('Stage_Order must be a positive integer.');
    if (!['Pending', 'Approved', 'Rejected', 'Skipped'].includes(status)) throw new Error('Invalid approval stage status.');
    const requiredRole = governanceText_(input.Required_Role || input.requiredRole, 'Required_Role');
    const assignedTo = String(input.Assigned_To || input.assignedTo || '').trim().toLowerCase();
    if (!assignedTo) throw new Error('Approval stage must be assigned to a named approver.');
    const assignedUser = assertGovernanceProjectUser_(projectId, assignedTo, 'Approval assignee');
    const assignedRole = normalizeRoleName_(assignedUser.Role_Name || assignedUser.Role_ID);
    if (assignedRole !== requiredRole) {
      throw new Error('Assigned approver role must match the approval stage Required_Role, including when configured by an Administrator.');
    }
    if (decisionAction && ctx.isAdmin !== true && requiredRole !== String(ctx.role || '')) {
      throw new Error('The current role is not authorized for this approval stage.');
    }
    if (['Approved', 'Rejected'].includes(status) && assignedTo !== String(ctx.email || '').trim().toLowerCase()) {
      throw new Error('Only the assigned approver can record an approval decision; Administrators may skip with a reason.');
    }
    if (status === 'Skipped' && ctx.isAdmin !== true) throw new Error('Only an Administrator may skip a required approval stage.');
    if (['Approved', 'Rejected'].includes(status) && !String(ctx.email || '').trim()) throw new Error('Decision actor attribution is required.');
    if (status === 'Skipped' && !String(input.Skip_Reason || input.skipReason || '').trim()) throw new Error('Skipped approval stage requires a reason.');
    const stageRows = (getTableRecords_(DB_CONFIG.TABS.CHANGE_APPROVALS) || []).filter(row =>
      String(row.Project_ID || '').trim() === String(projectId) &&
      String(row.Change_Request_ID || '').trim() === String(changeRequestId));
    if (decisionAction) {
      const earlierIncomplete = stageRows.some(row =>
        Number(row.Stage_Order) < stageOrder &&
        !['Approved', 'Skipped'].includes(String(row.Status || 'Pending')));
      if (earlierIncomplete) throw new Error('Approval stages must be decided in order; an earlier stage is still pending or rejected.');
    }
    const matchingKeyStages = stageRows.filter(row => String(row.Stage_Key || '').trim() === stageKey);
    if (matchingKeyStages.length > 1) throw new Error('Approval stage key is duplicated for this change request.');
    const existing = matchingKeyStages[0] || null;
    const conflictingOrder = stageRows.some(row =>
      String(row.Stage_Key || '').trim() !== stageKey && Number(row.Stage_Order) === stageOrder);
    if (conflictingOrder) throw new Error('Approval stage order is already assigned to another stage.');
    if (existing && ['Approved', 'Rejected', 'Skipped'].includes(String(existing.Status || ''))) {
      throw new Error('Recorded approval decisions are immutable; create a new change request or approval stage for a new decision.');
    }
    const previousAssignee = String(existing && existing.Assigned_To || '').trim().toLowerCase();
    let delegatedFrom = String(existing && existing.Delegated_From || '').trim();
    if (existing && assignedTo !== previousAssignee) {
      if (ctx.isAdmin !== true && String(ctx.email || '').trim().toLowerCase() !== previousAssignee) {
        throw new Error('Only the current assigned approver or an Administrator may delegate a pending approval stage.');
      }
      delegatedFrom = previousAssignee;
    } else if (!existing && String(input.Delegated_From || '').trim()) {
      delegatedFrom = String(input.Delegated_From || '').trim().toLowerCase();
      if (ctx.isAdmin !== true && delegatedFrom !== String(ctx.email || '').trim().toLowerCase()) {
        throw new Error('Delegated_From must identify the authenticated delegating user.');
      }
      if (delegatedFrom === assignedTo) throw new Error('A delegated approval stage must have a different assignee.');
    }
    const dueAtInput = String(input.Due_At || input.dueAt || '').trim();
    const dueAt = dueAtInput ? governanceDate_(dueAtInput, 'Due_At') :
      String(existing && existing.Due_At || '').trim();
    const record = {
      Project_ID: String(projectId), Change_Request_ID: String(changeRequestId),
      Stage_Key: stageKey, Stage_Order: stageOrder,
      Required_Role: requiredRole,
      Assigned_To: String(input.Assigned_To || input.assignedTo || '').trim(),
      Status: status, Decision: String(input.Decision || input.decision || '').trim(),
      Decision_By: ['Approved', 'Rejected', 'Skipped'].includes(status) ? String(ctx.email || '') : '',
      Decision_At: ['Approved', 'Rejected', 'Skipped'].includes(status) ? getNowTimestamp_() : '',
      Comments: String(input.Comments || input.comments || '').trim(),
      Delegated_From: delegatedFrom,
      Due_At: dueAt,
      Skip_Reason: String(input.Skip_Reason || input.skipReason || '').trim()
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.CHANGE_APPROVALS, 'Change_Approval_ID', record, Boolean(existing), existing,
      'CHGAPP', 5, ctx, 'CREATE_CHANGE_APPROVAL', 'UPDATE_CHANGE_APPROVAL', 'Approvals',
      'Created change approval stage', 'Updated change approval stage'
    );
    return { success: true, approvalId: id, status: status };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function assertChangeApprovalBaselineSnapshot_(baseline) {
  if (!baseline || !String(baseline.Snapshot_JSON || '').trim()) {
    throw new Error('Approved baseline must include an immutable schedule snapshot.');
  }
  let snapshot;
  try { snapshot = JSON.parse(String(baseline.Snapshot_JSON)); }
  catch (_) { throw new Error('Approved baseline snapshot must be valid JSON.'); }
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) ||
      Number(snapshot.schemaVersion) !== 3) {
    throw new Error('Change approval requires a schema-version 3 immutable schedule baseline.');
  }
  ['mainWbs', 'subWbs', 'activities', 'dependencies'].forEach(key => {
    if (!Array.isArray(snapshot[key])) {
      throw new Error('Approved baseline snapshot is incomplete: ' + key + ' must be an array.');
    }
  });
  const calendar = snapshot.scheduleCalendar;
  if (!calendar || typeof calendar !== 'object' || Array.isArray(calendar) ||
      !['assigned', 'unassigned'].includes(String(calendar.status || ''))) {
    throw new Error('Approved baseline snapshot must preserve an explicit schedule-calendar state.');
  }
  if (calendar.status === 'assigned') {
    if (!String(calendar.calendarId || '').trim() ||
        !Number.isInteger(Number(calendar.version)) || Number(calendar.version) < 1 ||
        !Number.isInteger(Number(calendar.assignmentVersion)) || Number(calendar.assignmentVersion) < 1 ||
        !/^[a-f0-9]{64}$/i.test(String(calendar.definitionHash || '')) ||
        calendar.applied !== true) {
      throw new Error('Approved baseline snapshot has incomplete immutable calendar provenance.');
    }
  } else if (calendar.calendarId != null || calendar.version != null ||
      calendar.assignmentVersion != null || calendar.definitionHash != null || calendar.applied !== false) {
    throw new Error('Unassigned baseline calendar state must not contain an inferred calendar or version.');
  }
  return snapshot;
}

function getApprovedProjectBaselines_(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required for baseline history validation.');
  const rows = (getTableRecords_(DB_CONFIG.TABS.BASELINES) || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === pid &&
      (String(row.Approved_By || '').trim() || String(row.Approved_Date || '').trim() ||
       String(row.Snapshot_JSON || '').trim());
  }).sort(function (a, b) {
    return Number(a.Revision_Number) - Number(b.Revision_Number);
  });
  const seenIds = {};
  let previousRevision = null;
  rows.forEach(function (row) {
    const baselineId = String(row.Baseline_ID || '').trim();
    const revision = Number(row.Revision_Number);
    if (!baselineId || seenIds[baselineId] || !String(row.Approved_By || '').trim() ||
        !String(row.Approved_Date || '').trim() || !String(row.Snapshot_JSON || '').trim() ||
        !Number.isInteger(revision) || revision < 1 ||
        (previousRevision !== null && revision !== previousRevision + 1)) {
      throw new Error('Approved project baseline history is incomplete, duplicated, or out of sequence.');
    }
    seenIds[baselineId] = true;
    previousRevision = revision;
    assertRecordProjectOwnership_(row, pid, 'Approved baseline');
    assertChangeApprovalBaselineSnapshot_(row);
  });
  return rows;
}

function assertNoUnappliedApprovedChangeRequest_(projectId, excludedRequestId) {
  const pid = String(projectId || '').trim();
  const ss = getMasterSpreadsheet_();
  const requestsTab = DB_CONFIG.TABS.CHANGE_REQUESTS;
  const journalTab = DB_CONFIG.TABS.CHANGE_SET_JOURNAL;
  if (!ss.getSheetByName(requestsTab)) return true;
  if (!ss.getSheetByName(journalTab)) {
    throw new Error('Change-set journal schema is unavailable; approved change requests cannot be safely advanced.');
  }
  const requests = getTableRecords_(requestsTab) || [];
  const journals = getTableRecords_(journalTab) || [];
  const pending = [];
  requests.forEach(function (request) {
    const requestId = String(request.Change_Request_ID || '').trim();
    if (String(request.Project_ID || '').trim() !== pid || String(request.Status || '') !== 'Approved' ||
        !requestId || requestId === String(excludedRequestId || '').trim()) return;
    const entries = journals.filter(function (journal) {
      return String(journal.Project_ID || '').trim() === pid &&
        String(journal.Change_Request_ID || '').trim() === requestId;
    });
    if (entries.length > 1) {
      throw new Error('Approved change request has multiple change-set journal entries and requires Administrator reconciliation: ' + requestId);
    }
    if (!entries.length || String(entries[0].Status || '') !== 'Committed' ||
        !String(entries[0].Change_Set_ID || '').trim() ||
        !/^[a-f0-9]{64}$/i.test(String(entries[0].Request_Fingerprint || '').trim())) pending.push(requestId);
  });
  if (pending.length) {
    throw new Error('An earlier approved change request has not been committed; finish or reconcile it before starting another baseline transition: ' + pending.join(', '));
  }
  return true;
}

function apiTransitionChangeRequest(projectId, changeRequestId, nextStatus, reason, approvedBaselineId) {
  const action = String(nextStatus || '').trim() === 'Approved' || String(nextStatus || '').trim() === 'Rejected'
    ? 'approve' : 'edit';
  const moduleName = action === 'approve' ? 'Approvals' : 'Change_Management';
  let ctx = assertPermission_(moduleName, action, projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_(moduleName, action, projectId);
    assertProjectAssignment_(ctx, projectId);
    if (['Approved', 'Rejected', 'Withdrawn'].indexOf(String(nextStatus || '').trim()) === -1) {
      assertExecutionProjectActive_(projectId);
    }
    const current = findRecordRowById_(DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', changeRequestId);
    assertRecordProjectOwnership_(current, projectId, 'Change Request');
    const approvals = (getTableRecords_(DB_CONFIG.TABS.CHANGE_APPROVALS) || []).filter(row =>
      String(row.Project_ID || '').trim() === String(projectId) &&
      String(row.Change_Request_ID || '').trim() === String(changeRequestId));
    const targetStatus = String(nextStatus || '').trim();
    let baseline = null;
    if (targetStatus === 'Submitted' || targetStatus === 'Approved') {
      assertNoUnappliedApprovedChangeRequest_(projectId, current.Change_Request_ID);
    }
    const baselineHistory = targetStatus === 'Submitted' || targetStatus === 'Approved'
      ? getApprovedProjectBaselines_(projectId) : [];
    if (targetStatus === 'Submitted') {
      const sourceBaseline = findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', current.Source_Baseline_ID);
      assertRecordProjectOwnership_(sourceBaseline, projectId, 'Source baseline');
      const sourceIndex = baselineHistory.findIndex(row => String(row.Baseline_ID) === String(sourceBaseline.Baseline_ID));
      if (!baselineHistory.length || sourceIndex < 0 || sourceIndex !== baselineHistory.length - 1 ||
          Number(sourceBaseline.Revision_Number) !== Number(current.Source_Baseline_Revision)) {
        throw new Error('A change request must be submitted against the latest approved source baseline.');
      }
    }
    if (targetStatus === 'Approved') {
      baseline = findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', approvedBaselineId);
      assertRecordProjectOwnership_(baseline, projectId, 'Approved baseline');
      const sourceBaseline = findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', current.Source_Baseline_ID);
      assertRecordProjectOwnership_(sourceBaseline, projectId, 'Source baseline');
      const sourceIndex = baselineHistory.findIndex(row => String(row.Baseline_ID) === String(sourceBaseline.Baseline_ID));
      const targetIndex = baselineHistory.findIndex(row => String(row.Baseline_ID) === String(baseline.Baseline_ID));
      if (baselineHistory.length < 2 || sourceIndex < 0 || targetIndex < 0 ||
          sourceIndex !== baselineHistory.length - 2 || targetIndex !== baselineHistory.length - 1 ||
          Number(sourceBaseline.Revision_Number) !== Number(current.Source_Baseline_Revision)) {
        throw new Error('Change approval must use the latest consecutive source and target baseline revisions.');
      }
    }
    if (targetStatus === 'Approved' || targetStatus === 'Rejected') {
      if (String(current.Requested_By || '').trim().toLowerCase() === String(ctx.email || '').trim().toLowerCase()) {
        throw new Error('The change requester cannot approve or reject their own change request.');
      }
      const approvalSummary = governanceApprovalSummary_(approvals);
      if (targetStatus === 'Rejected' && !approvalSummary.rejected) {
        throw new Error('A change request can be rejected only after an assigned approval stage records Rejected.');
      }
    }
    const transition = governanceChangeTransition_(current, nextStatus, ctx.email,
      reason, approvals, baseline && {
        Baseline_ID: baseline.Baseline_ID, Revision_Number: baseline.Revision_Number
      });
    const updates = {
      Status: transition.to, Decision: transition.reason,
      Decision_By: transition.actor, Decision_At: getNowTimestamp_(), Updated_At: getNowTimestamp_()
    };
    if (transition.to === 'Approved') {
      updates.Approved_Baseline_ID = transition.approvedBaselineId;
      updates.Approved_Baseline_Revision = transition.approvedBaselineRevision;
    }
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', updates, true, current,
      '', 0, ctx, '', 'TRANSITION_CHANGE_REQUEST', 'Change_Management', '',
      'Changed status to ' + transition.to + ': ' + transition.reason
    );
    return { success: true, changeRequestId: String(changeRequestId), status: transition.to };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function assertUnifiedActionSource_(projectId, sourceModuleValue, sourceRecordIdValue) {
  const sourceModule = governanceText_(sourceModuleValue, 'Source_Module');
  const sourceRecordId = governanceText_(sourceRecordIdValue, 'Source_Record_ID');
  const sources = {
    Risks: [[DB_CONFIG.TABS.RISKS, 'Risk_ID']],
    Issues: [[DB_CONFIG.TABS.ISSUES, 'Issue_ID']],
    Change_Management: [[DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID']],
    Approvals: [[DB_CONFIG.TABS.CHANGE_APPROVALS, 'Change_Approval_ID']],
    Document_Control: [[DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID']],
    Quality_Management: [
      [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID'],
      [DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID'],
      [DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID'],
      [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Acceptance_ID']
    ],
    WBS_Schedule: [[DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID']],
    Weekly_Reports: [[DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID']],
    Meetings: [[DB_CONFIG.TABS.MEETINGS, 'Meeting_ID']]
  };
  const configs = sources[sourceModule];
  if (!configs) throw new Error('Unsupported unified action source module: ' + sourceModule);
  const matches = [];
  configs.forEach(config => {
    (getTableRecords_(config[0]) || []).forEach(row => {
      if (String(row[config[1]] || '').trim() === sourceRecordId) {
        matches.push({ row: row, table: config[0] });
      }
    });
  });
  if (matches.length !== 1) {
    throw new Error(matches.length
      ? 'Unified Action source record ID is ambiguous across the selected module.'
      : 'Unified Action source record was not found in the selected module.');
  }
  const sourceRecord = matches[0].row;
  assertRecordProjectOwnership_(sourceRecord, projectId, 'Unified Action source');
  if (sourceRecord.Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(sourceRecord.Is_Archived || '').trim().toUpperCase()) !== -1) {
    throw new Error('Archived records cannot receive new Unified Actions.');
  }
  if (sourceModule === 'WBS_Schedule') {
    assertGovernanceActiveExecutionReference_(projectId, sourceRecord.Activity_ID, 'Unified Action Activity');
  }
  return sourceRecord;
}

function apiUpsertUnifiedAction(projectId, payload) {
  const input = payload || {};
  const actionId = String(input.Action_ID || input.actionId || '').trim();
  let ctx = assertPermission_('Action_Register', actionId ? 'edit' : 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Action_Register', actionId ? 'edit' : 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const status = String(input.Status || input.status || 'Open');
    if (!['Open', 'InProgress', 'Blocked', 'Completed', 'Cancelled'].includes(status)) throw new Error('Invalid action status.');
    const sourceModule = governanceText_(input.Source_Module || input.sourceModule, 'Source_Module');
    const sourceRecordId = governanceText_(input.Source_Record_ID || input.sourceRecordId, 'Source_Record_ID');
    assertUnifiedActionSource_(projectId, sourceModule, sourceRecordId);
    const ownerEmail = governanceText_(input.Owner_Email || input.owner, 'Owner_Email').toLowerCase();
    const ownerUser = assertGovernanceProjectUser_(projectId, ownerEmail, 'Unified Action owner');
    const ownerUserId = String(ownerUser.User_ID).trim();
    const requestedOwnerUserId = String(input.Owner_User_ID || '').trim();
    if (requestedOwnerUserId && requestedOwnerUserId !== ownerUserId) {
      throw new Error('Owner_User_ID does not match Owner_Email.');
    }
    const record = {
      Project_ID: String(projectId),
      Source_Module: sourceModule,
      Source_Record_ID: sourceRecordId,
      Action_Type: String(input.Action_Type || input.actionType || 'FollowUp'),
      Title: governanceText_(input.Title || input.title, 'Title'),
      Description: String(input.Description || input.description || '').trim(),
      Owner_User_ID: ownerUserId,
      Owner_Email: ownerEmail,
      Priority: governanceText_(input.Priority || input.priority, 'Priority'),
      Due_Date: governanceDate_(input.Due_Date || input.dueDate, 'Due_Date'),
      Status: status,
      Escalation_Level: String(input.Escalation_Level || 'None'),
      Evidence_Document_IDs_JSON: JSON.stringify(assertGovernanceDocumentEvidence_(projectId, input.evidenceIds, 'Unified Action evidence', false)),
      Updated_By: String(ctx.email || ''), Updated_At: getNowTimestamp_()
    };
    let existing = null;
    if (actionId) {
      existing = findRecordRowById_(DB_CONFIG.TABS.UNIFIED_ACTIONS, 'Action_ID', actionId);
      assertRecordProjectOwnership_(existing, projectId, 'Unified Action');
      const currentStatus = String(existing.Status || 'Open');
      const allowed = {
        Open: ['InProgress', 'Blocked', 'Cancelled'],
        InProgress: ['Blocked', 'Completed', 'Cancelled'],
        Blocked: ['InProgress', 'Cancelled'],
        Completed: [], Cancelled: []
      };
      if (status !== currentStatus && (!allowed[currentStatus] || allowed[currentStatus].indexOf(status) === -1)) {
        throw new Error('Invalid action transition: ' + currentStatus + ' -> ' + status);
      }
      if (status === 'Completed' || status === 'Cancelled') {
        record.Closed_By = String(ctx.email || '');
        record.Closed_At = getNowTimestamp_();
      }
    } else {
      if (status !== 'Open') throw new Error('New unified actions must start in Open status.');
      record.Created_By = String(ctx.email || '');
      record.Created_At = getNowTimestamp_();
    }
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.UNIFIED_ACTIONS, 'Action_ID', record, Boolean(existing), existing,
      'ACT', 5, ctx, 'CREATE_UNIFIED_ACTION', 'UPDATE_UNIFIED_ACTION', 'Action_Register',
      'Created unified action', 'Updated unified action'
    );
    return { success: true, actionId: id, status: status };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiTransitionUnifiedAction(projectId, actionId, nextStatus) {
  let ctx = assertPermission_('Action_Register', 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Action_Register', 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    if (['Completed', 'Cancelled'].indexOf(String(nextStatus || '').trim()) === -1) {
      assertExecutionProjectActive_(projectId);
    }
    const existing = findRecordRowById_(DB_CONFIG.TABS.UNIFIED_ACTIONS, 'Action_ID', actionId);
    assertRecordProjectOwnership_(existing, projectId, 'Unified Action');
    const from = String(existing.Status || 'Open');
    const to = governanceText_(nextStatus, 'nextStatus');
    const allowed = {
      Open: ['InProgress', 'Blocked', 'Cancelled'],
      InProgress: ['Blocked', 'Completed', 'Cancelled'],
      Blocked: ['InProgress', 'Cancelled'],
      Completed: [], Cancelled: []
    };
    if (!allowed[from] || allowed[from].indexOf(to) === -1) {
      throw new Error('Invalid action transition: ' + from + ' -> ' + to);
    }
    const updates = { Status: to, Updated_By: String(ctx.email || ''), Updated_At: getNowTimestamp_() };
    if (to === 'Completed' || to === 'Cancelled') {
      updates.Closed_By = String(ctx.email || '');
      updates.Closed_At = getNowTimestamp_();
    }
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.UNIFIED_ACTIONS, 'Action_ID', updates, true, existing,
      '', 0, ctx, '', 'TRANSITION_UNIFIED_ACTION', 'Action_Register', '',
      'Changed unified action status to ' + to
    );
    return { success: true, actionId: String(actionId), status: to };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCreateDocumentRevision(projectId, payload) {
  let ctx = assertPermission_('Document_Control', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Document_Control', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const input = payload || {};
    const documentNumber = governanceText_(input.Document_Number || input.documentNumber, 'Document_Number');
    const rows = (getTableRecords_(DB_CONFIG.TABS.DOCUMENT_REGISTER) || []).filter(row =>
      String(row.Project_ID || '').trim() === String(projectId) &&
      String(row.Document_Number || '').trim() === documentNumber);
    const approved = rows.filter(row => String(row.Status || '') === 'Approved')
      .sort((a, b) => Number(b.Revision || 0) - Number(a.Revision || 0))[0] || null;
    const maxRevision = rows.reduce((max, row) => Math.max(max, Number(row.Revision) || 0), 0);
    if (maxRevision > 0 && (!approved || Number(approved.Revision) !== maxRevision)) {
      throw new Error('The latest document revision must be approved before another revision can be created.');
    }
    const revision = Number(input.Revision != null ? input.Revision : input.revision);
    const expected = maxRevision + 1;
    if (!Number.isInteger(revision) || revision !== expected) throw new Error('Document revision must be the next sequential revision: ' + expected);
    const record = {
      Project_ID: String(projectId), Document_Number: documentNumber,
      Title: governanceText_(input.Title || input.title, 'Title'),
      Document_Type: governanceText_(input.Document_Type || input.documentType, 'Document_Type'),
      Revision: revision, Status: 'Draft',
      Transmittal_Number: String(input.Transmittal_Number || '').trim(),
      Reviewer_Comments: '',
      Expiry_Date: input.Expiry_Date ? governanceDate_(input.Expiry_Date, 'Expiry_Date') : '',
      Drive_File_ID: governanceText_(input.Drive_File_ID || input.driveFileId, 'Drive_File_ID'),
      Supersedes_Document_Record_ID: approved ? approved.Document_Record_ID : '',
      Created_By: String(ctx.email || ''), Created_At: getNowTimestamp_(), Updated_At: getNowTimestamp_()
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', record, false, null, 'DOC', 6, ctx,
      'CREATE_DOCUMENT_REVISION', '', 'Document_Control', 'Created document revision', ''
    );
    return { success: true, documentRecordId: id, revision: revision };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSubmitDocumentRevisionForReview(projectId, documentRecordId) {
  let ctx = assertPermission_('Document_Control', 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Document_Control', 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', documentRecordId);
    assertRecordProjectOwnership_(existing, projectId, 'Document revision');
    if (String(existing.Status || '') !== 'Draft') throw new Error('Only Draft document revisions can be submitted for review.');
    const transmittalNumber = String(existing.Transmittal_Number || '').trim() ||
      ('TR-' + String(documentRecordId).trim());
    const duplicateTransmittal = (getTableRecords_(DB_CONFIG.TABS.DOCUMENT_REGISTER) || []).some(row =>
      String(row.Project_ID || '').trim() === String(projectId) &&
      String(row.Document_Record_ID || '').trim() !== String(documentRecordId) &&
      String(row.Transmittal_Number || '').trim() === transmittalNumber);
    if (duplicateTransmittal) throw new Error('Transmittal number is already assigned to another project document.');
    const issuedAt = existing.Transmittal_Issued_At || getNowTimestamp_();
    const updates = {
      Status: 'UnderReview',
      Transmittal_Number: transmittalNumber,
      Transmittal_Issued_By: existing.Transmittal_Issued_By || String(ctx.email || ''),
      Transmittal_Issued_At: issuedAt,
      Submitted_By: String(ctx.email || ''),
      Submitted_At: getNowTimestamp_(),
      Updated_At: getNowTimestamp_()
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', updates, true, existing,
      '', 0, ctx, '', 'SUBMIT_DOCUMENT_REVISION', 'Document_Control', '',
      'Submitted document revision and issued transmittal ' + transmittalNumber
    );
    return { success: true, documentRecordId: String(documentRecordId), status: 'UnderReview', transmittalNumber: transmittalNumber };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiAcknowledgeDocumentTransmittal(projectId, documentRecordId, recipientEmail, receiptComments) {
  let ctx = assertPermission_('Document_Control', 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const recipient = governanceText_(recipientEmail, 'recipientEmail').toLowerCase();
  if (recipient !== String(ctx.email || '').trim().toLowerCase()) {
    throw new Error('Only the authenticated transmittal recipient may acknowledge receipt.');
  }
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Document_Control', 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    if (recipient !== String(ctx.email || '').trim().toLowerCase()) {
      throw new Error('Only the authenticated transmittal recipient may acknowledge receipt.');
    }
    assertGovernanceProjectUser_(projectId, recipient, 'Transmittal recipient');
    const existing = findRecordRowById_(DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', documentRecordId);
    assertRecordProjectOwnership_(existing, projectId, 'Document revision');
    if (!String(existing.Transmittal_Number || '').trim() || !String(existing.Transmittal_Issued_At || '').trim()) {
      throw new Error('A document transmittal must be issued before receipt can be acknowledged.');
    }
    if (String(existing.Transmittal_Received_At || '').trim()) {
      throw new Error('Transmittal receipt has already been acknowledged and is immutable.');
    }
    const updates = {
      Transmittal_Received_By: recipient,
      Transmittal_Received_At: getNowTimestamp_(),
      Transmittal_Receipt_Comments: String(receiptComments || '').trim(),
      Updated_At: getNowTimestamp_()
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', updates, true, existing,
      '', 0, ctx, '', 'ACKNOWLEDGE_DOCUMENT_TRANSMITTAL', 'Document_Control', '',
      'Acknowledged receipt of transmittal ' + String(existing.Transmittal_Number)
    );
    return { success: true, documentRecordId: String(documentRecordId), transmittalNumber: String(existing.Transmittal_Number), receivedAt: updates.Transmittal_Received_At };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiRejectDocumentRevision(projectId, documentRecordId, reviewerComments) {
  let ctx = assertPermission_('Document_Control', 'approve', projectId);
  assertProjectAssignment_(ctx, projectId);
  const comments = governanceText_(reviewerComments, 'reviewerComments');
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Document_Control', 'approve', projectId);
    assertProjectAssignment_(ctx, projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', documentRecordId);
    assertRecordProjectOwnership_(existing, projectId, 'Document revision');
    if (String(existing.Status || '') !== 'UnderReview') throw new Error('Only UnderReview document revisions can be rejected.');
    const updates = {
      Status: 'Rejected', Reviewer_Comments: comments,
      Reviewed_By: String(ctx.email || ''), Reviewed_At: getNowTimestamp_(),
      Updated_At: getNowTimestamp_()
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', updates, true, existing,
      '', 0, ctx, '', 'REJECT_DOCUMENT_REVISION', 'Document_Control', '',
      'Rejected document revision'
    );
    return { success: true, documentRecordId: String(documentRecordId), status: 'Rejected' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiApproveDocumentRevision(projectId, documentRecordId, reviewerComments) {
  let ctx = assertPermission_('Document_Control', 'approve', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Document_Control', 'approve', projectId);
    assertProjectAssignment_(ctx, projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', documentRecordId);
    assertRecordProjectOwnership_(existing, projectId, 'Document revision');
    if (String(existing.Status || '') !== 'UnderReview') {
      throw new Error('Only UnderReview document revisions can be approved.');
    }
    const updates = {
      Status: 'Approved',
      Reviewer_Comments: String(reviewerComments || '').trim(),
      Reviewed_By: String(ctx.email || ''), Reviewed_At: getNowTimestamp_(),
      Approved_By: String(ctx.email || ''), Approved_At: getNowTimestamp_(),
      Updated_At: getNowTimestamp_()
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.DOCUMENT_REGISTER, 'Document_Record_ID', updates, true, existing,
      '', 0, ctx, '', 'APPROVE_DOCUMENT_REVISION', 'Document_Control', '',
      'Approved immutable document revision'
    );
    return { success: true, documentRecordId: String(documentRecordId), status: 'Approved' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSaveQualityInspection(projectId, payload) {
  let ctx = assertPermission_('Quality_Management', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const input = payload || {};
    let activityId = String(input.Activity_ID || input.activityId || '').trim();
    if (activityId) assertGovernanceActiveExecutionReference_(projectId, activityId, 'Inspection Activity');
    const wbsId = String(input.WBS_ID || input.wbsId || '').trim();
    if (wbsId) assertGovernanceWbsReference_(projectId, wbsId, 'Inspection WBS');
    const record = {
      Project_ID: String(projectId),
      Activity_ID: activityId,
      WBS_ID: wbsId,
      ITP_Reference: String(input.ITP_Reference || input.itpReference || '').trim(),
      Checklist_Revision: String(input.Checklist_Revision || input.checklistRevision || '').trim(),
      Inspection_Type: governanceText_(input.Inspection_Type || input.inspectionType, 'Inspection_Type'),
      Requested_By: String(ctx.email || ''),
      Requested_At: getNowTimestamp_(),
      Inspection_Date: input.Inspection_Date ? governanceDate_(input.Inspection_Date, 'Inspection_Date') : '',
      Inspector: String(input.Inspector || '').trim(),
      Result: '',
      Evidence_Document_IDs_JSON: JSON.stringify(assertGovernanceDocumentEvidence_(projectId, input.evidenceIds, 'Inspection evidence', false)),
      Status: 'Requested'
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID', record, false, null, 'INSP', 6, ctx,
      'CREATE_QUALITY_INSPECTION', '', 'Quality_Management', 'Created quality inspection request', ''
    );
    return { success: true, inspectionId: id, status: 'Requested' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiRecordQualityInspectionResult(projectId, inspectionId, resultValue, inspectionDate, inspector, evidenceIds) {
  let ctx = assertPermission_('Quality_Management', 'approve', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'approve', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID', inspectionId);
    assertRecordProjectOwnership_(existing, projectId, 'Quality Inspection');
    if (!['Requested', 'Scheduled'].includes(String(existing.Status || ''))) {
      throw new Error('Only Requested or Scheduled inspections can receive a result.');
    }
    const result = governanceText_(resultValue, 'inspectionResult');
    if (!['Pass', 'Fail', 'Conditional'].includes(result)) throw new Error('Inspection result must be Pass, Fail, or Conditional.');
    const ids = assertGovernanceDocumentEvidence_(projectId, evidenceIds, 'Inspection result evidence', true);
    const updates = {
      Status: 'Completed', Result: result,
      Inspection_Date: governanceDate_(inspectionDate, 'inspectionDate'),
      Inspector: governanceText_(inspector, 'inspector'),
      Evidence_Document_IDs_JSON: JSON.stringify(ids)
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID', updates, true, existing,
      '', 0, ctx, '', 'RECORD_QUALITY_INSPECTION_RESULT', 'Quality_Management', '',
      'Recorded quality inspection result: ' + result
    );
    return { success: true, inspectionId: String(inspectionId), status: 'Completed', result: result };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCreateQualityNcr(projectId, payload) {
  let ctx = assertPermission_('Quality_Management', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const input = payload || {};
    const inspectionId = String(input.Inspection_ID || input.inspectionId || '').trim();
    if (inspectionId) assertRecordProjectOwnership_(
      findRecordRowById_(DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Inspection_ID', inspectionId), projectId, 'Quality Inspection'
    );
    let activityId = String(input.Activity_ID || input.activityId || '').trim();
    if (activityId) assertGovernanceActiveExecutionReference_(projectId, activityId, 'NCR Activity');
    const wbsId = String(input.WBS_ID || input.wbsId || '').trim();
    if (wbsId) assertGovernanceWbsReference_(projectId, wbsId, 'NCR WBS');
    const record = {
      Project_ID: String(projectId), Inspection_ID: inspectionId,
      Activity_ID: activityId, WBS_ID: wbsId,
      Description: governanceText_(input.Description || input.description, 'Description'),
      Severity: governanceText_(input.Severity || input.severity, 'Severity'),
      Containment_Status: 'Required',
      Root_Cause: '', Disposition: '', Status: 'Open',
      Raised_By: String(ctx.email || ''), Raised_At: getNowTimestamp_(),
      Verified_By: '', Verified_At: '', Closure_Evidence_JSON: '[]'
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID', record, false, null, 'NCR', 6, ctx,
      'CREATE_QUALITY_NCR', '', 'Quality_Management', 'Created non-conformance record', ''
    );
    return { success: true, ncrId: id, status: 'Open' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCreateQualityAction(projectId, payload) {
  let ctx = assertPermission_('Quality_Management', 'create', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'create', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const input = payload || {};
    const ncrId = governanceText_(input.NCR_ID || input.ncrId, 'NCR_ID');
    assertRecordProjectOwnership_(
      findRecordRowById_(DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID', ncrId), projectId, 'Quality NCR'
    );
    const ownerEmail = governanceText_(input.Owner_Email || input.ownerEmail, 'Owner_Email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      throw new Error('Owner_Email must be a valid email address.');
    }
    const ownerUser = assertGovernanceProjectUser_(projectId, ownerEmail, 'Quality action owner');
    const ownerUserId = String(ownerUser.User_ID).trim();
    const requestedOwnerUserId = String(input.Owner_User_ID || '').trim();
    if (requestedOwnerUserId && requestedOwnerUserId !== ownerUserId) {
      throw new Error('Owner_User_ID does not match Owner_Email.');
    }
    const record = {
      Project_ID: String(projectId), NCR_ID: ncrId,
      Action_Type: governanceText_(input.Action_Type || input.actionType, 'Action_Type'),
      Description: governanceText_(input.Description || input.description, 'Description'),
      Owner_User_ID: ownerUserId,
      Owner_Email: ownerEmail,
      Due_Date: governanceDate_(input.Due_Date || input.dueDate, 'Due_Date'),
      Status: 'Open',
      Verification_Method: governanceText_(input.Verification_Method || input.verificationMethod, 'Verification_Method'),
      Verified_By: '', Verified_At: '',
      Evidence_Document_IDs_JSON: JSON.stringify([])
    };
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID', record, false, null, 'QACT', 6, ctx,
      'CREATE_QUALITY_ACTION', '', 'Quality_Management', 'Created corrective/preventive quality action', ''
    );
    return { success: true, qualityActionId: id, status: 'Open' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiTransitionQualityAction(projectId, qualityActionId, nextStatus) {
  let ctx = assertPermission_('Quality_Management', 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID', qualityActionId);
    assertRecordProjectOwnership_(existing, projectId, 'Quality Action');
    const from = String(existing.Status || 'Open');
    const to = governanceText_(nextStatus, 'nextStatus');
    const allowed = {
      Open: ['InProgress'], InProgress: ['ReadyForVerification'],
      ReadyForVerification: ['InProgress'], Verified: []
    };
    if (!allowed[from] || allowed[from].indexOf(to) === -1) {
      throw new Error('Invalid quality action transition: ' + from + ' -> ' + to);
    }
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID',
      { Status: to }, true, existing, '', 0, ctx, '', 'TRANSITION_QUALITY_ACTION',
      'Quality_Management', '', 'Changed quality action status to ' + to
    );
    return { success: true, qualityActionId: String(qualityActionId), status: to };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiVerifyQualityAction(projectId, qualityActionId, evidenceIds, verificationPassed) {
  let ctx = assertPermission_('Quality_Management', 'approve', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'approve', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID', qualityActionId);
    assertRecordProjectOwnership_(existing, projectId, 'Quality Action');
    if (String(existing.Status || '') !== 'ReadyForVerification') {
      throw new Error('Only ReadyForVerification quality actions can be verified.');
    }
    const ids = assertGovernanceDocumentEvidence_(projectId, evidenceIds, 'Quality action verification evidence', true);
    if (verificationPassed !== true) {
      throw new Error('Quality action verification requires a passed result and evidence.');
    }
    const updates = {
      Status: 'Verified', Verified_By: String(ctx.email || ''),
      Verified_At: getNowTimestamp_(), Evidence_Document_IDs_JSON: JSON.stringify(ids)
    };
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_ACTIONS, 'Quality_Action_ID', updates, true, existing,
      '', 0, ctx, '', 'VERIFY_QUALITY_ACTION', 'Quality_Management', '',
      'Verified corrective/preventive quality action'
    );
    return { success: true, qualityActionId: String(qualityActionId), status: 'Verified' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiRecordQualityAcceptance(projectId, payload) {
  let ctx = assertPermission_('Quality_Management', 'approve', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', 'approve', projectId);
    assertProjectAssignment_(ctx, projectId);
    const projectRecord = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
    if (!projectRecord) throw new Error('Project not found.');
    assertExecutionProjectActive_(projectId);
    const acceptedQuantityMode = String(projectRecord.Progress_Method || '') === 'Accepted Quantity-Based Accomplishment';
    const input = payload || {};
    let activityId = String(input.Activity_ID || input.activityId || '').trim();
    const subActivityId = String(input.Sub_Activity_ID || input.subActivityId || '').trim();
    const taskId = String(input.Task_ID || input.taskId || '').trim();
    const childTargetCount = [subActivityId, taskId].filter(Boolean).length;
    if (childTargetCount > 1 || (!childTargetCount && !activityId)) {
      throw new Error('Quality acceptance must reference exactly one Activity_ID, Sub_Activity_ID, or Task_ID.');
    }
    const suppliedActivityId = activityId;
    if (subActivityId) {
      const sub = findOptionalRecordRowById_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', subActivityId);
      assertRecordProjectOwnership_(sub, projectId, 'Acceptance Sub-Activity');
      activityId = String(sub.Activity_ID || '').trim();
      if (suppliedActivityId && suppliedActivityId !== activityId) throw new Error('Acceptance Activity_ID must match the Sub-Activity ancestry.');
      if (String(sub.Is_Archived || '').toUpperCase() === 'TRUE') throw new Error('Archived Sub-Activities cannot receive quality acceptance.');
      const subAncestry = resolveExecutionParent_('ACTIVITY', activityId, projectId);
      if (String(sub.Main_WBS_ID || '').trim() !== String(subAncestry.Main_WBS_ID || '').trim()) {
        throw new Error('Acceptance Sub-Activity Main WBS ancestry is inconsistent.');
      }
    }
    if (taskId) {
      const task = findOptionalRecordRowById_(DB_CONFIG.TABS.TASKS, 'Task_ID', taskId);
      assertRecordProjectOwnership_(task, projectId, 'Acceptance Task');
      const taskParentType = String(task.Parent_Type || '').trim().toUpperCase() ||
        (String(task.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
         String(task.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
      const taskParentId = String(task.Parent_ID || '').trim() ||
        (taskParentType === 'SUB_ACTIVITY' ? String(task.Sub_Activity_ID || '').trim() :
         taskParentType === 'ACTIVITY' ? String(task.Activity_ID || '').trim() : String(task.Main_WBS_ID || '').trim());
      const taskAncestry = resolveExecutionParent_(taskParentType, taskParentId, projectId);
      if (String(task.Main_WBS_ID || '').trim() !== String(taskAncestry.Main_WBS_ID || '').trim() ||
          String(task.Activity_ID || '').trim() !== String(taskAncestry.Activity_ID || '').trim() ||
          String(task.Sub_Activity_ID || '').trim() !== String(taskAncestry.Sub_Activity_ID || '').trim()) {
        throw new Error('Acceptance Task hierarchy ancestry is inconsistent.');
      }
      const taskActivityId = String(taskAncestry.Activity_ID || '').trim();
      if (suppliedActivityId && suppliedActivityId !== taskActivityId) throw new Error('Acceptance Task Activity ancestry is inconsistent.');
      activityId = taskActivityId;
      if (String(task.Is_Archived || '').toUpperCase() === 'TRUE') throw new Error('Archived Tasks cannot receive quality acceptance.');
    }
    if (activityId) {
      const parentActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId);
      assertRecordProjectOwnership_(parentActivity, projectId, 'Acceptance parent Activity');
      if (String(parentActivity.Is_Archived || '').toUpperCase() === 'TRUE') throw new Error('Archived Activities cannot receive quality acceptance.');
      if (!subActivityId && !taskId) resolveExecutionParent_('ACTIVITY', activityId, projectId);
    }
    if (acceptedQuantityMode) {
      const readExecutionRows = function (tabName) {
        return typeof getOptionalTableRecords_ === 'function'
          ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
      };
      const activeSubActivities = readExecutionRows(DB_CONFIG.TABS.SUB_ACTIVITIES).filter(row =>
        String(row.Project_ID || '').trim() === String(projectId).trim() &&
        !isTruthySheetFlag_(row.Is_Archived));
      const activeTasks = readExecutionRows(DB_CONFIG.TABS.TASKS).filter(row =>
        String(row.Project_ID || '').trim() === String(projectId).trim() &&
        !isTruthySheetFlag_(row.Is_Archived));
      if (activityId && !subActivityId && !taskId) {
        const hasSubActivities = activeSubActivities.some(row => String(row.Activity_ID || '').trim() === activityId);
        const hasDirectTasks = activeTasks.some(row => {
          const parentType = String(row.Parent_Type || '').trim().toUpperCase() ||
            (String(row.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
             String(row.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
          const parentId = String(row.Parent_ID || '').trim() ||
            (parentType === 'ACTIVITY' ? String(row.Activity_ID || '').trim() : '');
          return parentType === 'ACTIVITY' && parentId === activityId;
        });
        if (hasSubActivities || hasDirectTasks) {
          throw new Error('Accepted Quantity-Based Accomplishment requires acceptance at a leaf execution node; this Activity has active child work.');
        }
      }
      if (subActivityId) {
        const hasTasks = activeTasks.some(row => {
          const parentType = String(row.Parent_Type || '').trim().toUpperCase() ||
            (String(row.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
             String(row.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
          const parentId = String(row.Parent_ID || '').trim() ||
            (parentType === 'SUB_ACTIVITY' ? String(row.Sub_Activity_ID || '').trim() : '');
          return parentType === 'SUB_ACTIVITY' && parentId === subActivityId;
        });
        if (hasTasks) {
          throw new Error('Accepted Quantity-Based Accomplishment requires acceptance at a leaf execution node; this Sub-Activity has active Tasks.');
        }
      }
    }
    const wbsId = String(input.WBS_ID || input.wbsId || '').trim();
    if (wbsId) assertGovernanceWbsReference_(projectId, wbsId, 'Acceptance WBS');
    const quantityValue = input.Accepted_Quantity != null ? input.Accepted_Quantity : input.acceptedQuantity;
    const quantity = Number(quantityValue);
    if (quantityValue == null || String(quantityValue).trim() === '' || !Number.isFinite(quantity) || quantity <= 0) {
      throw new Error('Accepted_Quantity must be a finite positive number.');
    }
    const evidenceIds = assertGovernanceDocumentEvidence_(projectId, input.evidenceIds,
      'Quality acceptance evidence', true);
    const record = {
      Project_ID: String(projectId), Activity_ID: activityId,
      Sub_Activity_ID: subActivityId, Task_ID: taskId,
      Execution_Node_Type: subActivityId ? 'SUB_ACTIVITY' : taskId ? 'TASK' : 'ACTIVITY',
      Execution_Node_ID: subActivityId || taskId || activityId, WBS_ID: wbsId,
      Acceptance_Type: governanceText_(input.Acceptance_Type || input.acceptanceType, 'Acceptance_Type'),
      Accepted_Quantity: quantity,
      Unit: governanceText_(input.Unit || input.unit, 'Unit'),
      Accepted_By: String(ctx.email || ''), Accepted_At: getNowTimestamp_(),
      Evidence_Document_IDs_JSON: JSON.stringify(evidenceIds), Status: 'Accepted'
    };
    // Retain the exact audit before-image captured by the shared save helper.
    // If downstream progress recalculation fails, compensation removes only
    // the newly appended audit row and preserves any historical audit entries.
    const acceptanceTransaction = {};
    const id = saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Acceptance_ID', record, false, null, 'QACC', 6, ctx,
      'RECORD_QUALITY_ACCEPTANCE', '', 'Quality_Management', 'Recorded accepted quality quantity', '',
      undefined, undefined, undefined, acceptanceTransaction
    );
    // Accepted quantities are source inputs to the project progress engine.
    // Recalculate immediately so dashboards and downstream EVM reads do not
    // remain stale until an unrelated Activity/Task save occurs.
    try {
      const rollSummary = recalculateProjectProgressEngine_(String(projectId));
      return { success: true, acceptanceId: id, status: 'Accepted',
        acceptedQuantity: quantity, rollSummary: rollSummary };
    } catch (progressError) {
      rollbackExecutionMutationAndRecalculate_(
        DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Acceptance_ID', id, String(projectId),
        null, 'RECORD_QUALITY_ACCEPTANCE', acceptanceTransaction.priorAuditIds || [], progressError, 'Quality_Management', Object.assign({}, record, { Acceptance_ID: id })
      );
      throw progressError;
    }
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiTransitionQualityNcr(projectId, ncrId, nextStatus, evidenceIds, verificationPassed) {
  let ctx = assertPermission_('Quality_Management', nextStatus === 'Closed' ? 'approve' : 'edit', projectId);
  assertProjectAssignment_(ctx, projectId);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    ctx = assertPermission_('Quality_Management', nextStatus === 'Closed' ? 'approve' : 'edit', projectId);
    assertProjectAssignment_(ctx, projectId);
    assertExecutionProjectActive_(projectId);
    const existing = findRecordRowById_(DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID', ncrId);
    assertRecordProjectOwnership_(existing, projectId, 'Quality NCR');
    const from = String(existing.Status || 'Open');
    const to = governanceText_(nextStatus, 'nextStatus');
    const allowed = {
      Open: ['Containment'], Containment: ['CorrectiveAction'],
      CorrectiveAction: ['Verification'], Verification: ['CorrectiveAction', 'Closed'], Closed: []
    };
    if (!allowed[from] || allowed[from].indexOf(to) === -1) throw new Error('Invalid NCR transition: ' + from + ' -> ' + to);
    const ids = assertGovernanceDocumentEvidence_(projectId, evidenceIds,
      'NCR closure evidence', to === 'Closed');
    if (to === 'Closed' && verificationPassed !== true) {
      throw new Error('NCR closure requires passed verification and recorded evidence.');
    }
    const updates = { Status: to, Updated_At: getNowTimestamp_() };
    if (to === 'Closed') {
      updates.Verified_By = String(ctx.email || '');
      updates.Verified_At = getNowTimestamp_();
      updates.Closure_Evidence_JSON = JSON.stringify(ids);
    }
    saveRecordAndAuditUnderLock_(
      DB_CONFIG.TABS.QUALITY_NCR, 'NCR_ID', updates, true, existing,
      '', 0, ctx, '', 'TRANSITION_QUALITY_NCR', 'Quality_Management', '',
      'Changed NCR status to ' + to
    );
    return { success: true, ncrId: String(ncrId), status: to };
  } finally { if (ownsLock) lock.releaseLock(); }
}
