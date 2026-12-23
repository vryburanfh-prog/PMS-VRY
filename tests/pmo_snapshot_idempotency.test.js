'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const code = [fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'Code.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoSnapshots.gs'), 'utf8')].join('\n');
const schema = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');
const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');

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
  new vm.Script(extractFunction(code, name) + '\nglobalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('F11: snapshot capture is serialized and delegates to a lock-protected implementation', () => {
  const wrapper = extractFunction(code, 'apiCapturePmoSnapshot');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiCapturePmoSnapshotLocked_/);
});

test('F11: snapshot idempotency persists the exact raw request key and uses a collision-resistant ID', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  assert.match(body, /String\(p\.Idempotency_Key == null \? '' : p\.Idempotency_Key\)/);
  assert.match(body, /Request_Key: requestKey/);
  assert.match(body, /Utilities\.computeDigest\(Utilities\.DigestAlgorithm\.SHA_256, requestKey/);
  assert.ok(body.includes("String(row.Request_Key == null ? '' : row.Request_Key) === requestKey"));
  assert.match(body, /IDEMPOTENCY_CONFLICT/);
  assert.doesNotMatch(body, /snapshotId = 'SNP-REQ-' \+ safeKey/);
});

test('F11: same-key retry resolves before recalculating metrics or appending a new row', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  const lookup = body.indexOf('existingSnapshot = priorRows.find');
  const retry = body.indexOf('var replayResult = apiGetSnapshotsAndTemplatesData(activeProjectId)');
  const metrics = body.indexOf('computePhase19CurrentMetrics_(targetPid)');
  const append = body.indexOf('sheet.appendRow(rowValues)');
  assert.ok(lookup >= 0 && retry > lookup && metrics > retry && append > metrics);
  assert.match(body, /replayResult\.mutation = \{/);
  assert.match(body, /status: 'ALREADY_CAPTURED'/);
  assert.match(body, /snapshotId: String\(existingSnapshot\.Snapshot_ID/);
});

test('F11: new snapshot response returns identity-bound mutation confirmation', () => {
  const body = extractFunction(code, 'apiCapturePmoSnapshotLocked_');
  assert.match(body, /refreshed\.mutation = \{/);
  assert.match(body, /status: 'CAPTURED'/);
  assert.match(body, /snapshotId: record\.Snapshot_ID/);
  assert.match(body, /requestKey: requestKey/);
  assert.match(body, /projectId: record\.Project_ID/);
});

test('F11: legacy PMO_Snapshots reads require explicit backup-first schema-v7 migration', () => {
  const ensure = extractFunction(code, 'ensurePhase19Sheet_');
  const migration = extractFunction(code, 'apiMigrateDatabaseSchemaV7');
  assert.match(ensure, /SCHEMA_MIGRATION_REQUIRED/);
  assert.doesNotMatch(ensure, /insertColumnAfter/);
  assert.match(migration, /resolvePhase19TabName_\(\)/);
  assert.match(migration, /sheet\.insertColumnAfter\(legacyCount\)/);
  assert.match(migration, /Request_Key/);
  assert.match(schema, /PMS_DATABASE_SCHEMA_VERSION_ = 8/);
  assert.ok(schema.includes('"PMO_Snapshots": ["Snapshot_ID","Project_ID","Label","Captured_By","Captured_At","Total_Budget","Total_Committed","Total_Actual","Budget_Variance","Open_Escalations","Overdue_Items","High_Alerts","Notes","Request_Key"]'));
});

test('F11: browser retains the same request key until a confirmed snapshot response', () => {
  const start = html.indexOf('function capturePhase19Snapshot_()');
  const end = html.indexOf('function copyPhase19TemplateText_()', start);
  const body = html.slice(start, end);
  assert.match(body, /requestedProjectId = String\(APP_STATE\.selectedProjectId \|\| ''\)\.trim\(\)/);
  assert.match(body, /if \(!phase19PendingRequestKey_\)/);
  assert.match(body, /phase19PendingRequestProjectId_/);
  assert.match(body, /Idempotency_Key: phase19PendingRequestKey_/);
  assert.match(body, /isConfirmedSnapshotMutation_\(res, payload\.Idempotency_Key, requestedProjectId\)/);
  assert.match(body, /APP_STATE\.selectedProjectId[\s\S]*requestedProjectId/);
  assert.match(body, /phase19PendingRequestKey_ = ''/);
  assert.match(body, /phase19PendingRequestProjectId_ = ''/);
  const validator = extractFunction(html, 'isConfirmedSnapshotMutation_');
  assert.match(validator, /mutation\.snapshotId/);
  assert.match(validator, /mutation\.requestKey/);
  assert.match(validator, /mutation\.projectId/);
  assert.match(validator, /row\.Request_Key/);
});


test('F13/F05: escalation upsert returns typed mutation identity with refreshed collection', () => {
  const body = extractFunction(code, 'apiUpsertEscalationItemLocked_');
  assert.match(body, /refreshed\.mutation = \{/);
  assert.match(body, /escalationId: record\.Escalation_ID/);
  assert.match(body, /scopeType: scopeType/);
  assert.match(body, /projectId: record\.Project_ID/);
  assert.match(body, /linkedProjectIds: linkedProjectIds\.slice\(\)/);
});

test('F13: schema v8 retains explicit portfolio scope and normalized escalation project links', () => {
  assert.match(schema, /PMS_DATABASE_SCHEMA_VERSION_ = 8/);
  assert.ok(schema.includes('"Escalations": ["Escalation_ID","Project_ID","Source_Type","Severity","Title","Owner_Email","Status","Notes","Created_By","Created_At","Updated_At","Scope_Type"]'));
  assert.match(schema, /"Escalation_Project_Links": \["Link_ID","Escalation_ID","Project_ID","Link_Role","Created_By","Created_At"\]/);
  assert.match(schema, /'Escalation_Project_Links'/);
});

test('F13: legacy escalation reads require explicit backup-first schema-v7 migration', () => {
  const ensure = extractFunction(code, 'ensurePhase18Sheet_');
  const migration = extractFunction(code, 'apiMigrateDatabaseSchemaV7');
  assert.match(ensure, /SCHEMA_MIGRATION_REQUIRED/);
  assert.doesNotMatch(ensure, /insertColumnAfter/);
  assert.match(migration, /resolvePhase18TabName_\(\)/);
  assert.match(migration, /Project_ID/);
  assert.match(migration, /Scope_Type/);
  assert.match(migration, /row\[0\] = ''/);
  assert.match(migration, /PORTFOLIO/);
});

test('F13: portfolio escalation writes require governance authority and normalized project links', () => {
  const body = extractFunction(code, 'apiUpsertEscalationItemLocked_');
  assert.match(body, /assertPortfolioEscalationAuthority_\(ctx\)/);
  assert.match(body, /validateEscalationProjectLinks_\(linkedProjectIds\)/);
  assert.match(body, /Project_ID: scopeType === 'PORTFOLIO' \? '' : targetPid/);
  assert.match(body, /replacePhase18Links_\(record\.Escalation_ID, linkedProjectIds/);
  assert.match(body, /Scope_Type: scopeType/);
  assert.match(code, /function assertPortfolioEscalationAuthority_\(ctx\)/);
  assert.match(code, /function restorePhase18Links_\(escalationId, previousRows\)/);
});

test('F13: resource capacity spanning multiple projects is projected as a portfolio candidate', () => {
  assert.match(code, /projectIds: projList\.slice\(\)/);
  assert.match(code, /scopeType: projList\.length > 1 \? 'PORTFOLIO' : 'PROJECT'/);
  const reader = extractFunction(code, 'apiGetEscalationsDataLocked_');
  assert.match(reader, /Scope_Type/);
  assert.match(reader, /Linked_Project_IDs/);
  assert.match(reader, /portfolioAuthority/);
});

test('F13: frontend supports portfolio scope, affected project selection and permission-aware actions', () => {
  assert.match(html, /id="esc-scope-input"/);
  assert.match(html, /id="esc-project-links-input"/);
  assert.match(html, /Linked_Project_IDs: Array\.from/);
  assert.match(html, /row\.Can_Manage/);
  assert.match(html, /toggleEscalationScopeFields_/);
});

test('F13: escalation reads share the mutation lock so parent and project links are observed consistently', () => {
  const wrapper = extractFunction(code, 'apiGetEscalationsData');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiGetEscalationsDataLocked_/);
  const replace = extractFunction(code, 'replacePhase18Links_');
  assert.match(replace, /restorePhase18Links_/);
  assert.match(replace, /UNKNOWN_DO_NOT_RETRY/);
});


test('F13: only Administrator and Project Director may create or manage portfolio escalations', () => {
  const authorize = loadFunction('assertPortfolioEscalationAuthority_', {
    normalizeRoleName_: role => String(role || '').trim()
  });
  assert.doesNotThrow(() => authorize({ role: 'Administrator' }));
  assert.doesNotThrow(() => authorize({ role: 'Project Director' }));
  assert.throws(() => authorize({ role: 'Project Manager' }), /portfolio-level escalations require Administrator or Project Director/);
  assert.throws(() => authorize({ role: 'Assistant Project Manager' }), /portfolio-level escalations require Administrator or Project Director/);
});

test('F13: portfolio project links are deduplicated and must reference active Projects', () => {
  const normalize = loadFunction('normalizeEscalationProjectIds_', {});
  assert.equal(normalize(['PRJ-1', 'PRJ-1', '', 'PRJ-2']).join(','), 'PRJ-1,PRJ-2');
  const validate = loadFunction('validateEscalationProjectLinks_', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    getTableRecords_: () => [
      { Project_ID: 'PRJ-1', Is_Archived: false },
      { Project_ID: 'PRJ-2', Is_Archived: 'FALSE' },
      { Project_ID: 'PRJ-3', Is_Archived: true }
    ],
    isTruthySheetFlag_: value => value === true || String(value).toUpperCase() === 'TRUE'
  });
  assert.doesNotThrow(() => validate(['PRJ-1', 'PRJ-2']));
  assert.throws(() => validate([]), /must link at least one affected Project/);
  assert.throws(() => validate(['PRJ-404']), /Invalid or archived portfolio Project link/);
  assert.throws(() => validate(['PRJ-3']), /Invalid or archived portfolio Project link/);
});


test('F11/F13: explicit schema-v7 migration is Administrator-only, confirmed and backup-first', () => {
  const migration = extractFunction(code, 'apiMigrateDatabaseSchemaV7');
  const backup = migration.indexOf('makeCopy(');
  const verified = migration.indexOf('DriveApp.getFileById(backup.getId())');
  const firstMutation = Math.min(
    migration.indexOf('sheet.insertColumnAfter(legacyCount)'),
    migration.indexOf('ss.insertSheet(plan.name)')
  );
  assert.match(migration, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(migration, /MIGRATE SCHEMA V7/);
  assert.ok(backup >= 0 && verified > backup && firstMutation > verified);
  assert.match(migration, /PMS_SCHEMA_V7_MIGRATION/);
  assert.match(migration, /PARTIAL_UNKNOWN/);
  assert.match(security, /apiMigrateDatabaseSchemaV7/);
  assert.doesNotMatch(html, /Back Up &amp; Migrate Ancillary Schema to v7/);
  const modalStart = html.indexOf('function openDatabaseTransferModal_()');
  const modalEnd = html.indexOf('function closeDatabaseTransferModal_()', modalStart);
  const modal = html.slice(modalStart, modalEnd);
  assert.ok(modalStart >= 0 && modalEnd > modalStart);
  assert.doesNotMatch(modal, /apiMigrateDatabaseSchemaV7\('MIGRATE SCHEMA V7'\)/);
  assert.match(modal, /Database Management/);
});
