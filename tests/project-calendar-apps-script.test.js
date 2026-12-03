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
    extract('getProjectCalendarForProject_')
  ].join('\n');
  const context = {
    DB_CONFIG: { TABS: { PROJECT_CALENDARS: 'Project_Calendars', PROJECT_CALENDAR_ASSIGNMENTS: 'Project_Calendar_Assignments' } },
    getMasterSpreadsheet_: () => ({ getSheetByName: name => sheets ? { name } : null }),
    getTableRecords_: name => name === 'Project_Calendar_Assignments' ? assignments : calendars,
    Utilities: { formatDate: (date, zone) => {
      try { return new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(date); }
      catch (_) { throw new Error('invalid timezone'); }
    } }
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
    { Project_ID: 'P-1', Calendar_Assignment_ID: 'CA-2', Calendar_ID: 'CAL-1', Calendar_Version: 2, Assignment_Version: 2, Status: 'Active' }
  ], [
    { Calendar_ID: 'CAL-1', Version: 2, Definition_JSON: JSON.stringify(definition), Definition_Hash: 'sha256:abc' }
  ]);
  const result = context.getProjectCalendarForProject_('P-1');
  assert.equal(result.assigned, true);
  assert.equal(result.assignment.assignmentId, 'CA-2');
  assert.equal(result.assignment.assignmentVersion, 2);
  assert.equal(result.calendar.version, 2);
  assert.equal(result.definitionHash, 'sha256:abc');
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
