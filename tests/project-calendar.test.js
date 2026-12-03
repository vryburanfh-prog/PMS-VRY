'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeProjectCalendar, isWorkingDate, addWorkingDays,
  countWorkingDaysInclusive, mapCpmActivityDates
} = require('../src/project-calendar');

const calendar = {
  calendarId: 'CAL-PH-01',
  version: 1,
  timeZone: 'Asia/Manila',
  workingDays: [1, 2, 3, 4, 5],
  hoursPerDay: 8,
  holidays: ['2026-12-25'],
  exceptions: [
    { date: '2026-12-24', isWorkingDay: false },
    { date: '2026-12-26', isWorkingDay: true }
  ]
};

test('requires an explicit versioned calendar instead of assuming a default workweek', () => {
  assert.throws(() => normalizeProjectCalendar(null), /calendar definition is required/);
  assert.throws(() => normalizeProjectCalendar({ calendarId: 'C', version: 1, timeZone: 'Asia/Manila' }), /workingDays/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, timeZone: 'Mars/Olympus' }), /IANA timezone/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, workingDays: [1, 1, 2] }), /unique weekday/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, hoursPerDay: 0 }), /hoursPerDay/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, workingDays: [null, 1] }), /workingDays.*is required/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, version: null }), /calendar version is required/);\n  assert.throws(() => normalizeProjectCalendar({ ...calendar, version: true }), /calendar version must be a number/);\n  assert.throws(() => normalizeProjectCalendar({ ...calendar, workingDays: [true, 1] }), /workingDays\\[0\\] must be a number/);
});

test('rejects malformed holiday and exception collections instead of silently ignoring them', () => {
  assert.throws(() => normalizeProjectCalendar({ ...calendar, holidays: '2026-12-25' }), /holidays must be an array/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, exceptions: { date: '2026-12-24', isWorkingDay: false } }), /exceptions must be an array/);
  assert.throws(() => normalizeProjectCalendar({ ...calendar, exceptions: [null] }), /must include a boolean isWorkingDay/);
});

test('calendar exceptions override weekly workdays and holiday entries', () => {
  assert.equal(isWorkingDate('2026-12-24', calendar), false);
  assert.equal(isWorkingDate('2026-12-25', calendar), false);
  assert.equal(isWorkingDate('2026-12-26', calendar), true);
  assert.equal(isWorkingDate('2026-12-28', calendar), true);
});

test('working-day offsets normalize a non-working start date and skip holidays', () => {
  assert.equal(addWorkingDays('2026-12-24', 0, calendar), '2026-12-26');
  assert.equal(addWorkingDays('2026-12-24', 1, calendar), '2026-12-28');
  assert.equal(addWorkingDays('2026-12-24', 2, calendar), '2026-12-29');
  assert.throws(() => addWorkingDays('2026-12-24', 1.5, calendar), /whole number/);
  assert.throws(() => addWorkingDays('2026-12-24', null, calendar), /working-day offset is required/);
  assert.throws(() => addWorkingDays('2026-12-24', '', calendar), /working-day offset is required/);\n  assert.throws(() => addWorkingDays('2026-12-24', true, calendar), /working-day offset must be a number/);
});

test('inclusive working-day count respects holidays and calendar exceptions', () => {
  assert.equal(countWorkingDaysInclusive('2026-12-24', '2026-12-28', calendar), 2);
  assert.throws(() => countWorkingDaysInclusive('2026-12-29', '2026-12-28', calendar), /on or after/);
});

test('maps CPM end-boundary offsets to inclusive Gantt finish dates', () => {
  const mapped = mapCpmActivityDates([
    { id: 'A', duration: 3, es: 0, ef: 3, ls: 0, lf: 3, totalFloat: 0 },
    { id: 'M', duration: 0, es: 2, ef: 2, ls: 4, lf: 4, totalFloat: 2 }
  ], '2026-12-24', calendar);
  assert.deepEqual(mapped[0], {
    activityId: 'A', durationWorkingDays: 3,
    earlyStartDate: '2026-12-26', earlyFinishDate: '2026-12-29',
    lateStartDate: '2026-12-26', lateFinishDate: '2026-12-29',
    totalFloatWorkingDays: 0
  });
  assert.equal(mapped[1].earlyStartDate, '2026-12-29');
  assert.equal(mapped[1].earlyFinishDate, '2026-12-29');
  assert.equal(mapped[1].lateStartDate, '2026-12-31');
  assert.equal(mapped[1].lateFinishDate, '2026-12-31');
});

test('calendar mapping does not coerce missing or invalid CPM float into zero', () => {
  const mapped = mapCpmActivityDates([
    { id: 'A', duration: 1, es: 0, ef: 1, ls: 0, lf: 1 }
  ], '2026-12-01', calendar);
  assert.equal(mapped[0].totalFloatWorkingDays, null);\n  assert.throws(() => mapCpmActivityDates([{ id: 'A', duration: 1, es: 0, ef: 1, ls: 0, lf: 1, totalFloat: true }], '2026-12-01', calendar), /total float for A must be a number/);
  assert.throws(() => mapCpmActivityDates([
    { id: 'A', duration: 1, es: 0, ef: 1, ls: 0, lf: 1, totalFloat: -1 }
  ], '2026-12-01', calendar), /total float must be a non-negative whole working-day value/);
});

test('rejects invalid date-only values and inconsistent CPM duration boundaries', () => {
  assert.throws(() => addWorkingDays('2026-02-30', 0, calendar), /valid calendar date/);
  assert.throws(() => mapCpmActivityDates([{ id: 'A', duration: 2, es: 0, ef: 3, ls: 0, lf: 2 }], '2026-12-01', calendar), /consistent non-negative whole working days/);
  for (const badDuration of [null, '']) {
    assert.throws(() => mapCpmActivityDates([{ id: 'A', duration: badDuration, es: 0, ef: 0, ls: 0, lf: 0 }], '2026-12-01', calendar), /duration for A is required/);
  }
  assert.throws(() => mapCpmActivityDates([{ id: 'A', duration: 0, es: null, ef: 0, ls: 0, lf: 0 }], '2026-12-01', calendar), /early start for A is required/);
});
