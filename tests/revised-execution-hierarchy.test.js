'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const codeSource = () => fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const ui = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const presentation = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');
const runbook = fs.readFileSync(path.join(__dirname, '..', 'docs', 'modernization', 'PHASE3_SCHEMA_MIGRATION_RUNBOOK.md'), 'utf8');

test('revised hierarchy schema provisions Tasks and Sub-Tasks additively', () => {
  assert.match(database, /SUB_ACTIVITIES:\s*'Sub_Activities'/);
  assert.match(database, /TASKS:\s*'Tasks'/);
  assert.match(database, /ensureSheetAndHeaders\(DB_CONFIG\.TABS\.SUB_ACTIVITIES,[\s\S]*?'Sub_Activity_ID'[\s\S]*?'Activity_ID'[\s\S]*?true\);/);
  assert.match(database, /ensureSheetAndHeaders\(DB_CONFIG\.TABS\.TASKS,[\s\S]*?'Task_ID'[\s\S]*?'Sub_Activity_ID'[\s\S]*?true\);/);
  assert.match(database, /'Task_ID', 'Project_ID', 'Parent_Type', 'Parent_ID', 'Main_WBS_ID', 'Activity_ID', 'Sub_Activity_ID'/);
});

test('Sub-WBS table and foreign-key fields are absent from the active source schema', () => {
  assert.doesNotMatch(database, /SUB_WBS|Sub_WBS_ID|Related_Sub_WBS_ID/);
  assert.doesNotMatch(codeSource(), /SUB_WBS|Sub_WBS_ID|Related_Sub_WBS_ID|subWbs|legacySubWbs/);
});

test('schedule interfaces expose the approved Module and strict Sub-Task/Sub-Sub-Task hierarchy', () => {
  for (const client of [ui, presentation]) {
    assert.match(client, /Project → Module → Activity → Sub-Task → Sub-Sub-Task/);
    assert.doesNotMatch(client, /Sub_WBS|Sub WBS|subWbs|legacySubWbs|sub-wbs-form/);
  }
});

test('schema migration documentation confirms source-first Main-WBS-only structure', () => {
  assert.match(runbook, /Existing `Activities_Schedule` rows remain stable Activity-level records/);
  assert.match(runbook, /Module/);
  assert.doesNotMatch(runbook, /No automatic promotion or deletion of legacy Sub WBS records/);
});

test('Sub-Sub-Tasks are restricted to Sub-Task parents and both clients expose the strict hierarchy', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveTask(');
  const end = source.indexOf('\nfunction ', start + 10);
  const fn = source.slice(start, end < 0 ? undefined : end);
  assert.ok(fn.includes("parentType !== 'SUB_ACTIVITY'"));
  assert.ok(fn.includes('immediate Sub-Task parent'));
  for (const client of [ui, presentation]) {
    assert.ok(client.includes('Project → Module → Activity → Sub-Task → Sub-Sub-Task'));
    assert.ok(client.includes('<option value="SUB_ACTIVITY">Sub-Task</option>'));
  }
});



test('quality acceptance supports exactly one Activity, Task or Sub-Task with mutable parent Activity resolution', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
  const start = source.indexOf('function apiRecordQualityAcceptance(');
  const end = source.indexOf('\nfunction ', start + 10);
  const fn = source.slice(start, end < 0 ? undefined : end);
  assert.match(fn, /let activityId = String\(input\.Activity_ID/);
  assert.match(fn, /const childTargetCount = \[subActivityId, taskId\]\.filter\(Boolean\)\.length/);
  assert.match(fn, /activityId = String\(sub\.Activity_ID \|\| ''\)\.trim\(\)/);
  assert.match(fn, /activityId = taskActivityId/);
  assert.match(fn, /Execution_Node_Type: subActivityId \? 'SUB_ACTIVITY' : taskId \? 'TASK' : 'ACTIVITY'/);
  assert.match(fn, /Archived Tasks cannot receive quality acceptance/);
  assert.match(fn, /Archived Sub-Tasks cannot receive quality acceptance/);
  assert.match(fn, /Archived Activities cannot receive quality acceptance/);
});



test('quality acceptance API resolves child ancestry and rejects archived or cross-project targets at runtime', () => {
  const governance = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
  const start = governance.indexOf('function apiRecordQualityAcceptance(');
  const open = governance.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < governance.length; i++) {
    if (governance[i] === '{') depth++;
    if (governance[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  assert.ok(end > start);
  const executionRows = { SubActivities: [], Sub-Tasks: [] };
  const fn = vm.runInNewContext('(' + governance.slice(start, end) + ')', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', ACTIVITIES: 'Activities' } },
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ email: 'qa@example.com' }),
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    assertProjectAssignment_: () => {},
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    findOptionalRecordRowById_: (tab, field, id) => ({
      'SubActivities:SA-1': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'M-1' },
      'SubActivities:SA-FOREIGN': { Project_ID: 'P-2', Activity_ID: 'ACT-2' },
      'Sub-Tasks:T-1': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'M-1', Sub_Activity_ID: '' },
      'Sub-Tasks:T-ARCH': { Project_ID: 'P-1', Activity_ID: 'ACT-1', Main_WBS_ID: 'M-1', Sub_Activity_ID: '', Is_Archived: true }
    })[tab + ':' + id] || null,
    getOptionalTableRecords_: tab => executionRows[tab] || [],
    getTableRecords_: () => [],
    findRecordRowById_: (tab, field, id) => ({
      'Projects:P-1': { Project_ID: 'P-1', Progress_Method: 'Accepted Quantity-Based Accomplishment' },
      'Activities:ACT-1': { Project_ID: 'P-1' },
      'Activities:ACT-ARCH': { Project_ID: 'P-1', Is_Archived: true }
    })[tab + ':' + id] || null,
    resolveExecutionParent_: (type, id, projectId) => {
      if (type === 'ACTIVITY') return { Main_WBS_ID: 'M-1', Activity_ID: id, Sub_Activity_ID: '' };
      if (type === 'SUB_ACTIVITY') return { Main_WBS_ID: 'M-1', Activity_ID: 'ACT-1', Sub_Activity_ID: id };
      if (type === 'MAIN_WBS') return { Main_WBS_ID: id, Activity_ID: '', Sub_Activity_ID: '' };
      throw new Error('invalid parent type');
    },
    assertRecordProjectOwnership_: (row, projectId, label) => {
      if (!row) throw new Error(label + ' not found.');
      if (String(row.Project_ID) !== String(projectId)) throw new Error(label + ' belongs to another project.');
      return row;
    },
    assertGovernanceWbsReference_: () => true,
    assertGovernanceDocumentEvidence_: () => ['DOC-1'],
    governanceText_: value => String(value),
    getNowTimestamp_: () => '2026-12-04T00:00:00Z',
    recalculateProjectProgressEngine_: () => ({ projectId: 'P-1' }),
    rollbackExecutionMutationAndRecalculate_: () => {},
    saveRecordAndAuditUnderLock_: (tab, field, record) => { fn.lastRecord = record; return 'QACC-1'; }
  });
  const payload = { Accepted_Quantity: 12, Unit: 'pcs', Acceptance_Type: 'Inspection', evidenceIds: ['DOC-1'] };
  assert.equal(fn('P-1', { ...payload, Sub_Activity_ID: 'SA-1' }).success, true);
  assert.equal(fn.lastRecord.Activity_ID, 'ACT-1');
  assert.equal(fn.lastRecord.Sub_Activity_ID, 'SA-1');
  assert.equal(fn.lastRecord.Execution_Node_Type, 'SUB_ACTIVITY');
  assert.equal(fn.lastRecord.Execution_Node_ID, 'SA-1');
  assert.equal(fn('P-1', { ...payload, Task_ID: 'T-1' }).success, true);
  assert.equal(fn.lastRecord.Activity_ID, 'ACT-1');
  assert.equal(fn.lastRecord.Execution_Node_Type, 'TASK');
  assert.throws(() => fn('P-1', { ...payload, Sub_Activity_ID: 'SA-FOREIGN' }), /belongs to another project/);
  assert.throws(() => fn('P-1', { ...payload, Sub_Activity_ID: 'SA-1', Task_ID: 'T-1' }), /exactly one Activity_ID/);
  assert.throws(() => fn('P-1', { ...payload, Task_ID: 'T-ARCH' }), /Archived Sub-Tasks/);
  assert.throws(() => fn('P-1', { ...payload, Activity_ID: 'ACT-ARCH' }), /Archived Activities/);
  executionRows.SubActivities.push({ Project_ID: 'P-1', Activity_ID: 'ACT-1' });
  assert.throws(() => fn('P-1', { ...payload, Activity_ID: 'ACT-1' }), /leaf execution node/);
  executionRows.SubActivities.length = 0;
  executionRows.Sub-Tasks.push({ Project_ID: 'P-1', Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SA-1' });
  assert.throws(() => fn('P-1', { ...payload, Sub_Activity_ID: 'SA-1' }), /leaf execution node/);
});


test('progress recalculation restores Activity, Task and Sub-Task rows when the outer audit write fails', () => {
  const source = codeSource();
  const start = source.indexOf('function apiRecalculateWeightedProgress(');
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
  const tables = {
    Projects: [{ Project_ID: 'P-1', Progress_Method: 'Approved Activity Weights', Updated_At: 'before',
      Overall_Planned_Progress: 20, Overall_Actual_Progress: 10 }],
    MainWbs: [{ Project_ID: 'P-1', Main_WBS_ID: 'M-1', Planned_Progress: 20, Actual_Progress: 10 }],
    
    Activities: [{ Project_ID: 'P-1', Activity_ID: 'A-1', Actual_Progress: 10, Progress_Input_Initialized: false, Reported_Actual_Progress: '' }],
    SubActivities: [{ Project_ID: 'P-1', Sub_Activity_ID: 'SA-1', Activity_ID: 'A-1', Actual_Progress: 20, Progress_Input_Initialized: false, Reported_Actual_Progress: '' }],
    Sub-Tasks: [{ Project_ID: 'P-1', Task_ID: 'T-1', Activity_ID: 'A-1', Sub_Activity_ID: 'SA-1', Actual_Progress: 30, Progress_Input_Initialized: false, Reported_Actual_Progress: '' }],
    AuditLogs: []
  };
  const before = JSON.parse(JSON.stringify(tables));
  const context = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'MainWbs',
      ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', AUDIT_LOGS: 'AuditLogs' } },
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ isAdmin: true }),
    findRecordRowById_: (tab, field, id) => tables[tab].find(row => String(row[field]) === String(id)) || null,
    getTableRecords_: tab => tables[tab] || [],
    getOptionalTableRecords_: tab => tables[tab] || [],
    updateRecordById_: (tab, field, id, updates) => {
      const row = tables[tab].find(item => String(item[field]) === String(id));
      if (!row) throw new Error('missing ' + tab + ' record');
      Object.assign(row, updates);
    },
    batchUpdateRecordsById_: (tab, field, updates) => updates.forEach(item => {
      const row = tables[tab].find(record => String(record[field]) === String(item.id));
      if (!row) throw new Error('missing ' + tab + ' record');
      Object.assign(row, item.updates);
    }),
    recalculateProjectProgressEngine_: () => {
      tables.Activities[0].Actual_Progress = 100;
      tables.Activities[0].Progress_Input_Initialized = true;
      tables.Activities[0].Reported_Actual_Progress = 10;
      tables.SubActivities[0].Actual_Progress = 100;
      tables.SubActivities[0].Progress_Input_Initialized = true;
      tables.SubActivities[0].Reported_Actual_Progress = 20;
      tables.Sub-Tasks[0].Actual_Progress = 100;
      tables.Sub-Tasks[0].Progress_Input_Initialized = true;
      tables.Sub-Tasks[0].Reported_Actual_Progress = 30;
      tables.MainWbs[0].Actual_Progress = 100;
      tables.Projects[0].Overall_Actual_Progress = 100;
      return { success: true };
    },
    writeAuditLog_: () => { throw new Error('injected audit failure'); },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: () => {},
    getNowTimestamp_: () => 'after'
  };
  const recalculate = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => recalculate('P-1', 'Duration-Based Weighting'), /injected audit failure/);
  assert.deepEqual(tables, before);
});

test('execution re-parenting fails closed while Sub-Tasks, Quality or EVM references retain old ancestry', () => {
  const source = codeSource();
  const start = source.indexOf('function assertExecutionReparentSafe_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const tables = {
    Sub-Tasks: [{ Project_ID: 'P1', Sub_Activity_ID: 'SA-1' }],
    Progress: [], Inspections: [], Acceptance: [], NCR: [], EVM: []
  };
  const context = {
    DB_CONFIG: { TABS: {
      ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', PROGRESS_UPDATES: 'Progress', QUALITY_INSPECTIONS: 'Inspections',
      QUALITY_ACCEPTANCE: 'Acceptance', QUALITY_NCR: 'NCR', EVM_EARNED_VALUE_EVIDENCE: 'EVM'
    } },
    getOptionalTableRecords_: tab => tables[tab] || [],
    getTableRecords_: tab => tables[tab] || [],
    changeSetHasUnifiedActionReference_: () => false
  };
  const guard = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  const activitySaveStart = source.indexOf('function apiSaveActivity(');
  const subSaveStart = source.indexOf('function apiSaveSubActivity(');
  const taskSaveStart = source.indexOf('function apiSaveTask(');
  const archiveStart = source.indexOf('function apiArchiveExecutionRecord(');
  assert.ok(source.slice(activitySaveStart, subSaveStart).includes("assertExecutionReparentSafe_('ACTIVITY', requestedActivityId, String(payload.Project_ID))"));
  assert.ok(source.slice(subSaveStart, taskSaveStart).includes("assertExecutionReparentSafe_('SUB_ACTIVITY', requestedId, projectId)"));
  assert.ok(source.slice(taskSaveStart, archiveStart).includes("if (parentChanged) assertExecutionReparentSafe_('TASK', requestedId, projectId)"));
  tables.SubActivities = [{ Project_ID: 'P1', Activity_ID: 'A-1' }];
  assert.throws(() => guard('ACTIVITY', 'A-1', 'P1'), /Task records reference it/);
  tables.SubActivities = [];
  tables.EVM = [{ Project_ID: 'P1', Activity_ID: 'A-1' }];
  assert.throws(() => guard('ACTIVITY', 'A-1', 'P1'), /Earned Value evidence records reference it/);
  tables.EVM = [];
  assert.throws(() => guard('SUB_ACTIVITY', 'SA-1', 'P1'), /Sub-Task records reference it/);
  tables.Sub-Tasks = [];
  tables.Acceptance = [{ Project_ID: 'P2', Sub_Activity_ID: 'SA-1' }];
  assert.throws(() => guard('SUB_ACTIVITY', 'SA-1', 'P1'), /missing or inconsistent project ownership/);
  tables.Acceptance = [{ Project_ID: 'P1', Sub_Activity_ID: 'SA-1' }];
  assert.throws(() => guard('SUB_ACTIVITY', 'SA-1', 'P1'), /Quality Acceptance records reference it/);
  tables.Acceptance = [];
  tables.EVM = [{ Project_ID: 'P1', Task_ID: 'T-1' }];
  assert.throws(() => guard('TASK', 'T-1', 'P1'), /Earned Value evidence records reference it/);
  tables.EVM = [];
  assert.equal(guard('TASK', 'T-1', 'P1'), true);
});

test('execution child parent resolution rejects archived ancestors at every hierarchy level', () => {
  const source = codeSource();
  const start = source.indexOf('function resolveExecutionParent_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  assert.ok(start >= 0 && end > start);
  const records = {
    Projects: { P1: { Project_ID: 'P1', Project_Status: 'Active', Is_Archived: 'FALSE' } },
    Main_WBS: { M1: { Project_ID: 'P1', Is_Archived: 'TRUE' } },
    Activities: { A1: { Project_ID: 'P1', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' } },
    Sub_Activities: { S1: { Project_ID: 'P1', Activity_ID: 'A1', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' } }
  };
  const context = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'Sub_Activities' } },
    findRecordRowById_: (tab, field, id) => records[tab] && records[tab][id] || null,
    assertExecutionProjectActive_: id => {
      const project = records.Projects[id];
      if (!project) throw new Error('Project not found.');
      if (String(project.Project_Status || '').toLowerCase() === 'archived' || String(project.Is_Archived || '').toUpperCase() === 'TRUE') throw new Error('Archived projects cannot receive new or updated execution records.');
      return project;
    },
    assertRecordProjectOwnership_: (row, projectId, label) => {
      if (!row) throw new Error(label + ' not found.');
      if (String(row.Project_ID) !== String(projectId)) throw new Error(label + ' belongs to another project.');
    },
    isTruthySheetFlag_: value => value === true || String(value || '').toUpperCase() === 'TRUE'
  };
  const resolve = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => resolve('ACTIVITY', 'A1', 'P1'), /Archived Module/);
  records.Main_WBS.M1.Is_Archived = 'FALSE';
  records.Activities.A1.Is_Archived = 'TRUE';
  assert.throws(() => resolve('SUB_ACTIVITY', 'S1', 'P1'), /Archived Activity/);
  records.Activities.A1.Is_Archived = 'FALSE';
  records.Main_WBS.M1.Is_Archived = 'TRUE';
  assert.throws(() => resolve('SUB_ACTIVITY', 'S1', 'P1'), /Archived Module/);
});

test('Task and Sub-Task write APIs are authenticated, allowlisted, and parent-scoped', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  assert.match(codeSource(), /function apiSaveSubActivity\(payload\)/);
  assert.match(codeSource(), /function apiSaveTask\(payload\)/);
  assert.match(codeSource(), /function apiArchiveExecutionRecord\(/);
  assert.match(codeSource(), /resolveExecutionParent_\(parentType, parentId, projectId\)/);
  assert.match(security, /"apiSaveSubActivity"/);
  assert.match(security, /"apiSaveTask"/);
  assert.match(security, /"apiArchiveExecutionRecord"/);
  assert.match(security, /apiSaveSubActivity: \{ args: \[\{ type: 'object' \}\] \}/);
  assert.match(security, /apiSaveTask: \{ args: \[\{ type: 'object' \}\] \}/);
});



test('Task and Sub-Task writes remain enabled when Accepted Quantity-Based Accomplishment is selected', () => {
  const source = codeSource();
  for (const name of ['apiSaveSubActivity', 'apiSaveTask']) {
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
    const fn = source.slice(start, end);
    assert.doesNotMatch(fn, /writes are disabled for Accepted Quantity-Based Accomplishment/);
    assert.match(fn, /recalculateProjectProgressEngine_\(projectId\)/);
  }
});

test('both PMO interfaces expose active Task and Sub-Task entry with all supported Sub-Task parent levels', () => {
  for (const client of [ui, presentation]) {
    assert.match(client, /function setExecutionChildKind_\(kind\)/);
    assert.match(client, /function handleSaveExecutionChild_\(event\)/);
    assert.match(client, /apiSaveSubActivity\(payload\)/);
    assert.match(client, /apiSaveTask\(payload\)/);
    assert.match(client, /<option value="MAIN_WBS">Module<\/option>/);
    assert.match(client, /<option value="ACTIVITY">Activity<\/option>/);
    assert.match(client, /<option value="SUB_ACTIVITY">Task<\/option>/);
  }
});


test('V2 nested request contracts require project, parent identity, and execution record names', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  assert.match(security, /apiSaveSubActivity:[\s\S]*?Project_ID: \{ type: 'string', required: true \}[\s\S]*?Activity_ID: \{ type: 'string', required: true \}[\s\S]*?Sub_Activity_Name: \{ type: 'string', required: true \}/);
  assert.match(security, /apiSaveTask:[\s\S]*?Project_ID: \{ type: 'string', required: true \}[\s\S]*?Parent_Type: \{ type: 'string', allowEmpty: true \}[\s\S]*?Parent_ID: \{ type: 'string', allowEmpty: true \}[\s\S]*?Task_Name: \{ type: 'string', required: true \}/);
});


test('both PMO clients provide edit and archive controls for child execution records', () => {
  for (const client of [ui, presentation]) {
    assert.match(client, /function editExecutionChild_\(kind, id\)/);
    assert.match(client, /function archiveExecutionChild_\(kind, id\)/);
    assert.match(client, /executionChildActions_\('TASK', task\.Task_ID\)/);
    assert.match(client, /executionChildActions_\('SUB_ACTIVITY', sa\.Sub_Activity_ID\)/);
    assert.match(client, /apiArchiveExecutionRecord\(kind, id, APP_STATE\.selectedProjectId, true, reason\)/);
  }
});


test('parent archive and delete preflight protect active Task and Sub-Task references', () => {
  const changes = fs.readFileSync(path.join(__dirname, '..', 'ChangeSet.gs'), 'utf8');
  const source = codeSource();
  assert.match(changes, /DB_CONFIG\.TABS\.SUB_ACTIVITIES, 'Main_WBS_ID'/);
  assert.match(changes, /DB_CONFIG\.TABS\.TASKS, 'Main_WBS_ID'/);
  assert.match(changes, /DB_CONFIG\.TABS\.SUB_ACTIVITIES, 'Activity_ID'/);
  assert.match(changes, /DB_CONFIG\.TABS\.TASKS, 'Activity_ID'/);
  assert.match(source, /Archive or reassign active Activities, Tasks and Sub-Tasks before archiving this Module/);
  assert.match(source, /Archive or reassign active Tasks and Sub-Tasks before archiving this Activity/);
});



test('execution dependency creation and update roll back partial writes and audit entries on failure', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveExecutionDependency(');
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
  function exercise(initialRows, payload, expectedRows) {
    const tables = { Dependencies: initialRows.map(row => ({ ...row })), AuditLogs: [] };
    // Recreate the function so each run closes over an independent table fixture.
    const context = {
      DB_CONFIG: { TABS: { DEPENDENCIES: 'Dependencies', UNIFIED_ACTIONS: 'UnifiedActions', AUDIT_LOGS: 'AuditLogs' } },
      LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
      assertPermission_: () => ({ email: 'scheduler@example.com' }),
      findExecutionScheduleNode_: (pid, id) => ({ type: 'TASK', id: id }),
      getTableRecords_: tab => tables[tab] || [],
      isActiveDependencyRecord_: row => String(row.Is_Active || '').toUpperCase() !== 'FALSE',
      changeSetHasUnifiedActionReference_: (moduleName, id, projectId) =>
        (tables.UnifiedActions || []).some(row => String(row.Source_Module || '') === moduleName &&
          String(row.Source_Record_ID || '') === String(id) &&
          (!String(row.Project_ID || '').trim() || String(row.Project_ID).trim() === String(projectId))),
      changeSetHasUnifiedActionReference_: (moduleName, id, projectId) =>
        (tables.UnifiedActions || []).some(row => String(row.Source_Module || '') === moduleName &&
          String(row.Source_Record_ID || '') === String(id) &&
          (!String(row.Project_ID || '').trim() || String(row.Project_ID).trim() === String(projectId))),
      normalizeScheduleDependencyInput_: (type, lag) => ({ type: String(type || 'FS'), lag: Number(lag || 0) }),
      wouldCreateDependencyCycle_: () => false,
      getNowTimestamp_: () => 'now',
      insertRecordWithGeneratedId_: (tab, field, prefix, digits, record) => {
        record[field] = 'DEP-NEW';
        tables[tab].push({ ...record });
        return 'DEP-NEW';
      },
      updateRecordById_: (tab, field, id, updates) => {
        const row = tables[tab].find(item => String(item[field]) === String(id));
        const previous = { ...row };
        Object.assign(row, updates);
        return { previous, updated: { ...row } };
      },
      deleteRecordsByIds_: (tab, field, ids) => {
        tables[tab] = tables[tab].filter(row => !ids.includes(row[field]));
      },
      invalidateTableCache_: () => {},
      writeAuditLog_: (ctx, action, module, id) => {
        tables.AuditLogs.push({ Audit_ID: 'AUD-1', Action: action, Module_Name: module, Record_ID: id });
        throw new Error('injected dependency audit failure');
      }
    };
    const helperStart = database.indexOf('function assertUniqueRecordIdsForMutation_(');
    const helperEnd = database.indexOf('\nfunction ', helperStart + 1);
    assert.ok(helperStart >= 0 && helperEnd > helperStart, 'shared unique-ID preflight helper must be present');
    vm.runInNewContext(database.slice(helperStart, helperEnd), context);
    const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
    assert.throws(() => fn('P-1', payload), /injected dependency audit failure/);
    assert.deepEqual(tables.Dependencies, expectedRows);
    assert.deepEqual(tables.AuditLogs, []);
  }
  exercise([], { Predecessor_ID: 'T-1', Successor_ID: 'T-2', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 }, []);
  const original = { Dependency_ID: 'DEP-1', Project_ID: 'P-1', Predecessor_ID: 'T-1',
    Successor_ID: 'T-2', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE', Updated_By: '', Updated_At: '',
    Remarks: 'Linked via Execution Hierarchy' };
  exercise([original], { Predecessor_ID: 'T-1', Successor_ID: 'T-2', Dependency_Type: 'SS', Lag_Or_Lead_Days: 2 }, [original]);
});

test('execution dependency writes authorize project scope before looking up schedule node IDs', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveExecutionDependency(');
  const end = source.indexOf('\\nfunction ', start + 10);
  const fn = source.slice(start, end < 0 ? undefined : end);
  assert.ok(fn.indexOf("assertPermission_('Dependencies', 'create', pid)") < fn.indexOf('findExecutionScheduleNode_(pid, successorId)'));
  assert.ok(fn.indexOf("assertPermission_('Dependencies', 'edit', pid)") < fn.indexOf('findExecutionScheduleNode_(pid, successorId)'));
  assert.match(fn, /if \(!ctx\) throw new Error\('Permission denied:/);
});


test('execution child archive fails closed while active CPM dependencies reference the node', () => {
  const source = codeSource();
  const start = source.indexOf('function apiArchiveExecutionRecord(');
  const end = source.indexOf('\\nfunction ', start + 10);
  const fn = source.slice(start, end < 0 ? undefined : end);
  assert.match(fn, /dependencyReferences = \(getTableRecords_\(DB_CONFIG\.TABS\.DEPENDENCIES\)/);
  assert.match(fn, /DB_CONFIG\.TABS\.QUALITY_ACCEPTANCE/);
  assert.match(fn, /blockingAcceptanceReferences\.length/);
  assert.match(fn, /DB_CONFIG\.TABS\.EVM_EARNED_VALUE_EVIDENCE/);
  assert.match(fn, /earnedValueReferences\.length/);
  assert.match(fn, /dependencyReferences\.forEach\(row => \{/);
  assert.match(fn, /dependency reference has missing or inconsistent project ownership/);
  assert.match(fn, /isActiveDependencyRecord_\(row\)/);
  assert.ok(fn.indexOf('dependencyReferences') < fn.indexOf('saveRecordAndAuditUnderLock_'));
});


test('project baseline snapshots exclude Task and Sub-Task rows owned by other projects', () => {
  const source = codeSource();
  const start = source.indexOf('function buildProjectBaselineSnapshotUnderLock_(');
  const end = source.indexOf('\\nfunction ', start + 10);
  const fn = source.slice(start, end < 0 ? undefined : end);
  for (const field of ['subActivities', 'tasks']) {
    assert.match(fn, new RegExp(field + ': readOptionalRecords\\(DB_CONFIG\\.TABS\\.[A-Z_]+\\)\\.filter\\(r => String\\(r\\.Project_ID \\|\\| \'\'\\)\\.trim\\(\\) === pid\\)'));
  }
});



test('execution archive fails closed on missing or foreign ownership in matching Quality and EVM references', () => {
  const source = codeSource();
  const start = source.indexOf('function apiArchiveExecutionRecord(');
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
  const archiveSource = source.slice(start, end);
  function exercise(extraTables, expectedError) {
    const tables = Object.assign({
      Sub-Tasks: [], SubActivities: [], QualityAcceptance: [], ProgressUpdates: [],
      QualityInspections: [], QualityNcr: [], EarnedValueEvidence: [], Dependencies: [], UnifiedActions: [], AuditLogs: []
    }, extraTables || {});
    const context = {
      DB_CONFIG: { TABS: {
        TASKS: 'Tasks', SUB_ACTIVITIES: 'SubActivities',
        QUALITY_ACCEPTANCE: 'QualityAcceptance', PROGRESS_UPDATES: 'ProgressUpdates',
        QUALITY_INSPECTIONS: 'QualityInspections', QUALITY_NCR: 'QualityNcr',
        EVM_EARNED_VALUE_EVIDENCE: 'EarnedValueEvidence',
        DEPENDENCIES: 'Dependencies', UNIFIED_ACTIONS: 'UnifiedActions', AUDIT_LOGS: 'AuditLogs'
      } },
      LockService: { getScriptLock: () => ({
        hasLock: () => false, waitLock: () => {}, releaseLock: () => {}
      }) },
      assertPrivilegedWbsRole_: () => ({ email: 'pm@example.com' }),
      assertExecutionProjectActive_: () => true,
      findRecordRowById_: (tab, field, id) =>
        tab === 'Tasks' && id === 'T-1' ? { Task_ID: 'T-1', Project_ID: 'P-1' } : null,
      assertRecordProjectOwnership_: (row, projectId, label) => {
        if (!row) throw new Error(label + ' not found.');
        if (String(row.Project_ID) !== String(projectId)) throw new Error(label + ' belongs to another project.');
      },
      getTableRecords_: tab => tables[tab] || [],
      getOptionalTableRecords_: tab => tables[tab] || [],
      getNowTimestamp_: () => 'now',
      saveRecordAndAuditUnderLock_: () => { throw new Error('unexpected archive write after reference preflight'); },
      isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
      isActiveDependencyRecord_: row => String(row.Is_Active || '').toUpperCase() !== 'FALSE',
      changeSetHasUnifiedActionReference_: (moduleName, id, projectId) =>
        (tables.UnifiedActions || []).some(row => String(row.Source_Module || '') === moduleName &&
          String(row.Source_Record_ID || '') === String(id) &&
          (!String(row.Project_ID || '').trim() || String(row.Project_ID).trim() === String(projectId)))
    };
    const archive = vm.runInNewContext('(' + archiveSource + ')', context);
    assert.throws(() => archive('TASK', 'T-1', 'P-1', true), expectedError);
  }
  exercise({ ProgressUpdates: [
    { Project_ID: 'P-1', Task_ID: 'T-1', Progress_Update_ID: 'PU-1' }
  ] }, /Progress update record references it/);
  exercise({ ProgressUpdates: [
    { Project_ID: '', Task_ID: 'T-1', Progress_Update_ID: 'PU-1' }
  ] }, /Progress update reference has missing or inconsistent project ownership/);
  exercise({ QualityInspections: [
    { Project_ID: 'P-1', Task_ID: 'T-1', Inspection_ID: 'QI-1' }
  ] }, /Quality inspection record references it/);
  exercise({ QualityNcr: [
    { Project_ID: 'P-2', Task_ID: 'T-1', NCR_ID: 'NCR-1' }
  ] }, /Quality NCR reference has missing or inconsistent project ownership/);
  exercise({ QualityAcceptance: [
    { Project_ID: '', Task_ID: 'T-1', Status: 'Pending' }
  ] }, /Quality Acceptance reference has missing or inconsistent project ownership/);
  exercise({ QualityAcceptance: [
    { Project_ID: 'P-2', Task_ID: 'T-1', Status: 'Pending' }
  ] }, /Quality Acceptance reference has missing or inconsistent project ownership/);
  exercise({ QualityAcceptance: [
    { Project_ID: 'P-1', Task_ID: 'T-1', Status: 'Accepted' }
  ] }, /active or accepted Quality Acceptance record references it/);
  exercise({ QualityAcceptance: [
    { Project_ID: 'P-1', Task_ID: 'T-1', Status: 'Pending' }
  ] }, /active or accepted Quality Acceptance record references it/);
  exercise({ UnifiedActions: [
    { Project_ID: 'P-1', Source_Module: 'WBS_Schedule', Source_Record_ID: 'T-1' }
  ] }, /Unified Action references it/);
  exercise({ EarnedValueEvidence: [
    { Project_ID: '', Task_ID: 'T-1', Approval_Status: 'Submitted' }
  ] }, /Earned Value reference has missing or inconsistent project ownership/);
  exercise({ EarnedValueEvidence: [
    { Project_ID: 'P-1', Task_ID: 'T-1', Approval_Status: 'Submitted' }
  ] }, /submitted or approved Earned Value evidence references it/);
});


test('execution mutation rollback removes only the new record and audit entry, then recalculates prior progress', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackExecutionMutationAndRecalculate_(');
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
  function run(failRecordRollback) {
    const tables = {
      SubActivities: [{ Sub_Activity_ID: 'SA-NEW', Project_ID: 'P-1' }],
      AuditLogs: [
        { Audit_ID: 'AUD-OLD', Action: 'CREATE_SUB_ACTIVITY', Module_Name: 'WBS_Schedule', Record_ID: 'SA-NEW' },
        { Audit_ID: 'AUD-NEW', Action: 'CREATE_SUB_ACTIVITY', Module_Name: 'WBS_Schedule', Record_ID: 'SA-NEW' }
      ]
    };
    let recalculated = 0;
    const context = {
      DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } },
      updateRecordById_: () => {},
      deleteRecordsByIds_: (tab, field, ids) => {
        if (tab === 'SubActivities' && failRecordRollback) throw new Error('injected record rollback failure');
        tables[tab] = (tables[tab] || []).filter(row => !ids.map(String).includes(String(row[field])));
      },
      invalidateTableCache_: () => {},
      findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
      getTableRecords_: tab => tables[tab] || [],
      recalculateProjectProgressEngine_: () => { recalculated++; },
    };
    const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
    return { tables, get recalculated() { return recalculated; }, invoke: () => rollback(
      'SubActivities', 'Sub_Activity_ID', 'SA-NEW', 'P-1', null,
      'CREATE_SUB_ACTIVITY', ['AUD-OLD'], new Error('injected progress write failure'), 'WBS_Schedule',
      { Sub_Activity_ID: 'SA-NEW', Project_ID: 'P-1' }
    ) };
  }
  const successful = run(false);
  successful.invoke();
  assert.deepEqual(successful.tables.SubActivities, []);
  assert.deepEqual(successful.tables.AuditLogs.map(row => row.Audit_ID), ['AUD-OLD']);
  assert.equal(successful.recalculated, 1);

  const failed = run(true);
  assert.throws(() => failed.invoke(), /automatic rollback was incomplete/);
  assert.match(failed.tables.AuditLogs.map(row => row.Audit_ID).join(','), /AUD-OLD/);
  assert.equal(failed.recalculated, 1);
});



test('execution create rollback preserves a same-ID replacement instead of deleting it', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackExecutionMutationAndRecalculate_(');
  const end = source.indexOf('\nfunction findExecutionScheduleNode_(', start);
  const replacement = { Sub_Activity_ID: 'SA-NEW', Project_ID: 'P-2', Description: 'replacement row' };
  const tables = {
    SubActivities: [Object.assign({}, replacement)],
    AuditLogs: [{ Audit_ID: 'AUD-NEW', Action: 'CREATE_SUB_ACTIVITY', Module_Name: 'WBS_Schedule', Record_ID: 'SA-NEW' }]
  };
  let recordDeleteCalls = 0, recalculated = 0;
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } },
    invalidateTableCache_: () => {},
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    deleteRecordsByIds_: (tab, field, ids) => {
      if (tab === 'SubActivities') recordDeleteCalls++;
      tables[tab] = (tables[tab] || []).filter(row => !ids.map(String).includes(String(row[field])));
    },
    getTableRecords_: tab => tables[tab] || [],
    recalculateProjectProgressEngine_: () => { recalculated++; }
  };
  const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => rollback('SubActivities', 'Sub_Activity_ID', 'SA-NEW', 'P-1', null,
    'CREATE_SUB_ACTIVITY', [], new Error('injected progress failure'), 'WBS_Schedule',
    { Sub_Activity_ID: 'SA-NEW', Project_ID: 'P-1' }), /automatic rollback was incomplete.*same-ID execution row/);
  assert.deepEqual(tables.SubActivities, [replacement]);
  assert.equal(recordDeleteCalls, 0, 'a changed same-ID row must never be deleted');
  assert.deepEqual(tables.AuditLogs, []);
  assert.equal(recalculated, 1);
});

test('execution update rollback preserves unrelated same-ID edits instead of overwriting them', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackExecutionMutationAndRecalculate_(');
  const end = source.indexOf('\nfunction findExecutionScheduleNode_(', start);
  const before = { Task_ID: 'T-1', Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Parent_ID: 'A-1',
    Main_WBS_ID: 'M-1', Activity_ID: 'A-1', Sub_Activity_ID: '', Task_Name: 'Original' };
  const external = Object.assign({}, before, { Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SA-2',
    Sub_Activity_ID: 'SA-2', Activity_ID: 'A-2', Main_WBS_ID: 'M-2', Task_Name: 'External edit' });
  const tables = { Sub-Tasks: [Object.assign({}, external)], AuditLogs: [] };
  let updates = 0, recalculated = 0;
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } },
    invalidateTableCache_: () => {},
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    updateRecordById_: () => { updates++; },
    insertRecords_: () => {},
    getTableRecords_: tab => tables[tab] || [],
    deleteRecordsByIds_: (tab, field, ids) => { tables[tab] = (tables[tab] || []).filter(row => !ids.map(String).includes(String(row[field]))); },
    recalculateProjectProgressEngine_: () => { recalculated++; }
  };
  const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => rollback('Tasks', 'Task_ID', 'T-1', 'P-1', before,
    'UPDATE_TASK', [], new Error('injected progress failure'), 'WBS_Schedule',
    Object.assign({}, before, { Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SA-2',
      Sub_Activity_ID: 'SA-2', Activity_ID: 'A-2', Main_WBS_ID: 'M-2' })),
    /automatic rollback was incomplete.*matches neither the captured before-image nor this transaction after-image/);
  assert.deepEqual(tables.Sub-Tasks, [external]);
  assert.equal(updates, 0, 'a row with unrelated changes must not be overwritten');
  assert.equal(recalculated, 1);
});

test('execution mutation rollback restores the prior parent and fields after a failed re-parent roll-up', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackExecutionMutationAndRecalculate_(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const before = { Task_ID: 'T-1', Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Parent_ID: 'A-1',
    Main_WBS_ID: 'M-1', Activity_ID: 'A-1', Sub_Activity_ID: '', Task_Name: 'Install cable' };
  const tables = {
    Sub-Tasks: [Object.assign({}, before, { Parent_Type: 'SUB_ACTIVITY', Parent_ID: 'SA-2',
      Sub_Activity_ID: 'SA-2', Activity_ID: 'A-2', Main_WBS_ID: 'M-2', Task_Name: 'Changed task' })],
    AuditLogs: [
      { Audit_ID: 'AUD-OLD', Action: 'UPDATE_TASK', Module_Name: 'WBS_Schedule', Record_ID: 'T-1' },
      { Audit_ID: 'AUD-NEW', Action: 'UPDATE_TASK', Module_Name: 'WBS_Schedule', Record_ID: 'T-1' }
    ]
  };
  let recalculated = 0;
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } },
    updateRecordById_: (tab, field, id, value) => {
      const row = tables[tab].find(item => String(item[field]) === String(id));
      Object.assign(row, value);
    },
    deleteRecordsByIds_: (tab, field, ids) => {
      tables[tab] = (tables[tab] || []).filter(row => !ids.map(String).includes(String(row[field])));
    },
    invalidateTableCache_: () => {},
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    getTableRecords_: tab => tables[tab] || [],
    recalculateProjectProgressEngine_: () => { recalculated++; }
  };
  const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  rollback('Tasks', 'Task_ID', 'T-1', 'P-1', before, 'UPDATE_TASK', ['AUD-OLD'],
    new Error('injected re-parent recalculation failure'), 'WBS_Schedule', tables.Sub-Tasks[0]);
  assert.deepEqual(tables.Sub-Tasks[0], before);
  assert.deepEqual(tables.AuditLogs.map(row => row.Audit_ID), ['AUD-OLD']);
  assert.equal(recalculated, 1);
});

test('Daily Progress Log save fails closed on a stale supplied Log_ID instead of creating a duplicate', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveProgressLog(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  assert.notEqual(end, -1);
  const body = source.slice(start, end);
  assert.match(body, /const existing = rawId \? findRecordRowById_\(DB_CONFIG\.TABS\.PROGRESS_UPDATES, 'Log_ID', rawId\) : null;/);
  assert.match(body, /if \(rawId && !existing\)\s*\{\s*throw new Error\('Progress log not found:/);
  assert.ok(body.indexOf("assertPermission_('Progress', isUpdate ? 'edit' : 'create', pid)") < body.indexOf("findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', rawId)"));
  assert.ok(body.indexOf('if (rawId && !existing)') > body.indexOf("assertPermission_('Progress', isUpdate ? 'edit' : 'create', pid)"));
});

test('project-control registry, weekly report, workload, procurement and financial saves reject stale supplied IDs', () => {
  const source = codeSource();
  const cases = [
    ['apiSaveProjectControlRecord', /if \(rawId && !existing\) throw new Error\(registryKey \+ ' record not found:/],
    ['apiSaveWeeklyReport', /if \(rawId && !existing\) throw new Error\('Weekly report not found:/],
    ['apiSaveTeamWorkloadAssignment', /if \(rawId && !existing\) throw new Error\('Workload assignment not found:/],
    ['apiSaveProcurementItem', /if \(rawId && !existing\) throw new Error\('Procurement item not found:/],
    ['apiSaveFinancialItem', /if \(rawId && !existing\) throw new Error\('Financial item not found:/]
  ];
  cases.forEach(([name, guard]) => {
    const start = source.indexOf('function ' + name + '(');
    assert.notEqual(start, -1, name + ' must exist');
    const open = source.indexOf('{', start);
    let depth = 0, end = -1;
    for (let i = open; i < source.length; i++) {
      if (source[i] === '{') depth++;
      if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    assert.notEqual(end, -1, name + ' must be complete');
    assert.match(source.slice(start, end), guard, name + ' must not turn a stale update into a create');
  });
});

test('Module and Activity updates fail closed on stale IDs after project-scoped authorization', () => {
  const source = codeSource();
  const mainStart = source.indexOf('function apiSaveMainWbs(payload)');
  const mainEnd = source.indexOf('\nfunction apiSaveActivity(', mainStart);
  const main = source.slice(mainStart, mainEnd);
  assert.ok(main.indexOf('assertPrivilegedWbsRole_') < main.indexOf('findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS'));
  assert.match(main, /requestedMainWbsId && !existing\) throw new Error\('Module record not found\.'/);

  const activityStart = source.indexOf('function apiSaveActivity(payload)');
  const activityEnd = source.indexOf('\nfunction ', activityStart + 20);
  const activity = source.slice(activityStart, activityEnd);
  assert.ok(activity.indexOf("assertPermission_('Schedule_Activities', 'edit'") < activity.indexOf("findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES"));
  assert.match(activity, /requestedActivityId && !existing\) throw new Error\('Activity record not found\.'/);
});


test('Module and Activity archive preflight blocks governed cross-module references', () => {
  const source = codeSource();
  const start = source.indexOf('function assertWbsArchiveReferenceSafe_(');
  const end = source.indexOf('\nfunction apiSetWbsRecordArchived(', start);
  assert.ok(start >= 0 && end > start, 'archive reference preflight helper must exist');
  const tabs = [
    'PROGRESS_UPDATES', 'FINANCIAL', 'TEAM_WORKLOAD', 'RISKS',
    'QUALITY_INSPECTIONS', 'QUALITY_ACCEPTANCE', 'QUALITY_NCR',
    'EVM_EARNED_VALUE_EVIDENCE', 'DEPENDENCIES'
  ];
  const tabNames = Object.fromEntries(tabs.map(key => [key, key]));
  const context = {
    DB_CONFIG: { TABS: tabNames },
    rows: {},
    getOptionalTableRecords_: name => context.rows[name] || [],
    getTableRecords_: name => context.rows[name] || [],
    isActiveDependencyRecord_: row => row.Is_Active !== false && row.Is_Active !== 'FALSE',
    changeSetHasUnifiedActionReference_: () => false
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);

  context.rows.FINANCIAL = [{ Project_ID: 'P-1', Main_WBS_ID: 'W-1' }];
  assert.throws(() => context.assertWbsArchiveReferenceSafe_('main', 'W-1', 'P-1'), /Financial Monitoring record references it/);

  context.rows = { QUALITY_ACCEPTANCE: [{ Activity_ID: 'A-1', Project_ID: '' }] };
  assert.throws(() => context.assertWbsArchiveReferenceSafe_('activity', 'A-1', 'P-1'), /missing or inconsistent project ownership/);

  context.rows = { DEPENDENCIES: [{ Project_ID: 'P-1', Predecessor_ID: 'A-1', Successor_ID: 'A-2', Is_Active: true }] };
  assert.throws(() => context.assertWbsArchiveReferenceSafe_('activity', 'A-1', 'P-1'), /active schedule dependencies/);

  context.rows = {};
  assert.equal(context.assertWbsArchiveReferenceSafe_('activity', 'A-1', 'P-1'), true);
  const archiveStart = source.indexOf('function apiSetWbsRecordArchived(');
  const archiveEnd = source.indexOf('\nfunction ', archiveStart + 1);
  const archiveBody = source.slice(archiveStart, archiveEnd);
  assert.ok(archiveBody.includes('assertWbsArchiveReferenceSafe_(type, recordId, pid)'));
});


test('permanent user deletion fails closed while Sub-Tasks, Unified Actions or Quality Actions retain user foreign keys', () => {
  const source = codeSource();
  const start = source.indexOf('function assertUserDeletionHasNoGovernedReferences_(');
  const end = source.indexOf('\nfunction apiAdminDeleteUser(', start);
  assert.ok(start >= 0 && end > start, 'user reference preflight helper must exist');
  const tables = { Sub-Tasks: [], Unified_Actions: [], Quality_Actions: [], Change_Approvals: [] };
  const context = {
    DB_CONFIG: { TABS: { TASKS: 'Tasks', UNIFIED_ACTIONS: 'Unified_Actions', QUALITY_ACTIONS: 'Quality_Actions', CHANGE_APPROVALS: 'Change_Approvals' } },
    getOptionalTableRecords_: tab => tables[tab] || [],
    getTableRecords_: tab => tables[tab] || []
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);
  assert.equal(context.assertUserDeletionHasNoGovernedReferences_('U-1'), true);
  for (const [tab, field] of [
    ['Tasks', 'Assigned_To_User_ID'],
    ['Unified_Actions', 'Owner_User_ID'],
    ['Quality_Actions', 'Owner_User_ID']
  ]) {
    tables[tab] = [{ [field]: 'U-1' }];
    assert.throws(() => context.assertUserDeletionHasNoGovernedReferences_('U-1'), /reassign the governed record first or deactivate the user/);
    tables[tab] = [];
  }
  for (const [tab, field] of [
    ['Tasks', 'Assigned_To_Email'],
    ['Unified_Actions', 'Owner_Email'],
    ['Quality_Actions', 'Owner_Email']
  ]) {
    tables[tab] = [{ [field]: 'user@example.test' }];
    assert.throws(() => context.assertUserDeletionHasNoGovernedReferences_('U-1', 'USER@example.test'), /reassign the governed record first or deactivate the user/);
    tables[tab] = [];
  }
  tables.Change_Approvals = [{ Assigned_To: 'USER@example.test', Status: 'Pending' }];
  assert.throws(() => context.assertUserDeletionHasNoGovernedReferences_('U-1', 'user@example.test'), /pending Change Approval/);
  tables.Change_Approvals = [{ Assigned_To: 'user@example.test', Status: 'Approved' }];
  assert.equal(context.assertUserDeletionHasNoGovernedReferences_('U-1', 'user@example.test'), true);
  const deleteStart = source.indexOf('function apiAdminDeleteUser(');
  const deleteEnd = source.indexOf('\nfunction ', deleteStart + 1);
  const deleteBody = source.slice(deleteStart, deleteEnd);
  assert.ok(deleteBody.indexOf('assertUserDeletionHasNoGovernedReferences_(id)') < deleteBody.indexOf('deleteRecordsByIds_(DB_CONFIG.TABS.USERS'));
});


test('document deletion fails closed while governance, quality or EVM evidence references remain', () => {
  const source = codeSource();
  const start = source.indexOf('function assertDocumentRecordDeleteSafe_(');
  const end = source.indexOf('\nfunction apiDeleteProjectControlRecord(', start);
  assert.ok(start >= 0 && end > start, 'document reference preflight helper must exist');
  const tabs = [
    'CHANGE_REQUESTS', 'UNIFIED_ACTIONS', 'QUALITY_INSPECTIONS', 'QUALITY_NCR',
    'QUALITY_ACTIONS', 'QUALITY_ACCEPTANCE', 'EVM_EARNED_VALUE_EVIDENCE',
    'EVM_ACTUAL_COSTS', 'EVM_PERIOD_CONTROLS', 'DOCUMENT_REGISTER'
  ];
  const names = Object.fromEntries(tabs.map(key => [key, key]));
  const rows = {};
  const context = {
    DB_CONFIG: { TABS: names },
    getOptionalTableRecords_: tab => rows[tab] || [],
    getTableRecords_: tab => rows[tab] || []
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);
  assert.equal(context.assertDocumentRecordDeleteSafe_('DOC-1', 'P-1'), true);
  rows.UNIFIED_ACTIONS = [{ Project_ID: 'P-1', Evidence_Document_IDs_JSON: '["DOC-1"]' }];
  assert.throws(() => context.assertDocumentRecordDeleteSafe_('DOC-1', 'P-1'), /Unified Action record references its Document_Record_ID/);
  rows.UNIFIED_ACTIONS = [{ Project_ID: '', Evidence_Document_IDs_JSON: '["DOC-1"]' }];
  assert.throws(() => context.assertDocumentRecordDeleteSafe_('DOC-1', 'P-1'), /missing or inconsistent project ownership/);
  rows.UNIFIED_ACTIONS = [];
  rows.EVM_ACTUAL_COSTS = [{ Project_ID: 'P-1', Evidence_Document_IDs_JSON: '[{"Document_Record_ID":"DOC-1"}]' }];
  assert.throws(() => context.assertDocumentRecordDeleteSafe_('DOC-1', 'P-1'), /Actual Cost evidence record references/);
  rows.EVM_ACTUAL_COSTS = [];
  rows.QUALITY_NCR = [{ Project_ID: 'P-1', Closure_Evidence_JSON: '{invalid-json' }];
  assert.throws(() => context.assertDocumentRecordDeleteSafe_('DOC-1', 'P-1'), /metadata is malformed/);
  const deleteStart = source.indexOf('function apiDeleteProjectControlRecord(');
  const deleteEnd = source.indexOf('\nfunction ', deleteStart + 1);
  const deleteBody = source.slice(deleteStart, deleteEnd);
  assert.ok(deleteBody.indexOf('assertDocumentRecordDeleteSafe_(recordId, pid)') < deleteBody.indexOf('deleteRecordWithAuditRollbackUnderLock_'));
});


test('registry deletion preserves Change Approval, EVM baseline and Quality dependency records', () => {
  const source = codeSource();
  const start = source.indexOf('function assertGovernedRegistryRecordDeleteSafe_(');
  const end = source.indexOf('\nfunction apiDeleteProjectControlRecord(', start);
  assert.ok(start >= 0 && end > start, 'governed registry delete preflight helper must exist');
  const tabs = {
    CHANGE_APPROVALS: 'Change_Approvals',
    DOCUMENT_REGISTER: 'Document_Register',
    MAIN_WBS: 'Main_WBS', ACTIVITIES: 'Activities',
    SUB_ACTIVITIES: 'Sub_Activities', TASKS: 'Tasks',
    CHANGE_REQUESTS: 'Change_Requests',
    EVM_COST_BASELINES: 'EVM_Cost_Baselines',
    CHANGE_SET_JOURNAL: 'Change_Set_Journal',
    QUALITY_NCR: 'Quality_NCR',
    QUALITY_ACTIONS: 'Quality_Actions',
    QUALITY_INSPECTIONS: 'Quality_Inspections',
    QUALITY_ACCEPTANCE: 'Quality_Acceptance',
    EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence'
  };
  const rows = {};
  const context = {
    DB_CONFIG: { TABS: tabs },
    changeSetHasProjectReference_: (tab, field, id, pid) => (rows[tab] || []).some(row =>
      String(row[field] || '') === id && String(row.Project_ID || '') === pid)
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);
  assert.equal(context.assertGovernedRegistryRecordDeleteSafe_('Change_Requests', 'CR-1', 'P-1', {}), true);
  for (const [tab, field, ownerTab, label] of [
    ['Change_Requests', 'Change_Request_ID', 'Change_Approvals', 'Change Approval'],
    ['Change_Requests', 'Source_Change_Request_ID', 'EVM_Cost_Baselines', 'EVM cost baseline'],
    ['Change_Requests', 'Change_Request_ID', 'Change_Set_Journal', 'Change-set journal'],
    ['Quality_Inspections', 'Inspection_ID', 'Quality_NCR', 'Quality NCR'],
    ['Quality_NCR', 'NCR_ID', 'Quality_Actions', 'Quality Action']
  ]) {
    const targetTab = tab === 'Change_Requests' ? 'Change_Requests' : tab;
    const referenceTab = ownerTab;
    const refField = field;
    rows[referenceTab] = [{ Project_ID: 'P-1', [refField]: 'REC-1' }];
    assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_(targetTab, 'REC-1', 'P-1', {}), new RegExp(label));
    rows[referenceTab] = [];
  }
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Change_Approvals', 'APP-1', 'P-1', {}), /cannot be permanently deleted/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Quality_Acceptance', 'ACC-1', 'P-1', {}), /Quality Acceptance records are progress evidence/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Document_Register', 'DOC-1', 'P-1', { Status: 'Approved' }), /Approved document revisions are immutable/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Change_Requests', 'CR-1', 'P-1', { Status: 'Approved' }), /Submitted or decided Change Requests/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Quality_Inspections', 'INSP-1', 'P-1', { Status: 'Accepted' }), /Accepted Quality Inspection records are immutable/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Document_Register', 'DOC-2', 'P-1', { Status: 'approved' }), /Approved document revisions are immutable/);
  assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_('Change_Requests', 'CR-2', 'P-1', { Status: 'in review' }), /Submitted or decided Change Requests/);
  for (const tab of ['Main_WBS', 'Activities', 'Sub_Activities', 'Tasks']) {
    assert.throws(() => context.assertGovernedRegistryRecordDeleteSafe_(tab, 'NODE-1', 'P-1', {}),
      /dedicated archive\/delete workflows/);
  }
  const deleteStart = source.indexOf('function apiDeleteProjectControlRecord(');
  const deleteEnd = source.indexOf('\nfunction ', deleteStart + 1);
  const deleteBody = source.slice(deleteStart, deleteEnd);
  assert.ok(deleteBody.indexOf('assertGovernedRegistryRecordDeleteSafe_(cfg.tab, recordId, pid, existing)') < deleteBody.indexOf('deleteRecordWithAuditRollbackUnderLock_'));
});


test('Module deletion recalculates progress and restores its record/audit if recalculation fails', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackDeletedWbsRecordAndRecalculate_(');
  const end = source.indexOf('\nfunction apiDeleteWbsRecord(', start);
  assert.ok(start >= 0 && end > start, 'WBS delete rollback helper must exist');
  let stored = null;
  let audit = [
    { Audit_ID: 'AUD-OLD', Action: 'DELETE_WBS_RECORD', Module_Name: 'WBS_Structure', Record_ID: 'MW-1' },
    { Audit_ID: 'AUD-NEW', Action: 'DELETE_WBS_RECORD', Module_Name: 'WBS_Structure', Record_ID: 'MW-1' }
  ];
  let recalculations = 0;
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    findRecordRowById_: () => stored,
    insertRecords_: (tab, rows) => { stored = { ...rows[0] }; },
    invalidateTableCache_: () => {},
    getTableRecords_: () => audit,
    deleteRecordsByIds_: (tab, field, ids) => { audit = audit.filter(row => !ids.includes(row[field])); },
    recalculateProjectProgressEngine_: () => { recalculations++; return { overallActual: 42 }; }
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end), context);
  const original = { Main_WBS_ID: 'MW-1', Project_ID: 'P-1', Is_Archived: 'FALSE', Module_Name: 'Network Build' };
  context.rollbackDeletedWbsRecordAndRecalculate_('Main_WBS', 'Main_WBS_ID', 'MW-1', 'P-1',
    original, ['AUD-OLD'], new Error('roll-up failed'));
  assert.equal(stored.Main_WBS_ID, 'MW-1');
  assert.equal(stored.Project_ID, 'P-1');
  assert.deepEqual(audit.map(row => row.Audit_ID), ['AUD-OLD']);
  assert.equal(recalculations, 1);
  const deleteStart = source.indexOf('function apiDeleteWbsRecord(');
  const deleteEnd = source.indexOf('\nfunction ', deleteStart + 1);
  const deleteBody = source.slice(deleteStart, deleteEnd);
  assert.match(deleteBody, /type === 'activity' \|\| type === 'main'/);
  assert.match(deleteBody, /rollbackDeletedWbsRecordAndRecalculate_/);
});


test('WBS delete rollback preserves a same-ID replacement row instead of accepting it as restored', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackDeletedWbsRecordAndRecalculate_(');
  const end = source.indexOf('\nfunction apiDeleteWbsRecord(', start);
  const replacement = { Main_WBS_ID: 'MW-1', Project_ID: 'P-2', Is_Archived: 'FALSE', Module_Name: 'Replacement' };
  let stored = Object.assign({}, replacement);
  let recalculations = 0;
  const audit = [{ Audit_ID: 'AUD-NEW', Action: 'DELETE_WBS_RECORD', Module_Name: 'WBS_Structure', Record_ID: 'MW-1' }];
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    findRecordRowById_: () => stored,
    insertRecords_: () => { throw new Error('must not overwrite replacement'); },
    invalidateTableCache_: () => {},
    getTableRecords_: () => audit,
    deleteRecordsByIds_: (tab, field, ids) => { for (let i=audit.length-1;i>=0;i--) if(ids.includes(audit[i][field])) audit.splice(i,1); },
    recalculateProjectProgressEngine_: () => { recalculations++; }
  };
  const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => rollback('Main_WBS', 'Main_WBS_ID', 'MW-1', 'P-1',
    { Main_WBS_ID: 'MW-1', Project_ID: 'P-1', Is_Archived: 'FALSE', Module_Name: 'Original' },
    [], new Error('roll-up failed')), /automatic rollback was incomplete.*replacement row/);
  assert.deepEqual(stored, replacement);
  assert.deepEqual(audit, []);
  assert.equal(recalculations, 1);
});

test('WBS delete rollback verifies the restored before-image after reinsertion', () => {
  const source = codeSource();
  const start = source.indexOf('function rollbackDeletedWbsRecordAndRecalculate_(');
  const end = source.indexOf('\nfunction apiDeleteWbsRecord(', start);
  const original = { Main_WBS_ID: 'MW-2', Project_ID: 'P-1', Is_Archived: 'FALSE', Module_Name: 'Original' };
  let stored = null, recalculations = 0;
  const context = {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    findRecordRowById_: () => stored,
    insertRecords_: () => { stored = Object.assign({}, original); },
    invalidateTableCache_: () => {},
    getTableRecords_: () => [],
    deleteRecordsByIds_: () => {},
    recalculateProjectProgressEngine_: () => { recalculations++; }
  };
  const rollback = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  rollback('Main_WBS', 'Main_WBS_ID', 'MW-2', 'P-1', original, [], new Error('roll-up failed'));
  assert.deepEqual(stored, original);
  assert.equal(recalculations, 1);
});

test('execution restore rejects stale stored ancestry and repairs missing legacy ancestry from the resolved parent', () => {
  const source = codeSource();
  const start = source.indexOf('function apiArchiveExecutionRecord(');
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
  const archiveSource = source.slice(start, end);
  function exercise(type, existing, resolvedParent, shouldWrite) {
    let savedUpdates = null;
    const context = {
      DB_CONFIG: { TABS: { SUB_ACTIVITIES: 'SubActivities', TASKS: 'Tasks', AUDIT_LOGS: 'AuditLogs' } },
      LockService: { getScriptLock: () => ({
        hasLock: () => false, waitLock: () => {}, releaseLock: () => {}
      }) },
      assertPrivilegedWbsRole_: () => ({ email: 'pm@example.com' }),
      assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
      findRecordRowById_: () => existing,
      assertRecordProjectOwnership_: () => true,
      resolveExecutionParent_: () => resolvedParent,
      getTableRecords_: () => [],
      getNowTimestamp_: () => 'now',
      saveRecordAndAuditUnderLock_: (tab, idField, updates) => { savedUpdates = updates; },
      recalculateProjectProgressEngine_: () => ({ success: true })
    };
    const archive = vm.runInNewContext('(' + archiveSource + ')', context);
    return { result: archive(type, type === 'TASK' ? 'T-1' : 'SA-1', 'P-1', false), savedUpdates, shouldWrite };
  }

  assert.throws(() => exercise('TASK', {
    Task_ID: 'T-1', Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Parent_ID: 'A-1',
    Main_WBS_ID: 'MW-OLD', Activity_ID: 'A-1', Sub_Activity_ID: ''
  }, {
    Parent_Type: 'ACTIVITY', Parent_ID: 'A-1', Main_WBS_ID: 'MW-1',
    Activity_ID: 'A-1', Sub_Activity_ID: ''
  }), /stored Main_WBS_ID ancestry does not match its resolved parent/);

  const task = exercise('TASK', {
    Task_ID: 'T-1', Project_ID: 'P-1', Parent_Type: 'ACTIVITY', Parent_ID: 'A-1',
    Main_WBS_ID: '', Activity_ID: '', Sub_Activity_ID: ''
  }, {
    Parent_Type: 'ACTIVITY', Parent_ID: 'A-1', Main_WBS_ID: 'MW-1',
    Activity_ID: 'A-1', Sub_Activity_ID: ''
  });
  assert.equal(task.savedUpdates.Main_WBS_ID, 'MW-1');
  assert.equal(task.savedUpdates.Activity_ID, 'A-1');
  assert.equal(task.savedUpdates.Parent_Type, 'ACTIVITY');
  assert.equal(task.savedUpdates.Parent_ID, 'A-1');

  const subActivity = exercise('SUB_ACTIVITY', {
    Sub_Activity_ID: 'SA-1', Project_ID: 'P-1', Activity_ID: 'A-1', Main_WBS_ID: ''
  }, {
    Parent_Type: 'ACTIVITY', Parent_ID: 'A-1', Main_WBS_ID: 'MW-1',
    Activity_ID: 'A-1', Sub_Activity_ID: ''
  });
  assert.equal(subActivity.savedUpdates.Main_WBS_ID, 'MW-1');
  assert.equal(subActivity.savedUpdates.Activity_ID, 'A-1');
});

test('ordinary Task and Sub-Task saves cannot implicitly restore archived records', () => {
  const source = codeSource();
  const subStart = source.indexOf('function apiSaveSubActivity(');
  const taskStart = source.indexOf('function apiSaveTask(');
  const archiveStart = source.indexOf('function apiArchiveExecutionRecord(');
  const subSource = source.slice(subStart, taskStart);
  const taskSource = source.slice(taskStart, archiveStart);
  assert.match(subSource, /if \(existing && isTruthySheetFlag_\(existing\.Is_Archived\)\)\s*\{\s*throw new Error\('Archived Tasks cannot be edited through the ordinary save endpoint; restore the Task first\.'/);
  assert.match(taskSource, /if \(existing && isTruthySheetFlag_\(existing\.Is_Archived\)\)\s*\{\s*throw new Error\('Archived Sub-Tasks cannot be edited through the ordinary save endpoint; restore the Sub-Task first\.'/);
  assert.ok(subSource.indexOf('Archived Tasks cannot be edited') < subSource.indexOf("Is_Archived: 'FALSE'"));
  assert.ok(taskSource.indexOf('Archived Sub-Tasks cannot be edited') < taskSource.indexOf("Is_Archived: 'FALSE'"));
});

test('Activity update captures audit IDs before writes and Activity create captures them after ID generation', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveActivity(payload)');
  const end = source.indexOf('function assertExecutionReparentSafe_(', start);
  const fn = source.slice(start, end);
  const updateAuditSnapshot = fn.indexOf('if (isUpdate) {\n      priorAuditIds =');
  const createAuditSnapshot = fn.indexOf('if (!isUpdate) {\n        priorAuditIds =');
  const activityWrite = fn.indexOf('updateRecordById_(DB_CONFIG.TABS.ACTIVITIES');
  const activityInsert = fn.indexOf('insertRecordWithGeneratedId_(DB_CONFIG.TABS.ACTIVITIES');
  assert.ok(updateAuditSnapshot >= 0 && activityWrite > updateAuditSnapshot,
    'Activity update audit IDs must be captured before its first write');
  assert.ok(activityInsert >= 0 && createAuditSnapshot > activityInsert,
    'Activity create audit IDs must be captured after the generated Activity_ID is known');
});

test('Presentation Gantt stays aligned with the main client calendar and earned-weight controls', () => {
  for (const client of [ui, presentation]) {
    assert.match(client, /Project Work Calendar — Administrator Setup/);
    assert.match(client, /function loadProjectCalendarStatus_\(\)/);
    assert.match(client, /function saveProjectCalendarFromGantt_\(event\)/);
    assert.match(client, /gantt-earned-weight-val/);
    const start = client.indexOf('function renderInteractiveGantt()');
    const end = client.indexOf('function getGanttCpmActivity_(', start);
    const renderer = client.slice(start, end);
    assert.match(renderer, /r\.assignedWeight/);
    assert.match(renderer, /r\.earnedWeight/);
    assert.match(client, /Total Earned Weight/);
    assert.match(renderer, /gantt-earned-weight-val/);
  }
});


test('CPM output retains inferred immediate parent metadata for legacy Sub-Tasks', () => {
  const source = codeSource();
  const start = source.indexOf('function buildAppsScriptExecutionCpmSummary_(');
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
  let capturedNodes = [];
  const cpm = vm.runInNewContext('(' + source.slice(start, end) + ')', {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS' } },
    getTableRecords_: () => [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1', Is_Archived: 'FALSE' }],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    assertExecutionChildOwnership_: () => true,
    resolveExecutionParent_: (type, id) => {
      if (type === 'ACTIVITY') return { Main_WBS_ID: 'MW-1', Activity_ID: id, Sub_Activity_ID: '' };
      throw new Error('Unexpected parent type: ' + type);
    },
    buildAppsScriptCpmSummary_: nodes => {
      capturedNodes = nodes;
      return { available: true, criticalActivityIds: [], activities: nodes.map(node => ({ activityId: node.Activity_ID })) };
    },
    calculateDurationDays_: () => 1
  });
  const result = cpm(
    [{ Project_ID: 'P-1', Activity_ID: 'A-1', Main_WBS_ID: 'MW-1', Activity_Name: 'Activity', Baseline_Duration: 5 }],
    [],
    [{ Project_ID: 'P-1', Task_ID: 'T-1', Task_Name: 'Legacy Sub-Task', Main_WBS_ID: 'MW-1',
      Activity_ID: 'A-1', Sub_Activity_ID: '', Baseline_Duration: 2 }],
    [],
    'P-1'
  );
  const taskNode = result.activities.find(row => row.activityId === 'T-1');
  assert.ok(taskNode);
  assert.equal(taskNode.parentType, 'ACTIVITY');
  assert.equal(taskNode.parentId, 'A-1');
  assert.equal(capturedNodes.find(row => row.Activity_ID === 'T-1').Node_Parent_Type, 'ACTIVITY');
});


test('execution dependency update restores a before-image when the Sheets write partially persists then throws', () => {
  const source = codeSource();
  const start = source.indexOf('function apiSaveExecutionDependency(');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  assert.ok(end > start);
  const original = { Dependency_ID: 'DEP-1', Project_ID: 'P-1', Predecessor_ID: 'T-1', Successor_ID: 'T-2',
    Dependency_Type: 'FS', Lag_Or_Lead_Days: 0, Is_Active: 'TRUE', Updated_By: '', Updated_At: '',
    Remarks: 'Linked via Execution Hierarchy' };
  const tables = { Dependencies: [{ ...original }], AuditLogs: [] };
  let failPartialUpdate = true;
  const context = {
    DB_CONFIG: { TABS: { DEPENDENCIES: 'Dependencies', UNIFIED_ACTIONS: 'UnifiedActions', AUDIT_LOGS: 'AuditLogs' } },
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ email: 'scheduler@example.com' }),
    findExecutionScheduleNode_: (pid, id) => ({ type: 'TASK', id }),
    getTableRecords_: tab => tables[tab] || [],
    isActiveDependencyRecord_: row => String(row.Is_Active || '').toUpperCase() !== 'FALSE',
    normalizeScheduleDependencyInput_: (type, lag) => ({ type: String(type || 'FS'), lag: Number(lag || 0) }),
    wouldCreateDependencyCycle_: () => false,
    getNowTimestamp_: () => 'now',
    updateRecordById_: (tab, field, id, updates) => {
      const row = tables[tab].find(item => String(item[field]) === String(id));
      const previous = { ...row };
      Object.assign(row, updates);
      if (failPartialUpdate) { failPartialUpdate = false; throw new Error('partial dependency write'); }
      return { previous, updated: { ...row } };
    },
    deleteRecordsByIds_: (tab, field, ids) => { tables[tab] = tables[tab].filter(row => !ids.includes(row[field])); },
    invalidateTableCache_: () => {},
    writeAuditLog_: () => {}
  };
  const helperStart = database.indexOf('function assertUniqueRecordIdsForMutation_(');
  const helperEnd = database.indexOf('\nfunction ', helperStart + 1);
  assert.ok(helperStart >= 0 && helperEnd > helperStart, 'shared unique-ID preflight helper must be present');
  vm.runInNewContext(database.slice(helperStart, helperEnd), context);
  const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', context);
  assert.throws(() => fn('P-1', { Predecessor_ID: 'T-1', Successor_ID: 'T-2', Dependency_Type: 'SS', Lag_Or_Lead_Days: 2 }), /partial dependency write/);
  assert.deepEqual(tables.Dependencies, [original]);
});
