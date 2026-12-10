/**
 * Phase 3 — governed Earned Value Management operational APIs.
 *
 * All mutations are serialized with the Apps Script lock, project-scoped,
 * permission-checked, audited, and use separate submit/approve transitions.
 * This file is source-only until deployed with the matching database migration.
 */

function evmRequireProject_(projectId, action) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const ctx = assertPermission_('Financials', action, pid);
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || isTruthySheetFlag_(project.Is_Archived) || String(project.Project_Status || '').trim().toLowerCase() === 'archived') throw new Error('Project not found or archived.');
  return { projectId: pid, context: ctx };
}

function evmRequireActor_(ctx) {
  const email = String((ctx && ctx.email) || '').trim().toLowerCase();
  if (!email) throw new Error('A verified authenticated actor email is required for EVM approval and audit.');
  return email;
}

function evmDate_(value, field) {
  const raw = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(field + ' must use YYYY-MM-DD.');
  const parsed = new Date(raw + 'T00:00:00Z');
  if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) throw new Error(field + ' must be a valid calendar date.');
  return raw;
}

function evmMoney_(value, field) {
  if (value === '' || value === null || value === undefined) throw new Error(field + ' is required.');
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new Error(field + ' must be a finite non-negative amount.');
  return amount;
}

function evmCurrency_(value) {
  const currency = String(value || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency_Code must be a three-letter ISO currency code.');
  return currency;
}

function evmEvidenceDocuments_(value, required) {
  let docs = value;
  if (typeof docs === 'string') {
    try { docs = JSON.parse(docs); } catch (e) { throw new Error('Evidence_Document_IDs must be a JSON array.'); }
  }
  if (docs === undefined || docs === null || docs === '') docs = [];
  if (!Array.isArray(docs)) throw new Error('Evidence_Document_IDs must be an array.');
  const normalized = Array.from(new Set(docs.map(function (id) { return String(id || '').trim(); }).filter(Boolean)));
  if (required && !normalized.length) throw new Error('At least one supporting evidence document is required.');
  return normalized;
}

function evmApprovedDocuments_(projectId, value, required, label) {
  const ids = evmEvidenceDocuments_(value, required);
  return assertGovernanceDocumentEvidence_(projectId, ids, label || 'EVM evidence', required === true);
}

function evmValidateQualityAcceptance_(projectId, acceptanceId, activityId, wbsId, subActivityId, taskId) {
  const id = String(acceptanceId || '').trim();
  if (!id) return null;
  const acceptance = evmFindOwnedRecord_(DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Acceptance_ID', id, projectId, 'Quality acceptance');
  if (String(acceptance.Status || '') !== 'Accepted') throw new Error('Earned Value source acceptance must have Accepted status.');
  evmValidateEvidenceReferences_(projectId, acceptance.Activity_ID, acceptance.WBS_ID,
    acceptance.Sub_Activity_ID, acceptance.Task_ID);
  if (activityId && String(acceptance.Activity_ID || '') !== String(activityId)) throw new Error('Earned Value Activity_ID must match the source quality acceptance.');
  if (wbsId && String(acceptance.WBS_ID || '') !== String(wbsId)) throw new Error('Earned Value WBS_ID must match the source quality acceptance.');
  if (subActivityId && String(acceptance.Sub_Activity_ID || '') !== String(subActivityId)) throw new Error('Earned Value Sub_Activity_ID must match the source quality acceptance.');
  if (taskId && String(acceptance.Task_ID || '') !== String(taskId)) throw new Error('Earned Value Task_ID must match the source quality acceptance.');
  return acceptance;
}

function evmCanonicalJson_(value) {
  if (typeof value === 'undefined') return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return '[' + value.map(function (item) { return evmCanonicalJson_(item); }).join(',') + ']';
  }
  return '{' + Object.keys(value).filter(function (key) {
    return typeof value[key] !== 'undefined';
  }).sort().map(function (key) {
    return JSON.stringify(key) + ':' + evmCanonicalJson_(value[key]);
  }).join(',') + '}';
}

function evmBaselineFingerprint_(record) {
  const basis = {
    projectId: String(record.Project_ID || '').trim(),
    baselineRevision: Number(record.Baseline_Revision),
    currencyCode: String(record.Currency_Code || '').trim().toUpperCase(),
    budgetAtCompletion: Number(record.Budget_At_Completion),
    timePhasedPeriodsJson: String(record.Time_Phased_Periods_JSON || ''),
    sourceChangeRequestId: String(record.Source_Change_Request_ID || '').trim(),
    supersedesCostBaselineId: String(record.Supersedes_Cost_Baseline_ID || '').trim(),
    createdBy: String(record.Created_By || '').trim().toLowerCase(),
    createdAt: String(record.Created_At || '').trim()
  };
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, evmCanonicalJson_(basis), Utilities.Charset.UTF_8
  );
  return digest.map(function (byte) {
    return ('0' + (byte & 255).toString(16)).slice(-2);
  }).join('');
}

function evmAssertBaselineIntegrity_(record) {
  if (!record) throw new Error('Approved EVM cost baseline is required.');
  const stored = String(record.Definition_Hash || '').trim().toLowerCase();
  const actual = evmBaselineFingerprint_(record);
  if (!/^[a-f0-9]{64}$/.test(stored) || stored !== actual) {
    throw new Error('EVM cost baseline integrity check failed; immutable definition hash does not match.');
  }
  return record;
}

function evmGetLatestApprovedBaseline_(projectId) {
  const baselines = getTableRecords_(DB_CONFIG.TABS.EVM_COST_BASELINES).filter(function (r) {
    return String(r.Project_ID) === String(projectId) && String(r.Status) === 'Approved';
  }).sort(function (a, b) { return Number(a.Baseline_Revision) - Number(b.Baseline_Revision); });
  for (let i = 0; i < baselines.length; i++) {
    if (!Number.isInteger(Number(baselines[i].Baseline_Revision)) || Number(baselines[i].Baseline_Revision) !== i + 1) {
      throw new Error('Approved EVM cost-baseline revisions are missing, duplicated, or out of sequence.');
    }
  }
  const baseline = baselines.length ? baselines[baselines.length - 1] : null;
  if (baseline) evmAssertBaselineIntegrity_(baseline);
  return baseline;
}

function evmAssertUniqueLedgerIdentities_(rows, idColumn, label) {
  const seen = new Set();
  (rows || []).forEach(function (row) {
    const id = String(row && row[idColumn] || '').trim();
    if (!id || seen.has(id)) {
      throw new Error(String(label || 'EVM ledger') + ' contains a missing or duplicate ' + idColumn + ': ' + (id || '(blank)'));
    }
    seen.add(id);
  });
  return true;
}

function evmFindOwnedRecord_(tab, idField, id, projectId, label) {
  const matches = (getTableRecords_(tab) || []).filter(function (row) {
    return String(row[idField] || '').trim() === String(id || '').trim();
  });
  if (!matches.length) throw new Error(label + ' not found: ' + id);
  if (matches.length !== 1) throw new Error(label + ' ID is duplicated; the reference is ambiguous.');
  const record = matches[0];
  if (String(record.Project_ID || '').trim() !== String(projectId)) throw new Error(label + ' belongs to another project.');
  return record;
}

function evmAssertFinancialSourceLinks_(actualCostRows, projectId, baselineId, baselineRevision, label) {
  const pid = String(projectId || '').trim();
  const bid = String(baselineId || '').trim();
  const revision = Number(baselineRevision);
  const seen = new Set();
  const rows = Array.isArray(actualCostRows) ? actualCostRows : [];
  rows.forEach(function (row) {
    if (String(row.Approval_Status || '').trim() === 'Rejected') return;
    if (String(row.Project_ID || '').trim() !== pid ||
        String(row.Cost_Baseline_ID || '').trim() !== bid ||
        Number(row.Baseline_Revision) !== revision) {
      throw new Error((label || 'EVM Actual Cost ledger') + ' contains a record with inconsistent project or baseline ownership.');
    }
    const sourceId = String(row.Source_Financial_ID || '').trim();
    if (!sourceId) return;
    if (seen.has(sourceId)) {
      throw new Error((label || 'EVM Actual Cost ledger') + ' contains duplicate active Financial Monitoring source links: ' + sourceId);
    }
    seen.add(sourceId);
    const financial = evmFindOwnedRecord_(resolvePhase11TabName_('financials'), 'Financial_ID',
      sourceId, pid, 'Financial Monitoring item');
    const financialCategory = String(financial.Cost_Category || '').trim();
    const actualCategory = String(row.Cost_Category || '').trim();
    if (!financialCategory || actualCategory !== financialCategory) {
      throw new Error((label || 'EVM Actual Cost ledger') +
        ' contains a source Financial_ID whose current Cost_Category no longer matches its Actual Cost record: ' + sourceId);
    }
  });
  return true;
}

function evmValidateEvidenceReferences_(projectId, activityId, wbsId, subActivityId, taskId) {
  const pid = String(projectId || '').trim();
  const activity = String(activityId || '').trim();
  const subId = String(subActivityId || '').trim();
  const task = String(taskId || '').trim();
  const wbs = String(wbsId || '').trim();
  let executionMainWbsId = '';
  const targets = [activity, subId, task].filter(Boolean);
  if (targets.length > 1 && !(subId && activity && targets.length === 2) && !(task && activity && targets.length === 2)) {
    throw new Error('Earned Value evidence must identify one execution node and its optional Activity ancestry.');
  }
  if (activity) {
    const activityRow = evmFindOwnedRecord_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activity, pid, 'Earned Value Activity');
    if (isTruthySheetFlag_(activityRow.Is_Archived)) throw new Error('Earned Value cannot reference an archived Activity.');
    executionMainWbsId = String(activityRow.Main_WBS_ID || '').trim();
  }
  if (subId) {
    const sub = evmFindOwnedRecord_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', subId, pid, 'Earned Value Sub-Activity');
    if (isTruthySheetFlag_(sub.Is_Archived)) throw new Error('Earned Value cannot reference an archived Sub-Activity.');
    const subMainWbsId = String(sub.Main_WBS_ID || '').trim();
    if (executionMainWbsId && subMainWbsId && executionMainWbsId !== subMainWbsId) throw new Error('Earned Value Sub-Activity does not belong to the referenced Activity Main WBS.');
    executionMainWbsId = subMainWbsId || executionMainWbsId;
    const parentActivityId = String(sub.Activity_ID || '').trim();
    if (activity && parentActivityId !== activity) throw new Error('Earned Value Activity_ID must match the Sub-Activity ancestry.');
    if (parentActivityId) {
      const parentActivity = evmFindOwnedRecord_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', parentActivityId, pid, 'Earned Value Sub-Activity parent Activity');
      if (isTruthySheetFlag_(parentActivity.Is_Archived)) throw new Error('Earned Value cannot reference a Sub-Activity under an archived Activity.');
      if (String(sub.Main_WBS_ID || '').trim() !== String(parentActivity.Main_WBS_ID || '').trim()) {
        throw new Error('Earned Value Sub-Activity has inconsistent Main WBS ancestry.');
      }
    }
  }
  if (task) {
    const taskRow = evmFindOwnedRecord_(DB_CONFIG.TABS.TASKS, 'Task_ID', task, pid, 'Earned Value Task');
    if (isTruthySheetFlag_(taskRow.Is_Archived)) throw new Error('Earned Value cannot reference an archived Task.');
    const taskMainWbsId = String(taskRow.Main_WBS_ID || '').trim();
    if (executionMainWbsId && taskMainWbsId && executionMainWbsId !== taskMainWbsId) throw new Error('Earned Value Task does not belong to the referenced Activity Main WBS.');
    executionMainWbsId = taskMainWbsId || executionMainWbsId;
    const parentActivityId = String(taskRow.Activity_ID || '').trim();
    if (activity && parentActivityId !== activity) throw new Error('Earned Value Activity_ID must match the Task ancestry.');
    if (parentActivityId) {
      const parentActivity = evmFindOwnedRecord_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', parentActivityId, pid, 'Earned Value Task parent Activity');
      if (isTruthySheetFlag_(parentActivity.Is_Archived)) throw new Error('Earned Value cannot reference a Task under an archived Activity.');
    }
    if (typeof resolveExecutionParent_ === 'function') {
      const parentType = String(taskRow.Parent_Type || '').trim().toUpperCase() ||
        (String(taskRow.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
         parentActivityId ? 'ACTIVITY' : 'MAIN_WBS');
      const parentId = String(taskRow.Parent_ID || '').trim() ||
        (parentType === 'SUB_ACTIVITY' ? String(taskRow.Sub_Activity_ID || '').trim() :
         parentType === 'ACTIVITY' ? parentActivityId : String(taskRow.Main_WBS_ID || '').trim());
      const ancestry = resolveExecutionParent_(parentType, parentId, pid);
      if (String(taskRow.Main_WBS_ID || '').trim() !== String(ancestry.Main_WBS_ID || '').trim() ||
          String(taskRow.Activity_ID || '').trim() !== String(ancestry.Activity_ID || '').trim() ||
          String(taskRow.Sub_Activity_ID || '').trim() !== String(ancestry.Sub_Activity_ID || '').trim()) {
        throw new Error('Earned Value Task has inconsistent execution hierarchy ancestry.');
      }
    }
  }
  if (executionMainWbsId) {
    const executionMain = evmFindOwnedRecord_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID',
      executionMainWbsId, pid, 'Earned Value execution Main WBS');
    if (String(executionMain.Is_Archived || '').trim().toUpperCase() === 'TRUE' ||
        ['YES', '1'].indexOf(String(executionMain.Is_Archived || '').trim().toUpperCase()) !== -1) {
      throw new Error('Earned Value cannot reference an archived execution Main WBS.');
    }
  }
  if (wbs) {
    const main = evmFindOwnedRecord_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID',
      wbs, pid, 'Earned Value Main WBS');
    if (String(main.Is_Archived || '').trim().toUpperCase() === 'TRUE' ||
        ['YES', '1'].indexOf(String(main.Is_Archived || '').trim().toUpperCase()) !== -1) {
      throw new Error('Earned Value cannot reference an archived Main WBS.');
    }
    if (executionMainWbsId && executionMainWbsId !== wbs) {
      throw new Error('Earned Value WBS_ID must match the execution node Main WBS ancestry.');
    }
  }
  return true;
}

function evmAssertPeriodOpenForReview_(projectId, baseline, controlPeriod, label) {
  const pid = String(projectId || '').trim();
  const baselineId = String(baseline && baseline.Cost_Baseline_ID || '').trim();
  const revision = Number(baseline && baseline.Baseline_Revision);
  const period = String(controlPeriod || '').trim();
  if (!pid || !baselineId || !Number.isInteger(revision) || !period) {
    throw new Error((label || 'EVM evidence') + ' cannot be reviewed without a valid project, baseline revision, and control period.');
  }
  const approvedControls = (getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS) || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === pid &&
      String(row.Cost_Baseline_ID || '').trim() === baselineId &&
      Number(row.Baseline_Revision) === revision &&
      String(row.Control_Period || '').trim() === period &&
      String(row.Status || '').trim() === 'Approved';
  });
  if (approvedControls.length) {
    throw new Error((label || 'EVM evidence') + ' cannot be approved because its control period is already closed; use the controlled adjustment process.');
  }
  return true;
}

function evmWriteAudit_(ctx, action, id, previous, next, reason) {
  writeAuditLog_(ctx, action, 'EVM', id, previous || null, next || null, reason || '');
}

function evmPriorAuditIds_(action, recordId) {
  return (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
    return String(row.Action || '') === String(action) &&
      String(row.Module_Name || '') === 'EVM' &&
      String(row.Record_ID || '') === String(recordId);
  }).map(function (row) { return String(row.Audit_ID || '').trim(); });
}

function evmRemoveFailedAudit_(action, recordId, priorAuditIds) {
  if (!recordId || !Array.isArray(priorAuditIds)) return;
  invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
  const prior = {};
  priorAuditIds.forEach(function (id) { prior[String(id)] = true; });
  const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
    return String(row.Action || '') === String(action) &&
      String(row.Module_Name || '') === 'EVM' &&
      String(row.Record_ID || '') === String(recordId) &&
      !prior[String(row.Audit_ID || '').trim()];
  }).map(function (row) { return row.Audit_ID; });
  if (newIds.length) deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
}

function evmPersistNewRecordAndAuditUnderLock_(tabName, idColumn, prefix, padLength, record, ctx, action, description) {
  let id = '';
  let priorAuditIds = null;
  let auditAttempted = false;
  const sameCell = function (left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const a = normalize(left), b = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    return String(a == null ? '' : a) === String(b == null ? '' : b);
  };
  try {
    id = insertRecordWithGeneratedId_(tabName, idColumn, prefix, padLength, record);
    id = String(id || record[idColumn] || '').trim();
    if (!id) throw new Error('EVM create did not return its generated record identity.');
    const persisted = findRecordRowById_(tabName, idColumn, id);
    if (!persisted || String(persisted[idColumn] || '').trim() !== id) {
      throw new Error('EVM created record read-back is missing or has an unexpected identity.');
    }
    const mismatches = Object.keys(record || {}).filter(function (field) {
      return field !== '_rowIndex' && !sameCell(persisted[field], record[field], field);
    });
    if (mismatches.length) {
      throw new Error('EVM created record read-back did not match the intended after-image: ' + mismatches.join(', '));
    }
    priorAuditIds = evmPriorAuditIds_(action, id);
    auditAttempted = true;
    evmWriteAudit_(ctx, action, id, null, record, description);
    return id;
  } catch (error) {
    const rollbackErrors = [];
    const failedId = id || String(record && record[idColumn] || '').trim();
    function attempt(label, fn) { try { fn(); } catch (rollbackError) { rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError)); } }
    if (failedId) attempt('created EVM record', function () {
      const current = findRecordRowById_(tabName, idColumn, failedId);
      if (!current) return;
      if (String(current[idColumn] || '').trim() !== failedId) {
        throw new Error('Created EVM record identity changed; automatic deletion was refused.');
      }
      const mismatches = Object.keys(record || {}).filter(function (field) {
        return field !== '_rowIndex' && !sameCell(current[field], record[field], field);
      });
      if (mismatches.length) {
        throw new Error('Created EVM record changed outside the transaction after-image; automatic deletion was refused: ' + mismatches.join(', '));
      }
      deleteRecordsByIds_(tabName, idColumn, [failedId]);
      if (findRecordRowById_(tabName, idColumn, failedId)) {
        throw new Error('Created EVM record remains after compensating delete.');
      }
    });
    if (auditAttempted && priorAuditIds) attempt('failed EVM audit entry', function () {
      evmRemoveFailedAudit_(action, failedId, priorAuditIds);
    });
    if (rollbackErrors.length) {
      throw new Error('EVM record write failed and automatic rollback was incomplete. Original error: ' +
        String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  }
}

function evmPersistUpdateAndAuditUnderLock_(tabName, idColumn, recordId, existing, patch, ctx, action, description) {
  const snapshot = Object.assign({}, existing || {});
  delete snapshot._rowIndex;
  const intendedPatch = Object.assign({}, patch || {});
  const priorAuditIds = evmPriorAuditIds_(action, recordId);
  let auditAttempted = false;
  const sameCell = function (left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const a = normalize(left), b = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    return String(a == null ? '' : a) === String(b == null ? '' : b);
  };
  try {
    updateRecordById_(tabName, idColumn, recordId, intendedPatch);
    const persisted = findRecordRowById_(tabName, idColumn, recordId);
    if (!persisted || String(persisted[idColumn] || '').trim() !== String(recordId || '').trim()) {
      throw new Error('EVM updated record read-back is missing or has an unexpected identity.');
    }
    const mismatches = Object.keys(intendedPatch).filter(function (field) {
      return !sameCell(persisted[field], intendedPatch[field], field);
    });
    if (mismatches.length) {
      throw new Error('EVM updated record read-back did not match the intended after-image: ' + mismatches.join(', '));
    }
    auditAttempted = true;
    evmWriteAudit_(ctx, action, recordId, existing, Object.assign({}, existing, intendedPatch), description);
    return true;
  } catch (error) {
    const rollbackErrors = [];
    function attempt(label, fn) { try { fn(); } catch (rollbackError) {
      rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError));
    } }
    attempt('restored EVM record', function () {
      const current = findRecordRowById_(tabName, idColumn, recordId);
      if (!current) throw new Error('Target record is missing; automatic compensation was refused.');
      if (String(current[idColumn] || '').trim() !== String(recordId || '').trim()) {
        throw new Error('Target record identity changed; automatic compensation was refused.');
      }
      const restorePatch = {};
      Object.keys(intendedPatch).forEach(function (field) {
        const beforeValue = snapshot[field];
        const expectedValue = intendedPatch[field];
        const currentValue = current[field];
        if (sameCell(currentValue, beforeValue, field)) return;
        if (!sameCell(currentValue, expectedValue, field)) {
          throw new Error('Field "' + field + '" changed outside the expected transaction after-image; automatic compensation was refused.');
        }
        restorePatch[field] = beforeValue;
      });
      if (Object.keys(restorePatch).length) {
        updateRecordById_(tabName, idColumn, recordId, restorePatch);
      }
      const restored = findRecordRowById_(tabName, idColumn, recordId);
      if (!restored || Object.keys(intendedPatch).some(function (field) {
        return !sameCell(restored[field], snapshot[field], field);
      })) {
        throw new Error('EVM restored record read-back did not match the captured before-image.');
      }
    });
    if (auditAttempted) attempt('failed EVM audit entry', function () {
      evmRemoveFailedAudit_(action, recordId, priorAuditIds);
    });
    if (rollbackErrors.length) {
      throw new Error('EVM record update failed and automatic rollback was incomplete. Original error: ' +
        String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  }
}

function evmNormalizePeriods_(periods, bac) {
  if (!Array.isArray(periods) || !periods.length) throw new Error('At least one time-phased baseline period is required.');
  const seen = {};
  let sum = 0;
  const normalized = periods.map(function (item) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Each time-phased period must be an object.');
    const controlPeriod = String(item.controlPeriod || '').trim();
    if (!controlPeriod || seen[controlPeriod]) throw new Error('Control periods must be present and unique.');
    seen[controlPeriod] = true;
    const startDate = evmDate_(item.startDate, 'period startDate');
    const endDate = evmDate_(item.endDate, 'period endDate');
    if (endDate < startDate) throw new Error('A baseline period end date cannot precede its start date.');
    const plannedValue = evmMoney_(item.plannedValue, 'period plannedValue');
    sum += plannedValue;
    return { controlPeriod: controlPeriod, startDate: startDate, endDate: endDate, plannedValue: plannedValue };
  }).sort(function (a, b) { return a.startDate.localeCompare(b.startDate); });
  for (let i = 1; i < normalized.length; i++) {
    if (normalized[i].startDate <= normalized[i - 1].endDate) throw new Error('Time-phased baseline periods must not overlap.');
  }
  if (Math.abs(sum - bac) > 0.01) throw new Error('The sum of time-phased planned values must equal BAC.');
  return normalized;
}

function evmAssertApprovedCostChangeRequest_(projectId, changeRequestId, currentBaselineId) {
  const id = String(changeRequestId || '').trim();
  if (!id) throw new Error('An approved cost-impacting change request is required for a revised cost baseline.');
  const change = evmFindOwnedRecord_(
    DB_CONFIG.TABS.CHANGE_REQUESTS, 'Change_Request_ID', id,
    projectId, 'Cost baseline change request'
  );
  if (String(change.Status || change.Request_Status || '') !== 'Approved') {
    throw new Error('A referenced cost baseline change request must already be approved.');
  }
  let impact;
  try { impact = JSON.parse(String(change.Impact_Assessment_JSON || '')); }
  catch (_) { throw new Error('Cost baseline change request impact assessment is invalid JSON.'); }
  if (!impact || typeof impact !== 'object' || Array.isArray(impact) ||
      !impact.cost || impact.cost.affected !== true ||
      !String(impact.cost.summary || '').trim()) {
    throw new Error('A cost baseline revision requires an approved change request with an explicit cost impact assessment.');
  }
  const priorApproved = (getTableRecords_(DB_CONFIG.TABS.EVM_COST_BASELINES) || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === String(projectId || '').trim() &&
      String(row.Source_Change_Request_ID || '').trim() === id &&
      String(row.Status || '') === 'Approved' &&
      String(row.Cost_Baseline_ID || '').trim() !== String(currentBaselineId || '').trim();
  });
  if (priorApproved.length) {
    throw new Error('An approved change request can authorize only one approved EVM cost-baseline revision; submit a new change request for another revision.');
  }
  return change;
}

function apiCreateEvmCostBaseline(projectId, payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'create');
    const actor = evmRequireActor_(auth.context);
    if (!payload || typeof payload !== 'object') throw new Error('Baseline payload is required.');
    const currency = evmCurrency_(payload.Currency_Code);
    const bac = evmMoney_(payload.Budget_At_Completion, 'Budget_At_Completion');
    if (bac <= 0) throw new Error('Budget_At_Completion must be greater than zero for EVM.');
    const periods = evmNormalizePeriods_(payload.Time_Phased_Periods, bac);
    const previous = evmGetLatestApprovedBaseline_(auth.projectId);
    const latestRevision = previous ? Number(previous.Baseline_Revision) : 0;
    if (previous && !String(payload.Source_Change_Request_ID || '').trim()) throw new Error('A revised baseline requires an approved change request.');
    const record = {
      Cost_Baseline_ID: '', Project_ID: auth.projectId, Baseline_Revision: latestRevision + 1,
      Status: 'Draft', Currency_Code: currency, Budget_At_Completion: bac,
      Time_Phased_Periods_JSON: JSON.stringify(periods),
      Source_Change_Request_ID: String(payload.Source_Change_Request_ID || '').trim(),
      Approved_By: '', Approved_At: '', Created_By: actor, Created_At: getNowTimestamp_(),
      Updated_At: getNowTimestamp_(), Supersedes_Cost_Baseline_ID: previous ? previous.Cost_Baseline_ID : '',
      Record_Revision: 1
    };
    record.Definition_Hash = evmBaselineFingerprint_(record);
    if (record.Source_Change_Request_ID) {
      evmAssertApprovedCostChangeRequest_(auth.projectId, record.Source_Change_Request_ID, '');
    }
    const id = evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_COST_BASELINES, 'Cost_Baseline_ID', 'EVM-CB', 5, record, auth.context, 'CREATE_EVM_COST_BASELINE', 'Created draft time-phased cost baseline');
    return { success: true, item: record };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiApproveEvmCostBaseline(projectId, baselineId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'approve');
    const actor = evmRequireActor_(auth.context);
    const record = evmFindOwnedRecord_(DB_CONFIG.TABS.EVM_COST_BASELINES, 'Cost_Baseline_ID', baselineId, auth.projectId, 'Cost baseline');
    if (String(record.Status) !== 'Draft') throw new Error('Only a Draft cost baseline can be approved.');
    evmAssertBaselineIntegrity_(record);
    if (String(record.Created_By || '').trim().toLowerCase() === actor) throw new Error('The baseline creator cannot approve their own baseline.');
    const parsed = JSON.parse(String(record.Time_Phased_Periods_JSON || '[]'));
    const approvedBac = evmMoney_(record.Budget_At_Completion, 'Budget_At_Completion');
    if (approvedBac <= 0) throw new Error('Budget_At_Completion must be greater than zero for EVM.');
    evmNormalizePeriods_(parsed, approvedBac);
    const previousApproved = evmGetLatestApprovedBaseline_(auth.projectId);
    if (previousApproved) {
      if (String(record.Supersedes_Cost_Baseline_ID || '') !== String(previousApproved.Cost_Baseline_ID)) {
        throw new Error('A new approved baseline revision must explicitly supersede the latest approved baseline.');
      }
      if (!String(record.Source_Change_Request_ID || '').trim()) throw new Error('A revised baseline requires an approved change request.');
      evmAssertApprovedCostChangeRequest_(auth.projectId, record.Source_Change_Request_ID, record.Cost_Baseline_ID);
      if (Number(record.Baseline_Revision) !== Number(previousApproved.Baseline_Revision) + 1) throw new Error('Baseline revision must increment exactly once.');
    } else if (Number(record.Baseline_Revision) !== 1) {
      throw new Error('The initial approved cost baseline must be revision 1.');
    }
    const patch = { Status: 'Approved', Approved_By: actor, Approved_At: getNowTimestamp_(), Updated_At: getNowTimestamp_(), Record_Revision: (Number(record.Record_Revision) || 0) + 1 };
    evmPersistUpdateAndAuditUnderLock_(DB_CONFIG.TABS.EVM_COST_BASELINES, 'Cost_Baseline_ID', baselineId, record, patch, auth.context, 'APPROVE_EVM_COST_BASELINE', 'Approved time-phased cost baseline');
    return { success: true, id: baselineId, status: 'Approved' };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCreateEvmEarnedValueEvidence(projectId, payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'create');
    const actor = evmRequireActor_(auth.context);
    if (!payload || typeof payload !== 'object') throw new Error('Earned Value evidence payload is required.');
    const baseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!baseline) throw new Error('An approved cost baseline is required before submitting Earned Value evidence.');
    const method = String(payload.Measurement_Method || '').trim();
    if (!method) throw new Error('Measurement_Method is required.');
    const evidenceDate = evmDate_(payload.Evidence_Date, 'Evidence_Date');
    const baselinePeriod = JSON.parse(String(baseline.Time_Phased_Periods_JSON || '[]')).find(function (p) { return String(p.controlPeriod) === String(payload.Control_Period || '').trim(); });
    if (!baselinePeriod || evidenceDate < String(baselinePeriod.startDate) || evidenceDate > String(baselinePeriod.endDate)) throw new Error('Earned Value evidence date must fall within its approved baseline control period.');
    const docs = evmApprovedDocuments_(auth.projectId, payload.Evidence_Document_IDs, true, 'Earned Value evidence');
    if (getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS).some(function (r) { return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) && String(r.Control_Period) === String(payload.Control_Period || '').trim() && String(r.Status) === 'Approved'; })) throw new Error('This EVM control period is closed; late Earned Value evidence must be handled through a controlled adjustment process.');
    const record = {
      EV_Evidence_ID: '', Project_ID: auth.projectId, Cost_Baseline_ID: baseline.Cost_Baseline_ID,
      Baseline_Revision: baseline.Baseline_Revision, Activity_ID: String(payload.Activity_ID || '').trim(),
      Sub_Activity_ID: String(payload.Sub_Activity_ID || '').trim(), Task_ID: String(payload.Task_ID || '').trim(),
      WBS_ID: String(payload.WBS_ID || '').trim(), Control_Period: String(payload.Control_Period || '').trim(),
      Evidence_Date: evidenceDate, Measurement_Method: method,
      Earned_Value_Amount: evmMoney_(payload.Earned_Value_Amount, 'Earned_Value_Amount'),
      Currency_Code: evmCurrency_(payload.Currency_Code), Source_Acceptance_ID: String(payload.Source_Acceptance_ID || '').trim(),
      Evidence_Document_IDs_JSON: JSON.stringify(docs), Approval_Status: 'Submitted',
      Submitted_By: actor, Submitted_At: getNowTimestamp_(), Approved_By: '', Approved_At: '', Record_Revision: 1
    };
    if (!record.Control_Period) throw new Error('Control_Period is required.');
    if (record.Currency_Code !== String(baseline.Currency_Code).toUpperCase()) throw new Error('Evidence currency must match the approved baseline.');
    if (!record.Activity_ID && !record.Sub_Activity_ID && !record.Task_ID && !record.WBS_ID && !record.Source_Acceptance_ID) throw new Error('EV evidence must reference an execution node, WBS, or accepted deliverable.');
    evmValidateEvidenceReferences_(auth.projectId, record.Activity_ID, record.WBS_ID, record.Sub_Activity_ID, record.Task_ID);
    if (record.Source_Acceptance_ID) {
      evmValidateQualityAcceptance_(auth.projectId, record.Source_Acceptance_ID, record.Activity_ID, record.WBS_ID, record.Sub_Activity_ID, record.Task_ID);
      const priorEvidence = getTableRecords_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE).find(function (r) {
        return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
          Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision) &&
          String(r.Source_Acceptance_ID || '') === record.Source_Acceptance_ID && String(r.Approval_Status) !== 'Rejected';
      });
      if (priorEvidence) throw new Error('This accepted quality deliverable is already linked to Earned Value evidence for the current baseline revision.');
    }
    const id = evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'EV_Evidence_ID', 'EVM-EV', 5, record, auth.context, 'SUBMIT_EVM_EARNED_VALUE_EVIDENCE', 'Submitted objective Earned Value evidence');
    return { success: true, item: record };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiReviewEvmEarnedValueEvidence(projectId, evidenceId, decision, reason) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'approve');
    const actor = evmRequireActor_(auth.context);
    const record = evmFindOwnedRecord_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'EV_Evidence_ID', evidenceId, auth.projectId, 'Earned Value evidence');
    if (String(record.Approval_Status) !== 'Submitted') throw new Error('Only Submitted Earned Value evidence can be reviewed.');
    if (String(record.Submitted_By || '').trim().toLowerCase() === actor) throw new Error('The evidence submitter cannot approve their own evidence.');
    const currentBaseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!currentBaseline || String(record.Cost_Baseline_ID) !== String(currentBaseline.Cost_Baseline_ID) ||
        Number(record.Baseline_Revision) !== Number(currentBaseline.Baseline_Revision)) {
      throw new Error('Earned Value evidence must be reviewed against the current approved cost-baseline revision.');
    }

    // A submitted record cannot be approved after its independently reconciled period closes.
    evmAssertPeriodOpenForReview_(auth.projectId, currentBaseline, record.Control_Period, 'Earned Value evidence');
    // Recheck mutable cross-module references at approval, not only at submission.
    evmValidateEvidenceReferences_(auth.projectId, record.Activity_ID, record.WBS_ID, record.Sub_Activity_ID, record.Task_ID);
    if (record.Source_Acceptance_ID) evmValidateQualityAcceptance_(auth.projectId, record.Source_Acceptance_ID,
      record.Activity_ID, record.WBS_ID, record.Sub_Activity_ID, record.Task_ID);
    evmApprovedDocuments_(auth.projectId, JSON.parse(String(record.Evidence_Document_IDs_JSON || '[]')), true, 'Earned Value evidence');
    const next = String(decision || '').trim();
    if (next !== 'Approved' && next !== 'Rejected') throw new Error('Decision must be Approved or Rejected.');
    if (next === 'Rejected' && !String(reason || '').trim()) throw new Error('A rejection reason is required.');
    const patch = { Approval_Status: next, Approved_By: actor, Approved_At: getNowTimestamp_(), Record_Revision: (Number(record.Record_Revision) || 0) + 1 };
    evmPersistUpdateAndAuditUnderLock_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'EV_Evidence_ID', evidenceId, record, patch, auth.context, 'REVIEW_EVM_EARNED_VALUE_EVIDENCE', reason || 'Reviewed Earned Value evidence');
    return { success: true, id: evidenceId, status: next };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCreateEvmActualCost(projectId, payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'create');
    const actor = evmRequireActor_(auth.context);
    if (!payload || typeof payload !== 'object') throw new Error('Actual Cost payload is required.');
    const baseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!baseline) throw new Error('An approved cost baseline is required before submitting actual costs.');
    const docs = evmApprovedDocuments_(auth.projectId, payload.Evidence_Document_IDs, true, 'Actual Cost evidence');
    if (getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS).some(function (r) { return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) && Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision) && String(r.Control_Period) === String(payload.Control_Period || '').trim() && String(r.Status) === 'Approved'; })) throw new Error('This EVM control period is closed; late Actual Cost transactions must be handled through a controlled adjustment process.');
    const costDate = evmDate_(payload.Cost_Date, 'Cost_Date');
    const baselinePeriod = JSON.parse(String(baseline.Time_Phased_Periods_JSON || '[]')).find(function (p) { return String(p.controlPeriod) === String(payload.Control_Period || '').trim(); });
    if (!baselinePeriod || costDate < String(baselinePeriod.startDate) || costDate > String(baselinePeriod.endDate)) throw new Error('Actual Cost date must fall within its approved baseline control period.');
    const record = {
      Actual_Cost_ID: '', Project_ID: auth.projectId, Cost_Baseline_ID: baseline.Cost_Baseline_ID,
      Baseline_Revision: baseline.Baseline_Revision, Cost_Date: costDate,
      Control_Period: String(payload.Control_Period || '').trim(), Cost_Category: String(payload.Cost_Category || '').trim(),
      Description: String(payload.Description || '').trim(),
      Actual_Cost_Amount: evmMoney_(payload.Actual_Cost_Amount, 'Actual_Cost_Amount'),
      Currency_Code: evmCurrency_(payload.Currency_Code), Source_Financial_ID: String(payload.Source_Financial_ID || '').trim(),
      Evidence_Document_IDs_JSON: JSON.stringify(docs), Approval_Status: 'Submitted',
      Submitted_By: actor, Submitted_At: getNowTimestamp_(), Approved_By: '', Approved_At: '', Record_Revision: 1
    };
    if (!record.Control_Period || !record.Cost_Category) throw new Error('Control_Period and Cost_Category are required.');
    if (record.Currency_Code !== String(baseline.Currency_Code).toUpperCase()) throw new Error('Actual Cost currency must match the approved baseline.');
    if (record.Source_Financial_ID) {
      const priorCost = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).find(function (r) {
        return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
          Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision) &&
          String(r.Source_Financial_ID || '') === record.Source_Financial_ID && String(r.Approval_Status) !== 'Rejected';
      });
      if (priorCost) throw new Error('This Financial Monitoring source is already linked to an EVM Actual Cost transaction for the current baseline revision.');
      const financial = evmFindOwnedRecord_(resolvePhase11TabName_('financials'), 'Financial_ID', record.Source_Financial_ID, auth.projectId, 'Financial monitoring item');
      if (String(financial.Cost_Category || '').trim() !== record.Cost_Category) throw new Error('Actual Cost category must match its linked Financial Monitoring item.');
    }
    const id = evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS, 'Actual_Cost_ID', 'EVM-AC', 5, record, auth.context, 'SUBMIT_EVM_ACTUAL_COST', 'Submitted dated actual-cost transaction');
    return { success: true, item: record };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiReviewEvmActualCost(projectId, actualCostId, decision, reason) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'approve');
    const actor = evmRequireActor_(auth.context);
    const record = evmFindOwnedRecord_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS, 'Actual_Cost_ID', actualCostId, auth.projectId, 'Actual Cost record');
    if (String(record.Approval_Status) !== 'Submitted') throw new Error('Only Submitted Actual Cost records can be reviewed.');
    if (String(record.Submitted_By || '').trim().toLowerCase() === actor) throw new Error('The cost submitter cannot approve their own transaction.');
    const currentBaseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!currentBaseline || String(record.Cost_Baseline_ID) !== String(currentBaseline.Cost_Baseline_ID) || Number(record.Baseline_Revision) !== Number(currentBaseline.Baseline_Revision)) throw new Error('Actual Cost must be reviewed against the current approved cost-baseline revision.');
    evmAssertPeriodOpenForReview_(auth.projectId, currentBaseline, record.Control_Period, 'Actual Cost transaction');
    if (record.Source_Financial_ID) {
      const financial = evmFindOwnedRecord_(resolvePhase11TabName_('financials'), 'Financial_ID', record.Source_Financial_ID, auth.projectId, 'Financial monitoring item');
      if (String(financial.Cost_Category || '').trim() !== String(record.Cost_Category || '').trim()) {
        throw new Error('Actual Cost category no longer matches its linked Financial Monitoring item.');
      }
    }
    evmApprovedDocuments_(auth.projectId, JSON.parse(String(record.Evidence_Document_IDs_JSON || '[]')), true, 'Actual Cost evidence');
    const next = String(decision || '').trim();
    if (next !== 'Approved' && next !== 'Rejected') throw new Error('Decision must be Approved or Rejected.');
    if (next === 'Rejected' && !String(reason || '').trim()) throw new Error('A rejection reason is required.');
    const patch = { Approval_Status: next, Approved_By: actor, Approved_At: getNowTimestamp_(), Record_Revision: (Number(record.Record_Revision) || 0) + 1 };
    evmPersistUpdateAndAuditUnderLock_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS, 'Actual_Cost_ID', actualCostId, record, patch, auth.context, 'REVIEW_EVM_ACTUAL_COST', reason || 'Reviewed Actual Cost transaction');
    return { success: true, id: actualCostId, status: next };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSubmitEvmPeriodControl(projectId, payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'create');
    const actor = evmRequireActor_(auth.context);
    if (!payload || typeof payload !== 'object') throw new Error('Period control payload is required.');
    const baseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!baseline) throw new Error('An approved cost baseline is required before period reconciliation.');
    const period = String(payload.Control_Period || '').trim();
    const currency = evmCurrency_(payload.Currency_Code);
    const asOfDate = evmDate_(payload.As_Of_Date, 'As_Of_Date');
    const start = evmDate_(payload.Period_Start, 'Period_Start');
    const end = evmDate_(payload.Period_End, 'Period_End');
    if (!period || end < start || asOfDate !== end) throw new Error('EVM period controls must use the approved period-end date as the status date; partial-period PV is not inferred.');
    if (currency !== String(baseline.Currency_Code).toUpperCase()) throw new Error('Period control currency must match the approved baseline.');
    const docs = evmApprovedDocuments_(auth.projectId, payload.Evidence_Document_IDs, false, 'EVM period reconciliation evidence');
    const baselinePeriod = JSON.parse(String(baseline.Time_Phased_Periods_JSON || '[]')).find(function (p) { return String(p.controlPeriod) === period; });
    if (!baselinePeriod || String(baselinePeriod.startDate) !== start || String(baselinePeriod.endDate) !== end) throw new Error('Period control dates must match the approved baseline period.');
    const record = {
      EVM_Control_ID: '', Project_ID: auth.projectId, Cost_Baseline_ID: baseline.Cost_Baseline_ID,
      Baseline_Revision: baseline.Baseline_Revision, Control_Period: period, Period_Start: start,
      Period_End: end, As_Of_Date: asOfDate, Currency_Code: currency,
      Measurement_Method: String(payload.Measurement_Method || '').trim(),
      Declared_EV_Evidence_Count: Number(payload.Declared_EV_Evidence_Count),
      Declared_Earned_Value_Total: evmMoney_(payload.Declared_Earned_Value_Total, 'Declared_Earned_Value_Total'),
      Declared_Actual_Cost_Count: Number(payload.Declared_Actual_Cost_Count),
      Declared_Actual_Cost_Total: evmMoney_(payload.Declared_Actual_Cost_Total, 'Declared_Actual_Cost_Total'),
      Reconciliation_Note: String(payload.Reconciliation_Note || '').trim(),
      Evidence_Document_IDs_JSON: JSON.stringify(docs), Status: 'Submitted',
      Submitted_By: actor, Submitted_At: getNowTimestamp_(), Approved_By: '', Approved_At: '', Record_Revision: 1
    };
    if (!record.Measurement_Method) throw new Error('Measurement_Method is required for period EV reconciliation.');
    if (!Number.isInteger(record.Declared_EV_Evidence_Count) || record.Declared_EV_Evidence_Count < 0) throw new Error('Declared_EV_Evidence_Count must be a non-negative integer.');
    if (!Number.isInteger(record.Declared_Actual_Cost_Count) || record.Declared_Actual_Cost_Count < 0) throw new Error('Declared_Actual_Cost_Count must be a non-negative integer.');
    if (!record.Reconciliation_Note) throw new Error('A reconciliation note is required, including for a zero-cost period.');
    if (!docs.length && (record.Declared_Actual_Cost_Total > 0 || record.Declared_Earned_Value_Total > 0)) throw new Error('Supporting reconciliation evidence is required when EV or AC is declared.');
    const existing = getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS).some(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
        String(r.Control_Period) === period && String(r.As_Of_Date) === asOfDate && String(r.Status) !== 'Rejected';
    });
    if (existing) throw new Error('A period control for this baseline, period and as-of date already exists.');
    const id = evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, 'EVM_Control_ID', 'EVM-PC', 5, record, auth.context, 'SUBMIT_EVM_PERIOD_CONTROL', 'Submitted EV and AC source-ledger completeness declaration');
    return { success: true, item: record };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiApproveEvmPeriodControl(projectId, controlId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'approve');
    const actor = evmRequireActor_(auth.context);
    const record = evmFindOwnedRecord_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, 'EVM_Control_ID', controlId, auth.projectId, 'EVM period control');
    if (String(record.Status) !== 'Submitted') throw new Error('Only Submitted period controls can be approved.');
    if (String(record.Submitted_By || '').trim().toLowerCase() === actor) throw new Error('The period-control submitter cannot approve their own reconciliation.');
    const latestBaseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!latestBaseline || String(record.Cost_Baseline_ID) !== String(latestBaseline.Cost_Baseline_ID) ||
        Number(record.Baseline_Revision) !== Number(latestBaseline.Baseline_Revision)) {
      throw new Error('Period control must be approved against the current approved cost-baseline revision.');
    }
    const controlStart = evmDate_(record.Period_Start, 'Period_Start');
    const controlEnd = evmDate_(record.Period_End, 'Period_End');
    const controlAsOf = evmDate_(record.As_Of_Date, 'As_Of_Date');
    let baselinePeriods;
    try { baselinePeriods = JSON.parse(String(latestBaseline.Time_Phased_Periods_JSON || '[]')); }
    catch (_) { throw new Error('Approved cost baseline periods are invalid JSON.'); }
    const baselinePeriod = Array.isArray(baselinePeriods) ? baselinePeriods.find(function (p) {
      return String(p.controlPeriod) === String(record.Control_Period);
    }) : null;
    if (!baselinePeriod || String(baselinePeriod.startDate) !== controlStart ||
        String(baselinePeriod.endDate) !== controlEnd || controlAsOf !== controlEnd) {
      throw new Error('Period control dates and status date must match the approved baseline period.');
    }
    if (String(record.Currency_Code || '').toUpperCase() !== String(latestBaseline.Currency_Code || '').toUpperCase()) {
      throw new Error('Period control currency must match the approved cost baseline.');
    }
    if (!String(record.Measurement_Method || '').trim()) throw new Error('Period control Measurement_Method is required.');

    const earnedValues = getTableRecords_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE).filter(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(record.Cost_Baseline_ID) &&
        Number(r.Baseline_Revision) === Number(record.Baseline_Revision) && String(r.Control_Period) === String(record.Control_Period);
    });
    evmAssertUniqueLedgerIdentities_(earnedValues, 'EV_Evidence_ID', 'EVM earned-value evidence ledger');
    earnedValues.forEach(function (r) {
      const evidenceDate = evmDate_(r.Evidence_Date, 'Earned Value Evidence_Date');
      if (evidenceDate < controlStart || evidenceDate > controlAsOf) {
        throw new Error('Earned Value evidence date is outside the selected approved control period: ' + String(r.EV_Evidence_ID || ''));
      }
    });
    if (earnedValues.some(function (r) { return String(r.Approval_Status) !== 'Approved' && String(r.Approval_Status) !== 'Rejected'; })) throw new Error('Every Earned Value evidence record in the selected period must be reviewed before period completeness can be approved.');
    const approvedEarnedValues = earnedValues.filter(function (r) { return String(r.Approval_Status) === 'Approved'; });
    const earnedValueTotal = approvedEarnedValues.reduce(function (sum, r) {
      if (String(r.Currency_Code).toUpperCase() !== String(record.Currency_Code).toUpperCase()) throw new Error('Earned Value evidence currency does not match the period control.');
      if (String(r.Measurement_Method) !== String(record.Measurement_Method)) throw new Error('Earned Value measurement method does not match the period control.');
      return sum + evmMoney_(r.Earned_Value_Amount, 'Earned_Value_Amount');
    }, 0);
    if (approvedEarnedValues.length !== Number(record.Declared_EV_Evidence_Count) || Math.abs(earnedValueTotal - Number(record.Declared_Earned_Value_Total)) > 0.01) {
      throw new Error('Earned Value evidence count or total does not match the submitted period reconciliation declaration.');
    }
    const baselineActuals = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).filter(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(record.Cost_Baseline_ID) &&
        Number(r.Baseline_Revision) === Number(record.Baseline_Revision);
    });
    evmAssertUniqueLedgerIdentities_(baselineActuals, 'Actual_Cost_ID', 'EVM Actual Cost ledger');
    evmAssertFinancialSourceLinks_(baselineActuals, auth.projectId, record.Cost_Baseline_ID,
      record.Baseline_Revision, 'EVM Actual Cost ledger');
    const actuals = baselineActuals.filter(function (r) {
      return String(r.Control_Period) === String(record.Control_Period);
    });
    actuals.forEach(function (r) {
      const costDate = evmDate_(r.Cost_Date, 'Actual Cost Cost_Date');
      if (costDate < controlStart || costDate > controlAsOf) {
        throw new Error('Actual Cost date is outside the selected approved control period: ' + String(r.Actual_Cost_ID || ''));
      }
    });
    if (actuals.some(function (r) { return String(r.Approval_Status) !== 'Approved' && String(r.Approval_Status) !== 'Rejected'; })) throw new Error('Every actual-cost record in the selected period must be reviewed before ledger completeness can be approved.');
    const approvedActuals = actuals.filter(function (r) { return String(r.Approval_Status) === 'Approved'; });
    const total = approvedActuals.reduce(function (sum, r) {
      if (String(r.Currency_Code).toUpperCase() !== String(record.Currency_Code).toUpperCase()) throw new Error('Actual Cost ledger contains a currency mismatch.');
      return sum + evmMoney_(r.Actual_Cost_Amount, 'Actual_Cost_Amount');
    }, 0);
    if (approvedActuals.length !== Number(record.Declared_Actual_Cost_Count) || Math.abs(total - Number(record.Declared_Actual_Cost_Total)) > 0.01) {
      throw new Error('Actual Cost ledger count or total does not match the submitted reconciliation declaration.');
    }
    const patch = { Status: 'Approved', Approved_By: actor, Approved_At: getNowTimestamp_(), Record_Revision: (Number(record.Record_Revision) || 0) + 1 };
    evmPersistUpdateAndAuditUnderLock_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, 'EVM_Control_ID', controlId, record, patch, auth.context, 'APPROVE_EVM_PERIOD_CONTROL', 'Approved reconciled EV and AC source-ledger completeness');
    return { success: true, id: controlId, status: 'Approved', reconciledCount: approvedActuals.length, reconciledTotal: total, reconciledEarnedValueCount: approvedEarnedValues.length, reconciledEarnedValueTotal: earnedValueTotal };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiCalculateEvmPeriod(projectId, input) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const auth = evmRequireProject_(projectId, 'create');
    const actor = evmRequireActor_(auth.context);
    if (!input || typeof input !== 'object') throw new Error('EVM calculation input is required.');
    const period = String(input.Control_Period || '').trim();
    const start = evmDate_(input.Period_Start, 'Period_Start');
    const end = evmDate_(input.Period_End, 'Period_End');
    const asOf = evmDate_(input.As_Of_Date, 'As_Of_Date');
    const method = String(input.Measurement_Method || '').trim();
    if (!period || !method || end < start || asOf !== end) throw new Error('EVM snapshots must use the approved period-end date as the status date; partial-period PV is not inferred.');
    const baseline = evmGetLatestApprovedBaseline_(auth.projectId);
    if (!baseline) throw new Error('No approved cost baseline exists for this project.');
    const periods = JSON.parse(String(baseline.Time_Phased_Periods_JSON || '[]')).slice().sort(function (a, b) {
      return String(a.startDate).localeCompare(String(b.startDate));
    });
    const currentIndex = periods.findIndex(function (p) { return String(p.controlPeriod) === period; });
    if (currentIndex < 0) throw new Error('Selected control period is not present in the approved time-phased baseline.');
    const baselinePeriod = periods[currentIndex];
    if (String(baselinePeriod.startDate) !== start || String(baselinePeriod.endDate) !== end) throw new Error('Selected period dates do not match the approved time-phased baseline.');
    const cumulativePeriods = periods.slice(0, currentIndex + 1);
    const periodMap = {};
    let pv = 0;
    cumulativePeriods.forEach(function (p) {
      const key = String(p.controlPeriod || '').trim();
      if (!key || periodMap[key]) throw new Error('Approved baseline contains duplicate or blank control periods.');
      const periodStart = evmDate_(p.startDate, 'baseline period startDate');
      const periodEnd = evmDate_(p.endDate, 'baseline period endDate');
      if (periodEnd < periodStart) throw new Error('Approved baseline contains an invalid control-period date range.');
      const planned = evmMoney_(p.plannedValue, 'baseline period plannedValue');
      periodMap[key] = { startDate: periodStart, endDate: periodEnd, plannedValue: planned };
      pv += planned;
    });
    const currency = String(baseline.Currency_Code).toUpperCase();
    const controls = getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS).filter(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
        Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision);
    });
    evmAssertUniqueLedgerIdentities_(controls, 'EVM_Control_ID', 'EVM period-control ledger');
    const baselineActualCostRows = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).filter(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
        Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision);
    });
    evmAssertUniqueLedgerIdentities_(baselineActualCostRows, 'Actual_Cost_ID', 'EVM Actual Cost ledger');
    evmAssertFinancialSourceLinks_(baselineActualCostRows, auth.projectId, baseline.Cost_Baseline_ID,
      baseline.Baseline_Revision, 'EVM Actual Cost ledger');
    const actualCostRows = baselineActualCostRows.filter(function (r) {
      return Boolean(periodMap[String(r.Control_Period || '').trim()]);
    });
    const allActualCosts = actualCostRows.filter(function (r) { return String(r.Approval_Status) !== 'Rejected'; });
    const actualCostsByPeriod = {};
    allActualCosts.forEach(function (r) {
      const key = String(r.Control_Period || '').trim();
      const definition = periodMap[key];
      const costDate = evmDate_(r.Cost_Date, 'Cost_Date');
      if (costDate < definition.startDate || costDate > definition.endDate || costDate > asOf) {
        throw new Error('Actual Cost date is outside its approved cumulative control period: ' + String(r.Actual_Cost_ID || ''));
      }
      if (String(r.Approval_Status) === 'Rejected') return;
      if (String(r.Approval_Status) !== 'Approved') throw new Error('All cumulative Actual Cost records must be reviewed before EVM calculation.');
      if (String(r.Currency_Code).toUpperCase() !== currency) throw new Error('Actual Cost currency does not match the approved baseline.');
      if (!actualCostsByPeriod[key]) actualCostsByPeriod[key] = [];
      actualCostsByPeriod[key].push(r);
    });
    const evidenceRows = getTableRecords_(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE).filter(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
        Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision) &&
        Boolean(periodMap[String(r.Control_Period || '').trim()]);
    });
    evmAssertUniqueLedgerIdentities_(evidenceRows, 'EV_Evidence_ID', 'EVM earned-value evidence ledger');
    const allEvidence = evidenceRows.filter(function (r) { return String(r.Approval_Status) !== 'Rejected'; });
    const evidenceByPeriod = {};
    allEvidence.forEach(function (r) {
      const key = String(r.Control_Period || '').trim();
      const definition = periodMap[key];
      const evidenceDate = evmDate_(r.Evidence_Date, 'Evidence_Date');
      if (evidenceDate < definition.startDate || evidenceDate > definition.endDate || evidenceDate > asOf) {
        throw new Error('Earned Value evidence date is outside its approved cumulative control period: ' + String(r.EV_Evidence_ID || ''));
      }
      if (String(r.Approval_Status) === 'Rejected') return;
      if (String(r.Approval_Status) !== 'Approved') throw new Error('All cumulative Earned Value evidence must be reviewed before EVM calculation.');
      if (String(r.Measurement_Method) !== method) throw new Error('Earned Value evidence measurement method does not match the selected method.');
      if (String(r.Currency_Code).toUpperCase() !== currency) throw new Error('Earned Value evidence currency does not match the approved baseline.');
      if (!evidenceByPeriod[key]) evidenceByPeriod[key] = [];
      evidenceByPeriod[key].push(r);
    });
    let ev = 0;
    let ac = 0;
    cumulativePeriods.forEach(function (p) {
      const key = String(p.controlPeriod);
      const definition = periodMap[key];
      const periodControls = controls.filter(function (r) {
        return String(r.Control_Period) === key && String(r.As_Of_Date) === definition.endDate &&
          String(r.Status) !== 'Rejected';
      });
      if (periodControls.length > 1) {
        throw new Error('Duplicate EVM period controls exist for the same baseline period and status date; Administrator review is required: ' + key);
      }
      const control = periodControls[0] || null;
      if (!control || String(control.Period_Start) !== definition.startDate ||
          String(control.Period_End) !== definition.endDate ||
          String(control.Currency_Code).toUpperCase() !== currency ||
          String(control.Measurement_Method) !== method || String(control.Status) !== 'Approved') {
        throw new Error('Every cumulative control period requires exactly one matching, independently approved EV/AC completeness control: ' + key);
      }
      const rows = actualCostsByPeriod[key] || [];
      const total = rows.reduce(function (sum, r) { return sum + evmMoney_(r.Actual_Cost_Amount, 'Actual_Cost_Amount'); }, 0);
      if (rows.length !== Number(control.Declared_Actual_Cost_Count) || Math.abs(total - Number(control.Declared_Actual_Cost_Total)) > 0.01) {
        throw new Error('An approved cumulative actual-cost completeness control no longer matches its ledger; recertification is required for ' + key);
      }
      const evRows = evidenceByPeriod[key] || [];
      const evTotal = evRows.reduce(function (sum, r) { return sum + evmMoney_(r.Earned_Value_Amount, 'Earned_Value_Amount'); }, 0);
      if (evRows.length !== Number(control.Declared_EV_Evidence_Count) || Math.abs(evTotal - Number(control.Declared_Earned_Value_Total)) > 0.01) {
        throw new Error('An approved cumulative Earned Value completeness control no longer matches its evidence; recertification is required for ' + key);
      }
      ac += total;
      ev += evTotal;
    });

    const bac = evmMoney_(baseline.Budget_At_Completion, 'Budget_At_Completion');
    if (ev > bac + 0.01) throw new Error('Cumulative Earned Value cannot exceed the approved Budget at Completion.');
    const spi = pv > 0 ? ev / pv : null;
    const cpi = ac > 0 ? ev / ac : null;
    const eac = cpi !== null && cpi > 0 ? bac / cpi : null;
    const etc = eac !== null ? eac - ac : null;
    const vac = eac !== null ? bac - eac : null;
    const existing = getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS).find(function (r) {
      return String(r.Project_ID) === auth.projectId && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
        String(r.Control_Period) === period && String(r.As_Of_Date) === asOf && String(r.Measurement_Method) === method;
    });
    if (existing) throw new Error('An EVM snapshot already exists for this baseline, period, as-of date and measurement method.');
    const evIds = allEvidence.map(function (r) { return r.EV_Evidence_ID; });
    const acIds = allActualCosts.map(function (r) { return r.Actual_Cost_ID; });
    const record = {
      EVM_Period_ID: '', Project_ID: auth.projectId, Cost_Baseline_ID: baseline.Cost_Baseline_ID,
      Baseline_Revision: baseline.Baseline_Revision, Control_Period: period, Period_Start: start,
      Period_End: end, As_Of_Date: asOf, Measurement_Method: method,
      Metric_Basis: 'Cumulative-to-date at approved period-end status date',
      Earned_Value_Evidence_IDs_JSON: JSON.stringify(evIds),
      Actual_Cost_Record_IDs_JSON: JSON.stringify(acIds),
      Currency_Code: currency, Planned_Value: pv, Earned_Value: ev, Actual_Cost: ac,
      Schedule_Variance: ev - pv, Cost_Variance: ev - ac,
      Schedule_Performance_Index: spi === null ? '' : spi,
      Cost_Performance_Index: cpi === null ? '' : cpi,
      Estimate_At_Completion: eac === null ? '' : eac,
      Estimate_To_Complete: etc === null ? '' : etc,
      Variance_At_Completion: vac === null ? '' : vac,
      Forecast_Method: cpi !== null && cpi > 0 ? 'BAC / cumulative CPI' : 'Unavailable: cumulative CPI is zero or undefined',
      Status: 'Calculated', Calculated_By: actor, Calculated_At: getNowTimestamp_(), Record_Revision: 1
    };
    const id = evmPersistNewRecordAndAuditUnderLock_(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS, 'EVM_Period_ID', 'EVM-P', 5, record, auth.context, 'CALCULATE_EVM_PERIOD', 'Calculated cumulative EVM snapshot at approved period-end status date');
    return { success: true, item: record };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function buildLatestApprovedEvmPeriodForProject_(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const baseline = evmGetLatestApprovedBaseline_(pid);
  if (!baseline) return null;
  const snapshots = getTableRecords_(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS).filter(function (r) {
    return String(r.Project_ID) === pid && String(r.Cost_Baseline_ID) === String(baseline.Cost_Baseline_ID) &&
      Number(r.Baseline_Revision) === Number(baseline.Baseline_Revision) && String(r.Status) === 'Calculated';
  }).sort(function (a, b) {
    const dateOrder = String(b.As_Of_Date || '').localeCompare(String(a.As_Of_Date || ''));
    if (dateOrder) return dateOrder;
    return String(b.Calculated_At || '').localeCompare(String(a.Calculated_At || ''));
  });
  if (!snapshots.length) return null;
  const snapshot = snapshots[0];
  if (String(snapshot.Currency_Code || '').toUpperCase() !== String(baseline.Currency_Code || '').toUpperCase()) throw new Error('Latest EVM snapshot currency does not match its approved cost baseline.');
  if (String(snapshot.Metric_Basis || '') !== 'Cumulative-to-date at approved period-end status date') throw new Error('Latest EVM snapshot metric basis is unsupported.');
  if (String(snapshot.As_Of_Date || '') !== String(snapshot.Period_End || '')) throw new Error('Latest EVM snapshot is not a period-end status-date snapshot.');
  let periods;
  let earnedValueEvidenceIds;
  try {
    periods = JSON.parse(String(baseline.Time_Phased_Periods_JSON || ''));
    earnedValueEvidenceIds = JSON.parse(String(snapshot.Earned_Value_Evidence_IDs_JSON || '[]'));
  } catch (_) {
    throw new Error('Approved EVM baseline or snapshot provenance is invalid JSON.');
  }
  if (!Array.isArray(periods) || !Array.isArray(earnedValueEvidenceIds)) throw new Error('Approved EVM baseline or snapshot structure is invalid.');
  const periodIndex = periods.findIndex(function (p) { return String(p.controlPeriod) === String(snapshot.Control_Period); });
  if (periodIndex < 0) throw new Error('Latest EVM snapshot period is not present in its approved baseline.');
  const period = periods[periodIndex];
  if (String(period.startDate) !== String(snapshot.Period_Start) || String(period.endDate) !== String(snapshot.Period_End) ||
      String(snapshot.As_Of_Date) !== String(snapshot.Period_End)) throw new Error('Latest EVM snapshot dates do not match its approved baseline period-end.');
  const bac = Number(baseline.Budget_At_Completion);
  const pv = Number(snapshot.Planned_Value);
  const ev = Number(snapshot.Earned_Value);
  const ac = Number(snapshot.Actual_Cost);
  const cumulativePv = periods.slice(0, periodIndex + 1).reduce(function (sum, item) {
    const amount = Number(item.plannedValue);
    if (!Number.isFinite(amount) || amount < 0) throw new Error('Approved baseline contains an invalid planned-value amount.');
    return sum + amount;
  }, 0);
  if (![bac, pv, ev, ac].every(function (value) { return Number.isFinite(value) && value >= 0; }) || bac <= 0 ||
      Math.abs(cumulativePv - pv) > 0.01 || ev > bac + 0.01) throw new Error('Latest EVM snapshot amounts do not reconcile to the approved cumulative baseline.');
  const spi = pv > 0 ? ev / pv : null;
  const cpi = ac > 0 ? ev / ac : null;
  const eac = cpi !== null && cpi > 0 ? bac / cpi : null;
  const etc = eac !== null ? eac - ac : null;
  const vac = eac !== null ? bac - eac : null;
  const storedMatches = function (stored, expected) {
    if (expected === null) return stored == null || String(stored).trim() === '';
    const value = Number(stored);
    return Number.isFinite(value) && Math.abs(value - expected) <= 0.0001;
  };
  if (!storedMatches(snapshot.Schedule_Performance_Index, spi) ||
      !storedMatches(snapshot.Cost_Performance_Index, cpi) ||
      !storedMatches(snapshot.Estimate_At_Completion, eac) ||
      !storedMatches(snapshot.Estimate_To_Complete, etc) ||
      !storedMatches(snapshot.Variance_At_Completion, vac)) {
    throw new Error('Latest EVM snapshot performance indices or forecasts do not reconcile to its cumulative source values.');
  }
  return {
    snapshotId: String(snapshot.EVM_Period_ID || ''),
    baseline: {
      baselineId: String(baseline.Cost_Baseline_ID),
      revision: Number(baseline.Baseline_Revision),
      status: 'Approved',
      timePhased: true,
      currencyCode: String(baseline.Currency_Code || ''),
      bac: bac,
      periods: periods
    },
    controlPeriod: String(snapshot.Control_Period || ''),
    periodStart: String(snapshot.Period_Start || ''),
    periodEnd: String(snapshot.Period_End || ''),
    asOfDate: String(snapshot.As_Of_Date || ''),
    measurementMethod: String(snapshot.Measurement_Method || ''),
    earnedValueEvidenceIds: earnedValueEvidenceIds,
    earnedValueSourceComplete: true,
    actualCostSource: 'Approved EVM_Actual_Costs ledger; period completeness reconciled',
    pv: pv, ev: ev, ac: ac, spi: spi, cpi: cpi, eac: eac, etc: etc, vac: vac,
    metricBasis: String(snapshot.Metric_Basis || ''),
    forecastMethod: String(snapshot.Forecast_Method || '')
  };
}

function apiGetEvmProjectData(projectId) {
  const auth = evmRequireProject_(projectId, 'view');
  const pid = auth.projectId;
  evmGetLatestApprovedBaseline_(pid);
  const collect = function (tab, idColumn, label) {
    const rows = getTableRecords_(tab).filter(function (r) {
      return String(r.Project_ID || '').trim() === pid;
    });
    evmAssertUniqueLedgerIdentities_(rows, idColumn, label);
    return rows.map(function (r) {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  };
  return {
    success: true,
    baselines: collect(DB_CONFIG.TABS.EVM_COST_BASELINES, 'Cost_Baseline_ID', 'EVM cost baseline ledger'),
    earnedValueEvidence: collect(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'EV_Evidence_ID', 'EVM earned-value evidence ledger'),
    actualCosts: collect(DB_CONFIG.TABS.EVM_ACTUAL_COSTS, 'Actual_Cost_ID', 'EVM Actual Cost ledger'),
    periodControls: collect(DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, 'EVM_Control_ID', 'EVM period-control ledger'),
    periodSnapshots: collect(DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS, 'EVM_Period_ID', 'EVM period snapshot ledger')
  };
}
