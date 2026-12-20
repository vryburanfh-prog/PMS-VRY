'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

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

function loadFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Project Controls validator enforces required fields, enumerations, dates, risk scores and safe URLs', () => {
  const validate = loadFunction('validateProjectControlRecord_', {});
  assert.throws(() => validate('Milestones', {}), /Milestone Name is required/);
  assert.throws(() => validate('Milestones', { Milestone_Name: 'M', Milestone_Status: 'Unknown' }), /Unsupported Milestone Status/);
  assert.throws(() => validate('Milestones', { Milestone_Name: 'M', Forecast_Date: '2026-02-30' }), /valid calendar date/);
  assert.throws(() => validate('Risks', { Risk_Description: 'Risk', Probability: '6 - Certain', Impact_Level: '3 - Moderate' }), /Probability must be a supported value/);
  assert.throws(() => validate('Repository', { Repository_Name: 'Docs', Repository_URL: 'javascript:alert(1)' }), /valid HTTP or HTTPS URL/);
  assert.doesNotThrow(() => validate('Repository', { Repository_Name: 'Docs', Repository_URL: 'https://drive.google.com/folder/123' }));
});

test('Project Controls WBS scope requires paired Module/Activity and active same-Project parents', () => {
  const assertScope = loadFunction('assertProjectControlWbsScope_', {
    DB_CONFIG: { TABS: { MAIN_WBS: 'Module', SUB_WBS: 'Activity' } },
    findRecordRowById_: (table, key, id) => {
      if (table === 'Module' && id === 'M1') return { Project_ID: 'P1', Main_WBS_ID: 'M1', Is_Archived: 'FALSE' };
      if (table === 'Activity' && id === 'A1') return { Project_ID: 'P1', Sub_WBS_ID: 'A1', Parent_Main_WBS_ID: 'M1', Is_Archived: 'FALSE' };
      if (table === 'Activity' && id === 'A2') return { Project_ID: 'P1', Sub_WBS_ID: 'A2', Parent_Main_WBS_ID: 'M2', Is_Archived: 'FALSE' };
      return null;
    }
  });
  const cfg = { wbsMainCol: 'Main_WBS_ID', wbsSubCol: 'Sub_WBS_ID' };
  assert.doesNotThrow(() => assertScope('P1', cfg, { Main_WBS_ID: '', Sub_WBS_ID: '' }, null));
  assert.throws(() => assertScope('P1', cfg, { Main_WBS_ID: '', Sub_WBS_ID: 'A1' }, null), /requires its parent Module/);
  assert.doesNotThrow(() => assertScope('P1', cfg, { Main_WBS_ID: 'M1', Sub_WBS_ID: 'A1' }, null));
  assert.throws(() => assertScope('P1', cfg, { Main_WBS_ID: 'M1', Sub_WBS_ID: 'A2' }, null), /selected Module and Project/);
  assert.throws(() => assertScope('P1', cfg, { Main_WBS_ID: 'M2', Sub_WBS_ID: '' }, null), /active and belong to the same Project/);
  const existing = { Main_WBS_ID: 'M2', Sub_WBS_ID: '' };
  assert.doesNotThrow(() => assertScope('P1', cfg, { Main_WBS_ID: 'M2', Sub_WBS_ID: '' }, existing));
});

test('Project Controls API rejects unallowlisted fields and never trusts caller Project_ID or record identity', () => {
  const fields = ['Milestone_ID', 'Project_ID', 'Main_WBS_ID', 'Sub_WBS_ID', 'Milestone_Name', 'Description', 'Baseline_Date', 'Forecast_Date', 'Actual_Date', 'Responsible_Person', 'Milestone_Status', 'Remarks'];
  let inserted = null;
  const cfg = { Milestones: { tab: 'Milestones', module: 'Milestones', idCol: 'Milestone_ID', prefix: 'MLS', pad: 4, wbsMainCol: 'Main_WBS_ID', wbsSubCol: 'Sub_WBS_ID' } };
  const api = loadFunction('apiSaveProjectControlRecord', {
    withWbsExecutionMutationLock_: callback => callback(),
    CONTROLS_REGISTRY_CONFIG: cfg,
    PMS_DATABASE_SCHEMA_HEADERS_: { Milestones: fields },
    getProjectControlFieldContract_: loadFunction('getProjectControlFieldContract_', { PMS_DATABASE_SCHEMA_HEADERS_: { Milestones: fields } }),
    validateProjectControlRecord_: loadFunction('validateProjectControlRecord_', {}),
    assertProjectControlWbsScope_: () => {},
    findRecordRowById_: () => null,
    assertPermission_: () => ({ user: { fullName: 'Tester' } }),
    generateNextId_: () => 'MLS-0001',
    computeRiskRatingLabel_: () => ({ label: '3 - Medium' }),
    insertRecord_: (_tab, record) => { inserted = Object.assign({}, record); },
    writeAuditLog_: () => {}
  });
  assert.throws(() => api('P1', 'Milestones', { Milestone_Name: 'M', Injected_Field: 'bad' }), /Unsupported fields.*Injected_Field/);
  const result = api('P1', 'Milestones', { Milestone_ID: 'MLS-9999', Project_ID: 'P2', Milestone_Name: 'Kickoff', Milestone_Status: 'Pending' });
  assert.equal(result.success, true);
  assert.equal(inserted.Milestone_ID, 'MLS-0001');
  assert.equal(inserted.Project_ID, 'P1');
  assert.equal(inserted.Milestone_Name, 'Kickoff');
});

test('Project Controls API source declares schema allowlist, server metadata and WBS relationship validation', () => {
  const body = extractFunction(code, 'apiSaveProjectControlRecordLocked_');
  assert.match(body, /getProjectControlFieldContract_\(cfg\)/);
  assert.match(body, /unknownFields/);
  assert.match(body, /cleanRecord\.Project_ID = pid/);
  assert.match(body, /validateProjectControlRecord_\(registryKey, cleanRecord\)/);
  assert.match(body, /assertProjectControlWbsScope_\(pid, cfg, cleanRecord, existing\)/);
});
