'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const schema = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const progressMeasurement = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProgressMeasurement.gs'), 'utf8');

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
  const sandbox = Object.assign({ ensureWeeklyReportRetentionHeaders_: () => ({ added: [] }) }, globals || {});
  vm.createContext(sandbox);
  new vm.Script(progressMeasurement, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  if (name !== 'validateWeeklyReportPeriod_') new vm.Script(extractFunction(code, 'validateWeeklyReportPeriod_')).runInContext(sandbox);
  if (name !== 'normalizeWeeklyReportSnapshotSource_') new vm.Script(extractFunction(code, 'normalizeWeeklyReportSnapshotSource_')).runInContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const normalize = loadFunction(code, 'normalizeWeeklyReportRecord_', {});

function weeklyProgressReadModel_() {
  const tables = {
    Module: [{ Project_ID: 'PRJ-1', Main_WBS_ID: 'MOD-1', Is_Archived: 'FALSE' }],
    Activity: [{ Project_ID: 'PRJ-1', Sub_WBS_ID: 'ACT-1', Parent_Main_WBS_ID: 'MOD-1',
      Planned_Progress: 25, Actual_Progress: 20, WBS_Weight: 100, Is_Archived: 'FALSE' }],
    Task: []
  };
  return {
    getTableRecords_: table => tables[table] || [],
    isTruthySheetFlag_: value => String(value || '').toUpperCase() === 'TRUE',
    buildProjectWbsProgressProjection_: () => ({
      rollupWeightBasis: 'LEGACY_COMPATIBILITY',
      mainWeightById: { 'MOD-1': 100 }, subWeightById: { 'ACT-1': 100 },
      subProgressById: { 'ACT-1': 20 }, activityWeightById: {}, activityProgressById: {}, orphanTasks: []
    })
  };
}

test('Weekly Report canonical fields win while historical aliases remain readable', () => {
  const both = normalize({
    Ongoing_Activities: 'Canonical ongoing',
    Activities_Completed: 'Legacy completed',
    Ongoing_Tasks: 'Legacy task',
    Pending_Activities: 'Canonical pending',
    Pending_Tasks: 'Legacy pending',
    Accomplishments: 'Canonical accomplishment',
    Key_Accomplishments: 'Legacy accomplishment',
    Issues_Encountered: 'Canonical issue',
    Major_Concerns: 'Legacy concern',
    Risks_and_Issues: 'Legacy risk',
    Next_Steps: 'Canonical next',
    Planned_Activities: 'Legacy next',
    Management_Attention_Required: 'Canonical attention',
    Management_Support_Required: 'Legacy support column',
    Management_Support_Needed: 'Legacy UI alias',
    _rowIndex: 12
  });
  assert.equal(both.Ongoing_Activities, 'Canonical ongoing');
  assert.equal(both.Pending_Activities, 'Canonical pending');
  assert.equal(both.Accomplishments, 'Canonical accomplishment');
  assert.equal(both.Issues_Encountered, 'Canonical issue');
  assert.equal(both.Next_Steps, 'Canonical next');
  assert.equal(both.Management_Attention_Required, 'Canonical attention');
  assert.equal(both._rowIndex, undefined);

  const legacy = normalize({
    Activities_Completed: 'Old ongoing',
    Pending_Tasks: 'Old pending',
    Key_Accomplishments: 'Old accomplishments',
    Major_Concerns: 'Old concern',
    Risks_and_Issues: 'Old risk',
    Planned_Activities: 'Old next steps',
    Management_Support_Required: 'Old management support'
  });
  assert.equal(legacy.Ongoing_Activities, 'Old ongoing');
  assert.equal(legacy.Pending_Activities, 'Old pending');
  assert.equal(legacy.Accomplishments, 'Old accomplishments');
  assert.equal(legacy.Issues_Encountered, 'Old concern · Old risk');
  assert.equal(legacy.Next_Steps, 'Old next steps');
  assert.equal(legacy.Management_Attention_Required, 'Old management support');
});

test('Weekly Report save accepts legacy request aliases but writes canonical fields only', () => {
  let saved = null, updated = false;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    withWeeklyReportMutationLock_: callback => callback(),
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: (table, idColumn, id) => {
      if (table === 'Projects') return { Project_ID: 'PRJ-1', Project_Manager: 'PM' };
      return null;
    },
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-0001',
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    updateRecordById_: () => { updated = true; },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20',
    Ongoing_Tasks: 'Legacy ongoing input',
    Pending_Tasks: 'Legacy pending input',
    Management_Support_Needed: 'Legacy support input',
    Key_Accomplishments: 'Legacy accomplishments input',
    Planned_Activities: 'Legacy next steps input',
    Major_Concerns: 'Legacy concern input'
  });
  assert.equal(result.success, true);
  assert.equal(saved.Ongoing_Activities, 'Legacy ongoing input');
  assert.equal(saved.Pending_Activities, 'Legacy pending input');
  assert.equal(saved.Management_Attention_Required, 'Legacy support input');
  assert.equal(saved.Accomplishments, 'Legacy accomplishments input');
  assert.equal(saved.Next_Steps, 'Legacy next steps input');
  assert.equal(saved.Issues_Encountered, 'Legacy concern input');
  for (const alias of ['Ongoing_Tasks', 'Pending_Tasks', 'Management_Support_Needed',
    'Management_Support_Required', 'Activities_Completed', 'Planned_Activities',
    'Key_Accomplishments', 'Major_Concerns', 'Risks_and_Issues']) {
    assert.equal(Object.prototype.hasOwnProperty.call(saved, alias), false, alias + ' must not be written');
  }
  assert.equal(updated, false);
});


test('Weekly Report API requires both period fields and finite 0–100 progress snapshots', () => {
  let writes = 0;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    withWeeklyReportMutationLock_: callback => callback(),
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: table => table === 'Projects'
      ? { Project_ID: 'PRJ-1', Project_Manager: 'PM', Overall_Planned_Progress: 25, Overall_Actual_Progress: 20 }
      : null,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-0002',
    getNowTimestamp_: () => '2026-12-19T00:00:00Z',
    insertRecord_: () => { writes++; },
    writeAuditLog_: () => {}
  });
  const base = { Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20', Snapshot_Source: 'USER_ATTESTED' };
  assert.throws(() => save('PRJ-1', { Reporting_Week: 'W51' }), /Both Reporting Week and Reporting Period are required/);
  for (const value of [NaN, Infinity, -0.1, 100.1, 'not-a-number']) {
    assert.throws(() => save('PRJ-1', Object.assign({}, base, { Overall_Planned_Progress: value })), /finite number between 0 and 100/);
    assert.throws(() => save('PRJ-1', Object.assign({}, base, { Overall_Actual_Progress: value })), /finite number between 0 and 100/);
  }
  assert.equal(writes, 0);
  const valid = save('PRJ-1', Object.assign({}, base, { Overall_Planned_Progress: 0, Overall_Actual_Progress: 100 }));
  assert.equal(valid.success, true);
  assert.equal(writes, 1);
});

test('Weekly Report CSV and print outputs disclose snapshot provenance', () => {
  const csv = extractFunction(html, 'exportPhase8Csv');
  const print = extractFunction(html, 'printPhase8View');
  assert.match(csv, /Snapshot_Source/);
  assert.match(csv, /Snapshot_As_Of/);
  assert.match(print, /Snapshot_Source/);
  assert.match(print, /Snapshot_As_Of/);
});

test('Weekly Reports module export applies the canonical-first dual-read adapter', () => {
  const exportBody = extractFunction(code, 'apiGetProjectModuleReportData');
  assert.match(exportBody, /if \(key === 'Weekly Reports'\) rows = rows\.map\(normalizeWeeklyReportRecord_\)/);
});

test('Project Overview preserves snapshot provenance but hides absent or incomplete legacy snapshot metadata', () => {
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overview, /Report_Snapshot_Source: r/);
  assert.match(overview, /Report_Snapshot_As_Of: r/);
  assert.match(overview, /Report_Snapshot_Submission_Date:/);
  assert.match(html, /r\.Submitted && \(r\.Reported_Snapshot_Actual_Progress != null/);
  assert.match(html, /Report_Snapshot_Source \?/);
  assert.match(html, /Report_Snapshot_As_Of \?/);
  assert.match(html, /Report_Snapshot_Submission_Date \?/);
  assert.match(html, /Reported_Snapshot_Actual_Progress != null \? formatProjectProgress_/);
  assert.match(html, /Reported_Snapshot_Planned_Progress != null \? formatProjectProgress_/);
  const narrativeUi = html.slice(html.indexOf('Weekly Narrative Updates'), html.indexOf('Weekly Narrative Updates') + 5000);
  assert.doesNotMatch(narrativeUi, /Unknown \(legacy\)|Not recorded \(legacy\)/);
  assert.match(html, /flex w-fit max-w-full flex-wrap justify-end gap-2 self-end/);
  assert.ok(html.includes('min-w-[150px] rounded-md border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-right'));
  assert.ok(html.includes('min-w-[170px] rounded-md border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-right'));
  assert.match(html, /Current WBS Actual/);
  assert.ok(html.includes('Earned / Assigned Weight'));
});

test('Weekly Report reads and Project Overview apply the canonical dual-read adapter', () => {
  const read = extractFunction(code, 'apiGetProgressAndWeeklyReports');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(read, /\.map\(normalizeWeeklyReportRecord_\)/);
  assert.match(overview, /\.map\(normalizeWeeklyReportRecord_\)/);
  assert.match(overview, /Key_Accomplishments: r \? \(r\.Accomplishments \|\| r\.Key_Accomplishments/);
  assert.match(overview, /Ongoing_Activities: r \? \(r\.Ongoing_Activities/);
  assert.match(overview, /Management_Attention_Required: r \? \(r\.Management_Attention_Required/);
  assert.match(overview, /Next_Steps: r \? \(r\.Next_Steps \|\| r\.Planned_Activities/);
  assert.doesNotMatch(overview, /Next_Steps: r \? \(r\.Next_Steps \|\| r\.Planned_Activities \|\| r\.Pending_Activities/);
  assert.match(overview, /Management_Attention_Required: r \? \(r\.Management_Attention_Required/);
});

test('Weekly Report UI submit, display, edit, print and CSV export use canonical fields', () => {
  assert.match(html, /Ongoing_Activities: document\.getElementById\('p8-wk-ongoing'\)\.value/);
  assert.match(html, /Pending_Activities: document\.getElementById\('p8-wk-pending'\)\.value/);
  assert.match(html, /Management_Attention_Required: document\.getElementById\('p8-wk-support'\)\.value/);
  assert.match(html, /r\.Ongoing_Activities/);
  assert.match(html, /r\.Pending_Activities/);
  assert.match(html, /r\.Management_Attention_Required/);
  assert.match(html, /'Ongoing_Activities', 'Accomplishments', 'Pending_Activities'/);
  assert.match(html, /placeholder=\"e\.g\. 2026-W47\"/);
  assert.match(html, /Mon–Sun/);
  assert.match(html, /SYSTEM_WBS/);
  assert.match(html, /USER_ATTESTED/);
  assert.match(html, /Snapshot_As_Of/);
  assert.match(html, /value="UNCLASSIFIED_LEGACY" disabled/);
  assert.match(extractFunction(html, 'editWeeklyReport'), /legacySourceOption\.disabled = Boolean/);
  assert.match(extractFunction(html, 'resetWeeklyReportForm'), /legacySourceOption\.disabled = true/);
  assert.doesNotMatch(html, /Ongoing_Tasks|Pending_Tasks|Management_Support_Needed/);
});

test('Weekly Reports physical schema retains canonical fields and legacy compatibility columns', () => {
  assert.match(schema, /"Ongoing_Activities"/);
  assert.match(schema, /"Pending_Activities"/);
  assert.match(schema, /"Management_Attention_Required"/);
  assert.match(schema, /"Activities_Completed"/);
  assert.match(schema, /"Planned_Activities"/);
  assert.match(schema, /"Management_Support_Required"/);
});


test('Weekly Report edits preserve original submitter and submission chronology while auditing the editor', () => {
  const original = {
    Report_ID: 'WKR-0042', Project_ID: 'PRJ-1', Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20', Main_WBS_ID: 'MOD-1',
    Submitted_By: 'Original Author (author@example.com)',
    Submission_Date: '2026-12-18T08:00:00Z',
    Overall_Planned_Progress: 25, Overall_Actual_Progress: 20
  };
  let updated = null;
  const auditEvents = [];
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    withWeeklyReportMutationLock_: callback => callback(),
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: (table, idColumn, id) => {
      if (table === 'Weekly_Reports') return Object.assign({ _rowIndex: 7 }, original);
      if (table === 'Projects') return { Project_ID: 'PRJ-1', Project_Manager: 'PM' };
      return null;
    },
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Editor', email: 'editor@example.com' } }),
    getNowTimestamp_: () => '2026-12-20T09:00:00Z',
    updateRecordById_: (table, key, id, record) => { updated = Object.assign({}, record); },
    writeAuditLog_: (ctx, action, entity, id, before, after) => auditEvents.push({ action, actor: ctx.user.email, before, after })
  });
  const result = save('PRJ-1', {
    Report_ID: 'WKR-0042',
    Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20',
    Main_WBS_ID: 'MOD-1',
    Accomplishments: 'Corrected narrative'
  });
  assert.equal(result.success, true);
  assert.equal(updated.Submitted_By, original.Submitted_By);
  assert.equal(updated.Submission_Date, original.Submission_Date);
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].action, 'UPDATE_WEEKLY_REPORT');
  assert.equal(auditEvents[0].actor, 'editor@example.com');
  assert.equal(auditEvents[0].before.Submitted_By, original.Submitted_By);
  assert.equal(auditEvents[0].after.Submitted_By, original.Submitted_By);
});

test('Project Overview latest Weekly Report selection is chronological and deterministic on ties', () => {
  const getTime = loadFunction(code, 'getWeeklyReportSubmissionSortValue_', {});
  const isLater = loadFunction(code, 'isWeeklyReportLaterSubmission_', {
    getWeeklyReportSubmissionSortValue_: getTime
  });
  const older = { Report_ID: 'WKR-0009', Submission_Date: '2026-12-17T08:00:00Z' };
  const newer = { Report_ID: 'WKR-0002', Submission_Date: '2026-12-18T08:00:00Z' };
  const sameTimeLowerId = { Report_ID: 'WKR-0010', Submission_Date: '2026-12-18T08:00:00Z' };
  const sameTimeHigherId = { Report_ID: 'WKR-0011', Submission_Date: '2026-12-18T08:00:00Z' };
  assert.equal(isLater(newer, older), true);
  assert.equal(isLater(older, newer), false);
  assert.equal(isLater(sameTimeHigherId, sameTimeLowerId), true);
  assert.equal(isLater(sameTimeLowerId, sameTimeHigherId), false);
  assert.equal(isLater({ Report_ID: 'WKR-0002' }, { Report_ID: 'WKR-0001' }), true);
});


test('Weekly Report lifecycle defaults legacy blank status to Submitted and preserves explicit states', () => {
  assert.equal(normalize({ Report_ID: 'WKR-OLD' }).Report_Status, 'Submitted');
  assert.equal(normalize({ Report_Status: 'Approved' }).Report_Status, 'Approved');
  assert.equal(normalize({ Report_Status: 'Voided', Void_Reason: 'Superseded' }).Void_Reason, 'Superseded');
});

test('Weekly Report save creates new reports as Submitted and never trusts a client-supplied lifecycle state', () => {
  let saved = null;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: (table) => table === 'Projects' ? { Project_ID: 'PRJ-1', Project_Manager: 'PM' } : null,
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-9001',
    getNowTimestamp_: () => '2026-12-20T00:00:00Z',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Overall_Planned_Progress: 20, Overall_Actual_Progress: 10, Report_Status: 'Approved'
  });
  assert.equal(result.success, true);
  assert.equal(saved.Report_Status, 'Submitted');
  assert.equal(saved.Void_Reason, '');
});


test('Weekly Report lifecycle normalization is case-insensitive and Project Overview excludes voided records', () => {
  assert.equal(normalize({ Report_Status: 'approved' }).Report_Status, 'Approved');
  assert.equal(normalize({ Report_Status: 'vOiDeD' }).Report_Status, 'Voided');
  const overview = extractFunction(code, 'apiGetProjectOverviewData');
  assert.match(overview, /Report_Status !== 'Voided'/);
  assert.match(html, /apiVoidWeeklyReport/);
  assert.match(html, /Void reason:/);
});


test('new Weekly Report correction must reference a voided report in the same project', () => {
  let inserted = null;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: (table, column, id) => {
      if (table === 'Projects') return { Project_ID: 'PRJ-1', Project_Manager: 'PM' };
      if (table === 'Weekly_Reports' && id === 'WKR-VOID') return { Report_ID: id, Project_ID: 'PRJ-1', Report_Status: 'Voided' };
      return null;
    },
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-CORR',
    getNowTimestamp_: () => '2026-12-20T00:00:00Z',
    insertRecord_: (table, record) => { inserted = record; },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Overall_Planned_Progress: 20, Overall_Actual_Progress: 10,
    Corrects_Report_ID: 'WKR-VOID'
  });
  assert.equal(result.success, true);
  assert.equal(inserted.Corrects_Report_ID, 'WKR-VOID');
});


test('snapshot source normalizer accepts only the two approved provenance values', () => {
  const normalizeSource = loadFunction(code, 'normalizeWeeklyReportSnapshotSource_', {});
  assert.equal(normalizeSource('SYSTEM_WBS'), 'SYSTEM_WBS');
  assert.equal(normalizeSource('user_attested'), 'USER_ATTESTED');
  assert.throws(() => normalizeSource('UNKNOWN'), /Snapshot Source/);
});

test('Weekly Report system snapshot ignores client percentages and stamps server time', () => {
  let saved = null;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: table => table === 'Projects' ? { Project_ID: 'PRJ-1', Project_Manager: 'PM' } : null,
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-SYSTEM',
    getNowTimestamp_: () => '2026-12-20T08:30:00+08:00',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Snapshot_Source: 'SYSTEM_WBS', Snapshot_As_Of: '1999-01-01T00:00:00Z', Overall_Planned_Progress: 99, Overall_Actual_Progress: 98
  });
  assert.equal(result.success, true);
  assert.notEqual(saved.Overall_Planned_Progress, 99);
  assert.notEqual(saved.Overall_Actual_Progress, 98);
  assert.equal(saved.Snapshot_Source, 'SYSTEM_WBS');
  assert.equal(saved.Snapshot_As_Of, '2026-12-20T08:30:00+08:00');
});

test('Weekly Report user-attested snapshot stores supplied percentages with server timestamp', () => {
  let saved = null;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: table => table === 'Projects' ? { Project_ID: 'PRJ-1', Project_Manager: 'PM' } : null,
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-ATTESTED',
    getNowTimestamp_: () => '2026-12-20T08:31:00+08:00',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Snapshot_Source: 'USER_ATTESTED', Overall_Planned_Progress: 71.25, Overall_Actual_Progress: 64.5
  });
  assert.equal(result.success, true);
  assert.equal(saved.Overall_Planned_Progress, 71.25);
  assert.equal(saved.Overall_Actual_Progress, 64.5);
  assert.equal(saved.Snapshot_Source, 'USER_ATTESTED');
  assert.equal(saved.Snapshot_As_Of, '2026-12-20T08:31:00+08:00');
  assert.throws(() => save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Snapshot_Source: 'USER_ATTESTED', Overall_Planned_Progress: '', Overall_Actual_Progress: 64.5
  }), /finite number between 0 and 100/);
});

test('legacy report edit preserves unknown snapshot provenance and original percentages', () => {
  let saved = null;
  const existing = {
    Report_ID: 'WKR-LEGACY', Project_ID: 'PRJ-1', Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20', Overall_Planned_Progress: 33,
    Overall_Actual_Progress: 27, Report_Status: 'Submitted', Snapshot_Source: '', Snapshot_As_Of: ''
  };
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: (table, column, id) => table === 'Projects'
      ? { Project_ID: 'PRJ-1', Project_Manager: 'PM' } : table === 'Weekly_Reports' ? existing : null,
    assertRecordProjectOwnership_: () => true,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    getNowTimestamp_: () => '2026-12-20T08:32:00+08:00',
    updateRecordById_: (table, key, id, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  const result = save('PRJ-1', {
    Report_ID: 'WKR-LEGACY', Reporting_Week: '2026-W51',
    Reporting_Period: '2026-12-14 to 2026-12-20',
    Overall_Planned_Progress: 90, Overall_Actual_Progress: 90
  });
  assert.equal(result.success, true);
  assert.equal(saved.Overall_Planned_Progress, 33);
  assert.equal(saved.Overall_Actual_Progress, 27);
  assert.equal(saved.Snapshot_Source, '');
  assert.equal(saved.Snapshot_As_Of, '');
});

test('ISO 8601 Weekly Report periods require the exact matching Monday–Sunday range', () => {
  const validate = loadFunction(code, 'validateWeeklyReportPeriod_', {});
  assert.deepEqual(JSON.parse(JSON.stringify(validate('2026-W51', '2026-12-14 to 2026-12-20'))), {
    reportingWeek: '2026-W51', reportingPeriod: '2026-12-14 to 2026-12-20'
  });
  assert.deepEqual(JSON.parse(JSON.stringify(validate('2027-W01', '2027-01-04 to 2027-01-10'))), {
    reportingWeek: '2027-W01', reportingPeriod: '2027-01-04 to 2027-01-10'
  });
  for (const [week, period] of [
    ['W51', '2026-12-14 to 2026-12-20'],
    ['2026-W54', '2026-12-28 to 2027-01-03'],
    ['2026-W51', '2026-12-15 to 2026-12-21'],
    ['2026-W51', '2026-12-14 to 2026-12-21'],
    ['2026-W51', '2026-02-30 to 2026-03-08'],
    ['2026-W52', '2026-12-14 to 2026-12-20']
  ]) assert.throws(() => validate(week, period), /ISO 8601|Reporting Period|Reporting Week/);
});

test('Weekly Report save rejects non-ISO week labels and mismatched date periods before persistence', () => {
  let writes = 0;
  const save = loadFunction(code, 'apiSaveWeeklyReportLocked_', {
    withWeeklyReportMutationLock_: callback => callback(),
    normalizeWeeklyReportRecord_: normalize,
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    ...weeklyProgressReadModel_(),
    findRecordRowById_: table => table === 'Projects'
      ? { Project_ID: 'PRJ-1', Project_Manager: 'PM' } : null,
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.com' } }),
    generateNextId_: () => 'WKR-ISO',
    getNowTimestamp_: () => '2026-12-20T00:00:00Z',
    insertRecord_: () => { writes++; },
    writeAuditLog_: () => {}
  });
  assert.throws(() => save('PRJ-1', {
    Reporting_Week: 'W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Overall_Planned_Progress: 20, Overall_Actual_Progress: 10
  }), /ISO 8601/);
  assert.throws(() => save('PRJ-1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-15 to 2026-12-21',
    Overall_Planned_Progress: 20, Overall_Actual_Progress: 10
  }), /Monday–Sunday/);
  assert.equal(writes, 0);
});

// Re-trigger the contract suite after correcting the ISO validator's regex escaping.
