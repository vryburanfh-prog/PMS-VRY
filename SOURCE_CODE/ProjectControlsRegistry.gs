// ============================================================================
// PHASE 7: PROJECT CONTROLS REGISTRIES (MILESTONES, DELIVERABLES, PERMITS,
// RISKS W/ MATRIX, ISSUES, REPOSITORY LINKS & APPROVALS)
// ============================================================================

function getControlsRegistryConfig_() {
  return {
  'Milestones': {
    tab: DB_CONFIG.TABS.MILESTONES,
    module: 'Milestones',
    idCol: 'Milestone_ID',
    prefix: 'MLS',
    pad: 4,
    wbsMainCol: 'Main_WBS_ID',
    wbsSubCol: 'Sub_WBS_ID'
  },
  'Deliverables': {
    tab: DB_CONFIG.TABS.DELIVERABLES,
    module: 'Deliverables',
    idCol: 'Deliverable_ID',
    prefix: 'DEL',
    pad: 4,
    wbsMainCol: 'Main_WBS_ID',
    wbsSubCol: 'Sub_WBS_ID'
  },
  'Permits': {
    tab: DB_CONFIG.TABS.PERMITS,
    module: 'Permits',
    idCol: 'Permit_ID',
    prefix: 'PMT',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Risks': {
    tab: DB_CONFIG.TABS.RISKS,
    module: 'Risks',
    idCol: 'Risk_ID',
    prefix: 'RSK',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Issues': {
    tab: DB_CONFIG.TABS.ISSUES,
    module: 'Issues',
    idCol: 'Issue_ID',
    prefix: 'ISS',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Repository': {
    tab: DB_CONFIG.TABS.REPOSITORY,
    module: 'Repository',
    idCol: 'Repository_ID',
    prefix: 'REP',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: ''
  },
  'Approvals': {
    tab: DB_CONFIG.TABS.APPROVALS,
    module: 'Approvals',
    idCol: 'Approval_ID',
    prefix: 'APR',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  }
  };
}

/**
 * Fetches all records for a given Project Controls registry tab, scoped to projectId,
 * along with WBS lookup lists and the user's module permissions.
 */

function apiGetProjectControlRegistry(projectId, registryKey) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');

  const ctx = assertPermission_(cfg.module, 'view', projectId);
  const pid = String(projectId).trim();

  const records = getTableRecords_(cfg.tab)
    .filter(r => String(r.Project_ID || '').trim() === pid)
    .map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(s => String(s.Project_ID || '').trim() === pid && !isTruthySheetFlag_(s.Is_Archived))
    .map(s => ({ id: s.Sub_WBS_ID, parentId: s.Parent_Main_WBS_ID, name: s.Task_Name }));

  const modPerms = ctx.permissions[cfg.module] || {};

  return {
    success: true,
    registryKey: registryKey,
    idCol: cfg.idCol,
    records: records,
    mainWbs: mainWbs,
    subWbs: subWbs,
    permissions: {
      create: Boolean(modPerms.create),
      edit: Boolean(modPerms.edit),
      delete: Boolean(modPerms.delete),
      approve: Boolean(modPerms.approve)
    }
  };
}

/**
 * Computes numeric & qualitative Risk Rating from Probability (1-5) and Impact (1-5).
 */

function computeRiskRatingLabel_(probVal, impactVal) {
  const mapScore = (v) => {
    const n = parseInt(v, 10);
    if (!isNaN(n) && n >= 1 && n <= 5) return n;
    const s = String(v || '').trim().toLowerCase();
    if (s.startsWith('1') || s === 'very low' || s === 'rare') return 1;
    if (s.startsWith('2') || s === 'low' || s === 'unlikely') return 2;
    if (s.startsWith('3') || s === 'medium' || s === 'moderate' || s === 'possible') return 3;
    if (s.startsWith('4') || s === 'high' || s === 'likely') return 4;
    if (s.startsWith('5') || s === 'very high' || s === 'critical' || s === 'almost certain') return 5;
    return 3;
  };

  const p = mapScore(probVal);
  const i = mapScore(impactVal);
  const score = p * i;

  let band = 'Low';
  if (score >= 15) band = 'Critical';
  else if (score >= 10) band = 'High';
  else if (score >= 5) band = 'Medium';

  return { score: score, label: score + ' - ' + band };
}

function getProjectControlFieldContract_(cfg) {
  const fields = (typeof PMS_DATABASE_SCHEMA_HEADERS_ !== 'undefined' && PMS_DATABASE_SCHEMA_HEADERS_[cfg.tab])
    ? PMS_DATABASE_SCHEMA_HEADERS_[cfg.tab]
    : null;
  if (!Array.isArray(fields) || !fields.length) {
    throw new Error('Project Controls field contract is unavailable for ' + cfg.tab + '. Save was rejected.');
  }
  return fields.slice();
}


function validateProjectControlRecord_(registryKey, record) {
  const requiredByRegistry = {
    Milestones: ['Milestone_Name'],
    Deliverables: ['Deliverable_Description'],
    Permits: ['Permit_Name', 'Government_Agency'],
    Risks: ['Risk_Description', 'Probability', 'Impact_Level'],
    Issues: ['Issue_Subject'],
    Repository: ['Repository_Name', 'Repository_URL'],
    Approvals: ['Approval_Description']
  };
  (requiredByRegistry[registryKey] || []).forEach(function (field) {
    if (!String(record[field] == null ? '' : record[field]).trim()) {
      throw new Error(field.replace(/_/g, ' ') + ' is required.');
    }
  });

  const enumFields = {
    Milestone_Status: ['Pending', 'In Progress', 'Completed', 'Delayed', 'Missed'],
    Approval_Status: ['Not Submitted', 'Under Internal Review', 'Submitted to Client', 'Approved', 'Approved with Comments', 'Rejected',
      'Pending Submission', 'Submitted', 'Under Review', 'Approved with Conditions'],
    General_Status: ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Delayed', 'Closed'],
    Permit_Status: ['Not Started', 'Preparing Docs', 'Submitted', 'Under Review', 'Approved', 'Issued', 'Expired', 'Rejected'],
    Current_Status: ['Open', 'Mitigating', 'Monitoring', 'Escalated', 'Closed'],
    Issue_Status: ['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'],
    Priority: ['Low', 'Medium', 'High', 'Critical'],
    Cloud_Storage_Provider: ['Google Drive', 'SharePoint', 'OneDrive', 'Dropbox', 'Box', 'Other'],
    Access_Classification: ['Internal Team', 'Client Shared', 'Confidential / Restricted', 'Public / Reference'],
    Approval_Category: ['Design / Technical', 'Budget / Change Order', 'Schedule Baseline', 'Procurement / Award', 'Contractual', 'Other']
  };
  Object.keys(enumFields).forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (value && enumFields[field].indexOf(value) === -1) {
      throw new Error('Unsupported ' + field.replace(/_/g, ' ') + ' value: ' + value);
    }
  });

  ['Probability', 'Impact_Level'].forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (value) {
      const score = parseInt(value, 10);
      if (!Number.isFinite(score) || score < 1 || score > 5) {
        throw new Error(field.replace(/_/g, ' ') + ' must be a supported value from 1 to 5.');
      }
    }
  });

  const dateFields = [
    'Baseline_Date', 'Forecast_Date', 'Actual_Date',
    'Internal_Submission_Date', 'Client_Submission_Date', 'Actual_Submission_Date',
    'Submission_Date', 'Expected_Approval_Date', 'Actual_Approval_Date',
    'Validity_Start_Date', 'Expiration_Date', 'Target_Resolution_Date',
    'Due_Date', 'Resolution_Date', 'Required_Approval_Date'
  ];
  dateFields.forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (!value) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(field.replace(/_/g, ' ') + ' must use a valid YYYY-MM-DD date.');
    }
    const parsed = new Date(value + 'T00:00:00Z');
    if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new Error(field.replace(/_/g, ' ') + ' is not a valid calendar date.');
    }
  });

  if (registryKey === 'Repository') {
    const url = String(record.Repository_URL || '').trim();
    if (!/^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(url)) {
      throw new Error('Repository URL must be a valid HTTP or HTTPS URL.');
    }
  }
}


function assertProjectControlWbsScope_(projectId, cfg, record, existing) {
  const mainField = cfg.wbsMainCol;
  const subField = cfg.wbsSubCol;
  if (!mainField) return;
  const mainId = String(record[mainField] || '').trim();
  const subId = subField ? String(record[subField] || '').trim() : '';
  const oldMainId = existing ? String(existing[mainField] || '').trim() : '';
  const oldSubId = existing && subField ? String(existing[subField] || '').trim() : '';
  if (mainId === oldMainId && subId === oldSubId) return;
  if (subId && !mainId) throw new Error('An Activity reference requires its parent Module reference.');

  let main = null;
  if (mainId) {
    main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
    if (!main || String(main.Project_ID || '').trim() !== projectId ||
        isTruthySheetFlag_(main.Is_Archived)) {
      throw new Error('The selected Module must be active and belong to the same Project.');
    }
  }
  if (subId) {
    const sub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subId);
    if (!sub || String(sub.Project_ID || '').trim() !== projectId ||
        isTruthySheetFlag_(sub.Is_Archived) ||
        String(sub.Parent_Main_WBS_ID || '').trim() !== mainId) {
      throw new Error('The selected Activity must be active and belong to the selected Module and Project.');
    }
  }
}


/**
 * Creates or updates a record in any Phase 7 Project Controls registry tab.
 */
function createProjectControlMutationContext_(operation, projectId, registryKey, recordId) {
  return { operation:String(operation || 'PROJECT_CONTROLS_REGISTRY_MUTATION'),
    projectId:String(projectId || '').trim(), registryKey:String(registryKey || '').trim(),
    recordId:String(recordId || '').trim(), completedStages:[], currentStage:'',
    writeAttempted:false, actorContext:null };
}
function runProjectControlMutationStep_(mutation, stageName, callback) {
  mutation.currentStage=String(stageName || 'Unspecified write stage');
  mutation.writeAttempted=true;
  const result=callback();
  mutation.completedStages.push(mutation.currentStage);
  mutation.currentStage='';
  return result;
}
function projectControlMutationFailureResult_(mutation, error) {
  const message=String(error && error.message || error || 'Unknown Project Controls registry mutation failure');
  if (!mutation || !mutation.writeAttempted) {
    return {success:false,partialFailure:false,outcome:'rejected',error:message};
  }
  let journaled=false;
  const details={Operation:mutation.operation,Project_ID:mutation.projectId,Registry_Key:mutation.registryKey,
    Record_ID:mutation.recordId,Completed_Stages:mutation.completedStages.slice(),
    Failed_Stage:mutation.currentStage || 'Unknown stage',Outcome:'UNCERTAIN'};
  try {
    writeAuditLog_(mutation.actorContext,'PROJECT_CONTROLS_REGISTRY_PARTIAL_FAILURE',
      mutation.registryKey || 'Project_Controls',mutation.recordId || mutation.projectId,null,details,
      'A Project Controls registry mutation failed after a write was attempted. Inspect the registry record and Audit_Logs before retrying.');
    journaled=true;
  } catch (auditError) { journaled=false; }
  return {success:false,partialFailure:true,outcome:'uncertain',operation:mutation.operation,
    projectId:mutation.projectId,registryKey:mutation.registryKey,recordId:mutation.recordId,
    completedStages:mutation.completedStages.slice(),failedStage:mutation.currentStage || 'Unknown stage',
    journaled:journaled,error:message};
}

function apiSaveProjectControlRecord(projectId, registryKey, payload) {
  const registryConfig = getControlsRegistryConfig_();
  const recordId=payload && payload[registryConfig[registryKey] && registryConfig[registryKey].idCol] || '';
  const mutation=createProjectControlMutationContext_(
    String(recordId || '').trim() ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY',
    projectId,registryKey,recordId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiSaveProjectControlRecordLocked_(projectId,registryKey,payload,mutation); }
    catch (error) { return projectControlMutationFailureResult_(mutation,error); }
  });
}

function apiSaveProjectControlRecordLocked_(projectId, registryKey, payload, mutation) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');
  payload = payload || {};
  if (typeof payload !== 'object' || Array.isArray(payload)) throw new Error('A record payload is required.');

  const pid = String(projectId).trim();
  const allowedFields = getProjectControlFieldContract_(cfg);
  const unknownFields = Object.keys(payload).filter(function (field) {
    return field !== '_rowIndex' && allowedFields.indexOf(field) === -1;
  });
  if (unknownFields.length) throw new Error('Unsupported fields for ' + registryKey + ': ' + unknownFields.join(', '));

  const rawId = String(payload[cfg.idCol] || '').trim();
  const existing = rawId ? findRecordRowById_(cfg.tab, cfg.idCol, rawId) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, registryKey + ' record');

  const ctx = assertPermission_(cfg.module, isUpdate ? 'edit' : 'create', pid);
  mutation = mutation || createProjectControlMutationContext_(isUpdate ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY', pid, registryKey, rawId);
  mutation.operation = isUpdate ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY';
  mutation.projectId = pid; mutation.registryKey = registryKey; mutation.recordId = rawId; mutation.actorContext = ctx;
  const recordId = isUpdate ? rawId : generateNextId_(cfg.tab, cfg.idCol, cfg.prefix, cfg.pad);
  mutation.recordId = recordId;

  const cleanRecord = Object.assign({}, existing || {});
  Object.keys(payload).forEach(function (field) {
    if (field !== '_rowIndex' && field !== cfg.idCol && field !== 'Project_ID') {
      cleanRecord[field] = payload[field];
    }
  });
  cleanRecord[cfg.idCol] = recordId;
  cleanRecord.Project_ID = pid;

  validateProjectControlRecord_(registryKey, cleanRecord);
  assertProjectControlWbsScope_(pid, cfg, cleanRecord, existing);

  if (registryKey === 'Risks') {
    const ratingInfo = computeRiskRatingLabel_(cleanRecord.Probability, cleanRecord.Impact_Level);
    cleanRecord.Risk_Rating = ratingInfo.label;
  }

  if (isUpdate) {
    const res = runProjectControlMutationStep_(mutation, 'Registry record updated', function () {
      return updateRecordById_(cfg.tab, cfg.idCol, recordId, cleanRecord);
    });
    runProjectControlMutationStep_(mutation, 'UPDATE_' + cfg.module.toUpperCase() + ' audit written', function () {
      return writeAuditLog_(ctx, 'UPDATE_' + cfg.module.toUpperCase(), cfg.module, recordId, res.previous, res.updated, 'Updated ' + registryKey + ' record');
    });
    return { success: true, record: res.updated };
  }
  runProjectControlMutationStep_(mutation, 'Registry record inserted', function () {
    return insertRecord_(cfg.tab, cleanRecord);
  });
  runProjectControlMutationStep_(mutation, 'CREATE_' + cfg.module.toUpperCase() + ' audit written', function () {
    return writeAuditLog_(ctx, 'CREATE_' + cfg.module.toUpperCase(), cfg.module, recordId, null, cleanRecord, 'Created ' + registryKey + ' record');
  });
  return { success: true, record: cleanRecord };
}

/**
 * Deletes a record from a Phase 7 Project Controls registry (requires Can_Delete permission)
 * and records the deleted snapshot in Audit_Logs.
 */

function apiDeleteProjectControlRecord(projectId, registryKey, recordId) {
  const mutation=createProjectControlMutationContext_('DELETE_PROJECT_CONTROL_REGISTRY',projectId,registryKey,recordId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiDeleteProjectControlRecordLocked_(projectId,registryKey,recordId,mutation); }
    catch (error) { return projectControlMutationFailureResult_(mutation,error); }
  });
}

function apiDeleteProjectControlRecordLocked_(projectId, registryKey, recordId, mutation) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId || !recordId) throw new Error('Project_ID and Record ID are required.');

  const pid = String(projectId).trim();
  const ctx = assertPermission_(cfg.module, 'delete', pid);

  const existing = findRecordRowById_(cfg.tab, cfg.idCol, recordId);
  if (!existing) throw new Error('Record not found: ' + recordId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Record does not belong to the active project.');
  }

  mutation = mutation || createProjectControlMutationContext_('DELETE_PROJECT_CONTROL_REGISTRY', pid, registryKey, recordId);
  mutation.projectId = pid; mutation.registryKey = registryKey; mutation.recordId = String(recordId); mutation.actorContext = ctx;
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(cfg.tab);
  runProjectControlMutationStep_(mutation, 'Registry record deleted', function () {
    sheet.deleteRow(existing._rowIndex);
    invalidateTableCache_(cfg.tab);
  });
  runProjectControlMutationStep_(mutation, 'DELETE_' + cfg.module.toUpperCase() + ' audit written', function () {
    return writeAuditLog_(ctx, 'DELETE_' + cfg.module.toUpperCase(), cfg.module, recordId, existing, null, 'Deleted ' + registryKey + ' record');
  });
  return { success: true, status: 'DELETED', entityType: registryKey, recordId: String(recordId), projectId: pid, operationId: Utilities.getUuid(), compensationStatus: 'NOT_REQUIRED' };
}
