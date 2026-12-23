'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProjectControlsRegistry.gs'), 'utf8');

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
  const configFactory = name === 'getControlsRegistryConfig_' ? '' : extractFunction(code, 'getControlsRegistryConfig_') + '\n';
  new vm.Script(configFactory + extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}


test('Project Controls registry configuration resolves DB_CONFIG lazily at function call time', () => {
  const factory = loadFunction('getControlsRegistryConfig_', {
    DB_CONFIG: { TABS: { MILESTONES: 'Milestones', DELIVERABLES: 'Deliverables', PERMITS: 'Permits', RISKS: 'Risks', ISSUES: 'Issues', REPOSITORY: 'Repository_Links', APPROVALS: 'Approvals' } }
  });
  const config = factory();
  assert.equal(Object.keys(config).length, 7);
  assert.equal(config.Milestones.tab, 'Milestones');
  assert.equal(config.Deliverables.tab, 'Deliverables');
  assert.equal(config.Permits.tab, 'Permits');
  assert.equal(config.Risks.tab, 'Risks');
  assert.equal(config.Issues.tab, 'Issues');
  assert.equal(config.Repository.tab, 'Repository_Links');
  assert.equal(config.Approvals.tab, 'Approvals');
});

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
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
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
  const api = loadFunction('apiSaveProjectControlRecordLocked_', {
    DB_CONFIG: { TABS: { MILESTONES: 'Milestones' } },
    PMS_DATABASE_SCHEMA_HEADERS_: { Milestones: fields },
    getProjectControlFieldContract_: loadFunction('getProjectControlFieldContract_', { PMS_DATABASE_SCHEMA_HEADERS_: { Milestones: fields } }),
    validateProjectControlRecord_: loadFunction('validateProjectControlRecord_', {}),
    assertProjectControlWbsScope_: () => {},
    findRecordRowById_: () => null,
    assertRecordProjectOwnership_: () => {},
    createProjectControlMutationContext_: (operation, projectId, registryKey, recordId) => ({ operation, projectId, registryKey, recordId, completedStages: [], currentStage: '', writeAttempted: false, actorContext: null }),
    runProjectControlMutationStep_: (mutation, stage, callback) => { mutation.currentStage = stage; mutation.writeAttempted = true; const result = callback(); mutation.completedStages.push(stage); mutation.currentStage = ''; return result; },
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


function loadProjectControlsMutationHarness(overrides) {
  const names = [
    'getControlsRegistryConfig_',
    'createProjectControlMutationContext_',
    'runProjectControlMutationStep_',
    'projectControlMutationFailureResult_',
    'apiSaveProjectControlRecord',
    'apiSaveProjectControlRecordLocked_',
    'apiDeleteProjectControlRecord',
    'apiDeleteProjectControlRecordLocked_'
  ];
  const sandbox = Object.assign({
    DB_CONFIG: { TABS: { MILESTONES: 'Milestones', DELIVERABLES: 'Deliverables', PERMITS: 'Permits', RISKS: 'Risks', ISSUES: 'Issues', REPOSITORY: 'Repository_Links', APPROVALS: 'Approvals' } },
    withWbsExecutionMutationLock_: callback => callback(),
    getProjectControlFieldContract_: () => ['Milestone_ID', 'Project_ID', 'Milestone_Name'],
    findRecordRowById_: () => null,
    assertRecordProjectOwnership_: () => {},
    assertPermission_: () => ({ user: { fullName: 'Tester' } }),
    generateNextId_: () => 'MLS-0001',
    validateProjectControlRecord_: () => {},
    assertProjectControlWbsScope_: () => {},
    insertRecord_: () => {},
    updateRecordById_: () => ({ previous: { Milestone_Name: 'Old' }, updated: { Milestone_Name: 'New' } }),
    writeAuditLog_: () => {},
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({ deleteRow: () => {} }) }),
    invalidateTableCache_: () => {},
    Utilities: { getUuid: () => 'operation-1' }
  }, overrides || {});
  vm.createContext(sandbox);
  const source = names.map(name => extractFunction(code, name)).join('\n\n') +
    '\n; globalThis.apiSave = apiSaveProjectControlRecord;' +
    '\n; globalThis.apiDelete = apiDeleteProjectControlRecord;';
  new vm.Script(source).runInContext(sandbox);
  return sandbox;
}

test('Project Controls registry create reports uncertain outcome and journals after audit failure', () => {
  let inserts = 0, audits = 0;
  const h = loadProjectControlsMutationHarness({
    insertRecord_: () => { inserts++; },
    writeAuditLog_: () => { audits++; if (audits === 1) throw new Error('primary audit failed'); }
  });
  const result = h.apiSave('P1', 'Milestones', { Milestone_Name: 'Kickoff' });
  assert.equal(inserts, 1);
  assert.equal(result.success, false);
  assert.equal(result.partialFailure, true);
  assert.equal(result.outcome, 'uncertain');
  assert.equal(result.operation, 'CREATE_PROJECT_CONTROL_REGISTRY');
  assert.equal(result.recordId, 'MLS-0001');
  assert.equal(result.failedStage, 'CREATE_MILESTONES audit written');
  assert.deepEqual(Array.from(result.completedStages), ['Registry record inserted']);
  assert.equal(result.journaled, true);
  assert.equal(audits, 2);
});

test('Project Controls registry update reports uncertain outcome when audit fails', () => {
  let updates = 0, audits = 0;
  const existing = { Milestone_ID: 'MLS-0007', Project_ID: 'P1', Milestone_Name: 'Old' };
  const h = loadProjectControlsMutationHarness({
    findRecordRowById_: () => existing,
    updateRecordById_: () => { updates++; return { previous: existing, updated: Object.assign({}, existing, { Milestone_Name: 'New' }) }; },
    writeAuditLog_: () => { audits++; if (audits === 1) throw new Error('primary audit failed'); }
  });
  const result = h.apiSave('P1', 'Milestones', { Milestone_ID: 'MLS-0007', Milestone_Name: 'New' });
  assert.equal(updates, 1);
  assert.equal(result.outcome, 'uncertain');
  assert.equal(result.operation, 'UPDATE_PROJECT_CONTROL_REGISTRY');
  assert.equal(result.failedStage, 'UPDATE_MILESTONES audit written');
  assert.deepEqual(Array.from(result.completedStages), ['Registry record updated']);
  assert.equal(result.journaled, true);
  assert.equal(audits, 2);
});

test('Project Controls registry delete reports uncertain outcome and journals after audit failure', () => {
  let deletes = 0, audits = 0, invalidations = 0;
  const existing = { Milestone_ID: 'MLS-0008', Project_ID: 'P1', _rowIndex: 4 };
  const h = loadProjectControlsMutationHarness({
    findRecordRowById_: () => existing,
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({ deleteRow: () => { deletes++; } }) }),
    invalidateTableCache_: () => { invalidations++; },
    writeAuditLog_: () => { audits++; if (audits === 1) throw new Error('primary audit failed'); }
  });
  const result = h.apiDelete('P1', 'Milestones', 'MLS-0008');
  assert.equal(deletes, 1);
  assert.equal(invalidations, 1);
  assert.equal(result.outcome, 'uncertain');
  assert.equal(result.operation, 'DELETE_PROJECT_CONTROL_REGISTRY');
  assert.equal(result.failedStage, 'DELETE_MILESTONES audit written');
  assert.deepEqual(Array.from(result.completedStages), ['Registry record deleted']);
  assert.equal(result.journaled, true);
  assert.equal(audits, 2);
});

test('Project Controls registry validation rejection remains non-partial and does not journal', () => {
  let audits = 0;
  const h = loadProjectControlsMutationHarness({
    assertPermission_: () => { throw new Error('permission denied'); },
    writeAuditLog_: () => { audits++; }
  });
  const result = h.apiSave('P1', 'Milestones', { Milestone_Name: 'Kickoff' });
  assert.equal(result.success, false);
  assert.equal(result.partialFailure, false);
  assert.equal(result.outcome, 'rejected');
  assert.equal(audits, 0);
});

test('Project Controls registry UI refreshes and warns on uncertain and transport-failure outcomes', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const save = ui.slice(ui.indexOf('function submitControlsRegistryForm'), ui.indexOf('function deleteControlsRegistryRecord'));
  const del = ui.slice(ui.indexOf('function deleteControlsRegistryRecord'), ui.indexOf('// PHASE 8: DAILY PROGRESS LOGS'));
  assert.match(save, /partialFailure === true && res\.outcome === 'uncertain'/);
  assert.match(save, /inspect .*Audit_Logs before retrying/i);
  assert.match(save, /requestedProjectId/);
  assert.match(save, /requestedRegistryKey/);
  assert.match(save, /isCurrentContext\(\)/);
  assert.match(save, /openControlsRegistryModule\(requestedRegistryKey\);\s*refreshAll\(\);/);
  assert.match(save, /if \(!changed\) \{ openControlsRegistryModule\(requestedRegistryKey\); refreshAll\(\); \}/);
  assert.match(del, /partialFailure === true && res\.outcome === 'uncertain'/);
  assert.match(del, /inspect .*Audit_Logs before retrying/i);
  assert.match(del, /requestedProjectId/);
  assert.match(del, /requestedRegistryKey/);
  assert.match(del, /isCurrentContext\(\)/);
  assert.match(del, /openControlsRegistryModule\(requestedRegistryKey\);\s*refreshAll\(\);/);
  assert.match(del, /current workspace was not refreshed because it has changed/i);
});


test('WebApp mutation confirmation diagnostics distinguish rejection, uncertain writes and response-contract mismatches', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  const diagnose = (() => {
    const sandbox = {};
    vm.createContext(sandbox);
    new vm.Script(extractFunction(ui, 'mutationConfirmationFailureMessage_') +
      '\n; globalThis.result = mutationConfirmationFailureMessage_;').runInContext(sandbox);
    return sandbox.result;
  })();

  const rejected = diagnose({ success: false, outcome: 'rejected', partialFailure: false, error: 'Approval Description is required.' },
    'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(rejected, /rejected before a confirmed write/i);
  assert.match(rejected, /Approval Description is required/);

  const uncertain = diagnose({ success: false, partialFailure: true, outcome: 'uncertain',
    failedStage: 'CREATE_APPROVALS audit written', recordId: 'APR-0008', error: 'Audit write failed.' },
    'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(uncertain, /uncertain/i);
  assert.match(uncertain, /APR-0008/);
  assert.match(uncertain, /Audit write failed/);
  assert.match(uncertain, /before retrying/i);

  const missingRecord = diagnose({ success: true }, 'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(missingRecord, /did not include the expected \"record\" record object/i);

  const missingIdentity = diagnose({ success: true, record: { Project_ID: 'P1' } },
    'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(missingIdentity, /omitted Approval_ID/i);

  const wrongProject = diagnose({ success: true, record: { Approval_ID: 'APR-0008', Project_ID: 'P2' } },
    'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(wrongProject, /did not match Project P1/i);

  const missingResponse = diagnose(null, 'record', 'Approval_ID', '', 'P1', 'Approval');
  assert.match(missingResponse, /no structured server response/i);
});

test('shared mutation confirmation diagnostics are used by the WebApp record-save flows', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
  assert.equal(ui.split('mutationConfirmationFailureMessage_(').length - 2, 11);
  for (const label of ['Module', 'Activity', 'Task', 'Project', 'schema.singular',
    'Progress Log', 'Weekly Report', 'Procurement Item', 'Financial Item']) {
    assert.ok(ui.includes(label), 'Expected mutation diagnostic coverage for ' + label);
  }
});
