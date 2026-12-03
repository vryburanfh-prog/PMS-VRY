'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createProjectCalendarStore } = require('../src/project-calendar-store');

const definition = {
  calendarId: 'CAL-PH-01', version: 1, timeZone: 'Asia/Manila',
  workingDays: [1, 2, 3, 4, 5], hoursPerDay: 8,
  holidays: ['2026-12-25'], exceptions: []
};

function memoryRepository() {
  const calendars = new Map();
  const assignments = new Map();
  return {
    getCalendarVersion: (id, version) => calendars.get(id + ':' + version) || null,
    createCalendarVersion: record => {
      const key = record.calendarId + ':' + record.version;
      if (calendars.has(key)) throw new Error('duplicate calendar version');
      calendars.set(key, structuredClone(record));
    },
    getProjectAssignment: id => assignments.get(id) || null,
    compareAndSetProjectAssignment: (record, expectedVersion) => {
      const current = assignments.get(record.projectId);
      const currentVersion = current ? current.assignmentVersion : 0;
      if (currentVersion !== expectedVersion) throw new Error('repository assignment conflict');
      assignments.set(record.projectId, structuredClone(record));
    }
  };
}

test('calendar store requires an explicit repository adapter', () => {
  assert.throws(() => createProjectCalendarStore(null), /repository adapter/);
  assert.throws(() => createProjectCalendarStore({}), /getCalendarVersion/);
});

test('calendar versions are immutable and repeated identical writes are idempotent', () => {
  const store = createProjectCalendarStore(memoryRepository());
  assert.equal(store.saveCalendarVersion(definition).created, true);
  assert.equal(store.saveCalendarVersion(definition).created, false);
  assert.throws(() => store.saveCalendarVersion({
    ...definition, holidays: ['2026-12-26']
  }), /immutable/);
});

test('calendar version increments require the preceding version', () => {
  const store = createProjectCalendarStore(memoryRepository());
  assert.throws(() => store.saveCalendarVersion({ ...definition, version: 3 }), /version 2 must exist/);
  store.saveCalendarVersion(definition);
  assert.equal(store.saveCalendarVersion({ ...definition, version: 2, holidays: [] }).created, true);
});

test('project assignment requires a stored calendar version and compare-and-set version', () => {
  const store = createProjectCalendarStore(memoryRepository());
  assert.throws(() => store.assignProjectCalendar('P-1', 'CAL-PH-01', 1, 0), /does not exist/);
  store.saveCalendarVersion(definition);
  const assigned = store.assignProjectCalendar('P-1', 'CAL-PH-01', 1, 0);
  assert.equal(assigned.assignment.assignmentVersion, 1);
  assert.equal(assigned.assignment.calendarVersion, 1);
  assert.throws(() => store.assignProjectCalendar('P-1', 'CAL-PH-01', 1, 0), /changed/);
  assert.equal(store.assignProjectCalendar('P-1', 'CAL-PH-01', 1, 1).assignment.assignmentVersion, 2);
});

test('calendar lookup distinguishes unassigned projects and returns immutable version data', () => {
  const store = createProjectCalendarStore(memoryRepository());
  assert.deepEqual(store.getProjectCalendar('P-1'), {
    assigned: false, assignment: null, calendar: null
  });
  store.saveCalendarVersion(definition);
  store.assignProjectCalendar('P-1', 'CAL-PH-01', 1, 0);
  const result = store.getProjectCalendar('P-1');
  assert.equal(result.assigned, true);
  assert.equal(result.calendar.calendarId, 'CAL-PH-01');
  assert.equal(result.calendar.version, 1);
  assert.deepEqual(result.calendar.holidays, ['2026-12-25']);
});

test('calendar lookup fails closed when an assignment points to a missing version', () => {
  const repository = memoryRepository();
  repository.compareAndSetProjectAssignment(
    { projectId: 'P-1', calendarId: 'MISSING', calendarVersion: 1, assignmentVersion: 1 }, 0
  );
  const store = createProjectCalendarStore(repository);
  assert.throws(() => store.getProjectCalendar('P-1'), /version is missing/);
});
