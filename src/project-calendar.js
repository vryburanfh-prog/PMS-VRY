'use strict';

function parseIsoDate(value, label) {
  const raw = String(value == null ? '' : value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new TypeError((label || 'date') + ' must use YYYY-MM-DD');
  const date = new Date(raw + 'T00:00:00.000Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    throw new TypeError((label || 'date') + ' is not a valid calendar date');
  }
  return date;
}

function dateText(date) {
  return date.toISOString().slice(0, 10);
}

function requiredNumber(value, label) {
  if (value == null || (typeof value === 'string' && value.trim() === '')) {
    throw new TypeError(label + ' is required');
  }
  if (typeof value !== 'number' && typeof value !== 'string') {\n    throw new TypeError(label + ' must be a number');\n  }\n  const number = Number(value);
  if (!Number.isFinite(number)) throw new TypeError(label + ' must be a finite number');
  return number;
}

function normalizeProjectCalendar(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('A project calendar definition is required');
  }
  const calendarId = String(input.calendarId || '').trim();
  if (!calendarId) throw new TypeError('calendarId is required');

  const version = requiredNumber(input.version, 'calendar version');
  if (!Number.isInteger(version) || version < 1) throw new TypeError('calendar version must be a positive integer');

  const timeZone = String(input.timeZone || '').trim();
  if (!timeZone) throw new TypeError('timeZone is required');
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date(0));
  } catch (error) {
    throw new TypeError('timeZone must be a valid IANA timezone');
  }

  if (!Array.isArray(input.workingDays) || !input.workingDays.length) {
    throw new TypeError('workingDays must contain at least one weekday');
  }
  const workingDays = input.workingDays.map((day, index) => requiredNumber(day, 'workingDays[' + index + ']'));
  if (workingDays.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
      new Set(workingDays).size !== workingDays.length) {
    throw new TypeError('workingDays must contain unique weekday numbers from 0 (Sunday) to 6 (Saturday)');
  }

  const hoursPerDay = requiredNumber(input.hoursPerDay, 'hoursPerDay');
  if (hoursPerDay <= 0 || hoursPerDay > 24) {
    throw new TypeError('hoursPerDay must be greater than 0 and no more than 24');
  }

  if (input.holidays !== undefined && !Array.isArray(input.holidays)) {
    throw new TypeError('holidays must be an array of YYYY-MM-DD dates');
  }
  const holidays = (input.holidays || []).map((value, index) =>
    dateText(parseIsoDate(value, 'holidays[' + index + ']')));
  if (new Set(holidays).size !== holidays.length) throw new TypeError('holiday dates must be unique');

  if (input.exceptions !== undefined && !Array.isArray(input.exceptions)) {
    throw new TypeError('exceptions must be an array of date overrides');
  }
  const exceptions = (input.exceptions || []).map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.isWorkingDay !== 'boolean') {
      throw new TypeError('exceptions[' + index + '] must include a boolean isWorkingDay value');
    }
    return {
      date: dateText(parseIsoDate(item.date, 'exceptions[' + index + '].date')),
      isWorkingDay: item.isWorkingDay
    };
  });
  if (new Set(exceptions.map(item => item.date)).size !== exceptions.length) {
    throw new TypeError('exception dates must be unique');
  }

  return {
    calendarId, version, timeZone, workingDays: workingDays.slice().sort((a, b) => a - b),
    hoursPerDay, holidays: holidays.slice().sort(),
    exceptions: exceptions.slice().sort((a, b) => a.date.localeCompare(b.date))
  };
}

function isWorkingDateNormalized(date, calendar) {
  const key = dateText(date);
  const exception = calendar.exceptions.find(item => item.date === key);
  if (exception) return exception.isWorkingDay;
  if (calendar.holidays.includes(key)) return false;
  return calendar.workingDays.includes(date.getUTCDay());
}

function isWorkingDate(dateValue, calendarInput) {
  const calendar = normalizeProjectCalendar(calendarInput);
  return isWorkingDateNormalized(parseIsoDate(dateValue, 'date'), calendar);
}

// Offset 0 means the first working date on or after the supplied date.
// Positive offsets count additional working dates after that normalized start.
function addWorkingDays(startDateValue, offsetValue, calendarInput) {
  const calendar = normalizeProjectCalendar(calendarInput);
  const offset = requiredNumber(offsetValue, 'working-day offset');
  if (!Number.isInteger(offset) || offset < 0) {
    throw new TypeError('working-day offset must be a non-negative whole number');
  }
  const date = parseIsoDate(startDateValue, 'startDate');
  while (!isWorkingDateNormalized(date, calendar)) date.setUTCDate(date.getUTCDate() + 1);
  let remaining = offset;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (isWorkingDateNormalized(date, calendar)) remaining -= 1;
  }
  return dateText(date);
}

function countWorkingDaysInclusive(startDateValue, finishDateValue, calendarInput) {
  const calendar = normalizeProjectCalendar(calendarInput);
  const start = parseIsoDate(startDateValue, 'startDate');
  const finish = parseIsoDate(finishDateValue, 'finishDate');
  if (finish < start) throw new RangeError('finishDate must be on or after startDate');
  const cursor = new Date(start.getTime());
  let count = 0;
  while (cursor <= finish) {
    if (isWorkingDateNormalized(cursor, calendar)) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

// CPM early/late finish offsets are end boundaries (ES + duration).
// Gantt dates are inclusive: for positive durations, finish maps to EF - 1.
function mapCpmActivityDates(activities, projectStartDate, calendarInput) {
  if (!Array.isArray(activities)) throw new TypeError('activities must be an array');
  const calendar = normalizeProjectCalendar(calendarInput);
  parseIsoDate(projectStartDate, 'projectStartDate');
  return activities.map(activity => {
    if (!activity || typeof activity !== 'object' || Array.isArray(activity)) {
      throw new TypeError('Every CPM activity must be an object with an id');
    }
    const id = String(activity.id || activity.activityId || '').trim();
    if (!id) throw new TypeError('Every CPM activity must have an id');
    const duration = requiredNumber(activity.duration, 'duration for ' + id);
    const es = requiredNumber(activity.es != null ? activity.es : activity.earlyStart, 'early start for ' + id);
    const ef = requiredNumber(activity.ef != null ? activity.ef : activity.earlyFinish, 'early finish for ' + id);
    const ls = requiredNumber(activity.ls != null ? activity.ls : activity.lateStart, 'late start for ' + id);
    const lf = requiredNumber(activity.lf != null ? activity.lf : activity.lateFinish, 'late finish for ' + id);
    if (![duration, es, ef, ls, lf].every(Number.isInteger) ||
        duration < 0 || es < 0 || ef < es || ls < 0 || lf < ls ||
        ef - es !== duration || lf - ls !== duration) {
      throw new TypeError('CPM offsets and duration must be consistent non-negative whole working days for ' + id);
    }
    const earlyStartDate = addWorkingDays(projectStartDate, es, calendar);
    const lateStartDate = addWorkingDays(projectStartDate, ls, calendar);
    const earlyFinishDate = duration === 0 ? earlyStartDate : addWorkingDays(projectStartDate, ef - 1, calendar);
    const lateFinishDate = duration === 0 ? lateStartDate : addWorkingDays(projectStartDate, lf - 1, calendar);
    const rawFloat = activity.totalFloat != null ? activity.totalFloat : activity.totalFloatWorkingDays;
    const totalFloat = rawFloat == null || (typeof rawFloat === 'string' && rawFloat.trim() === '')
      ? null : requiredNumber(rawFloat, 'total float for ' + id);
    if (totalFloat !== null && (!Number.isInteger(totalFloat) || totalFloat < 0)) {
      throw new TypeError('total float must be a non-negative whole working-day value for ' + id);
    }
    return {
      activityId: id, durationWorkingDays: duration,
      earlyStartDate, earlyFinishDate, lateStartDate, lateFinishDate,
      totalFloatWorkingDays: totalFloat
    };
  });
}

module.exports = {
  normalizeProjectCalendar,
  isWorkingDate,
  addWorkingDays,
  countWorkingDaysInclusive,
  mapCpmActivityDates
};
