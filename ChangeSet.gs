/**
 * Phase 3 — Apps Script adapter for approved structured change sets.
 * All transaction reads, preflight checks, writes, audit and compensation
 * execute within one Apps Script ScriptLock critical section.
 */

function changeSetDomainConfig_(domain) {
  const config = {
    scope: { tab: DB_CONFIG.TABS.MAIN_WBS, id: 'Main_WBS_ID', project: 'Project_ID' },
    schedule: { tab: DB_CONFIG.TABS.ACTIVITIES, id: 'Activity_ID', project: 'Project_ID' },
    cost: { tab: DB_CONFIG.TABS.FINANCIAL, id: 'Financial_ID', project: 'Project_ID' },
    resources: { tab: DB_CONFIG.TABS.TEAM_WORKLOAD, id: 'Assignment_ID', project: 'Assigned_Project_ID' },
    risk: { tab: DB_CONFIG.TABS.RISKS, id: 'Risk_ID', project: 'Project_ID' },
    documents: { tab: DB_CONFIG.TABS.DOCUMENT_REGISTER, id: 'Document_Record_ID', project: 'Project_ID' },
    quality: { tab: DB_CONFIG.TABS.QUALITY_INSPECTIONS, id: 'Inspection_ID', project: 'Project_ID' }
  };
  return config[String(domain || '')] || null;
}

function changeSetObject_(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(label + ' must be an object.');
  return value;
}
function changeSetText_(value, label) {
  const text = String(value == null ? '' : value).trim();
  if (!text) throw new Error(label + ' is required.');
  return text;
}
function changeSetRevision_(value, label) {
  const revision = Number(value);
  if (value == null || String(value).trim() === '' || !Number.isInteger(revision) || revision < 1) {
    throw new Error(label + ' must be a positive integer.');
  }
  return revision;
}

function changeSetFindUniqueRecord_(tab, idField, recordId, label) {
  const id = String(recordId || '').trim();
  if (!id) return null;
  const matches = (getTableRecords_(tab) || []).filter(function (row) {
    return String(row[idField] || '').trim() === id;
  });
  if (matches.length > 1) {
    throw new Error((label || idField) + ' ID is duplicated in ' + tab + '; Administrator reconciliation is required: ' + id);
  }
  return matches[0] || null;
}

function changeSetCanonicalJson_(value) {
  if (typeof value === 'undefined') return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return '[' + value.map(function (item) { return changeSetCanonicalJson_(item); }).join(',') + ']';
  }
  return '{' + Object.keys(value).filter(function (key) {
    return typeof value[key] !== 'undefined';
  }).sort().map(function (key) {
    return JSON.stringify(key) + ':' + changeSetCanonicalJson_(value[key]);
  }).join(',') + '}';
}
function changeSetFingerprint_(changeSet) {
  const canonical = changeSetCanonicalJson_(changeSet);
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, canonical, Utilities.Charset.UTF_8);
  return digest.map(function (byte) {
    return ('0' + (byte & 255).toString(16)).slice(-2);
  }).join('');
}
function changeSetDomainEditableFields_(domain) {
  // Only descriptive/administrative metadata is currently safe for generic
  // change-set updates. Baseline, progress, dependency, allocation, and
  // workflow fields remain on their dedicated domain APIs.
  const fields = {
    scope: ['Module_Name', 'Module_Description', 'Responsible_Team_Lead', 'Description', 'Remarks'],
    schedule: ['Activity_Name', 'Responsible_Person', 'Remarks'],
    cost: ['Cost_Category', 'Line_Item_Description', 'Remarks'],
    resources: ['Employee_Name', 'Position', 'Department_Or_Team', 'Main_Scope_Of_Responsibility', 'Supporting_Scope', 'Project_Manager_Remarks'],
    risk: ['Risk_Description', 'Risk_Cause', 'Potential_Impact', 'Risk_Owner', 'Mitigation_Plan', 'Contingency_Plan', 'Remarks', 'Related_Main_WBS_ID'],
    documents: ['Title', 'Document_Type', 'Expiry_Date'],
    quality: ['ITP_Reference', 'Checklist_Revision', 'Inspection_Type']
  };
  return fields[String(domain || '')] || [];
}

function changeSetValidatePayloadFields_(domain, action, payload) {
  const cfg = changeSetDomainConfig_(domain);
  const reserved = ['_rowIndex', 'Project_ID', cfg.project, cfg.id, 'Record_Revision', 'Change_Set_ID', 'Change_Request_ID',
    'Created_By', 'Created_At', 'Updated_By', 'Updated_At', 'Approved_By', 'Approved_At', 'Approved_Date',
    'Reviewed_By', 'Reviewed_At', 'Reviewed_Date', 'Submitted_By', 'Submitted_At', 'Requested_By', 'Requested_At',
    'Verified_By', 'Verified_At', 'Accepted_By', 'Accepted_At', 'Closed_By', 'Closed_At'];
  const domainBlockedFields = {
    scope: ['WBS_Code', 'Sequence', 'WBS_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Baseline_Duration', 'Baseline_Start_Date',
      'Baseline_Finish_Date', 'Planned_Progress', 'Actual_Progress', 'Status', 'Is_Archived'],
    schedule: ['Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days', 'Dependency_ID', 'Schedule_Dependency_ID',
      'Activity_Code', 'Sequence', 'Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date', 'Forecast_Start_Date', 'Forecast_Finish_Date', 'Activity_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Planned_Progress', 'Actual_Progress',
      'Actual_Quantity', 'Actual_Start_Date', 'Actual_Finish_Date', 'Is_Critical', 'Schedule_Variance_Days', 'Status'],
    cost: ['Budget_Amount', 'Committed_Amount', 'Actual_Spend', 'Currency_Code', 'Financial_Status', 'Status'],
    resources: ['Employee_ID', 'Assignment_Start_Date', 'Assignment_End_Date', 'Workload_Allocation_Pct', 'Assignment_Status', 'Status'],
    risk: ['Probability', 'Impact_Level', 'Risk_Rating', 'Risk_Score', 'Status', 'Current_Status', 'Target_Resolution_Date', 'Mitigation_Status'],
    documents: ['Status', 'Result', 'Document_Number', 'Revision', 'Supersedes_Document_Record_ID', 'Transmittal_Number',
      'Transmittal_Issued_By', 'Transmittal_Issued_At', 'Transmittal_Received_By', 'Transmittal_Received_At',
      'Transmittal_Receipt_Comments', 'Reviewer_Comments'],
    quality: ['Status', 'Result', 'Evidence_Document_IDs_JSON', 'Inspection_Result', 'Activity_ID', 'WBS_ID', 'Main_WBS_ID']
  };
  if (action !== 'update') {
    throw new Error('Generic change-set create operations are disabled until domain-specific creation validation and side effects are complete.');
  }
  const allowed = changeSetDomainEditableFields_(domain);
  Object.keys(payload || {}).forEach(function (key) {
    if (reserved.indexOf(key) !== -1) {
      throw new Error('Change-set payload cannot set reserved system or workflow field: ' + key);
    }
    if ((domainBlockedFields[domain] || []).indexOf(key) !== -1) {
      throw new Error('Change-set payload cannot set a derived, financial, dependency or workflow-controlled field: ' + key);
    }
    if (allowed.indexOf(key) === -1) {
      throw new Error('Change-set field is not allowlisted for domain ' + domain + ': ' + key);
    }
  });
}

function validateAppsScriptChangeSet_(raw) {
  const input = changeSetObject_(raw, 'changeSet');
  if (input.schema !== 'pms-vry.change-set' || Number(input.schemaVersion) !== 1) throw new Error('Unsupported change-set schema or version.');
  const result = {
    schema: input.schema, schemaVersion: 1,
    changeSetId: changeSetText_(input.changeSetId, 'changeSetId'),
    projectId: changeSetText_(input.projectId, 'projectId'),
    changeRequestId: changeSetText_(input.changeRequestId, 'changeRequestId'),
    sourceBaselineId: changeSetText_(input.sourceBaselineId, 'sourceBaselineId'),
    sourceBaselineRevision: changeSetRevision_(input.sourceBaselineRevision, 'sourceBaselineRevision'),
    targetBaselineId: changeSetText_(input.targetBaselineId, 'targetBaselineId'),
    targetBaselineRevision: changeSetRevision_(input.targetBaselineRevision, 'targetBaselineRevision'),
    operations: []
  };
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(result.changeSetId)) throw new Error('changeSetId must be 1–80 safe identifier characters.');
  if (result.sourceBaselineId === result.targetBaselineId || result.targetBaselineRevision !== result.sourceBaselineRevision + 1) {
    throw new Error('Change set must target a new baseline at exactly the next revision.');
  }
  if (!Array.isArray(input.operations) || !input.operations.length || input.operations.length > 100) {
    throw new Error('Change set must contain between 1 and 100 operations.');
  }
  const seen = new Set();
  const seenTargets = new Set();
  result.operations = input.operations.map(function (rawOperation, index) {
    const operation = changeSetObject_(rawOperation, 'operations[' + index + ']');
    const operationId = changeSetText_(operation.operationId, 'operationId');
    if (seen.has(operationId)) throw new Error('Change-set operation IDs must be unique.');
    seen.add(operationId);
    const domain = changeSetText_(operation.domain, 'domain');
    if (!changeSetDomainConfig_(domain)) throw new Error('Unsupported change-set domain: ' + domain);
    const action = changeSetText_(operation.action, 'action');
    if (['create', 'update', 'delete'].indexOf(action) === -1) throw new Error('Unsupported change-set action: ' + action);
    if (action === 'create') throw new Error('Generic change-set create operations are disabled until domain-specific creation validation and side effects are complete.');
    const item = { operationId: operationId, domain: domain, action: action, recordId: changeSetText_(operation.recordId, 'recordId') };
    const targetKey = domain + ':' + item.recordId;
    if (seenTargets.has(targetKey)) throw new Error('Each domain record may appear only once in a change set.');
    seenTargets.add(targetKey);
    if (action === 'create') {
      if (operation.expectedRevision != null) throw new Error('Create operations must not claim an existing record revision.');
      item.payload = changeSetObject_(operation.payload, 'create payload');
      changeSetValidatePayloadFields_(domain, action, item.payload);
    } else {
      item.expectedRevision = changeSetRevision_(operation.expectedRevision, 'expectedRevision');
      if (action === 'update') {
        item.payload = changeSetObject_(operation.payload, 'update payload');
        changeSetValidatePayloadFields_(domain, action, item.payload);
      }
      if (action === 'delete' && operation.payload != null) throw new Error('Delete operations must not include a replacement payload.');
    }
    return item;
  });
  return result;
}

function changeSetAssertProjectReference_(tab, idField, referenceId, projectId, label) {
  const id = String(referenceId || '').trim();
  if (!id) return null;
  const matches = (getTableRecords_(tab) || []).filter(function (row) {
    return String(row[idField] || '').trim() === id;
  });
  if (!matches.length) throw new Error(label + ' reference was not found: ' + id);
  if (matches.length > 1) {
    throw new Error(label + ' reference ID is duplicated in ' + tab + '; Administrator reconciliation is required: ' + id);
  }
  const record = matches[0];
  const owner = String(record.Project_ID || record.Assigned_Project_ID || '').trim();
  if (owner !== String(projectId || '').trim()) throw new Error(label + ' reference belongs to another project.');
  if (record.Is_Archived === true || ['TRUE', 'YES', '1'].indexOf(String(record.Is_Archived || '').trim().toUpperCase()) !== -1) {
    throw new Error(label + ' reference is archived and cannot receive new or updated links.');
  }
  return record;
}

function changeSetValidateProjectReferences_(domain, projectId, record) {
  if (['schedule', 'cost', 'resources', 'risk'].indexOf(domain) === -1) return true;
  const mainWbsId = String(record && record.Main_WBS_ID || '').trim();
  if (mainWbsId) changeSetAssertProjectReference_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainWbsId, projectId, 'Record Main WBS');
  if (domain === 'risk') {
    const relatedMainWbsId = String(record && record.Related_Main_WBS_ID || '').trim();
    if (relatedMainWbsId) changeSetAssertProjectReference_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', relatedMainWbsId, projectId, 'Risk Main WBS');
  }
  return true;
}

function changeSetHasProjectReference_(tab, field, recordId, projectId) {
  const pid = String(projectId || '').trim();
  const id = String(recordId || '').trim();
  if (!pid || !id) throw new Error('Project_ID and referenced record ID are required for reference validation.');
  const matches = (getTableRecords_(tab) || []).filter(function (row) {
    return String(row[field] || '').trim() === id;
  });
  matches.forEach(function (row) {
    const owner = String(row.Project_ID || row.Assigned_Project_ID || '').trim();
    // A foreign-key match with an explicit different owner is not safely
    // ignorable: it may indicate a duplicate ID or corrupt cross-project link.
    // Missing ownership remains a blocking reference as well.
    if (owner && owner !== pid) {
      throw new Error('Matching ' + tab + '.' + field +
        ' reference has inconsistent project ownership for record ' + id + '.');
    }
  });
  return matches.length > 0;
}

function changeSetHasUnifiedActionReference_(sourceModule, recordId, projectId) {
  const pid = String(projectId || '').trim();
  const id = String(recordId || '').trim();
  const matches = (getTableRecords_(DB_CONFIG.TABS.UNIFIED_ACTIONS) || []).filter(function (row) {
    return String(row.Source_Module || '').trim() === sourceModule &&
      String(row.Source_Record_ID || '').trim() === id;
  });
  matches.forEach(function (row) {
    const owner = String(row.Project_ID || '').trim();
    if (owner && owner !== pid) {
      throw new Error('Matching Unified Action reference has inconsistent project ownership for source record ' + id + '.');
    }
  });
  return matches.length > 0;
}

function changeSetValidateDeleteSafety_(domain, recordId, projectId, record, rollbackChangeSetId) {
  const pid = String(projectId || '').trim();
  const id = String(recordId || '').trim();
  if (domain === 'scope') {
    const references = [
      [DB_CONFIG.TABS.ACTIVITIES, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.WEEKLY_REPORTS, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.DELIVERABLES, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.MILESTONES, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.TASKS, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.FINANCIAL, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.PROCUREMENT, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.TEAM_WORKLOAD, 'Main_WBS_ID'],
      [DB_CONFIG.TABS.RISKS, 'Related_Main_WBS_ID'],
      [DB_CONFIG.TABS.PERMITS, 'Related_Main_WBS_ID'],
      [DB_CONFIG.TABS.ISSUES, 'Related_Main_WBS_ID'],
      [DB_CONFIG.TABS.REPOSITORY, 'Related_Main_WBS_ID'],
      [DB_CONFIG.TABS.APPROVALS, 'Related_Main_WBS_ID'],
      [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'WBS_ID'],
      [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'WBS_ID'],
      [DB_CONFIG.TABS.QUALITY_NCR, 'WBS_ID'],
      [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'WBS_ID']
    ];
    const hasReferences = references.some(function (entry) {
      return changeSetHasProjectReference_(entry[0], entry[1], id, pid);
    }) || (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).some(function (row) {
      const owner = String(row.Project_ID || '').trim();
      return (!owner || owner === pid) &&
        String(row.Parent_Type || '').trim().toUpperCase() === 'MAIN_WBS' &&
        String(row.Parent_ID || '').trim() === id;
    });
    if (hasReferences) throw new Error('Cannot delete this Main WBS while Activities, Sub-Activities, Tasks, progress, financial/procurement/workload records, risks, quality records or EVM evidence still reference it; use the dedicated WBS workflow.');
    if (changeSetHasUnifiedActionReference_('WBS_Structure', id, pid)) {
      throw new Error('Cannot delete this Main WBS while a Unified Action references it.');
    }
  } else if (domain === 'schedule') {
    const dependencies = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES);
    if (dependencies.some(function (row) {
      const referencesActivity = String(row.Predecessor_ID || '').trim() === id ||
        String(row.Successor_ID || '').trim() === id;
      if (!referencesActivity) return false;
      // Inactive dependencies are still historical foreign-key references.
      // Keep the Activity row (archive it) unless every dependency is removed
      // through the CPM workflow. Missing ownership is ambiguous and blocks.
      const owner = String(row.Project_ID || '').trim();
      if (!owner || owner !== pid) {
        throw new Error('Cannot delete this Activity: matching schedule dependency has missing or inconsistent project ownership.');
      }
      return true;
    })) throw new Error('Cannot delete this Activity while a schedule dependency references it; remove the dependency through the CPM workflow first or archive the Activity instead.');
    const linkedActivityRecords = [
      [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Activity_ID'],
      [DB_CONFIG.TABS.TASKS, 'Activity_ID'],
      [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Activity_ID'],
      [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'Activity_ID'],
      [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Activity_ID'],
      [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Activity_ID'],
      [DB_CONFIG.TABS.QUALITY_NCR, 'Activity_ID']
    ];
    const directTaskParent = (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).some(function (row) {
      const owner = String(row.Project_ID || '').trim();
      return (!owner || owner === pid) &&
        String(row.Parent_Type || '').trim().toUpperCase() === 'ACTIVITY' &&
        String(row.Parent_ID || '').trim() === id;
    });
    if (directTaskParent || linkedActivityRecords.some(function (entry) {
      return changeSetHasProjectReference_(entry[0], entry[1], id, pid);
    }) || changeSetHasUnifiedActionReference_('WBS_Schedule', id, pid)) {
      throw new Error('Cannot delete this Activity while Sub-Activities, Tasks, progress logs, Earned Value evidence, quality records or Unified Actions reference it.');
    }
  } else if (domain === 'cost') {
    const linkedActualCosts = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).some(function (row) {
      const referencesFinancialItem = String(row.Source_Financial_ID || '').trim() === id;
      if (!referencesFinancialItem) return false;
      // Missing project ownership is ambiguous; only an explicit other-project
      // owner can be excluded from this project's delete preflight.
      const owner = String(row.Project_ID || '').trim();
      if (!owner || owner !== pid) {
        throw new Error('Cannot delete this Financial Monitoring item: matching EVM Actual Cost evidence has missing or inconsistent project ownership.');
      }
      return true;
    });
    if (linkedActualCosts) throw new Error('Cannot delete this Financial Monitoring item because EVM Actual Cost evidence references it.');
  } else if (domain === 'risk') {
    if (changeSetHasUnifiedActionReference_('Risks', id, pid)) {
      throw new Error('Cannot delete this Risk while a Unified Action references it.');
    }
  } else if (domain === 'issue') {
    if (changeSetHasUnifiedActionReference_('Issues', id, pid)) {
      throw new Error('Cannot delete this Issue while a Unified Action references it.');
    }
  } else if (domain === 'documents') {
    throw new Error('Document revisions cannot be deleted through a generic change set; use the controlled document workflow.');
  } else if (domain === 'quality') {
    if (!rollbackChangeSetId) throw new Error('Quality inspection records cannot be deleted through a generic change set; use the controlled quality workflow.');
    if (changeSetHasProjectReference_(DB_CONFIG.TABS.QUALITY_NCR, 'Inspection_ID', id, pid)) {
      throw new Error('Cannot roll back this Quality inspection while a related NCR references it.');
    }
    if (changeSetHasUnifiedActionReference_('Quality_Management', id, pid)) {
      throw new Error('Cannot roll back this Quality record while a Unified Action references it.');
    }
  }
  return true;
}

function changeSetDomainRecord_(domain, recordId, projectId) {
  const cfg = changeSetDomainConfig_(domain);
  if (!cfg) throw new Error('Unsupported change-set domain: ' + domain);
  const matches = (getTableRecords_(cfg.tab) || []).filter(function (row) {
    return String(row[cfg.id] || '').trim() === String(recordId || '').trim();
  });
  if (matches.length > 1) {
    throw new Error('Change target ID is duplicated in ' + cfg.tab + '; Administrator reconciliation is required: ' + recordId);
  }
  const record = matches[0] || null;
  if (!record) return null;
  const owner = String(record[cfg.project] || '').trim();
  if (owner !== String(projectId).trim()) throw new Error('Change target belongs to another project: ' + recordId);
  const normalized = Object.assign({}, record, { Project_ID: owner });
  return normalized;
}

function changeSetCleanPayload_(domain, recordId, projectId, actor, payload, revision, create) {
  const cfg = changeSetDomainConfig_(domain);
  const sheet = getMasterSpreadsheet_().getSheetByName(cfg.tab);
  if (!sheet) throw new Error('Database table not found: ' + cfg.tab);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  const systemFields = ['_rowIndex', 'Project_ID', cfg.project, cfg.id, 'Record_Revision', 'Change_Set_ID', 'Change_Request_ID',
    'Updated_By', 'Updated_At', 'Created_By', 'Created_At', 'Approved_By', 'Approved_At', 'Approved_Date',
    'Reviewed_By', 'Reviewed_At', 'Reviewed_Date', 'Submitted_By', 'Submitted_At', 'Requested_By', 'Requested_At',
    'Verified_By', 'Verified_At', 'Accepted_By', 'Accepted_At', 'Closed_By', 'Closed_At'];
  const clean = {};
  const allowedFields = changeSetDomainEditableFields_(domain);
  if (create && (domain === 'documents' || domain === 'quality')) {
    throw new Error('Document revisions and quality inspection requests must use their dedicated creation endpoints.');
  }
  const domainBlockedFields = {
    scope: ['WBS_Code', 'Sequence', 'WBS_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Baseline_Duration', 'Baseline_Start_Date',
      'Baseline_Finish_Date', 'Planned_Progress', 'Actual_Progress', 'Status', 'Is_Archived'],
    schedule: ['Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days', 'Dependency_ID', 'Schedule_Dependency_ID',
      'Activity_Code', 'Sequence', 'Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date', 'Forecast_Start_Date', 'Forecast_Finish_Date', 'Activity_Weight', 'Target_Quantity', 'Unit_Of_Measure', 'Planned_Progress', 'Actual_Progress',
      'Actual_Quantity', 'Actual_Start_Date', 'Actual_Finish_Date', 'Is_Critical', 'Schedule_Variance_Days', 'Status'],
    cost: ['Budget_Amount', 'Committed_Amount', 'Actual_Spend', 'Currency_Code', 'Financial_Status', 'Status'],
    resources: ['Employee_ID', 'Assignment_Start_Date', 'Assignment_End_Date', 'Workload_Allocation_Pct', 'Assignment_Status', 'Status'],
    risk: ['Probability', 'Impact_Level', 'Risk_Rating', 'Risk_Score', 'Status', 'Current_Status', 'Target_Resolution_Date', 'Mitigation_Status'],
    documents: ['Status', 'Result', 'Document_Number', 'Revision', 'Supersedes_Document_Record_ID', 'Transmittal_Number',
      'Transmittal_Issued_By', 'Transmittal_Issued_At', 'Transmittal_Received_By', 'Transmittal_Received_At',
      'Transmittal_Receipt_Comments', 'Reviewer_Comments'],
    quality: ['Status', 'Result', 'Evidence_Document_IDs_JSON', 'Inspection_Result', 'Activity_ID', 'WBS_ID', 'Main_WBS_ID']
  };
  Object.keys(payload || {}).forEach(function (key) {
    if (systemFields.indexOf(key) !== -1) return;
    if ((domainBlockedFields[domain] || []).indexOf(key) !== -1) {
      throw new Error('Change-set payload cannot set a derived, financial, dependency or workflow-controlled field: ' + key);
    }
    if (allowedFields.indexOf(key) === -1) throw new Error('Change-set field is not allowlisted for domain ' + domain + ': ' + key);
    if (headers.indexOf(key) === -1) throw new Error('Field "' + key + '" is not part of the ' + domain + ' record schema.');
    clean[key] = payload[key];
  });
  clean[cfg.id] = recordId;
  clean[cfg.project] = String(projectId);
  clean.Record_Revision = revision;
  clean.Change_Set_ID = String(payload.Change_Set_ID || '');
  clean.Change_Request_ID = String(payload.Change_Request_ID || '');
  clean.Updated_By = actor;
  clean.Updated_At = getNowTimestamp_();
  if (create) {
    if (headers.indexOf('Created_By') !== -1) clean.Created_By = actor;
    if (headers.indexOf('Created_At') !== -1) clean.Created_At = getNowTimestamp_();
  }
  return clean;
}

function changeSetGetProjectApprovals_(changeRequestId, projectId) {
  const requestId = String(changeRequestId || '').trim();
  const pid = String(projectId || '').trim();
  if (!requestId || !pid) throw new Error('Change Request and Project identities are required for approval verification.');
  const matching = (getTableRecords_(DB_CONFIG.TABS.CHANGE_APPROVALS) || []).filter(function (row) {
    return String(row.Change_Request_ID || '').trim() === requestId;
  });
  if (matching.some(function (row) {
    return String(row.Project_ID || '').trim() !== pid;
  })) {
    throw new Error('Change Approval evidence contains a foreign or inconsistent project owner; Administrator reconciliation is required.');
  }
  return matching;
}

function changeSetAssertJournalSchema_() {
  const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.CHANGE_SET_JOURNAL);
  if (!sheet) throw new Error('Change Set Journal is missing; run the approved database schema migration before applying or reconciling Change Sets.');
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 1 || sheet.getLastRow() < 1) {
    throw new Error('Change Set Journal has no header row; run the approved database schema migration before applying or reconciling Change Sets.');
  }
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (value) {
    return String(value || '').trim();
  });
  const required = [
    'Change_Set_ID', 'Project_ID', 'Change_Request_ID', 'Actor_ID', 'Status',
    'Operations_JSON', 'Request_Fingerprint', 'Failure_Message', 'Rollback_Errors_JSON',
    'Created_At', 'Updated_At', 'Before_Images_Hash', 'Reconciliation_Outcome',
    'Reconciliation_Evidence_Hash', 'Reconciliation_Previous_Status', 'Reconciled_By', 'Reconciled_At'
  ];
  const missing = required.filter(function (header) { return headers.indexOf(header) === -1; });
  if (missing.length) {
    throw new Error('Change Set Journal schema is outdated. Run the approved database schema migration before applying or reconciling Change Sets. Missing columns: ' + missing.join(', '));
  }
  return true;
}

function createAppsScriptChangeSetAdapter_(projectId, actorEmail) {
  const pid = String(projectId).trim();
  const actor = String(actorEmail).trim().toLowerCase();
  let lockedContext = null;
  return {
    withLock: function (callback) {
      const lock = LockService.getScriptLock();
      lock.waitLock(15000);
      try {
        if (typeof AUTH_CONTEXT_CACHE_ !== 'undefined') AUTH_CONTEXT_CACHE_ = null;
        lockedContext = assertPermission_('Approvals', 'approve', pid);
        changeSetAssertJournalSchema_();
        assertProjectAssignment_(lockedContext, pid);
        const project = changeSetFindUniqueRecord_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, 'Project');
        if (!project || isTruthySheetFlag_(project.Is_Archived) || String(project.Project_Status || '').trim().toLowerCase() === 'archived') throw new Error('Project not found or archived.');
        if (String(lockedContext.email || '').trim().toLowerCase() !== actor) throw new Error('Authenticated actor changed before change-set execution.');
        return callback();
      } finally {
        lock.releaseLock();
      }
    },
    getTransaction: function (changeSetId) {
      const matches = (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
        return String(row.Change_Set_ID || '').trim() === String(changeSetId || '').trim();
      });
      if (matches.length > 1) {
        throw new Error('Change Set Journal contains duplicate Change_Set_ID records; Administrator reconciliation is required.');
      }
      const existing = matches[0] || null;
      if (existing && String(existing.Project_ID || '').trim() !== pid) {
        throw new Error('Change Set Journal identity belongs to a different project; Administrator reconciliation is required.');
      }
      return existing;
    },
    getTransactionsForRequest: function (changeRequestId) {
      return (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
        return String(row.Project_ID || '').trim() === pid &&
          String(row.Change_Request_ID || '').trim() === String(changeRequestId || '').trim();
      });
    },
    getChangeRequest: function (changeRequestId) {
      return changeSetFindUniqueRecord_(DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', changeRequestId, 'Change Request');
    },
    getApprovalSummary: function (changeRequestId, projectIdValue) {
      const rows = changeSetGetProjectApprovals_(changeRequestId, projectIdValue);
      return governanceApprovalSummary_(rows);
    },
    getBaseline: function (baselineId, projectIdValue) {
      const row = changeSetFindUniqueRecord_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', baselineId, 'Baseline');
      if (!row || String(row.Project_ID || '').trim() !== String(projectIdValue)) return null;
      let validSnapshot = false;
      try {
        assertChangeApprovalBaselineSnapshot_(row);
        validSnapshot = true;
      } catch (_) {}
      const approved = Boolean(validSnapshot && String(row.Approved_By || '').trim() && String(row.Approved_Date || '').trim());
      return Object.assign({}, row, { Status: approved ? 'Approved' : 'Draft' });
    },
    readRecord: function (domain, recordId, projectIdValue) {
      return changeSetDomainRecord_(domain, recordId, projectIdValue);
    },
    writeJournal: function (journal, expectedCurrent) {
      const record = Object.assign({}, journal);
      const matches = (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
        return String(row.Change_Set_ID || '').trim() === String(record.Change_Set_ID || '').trim();
      });
      if (matches.length > 1) {
        throw new Error('Change Set Journal contains duplicate Change_Set_ID records; Administrator reconciliation is required.');
      }
      const existing = matches[0] || null;
      if (existing && (
        String(existing.Project_ID || '').trim() !== pid ||
        String(existing.Change_Request_ID || '').trim() !== String(record.Change_Request_ID || '').trim()
      )) {
        throw new Error('Change Set Journal ownership does not match the transaction being written; Administrator reconciliation is required.');
      }
      if (expectedCurrent) {
        if (!existing || !changeSetReconciliationSnapshotMatches_(existing, expectedCurrent)) {
          throw new Error('Change Set Journal changed since the expected transaction state; journal write was refused for Administrator reconciliation.');
        }
      } else if (existing) {
        throw new Error('Change Set Journal already exists but no expected before-image was supplied; journal insert was refused.');
      }
      if (existing) {
        updateRecordById_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL, 'Change_Set_ID', record.Change_Set_ID, record);
      } else {
        insertRecordWithProvidedId_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL, 'Change_Set_ID', record.Change_Set_ID, record);
      }
      // Confirm the durable journal after-image before the coordinator treats
      // this state transition as complete.
      invalidateTableCache_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL);
      const verified = (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
        return String(row.Change_Set_ID || '').trim() === String(record.Change_Set_ID || '').trim();
      });
      if (verified.length !== 1 || !changeSetReconciliationSnapshotMatches_(verified[0], record)) {
        throw new Error('Change Set journal write readback is missing, ambiguous, or does not match the expected state; Administrator reconciliation is required.');
      }
      return true;
    },
    createRecord: function (domain, recordId, payload) {
      const cfg = changeSetDomainConfig_(domain);
      const current = changeSetDomainRecord_(domain, recordId, pid);
      if (current) throw new Error('Create target already exists: ' + recordId);
      const clean = changeSetCleanPayload_(domain, recordId, pid, actor, payload, Number(payload.Record_Revision) || 1, true);
      changeSetValidateProjectReferences_(domain, pid, clean);
      try {
        insertRecordWithProvidedId_(cfg.tab, cfg.id, recordId, clean);
        const persisted = changeSetDomainRecord_(domain, recordId, pid);
        if (!persisted || !changeSetReconciliationSnapshotMatches_(persisted, clean)) {
          throw new Error('Change-set create readback did not match the intended record after-image.');
        }
      } catch (writeError) {
        try {
          const partial = changeSetDomainRecord_(domain, recordId, pid);
          if (partial) {
            if (!changeSetReconciliationSnapshotMatches_(partial, clean)) {
              throw new Error('A partially inserted same-ID record no longer matches this transaction output; deletion was refused.');
            }
            deleteRecordById_(cfg.tab, cfg.id, recordId);
            if (changeSetDomainRecord_(domain, recordId, pid)) {
              throw new Error('The partially created change-set record remains after compensating delete.');
            }
          }
        } catch (restoreError) {
          const failure = new Error('Change-set create failed and its immediate compensation also failed: ' +
            String(writeError && writeError.message || writeError) + '; ' +
            String(restoreError && restoreError.message || restoreError));
          failure.rollbackFailed = true;
          failure.expectedAfterImage = clean;
          throw failure;
        }
        writeError.expectedAfterImage = clean;
        throw writeError;
      }
      return clean;
    },
    updateRecord: function (domain, recordId, payload) {
      const cfg = changeSetDomainConfig_(domain);
      const current = changeSetDomainRecord_(domain, recordId, pid);
      if (!current) throw new Error('Update target not found: ' + recordId);
      if (isTruthySheetFlag_(current.Is_Archived)) throw new Error('Archived records cannot be edited through a generic change set.');
      const nextRevision = Number(payload.Record_Revision);
      if (!Number.isInteger(nextRevision) || nextRevision !== Number(current.Record_Revision) + 1) throw new Error('Stale record revision for ' + recordId);
      if (domain === 'documents' && String(current.Status || '') === 'Approved') throw new Error('Approved document revisions are immutable; create a new revision instead.');
      if (domain === 'quality' && (String(current.Status || '') === 'Accepted' || String(current.Result || '') === 'Accepted')) throw new Error('Accepted quality inspection records are immutable; use the controlled quality workflow.');
      const clean = changeSetCleanPayload_(domain, recordId, pid, actor, payload, nextRevision, false);
      if (domain === 'cost' && Object.prototype.hasOwnProperty.call(clean, 'Cost_Category') &&
          String(current.Cost_Category || '').trim() !== String(clean.Cost_Category || '').trim()) {
        const linkedEvmCosts = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).filter(function (row) {
          return String(row.Source_Financial_ID || '').trim() === String(recordId) &&
            String(row.Approval_Status || '') !== 'Rejected';
        });
        linkedEvmCosts.forEach(function (row) {
          const owner = String(row.Project_ID || '').trim();
          if (!owner || owner !== pid) {
            throw new Error('Cannot change this Financial Monitoring category: matching EVM Actual Cost evidence has missing or inconsistent project ownership.');
          }
        });
        if (linkedEvmCosts.length) {
          throw new Error('Cost Category cannot be changed while non-rejected EVM Actual Cost transactions reference this Financial Monitoring item.');
        }
      }
      changeSetValidateProjectReferences_(domain, pid, Object.assign({}, current, clean));
      const expectedAfterImage = Object.assign({}, current, clean);
      try {
        updateRecordById_(cfg.tab, cfg.id, recordId, clean);
        const persisted = changeSetDomainRecord_(domain, recordId, pid);
        if (!persisted || !changeSetReconciliationSnapshotMatches_(persisted, expectedAfterImage)) {
          throw new Error('Change-set update readback did not match the intended record after-image.');
        }
      } catch (writeError) {
        try {
          const reread = changeSetDomainRecord_(domain, recordId, pid);
          if (reread && changeSetReconciliationSnapshotMatches_(reread, current)) {
            // The failed write was already compensated by the shared row helper.
          } else if (!reread || !changeSetReconciliationSnapshotMatches_(reread, expectedAfterImage)) {
            throw new Error('The update target changed after the attempted write; automatic compensation was refused.');
          } else {
            const restore = Object.assign({}, current);
            delete restore._rowIndex;
            updateRecordById_(cfg.tab, cfg.id, recordId, restore);
          }
        } catch (restoreError) {
          const failure = new Error('Change-set update failed and its immediate compensation also failed: ' +
            String(writeError && writeError.message || writeError) + '; ' +
            String(restoreError && restoreError.message || restoreError));
          failure.rollbackFailed = true;
          failure.expectedAfterImage = expectedAfterImage;
          throw failure;
        }
        writeError.expectedAfterImage = expectedAfterImage;
        throw writeError;
      }
      return expectedAfterImage;
    },
    deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage) {
      if (domain === 'scope' || domain === 'schedule') {
        throw new Error('Main WBS and Activity deletions must use the dedicated WBS workflow so project progress is recalculated and compensated.');
      }
      const cfg = changeSetDomainConfig_(domain);
      const current = changeSetDomainRecord_(domain, recordId, pid);
      if (!current && rollbackChangeSetId) return; // Idempotent cleanup after an earlier create compensation.
      if (!current) throw new Error('Delete target not found: ' + recordId);
      if (rollbackChangeSetId && (!expectedAfterImage ||
          !changeSetReconciliationSnapshotMatches_(current, expectedAfterImage))) {
        throw new Error('Change-set create rollback target no longer matches its expected after-image; deletion was refused for Administrator reconciliation.');
      }
      if (domain === 'documents' && String(current.Status || '') === 'Approved') throw new Error('Approved document revisions cannot be deleted.');
      if (domain === 'quality' && !rollbackChangeSetId) throw new Error('Quality inspection records cannot be deleted through a change set; use the controlled quality workflow.');
      if (rollbackChangeSetId && String(current.Change_Set_ID || '') !== String(rollbackChangeSetId)) throw new Error('Rollback target is not owned by this change set: ' + recordId);
      if (domain === 'quality' && (String(current.Status || '') === 'Accepted' || String(current.Result || '') === 'Accepted')) throw new Error('Accepted quality inspection records are immutable, including during rollback.');
      changeSetValidateDeleteSafety_(domain, recordId, pid, current, rollbackChangeSetId);
      try {
        deleteRecordById_(cfg.tab, cfg.id, recordId);
        // A successful helper return is not proof that the row is durably gone.
        // Invalidate cached data and verify the exact target ID before allowing
        // the transaction coordinator to continue to its next operation.
        invalidateTableCache_(cfg.tab);
        const remainingAfterDelete = (getTableRecords_(cfg.tab) || []).filter(function (row) {
          return String(row[cfg.id] || '').trim() === String(recordId || '').trim();
        });
        if (remainingAfterDelete.length !== 0) {
          throw new Error('Change-set delete readback did not confirm that the target record was removed.');
        }
      } catch (deleteError) {
        try {
          // The delete may have persisted before its response failed. Re-read
          // after cache invalidation so compensation acts on durable state.
          invalidateTableCache_(cfg.tab);
          const remainingRows = (getTableRecords_(cfg.tab) || []).filter(function (row) {
            return String(row[cfg.id] || '').trim() === String(recordId || '').trim();
          });
          if (remainingRows.length > 1) {
            throw new Error('The delete target ID is duplicated after the attempted delete; restoration requires Administrator reconciliation.');
          }
          const restoredRow = remainingRows[0] || null;
          if (!restoredRow) {
            const restore = Object.assign({}, current);
            delete restore._rowIndex;
            insertRecordWithProvidedId_(cfg.tab, cfg.id, recordId, restore);
          }
          const restoredAfterDelete = changeSetDomainRecord_(domain, recordId, pid);
          if (!restoredAfterDelete || !changeSetReconciliationSnapshotMatches_(restoredAfterDelete, current)) {
            throw new Error('Change-set delete rollback readback did not match the captured before-image; Administrator reconciliation is required.');
          }
        } catch (restoreError) {
          const failure = new Error('Change-set delete failed and its immediate compensation also failed: ' +
            String(deleteError && deleteError.message || deleteError) + '; ' +
            String(restoreError && restoreError.message || restoreError));
          failure.rollbackFailed = true;
          throw failure;
        }
        throw deleteError;
      }
    },
    restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage) {
      const cfg = changeSetDomainConfig_(domain);
      if (!cfg || !snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
        throw new Error('Change-set rollback snapshot is missing or invalid.');
      }
      const snapshotId = String(snapshot[cfg.id] || '').trim();
      const snapshotOwner = String(snapshot[cfg.project] || snapshot.Project_ID || '').trim();
      if (snapshotId !== String(recordId || '').trim() || snapshotOwner !== pid) {
        throw new Error('Change-set rollback snapshot identity or project ownership is invalid.');
      }
      const currentMatches = (getTableRecords_(cfg.tab) || []).filter(function (row) {
        return String(row[cfg.id] || '').trim() === String(recordId || '').trim();
      });
      if (currentMatches.length > 1) {
        throw new Error('Change-set rollback target ID is duplicated; restoration was blocked for Administrator reconciliation.');
      }
      const current = currentMatches[0] || null;
      if (current) {
        const currentOwner = String(current[cfg.project] || current.Project_ID || '').trim();
        if (currentOwner !== pid) {
          throw new Error('Change-set rollback target now belongs to another project; restoration was blocked.');
        }
      }
      const restored = Object.assign({}, snapshot);
      delete restored._rowIndex;
      if (current) {
        const currentComparable = Object.assign({}, current);
        delete currentComparable._rowIndex;
        const snapshotComparable = Object.assign({}, restored);
        const isAlreadyRestored = JSON.stringify(currentComparable) === JSON.stringify(snapshotComparable);
        if (isAlreadyRestored) return;
        if (operationAction === 'delete') {
          throw new Error('Change-set delete rollback found a changed replacement row; restoration was blocked for Administrator reconciliation.');
        }
        const expectedRevision = Number(snapshot.Record_Revision) + 1;
        if (!rollbackChangeSetId ||
            !expectedAfterImage ||
            !changeSetReconciliationSnapshotMatches_(current, expectedAfterImage) ||
            String(current.Change_Set_ID || '') !== String(rollbackChangeSetId) ||
            !Number.isInteger(expectedRevision) ||
            Number(current.Record_Revision) !== expectedRevision) {
          throw new Error('Change-set rollback target no longer matches this transaction after-image/revision; restoration was blocked for Administrator reconciliation.');
        }
        updateRecordById_(cfg.tab, cfg.id, recordId, restored);
      } else {
        insertRecordWithProvidedId_(cfg.tab, cfg.id, recordId, restored);
      }
      const restoredAfterImage = changeSetDomainRecord_(domain, recordId, pid);
      if (!restoredAfterImage || !changeSetReconciliationSnapshotMatches_(restoredAfterImage, restored)) {
        throw new Error('Change-set rollback restore readback did not match the captured before-image.');
      }
    },
    writeAudit: function (event) {
      const action = String(event && event.Action || 'CHANGE_SET_APPLY_ATTEMPT');
      const auditId = writeAuditLog_(lockedContext, action, 'Change_Management', event.Change_Set_ID,
        null, event, action === 'CHANGE_SET_PREPARED'
          ? 'Recorded the immutable Change Set before-image attestation before business writes.'
          : 'Recorded an approved change-set apply attempt; consult Change_Set_Journal for the authoritative committed or rollback outcome.');
      // A successful append response is not treated as proof of durable audit
      // persistence. Verify the exact generated Audit_ID so prior retry history
      // for the same Change_Set_ID does not make a new append ambiguous.
      if (!auditId) throw new Error('Change Set audit writer did not return the generated Audit_ID.');
      invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
      const candidates = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Audit_ID || '').trim() === String(auditId).trim();
      });
      if (candidates.length !== 1) {
        throw new Error('Change Set audit append readback is missing or ambiguous; transaction cannot proceed.');
      }
      let persisted;
      try { persisted = JSON.parse(String(candidates[0].Updated_Value || '')); } catch (_) {}
      if (!persisted ||
          String(candidates[0].Action || '') !== action ||
          String(candidates[0].Module_Name || '') !== 'Change_Management' ||
          String(candidates[0].Record_ID || '').trim() !== String(event.Change_Set_ID || '').trim() ||
          String(candidates[0].User_Email || '').trim().toLowerCase() !== actor ||
          changeSetCanonicalJson_(persisted) !== changeSetCanonicalJson_(event)) {
        throw new Error('Change Set audit append readback does not match the exact audit row metadata and event envelope; transaction cannot proceed.');
      }
      return true;
    }
  };
}

function changeSetRequireProject_(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const context = assertPermission_('Approvals', 'approve', pid);
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || isTruthySheetFlag_(project.Is_Archived) || String(project.Project_Status || '').trim().toLowerCase() === 'archived') throw new Error('Project not found or archived.');
  const actor = String(context.email || '').trim().toLowerCase();
  if (!actor) throw new Error('A verified authenticated actor email is required.');
  return { projectId: pid, context: context, actor: actor };
}

function apiApplyApprovedChangeSet(projectId, rawChangeSet) {
  const auth = changeSetRequireProject_(projectId);
  const actor = auth.actor;
  const changeSet = validateAppsScriptChangeSet_(rawChangeSet);
  if (changeSet.projectId !== auth.projectId) throw new Error('Change set project does not match the active project.');
  const adapter = createAppsScriptChangeSetAdapter_(auth.projectId, actor);
  return executeApprovedChangeSetAppsScript_(changeSet, actor, adapter);
}

function executeApprovedChangeSetAppsScript_(changeSet, actor, adapter) {
  const requestFingerprint = changeSetFingerprint_(changeSet);
  return adapter.withLock(function () {
    const relatedTransactions = adapter.getTransactionsForRequest(changeSet.changeRequestId);
    if (relatedTransactions.length > 1 || relatedTransactions.some(function (row) { return String(row.Change_Set_ID || '') !== changeSet.changeSetId; })) {
      throw new Error('This approved change request already has a different change-set transaction; Administrator reconciliation is required.');
    }
    assertNoUnappliedApprovedChangeRequest_(changeSet.projectId, changeSet.changeRequestId);
    const prior = adapter.getTransaction(changeSet.changeSetId);
    if (prior && (
      String(prior.Project_ID || '').trim() !== changeSet.projectId ||
      String(prior.Change_Request_ID || '').trim() !== changeSet.changeRequestId
    )) {
      throw new Error('Change Set Journal identity does not match the project and approved change request; Administrator reconciliation is required.');
    }
    if (prior && (!String(prior.Request_Fingerprint || '') || String(prior.Request_Fingerprint) !== requestFingerprint)) {
      throw new Error('Change-set ID has already been used with a different or unverifiable request fingerprint.');
    }
    const priorStatus = prior ? String(prior.Status || '').trim() : '';
    if (prior && priorStatus === 'Committed') return { success: true, replayed: true, changeSetId: changeSet.changeSetId };
    if (prior && priorStatus === 'Rollback_Failed') throw new Error('Change set is blocked because a prior rollback failed; Administrator reconciliation is required.');
    if (prior && priorStatus === 'Prepared') throw new Error('A prior change-set execution remains Prepared; Administrator reconciliation is required before retry.');
    if (prior && priorStatus === 'Rolled_Back') {
      let rollbackErrors = null;
      try { rollbackErrors = JSON.parse(String(prior.Rollback_Errors_JSON || '')); } catch (_) {}
      if (!Array.isArray(rollbackErrors) || rollbackErrors.length || !String(prior.Failure_Message || '').trim()) {
        throw new Error('A prior Rolled_Back journal entry has incomplete or inconsistent rollback evidence; Administrator reconciliation is required before retry.');
      }
    } else if (prior) {
      throw new Error('A prior change-set journal has an unknown or incomplete status; Administrator reconciliation is required before retry.');
    }
    const request = adapter.getChangeRequest(changeSet.changeRequestId);
    if (!request || String(request.Project_ID || '') !== changeSet.projectId || String(request.Status || '') !== 'Approved') {
      throw new Error('Change set requires an approved change request belonging to the same project.');
    }
    const approval = adapter.getApprovalSummary(changeSet.changeRequestId, changeSet.projectId);
    if (!approval || approval.complete !== true || approval.rejected === true) throw new Error('All required approval stages must be approved before applying a change set.');
    if (String(request.Source_Baseline_ID || '') !== changeSet.sourceBaselineId || Number(request.Source_Baseline_Revision) !== changeSet.sourceBaselineRevision ||
        String(request.Approved_Baseline_ID || '') !== changeSet.targetBaselineId || Number(request.Approved_Baseline_Revision) !== changeSet.targetBaselineRevision) {
      throw new Error('Change request source/approved baseline provenance does not match the change set.');
    }
    const source = adapter.getBaseline(changeSet.sourceBaselineId, changeSet.projectId);
    const target = adapter.getBaseline(changeSet.targetBaselineId, changeSet.projectId);
    if (!source || String(source.Status) !== 'Approved' || Number(source.Revision_Number) !== changeSet.sourceBaselineRevision ||
        !target || Number(target.Revision_Number) !== changeSet.targetBaselineRevision || String(target.Status) !== 'Approved') {
      throw new Error('Source/target baseline identity, revision, or approval does not match the change set.');
    }
    const approvedBaselineHistory = getApprovedProjectBaselines_(changeSet.projectId);
    const sourceBaselineIndex = approvedBaselineHistory.findIndex(function (row) {
      return String(row.Baseline_ID || '') === changeSet.sourceBaselineId;
    });
    const targetBaselineIndex = approvedBaselineHistory.findIndex(function (row) {
      return String(row.Baseline_ID || '') === changeSet.targetBaselineId;
    });
    if (approvedBaselineHistory.length < 2 || sourceBaselineIndex < 0 || targetBaselineIndex < 0 ||
        sourceBaselineIndex !== approvedBaselineHistory.length - 2 ||
        targetBaselineIndex !== approvedBaselineHistory.length - 1) {
      throw new Error('Change set must apply the latest consecutive approved source and target baselines.');
    }
    const prepared = changeSet.operations.map(function (operation) {
      const current = adapter.readRecord(operation.domain, operation.recordId, changeSet.projectId);
      if (operation.action === 'create') {
        if (current) throw new Error('Create target already exists: ' + operation.recordId);
      } else {
        if (!current) throw new Error('Change target does not exist: ' + operation.recordId);
        if (String(current.Project_ID || '') !== changeSet.projectId) throw new Error('Change target belongs to another project: ' + operation.recordId);
        if (Number(current.Record_Revision) !== operation.expectedRevision) throw new Error('Stale record revision for ' + operation.recordId);
      }
      return { operation: operation, before: current ? JSON.parse(JSON.stringify(current)) : null };
    });
    const now = getNowTimestamp_();
    const journal = {
      Change_Set_ID: changeSet.changeSetId, Project_ID: changeSet.projectId,
      Change_Request_ID: changeSet.changeRequestId, Actor_ID: actor,
      Status: 'Prepared', Request_Fingerprint: requestFingerprint, Operations_JSON: JSON.stringify(prepared),
      Created_At: prior && String(prior.Created_At || '').trim() ? prior.Created_At : now,
      Updated_At: now, Failure_Message: '', Rollback_Errors_JSON: '[]',
      // A safely retried Rolled_Back journal may carry prior Administrator
      // reconciliation metadata. Clear that prior decision before recording a
      // new Prepared attempt so stale disposition evidence cannot leak forward.
      Reconciliation_Outcome: '', Reconciliation_Evidence_Hash: '',
      Reconciliation_Previous_Status: '', Reconciled_By: '', Reconciled_At: '',
      Before_Images_Hash: changeSetFingerprint_(prepared)
    };
    const applied = [];
    let commitJournalWriteStarted = false;
    let preparedJournalWriteSucceeded = false;
    try {
      // Include the initial Prepared journal write in the same failure boundary.
      // If it partially persists and then throws, no business write has started;
      // compensation records a Rolled_Back disposition when the journal is writable.
      adapter.writeJournal(journal, prior);
      preparedJournalWriteSucceeded = true;
      adapter.writeAudit({
        Action: 'CHANGE_SET_PREPARED', Project_ID: changeSet.projectId, Actor_ID: actor,
        Change_Set_ID: changeSet.changeSetId, Change_Request_ID: changeSet.changeRequestId,
        Before_Images_Hash: journal.Before_Images_Hash,
        Affected_Records_JSON: JSON.stringify(prepared.map(function (item) {
          return { domain: item.operation.domain, recordId: item.operation.recordId, action: item.operation.action };
        }))
      });
      prepared.forEach(function (item) {
        const operation = item.operation;
        const envelope = {
          Project_ID: changeSet.projectId, Record_Revision: operation.action === 'create' ? 1 : operation.expectedRevision + 1,
          Change_Set_ID: changeSet.changeSetId, Change_Request_ID: changeSet.changeRequestId, Updated_By: actor
        };
        const payload = Object.assign({}, operation.payload || {}, envelope);
        // Record the before-image before attempting the write: a Sheets write can
        // partially persist and then throw, so the attempted operation must also
        // be included in reverse-order compensation.
        applied.push(item);
        if (operation.action === 'create') item.after = adapter.createRecord(operation.domain, operation.recordId, payload);
        else if (operation.action === 'update') item.after = adapter.updateRecord(operation.domain, operation.recordId, payload);
        else adapter.deleteRecord(operation.domain, operation.recordId);
      });
      adapter.writeAudit({
        Project_ID: changeSet.projectId, Actor_ID: actor, Change_Set_ID: changeSet.changeSetId,
        Change_Request_ID: changeSet.changeRequestId,
        Affected_Records_JSON: JSON.stringify(prepared.map(function (item) {
          return { domain: item.operation.domain, recordId: item.operation.recordId, action: item.operation.action };
        }))
      });
      commitJournalWriteStarted = true;
      adapter.writeJournal(Object.assign({}, journal, { Status: 'Committed', Updated_At: getNowTimestamp_() }), journal);
      return { success: true, replayed: false, changeSetId: changeSet.changeSetId, affectedCount: applied.length };
    } catch (error) {
      if (commitJournalWriteStarted) {
        throw new Error('Change-set operations and audit were applied, but the commit journal write did not confirm. The journal may be Committed or remain Prepared; automatic rollback was not attempted. Administrator reconciliation is required before retry. Details: ' +
          String(error && error.message || error));
      }
      const rollbackErrors = [];
      if (error && error.rollbackFailed) rollbackErrors.push(String(error.message || error));
      for (let i = applied.length - 1; i >= 0; i--) {
        const item = applied[i], operation = item.operation;
        try {
          const expectedAfterImage = item.after || (error && error.expectedAfterImage) || null;
          if (operation.action === 'create') {
            adapter.deleteRecord(operation.domain, operation.recordId, changeSet.changeSetId, expectedAfterImage);
          } else {
            adapter.restoreRecord(operation.domain, operation.recordId, item.before,
              changeSet.changeSetId, operation.action, expectedAfterImage);
          }
        } catch (rollbackError) {
          rollbackErrors.push(String(rollbackError && rollbackError.message || rollbackError));
        }
      }
      let journalStatus = rollbackErrors.length ? 'Rollback_Failed' : 'Rolled_Back';
      try {
        const rollbackJournal = Object.assign({}, journal, {
          Status: journalStatus, Failure_Message: String(error && error.message || error),
          Rollback_Errors_JSON: JSON.stringify(rollbackErrors), Updated_At: getNowTimestamp_()
        });
        if (preparedJournalWriteSucceeded) {
          adapter.writeJournal(rollbackJournal, journal);
        } else {
          // The initial Prepared write itself may have persisted and thrown.
          // Reconcile only if the durable row is exactly the intended Prepared
          // image; preserve an unchanged prior row or absent journal otherwise.
          const observed = adapter.getTransaction(changeSet.changeSetId);
          if (observed && changeSetReconciliationSnapshotMatches_(observed, journal)) {
            adapter.writeJournal(rollbackJournal, journal);
          } else if (prior && observed && changeSetReconciliationSnapshotMatches_(observed, prior)) {
            // The failed insert/update did not persist; leave the prior journal intact.
          } else if (!observed && !prior) {
            // No durable journal row was created, so there is nothing to mark.
          } else {
            throw new Error('Initial Prepared journal write left an uncertain state; no journal overwrite was attempted.');
          }
        }
      } catch (journalError) {
        rollbackErrors.push('Unable to persist rollback result: ' + String(journalError && journalError.message || journalError));
        journalStatus = 'Rollback_Failed';
      }
      if (rollbackErrors.length) throw new Error('Change-set application failed and rollback is incomplete: ' + rollbackErrors.join('; '));
      throw new Error('Change-set application failed; all applied operations were rolled back: ' + String(error && error.message || error));
    }
  });
}

/**
 * Strict comparison helpers used only by the Administrator reconciliation
 * path. Empty spreadsheet cells and null are equivalent; numeric sheet values
 * may be represented as either numbers or numeric strings.
 */
function changeSetReconciliationValueEqual_(left, right) {
  if (left === null || typeof left === 'undefined' || left === '') {
    return right === null || typeof right === 'undefined' || right === '';
  }
  if (right === null || typeof right === 'undefined' || right === '') return false;
  if (typeof left === 'boolean' || typeof right === 'boolean') return String(left) === String(right);
  const leftNumber = Number(left), rightNumber = Number(right);
  if (String(left).trim() !== '' && String(right).trim() !== '' &&
      Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) return leftNumber === rightNumber;
  return String(left) === String(right);
}

function changeSetReconciliationSnapshotMatches_(current, snapshot) {
  if (!current || typeof current !== 'object' || Array.isArray(current) ||
      !snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false;
  const keys = Object.keys(snapshot).filter(function (key) { return key !== '_rowIndex'; });
  for (let i = 0; i < keys.length; i++) {
    if (!changeSetReconciliationValueEqual_(current[keys[i]], snapshot[keys[i]])) return false;
  }
  const snapshotKeys = {};
  keys.forEach(function (key) { snapshotKeys[key] = true; });
  const currentKeys = Object.keys(current).filter(function (key) { return key !== '_rowIndex'; });
  for (let i = 0; i < currentKeys.length; i++) {
    const key = currentKeys[i];
    if (!snapshotKeys[key] && current[key] !== '' && current[key] !== null && typeof current[key] !== 'undefined') return false;
  }
  return true;
}

function changeSetReconciliationAuditExists_(journal, operations) {
  // Require at least one complete apply envelope; repeated exact events can represent
  // separate attempts after a fully compensated retry. Any malformed/conflicting row blocks.
  invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
  const rows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  const expectedAffected = operations.map(function (item) { return { domain: item.operation.domain, recordId: item.operation.recordId, action: item.operation.action }; });
  const candidates = rows.filter(function (row) { return String(row.Action || '') === 'CHANGE_SET_APPLY_ATTEMPT' && String(row.Module_Name || '') === 'Change_Management' && String(row.Record_ID || '') === String(journal.Change_Set_ID || ''); });
  if (!candidates.length) return false;
  const exact = candidates.every(function (row) {
    let event, affected;
    try { event = JSON.parse(String(row.Updated_Value || '')); } catch (_) { return false; }
    if (!event || String(row.User_Email || '').trim().toLowerCase() !== String(journal.Actor_ID || '').trim().toLowerCase() || String(event.Project_ID || '') !== String(journal.Project_ID || '') || String(event.Change_Set_ID || '') !== String(journal.Change_Set_ID || '') || String(event.Change_Request_ID || '') !== String(journal.Change_Request_ID || '') || String(event.Actor_ID || '').trim().toLowerCase() !== String(journal.Actor_ID || '').trim().toLowerCase()) return false;
    try { affected = JSON.parse(String(event.Affected_Records_JSON || '')); } catch (_) { return false; }
    return Array.isArray(affected) && changeSetCanonicalJson_(affected) === changeSetCanonicalJson_(expectedAffected);
  });
  if (!exact) throw new Error('A conflicting or malformed Change Set apply audit exists; Administrator review is required.');
  return true;
}
function changeSetReconciliationPreparedAuditExists_(journal, prepared) {
  // Every Prepared attestation for this ID must be exact. Multiple identical rows
  // can represent fully compensated retries; conflicting history is never ignored.
  invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
  const rows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  const expectedAffected = prepared.map(function (item) { return { domain: item.operation.domain, recordId: item.operation.recordId, action: item.operation.action }; });
  const candidates = rows.filter(function (row) { return String(row.Action || '') === 'CHANGE_SET_PREPARED' && String(row.Module_Name || '') === 'Change_Management' && String(row.Record_ID || '') === String(journal.Change_Set_ID || ''); });
  if (!candidates.length) return false;
  const exact = candidates.every(function (row) {
    let event, affected;
    try { event = JSON.parse(String(row.Updated_Value || '')); } catch (_) { return false; }
    if (!event || String(row.User_Email || '').trim().toLowerCase() !== String(journal.Actor_ID || '').trim().toLowerCase() || String(event.Project_ID || '') !== String(journal.Project_ID || '') || String(event.Change_Set_ID || '') !== String(journal.Change_Set_ID || '') || String(event.Change_Request_ID || '') !== String(journal.Change_Request_ID || '') || String(event.Actor_ID || '').trim().toLowerCase() !== String(journal.Actor_ID || '').trim().toLowerCase() || String(event.Before_Images_Hash || '') !== String(journal.Before_Images_Hash || '')) return false;
    try { affected = JSON.parse(String(event.Affected_Records_JSON || '')); } catch (_) { return false; }
    return Array.isArray(affected) && changeSetCanonicalJson_(affected) === changeSetCanonicalJson_(expectedAffected);
  });
  if (!exact) throw new Error('A conflicting or malformed Change Set Prepared audit exists; Administrator review is required.');
  return true;
}
function changeSetReconciliationDecisionAuditExists_(expected) {
  // A Sheets append can persist an audit row and still throw before the journal
  // write begins. Force a fresh read so a retry reuses that exact decision audit.
  invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
  const rows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  const candidates = rows.filter(function (row) {
    return String(row.Action || '') === 'CHANGE_SET_RECONCILIATION' &&
      String(row.Module_Name || '') === 'Change_Management' &&
      String(row.Record_ID || '') === String(expected.Change_Set_ID || '');
  });
  if (!candidates.length) return false;
  // Every candidate for this Change_Set_ID must be parseable and match the
  // complete decision envelope. Malformed or cross-project rows are conflicts,
  // not entries that can be ignored during reconciliation.
  const exact = candidates.every(function (row) {
    let event;
    try { event = JSON.parse(String(row.Updated_Value || '')); } catch (_) { return false; }
    return event &&
      String(row.User_Email || '').trim().toLowerCase() === String(expected.Actor_ID || '').trim().toLowerCase() &&
      String(event.Project_ID || '') === String(expected.Project_ID || '') &&
      String(event.Change_Set_ID || '') === String(expected.Change_Set_ID || '') &&
      String(event.Change_Request_ID || '') === String(expected.Change_Request_ID || '') &&
      String(event.Actor_ID || '').trim().toLowerCase() === String(expected.Actor_ID || '').trim().toLowerCase() &&
      String(event.Prior_Status || '') === String(expected.Prior_Status || '') &&
      String(event.Disposition || '') === String(expected.Disposition || '') &&
      String(event.Evidence_Hash || '') === String(expected.Evidence_Hash || '') &&
      Number(event.Affected_Operation_Count) === Number(expected.Affected_Operation_Count);
  });
  if (!exact) {
    throw new Error('A conflicting reconciliation audit decision already exists for this Change Set; Administrator review is required.');
  }
  if (candidates.length !== 1) {
    throw new Error('Duplicate matching reconciliation audit decisions exist for this Change Set; Administrator review is required.');
  }
  return true;
}
function changeSetReconciliationJournalMatches_(row, expected) {
  if (!row || !expected) return false;
  return Object.keys(expected).every(function (field) {
    return String(row[field] == null ? '' : row[field]) === String(expected[field] == null ? '' : expected[field]);
  });
}

function changeSetReconciliationVerifyOperations_(journal, prepared, disposition) {
  if (!Array.isArray(prepared) || !prepared.length || prepared.length > 100) {
    throw new Error('Change Set journal operation evidence is missing or invalid.');
  }
  const seenOperations = {};
  prepared.forEach(function (item, index) {
    if (!item || typeof item !== 'object' || !item.operation || typeof item.operation !== 'object') {
      throw new Error('Change Set journal operation evidence is malformed at index ' + index + '.');
    }
    const operation = item.operation;
    const cfg = changeSetDomainConfig_(operation.domain);
    const operationKey = String(operation.domain || '') + ':' + String(operation.recordId || '');
    if (!cfg || !String(operation.recordId || '').trim() ||
        ['create', 'update', 'delete'].indexOf(String(operation.action || '')) === -1 ||
        seenOperations[operationKey]) {
      throw new Error('Change Set journal contains an unsupported or duplicate operation at index ' + index + '.');
    }
    seenOperations[operationKey] = true;
    if ((operation.action === 'create' && item.before != null) ||
        (operation.action !== 'create' && (!item.before || typeof item.before !== 'object' || Array.isArray(item.before)))) {
      throw new Error('Change Set journal before-image shape is invalid at index ' + index + '.');
    }
    if (operation.action !== 'create') {
      const beforeId = String(item.before[cfg.id] || '').trim();
      const beforeProjectId = String(item.before.Project_ID || '').trim();
      const beforeDomainOwner = String(item.before[cfg.project] || '').trim();
      if (beforeId !== String(operation.recordId).trim() ||
          beforeProjectId !== String(journal.Project_ID || '').trim() ||
          beforeDomainOwner !== String(journal.Project_ID || '').trim()) {
        throw new Error('Change Set journal before-image identity or project ownership is inconsistent at index ' + index + '.');
      }
    }
    if (operation.action === 'update' &&
        (!Number.isInteger(Number(operation.expectedRevision)) || Number(operation.expectedRevision) < 1 ||
         !operation.payload || typeof operation.payload !== 'object' || Array.isArray(operation.payload))) {
      throw new Error('Change Set journal update evidence is invalid at index ' + index + '.');
    }
    if (operation.action === 'create' && disposition === 'CONFIRM_ROLLED_BACK') {
      if (changeSetDomainRecord_(operation.domain, operation.recordId, journal.Project_ID)) {
        throw new Error('Rollback verification failed: created record still exists (' + operation.recordId + ').');
      }
      return;
    }
    const current = changeSetDomainRecord_(operation.domain, operation.recordId, journal.Project_ID);
    if (disposition === 'CONFIRM_COMMITTED') {
      if (operation.action === 'delete') {
        if (current) throw new Error('Commit verification failed: deleted record still exists (' + operation.recordId + ').');
        changeSetValidateDeleteSafety_(operation.domain, operation.recordId, journal.Project_ID, {}, null);
        return;
      }
      if (!current) throw new Error('Commit verification failed: created or updated record is missing (' + operation.recordId + ').');
      const expectedRevision = operation.action === 'create' ? 1 : Number(operation.expectedRevision) + 1;
      if (String(current.Project_ID || '') !== String(journal.Project_ID || '') ||
          Number(current.Record_Revision) !== expectedRevision ||
          String(current.Change_Set_ID || '') !== String(journal.Change_Set_ID || '') ||
          String(current.Change_Request_ID || '') !== String(journal.Change_Request_ID || '') ||
          String(current.Updated_By || '').trim().toLowerCase() !== String(journal.Actor_ID || '').trim().toLowerCase()) {
        throw new Error('Commit verification failed: record transaction provenance or revision does not match (' + operation.recordId + ').');
      }
      // Reconstruct the complete committed row from its immutable before-image
      // plus the approved patch and transaction-owned envelope. This prevents an
      // unrelated field edit from being silently accepted during reconciliation.
      const expectedAfterImage = Object.assign({}, item.before, operation.payload || {});
      expectedAfterImage[cfg.id] = operation.recordId;
      expectedAfterImage[cfg.project] = journal.Project_ID;
      expectedAfterImage.Record_Revision = expectedRevision;
      expectedAfterImage.Change_Set_ID = journal.Change_Set_ID;
      expectedAfterImage.Change_Request_ID = journal.Change_Request_ID;
      expectedAfterImage.Updated_By = journal.Actor_ID;
      // Updated_At is generated inside the write adapter and is not separately
      // persisted in the Prepared journal; require it to exist, then bind it to
      // the observed value while comparing every other before/after field.
      if (!String(current.Updated_At || '').trim()) {
        throw new Error('Commit verification failed: transaction Updated_At metadata is missing (' + operation.recordId + ').');
      }
      expectedAfterImage.Updated_At = current.Updated_At;
      if (!changeSetReconciliationSnapshotMatches_(current, expectedAfterImage)) {
        throw new Error('Commit verification failed: full after-image differs from the approved operation or captured before-image (' + operation.recordId + ').');
      }
      changeSetValidateProjectReferences_(operation.domain, journal.Project_ID, current);
      return;
    }
    if (operation.action === 'create') {
      if (current) throw new Error('Rollback verification failed: created record still exists (' + operation.recordId + ').');
      return;
    }
    if (!item.before || !current ||
        !changeSetReconciliationSnapshotMatches_(current, item.before)) {
      throw new Error('Rollback verification failed: before-image is not fully restored (' + operation.recordId + ').');
    }
    changeSetValidateProjectReferences_(operation.domain, journal.Project_ID, current);
  });
  if (disposition === 'CONFIRM_COMMITTED' && !changeSetReconciliationAuditExists_(journal, prepared)) {
    throw new Error('Commit verification failed: matching Change Set apply audit evidence is missing or inconsistent.');
  }
  return true;
}

/**
 * Resolve only a Prepared or Rollback_Failed journal after a trusted
 * Administrator independently verifies every business record. This endpoint
 * never applies, restores, or deletes business records.
 */
function apiReconcileChangeSetJournal(projectId, changeSetId, expectedStatus, expectedFingerprint, disposition, evidence) {
  const pid = changeSetText_(projectId, 'projectId');
  const id = changeSetText_(changeSetId, 'changeSetId');
  const priorStatusExpected = changeSetText_(expectedStatus, 'expectedStatus');
  const fingerprintExpected = changeSetText_(expectedFingerprint, 'expectedFingerprint');
  const outcome = changeSetText_(disposition, 'disposition').toUpperCase();
  const reviewNote = changeSetText_(evidence, 'evidence');
  if (reviewNote.length < 20 || reviewNote.length > 2000) throw new Error('Administrator reconciliation evidence must contain 20 to 2,000 characters.');
  if (['CONFIRM_COMMITTED', 'CONFIRM_ROLLED_BACK'].indexOf(outcome) === -1) {
    throw new Error('Only CONFIRM_COMMITTED or CONFIRM_ROLLED_BACK are valid reconciliation dispositions.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (typeof AUTH_CONTEXT_CACHE_ !== 'undefined') AUTH_CONTEXT_CACHE_ = null;
    const ctx = assertPermission_('Approvals', 'approve', pid);
    if (!ctx || ctx.isAdmin !== true) throw new Error('Only a trusted Administrator may reconcile a Change Set journal.');
    const actor = String(ctx.email || '').trim().toLowerCase();
    if (!actor) throw new Error('A verified Administrator identity is required.');
    const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (!project || isTruthySheetFlag_(project.Is_Archived) ||
        String(project.Project_Status || '').trim().toLowerCase() === 'archived') {
      throw new Error('Project not found or archived.');
    }
    changeSetAssertJournalSchema_();
    const journalRows = getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || [];
    const matches = journalRows.filter(function (row) {
      return String(row.Change_Set_ID || '').trim() === id;
    });
    if (matches.length !== 1) throw new Error('Change Set journal must contain exactly one matching row; duplicate or missing rows require separate controlled repair.');
    const journal = matches[0];
    const requestTransactions = journalRows.filter(function (row) {
      return String(row.Project_ID || '').trim() === pid &&
        String(row.Change_Request_ID || '').trim() === String(journal.Change_Request_ID || '').trim();
    });
    if (requestTransactions.length !== 1 || String(requestTransactions[0].Change_Set_ID || '').trim() !== id) {
      throw new Error('Change Request is bound to multiple or conflicting Change Set journal rows; Administrator reconciliation is blocked.');
    }
    if (String(journal.Project_ID || '').trim() !== pid ||
        !String(journal.Change_Request_ID || '').trim() ||
        !String(journal.Actor_ID || '').trim() ||
        String(journal.Request_Fingerprint || '') !== fingerprintExpected) {
      throw new Error('Change Set journal identity or request fingerprint does not match the Administrator review.');
    }
    const evidenceHash = changeSetFingerprint_({
      schema: 'pms-vry.change-set-reconciliation', projectId: pid, changeSetId: id,
      disposition: outcome, evidence: reviewNote
    });
    const expectedFinalStatus = outcome === 'CONFIRM_COMMITTED' ? 'Committed' : 'Rolled_Back';
    const currentStatus = String(journal.Status || '').trim();
    const isAlreadyReconciled = currentStatus === expectedFinalStatus &&
      String(journal.Reconciliation_Outcome || '') === outcome &&
      String(journal.Reconciliation_Evidence_Hash || '') === evidenceHash &&
      String(journal.Reconciled_By || '').trim().toLowerCase() === actor;
    if (!isAlreadyReconciled && (currentStatus !== priorStatusExpected ||
        ['Prepared', 'Rollback_Failed'].indexOf(currentStatus) === -1)) {
      throw new Error('Change Set journal status changed or is not eligible for reconciliation; refresh the review and do not overwrite it.');
    }
    if (isAlreadyReconciled &&
        [String(journal.Reconciliation_Previous_Status || ''), expectedFinalStatus].indexOf(priorStatusExpected) === -1) {
      throw new Error('Idempotent reconciliation retry does not match the recorded prior status.');
    }
    const request = changeSetFindUniqueRecord_(DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', journal.Change_Request_ID, 'Change Request');
    if (!request || String(request.Project_ID || '').trim() !== pid || String(request.Status || '') !== 'Approved') {
      throw new Error('The journal Change Request is missing, foreign-owned, or no longer approved.');
    }
    const approvals = changeSetGetProjectApprovals_(journal.Change_Request_ID, pid);
    const approvalSummary = governanceApprovalSummary_(approvals);
    if (!approvalSummary || approvalSummary.complete !== true || approvalSummary.rejected === true) {
      throw new Error('The Change Request approval evidence is incomplete or rejected.');
    }
    const baselinePairs = [
      [request.Source_Baseline_ID, request.Source_Baseline_Revision],
      [request.Approved_Baseline_ID, request.Approved_Baseline_Revision]
    ];
    baselinePairs.forEach(function (pair) {
      const baseline = changeSetFindUniqueRecord_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', pair[0], 'Baseline');
      if (!baseline || String(baseline.Project_ID || '').trim() !== pid ||
          Number(baseline.Revision_Number) !== Number(pair[1]) ||
          !String(baseline.Approved_By || '').trim() || !String(baseline.Approved_Date || '').trim()) {
        throw new Error('Change Request baseline provenance is missing, foreign-owned, or no longer verifiably approved.');
      }
      assertChangeApprovalBaselineSnapshot_(baseline);
    });
    let prepared;
    try { prepared = JSON.parse(String(journal.Operations_JSON || '')); } catch (_) {}
    if (!Array.isArray(prepared)) throw new Error('Change Set journal Operations_JSON is malformed; no disposition change was made.');
    if (!String(journal.Before_Images_Hash || '') ||
        changeSetFingerprint_(prepared) !== String(journal.Before_Images_Hash) ||
        !changeSetReconciliationPreparedAuditExists_(journal, prepared)) {
      throw new Error('Change Set before-image attestation is missing or inconsistent; automatic reconciliation is blocked.');
    }
    const reconstructedChangeSet = {
      schema: 'pms-vry.change-set', schemaVersion: 1,
      changeSetId: id, projectId: pid, changeRequestId: String(journal.Change_Request_ID || ''),
      sourceBaselineId: String(request.Source_Baseline_ID || ''),
      sourceBaselineRevision: Number(request.Source_Baseline_Revision),
      targetBaselineId: String(request.Approved_Baseline_ID || ''),
      targetBaselineRevision: Number(request.Approved_Baseline_Revision),
      operations: prepared.map(function (item) { return item && item.operation; })
    };
    if (changeSetFingerprint_(reconstructedChangeSet) !== fingerprintExpected) {
      throw new Error('Change Set journal operation evidence does not match its immutable request fingerprint.');
    }
    changeSetReconciliationVerifyOperations_(journal, prepared, outcome);
    const auditEvent = {
      Change_Set_ID: id, Project_ID: pid, Change_Request_ID: journal.Change_Request_ID,
      Actor_ID: actor, Prior_Status: isAlreadyReconciled ? String(journal.Reconciliation_Previous_Status || '') : currentStatus,
      Disposition: outcome, Evidence_Hash: evidenceHash,
      Affected_Operation_Count: prepared.length
    };
    if (isAlreadyReconciled) {
      if (!changeSetReconciliationDecisionAuditExists_(auditEvent)) {
        throw new Error('Reconciliation journal is final but its matching decision audit is missing; controlled Administrator review is required.');
      }
      return { success: true, reconciled: true, idempotent: true, changeSetId: id, status: expectedFinalStatus };
    }
    const now = getNowTimestamp_();
    if (!changeSetReconciliationDecisionAuditExists_(auditEvent)) {
      writeAuditLog_(ctx, 'CHANGE_SET_RECONCILIATION', 'Change_Management', id, {
        Status: currentStatus, Request_Fingerprint: fingerprintExpected
      }, auditEvent, 'Trusted Administrator reconciled journal after independent record verification; evidence hash: ' + evidenceHash);
      // Do not advance the journal on an unconfirmed audit append. A retry can
      // reuse the exact durable decision event without duplicating history.
      if (!changeSetReconciliationDecisionAuditExists_(auditEvent)) {
        throw new Error('Administrator reconciliation audit append readback is missing; journal status was not changed.');
      }
    }
    const update = {
      Status: expectedFinalStatus,
      Failure_Message: outcome === 'CONFIRM_ROLLED_BACK' ? ('Administrator-confirmed rollback. Evidence hash: ' + evidenceHash) : '',
      Rollback_Errors_JSON: '[]',
      Reconciliation_Outcome: outcome,
      Reconciliation_Evidence_Hash: evidenceHash,
      Reconciliation_Previous_Status: currentStatus,
      Reconciled_By: actor,
      Reconciled_At: now,
      Updated_At: now
    };
    const expectedJournalAfterImage = Object.assign({}, journal, update);
    try {
      updateRecordById_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL, 'Change_Set_ID', id, update);
    } catch (writeError) {
      invalidateTableCache_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL);
      const reread = (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
        return String(row.Change_Set_ID || '').trim() === id;
      });
      if (reread.length === 1 && changeSetReconciliationSnapshotMatches_(reread[0], expectedJournalAfterImage)) {
        return { success: true, reconciled: true, idempotent: true, changeSetId: id, status: expectedFinalStatus };
      }
      throw new Error('Administrator reconciliation journal write is uncertain; do not retry business operations. Re-read the journal and audit record. Details: ' +
        String(writeError && writeError.message || writeError));
    }
    invalidateTableCache_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL);
    const verified = (getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL) || []).filter(function (row) {
      return String(row.Change_Set_ID || '').trim() === id;
    });
    if (verified.length !== 1 || !changeSetReconciliationSnapshotMatches_(verified[0], expectedJournalAfterImage)) {
      throw new Error('Administrator reconciliation write could not be independently confirmed; keep the transaction blocked and inspect the journal.');
    }
    return { success: true, reconciled: true, idempotent: false, changeSetId: id, status: expectedFinalStatus };
  } finally {
    lock.releaseLock();
  }
}

