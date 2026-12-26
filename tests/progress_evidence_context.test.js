'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');
const progressSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProgressMeasurement.gs'), 'utf8');

function extractTopLevelFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1;
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = open + 1; i < source.length && depth > 0; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (lineComment) {
      if (ch === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === '*' && next === '/') {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '/') {
      lineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      blockComment = true;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

const evidenceHelper = extractTopLevelFunction(databaseSource, 'hasApprovedProgressEvidenceForTask_');
const taskProgressHelper = extractTopLevelFunction(databaseSource, 'getEffectiveTaskActualProgress_');
const projectionHelper = extractTopLevelFunction(databaseSource, 'buildProjectWbsProgressProjection_');

function loadEvidenceSandbox(legacyRows) {
  let legacyReads = 0;
  const sandbox = {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
    getTableRecords_(tableName) {
      legacyReads++;
      assert.equal(tableName, 'Progress_Updates');
      return legacyRows || [];
    }
  };
  vm.createContext(sandbox);
  new vm.Script(evidenceHelper, { filename: 'hasApprovedProgressEvidenceForTask_' }).runInContext(sandbox);
  return {
    sandbox,
    getLegacyReadCount: () => legacyReads
  };
}

function loadTaskProgressSandbox() {
  let legacyReads = 0;
  const sandbox = {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
    getTableRecords_() {
      legacyReads++;
      throw new Error('UNEXPECTED_LEGACY_PROGRESS_UPDATES_READ');
    },
    normalizeProgressMethod_(value) {
      return String(value || 'Approved Activity Weights');
    },
    isTruthySheetFlag_(value) {
      return value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase());
    }
  };
  vm.createContext(sandbox);
  new vm.Script(progressSource, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  new vm.Script(evidenceHelper + '\n' + taskProgressHelper, { filename: 'TaskProgressHelpers.gs' }).runInContext(sandbox);
  return { sandbox, getLegacyReadCount: () => legacyReads };
}

const approvedEvidence = {
  Project_ID: 'PRJ-A',
  Activity_ID: 'TSK-001',
  Approval_Status: 'Approved',
  Evidence_Reference: 'DRIVE-REF-001',
  Reported_Progress_Pct: 100
};

test('explicit progress evidence rows are authoritative and never call the legacy table reader', () => {
  const harness = loadEvidenceSandbox([]);
  const task = { Project_ID: 'PRJ-A', Activity_ID: 'TSK-001' };
  assert.equal(harness.sandbox.hasApprovedProgressEvidenceForTask_(task, [approvedEvidence]), true);
  assert.equal(harness.getLegacyReadCount(), 0);
});

test('explicit empty or mismatched evidence cannot approve a binary Task milestone', () => {
  const harness = loadEvidenceSandbox([]);
  const task = { Project_ID: 'PRJ-A', Activity_ID: 'TSK-001' };
  assert.equal(harness.sandbox.hasApprovedProgressEvidenceForTask_(task, []), false);
  assert.equal(harness.sandbox.hasApprovedProgressEvidenceForTask_(task, [
    Object.assign({}, approvedEvidence, { Project_ID: 'PRJ-B' }),
    Object.assign({}, approvedEvidence, { Activity_ID: 'TSK-OTHER' }),
    Object.assign({}, approvedEvidence, { Approval_Status: 'Pending' }),
    Object.assign({}, approvedEvidence, { Evidence_Reference: '', Notes: '' }),
    Object.assign({}, approvedEvidence, { Reported_Progress_Pct: 99 })
  ]), false);
  assert.equal(harness.getLegacyReadCount(), 0);
});

test('omitted evidence argument preserves the legacy fallback for existing single-workbook callers', () => {
  const harness = loadEvidenceSandbox([approvedEvidence]);
  const task = { Project_ID: 'PRJ-A', Activity_ID: 'TSK-001' };
  assert.equal(harness.sandbox.hasApprovedProgressEvidenceForTask_(task), true);
  assert.equal(harness.getLegacyReadCount(), 1);
});

test('invalid explicit evidence source fails closed instead of falling back to the legacy database', () => {
  const harness = loadEvidenceSandbox([approvedEvidence]);
  const task = { Project_ID: 'PRJ-A', Activity_ID: 'TSK-001' };
  assert.throws(
    () => harness.sandbox.hasApprovedProgressEvidenceForTask_(task, { rows: [approvedEvidence] }),
    /PROGRESS_EVIDENCE_ROWS_INVALID/
  );
  assert.equal(harness.getLegacyReadCount(), 0);
});

test('Task milestone progress consumes the supplied project-local evidence rows', () => {
  const harness = loadTaskProgressSandbox();
  const task = {
    Project_ID: 'PRJ-A',
    Activity_ID: 'TSK-001',
    Progress_Measurement_Method: 'MILESTONE_BINARY',
    Actual_Progress: 100
  };
  assert.equal(
    harness.sandbox.getEffectiveTaskActualProgress_(task, 'Approved Activity Weights', [approvedEvidence]),
    100
  );
  assert.throws(
    () => harness.sandbox.getEffectiveTaskActualProgress_(task, 'Approved Activity Weights', []),
    /binary milestone earns 100% only after supporting evidence has been approved/
  );
  assert.equal(harness.getLegacyReadCount(), 0);
});

test('WBS projection forwards one explicit evidence snapshot to child Task progress evaluation', () => {
  const suppliedRows = [approvedEvidence];
  let taskProgressEvidenceArgument;
  const main = { Project_ID: 'PRJ-A', Main_WBS_ID: 'MOD-001', WBS_Weight: 100 };
  const activity = {
    Project_ID: 'PRJ-A', Sub_WBS_ID: 'ACT-001',
    Parent_Main_WBS_ID: 'MOD-001', WBS_Weight: 100
  };
  const task = {
    Project_ID: 'PRJ-A', Activity_ID: 'TSK-001',
    Main_WBS_ID: 'MOD-001', Sub_WBS_ID: 'ACT-001',
    Activity_Weight: 100, Progress_Measurement_Method: 'MILESTONE_BINARY',
    Actual_Progress: 100
  };
  const sandbox = {
    PMS_PROGRESS_ROLLUP_BASES_: {
      LEGACY: 'LEGACY_COMPATIBILITY',
      TECHNICAL: 'TECHNICAL_WBS_WEIGHT',
      MANUAL: 'MANUAL_WBS_WEIGHT'
    },
    normalizeProgressMethod_: value => String(value || 'Approved Activity Weights'),
    getProjectRollupWeightBasis_: () => 'TECHNICAL_WBS_WEIGHT',
    getProjectRollupWeight_: (record, isTask) => Number(record[isTask ? 'Activity_Weight' : 'WBS_Weight']) || 0,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    validateTaskParentChain_: () => ({
      activeMainRows: [main],
      activeSubRows: [activity],
      validTasks: [task],
      orphanTasks: [],
      tasksBySubId: { 'ACT-001': [task] }
    }),
    getEffectiveExecutionProgress_: () => ({ valid: true, progress: 0 }),
    getEffectiveTaskActualProgress_(record, method, evidenceRows) {
      taskProgressEvidenceArgument = evidenceRows;
      return evidenceRows === suppliedRows ? 100 : 0;
    }
  };
  vm.createContext(sandbox);
  new vm.Script(progressSource, { filename: 'ProgressMeasurement.gs' }).runInContext(sandbox);
  new vm.Script(projectionHelper, { filename: 'buildProjectWbsProgressProjection_' }).runInContext(sandbox);

  const projection = sandbox.buildProjectWbsProgressProjection_(
    { Project_ID: 'PRJ-A', Progress_Method: 'Approved Activity Weights' },
    [main], [activity], [task], suppliedRows
  );

  assert.equal(taskProgressEvidenceArgument, suppliedRows);
  assert.equal(projection.activityProgressById['TSK-001'], 100);
});
