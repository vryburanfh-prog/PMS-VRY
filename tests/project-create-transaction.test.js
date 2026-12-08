'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const helperStart = source.indexOf('function normalizeProjectStatus_(');
const start = source.indexOf('function apiCreateProject(');
const end = source.indexOf('\nfunction ', start + 10);
assert.ok(helperStart >= 0 && start > helperStart && end > start, 'project status helper and apiCreateProject source must be extractable');
const projectCreateSource = source.slice(helperStart, end);

function createHarness(options = {}) {
  const tables = {
    Projects: [],
    Project_Assignments: [],
    Audit_Logs: []
  };
  let locked = false;
  const ctx = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', PROJECT_ASSIGNMENTS: 'Project_Assignments', AUDIT_LOGS: 'Audit_Logs' } },
    LockService: { getScriptLock: () => ({
      hasLock: () => locked,
      waitLock: () => { if (locked) throw new Error('unexpected nested lock acquisition'); locked = true; },
      releaseLock: () => { locked = false; }
    }) },
    assertPermission_: () => ({ user: { email: 'pm@example.test', userId: 'USER-1' }, role: 'Project Lead' }),
    nullableNonNegativeNumber_: value => Number.isFinite(Number(value)) ? Number(value) : null,
    nullableProgressPercent_: value => Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100 ? Number(value) : null,
    Utilities: { formatDate: () => '2026-12-05' },
    Session: { getScriptTimeZone: () => 'UTC' },
    getNowTimestamp_: () => '2026-12-05T00:00:00.000Z',
    insertRecordWithProvidedId_: (tab, idField, id, record) => {
      record[idField] = id;
      tables[tab].push({ ...record });
      return id;
    },
    insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
      const id = prefix + '-' + (tab === 'Projects' ? '001' : '0001');
      record[idField] = id;
      tables[tab].push({ ...record });
      if (tab === 'Project_Assignments' && options.failAssignmentAfterWrite) {
        throw new Error('assignment post-write failure');
      }
      return id;
    },
    getTableRecords_: tab => tables[tab].map(row => ({ ...row })),
    writeAuditLog_: (actor, action, moduleName, recordId, before, after, description) => {
      tables.Audit_Logs.push({
        Audit_ID: 'AUD-0001', Action: action, Module_Name: moduleName, Record_ID: recordId
      });
      if (options.failAuditAfterWrite) throw new Error('audit post-write failure');
    },
    deleteRecordsByIds_: (tab, idField, ids) => {
      const set = new Set(ids.map(String));
      tables[tab] = tables[tab].filter(row => !set.has(String(row[idField] || '')));
      return true;
    },
    invalidateTableCache_: () => true
  };
  vm.createContext(ctx);
  vm.runInContext(projectCreateSource, ctx);
  return { context: ctx, tables, isLocked: () => locked };
}

const payload = {
  Project_Name: 'Transaction Test Project',
  Client: 'Test Client',
  Contract_Value: 100,
  Approved_Budget: 100,
  Overall_Planned_Progress: 0,
  Overall_Actual_Progress: 0
};

test('project creation rejects an Archived status before writing project or assignment rows', () => {
  const h = createHarness();
  assert.throws(() => h.context.apiCreateProject({ ...payload, Project_Status: 'Archived' }),
    /dedicated project lifecycle action/);
  assert.equal(h.tables.Projects.length, 0);
  assert.equal(h.tables.Project_Assignments.length, 0);
  assert.equal(h.tables.Audit_Logs.length, 0);
  assert.equal(h.isLocked(), false);
});

test('project creation commits project, creator assignment and audit together on success', () => {
  const h = createHarness();
  const result = h.context.apiCreateProject({ ...payload });
  assert.equal(result.success, true);
  assert.equal(h.tables.Projects.length, 1);
  assert.equal(h.tables.Project_Assignments.length, 1);
  assert.equal(h.tables.Audit_Logs.length, 1);
  assert.equal(h.tables.Projects[0].Project_ID, result.project.Project_ID);
  assert.equal(h.tables.Project_Assignments[0].Project_ID, result.project.Project_ID);
  assert.equal(h.isLocked(), false);
});

test('audit failure after project and assignment writes compensates all three tables', () => {
  const h = createHarness({ failAuditAfterWrite: true });
  assert.throws(() => h.context.apiCreateProject({ ...payload }), /audit post-write failure/);
  assert.equal(h.tables.Projects.length, 0);
  assert.equal(h.tables.Project_Assignments.length, 0);
  assert.equal(h.tables.Audit_Logs.length, 0);
  assert.equal(h.isLocked(), false);
});

test('assignment failure after row append uses the generated ID to compensate the project and assignment', () => {
  const h = createHarness({ failAssignmentAfterWrite: true });
  assert.throws(() => h.context.apiCreateProject({ ...payload }), /assignment post-write failure/);
  assert.equal(h.tables.Projects.length, 0);
  assert.equal(h.tables.Project_Assignments.length, 0);
  assert.equal(h.tables.Audit_Logs.length, 0);
  assert.equal(h.isLocked(), false);
});


test('user creation compensates a partially persisted user row when generated-ID insertion throws', () => {
  const currentSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = currentSource.indexOf('function apiCreateUser(');
  const open = currentSource.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < currentSource.length; i += 1) {
    if (currentSource[i] === '{') depth += 1;
    if (currentSource[i] === '}') { depth -= 1; if (depth === 0) { end = i + 1; break; } }
  }
  assert.ok(start >= 0 && end > start, 'apiCreateUser source must be extractable');
  const tables = { Users: [], Projects: [], Project_Assignments: [], Auth_Credentials: [] };
  let locked = false;
  const context = {
    LockService: { getScriptLock: () => ({ hasLock: () => locked, waitLock: () => { locked = true; }, releaseLock: () => { locked = false; } }) },
    DB_CONFIG: { TABS: { USERS: 'Users', PROJECTS: 'Projects', PROJECT_ASSIGNMENTS: 'Project_Assignments', AUTH_CREDENTIALS: 'Auth_Credentials' } },
    REQUIRED_SYSTEM_ROLES: ['Project Manager'],
    assertPermission_: () => ({ isAdmin: false, email: 'admin@example.test', user: { email: 'admin@example.test', userId: 'ADMIN-1' } }),
    normalizeRoleName_: value => String(value || '').trim(),
    canonicalRoleIsAdmin_: () => false,
    getNowTimestamp_: () => '2026-12-06T00:00:00.000Z',
    invalidateTableCache_: () => {},
    getTableRecords_: tab => (tables[tab] || []).map(row => ({ ...row })),
    getMasterSpreadsheet_: () => ({ getSheetByName: tab => tab === 'Project_Assignments' || tab === 'Auth_Credentials' ? {} : null }),
    getTrustedAdminEmails_: () => [],
    insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
      record[idField] = 'USR-001';
      tables[tab].push({ ...record });
      throw new Error('user row post-write failure');
    },
    deleteRecordsByIds_: (tab, idField, ids) => {
      const wanted = new Set(ids.map(String));
      tables[tab] = (tables[tab] || []).filter(row => !wanted.has(String(row[idField] || '')));
    },
    deleteRecordById_: (tab, idField, id) => {
      tables[tab] = (tables[tab] || []).filter(row => String(row[idField] || '') !== String(id));
    },
    Logger: { log: () => {} }
  };
  vm.createContext(context);
  const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const uniqueIdHelperStart = databaseSource.indexOf('function assertUniqueRecordIdsForMutation_(');
  const uniqueIdHelperEnd = databaseSource.indexOf('\nfunction ', uniqueIdHelperStart + 1);
  assert.ok(uniqueIdHelperStart >= 0 && uniqueIdHelperEnd > uniqueIdHelperStart,
    'shared unique-ID preflight helper must be extractable');
  vm.runInContext(databaseSource.slice(uniqueIdHelperStart, uniqueIdHelperEnd), context);
  vm.runInContext(currentSource.slice(start, end), context);
  assert.throws(() => context.apiCreateUser({ email: 'new.user@example.test', fullName: 'New User', roleName: 'Project Manager' }), /user row post-write failure/);
  assert.equal(tables.Users.length, 0, 'partially persisted user row must be removed');
  assert.equal(locked, false, 'script lock must be released after compensation');
});
