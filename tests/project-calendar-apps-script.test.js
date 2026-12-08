'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8').replace(/\r\n/g, '\n');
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
function calendarContext(assignments, calendars, sheets = true) {
  const functions = [
    extract('normalizeProjectCalendarDefinition_'),
    extract('projectCalendarDefinitionHash_'),
    extract('validateProjectCalendarAssignmentHistory_'),
    extract('getProjectCalendarForProject_')
  ].join('\n');
  const context = {
    DB_CONFIG: { TABS: { PROJECT_CALENDARS: 'Project_Calendars', PROJECT_CALENDAR_ASSIGNMENTS: 'Project_Calendar_Assignments' } },
    getMasterSpreadsheet_: () => ({ getSheetByName: name => sheets ? { name } : null }),
    getTableRecords_: name => name === 'Project_Calendar_Assignments' ? assignments : calendars,
    Utilities: {
      formatDate: (date, zone) => {
        try { return new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(date); }
        catch (_) { throw new Error('invalid timezone'); }
      },
      computeDigest: () => [1, 2, 3], DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF-8' }
    }
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  return context;
}

const definition = {
  calendarId: 'CAL-1', version: 2, timeZone: 'Asia/Manila',
  workingDays: [1, 2, 3, 4, 5], hoursPerDay: 8,
  holidays: ['2026-12-25'], exceptions: [{ date: '2026-12-26', isWorkingDay: true }]
};

test('Apps Script calendar definition validates and normalizes explicit calendar rules', () => {
  const context = calendarContext([], []);
  const normalized = context.normalizeProjectCalendarDefinition_(definition);
  assert.equal(normalized.calendarId, 'CAL-1');
  assert.equal(normalized.version, 2);
  assert.deepEqual(Array.from(normalized.workingDays), [1, 2, 3, 4, 5]);
  assert.throws(() => context.normalizeProjectCalendarDefinition_({
    ...definition, timeZone: 'Invalid/Zone'
  }), /timezone is invalid/);
  assert.throws(() => context.normalizeProjectCalendarDefinition_({
    ...definition, workingDays: [1, 1, 2]
  }), /unique weekday/);
});

test('missing calendar schema or assignment remains explicitly unassigned', () => {
  const noSchema = calendarContext([], [], false);
  assert.equal(noSchema.getProjectCalendarForProject_('P-1').assigned, false);
  assert.match(noSchema.getProjectCalendarForProject_('P-1').reason, /schema has not been migrated/);
  const noAssignment = calendarContext([], []);
  assert.equal(noAssignment.getProjectCalendarForProject_('P-1').assigned, false);
  assert.match(noAssignment.getProjectCalendarForProject_('P-1').reason, /No explicit project calendar/);
});

test('Apps Script calendar adapter resolves only the latest active project assignment', () => {
  const context = calendarContext([
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Calendar_ID: 'CAL-1', Calendar_Version: 1, Assignment_Version: 1, Status: 'Superseded' },
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-2', Calendar_ID: 'CAL-1', Calendar_Version: 2, Assignment_Version: 2, Supersedes_Assignment_ID: 'CA-1', Status: 'Active' }
  ], [
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition), Definition_Hash: '010203' }
  ]);
  const result = context.getProjectCalendarForProject_('P-1');
  assert.equal(result.assigned, true);
  assert.equal(result.assignment.assignmentId, 'CA-2');
  assert.equal(result.assignment.assignmentVersion, 2);
  assert.equal(result.calendar.version, 2);
  assert.equal(result.definitionHash, '010203');
});

test('Apps Script CPM date mapping applies explicit workdays, holidays and exception overrides', () => {
  const functions = [
    extract('normalizeProjectCalendarDefinition_'),
    extract('parseCalendarDateOnly_'),
    extract('isWorkingCalendarDate_'),
    extract('addWorkingDaysForCalendar_'),
    extract('mapAppsScriptCpmActivityDates_')
  ].join('\n');
  const context = {
    Utilities: { formatDate: (date, zone) => new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(date) }
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  const calendar = {
    calendarId: 'CAL-1', version: 1, timeZone: 'Asia/Manila',
    workingDays: [1, 2, 3, 4, 5], hoursPerDay: 8,
    holidays: ['2026-12-25'], exceptions: [{ date: '2026-12-26', isWorkingDay: true }]
  };
  const mapped = context.mapAppsScriptCpmActivityDates_([
    { activityId: 'A', earlyStart: 0, earlyFinish: 2, lateStart: 1, lateFinish: 3 },
    { activityId: 'M', earlyStart: 2, earlyFinish: 2, lateStart: 2, lateFinish: 2 }
  ], '2026-12-24', calendar);
  assert.equal(mapped[0].earlyStartDate, '2026-12-24');
  assert.equal(mapped[0].earlyFinishDate, '2026-12-26');
  assert.equal(mapped[1].earlyStartDate, '2026-12-28');
  assert.equal(mapped[1].earlyFinishDate, '2026-12-28');
  assert.throws(() => context.mapAppsScriptCpmActivityDates_([], '2026-02-30', calendar), /real YYYY-MM-DD/);
});

test('calendar definition hash mismatch fails closed and migration defines additive calendar sheets', () => {
  const sourceText = source;
  assert.match(sourceText, /ensureSheetAndHeaders\(DB_CONFIG\.TABS\.PROJECT_CALENDARS/);
  assert.match(sourceText, /ensureSheetAndHeaders\(DB_CONFIG\.TABS\.PROJECT_CALENDAR_ASSIGNMENTS/);
  const context = calendarContext([
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Calendar_ID: 'CAL-1',
      Calendar_Version: 2, Assignment_Version: 1, Status: 'Active' }
  ], [
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition), Definition_Hash: 'incorrect-hash' }
  ]);
  assert.throws(() => context.getProjectCalendarForProject_('P-1'), /definition hash does not match/);
});

test('calendar version creation is immutable, sequential and idempotent', () => {
  const functions = [
    extract('normalizeProjectCalendarDefinition_'),
    extract('projectCalendarDefinitionHash_'),
    extract('createProjectCalendarVersion_')
  ].join('\n');
  const rows = [];
  const context = {
    DB_CONFIG: { TABS: { PROJECT_CALENDARS: 'Project_Calendars' } },
    assertAdministrator_: ctx => ctx || { isAdmin: true, email: 'admin@example.test' },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
    getTableRecords_: () => rows,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    Utilities: {
      formatDate: (date, zone) => new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(date),
      computeDigest: () => [1, 2, 3], DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF-8' }
    },
    saveRecordAndAuditUnderLock_: (tab, key, record) => {
      const id = 'CALV-' + String(rows.length + 1).padStart(6, '0');
      rows.push({ ...record, [key]: id });
      return id;
    }
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  const actor = { isAdmin: true, email: 'admin@example.test' };
  const versionOne = { ...definition, version: 1 };
  const first = context.createProjectCalendarVersion_(versionOne, 'Initial calendar', actor);
  assert.equal(first.created, true);
  assert.equal(first.calendar.version, 1);
  const repeat = context.createProjectCalendarVersion_(versionOne, 'Repeat', actor);
  assert.equal(repeat.created, false);
  assert.equal(rows.length, 1);
  assert.throws(() => context.createProjectCalendarVersion_({
    ...versionOne, holidays: ['2026-12-24']
  }, 'Attempted overwrite', actor), /immutable/);
  assert.throws(() => context.createProjectCalendarVersion_({
    ...definition, version: 3
  }, 'Skip version', actor), /previous calendar version/);
  rows[0].Definition_Hash = 'tampered';
  assert.throws(() => context.createProjectCalendarVersion_(versionOne, 'Tampered repeat', actor), /definition hash does not match/);
});

test('project calendar assignment uses compare-and-set assignment versions', () => {
  const functions = [
    extract('normalizeProjectCalendarDefinition_'),
    extract('projectCalendarDefinitionHash_'),
    extract('validateProjectCalendarAssignmentHistory_'),
    extract('assignProjectCalendarToProject_')
  ].join('\n');
  const calendars = [{
    Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition), Definition_Hash: '010203'
  }];
  const assignments = [];
  const permissionCalls = [];
  const assignmentCalls = [];
  const context = {
    DB_CONFIG: { TABS: {
      PROJECTS: 'Projects', PROJECT_CALENDARS: 'Project_Calendars',
      PROJECT_CALENDAR_ASSIGNMENTS: 'Project_Calendar_Assignments'
    } },
    assertPermission_: (...args) => {
      permissionCalls.push(args);
      return { email: 'pm@example.test', assignedProjectIds: ['P-1'] };
    },
    assertProjectAssignment_: (...args) => { assignmentCalls.push(args); return true; },
    assertExecutionProjectActive_: () => ({ Project_ID: 'P-1', Project_Status: 'Active' }),
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    findRecordRowById_: () => ({ Project_ID: 'P-1' }),
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({}) }),
    getTableRecords_: tab => tab === 'Project_Calendars' ? calendars : assignments,
    getNowTimestamp_: () => '2026-12-03T00:00:00Z',
    Utilities: { formatDate: () => '2026-12-03', computeDigest: () => [1, 2, 3], DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF-8' } },
    Session: { getScriptTimeZone: () => 'Asia/Manila' },
    saveRecordAndAuditUnderLock_: (tab, key, record) => {
      const id = 'CALASG-' + String(assignments.length + 1).padStart(6, '0');
      assignments.push({ ...record, [key]: id });
      return id;
    }
  };
  vm.createContext(context);
  vm.runInContext(functions, context);
  const first = context.assignProjectCalendarToProject_('P-1', 'CAL-1', 2, 0);
  assert.equal(first.assignment.assignmentVersion, 1);
  assert.equal(assignments.length, 1);
  assert.equal(permissionCalls.length, 2, 'calendar assignment permission must be refreshed after lock acquisition');
  assert.deepEqual(JSON.parse(JSON.stringify(permissionCalls[0])), ['WBS_Schedule', 'edit', 'P-1']);
  assert.deepEqual(JSON.parse(JSON.stringify(permissionCalls[1])), ['WBS_Schedule', 'edit', 'P-1']);
  assert.equal(assignmentCalls.length, 2, 'project assignment must be rechecked after lock acquisition');
  assert.equal(assignmentCalls[0][1], 'P-1');
  assert.throws(() => context.assignProjectCalendarToProject_('P-1', 'CAL-1', 2, 0),
    /assignment changed/);
  const second = context.assignProjectCalendarToProject_('P-1', 'CAL-1', 2, 1);
  assert.equal(second.assignment.assignmentVersion, 2);
  assert.equal(second.assignment.assignmentId, 'CALASG-000002');
  assert.equal(assignments[1].Supersedes_Assignment_ID, 'CALASG-000001');
});

test('calendar assignments resolve project-isolated historical immutable versions', () => {
  const versionOne = { ...definition, version: 1, holidays: [] };
  const versionTwo = { ...definition, version: 2, holidays: ['2026-12-25'] };
  const assignments = [
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-P1-1', Calendar_ID: 'CAL-1',
      Calendar_Version: 1, Assignment_Version: 1, Status: 'Superseded' },
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-P1-2', Calendar_ID: 'CAL-1',
      Calendar_Version: 2, Assignment_Version: 2, Supersedes_Assignment_ID: 'CA-P1-1', Status: 'Active' },
    { Project_ID: 'P-2', Calendar_Assignment_ID: 'CA-P2-1', Calendar_ID: 'CAL-1',
      Calendar_Version: 1, Assignment_Version: 1, Status: 'Active' }
  ];
  const calendars = [
    { Calendar_ID: 'CAL-1', Version: 1, Definition_JSON: JSON.stringify(versionOne), Definition_Hash: '010203' },
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(versionTwo), Definition_Hash: '010203' }
  ];
  const context = calendarContext(assignments, calendars);
  const projectOne = context.getProjectCalendarForProject_('P-1');
  const projectTwo = context.getProjectCalendarForProject_('P-2');
  assert.equal(projectOne.assigned, true);
  assert.equal(projectOne.assignment.assignmentVersion, 2);
  assert.equal(projectOne.calendar.version, 2);
  assert.deepEqual(Array.from(projectOne.calendar.holidays), ['2026-12-25']);
  assert.equal(projectTwo.assigned, true);
  assert.equal(projectTwo.assignment.assignmentVersion, 1);
  assert.equal(projectTwo.calendar.version, 1);
  assert.deepEqual(Array.from(projectTwo.calendar.holidays), []);
  assert.equal(assignments[0].Status, 'Superseded');
  assert.equal(assignments[2].Status, 'Active');
  assert.equal(calendars.length, 2);
});

test('Apps Script calendar adapter fails closed on missing or duplicate catalog versions', () => {
  const missing = calendarContext([
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Calendar_ID: 'CAL-1', Calendar_Version: 9, Assignment_Version: 1, Status: 'Active' }
  ], []);
  assert.throws(() => missing.getProjectCalendarForProject_('P-1'), /missing or duplicated/);
  const duplicate = calendarContext([
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Calendar_ID: 'CAL-1', Calendar_Version: 2, Assignment_Version: 1, Status: 'Active' }
  ], [
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition) },
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition) }
  ]);
  assert.throws(() => duplicate.getProjectCalendarForProject_('P-1'), /missing or duplicated/);
});

test('calendar mutation helpers reauthorize Administrator and project scope under ScriptLock', () => {
 const create = extract('createProjectCalendarVersion_');
 const assign = extract('assignProjectCalendarToProject_');
 for (const body of [create, assign]) {
  const lock = body.indexOf('waitLock(15000)');
  const tryAt = body.indexOf('try {', lock);
  const auth = body.indexOf('assertAdministrator_()', tryAt);
  const projectAuth = body.indexOf("assertPermission_('WBS_Schedule', 'edit', projectId)", tryAt);
  assert.ok(lock >= 0 && tryAt > lock);
  assert.ok((auth > tryAt) || (projectAuth > tryAt), 'authorization must be refreshed after acquiring the lock');
 }
 assert.ok(assign.indexOf('assertProjectAssignment_(ctx, projectId)', assign.indexOf('waitLock(15000)')) > assign.indexOf('waitLock(15000)'));
});

test('calendar assignment history rejects globally duplicated IDs across different projects', () => {
 const fn = extract('validateProjectCalendarAssignmentHistory_');
 const context = {};
 vm.createContext(context);
 vm.runInContext(fn, context);
 assert.throws(() => context.validateProjectCalendarAssignmentHistory_([
  { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-DUP', Assignment_Version: 1 },
  { Project_ID: 'P-2', Calendar_Assignment_ID: 'CA-DUP', Assignment_Version: 1 }
 ], 'P-1'), /duplicated across projects/);
});

test('calendar assignment history rejects missing revisions and broken supersedes links', () => {
 const fn = extract('validateProjectCalendarAssignmentHistory_');
 const context = {};
 vm.createContext(context);
 vm.runInContext(fn, context);
 assert.throws(() => context.validateProjectCalendarAssignmentHistory_([
  { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Assignment_Version: 1 },
  { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-3', Assignment_Version: 3, Supersedes_Assignment_ID: 'CA-1' }
 ], 'P-1'), /missing, duplicated, or out of sequence/);
 assert.throws(() => context.validateProjectCalendarAssignmentHistory_([
  { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-1', Assignment_Version: 1 },
  { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-2', Assignment_Version: 2, Supersedes_Assignment_ID: 'OTHER' }
 ], 'P-1'), /missing, duplicated, or out of sequence/);
});


test('project calendar assignment rejects archived projects before calendar or assignment writes', () => {
  const fn = extract('assignProjectCalendarToProject_');
  const context = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    LockService: { getScriptLock: () => ({ hasLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    assertPermission_: () => ({ email: 'pm@example.test' }),
    assertProjectAssignment_: () => true,
    findRecordRowById_: () => ({ Project_ID: 'P-1', Project_Status: 'Archived', Is_Archived: 'TRUE' }),
    assertExecutionProjectActive_: () => {
      throw new Error('Archived projects cannot receive new or updated execution records; restore the project first.');
    }
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  assert.throws(
    () => context.assignProjectCalendarToProject_('P-1', 'CAL-1', 1, 0),
    /Archived projects cannot receive new or updated execution records/
  );
});
