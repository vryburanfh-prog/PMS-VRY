'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const governanceSource = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unable to extract ' + name);
}

test('weekly report create, update and delete reject archived projects', () => {
 const save = extractFunction('apiSaveWeeklyReport');
 const remove = extractFunction('apiDeleteWeeklyReport');
 for (const body of [save, remove]) {
  assert.ok(body.includes('isTruthySheetFlag_('));
  assert.ok(body.includes("String(project") || body.includes("String(proj"));
  assert.ok(body.includes("trim().toLowerCase() === 'archived'"));
 }
 assert.ok(save.indexOf("assertPermission_('Weekly_Reports'") < save.indexOf('archived projects cannot receive new or updated Weekly Reports'));
 assert.ok(remove.indexOf("assertPermission_('Weekly_Reports'") < remove.indexOf('archived projects are read-only'));
});

test('project status cannot bypass the dedicated archive and restore lifecycle', () => {
  const normalize = vm.runInNewContext('(' + extractFunction('normalizeProjectStatus_') + ')', {});
  for (const status of ['Planning', 'Active', 'On Hold', 'Delayed', 'Completed']) {
    assert.equal(normalize(status, 'Planning'), status);
  }
  assert.equal(normalize('', 'Planning'), 'Planning');
  assert.throws(() => normalize('Archived', 'Planning'), /dedicated project lifecycle action/);
  assert.throws(() => normalize('archived', ''), /Project_Status must be one of/);
  assert.match(extractFunction('apiCreateProject'), /Project_Status:\s*normalizeProjectStatus_\(payload\.Project_Status, 'Planning'\)/);
  assert.match(extractFunction('apiUpdateProject'), /normalizeProjectStatus_\(cleanUpdates\.Project_Status, ''\)/);
});

test('execution project guard rejects missing and archived projects', () => {
  const projects = {
    ACTIVE: { Project_ID: 'ACTIVE', Project_Status: 'Active', Is_Archived: 'FALSE' },
    FLAGGED: { Project_ID: 'FLAGGED', Project_Status: 'Active', Is_Archived: 'TRUE' },
    STATUS: { Project_ID: 'STATUS', Project_Status: 'Archived', Is_Archived: 'FALSE' }
  };
  const guard = vm.runInNewContext('(' + extractFunction('assertExecutionProjectActive_') + ')', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    findRecordRowById_: (tab, field, id) => tab === 'Projects' ? projects[id] || null : null,
    isTruthySheetFlag_: value => value === true || String(value || '').toUpperCase() === 'TRUE'
  });
  assert.equal(guard('ACTIVE').Project_ID, 'ACTIVE');
  assert.throws(() => guard('MISSING'), /Project not found/);
  assert.throws(() => guard('FLAGGED'), /Archived projects cannot receive/);
  assert.throws(() => guard('STATUS'), /Archived projects cannot receive/);
});

test('Activity, Sub-Activity, Task and execution-dependency writes share the active-project guard', () => {
  const activity = extractFunction('apiSaveActivity');
  const scheduleNode = extractFunction('findExecutionScheduleNode_');
  assert.match(activity, /assertExecutionProjectActive_\(payload\.Project_ID\)/);
  assert.match(scheduleNode, /assertExecutionProjectActive_\(pid\)/);
  assert.match(extractFunction('apiSaveSubActivity'), /assertExecutionProjectActive_\(projectId\)/);
  assert.match(extractFunction('apiSaveSubActivity'), /resolveExecutionParent_\('ACTIVITY'/);
  assert.match(extractFunction('apiSaveTask'), /assertExecutionProjectActive_\(projectId\)/);
  assert.match(extractFunction('apiSaveTask'), /resolveExecutionParent_\(parentType, parentId, projectId\)/);
  assert.match(extractFunction('apiArchiveExecutionRecord'), /assertExecutionProjectActive_\(projectIdValue\)/);
  const archiveExecution = extractFunction('apiArchiveExecutionRecord');
  assert.ok(archiveExecution.indexOf('assertExecutionProjectActive_(projectIdValue)') < archiveExecution.indexOf('findRecordRowById_(config[0], config[1], recordIdValue)'),
    'archive and restore must reject archived projects before target lookup');
  assert.match(extractFunction('apiSetWbsRecordArchived'), /assertExecutionProjectActive_\(projectId\)/);
  assert.match(extractFunction('apiSaveExecutionDependency'), /findExecutionScheduleNode_\(pid, successorId\)/);
  assert.match(extractFunction('apiSaveProgressLog'), /assertExecutionProjectActive_\(pid\)/);
  const acceptanceStart = governanceSource.indexOf('function apiRecordQualityAcceptance(');
  const acceptanceEnd = governanceSource.indexOf('\nfunction ', acceptanceStart + 10);
  const acceptance = governanceSource.slice(acceptanceStart, acceptanceEnd < 0 ? undefined : acceptanceEnd);
  assert.match(acceptance, /assertExecutionProjectActive_\(projectId\)/);
});

test('progress-log schedule synchronization is restricted to leaf Activities', () => {
  const helper = vm.runInNewContext('(' + extractFunction('assertProgressLogActivityLeaf_') + ')', {
    DB_CONFIG: { TABS: { SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks' } },
    getOptionalTableRecords_: tab => tab === 'SubActivities' ? [
      { Project_ID: 'P1', Activity_ID: 'A1', Is_Archived: 'FALSE' },
      { Project_ID: 'P1', Activity_ID: 'A2', Is_Archived: 'TRUE' }
    ] : [
      { Project_ID: 'P1', Task_ID: 'T1', Parent_Type: 'ACTIVITY', Parent_ID: 'A2', Activity_ID: 'A2', Is_Archived: 'FALSE' },
      { Project_ID: 'P1', Task_ID: 'T2', Parent_Type: 'MAIN_WBS', Parent_ID: 'M1', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' },
      { Project_ID: 'P1', Task_ID: 'T3', Parent_Type: 'ACTIVITY', Parent_ID: 'A3', Activity_ID: 'A3', Is_Archived: 'TRUE' }
    ],
    isTruthySheetFlag_: value => value === true || String(value || '').toUpperCase() === 'TRUE'
  });
  assert.throws(() => helper('P1', 'A1'), /active Sub-Activities/);
  assert.throws(() => helper('P1', 'A2'), /direct Tasks/);
  assert.equal(helper('P1', 'A3'), true);
});

test('Daily Progress Log save and review guard against syncing to non-leaf Activities', () => {
  assert.match(extractFunction('apiSaveProgressLog'), /assertProgressLogActivityLeaf_\(pid, progressActivity\.Activity_ID\)/);
  assert.match(extractFunction('apiReviewProgressLog'), /assertProgressLogActivityLeaf_\(pid, existing\.Activity_ID\)/);
  assert.match(extractFunction('apiReviewProgressLog'), /assertExecutionProjectActive_\(pid\)/);
});

test('EVM approval revalidates the linked Sub-Activity or Task acceptance target', () => {
  const evmSource = fs.readFileSync(path.join(__dirname, '..', 'EVM.gs'), 'utf8');
  const start = evmSource.indexOf('function apiReviewEvmEarnedValueEvidence(');
  const open = evmSource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < evmSource.length; i += 1) {
    if (evmSource[i] === '{') depth += 1;
    if (evmSource[i] === '}') {
      depth -= 1;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(end > start);
  const review = evmSource.slice(start, end);
  assert.match(review, /evmValidateQualityAcceptance_\(auth\.projectId, record\.Source_Acceptance_ID,\s*record\.Activity_ID, record\.WBS_ID, record\.Sub_Activity_ID, record\.Task_ID\)/);
});

test('quality inspection, NCR, action and acceptance mutations reject archived projects', () => {
  const names = [
    'apiSaveQualityInspection', 'apiRecordQualityInspectionResult', 'apiCreateQualityNcr',
    'apiCreateQualityAction', 'apiTransitionQualityAction', 'apiVerifyQualityAction',
    'apiRecordQualityAcceptance', 'apiTransitionQualityNcr'
  ];
  for (const name of names) {
    const start = governanceSource.indexOf('function ' + name + '(');
    const open = governanceSource.indexOf('{', start);
    let depth = 0, end = -1;
    for (let i = open; i < governanceSource.length; i += 1) {
      if (governanceSource[i] === '{') depth += 1;
      if (governanceSource[i] === '}') {
        depth -= 1;
        if (depth === 0) { end = i + 1; break; }
      }
    }
    assert.ok(start >= 0 && end > start, name + ' must exist');
    assert.match(governanceSource.slice(start, end), /assertExecutionProjectActive_\(projectId\)/, name + ' must reject archived projects');
  }
});


test('workload, procurement and financial save APIs authorize before reading supplied record IDs', () => {
 for (const name of ['apiSaveTeamWorkloadAssignment', 'apiSaveProcurementItem', 'apiSaveFinancialItem']) {
  const body = extractFunction(name);
  const authAt = body.indexOf('assertPermission_(');
  const recordReadAt = body.indexOf('findRecordRowById_(');
  assert.ok(authAt >= 0 && recordReadAt > authAt,
   name + ' must authorize the requested create/edit action before reading a target record');
 }
});


test('Project Controls, Progress Logs and Weekly Reports authorize before reading supplied record IDs', () => {
 for (const name of ['apiSaveProjectControlRecord', 'apiSaveProgressLog', 'apiSaveWeeklyReport']) {
  const body = extractFunction(name);
  const authAt = body.indexOf('assertPermission_(');
  const recordReadAt = body.indexOf('findRecordRowById_(');
  assert.ok(authAt >= 0 && recordReadAt > authAt,
   name + ' must authorize the requested create/edit action before reading a target record');
 }
});


test('Gantt quick edit authorizes the supplied project before reading the Activity', () => {
 const body = extractFunction('apiQuickUpdateGanttActivity');
 const authAt = body.indexOf("assertPermission_('WBS_Schedule', 'edit', pid)");
 const readAt = body.indexOf("findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId)");
 assert.ok(authAt >= 0 && readAt > authAt);
 assert.match(body, /String\(existing\.Project_ID \|\| ''\)\.trim\(\) !== pid/);
 assert.match(body, /isTruthySheetFlag_\(existing\.Is_Archived\)/);
 for (const clientPath of ['index.html', 'Presentation.html']) {
  const client = fs.readFileSync(path.join(__dirname, '..', clientPath), 'utf8');
  const start = client.indexOf('function submitGanttQuickEdit(');
  const end = client.indexOf('\nfunction ', start + 10);
  const body = client.slice(start, end);
  assert.ok(body.includes('Project_ID: APP_STATE.selectedProjectId'));
  assert.ok(body.includes('.apiQuickUpdateGanttActivity(actId, updates);'));
 }
});


test('Sub-Activity and Task saves authorize before project and target-record reads', () => {
 for (const [name, tab] of [['apiSaveSubActivity', 'SUB_ACTIVITIES'], ['apiSaveTask', 'TASKS']]) {
  const body = extractFunction(name);
  const authAt = body.indexOf('assertPrivilegedWbsRole_(');
  const projectGuardAt = body.indexOf('assertExecutionProjectActive_(projectId)');
  const targetReadAt = body.indexOf('findRecordRowById_(DB_CONFIG.TABS.' + tab);
  assert.ok(authAt >= 0 && projectGuardAt > authAt && targetReadAt > projectGuardAt,
   name + ' must authorize first, validate project state second, and only then read the target record');
 }
});


test('workload, procurement and financial mutations reject archived projects before target-record reads', () => {
  const names = [
    'apiSaveTeamWorkloadAssignment', 'apiDeleteTeamWorkloadAssignment',
    'apiSaveProcurementItem', 'apiDeleteProcurementItem',
    'apiSaveFinancialItem', 'apiDeleteFinancialItem'
  ];
  for (const name of names) {
    const body = extractFunction(name);
    const authAt = body.indexOf('assertPermission_(');
    const activeProjectAt = body.indexOf('assertExecutionProjectActive_(pid)');
    const targetReadAt = body.indexOf('findRecordRowById_(');
    assert.ok(authAt >= 0 && activeProjectAt > authAt && targetReadAt > activeProjectAt,
      name + ' must authorize, reject archived projects, then read the target record');
  }
});


test('WBS deletion and project-control registry mutations reject archived projects before target reads', () => {
  const cases = [
    ['apiDeleteWbsRecord', 'assertPrivilegedWbsRole_('],
    ['apiSaveProjectControlRecord', 'assertPermission_('],
    ['apiDeleteProjectControlRecord', 'assertPermission_(']
  ];
  for (const [name, authorizationCall] of cases) {
    const body = extractFunction(name);
    const authAt = body.indexOf(authorizationCall);
    const activeProjectAt = body.indexOf('assertExecutionProjectActive_(');
    const targetReadAt = body.indexOf('findRecordRowById_(');
    assert.ok(authAt >= 0 && activeProjectAt > authAt && targetReadAt > activeProjectAt,
      name + ' must authorize, reject archived projects, then read the target record');
  }
});


test('WBS archive and delete preflights protect every registry WBS reference', () => {
  const changeSetSource = fs.readFileSync(path.join(__dirname, '..', 'ChangeSet.gs'), 'utf8');
  const extractChangeSetFunction = name => {
    const start = changeSetSource.indexOf('function ' + name + '(');
    assert.notEqual(start, -1, name + ' must exist in ChangeSet.gs');
    const open = changeSetSource.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < changeSetSource.length; i += 1) {
      if (changeSetSource[i] === '{') depth += 1;
      if (changeSetSource[i] === '}') { depth -= 1; if (depth === 0) return changeSetSource.slice(start, i + 1); }
    }
    throw new Error('Unable to extract ' + name);
  };
  const archive = extractFunction('assertWbsArchiveReferenceSafe_');
  const deleteWbs = extractFunction('apiDeleteWbsRecord');
  const changeSetDelete = extractChangeSetFunction('changeSetValidateDeleteSafety_');
  for (const [tab, field] of [
    ['PERMITS', 'Related_Main_WBS_ID'], ['ISSUES', 'Related_Main_WBS_ID'],
    ['REPOSITORY', 'Related_Main_WBS_ID'], ['APPROVALS', 'Related_Main_WBS_ID'],
    ['PERMITS', 'Related_Sub_WBS_ID'], ['ISSUES', 'Related_Sub_WBS_ID'],
    ['APPROVALS', 'Related_Sub_WBS_ID']
  ]) {
    assert.ok(archive.includes('DB_CONFIG.TABS.' + tab) && archive.includes(field),
      'WBS archive preflight must include ' + tab + '.' + field);
  }
  for (const [tab, field] of [['PERMITS', 'Related_Sub_WBS_ID'], ['ISSUES', 'Related_Sub_WBS_ID'], ['APPROVALS', 'Related_Sub_WBS_ID']]) {
    assert.ok(deleteWbs.includes('DB_CONFIG.TABS.' + tab) && deleteWbs.includes("'" + field + "'"),
      'dedicated Sub WBS delete must include ' + tab + '.' + field);
  }
  for (const tab of ['PERMITS', 'ISSUES', 'REPOSITORY', 'APPROVALS']) {
    assert.ok(changeSetDelete.includes('DB_CONFIG.TABS.' + tab),
      'Change Set Main WBS delete preflight must include ' + tab);
  }
});



test('execution record archive rejects archived projects before target lookup or write', () => {
  const fn = extractFunction('apiArchiveExecutionRecord');
  let targetReads = 0;
  let writes = 0;
  const context = {
    DB_CONFIG: { TABS: { SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks' } },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    assertPrivilegedWbsRole_: () => ({ email: 'pm@example.test' }),
    assertExecutionProjectActive_: () => {
      throw new Error('Archived projects cannot receive new or updated execution records; restore the project first.');
    },
    findRecordRowById_: () => { targetReads++; return { Task_ID: 'T-1', Project_ID: 'P-1' }; },
    saveRecordAndAuditUnderLock_: () => { writes++; }
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  assert.throws(
    () => context.apiArchiveExecutionRecord('TASK', 'T-1', 'P-1', true),
    /Archived projects cannot receive new or updated execution records/
  );
  assert.equal(targetReads, 0, 'archived-project rejection must happen before target lookup');
  assert.equal(writes, 0, 'archived-project rejection must happen before any write');
});


test('execution rollback restores only the captured before-image and rejects changed same-ID replacements', () => {
  const helper = extractFunction('rollbackExecutionMutationAndRecalculate_');
  const runRollback = current => {
    let cacheFresh = false;
    let updateCalls = 0;
    const context = {
      DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } },
      invalidateTableCache_: tab => { if (tab === 'Activities') cacheFresh = true; },
      findRecordRowById_: (tab, field, id) => {
        assert.equal(cacheFresh, true, 'target table cache must be refreshed before identity verification');
        assert.equal(tab, 'Activities');
        return current && String(current[field]) === String(id) ? current : null;
      },
      insertRecords_: () => { throw new Error('unexpected insert'); },
      updateRecordById_: (tab, field, id, snapshot) => {
        updateCalls += 1;
        Object.assign(current, snapshot);
      },
      deleteRecordsByIds_: () => {},
      getTableRecords_: () => [],
      isTruthySheetFlag_: value => value === true || String(value || '').toUpperCase() === 'TRUE',
      recalculateProjectProgressEngine_: () => ({ projectId: 'P-1' })
    };
    vm.runInNewContext('(' + helper + ')', context)(
      'Activities', 'Activity_ID', 'A-1', 'P-1',
      { Activity_ID: 'A-1', Project_ID: 'P-1', Activity_Name: 'Original', Is_Archived: 'FALSE' },
      'ARCHIVE_WBS_RECORD', [], new Error('injected recalculation failure'), 'WBS_Structure',
      { Activity_ID: 'A-1', Project_ID: 'P-1', Activity_Name: 'Original', Is_Archived: 'TRUE' }
    );
    return updateCalls;
  };

  const archived = { Activity_ID: 'A-1', Project_ID: 'P-1', Activity_Name: 'Original', Is_Archived: 'TRUE' };
  assert.equal(runRollback(archived), 1);
  assert.equal(archived.Is_Archived, 'FALSE');

  const replacement = { Activity_ID: 'A-1', Project_ID: 'P-1', Activity_Name: 'Independently changed', Is_Archived: 'TRUE' };
  assert.throws(() => runRollback(replacement), /automatic rollback was incomplete.*same-ID execution row matches neither/i);
  assert.equal(replacement.Activity_Name, 'Independently changed');
  assert.equal(replacement.Is_Archived, 'TRUE');
});
