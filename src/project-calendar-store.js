'use strict';

const { normalizeProjectCalendar } = require('./project-calendar');

function canonicalJson(value) {
  return JSON.stringify(value);
}

function createProjectCalendarStore(repository) {
  if (!repository || typeof repository !== 'object') {
    throw new TypeError('A calendar repository adapter is required');
  }
  ['getCalendarVersion', 'createCalendarVersion', 'getProjectAssignment', 'compareAndSetProjectAssignment']
    .forEach(name => {
      if (typeof repository[name] !== 'function') {
        throw new TypeError('Calendar repository must implement ' + name);
      }
    });

  function saveCalendarVersion(input) {
    const calendar = normalizeProjectCalendar(input);
    const existing = repository.getCalendarVersion(calendar.calendarId, calendar.version);
    if (existing) {
      const existingCalendar = normalizeProjectCalendar(existing.definition || existing);
      if (canonicalJson(existingCalendar) !== canonicalJson(calendar)) {
        throw new Error('Calendar versions are immutable; create a new version instead.');
      }
      return { created: false, calendar: existingCalendar };
    }

    const previous = repository.getCalendarVersion(calendar.calendarId, calendar.version - 1);
    if (calendar.version > 1 && !previous) {
      throw new Error('Calendar version ' + (calendar.version - 1) + ' must exist before version ' + calendar.version + '.');
    }
    if (calendar.version === 1 && repository.getCalendarVersion(calendar.calendarId, 1)) {
      throw new Error('Calendar version 1 already exists.');
    }
    const record = {
      calendarId: calendar.calendarId,
      version: calendar.version,
      definition: calendar
    };
    repository.createCalendarVersion(record);
    return { created: true, calendar };
  }

  function assignProjectCalendar(projectIdValue, calendarIdValue, versionValue, expectedAssignmentVersionValue) {
    const projectId = String(projectIdValue == null ? '' : projectIdValue).trim();
    const calendarId = String(calendarIdValue == null ? '' : calendarIdValue).trim();
    if (!projectId) throw new TypeError('projectId is required');
    if (!calendarId) throw new TypeError('calendarId is required');
    const version = Number(versionValue);
    if (versionValue == null || String(versionValue).trim() === '' ||
        !Number.isInteger(version) || version < 1) {
      throw new TypeError('calendar version must be a positive integer');
    }
    const expectedVersion = expectedAssignmentVersionValue == null ? 0 : Number(expectedAssignmentVersionValue);
    if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
      throw new TypeError('expected assignment version must be a non-negative integer');
    }
    const stored = repository.getCalendarVersion(calendarId, version);
    if (!stored) throw new Error('The requested calendar version does not exist.');
    const calendar = normalizeProjectCalendar(stored.definition || stored);
    const current = repository.getProjectAssignment(projectId);
    const currentVersion = current ? Number(current.assignmentVersion) : 0;
    if (currentVersion !== expectedVersion) {
      throw new Error('Project calendar assignment changed; reload before retrying.');
    }
    const assignment = {
      projectId,
      calendarId,
      calendarVersion: version,
      assignmentVersion: currentVersion + 1
    };
    repository.compareAndSetProjectAssignment(assignment, expectedVersion);
    return { assignment, calendar };
  }

  function getProjectCalendar(projectIdValue) {
    const projectId = String(projectIdValue == null ? '' : projectIdValue).trim();
    if (!projectId) throw new TypeError('projectId is required');
    const assignment = repository.getProjectAssignment(projectId);
    if (!assignment) return { assigned: false, assignment: null, calendar: null };
    const stored = repository.getCalendarVersion(assignment.calendarId, assignment.calendarVersion);
    if (!stored) throw new Error('Assigned project calendar version is missing; assignment is inconsistent.');
    return {
      assigned: true,
      assignment: Object.assign({}, assignment),
      calendar: normalizeProjectCalendar(stored.definition || stored)
    };
  }

  return { saveCalendarVersion, assignProjectCalendar, getProjectCalendar };
}

module.exports = { createProjectCalendarStore };
