'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const truthy = value => ['TRUE', '1', 'YES', 'Y'].includes(String(value || '').trim().toUpperCase());
const activeDependency = row => row.Is_Active === undefined || row.Is_Active === '' || truthy(row.Is_Active);

test('Schedule_Dependencies is authoritative and conflicts are reported without mutation', () => {
  const projectId = 'PRJ-DEP';
  const tasks = [
    { Activity_ID: 'T-A', Project_ID: projectId, Predecessor_ID: '' },
    { Activity_ID: 'T-B', Project_ID: projectId, Predecessor_ID: 'T-LEGACY' },
    { Activity_ID: 'T-C', Project_ID: projectId, Predecessor_ID: '' },
    { Activity_ID: 'T-D', Project_ID: projectId, Predecessor_ID: 'T-A' },
    { Activity_ID: 'T-E', Project_ID: projectId, Predecessor_ID: '' }
  ];
  const dependencies = [
    { Dependency_ID: 'D-1', Project_ID: projectId, Predecessor_ID: 'T-A', Successor_ID: 'T-B', Dependency_Type: 'FS', Is_Active: 'TRUE' },
    { Dependency_ID: 'D-2', Project_ID: projectId, Predecessor_ID: 'T-A', Successor_ID: 'T-C', Dependency_Type: 'FS', Is_Active: 'TRUE' },
    { Dependency_ID: 'D-3', Project_ID: projectId, Predecessor_ID: 'T-B', Successor_ID: 'T-C', Dependency_Type: 'SS', Is_Active: 'TRUE' },
    { Dependency_ID: 'D-4', Project_ID: projectId, Predecessor_ID: 'MISSING', Successor_ID: 'T-E', Dependency_Type: 'FS', Is_Active: 'TRUE' }
  ];
  const beforeTasks = JSON.stringify(tasks), beforeDeps = JSON.stringify(dependencies);
  const project = loadFunction(code, 'buildScheduleDependencyProjection_', {
    isTruthySheetFlag_: truthy,
    isActiveDependencyRecord_: activeDependency
  });
  const result = project(projectId, tasks, dependencies);
  assert.equal(result.relationBySuccessor['T-B'].Predecessor_ID, 'T-A');
  assert.equal(result.statusBySuccessor['T-B'], 'TASK_MIRROR_MISMATCH');
  assert.equal(result.conflictBySuccessor['T-B'], false);
  assert.equal(result.statusBySuccessor['T-C'], 'MULTIPLE_ACTIVE_RELATIONS');
  assert.equal(result.conflictBySuccessor['T-C'], true);
  assert.equal(result.statusBySuccessor['T-D'], 'LEGACY_MIRROR_ONLY');
  assert.equal(result.conflictBySuccessor['T-D'], false);
  assert.equal(result.statusBySuccessor['T-E'], 'INVALID_ACTIVE_RELATION');
  assert.equal(result.conflictBySuccessor['T-E'], true);
  assert.equal(result.conflictCount, 2);
  assert.equal(JSON.stringify(tasks), beforeTasks);
  assert.equal(JSON.stringify(dependencies), beforeDeps);
});

test('Task dependency payload blocks ambiguous rows and preserves legacy-only mirrors', () => {
  const normalize = loadFunction(code, 'normalizeTaskDependencyPayload_', {});
  const active = [{ Predecessor_ID: 'T-A', Dependency_Type: 'FS', Lag_Or_Lead_Days: 2 }];
  const legacyOnly = { Activity_ID: 'T-B', Predecessor_ID: 'T-LEGACY', Dependency_Type: 'SS', Lag_Or_Lead_Days: 1 };
  assert.throws(() => normalize({}, legacyOnly, [active[0], active[0]]), /multiple active Schedule_Dependencies/);
  assert.throws(() => normalize({ Dependency_Relation: { Predecessor_ID: '' } }, legacyOnly, []), /legacy Task predecessor/);
  const preserved = normalize({}, legacyOnly, []);
  assert.equal(preserved.predecessorId, 'T-LEGACY');
  assert.equal(preserved.shouldSync, false);
  const explicitLegacyResolution = normalize({ Dependency_Relation: { Predecessor_ID: 'T-A', Dependency_Type: 'FS', Lag_Or_Lead_Days: 0 } }, legacyOnly, []);
  assert.equal(explicitLegacyResolution.predecessorId, 'T-A');
  assert.equal(explicitLegacyResolution.shouldSync, true);
  const canonical = normalize({ Dependency_Relation: { Predecessor_ID: 'T-A', Dependency_Type: 'SS', Lag_Or_Lead_Days: '-2' } }, null, []);
  assert.equal(canonical.predecessorId, 'T-A');
  assert.equal(canonical.dependencyType, 'SS');
  assert.equal(canonical.lagDays, -2);
  assert.equal(canonical.shouldSync, true);
  assert.throws(() => normalize({ Dependency_Relation: { Predecessor_ID: 'T-A', Dependency_Type: 'BAD' } }, null, []), /Dependency_Type must be/);
});

test('WBS schedule and Gantt APIs expose canonical relation and reconciliation diagnostics', () => {
  const schedule = extractFunction(code, 'apiGetProjectWbsAndSchedule');
  const gantt = extractFunction(code, 'apiGetGanttAndBaselines');
  assert.match(schedule, /buildScheduleDependencyProjection_\(pid, activities, allDependencyRows\)/);
  assert.match(schedule, /Predecessor_ID: relation \? String\(relation\.Predecessor_ID/);
  assert.match(schedule, /Legacy_Predecessor_ID/);
  assert.match(schedule, /Dependency_Conflict/);
  assert.match(schedule, /dependencyIntegrity/);
  assert.match(gantt, /buildScheduleDependencyProjection_\(pid, activities, allDependencyRows\)/);
  assert.ok(gantt.indexOf('const dependencyProjection') < gantt.indexOf('const effectiveActivities'), 'dependency projection must be initialized before Task mapping');
  assert.match(gantt, /dependencyIntegrity/);
});

test('Task save journals dependency stages and rejects relation-set drift before dependency writes', () => {
  const save = extractFunction(code, 'apiSaveActivityLocked_');
  const normalizer = extractFunction(code, 'normalizeTaskDependencyPayload_');
  assert.match(save, /normalizeTaskDependencyPayload_\(inputPayload, existing, currentActivityDependencies\)/);
  assert.match(save, /TASK_DEPENDENCY_SYNC_STARTED/);
  assert.match(save, /TASK_DEPENDENCY_SYNC_COMPLETED/);
  assert.match(save, /signature\(dependencyRows\) !== signature\(currentActivityDependencies\)/);
  assert.match(save, /Archived Tasks cannot be selected as predecessors/);
  assert.match(normalizer, /active\.length > 1/);
  assert.match(save, /dependencySyncJournalStarted/);
  assert.match(save, /dependencySyncJournalCompleted/);
  assert.ok(save.indexOf('TASK_DEPENDENCY_SYNC_STARTED') < save.indexOf('updateRecordById_(DB_CONFIG.TABS.ACTIVITIES'), 'journal must be written before the Task row');
});

test('legacy dependency migration is read-only and returns review/conflict counts', () => {
  const review = loadFunction(database, 'buildLegacyDependencyReview_', { isTruthySheetFlag_: truthy });
  const result = review(
    [
      { Activity_ID: 'T-A', Project_ID: 'PRJ-1', Predecessor_ID: 'T-P' },
      { Activity_ID: 'T-B', Project_ID: 'PRJ-1', Predecessor_ID: 'T-P' },
      { Activity_ID: 'T-C', Project_ID: 'PRJ-1', Predecessor_ID: '' }
    ],
    [
      { Dependency_ID: 'D-1', Project_ID: 'PRJ-1', Predecessor_ID: 'T-X', Successor_ID: 'T-B', Is_Active: 'TRUE' }
    ]
  );
  assert.equal(result.pendingCount, 1);
  assert.equal(result.conflictCount, 2);
  assert.equal(result.alignedCount, 0);
  const migration = extractFunction(database, 'runPMSecurityMigration_');
  assert.match(migration, /buildLegacyDependencyReview_/);
  assert.match(migration, /legacyDependenciesMigrated = 0/);
  assert.doesNotMatch(migration, /Migrated from legacy Schedule Activity predecessor field/);
  assert.match(migration, /weeklyReportAliasRowsForReview/);
  assert.doesNotMatch(migration, /fillBlankFields\(DB_CONFIG\.TABS\.WEEKLY_REPORTS/);
});

test('Project pre-archive status is recovered only from the latest archive event', () => {
  const rows = [
    { Module_Name: 'Projects', Record_ID: 'PRJ-1', Action: 'ARCHIVE_PROJECT', Timestamp: '2026-01-01T00:00:00Z', Previous_Value: JSON.stringify({ Project_Status: 'On Hold' }), Updated_Value: '{}' },
    { Module_Name: 'Projects', Record_ID: 'PRJ-1', Action: 'RESTORE_PROJECT', Timestamp: '2026-01-02T00:00:00Z', Previous_Value: '{}', Updated_Value: '{}' },
    { Module_Name: 'Projects', Record_ID: 'PRJ-2', Action: 'PROJECT_ARCHIVE_PARTIAL_FAILURE', Timestamp: '2026-01-03T00:00:00Z', Previous_Value: '', Updated_Value: JSON.stringify({ Action: 'ARCHIVE_PROJECT', Persisted_Is_Archived: true, Write_Outcome: 'REQUESTED_STATE_PERSISTED', Previous_Project_Status: 'Completed' }) }
  ];
  const getStatus = loadFunction(code, 'getProjectPreArchiveStatusFromAudit_', {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    getTableRecords_: () => rows
  });
  assert.equal(getStatus('PRJ-1'), '');
  assert.equal(getStatus('PRJ-2'), 'Completed');
});

test('Project restore restores the audit status or requires an explicit status for legacy records', () => {
  let patch = null, audit = null;
  const locked = loadFunction(code, 'apiArchiveProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    assertPermission_: () => ({ user: { email: 'tester@example.com', fullName: 'Tester' } }),
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', Project_Status: 'Archived', Is_Archived: 'TRUE' }),
    getProjectPreArchiveStatusFromAudit_: () => 'On Hold',
    updateRecordById_: (tab, idColumn, id, updates) => {
      patch = Object.assign({}, updates);
      return { previous: { Project_ID: id, Project_Status: 'Archived', Is_Archived: 'TRUE' },
        updated: Object.assign({ Project_ID: id }, updates) };
    },
    writeAuditLog_: (ctx, action, module, id, previous, updated) => { audit = { action, previous, updated }; },
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    isTruthySheetFlag_: truthy
  });
  const result = locked('PRJ-1', false, 'restore test', '');
  assert.equal(result.success, true);
  assert.equal(patch.Project_Status, 'On Hold');
  assert.equal(patch.Is_Archived, 'FALSE');
  assert.equal(audit.action, 'RESTORE_PROJECT');

  let legacyWrites = 0;
  const legacy = loadFunction(code, 'apiArchiveProjectLocked_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities' } },
    assertPermission_: () => ({ user: { email: 'tester@example.com', fullName: 'Tester' } }),
    findRecordRowById_: () => ({ Project_ID: 'PRJ-1', Project_Status: 'Archived', Is_Archived: 'TRUE' }),
    getProjectPreArchiveStatusFromAudit_: () => '',
    updateRecordById_: (tab, idColumn, id, updates) => {
      legacyWrites++;
      return { previous: { Project_ID: id, Project_Status: 'Archived', Is_Archived: 'TRUE' },
        updated: Object.assign({ Project_ID: id }, updates) };
    },
    writeAuditLog_: () => {},
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    isTruthySheetFlag_: truthy
  });
  assert.throws(() => legacy('PRJ-1', false, 'legacy restore', ''), /RESTORE_STATUS_REQUIRED/);
  assert.equal(legacyWrites, 0);
  const explicit = legacy('PRJ-1', false, 'legacy restore', 'Completed');
  assert.equal(explicit.success, true);
  assert.equal(legacyWrites, 1);
});

test('Project archive UI asks for an explicit status only when audit recovery is unavailable', () => {
  const ui = extractFunction(html, 'archiveProject');
  assert.match(ui, /RESTORE_STATUS_REQUIRED/);
  assert.match(ui, /Enter the Project status to restore/);
  assert.match(ui, /apiArchiveProject\(projectId, archiveFlag, reason, explicitRestoreStatus/);
});

test('Task edit UI blocks unresolved dependencies and uses one relation payload', () => {
  const edit = extractFunction(html, 'canEditScheduleActivity_');
  const submit = extractFunction(html, 'handleSaveActivity');
  const table = extractFunction(html, 'renderDependenciesTable');
  assert.match(edit, /activity\.Dependency_Conflict/);
  assert.match(submit, /Dependency_Relation:/);
  assert.match(table, /Dependency reconciliation required/);
});
