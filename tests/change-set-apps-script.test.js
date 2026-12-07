'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'ChangeSet.gs'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const presentation = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');
const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');

test('Apps Script change-set adapter parses and exposes the approved-application RPC', () => {
 assert.doesNotThrow(() => new vm.Script(source));
 assert.ok(source.includes('function apiApplyApprovedChangeSet('));
 assert.ok(source.includes('function executeApprovedChangeSetAppsScript_('));
});

test('change-set operations are project-scoped, revision-checked, locked and journaled', () => {
 assert.ok(source.includes("assertPermission_('Approvals', 'approve', pid)"));
 assert.ok(source.includes('function changeSetRequireProject_('));
 assert.ok(!source.includes('evmRequireProject_(projectId'));
 assert.ok(source.includes("lock.waitLock(15000)"));
 assert.ok(source.includes('adapter.writeJournal(journal, prior)'));
 assert.ok(source.includes('Request_Fingerprint: requestFingerprint'));
 assert.ok(source.includes('different or unverifiable request fingerprint'));
 assert.ok(source.includes('Number(current.Record_Revision) !== operation.expectedRevision'));
 assert.ok(source.includes('Rollback_Failed'));
 assert.ok(source.includes('Status: \'Committed\''));
});

test('all seven change-set domains map to explicit module tables and record IDs', () => {
 ['scope','schedule','cost','resources','risk','documents','quality'].forEach(domain => assert.ok(source.includes(domain + ': { tab:')));
 ['Main_WBS_ID','Activity_ID','Financial_ID','Assignment_ID','Risk_ID','Document_Record_ID','Inspection_ID'].forEach(id => assert.ok(source.includes("id: '" + id + "'")));
});

test('change-set migration creates the durable journal and backfills optimistic revisions', () => {
 assert.ok(database.includes("CHANGE_SET_JOURNAL: 'Change_Set_Journal'"));
 assert.ok(database.includes('ensureSheetAndHeaders(DB_CONFIG.TABS.CHANGE_SET_JOURNAL'));
 assert.ok(database.includes('Record_Revision'));
 assert.ok(database.includes("'Request_Fingerprint'"));
 assert.ok(database.includes('updateRecordById_(entry[0], entry[1], recordId, { Record_Revision: 1 })'));
 assert.ok(code.includes('DB_CONFIG.TABS.CHANGE_SET_JOURNAL'));
});

test('change-set validator enforces schema, sequential baselines, unique operations and allowlisted domains', () => {
 assert.ok(source.includes("input.schema !== 'pms-vry.change-set'"));
 assert.ok(source.includes('targetBaselineRevision !== result.sourceBaselineRevision + 1'));
 assert.ok(source.includes('seen.has(operationId)'));
 assert.ok(source.includes('changeSetDomainConfig_(domain)'));
 assert.ok(!source.includes('CHANGE_SET_DOMAIN_CONFIG_'));
 assert.ok(source.includes('operations.length > 100'));
});

test('approved documents and accepted quality records cannot be destructively changed', () => {
 assert.ok(source.includes("domain === 'documents' && String(current.Status || '') === 'Approved'"));
 assert.ok(source.includes("domain === 'quality' && !rollbackChangeSetId"));
 assert.ok(source.includes('Change-set payload cannot set a derived, financial, dependency or workflow-controlled field: '));
});

test('approved change request and both approved baselines must match exact provenance', () => {
 assert.ok(source.includes("String(source.Status) !== 'Approved'"));
 assert.ok(source.includes('request.Source_Baseline_ID'));
 assert.ok(source.includes('request.Approved_Baseline_ID'));
 assert.ok(source.includes('Change request source/approved baseline provenance does not match'));
});

test('accepted quality inspections are immutable through change-set updates', () => {
 assert.ok(source.includes("domain === 'quality' && (String(current.Status || '') === 'Accepted' || String(current.Result || '') === 'Accepted')"));
});

test('Change Set cost updates preserve Financial Monitoring to EVM source provenance', () => {
 const start = source.indexOf('updateRecord: function (domain, recordId, payload)');
 const end = source.indexOf('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)', start);
 const update = source.slice(start, end);
 assert.ok(update.includes("domain === 'cost'"));
 assert.ok(update.includes("Object.prototype.hasOwnProperty.call(clean, 'Cost_Category')"));
 assert.ok(update.includes('DB_CONFIG.TABS.EVM_ACTUAL_COSTS'));
 assert.ok(update.includes("String(row.Source_Financial_ID || '').trim() === String(recordId)"));
 assert.ok(update.includes('matching EVM Actual Cost evidence has missing or inconsistent project ownership.'));
 assert.ok(update.includes("String(row.Approval_Status || '') !== 'Rejected'"));
 assert.ok(update.includes('Cost Category cannot be changed while non-rejected EVM Actual Cost transactions reference this Financial Monitoring item.'));
});

test('uncertain Prepared transactions are blocked from automatic replay', () => {
 assert.ok(source.includes("priorStatus === 'Prepared'"));
 assert.ok(source.includes('Administrator reconciliation is required before retry'));
});

test('partial update/delete writes attempt immediate local compensation', () => {
 assert.ok(source.includes('Change-set create failed and its immediate compensation also failed'));
 assert.ok(source.includes('Change-set update failed and its immediate compensation also failed'));
 assert.ok(source.includes('Change-set delete failed and its immediate compensation also failed'));
 assert.ok(source.includes('failure.rollbackFailed = true'));
 assert.ok(source.includes('if (error && error.rollbackFailed) rollbackErrors.push'));
 assert.ok(source.includes('adapter.deleteRecord(operation.domain, operation.recordId, changeSet.changeSetId, expectedAfterImage)'));
 assert.ok(source.includes('Rollback target is not owned by this change set'));
});

test('change-set request fingerprint canonicalizes object key order but preserves operation order', () => {
 const start = source.indexOf('function changeSetCanonicalJson_(');
 const end = source.indexOf('function changeSetFingerprint_(', start);
 assert.ok(start >= 0 && end > start);
 const canonical = source.slice(start, end);
 const fn = vm.runInNewContext('(' + canonical.slice(canonical.indexOf('function'), canonical.lastIndexOf('}') + 1) + ')');
 const left = fn({ b: 2, a: { y: 1, x: 0 }, list: [1, 2] });
 const right = fn({ list: [1, 2], a: { x: 0, y: 1 }, b: 2 });
 assert.equal(left, right);
 assert.notEqual(fn({ list: [2, 1], a: { x: 0, y: 1 }, b: 2 }), right);
});

test('change-set SHA-256 fingerprint is stable for equivalent normalized payloads', () => {
 const crypto = require('node:crypto');
 const start = source.indexOf('function changeSetCanonicalJson_(');
 const end = source.indexOf('function validateAppsScriptChangeSet_(', start);
 assert.ok(start >= 0 && end > start);
 const helpers = source.slice(start, end);
 const context = {
   Utilities: {
     DigestAlgorithm: { SHA_256: 'sha256' },
     Charset: { UTF_8: 'utf8' },
     computeDigest: (_algorithm, value) => Array.from(crypto.createHash('sha256').update(value, 'utf8').digest()).map(byte => byte > 127 ? byte - 256 : byte)
   }
 };
 vm.runInNewContext(helpers, context);
 const first = { schema: 'pms-vry.change-set', operations: [{ payload: { z: 1, a: 2 } }] };
 const reordered = { operations: [{ payload: { a: 2, z: 1 } }], schema: 'pms-vry.change-set' };
 assert.equal(context.changeSetFingerprint_(first), context.changeSetFingerprint_(reordered));
 assert.notEqual(context.changeSetFingerprint_(first), context.changeSetFingerprint_({ ...first, operations: [{ payload: { z: 2, a: 2 } }] }));
});

test('committed change-set replay rejects a reused ID with a different or missing fingerprint', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 assert.ok(start >= 0);
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
   if (source[i] === '{') depth++;
   if (source[i] === '}') {
     depth--;
     if (depth === 0) { end = i + 1; break; }
   }
 }
 assert.ok(end > start);
 const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   changeSetFingerprint_: () => 'new-fingerprint',
   assertNoUnappliedApprovedChangeRequest_: () => true
 });
 const adapter = {
   withLock: callback => callback(),
   getTransactionsForRequest: () => [],
   getTransaction: () => ({ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Status: 'Committed', Request_Fingerprint: 'old-fingerprint' })
 };
 assert.throws(() => fn({ changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1' }, 'actor@example.com', adapter), /different or unverifiable request fingerprint/);
 adapter.getTransaction = () => ({ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Status: 'Committed' });
 assert.throws(() => fn({ changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1' }, 'actor@example.com', adapter), /different or unverifiable request fingerprint/);
});

test('committed change-set replay is idempotent only when the fingerprint matches', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
   if (source[i] === '{') depth++;
   if (source[i] === '}') {
     depth--;
     if (depth === 0) { end = i + 1; break; }
   }
 }
 const fn = vm.runInNewContext('(' + source.slice(start, end) + ')', {
   changeSetFingerprint_: () => 'same-fingerprint',
   assertNoUnappliedApprovedChangeRequest_: () => true
 });
 const adapter = {
   withLock: callback => callback(),
   getTransactionsForRequest: () => [],
   getTransaction: () => ({ Project_ID: 'P-1', Change_Request_ID: 'CR-1', Status: 'Committed', Request_Fingerprint: 'same-fingerprint' })
 };
 assert.deepEqual(JSON.parse(JSON.stringify(fn({ changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1' }, 'actor@example.com', adapter))), {
   success: true, replayed: true, changeSetId: 'CS-1'
 });
});

test('quality record rollback is narrowly permitted only for the creating change set', () => {
 assert.ok(source.includes('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)'));
 assert.ok(source.includes("domain === 'quality' && !rollbackChangeSetId"));
 assert.ok(source.includes("String(current.Change_Set_ID || '') !== String(rollbackChangeSetId)"));
 assert.ok(source.includes("domain === 'quality' && (String(current.Status || '') === 'Accepted'"));
});

test('change-set baseline reads fail closed when immutable schema-v3 snapshot provenance is invalid', () => {
 const start = source.indexOf('getBaseline: function (baselineId, projectIdValue) {');
 const end = source.indexOf('readRecord: function', start);
 assert.ok(start >= 0 && end > start);
 const getter = source.slice(start, end);
 assert.ok(getter.includes('assertChangeApprovalBaselineSnapshot_(row)'));
 assert.ok(getter.includes('validSnapshot && String(row.Approved_By'));
});

test('change-set execution requires latest consecutive approved baseline history', () => {
 assert.ok(source.includes('getApprovedProjectBaselines_(changeSet.projectId)'));
 assert.ok(source.includes('sourceBaselineIndex !== approvedBaselineHistory.length - 2'));
 assert.ok(source.includes('targetBaselineIndex !== approvedBaselineHistory.length - 1'));
 assert.ok(source.includes('latest consecutive approved source and target baselines'));
});

test('one approved change request cannot receive multiple distinct change-set transaction IDs', () => {
 assert.ok(source.includes('getTransactionsForRequest: function (changeRequestId)'));
 assert.ok(source.includes('relatedTransactions.length > 1 || relatedTransactions.some(function (row)'));
 assert.ok(source.includes('already has a different change-set transaction'));
});

test('Change Set journal reads and writes reject duplicate IDs and cross-owner rows', () => {
 const getterStart = source.indexOf('getTransaction: function (changeSetId) {');
 const getterEnd = source.indexOf('getTransactionsForRequest: function', getterStart);
 assert.ok(getterStart >= 0 && getterEnd > getterStart);
 const getter = source.slice(getterStart, getterEnd);
 assert.ok(getter.includes('getTableRecords_(DB_CONFIG.TABS.CHANGE_SET_JOURNAL)'));
 assert.ok(getter.includes('matches.length > 1'));
 assert.ok(getter.includes('existing.Project_ID'));
 assert.ok(getter.includes('Administrator reconciliation is required'));

 const writerStart = source.indexOf('writeJournal: function (journal, expectedCurrent) {');
 const writerEnd = source.indexOf('createRecord: function', writerStart);
 assert.ok(writerStart >= 0 && writerEnd > writerStart);
 const writer = source.slice(writerStart, writerEnd);
 assert.ok(writer.includes('matches.length > 1'));
 assert.ok(writer.includes('existing.Project_ID'));
 assert.ok(writer.includes('existing.Change_Request_ID'));
 assert.ok(writer.includes('Administrator reconciliation is required'));
});


test('change-set adapter rechecks project permission, assignment and active project under lock', () => {
 const start = source.indexOf('withLock: function (callback) {');
 const end = source.indexOf('getTransaction: function', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 const lock = body.indexOf('lock.waitLock(15000)');
 const permission = body.indexOf("assertPermission_('Approvals', 'approve', pid)");
 const assignment = body.indexOf('assertProjectAssignment_(lockedContext, pid)');
 const project = body.indexOf("changeSetFindUniqueRecord_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, 'Project')");
 assert.ok(lock >= 0 && permission > lock && assignment > permission && project > assignment);
});

test('Change Set project guards reject both archived flag and Archived project status', () => {
 const lockStart = source.indexOf('withLock: function (callback) {');
 const lockEnd = source.indexOf('getTransaction: function', lockStart);
 const requireStart = source.indexOf('function changeSetRequireProject_(');
 const requireEnd = source.indexOf('function apiApplyApprovedChangeSet(', requireStart);
 const lockedGuard = source.slice(lockStart, lockEnd);
 const requestGuard = source.slice(requireStart, requireEnd);
 for (const guard of [lockedGuard, requestGuard]) {
  assert.ok(guard.includes('isTruthySheetFlag_(project.Is_Archived)'));
  assert.ok(guard.includes("String(project.Project_Status || '').trim().toLowerCase() === 'archived'"));
 }
});

test('change-set adapter rejects reserved and workflow fields instead of silently dropping them', () => {
 assert.ok(source.includes("throw new Error('Change-set payload cannot set reserved system or workflow field: ' + key)"));
 assert.ok(source.includes('changeSetValidatePayloadFields_(domain, action, item.payload)'));
 assert.ok(source.includes('changeSetValidateProjectReferences_(domain, pid, clean)'));
 assert.ok(source.includes('changeSetValidateProjectReferences_(domain, pid, Object.assign({}, current, clean))'));
 assert.ok(source.includes('changeSetValidateDeleteSafety_(domain, recordId, pid, current, rollbackChangeSetId)'));
 assert.ok(source.includes("if (create && (domain === 'documents' || domain === 'quality'))"));
 assert.ok(source.includes("'Transmittal_Received_By', 'Transmittal_Received_At'"));
 assert.ok(source.includes("'Evidence_Document_IDs_JSON', 'Inspection_Result'"));
 assert.ok(source.includes("'Predecessor_ID', 'Dependency_Type', 'Lag_Or_Lead_Days'"));
 assert.ok(source.includes("'Budget_Amount', 'Committed_Amount', 'Actual_Spend'"));
 assert.ok(source.includes("'Workload_Allocation_Pct', 'Assignment_Status'"));
 assert.ok(source.includes("'Probability', 'Impact_Level', 'Risk_Rating'"));
});

test('dedicated WBS delete endpoint reuses cross-module preflight for Main WBS and Activities and checks Sub WBS references', () => {
 const start = code.indexOf('function apiDeleteWbsRecord(');
 const end = code.indexOf('\nfunction assertScheduleActivityPermission_', start);
 assert.ok(start >= 0 && end > start);
 const body = code.slice(start, end);
 assert.ok(body.includes("changeSetValidateDeleteSafety_('scope', recordId, pid, existing, null)"));
 assert.ok(body.includes("changeSetValidateDeleteSafety_('schedule', recordId, pid, existing, null)"));
 for (const field of ['Sub_WBS_ID', 'Related_Sub_WBS_ID', 'WBS_ID']) assert.ok(body.includes("'" + field + "'"));
 assert.ok(body.includes('changeSetHasProjectReference_'));
});

test('legacy Sub WBS archive fails closed while progress, finance, workload, risk, quality or EVM references remain', () => {
 const start = code.indexOf('function assertWbsArchiveReferenceSafe_(');
 const end = code.indexOf('\nfunction apiSetWbsRecordArchived(', start);
 assert.ok(start >= 0 && end > start);
 const tabs = {
  Activities: [], Progress_Updates: [], Financial_Monitoring: [], Team_Workload: [], Risks: [],
  Quality_Inspections: [], Quality_Acceptance: [], Quality_NCR: [], EVM_Earned_Value_Evidence: [], Dependencies: []
 };
 const context = {
  DB_CONFIG: { TABS: {
   ACTIVITIES: 'Activities', PROGRESS_UPDATES: 'Progress_Updates', FINANCIAL: 'Financial_Monitoring',
   TEAM_WORKLOAD: 'Team_Workload', RISKS: 'Risks', QUALITY_INSPECTIONS: 'Quality_Inspections',
   QUALITY_ACCEPTANCE: 'Quality_Acceptance', QUALITY_NCR: 'Quality_NCR',
   EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence', DEPENDENCIES: 'Dependencies'
  } },
  getOptionalTableRecords_: tab => tabs[tab] || [],
  getTableRecords_: tab => tabs[tab] || [],
  isActiveDependencyRecord_: row => row.Active !== false
 };
 vm.createContext(context);
 vm.runInContext(code.slice(start, end), context);
 for (const [tab, field] of [
  ['Activities', 'Sub_WBS_ID'], ['Progress_Updates', 'Sub_WBS_ID'],
  ['Financial_Monitoring', 'Sub_WBS_ID'], ['Team_Workload', 'Sub_WBS_ID'],
  ['Risks', 'Related_Sub_WBS_ID'], ['Quality_Inspections', 'WBS_ID'],
  ['Quality_Acceptance', 'WBS_ID'], ['Quality_NCR', 'WBS_ID'],
  ['EVM_Earned_Value_Evidence', 'WBS_ID']
 ]) {
  tabs[tab] = [{ Project_ID: 'P-1', [field]: 'SW-1' }];
  assert.throws(() => context.assertWbsArchiveReferenceSafe_('sub', 'SW-1', 'P-1'), /record references it/);
  tabs[tab] = [];
 }
 tabs.Progress_Updates = [{ Sub_WBS_ID: 'SW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('sub', 'SW-1', 'P-1'), /missing or inconsistent project ownership/);
 assert.ok(code.includes("changeSetHasUnifiedActionReference_('WBS_Structure', recordId, pid)"));
});

test('WBS restore validates active project and parent ancestry before restoring descendants', () => {
 assert.ok(code.includes("if (!archiveFlag) {"));
 assert.ok(code.includes("Restore the project before restoring its Main WBS records."));
 assert.ok(code.includes("resolveExecutionParent_('MAIN_WBS', existing.Main_WBS_ID, pid)"));
 assert.ok(code.includes("Cannot restore this legacy Sub WBS without its Main WBS parent."));
});

test('Main WBS deletion matrix includes progress-update references and legacy Sub WBS parent aliases', () => {
 const start = source.indexOf('function changeSetHasProjectReference_(');
 const end = source.indexOf('\nfunction changeSetDomainRecord_(', start);
 assert.ok(start >= 0 && end > start);
 const tables = {
  Sub_WBS: [{ Project_ID: 'P-1', Parent_WBS_ID: 'MW-1' }],
  Activities: [], Sub_Activities: [], Tasks: [], Progress_Updates: [], Financial_Monitoring: [], Procurement_Logistics: [],
  Team_Workload: [], Risks: [], Quality_Inspections: [], Quality_Acceptance: [], Quality_NCR: [],
  EVM_Earned_Value_Evidence: [], EVM_Actual_Costs: [], Unified_Actions: []
 };
 const context = {
  DB_CONFIG: { TABS: {
   SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', SUB_ACTIVITIES: 'Sub_Activities', TASKS: 'Tasks',
   PROGRESS_UPDATES: 'Progress_Updates', FINANCIAL: 'Financial_Monitoring', PROCUREMENT: 'Procurement_Logistics', TEAM_WORKLOAD: 'Team_Workload',
   RISKS: 'Risks', QUALITY_INSPECTIONS: 'Quality_Inspections', QUALITY_ACCEPTANCE: 'Quality_Acceptance',
   QUALITY_NCR: 'Quality_NCR', EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence',
   EVM_ACTUAL_COSTS: 'EVM_Actual_Costs', UNIFIED_ACTIONS: 'Unified_Actions'
  } },
  getTableRecords_: tab => tables[tab] || [],
  isActiveDependencyRecord_: row => row.Active !== false
 };
 vm.createContext(context);
 vm.runInContext(source.slice(start, end), context);
 assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /WBS.*reference it/);
 tables.Sub_WBS = [];
 tables.Progress_Updates = [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /WBS.*reference it/);
});

test('change-set validates Main/Sub WBS foreign keys against project ownership and parent linkage', () => {
 const startA = source.indexOf('function changeSetAssertProjectReference_(');
 const endA = source.indexOf('\nfunction changeSetDomainRecord_(', startA);
 assert.ok(startA >= 0 && endA > startA);
 const rows = {
  Main_WBS: [
   { Main_WBS_ID: 'MW-1', Project_ID: 'P-1' },
   { Main_WBS_ID: 'MW-2', Project_ID: 'P-2' }
  ],
  Sub_WBS: [
   { Sub_WBS_ID: 'SW-1', Project_ID: 'P-1', Parent_Main_WBS_ID: 'MW-1' },
   { Sub_WBS_ID: 'SW-2', Project_ID: 'P-1', Parent_Main_WBS_ID: 'MW-2' }
  ]
 };
 const context = {
  DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS' } },
  getTableRecords_: tab => rows[tab] || []
 };
 vm.createContext(context);
 vm.runInContext(source.slice(startA, endA), context);
 assert.equal(context.changeSetValidateProjectReferences_('schedule', 'P-1', { Main_WBS_ID: 'MW-1', Sub_WBS_ID: 'SW-1' }), true);
 assert.throws(() => context.changeSetValidateProjectReferences_('schedule', 'P-1', { Main_WBS_ID: 'MW-2' }), /another project/);
 assert.throws(() => context.changeSetValidateProjectReferences_('resources', 'P-1', { Main_WBS_ID: 'MW-1', Sub_WBS_ID: 'SW-2' }), /does not belong/);
 assert.throws(() => context.changeSetValidateProjectReferences_('resources', 'P-1', { Sub_WBS_ID: 'SW-1' }), /requires a Main WBS/);

 rows.Main_WBS.push({ Main_WBS_ID: 'MW-1', Project_ID: 'P-1' });
 assert.throws(() => context.changeSetValidateProjectReferences_('schedule', 'P-1', { Main_WBS_ID: 'MW-1' }), /ID is duplicated/);
 rows.Main_WBS.pop();
 rows.Sub_WBS.push({ Sub_WBS_ID: 'SW-1', Project_ID: 'P-1', Parent_Main_WBS_ID: 'MW-1' });
 assert.throws(() => context.changeSetValidateProjectReferences_('schedule', 'P-1', { Main_WBS_ID: 'MW-1', Sub_WBS_ID: 'SW-1' }), /ID is duplicated/);
 rows.Sub_WBS.pop();
 assert.throws(() => context.changeSetValidateProjectReferences_('cost', 'P-1', { Main_WBS_ID: 'MISSING' }), /not found/);
 assert.equal(context.changeSetValidateProjectReferences_('risk', 'P-1', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }), true);
 assert.throws(() => context.changeSetValidateProjectReferences_('risk', 'P-1', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-2' }), /does not belong/);
});

test('change-set delete preflight protects WBS, CPM, quality, EVM and action references', () => {
 const start = source.indexOf('function changeSetHasProjectReference_(');
 const end = source.indexOf('\nfunction changeSetDomainRecord_(', start);
 assert.ok(start >= 0 && end > start);
 const tables = {
  Sub_WBS: [], Activities: [], Dependencies: [], Deliverables: [], Milestones: [], Financial_Monitoring: [], Procurement_Logistics: [], Team_Workload: [], Risks: [],
  Quality_Inspections: [], Quality_Acceptance: [], Quality_NCR: [], Progress_Updates: [], EVM_Earned_Value_Evidence: [], EVM_Actual_Costs: [], Unified_Actions: []
 };
 const context = {
  DB_CONFIG: { TABS: {
   SUB_WBS: 'Sub_WBS', ACTIVITIES: 'Activities', DEPENDENCIES: 'Dependencies', DELIVERABLES: 'Deliverables', MILESTONES: 'Milestones', FINANCIAL: 'Financial_Monitoring',
   PROCUREMENT: 'Procurement_Logistics', TEAM_WORKLOAD: 'Team_Workload', RISKS: 'Risks', QUALITY_INSPECTIONS: 'Quality_Inspections',
   QUALITY_ACCEPTANCE: 'Quality_Acceptance', QUALITY_NCR: 'Quality_NCR', PROGRESS_UPDATES: 'Progress_Updates', EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence',
   EVM_ACTUAL_COSTS: 'EVM_Actual_Costs', UNIFIED_ACTIONS: 'Unified_Actions'
  } },
  getTableRecords_: tab => tables[tab] || [],
  isActiveDependencyRecord_: row => row.Active !== false
 };
 vm.createContext(context);
 vm.runInContext(source.slice(start, end), context);
 tables.Sub_WBS = [{ Project_ID: 'P-1', Parent_Main_WBS_ID: 'MW-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /WBS.*reference it/);
 tables.Sub_WBS = [];
 for (const [tab, field, row] of [
  ['Progress_Updates', 'Main_WBS_ID', { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Deliverables', 'Main_WBS_ID', { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Milestones', 'Main_WBS_ID', { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Financial_Monitoring', 'Main_WBS_ID', { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Procurement_Logistics', 'Main_WBS_ID', { Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Team_Workload', 'Main_WBS_ID', { Assigned_Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }],
  ['Risks', 'Related_Main_WBS_ID', { Project_ID: 'P-1', Related_Main_WBS_ID: 'MW-1' }],
  ['Quality_Inspections', 'WBS_ID', { Project_ID: 'P-1', WBS_ID: 'MW-1' }],
  ['Quality_Acceptance', 'WBS_ID', { Project_ID: 'P-1', WBS_ID: 'MW-1' }],
  ['Quality_NCR', 'WBS_ID', { Project_ID: 'P-1', WBS_ID: 'MW-1' }],
  ['EVM_Earned_Value_Evidence', 'WBS_ID', { Project_ID: 'P-1', WBS_ID: 'MW-1' }]
 ]) {
  tables[tab] = [row];
  assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /WBS.*reference it/);
  tables[tab] = [];
 }
 tables.Dependencies = [{ Project_ID: 'P-1', Predecessor_ID: 'ACT-1', Successor_ID: 'ACT-2', Active: true }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /schedule dependency/);
 // Missing ownership is ambiguous: a matching active dependency must block deletion.
 tables.Dependencies = [{ Predecessor_ID: 'ACT-1', Successor_ID: 'ACT-2', Active: true }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /schedule dependency/);
 // Inactive dependencies remain historical references and still block physical deletion.
 tables.Dependencies = [{ Project_ID: 'P-1', Predecessor_ID: 'ACT-1', Successor_ID: 'ACT-2', Active: false }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /schedule dependency/);
 // A matching dependency with a different project owner is corrupt and fails closed.
 tables.Dependencies = [{ Project_ID: 'P-2', Predecessor_ID: 'ACT-1', Successor_ID: 'ACT-2', Active: true }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /inconsistent project ownership/);
 tables.Dependencies = [];
 for (const tab of ['Progress_Updates', 'EVM_Earned_Value_Evidence', 'Quality_Inspections', 'Quality_Acceptance', 'Quality_NCR']) {
  tables[tab] = [{ Project_ID: 'P-1', Activity_ID: 'ACT-1' }];
  assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /progress logs, Earned Value evidence, quality records or Unified Actions/);
  tables[tab] = [];
 }
 // An orphaned progress log is ambiguous and must fail closed too.
 tables.Progress_Updates = [{ Activity_ID: 'ACT-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /progress logs, Earned Value evidence, quality records or Unified Actions/);
 tables.Progress_Updates = [];
 tables.Progress_Updates = [{ Project_ID: 'P-2', Activity_ID: 'ACT-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /inconsistent project ownership/);
 tables.Progress_Updates = [];
 tables.Unified_Actions = [{ Project_ID: 'P-1', Source_Module: 'WBS_Schedule', Source_Record_ID: 'ACT-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('schedule', 'ACT-1', 'P-1', {}), /Unified Actions reference it/);
 tables.Unified_Actions = [{ Project_ID: 'P-1', Source_Module: 'WBS_Structure', Source_Record_ID: 'MW-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /Unified Action references it/);
 tables.Unified_Actions = [];
 tables.EVM_Actual_Costs = [{ Project_ID: 'P-1', Source_Financial_ID: 'FIN-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('cost', 'FIN-1', 'P-1', {}), /EVM Actual Cost evidence/);
 // Orphaned or explicitly foreign-owned EVM evidence is ambiguous and must fail closed.
 tables.EVM_Actual_Costs = [{ Source_Financial_ID: 'FIN-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('cost', 'FIN-1', 'P-1', {}), /EVM Actual Cost evidence/);
 tables.EVM_Actual_Costs = [{ Project_ID: 'P-2', Source_Financial_ID: 'FIN-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('cost', 'FIN-1', 'P-1', {}), /missing or inconsistent project ownership/);
 tables.EVM_Actual_Costs = [];
 assert.equal(context.changeSetValidateDeleteSafety_('cost', 'FIN-2', 'P-1', {}), true);
 tables.Unified_Actions = [{ Project_ID: 'P-1', Source_Module: 'Risks', Source_Record_ID: 'RISK-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('risk', 'RISK-1', 'P-1', {}), /Unified Action references it/);
 tables.Unified_Actions = [{ Source_Module: 'Risks', Source_Record_ID: 'RISK-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('risk', 'RISK-1', 'P-1', {}), /Unified Action references it/);
 tables.Unified_Actions = [{ Project_ID: 'P-2', Source_Module: 'Risks', Source_Record_ID: 'RISK-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('risk', 'RISK-1', 'P-1', {}), /inconsistent project ownership/);
 tables.Unified_Actions = [];
 tables.Financial_Monitoring = [{ Main_WBS_ID: 'MW-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('scope', 'MW-1', 'P-1', {}), /WBS.*reference it/);
 tables.Financial_Monitoring = [];
 assert.throws(() => context.changeSetValidateDeleteSafety_('documents', 'DOC-1', 'P-1', {}), /controlled document workflow/);
 assert.throws(() => context.changeSetValidateDeleteSafety_('quality', 'INSP-1', 'P-1', {}, null), /controlled quality workflow/);
 assert.equal(context.changeSetValidateDeleteSafety_('quality', 'INSP-1', 'P-1', {}, 'CS-1'), true);
 tables.Quality_NCR = [{ Project_ID: 'P-1', Inspection_ID: 'INSP-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('quality', 'INSP-1', 'P-1', {}, 'CS-1'), /related NCR references it/);
 tables.Quality_NCR = [];
 tables.Unified_Actions = [{ Project_ID: 'P-1', Source_Module: 'Quality_Management', Source_Record_ID: 'INSP-1' }];
 assert.throws(() => context.changeSetValidateDeleteSafety_('quality', 'INSP-1', 'P-1', {}, 'CS-1'), /Unified Action references it/);
});
test('Apps Script change sets enforce positive domain field allowlists and disable generic creates', () => {
 const start = source.indexOf('function changeSetDomainEditableFields_(');
 const end = source.indexOf('\nfunction validateAppsScriptChangeSet_(', start);
 assert.ok(start >= 0 && end > start);
 const context = {
  changeSetDomainConfig_: domain => ({ project: 'Project_ID', id: domain === 'schedule' ? 'Activity_ID' : 'Record_ID' })
 };
 vm.createContext(context);
 vm.runInContext(source.slice(start, end), context);
 assert.doesNotThrow(() => context.changeSetValidatePayloadFields_('schedule', 'update', { Activity_Name: 'Updated activity' }));
 assert.doesNotThrow(() => context.changeSetValidatePayloadFields_('risk', 'update', { Related_Main_WBS_ID: 'MW-1', Related_Sub_WBS_ID: 'SW-1' }));
 assert.throws(() => context.changeSetValidatePayloadFields_('schedule', 'update', { Forecast_Start_Date: '2027-01-01' }), /derived, financial, dependency or workflow-controlled field/);
 assert.throws(() => context.changeSetValidatePayloadFields_('schedule', 'update', { Unreviewed_Column: 'value' }), /not allowlisted for domain schedule/);
 assert.throws(() => context.changeSetValidatePayloadFields_('schedule', 'create', { Activity_Name: 'New activity' }), /create operations are disabled/);
 assert.ok(source.includes('const allowedFields = changeSetDomainEditableFields_(domain)'));
 assert.ok(source.includes('allowedFields.indexOf(key) === -1'));
 assert.ok(source.includes('Generic change-set create operations are disabled'));
 for (const domain of ['scope', 'schedule', 'cost', 'resources', 'risk', 'documents', 'quality']) {
  for (const field of context.changeSetDomainEditableFields_(domain)) {
   assert.doesNotThrow(() => context.changeSetValidatePayloadFields_(domain, 'update', { [field]: 'safe metadata' }),
    domain + '.' + field + ' must be accepted by its own allowlist');
  }
 }
});

test('change-set allowlist fields exist in the canonical module write models', () => {
 const functionBody = (sourceText, name) => {
  const start = sourceText.indexOf('function ' + name + '(');
  const end = sourceText.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, name + ' must exist');
  return sourceText.slice(start, end);
 };
 const mainWbs = functionBody(code, 'apiSaveMainWbs');
 const activity = functionBody(code, 'apiSaveActivity');
 const financial = functionBody(code, 'apiSaveFinancialItem');
 const workload = functionBody(code, 'apiSaveTeamWorkloadAssignment');
 for (const field of ['Module_Name', 'Module_Description', 'Responsible_Team_Lead', 'Description', 'Remarks']) assert.ok(mainWbs.includes(field + ':'), 'scope field ' + field);
 for (const field of ['Activity_Name', 'Responsible_Person', 'Remarks']) assert.ok(activity.includes(field + ':'), 'schedule field ' + field);
 for (const field of ['Cost_Category', 'Line_Item_Description', 'Remarks']) assert.ok(financial.includes(field + ':'), 'cost field ' + field);
 for (const field of ['Employee_Name', 'Position', 'Department_Or_Team', 'Main_Scope_Of_Responsibility', 'Supporting_Scope', 'Project_Manager_Remarks']) assert.ok(workload.includes(field + ':'), 'resource field ' + field);
 const riskStart = presentation.indexOf("'Risks': {");
 const riskEnd = presentation.indexOf("\n      'Issues':", riskStart);
 assert.ok(riskStart >= 0 && riskEnd > riskStart);
 const riskForm = presentation.slice(riskStart, riskEnd);
 for (const field of ['Risk_Description', 'Risk_Cause', 'Potential_Impact', 'Risk_Owner', 'Mitigation_Plan', 'Contingency_Plan', 'Remarks', 'Related_Main_WBS_ID', 'Related_Sub_WBS_ID']) {
  assert.ok(riskForm.includes("name: '" + field + "'"), 'risk field ' + field);
 }
 const documentStart = database.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.DOCUMENT_REGISTER');
 const qualityStart = database.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_INSPECTIONS', documentStart);
 const qualityEnd = database.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.QUALITY_NCR', qualityStart);
 assert.ok(documentStart >= 0 && qualityStart > documentStart && qualityEnd > qualityStart);
 const documentSchema = database.slice(documentStart, qualityStart);
 const qualitySchema = database.slice(qualityStart, qualityEnd);
 for (const field of ['Title', 'Document_Type', 'Expiry_Date']) assert.ok(documentSchema.includes("'" + field + "'"), 'document field ' + field);
 for (const field of ['ITP_Reference', 'Checklist_Revision', 'Inspection_Type']) assert.ok(qualitySchema.includes("'" + field + "'"), 'quality field ' + field);
});


test('both change-set executors register before-images before attempting each write', () => {
 const appsStart = source.indexOf('prepared.forEach(function (item)');
 const appsEnd = source.indexOf('adapter.writeAudit({', appsStart);
 assert.ok(appsStart >= 0 && appsEnd > appsStart);
 const appsApply = source.slice(appsStart, appsEnd);
 assert.ok(appsApply.indexOf('applied.push(item)') >= 0);
 for (const call of ['adapter.createRecord(', 'adapter.updateRecord(', 'adapter.deleteRecord(']) {
  assert.ok(appsApply.indexOf('applied.push(item)') < appsApply.indexOf(call), call + ' must be covered by compensation before invocation');
 }
 const nodeSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'change-set-transaction.js'), 'utf8');
 const nodeStart = nodeSource.indexOf('prepared.forEach(item => {');
 const nodeEnd = nodeSource.indexOf('adapter.writeAudit({', nodeStart);
 assert.ok(nodeStart >= 0 && nodeEnd > nodeStart);
 const nodeApply = nodeSource.slice(nodeStart, nodeEnd);
 assert.ok(nodeApply.indexOf('applied.push(item)') >= 0);
 for (const call of ['adapter.createRecord(', 'adapter.updateRecord(', 'adapter.deleteRecord(']) {
  assert.ok(nodeApply.indexOf('applied.push(item)') < nodeApply.indexOf(call), call + ' must be covered by compensation before invocation');
 }
});


test('Issue deletion fails closed while a Unified Action references the Issue', () => {
 const start = source.indexOf('function changeSetHasProjectReference_(');
 const end = source.indexOf('\nfunction changeSetDomainRecord_(', start);
 assert.ok(start >= 0 && end > start);
 const context = {
  DB_CONFIG: { TABS: { UNIFIED_ACTIONS: 'Unified_Actions' } },
  getTableRecords_: tab => tab === 'Unified_Actions' ? [{ Project_ID: 'P-1', Source_Module: 'Issues', Source_Record_ID: 'ISS-1' }] : []
 };
 vm.createContext(context);
 vm.runInContext(source.slice(start, end), context);
 assert.throws(() => context.changeSetValidateDeleteSafety_('issue', 'ISS-1', 'P-1', {}, null),
  /Cannot delete this Issue while a Unified Action references it/);
 assert.equal(context.changeSetValidateDeleteSafety_('issue', 'ISS-2', 'P-1', {}, null), true);

 const startDelete = code.indexOf('function apiDeleteProjectControlRecord(');
 const endDelete = code.indexOf('\nfunction ', startDelete + 1);
 const deleteBody = code.slice(startDelete, endDelete);
 assert.ok(deleteBody.includes("changeSetValidateDeleteSafety_('issue', recordId, pid, existing, null)"));
});


test('Weekly Report deletion preserves Unified Action source references', () => {
 const start = code.indexOf('function apiDeleteWeeklyReport(');
 const end = code.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const body = code.slice(start, end);
 assert.ok(body.includes("changeSetHasUnifiedActionReference_('Weekly_Reports', reportId, pid)"));
 assert.ok(body.includes('Cannot delete this Weekly Report while a Unified Action references it'));
});


test('cross-module WBS references reject archived nodes and preserve Weekly Report links', () => {
 const start = source.indexOf('function changeSetAssertProjectReference_(');
 const end = source.indexOf('\nfunction changeSetValidateProjectReferences_(', start);
 assert.ok(start >= 0 && end > start);
 const rows = {
  Main_WBS: [{ Main_WBS_ID: 'MW-1', Project_ID: 'P-1', Is_Archived: 'TRUE' }],
  Sub_WBS: [{ Sub_WBS_ID: 'SW-1', Project_ID: 'P-1', Parent_Main_WBS_ID: 'MW-1' }]
 };
 const context = {
  DB_CONFIG: { TABS: { MAIN_WBS: 'Main_WBS', SUB_WBS: 'Sub_WBS' } },
  getTableRecords_: tab => rows[tab] || []
 };
 vm.createContext(context);
 vm.runInContext(source.slice(start, end), context);
 assert.throws(() => context.changeSetAssertProjectReference_('Main_WBS', 'Main_WBS_ID', 'MW-1', 'P-1', 'Record Main WBS'), /reference is archived/);
 rows.Main_WBS[0].Is_Archived = false;
 rows.Sub_WBS[0].Is_Archived = true;
 assert.throws(() => context.changeSetAssertProjectReference_('Sub_WBS', 'Sub_WBS_ID', 'SW-1', 'P-1', 'Record Sub WBS'), /reference is archived/);

 const mainDeleteStart = source.indexOf('function changeSetValidateDeleteSafety_(');
 const mainDeleteEnd = source.indexOf('\nfunction changeSetDomainRecord_(', mainDeleteStart);
 const deleteBody = source.slice(mainDeleteStart, mainDeleteEnd);
 assert.ok(deleteBody.includes('[DB_CONFIG.TABS.WEEKLY_REPORTS, \'Main_WBS_ID\']'));
 assert.ok(code.includes("[DB_CONFIG.TABS.WEEKLY_REPORTS, ['Main_WBS_ID'], 'Weekly Report']"));
 assert.ok(code.includes("Archived Main WBS records cannot receive new or updated Activities."));
 assert.ok(code.includes("Archived Main WBS records cannot receive new or updated Progress Logs."));
 assert.ok(code.includes("Archived Activities cannot receive new or updated Progress Logs."));
 assert.ok(code.includes("Archived Main WBS records cannot receive new or updated Weekly Reports."));
});


test('Main and legacy Sub WBS archive guards preserve Deliverable and Milestone references', () => {
 const start = code.indexOf('function assertWbsArchiveReferenceSafe_(');
 const end = code.indexOf('\nfunction apiSetWbsRecordArchived(', start);
 assert.ok(start >= 0 && end > start);
 const tabs = { Weekly_Reports: [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }] };
 const context = {
  DB_CONFIG: { TABS: {
   PROGRESS_UPDATES: 'Progress_Updates', WEEKLY_REPORTS: 'Weekly_Reports',
   DELIVERABLES: 'Deliverables', MILESTONES: 'Milestones',
   ACTIVITIES: 'Activities', FINANCIAL: 'Financial', PROCUREMENT: 'Procurement', TEAM_WORKLOAD: 'Workload',
   RISKS: 'Risks', QUALITY_INSPECTIONS: 'Quality_Inspections',
   QUALITY_ACCEPTANCE: 'Quality_Acceptance', QUALITY_NCR: 'Quality_NCR',
   EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence'
  } },
  getOptionalTableRecords_: tab => tabs[tab] || [],
  getTableRecords_: tab => tabs[tab] || []
 };
 vm.createContext(context);
 vm.runInContext(code.slice(start, end), context);
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('main', 'MW-1', 'P-1'), /Weekly Report record references it/);
 tabs.Weekly_Reports = [];
 tabs.Deliverables = [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('main', 'MW-1', 'P-1'), /Deliverable record references it/);
 tabs.Deliverables = [];
 tabs.Milestones = [{ Project_ID: 'P-1', Main_WBS_ID: 'MW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('main', 'MW-1', 'P-1'), /Milestone record references it/);
 tabs.Milestones = [];
 tabs.Deliverables = [{ Project_ID: 'P-1', Sub_WBS_ID: 'SW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('sub', 'SW-1', 'P-1'), /Deliverable record references it/);
 tabs.Deliverables = [];
 tabs.Milestones = [{ Project_ID: 'P-1', Sub_WBS_ID: 'SW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('sub', 'SW-1', 'P-1'), /Milestone record references it/);
 tabs.Milestones = [{ Sub_WBS_ID: 'SW-1' }];
 assert.throws(() => context.assertWbsArchiveReferenceSafe_('sub', 'SW-1', 'P-1'), /missing or inconsistent project ownership/);
 const deleteStart = code.indexOf('function apiDeleteWbsRecord(');
 const deleteEnd = code.indexOf('\nfunction ', deleteStart + 1);
 const deleteBody = code.slice(deleteStart, deleteEnd);
 assert.ok(deleteBody.includes("[DB_CONFIG.TABS.DELIVERABLES, 'Sub_WBS_ID']"));
 assert.ok(deleteBody.includes("[DB_CONFIG.TABS.MILESTONES, 'Sub_WBS_ID']"));
});

test('Main WBS ordinary save cannot bypass archived record or project restore controls', () => {
 const start = code.indexOf('function apiSaveMainWbs(');
 const end = code.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const body = code.slice(start, end);
 assert.ok(body.includes('Archived projects cannot receive new or updated Main WBS records'));
 assert.ok(body.includes('Archived Main WBS records cannot be edited through the ordinary save endpoint'));
 assert.ok(body.indexOf('Archived Main WBS records cannot be edited') < body.indexOf('saveRecordAndAuditUnderLock_'));
});

test('progress, activity and weekly report mutations reject archived hierarchy targets', () => {
 const activityStart = code.indexOf('function apiSaveActivity(');
 const activityEnd = code.indexOf('\nfunction ', activityStart + 1);
 const activityBody = code.slice(activityStart, activityEnd);
 assert.ok(activityBody.includes('Archived Main WBS records cannot receive new or updated Activities.'));
 assert.ok(activityBody.includes('Archived Activities cannot be edited through the ordinary Activity save endpoint'));
 assert.ok(activityBody.includes('Archived predecessor Activities cannot be selected'));
 const progressStart = code.indexOf('function apiSaveProgressLog(');
 const progressEnd = code.indexOf('\nfunction ', progressStart + 1);
 const progressBody = code.slice(progressStart, progressEnd);
 assert.ok(progressBody.includes('Archived Main WBS records cannot receive new or updated Progress Logs.'));
 assert.ok(progressBody.includes('Archived Activities cannot receive new or updated Progress Logs.'));
 const reviewStart = code.indexOf('function apiReviewProgressLog(');
 const reviewEnd = code.indexOf('\nfunction ', reviewStart + 1);
 const reviewBody = code.slice(reviewStart, reviewEnd);
 assert.ok(reviewBody.includes('Archived Activities cannot receive new or updated Progress Logs.'));
 const weeklyStart = code.indexOf('function apiSaveWeeklyReport(');
 const weeklyEnd = code.indexOf('\nfunction ', weeklyStart + 1);
 const weeklyBody = code.slice(weeklyStart, weeklyEnd);
 assert.ok(weeklyBody.includes('Archived Main WBS records cannot receive new or updated Weekly Reports.'));
});


test('Project Controls Risk save validates active project-owned WBS references', () => {
 const start = code.indexOf('function apiSaveProjectControlRecord(');
 const end = code.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const body = code.slice(start, end);
 assert.ok(body.includes("changeSetValidateProjectReferences_('risk', pid, cleanRecord)"));
 assert.ok(body.indexOf("changeSetValidateProjectReferences_('risk', pid, cleanRecord)") < body.indexOf('saveRecordAndAuditUnderLock_'));
});


test('generic Project Controls deletion maps supported Unified Action source records', () => {
 const start = code.indexOf('function unifiedActionSourceModuleForRecord_(');
 const end = code.indexOf('\nfunction apiDeleteProjectControlRecord(', start);
 assert.ok(start >= 0 && end > start);
 const context = { DB_CONFIG: { TABS: {
  RISKS: 'Risks', ISSUES: 'Issues', CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals',
  DOCUMENT_REGISTER: 'Document_Register', QUALITY_INSPECTIONS: 'Quality_Inspections', QUALITY_NCR: 'Quality_NCR',
  QUALITY_ACTIONS: 'Quality_Actions', QUALITY_ACCEPTANCE: 'Quality_Acceptance', ACTIVITIES: 'Activities',
  WEEKLY_REPORTS: 'Weekly_Reports', MEETINGS: 'Meetings'
 } } };
 vm.createContext(context);
 vm.runInContext(code.slice(start, end), context);
 assert.equal(context.unifiedActionSourceModuleForRecord_('Change_Requests', 'Change_Request_ID'), 'Change_Management');
 assert.equal(context.unifiedActionSourceModuleForRecord_('Change_Approvals', 'Change_Approval_ID'), 'Approvals');
 assert.equal(context.unifiedActionSourceModuleForRecord_('Document_Register', 'Document_Record_ID'), 'Document_Control');
 assert.equal(context.unifiedActionSourceModuleForRecord_('Quality_NCR', 'NCR_ID'), 'Quality_Management');
 assert.equal(context.unifiedActionSourceModuleForRecord_('Meetings', 'Meeting_ID'), 'Meetings');
 assert.equal(context.unifiedActionSourceModuleForRecord_('Unrelated', 'Record_ID'), '');
 const deleteStart = code.indexOf('function apiDeleteProjectControlRecord(');
 const deleteEnd = code.indexOf('\nfunction ', deleteStart + 1);
 const deleteBody = code.slice(deleteStart, deleteEnd);
 assert.ok(deleteBody.includes('unifiedActionSourceModuleForRecord_(cfg.tab, cfg.idCol)'));
 assert.ok(deleteBody.includes('changeSetHasUnifiedActionReference_(actionSourceModule, recordId, pid)'));
});


test('Change Set target reads fail closed when a domain record ID is duplicated', () => {
 const start = source.indexOf('function changeSetDomainRecord_(');
 const end = source.indexOf('\nfunction ', start + 10);
 assert.ok(start >= 0 && end > start);
 const helper = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  changeSetDomainConfig_: domain => domain === 'risk'
   ? { tab: 'Risks', id: 'Risk_ID', project: 'Project_ID' } : null,
  getTableRecords_: () => [
   { Risk_ID: 'R-1', Project_ID: 'P-1' },
   { Risk_ID: 'R-1', Project_ID: 'P-1' }
  ]
 });
 assert.throws(() => helper('risk', 'R-1', 'P-1'), /ID is duplicated/);
});

test('Change Set rollback restoration validates snapshot identity and project ownership', () => {
 const start = source.indexOf('restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage)');
 const end = source.indexOf('writeAudit: function (event)', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 assert.match(body, /snapshot\[cfg\.id\]/);
 assert.match(body, /snapshot\[cfg\.project\] \|\| snapshot\.Project_ID/);
 assert.match(body, /snapshotId !== String\(recordId/);
 assert.match(body, /snapshotOwner !== pid/);
 assert.match(body, /currentOwner !== pid/);
 assert.ok(body.indexOf('snapshotOwner !== pid') < body.indexOf('insertRecordWithProvidedId_'));
 assert.ok(body.indexOf('currentOwner !== pid') < body.indexOf('updateRecordById_'));
});

test('Change Set rollback refuses to overwrite a row changed after this transaction', () => {
 const start = source.indexOf('restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage)');
 const end = source.indexOf('writeAudit: function (event)', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 assert.match(body, /isAlreadyRestored/);
 assert.match(body, /operationAction === 'delete'/);
 assert.match(body, /current\.Change_Set_ID/);
 assert.match(body, /current\.Record_Revision/);
 assert.match(body, /rollbackChangeSetId/);
 assert.match(body, /restoration was blocked for Administrator reconciliation/);
 assert.ok(body.indexOf('isAlreadyRestored') < body.indexOf('updateRecordById_'));
 assert.match(source, /adapter\.restoreRecord\(operation\.domain, operation\.recordId, item\.before,[\s\S]*?operation\.action, expectedAfterImage\)/);
});

test('generic change-set adapter cannot bypass dedicated WBS deletion roll-up and compensation', () => {
 const start = source.indexOf('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)');
 const end = source.indexOf('restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage)', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 assert.match(body, /domain === 'scope' \|\| domain === 'schedule'/);
 assert.match(body, /dedicated WBS workflow so project progress is recalculated and compensated/);
 assert.match(code, /type === 'activity' \|\| type === 'main'/);
 assert.match(code, /rollbackDeletedWbsRecordAndRecalculate_/);
});


test('generic Change Set updates reject archived target records', () => {
 const start = source.indexOf('updateRecord: function (domain, recordId, payload)');
 const end = source.indexOf('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)', start);
 assert.ok(start >= 0 && end > start);
 const body = source.slice(start, end);
 const archivedGuard = body.indexOf('isTruthySheetFlag_(current.Is_Archived)');
 const write = body.indexOf('updateRecordById_(cfg.tab, cfg.id, recordId, clean)');
 assert.ok(archivedGuard >= 0 && write > archivedGuard,
  'archived target state must be checked before the Change Set update write');
 assert.match(body, /Archived records cannot be edited through a generic change set/);
});


test('uncertain final Change Set journal writes never roll back already-applied operations', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') {
   depth--;
   if (depth === 0) { end = i + 1; break; }
  }
 }
 assert.ok(start >= 0 && end > start);
 const execute = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  changeSetFingerprint_: () => 'fingerprint-1',
  assertNoUnappliedApprovedChangeRequest_: () => true,
  getApprovedProjectBaselines_: () => [{ Baseline_ID: 'B-1' }, { Baseline_ID: 'B-2' }],
  getNowTimestamp_: () => '2026-12-06T00:00:00.000Z'
 });
 const changeSet = {
  changeSetId: 'CS-1', changeRequestId: 'CR-1', projectId: 'P-1',
  sourceBaselineId: 'B-1', sourceBaselineRevision: 1,
  targetBaselineId: 'B-2', targetBaselineRevision: 2,
  operations: [{
   operationId: 'OP-1', domain: 'risk', action: 'update',
   recordId: 'R-1', expectedRevision: 1, payload: { Risk_Description: 'after' }
  }]
 };
 function makeAdapter(persistCommitted) {
  let record = { Project_ID: 'P-1', Record_Revision: 1, Risk_Description: 'before' };
  let journal = null, restoreCalls = 0;
  const adapter = {
   withLock: callback => callback(),
   getTransactionsForRequest: () => [],
   getTransaction: () => journal,
   getChangeRequest: () => ({
    Project_ID: 'P-1', Status: 'Approved',
    Source_Baseline_ID: 'B-1', Source_Baseline_Revision: 1,
    Approved_Baseline_ID: 'B-2', Approved_Baseline_Revision: 2
   }),
   getApprovalSummary: () => ({ complete: true, rejected: false }),
   getBaseline: id => id === 'B-1'
    ? { Baseline_ID: 'B-1', Status: 'Approved', Revision_Number: 1 }
    : { Baseline_ID: 'B-2', Status: 'Approved', Revision_Number: 2 },
   readRecord: () => ({ ...record }),
   writeJournal: value => {
    if (value.Status === 'Committed') {
     if (persistCommitted) journal = { ...value };
     throw new Error('simulated uncertain commit journal write');
    }
    journal = { ...value };
   },
   updateRecord: (_domain, _id, payload) => { record = { ...record, ...payload }; },
   restoreRecord: (_domain, _id, snapshot) => { restoreCalls++; record = { ...snapshot }; },
   deleteRecord: () => { throw new Error('unexpected delete'); },
   createRecord: () => { throw new Error('unexpected create'); },
   writeAudit: () => true,
   inspect: () => ({ record, journal, restoreCalls })
  };
  return adapter;
 }
 for (const persistCommitted of [false, true]) {
  const adapter = makeAdapter(persistCommitted);
  assert.throws(() => execute(changeSet, 'actor@example.com', adapter),
   /commit journal write did not confirm.*automatic rollback was not attempted/);
  const state = adapter.inspect();
  assert.equal(state.record.Record_Revision, 2);
  assert.equal(state.record.Risk_Description, 'after');
  assert.equal(state.restoreCalls, 0, 'an uncertain final commit marker must not trigger rollback');
  assert.equal(state.journal.Status, persistCommitted ? 'Committed' : 'Prepared');
  if (persistCommitted) {
   assert.deepEqual(JSON.parse(JSON.stringify(execute(changeSet, 'actor@example.com', adapter))), {
    success: true, replayed: true, changeSetId: 'CS-1'
   });
  } else {
   assert.throws(() => execute(changeSet, 'actor@example.com', adapter),
    /prior change-set execution remains Prepared/);
  }
 }
});


test('committed replay rejects a journal bound to a different change request', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
 }
 const execute = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  changeSetFingerprint_: () => 'fingerprint-1',
  assertNoUnappliedApprovedChangeRequest_: () => true
 });
 const adapter = {
  withLock: callback => callback(),
  getTransactionsForRequest: () => [],
  getTransaction: () => ({
   Project_ID: 'P-1', Change_Request_ID: 'CR-OTHER',
   Status: 'Committed', Request_Fingerprint: 'fingerprint-1'
  })
 };
 assert.throws(() => execute({
  changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1'
 }, 'actor@example.com', adapter), /Journal identity does not match/);
});

test('Change Set blocks unknown and incompletely evidenced prior journal states', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
 }
 assert.ok(start >= 0 && end > start);
 const execute = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  changeSetFingerprint_: () => 'fingerprint-1',
  assertNoUnappliedApprovedChangeRequest_: () => true
 });
 for (const prior of [
  { Status: 'In_Progress', Request_Fingerprint: 'fingerprint-1' },
  { Status: 'Unknown', Request_Fingerprint: 'fingerprint-1' },
  { Status: 'Rolled_Back', Request_Fingerprint: 'fingerprint-1', Failure_Message: 'write failed', Rollback_Errors_JSON: 'not-json' },
  { Status: 'Rolled_Back', Request_Fingerprint: 'fingerprint-1', Failure_Message: '', Rollback_Errors_JSON: '[]' },
  { Status: 'Rolled_Back', Request_Fingerprint: 'fingerprint-1', Failure_Message: 'write failed', Rollback_Errors_JSON: '["restore failed"]' }
 ]) {
  const adapter = {
   withLock: callback => callback(),
   getTransactionsForRequest: () => [],
   getTransaction: () => prior
  };
  assert.throws(() => execute({ changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1' }, 'actor@example.com', adapter), /Administrator reconciliation is required/);
 }
});

test('Administrator reconciliation API is trusted-admin-only, locked, compare-and-set, and journal-only', () => {
 assert.ok(source.includes('function apiReconcileChangeSetJournal('));
 assert.ok(security.includes('"apiReconcileChangeSetJournal"'));
 assert.match(security, /apiReconcileChangeSetJournal:\s*\{ args: \[\{ type: 'string' \}, \{ type: 'string' \}, \{ type: 'string' \}, \{ type: 'string' \}, \{ type: 'string' \}, \{ type: 'string' \}\] \}/);
 assert.match(database, /'Reconciliation_Outcome', 'Reconciliation_Evidence_Hash'/);
 assert.match(database, /'Reconciliation_Previous_Status', 'Reconciled_By', 'Reconciled_At'/);
 const start = source.indexOf('function apiReconcileChangeSetJournal(');
 const next = source.indexOf('\nfunction ', start + 1);
 const end = next < 0 ? source.length : next;
 assert.ok(start >= 0 && end > start);
 const endpoint = source.slice(start, end);
 assert.ok(endpoint.indexOf('lock.waitLock(15000)') < endpoint.indexOf("assertPermission_('Approvals', 'approve', pid)"));
 assert.match(endpoint, /ctx\.isAdmin !== true/);
 assert.match(endpoint, /currentStatus !== priorStatusExpected/);
 assert.match(endpoint, /\['Prepared', 'Rollback_Failed'\]/);
 assert.match(endpoint, /changeSetReconciliationVerifyOperations_\(journal, prepared, outcome\)/);
 assert.match(endpoint, /writeAuditLog_\(ctx, 'CHANGE_SET_RECONCILIATION'/);
 assert.match(endpoint, /updateRecordById_\(DB_CONFIG\.TABS\.CHANGE_SET_JOURNAL/);
 assert.doesNotMatch(endpoint, /adapter\.(?:createRecord|updateRecord|deleteRecord|restoreRecord)\(/,
  'reconciliation must never mutate business records');
});

test('reconciliation before-image comparison ignores row indexes but rejects changed values', () => {
 const start = source.indexOf('function changeSetReconciliationValueEqual_(');
 const end = source.indexOf('\nfunction changeSetReconciliationAuditExists_(', start);
 assert.ok(start >= 0 && end > start);
 const helpers = source.slice(start, end);
 const result = vm.runInNewContext(helpers + `
  JSON.stringify({
   numericString: changeSetReconciliationValueEqual_(1, '1'),
   exactSnapshot: changeSetReconciliationSnapshotMatches_(
    { Project_ID: 'P-1', Record_Revision: 1, Name: 'before', _rowIndex: 8, New_Empty_Column: '' },
    { Project_ID: 'P-1', Record_Revision: '1', Name: 'before', _rowIndex: 2 }
   ),
   changedSnapshot: changeSetReconciliationSnapshotMatches_(
    { Project_ID: 'P-1', Record_Revision: 2, Name: 'after' },
    { Project_ID: 'P-1', Record_Revision: 1, Name: 'before' }
   )
  })
 `);
 const values = JSON.parse(result);
 assert.equal(values.numericString, true);
 assert.equal(values.exactSnapshot, true);
 assert.equal(values.changedSnapshot, false);
});

test('reconciliation verifies the complete committed after-image, including untouched fields', () => {
 const start = source.indexOf('function changeSetReconciliationVerifyOperations_(');
 const end = source.indexOf('\n/**\n * Resolve only a Prepared', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const snapStart = source.indexOf('function changeSetReconciliationValueEqual_(');
 const snapEnd = source.indexOf('\nfunction changeSetReconciliationAuditExists_(', snapStart);
 const snapshotHelpers = source.slice(snapStart, snapEnd);
 const harness = snapshotHelpers + `
  function changeSetDomainConfig_() { return { tab: 'Activities', id: 'Activity_ID', project: 'Project_ID' }; }
  function changeSetDomainRecord_(_domain, _id, _project) { return currentRecord; }
  function changeSetValidateProjectReferences_() { return true; }
  function changeSetValidateDeleteSafety_() { return true; }
  function changeSetReconciliationAuditExists_() { return true; }
  function changeSetCanonicalJson_(value) { return JSON.stringify(value); }
 `;
 const before = {
  Activity_ID: 'A-1', Project_ID: 'P-1', Record_Revision: 1,
  Activity_Name: 'Before name', Remarks: 'Preserve this unrelated value'
 };
 const context = { currentRecord: {
  ...before, Record_Revision: 2, Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1',
  Updated_By: 'admin@example.com', Updated_At: '2026-12-07T00:00:00.000Z',
  Activity_Name: 'Updated name'
 }};
 const verify = () => vm.runInNewContext(harness + helper + `
  changeSetReconciliationVerifyOperations_({
   Project_ID: 'P-1', Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1', Actor_ID: 'admin@example.com'
  }, [{
   operation: { domain: 'schedule', action: 'update', recordId: 'A-1', expectedRevision: 1, payload: { Activity_Name: 'Updated name' } },
   before: ${JSON.stringify(before)}
  }], 'CONFIRM_COMMITTED');
 `, context);
 assert.doesNotThrow(verify);
 context.currentRecord.Remarks = 'Unexpected intervening edit';
 assert.throws(verify, /full after-image differs/,
  'commit reconciliation must reject changes to fields outside the approved patch');
 context.currentRecord.Remarks = before.Remarks;
 context.currentRecord.Activity_Name = 'Different value';
 assert.throws(verify, /full after-image differs/);
});

test('reconciliation accepts a fully restored before-image and refuses mixed rollback state', () => {
 const start = source.indexOf('function changeSetReconciliationVerifyOperations_(');
 const end = source.indexOf('\n/**\n * Resolve only a Prepared', start);
 const helper = source.slice(start, end);
 const snapStart = source.indexOf('function changeSetReconciliationValueEqual_(');
 const snapEnd = source.indexOf('\nfunction changeSetReconciliationAuditExists_(', snapStart);
 const snapshotHelpers = source.slice(snapStart, snapEnd);
 const harness = `
  function changeSetDomainConfig_() { return { tab: 'Activities', id: 'Activity_ID', project: 'Project_ID' }; }
  function changeSetDomainRecord_(_domain, _id, _project) { return currentRecord; }
  function changeSetValidateProjectReferences_() { return true; }
 `;
 const context = { currentRecord: {
  Activity_ID: 'A-1', Project_ID: 'P-1', Record_Revision: 1,
  Activity_Name: 'Before', _rowIndex: 9
 }};
 const testBody = harness + snapshotHelpers + helper + `
  changeSetReconciliationVerifyOperations_({ Project_ID: 'P-1' }, [{
   operation: { domain: 'schedule', action: 'update', recordId: 'A-1', expectedRevision: 1, payload: { Activity_Name: 'Before' } },
   before: { Activity_ID: 'A-1', Project_ID: 'P-1', Record_Revision: 1, Activity_Name: 'Before', _rowIndex: 2 }
  }], 'CONFIRM_ROLLED_BACK');
 `;
 assert.doesNotThrow(() => vm.runInNewContext(testBody, context));
 context.currentRecord.Activity_Name = 'Partially changed';
 assert.throws(() => vm.runInNewContext(testBody, context), /before-image is not fully restored/);
});

test('Change Set execution attests immutable before-images before the first business write', () => {
 assert.match(database, /'Before_Images_Hash'/);
 const preparedHash = source.indexOf('Before_Images_Hash: changeSetFingerprint_(prepared)');
 const journalWrite = source.indexOf('adapter.writeJournal(journal, prior)', preparedHash);
 const preparedAudit = source.indexOf("Action: 'CHANGE_SET_PREPARED'", journalWrite);
 const firstOperation = source.indexOf('prepared.forEach(function (item)', preparedAudit);
 assert.ok(preparedHash >= 0 && journalWrite > preparedHash && preparedAudit > journalWrite && firstOperation > preparedAudit);
 assert.match(source, /changeSetReconciliationPreparedAuditExists_\(journal, prepared\)/);
 assert.match(source, /changeSetFingerprint_\(prepared\) !== String\(journal\.Before_Images_Hash/);
});

test('Administrator reconciliation rejects duplicate journal operations and malformed before-images', () => {
 const start = source.indexOf('function changeSetReconciliationVerifyOperations_(');
 const end = source.indexOf('\n/**\n * Resolve only a Prepared', start);
 const body = source.slice(start, end);
 assert.match(body, /seenOperations\[operationKey\]/);
 assert.match(body, /before-image shape is invalid/);
 assert.match(body, /update evidence is invalid/);
});

test('prepared audit attestation binds the exact before-image hash and affected operation list', () => {
 const start = source.indexOf('function changeSetReconciliationPreparedAuditExists_(');
 const end = source.indexOf('\nfunction changeSetReconciliationVerifyOperations_(', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const prepared = [{ operation: { domain: 'schedule', recordId: 'A-1', action: 'update' }, before: { Activity_ID: 'A-1' } }];
 const event = {
  Project_ID: 'P-1', Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1',
  Actor_ID: 'actor@example.com', Before_Images_Hash: 'before-hash',
  Affected_Records_JSON: JSON.stringify([{ domain: 'schedule', recordId: 'A-1', action: 'update' }])
 };
 const context = {
  prepared,
  DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
  invalidateTableCache_: () => true,
  getTableRecords_: () => [{
   Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1',
   User_Email: 'actor@example.com', Updated_Value: JSON.stringify(event)
  }],
  changeSetCanonicalJson_: value => JSON.stringify(value)
 };
 const body = helper + `
  changeSetReconciliationPreparedAuditExists_({
   Project_ID: 'P-1', Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1',
   Actor_ID: 'actor@example.com', Before_Images_Hash: 'before-hash'
  }, prepared);
 `;
 assert.equal(vm.runInNewContext(body, context), true);
 context.getTableRecords_ = () => [{
  Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1',
  User_Email: 'actor@example.com', Updated_Value: JSON.stringify({ ...event, Before_Images_Hash: 'tampered' })
 }];
 assert.throws(() => vm.runInNewContext(body, context), /conflicting or malformed/);
 context.getTableRecords_ = () => [
  { Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1', User_Email: 'actor@example.com', Updated_Value: JSON.stringify(event) },
  { Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1', User_Email: 'actor@example.com', Updated_Value: '{malformed' }
 ];
 assert.throws(() => vm.runInNewContext(body, context), /conflicting or malformed/);
 context.getTableRecords_ = () => [
  { Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1', User_Email: 'actor@example.com', Updated_Value: JSON.stringify(event) },
  { Action: 'CHANGE_SET_PREPARED', Module_Name: 'Change_Management', Record_ID: 'CS-1', User_Email: 'actor@example.com', Updated_Value: JSON.stringify(event) }
 ];
 assert.equal(vm.runInNewContext(body, context), true, 'identical Prepared audit rows may represent separate compensated attempts');
});

test('reconciliation idempotency is bound to the same Administrator, disposition and evidence hash', () => {
 const start = source.indexOf('function apiReconcileChangeSetJournal(');
 const endpoint = source.slice(start);
 assert.match(endpoint, /const isAlreadyReconciled = currentStatus === expectedFinalStatus/);
 assert.match(endpoint, /Reconciliation_Evidence_Hash/);
 assert.match(endpoint, /Reconciled_By/);
 assert.match(endpoint, /Reconciliation_Previous_Status/);
 assert.ok(endpoint.indexOf('changeSetReconciliationVerifyOperations_(journal, prepared, outcome)') <
  endpoint.indexOf('if (isAlreadyReconciled)'));
});

test('initial Prepared journal write is inside the Change Set compensation boundary', () => {
 const executeStart = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const journalWrite = source.indexOf('adapter.writeJournal(journal, prior)', executeStart);
 const tryStart = source.lastIndexOf('try {', journalWrite);
 const preparedAudit = source.indexOf("Action: 'CHANGE_SET_PREPARED'", journalWrite);
 const firstBusinessWrite = source.indexOf('adapter.createRecord(', preparedAudit);
 assert.ok(executeStart >= 0 && tryStart > executeStart && journalWrite > tryStart);
 assert.ok(preparedAudit > journalWrite && firstBusinessWrite > preparedAudit);
});

test('Administrator reconciliation endpoint commits only after locked identity, baseline, fingerprint and record verification', () => {
 const start = source.indexOf('function apiReconcileChangeSetJournal(');
 assert.ok(start >= 0);
 const endpointSource = source.slice(start);
 const auditHelperStart = source.indexOf('function changeSetReconciliationDecisionAuditExists_(');
 assert.ok(auditHelperStart >= 0 && auditHelperStart < start);
 const verifyOperationsStart = source.indexOf('function changeSetReconciliationVerifyOperations_(', auditHelperStart);
 assert.ok(verifyOperationsStart > auditHelperStart && verifyOperationsStart < start);
 const reconciliationHelpers = source.slice(auditHelperStart, verifyOperationsStart);
 function harness(isAdmin = true, status = 'Prepared', withAttestation = true, failJournalWriteOnce = false, partialJournalWriteOnce = false, suppressAuditAppend = false, throwAfterAuditAppend = false, mutateUnchangedJournalField = false) {
  const journal = {
   Change_Set_ID: 'CS-1', Project_ID: 'P-1', Change_Request_ID: 'CR-1',
   Actor_ID: 'requester@example.com', Status: status, Request_Fingerprint: 'request-hash',
   Before_Images_Hash: withAttestation ? 'before-hash' : '',
   Operations_JSON: JSON.stringify([{
    operation: { operationId: 'OP-1', domain: 'schedule', action: 'update', recordId: 'A-1',
     expectedRevision: 1, payload: { Activity_Name: 'After' } },
    before: { Activity_ID: 'A-1', Project_ID: 'P-1', Record_Revision: 1, Activity_Name: 'Before' }
   }])
  };
  let auditWrites = 0, journalWrites = 0, verificationCalls = 0, lockReleases = 0;
  let failNextJournalWrite = failJournalWriteOnce;
  let failNextPartialJournalWrite = partialJournalWriteOnce;
  let failAuditAppendOnce = throwAfterAuditAppend;
  const auditRows = [];
  const ctx = { isAdmin, email: 'admin@example.com', user: { email: 'admin@example.com' } };
  const sandbox = {
   AUTH_CONTEXT_CACHE_: null,
   DB_CONFIG: { TABS: {
    PROJECTS: 'Projects', CHANGE_SET_JOURNAL: 'Change_Set_Journal',
    CHANGE_REQUESTS: 'Change_Requests', CHANGE_APPROVALS: 'Change_Approvals',
    BASELINES: 'Project_Baselines', AUDIT_LOGS: 'Audit_Logs'
   } },
   LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => { lockReleases++; } }) },
   assertPermission_: () => ctx,
   changeSetText_: (value, label) => {
    const text = String(value == null ? '' : value).trim();
    if (!text) throw new Error(label + ' is required.');
    return text;
   },
   isTruthySheetFlag_: () => false,
   findRecordRowById_: (tab, idColumn, id) => {
    if (tab === 'Projects') return { Project_ID: 'P-1', Project_Status: 'Active' };
    if (tab === 'Change_Requests') return {
     Change_Request_ID: 'CR-1', Project_ID: 'P-1', Status: 'Approved',
     Source_Baseline_ID: 'B-1', Source_Baseline_Revision: 1,
     Approved_Baseline_ID: 'B-2', Approved_Baseline_Revision: 2
    };
    if (tab === 'Project_Baselines') return {
     Baseline_ID: id, Project_ID: 'P-1', Revision_Number: id === 'B-1' ? 1 : 2,
     Approved_By: 'approver@example.com', Approved_Date: '2026-12-01'
    };
    return null;
   },
   getTableRecords_: tab => tab === 'Change_Set_Journal' ? [journal] : tab === 'Audit_Logs' ? auditRows : [],
   invalidateTableCache_: () => true,
   governanceApprovalSummary_: () => ({ complete: true, rejected: false }),
   changeSetGetProjectApprovals_: () => [],
   assertChangeApprovalBaselineSnapshot_: () => true,
   changeSetFingerprint_: value => Array.isArray(value) ? 'before-hash' :
    value.schema === 'pms-vry.change-set-reconciliation' ? 'evidence-hash' : 'request-hash',
   changeSetAssertJournalSchema_: () => true,
   changeSetReconciliationPreparedAuditExists_: () => withAttestation,
   changeSetReconciliationSnapshotMatches_: (actual, expected) => {
    if (!actual || !expected) return false;
    const keys = Object.keys(expected).filter(key => key !== '_rowIndex');
    if (!keys.every(key => String(actual[key] == null ? '' : actual[key]) === String(expected[key] == null ? '' : expected[key]))) return false;
    const allowed = new Set(keys);
    return Object.keys(actual).filter(key => key !== '_rowIndex').every(key => allowed.has(key) || actual[key] === '' || actual[key] === null || typeof actual[key] === 'undefined');
   },
   changeSetReconciliationVerifyOperations_: (_journal, _prepared, outcome) => {
    verificationCalls++;
    assert.ok(['CONFIRM_COMMITTED', 'CONFIRM_ROLLED_BACK'].includes(outcome));
    return true;
   },
   getNowTimestamp_: () => '2026-12-06T00:00:00.000Z',
   writeAuditLog_: (auditCtx, action, moduleName, recordId, _before, after) => {
    auditWrites++;
    if (!suppressAuditAppend) auditRows.push({ Action: action, Module_Name: moduleName, Record_ID: recordId,
     User_Email: auditCtx.email, Updated_Value: JSON.stringify(after) });
    if (failAuditAppendOnce) { failAuditAppendOnce = false; throw new Error('audit append response lost after persistence'); }
   },
   updateRecordById_: (_tab, _idColumn, _id, updates) => {
    journalWrites++;
    if (failNextJournalWrite) { failNextJournalWrite = false; throw new Error('journal post-audit write failure'); }
    if (failNextPartialJournalWrite) {
     failNextPartialJournalWrite = false;
     Object.assign(journal, { Status: updates.Status, Reconciliation_Evidence_Hash: updates.Reconciliation_Evidence_Hash, Reconciled_By: updates.Reconciled_By });
     throw new Error('partial journal post-audit write failure');
    }
    Object.assign(journal, updates);
    if (mutateUnchangedJournalField) journal.External_Unexpected_Field = 'changed';
   }
  };
  sandbox.changeSetFindUniqueRecord_ = (tab, field, id) => sandbox.findRecordRowById_(tab, field, id);
  const fn = vm.runInNewContext(reconciliationHelpers + '\n(' + endpointSource + ')', sandbox);
  return { fn, journal, counts: () => ({ auditWrites, journalWrites, verificationCalls, lockReleases }) };
 }
 const committed = harness(true, 'Prepared', true);
 const args = ['P-1', 'CS-1', 'Prepared', 'request-hash', 'CONFIRM_COMMITTED',
  'Administrator reviewed all affected records and confirmed the committed state.'];
 assert.deepEqual(JSON.parse(JSON.stringify(committed.fn(...args))), {
  success: true, reconciled: true, idempotent: false, changeSetId: 'CS-1', status: 'Committed'
 });
 assert.equal(committed.journal.Status, 'Committed');
 assert.equal(committed.counts().journalWrites, 1);
 assert.equal(committed.counts().auditWrites, 1);
 const repeat = committed.fn(...args);
 assert.equal(repeat.idempotent, true);
 assert.equal(committed.counts().journalWrites, 1, 'idempotent repeat must not rewrite the journal');
 assert.equal(committed.counts().auditWrites, 1, 'idempotent repeat must not duplicate the audit event');
 assert.equal(committed.counts().lockReleases, 2);

 const rolledBack = harness(true, 'Rollback_Failed', true);
 const rollbackResult = rolledBack.fn('P-1', 'CS-1', 'Rollback_Failed', 'request-hash',
  'CONFIRM_ROLLED_BACK', 'Administrator verified every original before-image and no created rows remain.');
 assert.equal(rollbackResult.status, 'Rolled_Back');

 const denied = harness(false, 'Prepared', true);
 assert.throws(() => denied.fn(...args), /Only a trusted Administrator/);
 assert.equal(denied.counts().journalWrites, 0);

 const unattested = harness(true, 'Prepared', false);
 assert.throws(() => unattested.fn(...args), /before-image attestation is missing or inconsistent/);
 assert.equal(unattested.counts().journalWrites, 0);

 const missingAppendReadback = harness(true, 'Prepared', true, false, false, true);
 assert.throws(() => missingAppendReadback.fn(...args), /audit append readback is missing/);
 assert.equal(missingAppendReadback.counts().journalWrites, 0, 'journal must not advance without durable decision audit readback');
 assert.equal(missingAppendReadback.counts().auditWrites, 1);

 const retryAfterAppendThrow = harness(true, 'Prepared', true, false, false, false, true);
 assert.throws(() => retryAfterAppendThrow.fn(...args), /audit append response lost after persistence/);
 assert.equal(retryAfterAppendThrow.journal.Status, 'Prepared');
 assert.equal(retryAfterAppendThrow.counts().journalWrites, 0);
 const appendRetry = retryAfterAppendThrow.fn(...args);
 assert.equal(appendRetry.status, 'Committed');
 assert.equal(retryAfterAppendThrow.counts().auditWrites, 1, 'retry must reuse the exact persisted decision audit');
 assert.equal(retryAfterAppendThrow.counts().journalWrites, 1);

 const retryAfterAudit = harness(true, 'Prepared', true, true);
 assert.throws(() => retryAfterAudit.fn(...args), /journal write is uncertain/);
 assert.equal(retryAfterAudit.counts().auditWrites, 1, 'first attempt writes one decision audit before journal failure');
 assert.equal(retryAfterAudit.journal.Status, 'Prepared');
 const retryResult = retryAfterAudit.fn(...args);
 assert.equal(retryResult.status, 'Committed');
 assert.equal(retryAfterAudit.counts().auditWrites, 1, 'retry must reuse the existing exact decision audit');
 assert.equal(retryAfterAudit.counts().journalWrites, 2);
 assert.equal(retryAfterAudit.journal.Reconciliation_Outcome, 'CONFIRM_COMMITTED');
 assert.equal(retryAfterAudit.journal.Reconciliation_Previous_Status, 'Prepared');

 const partialJournal = harness(true, 'Prepared', true, false, true);
 assert.throws(() => partialJournal.fn(...args), /journal write is uncertain/);
 assert.equal(partialJournal.journal.Status, 'Committed', 'the simulated Sheets write partially changed the status');
 assert.equal(partialJournal.journal.Reconciliation_Outcome, undefined, 'incomplete journal metadata must not be reported as reconciled');
 assert.throws(() => partialJournal.fn(...args), /status changed or is not eligible/,
  'a partially committed journal must remain blocked for controlled Administrator review');
 assert.equal(partialJournal.counts().auditWrites, 1);

 const changedUnmodifiedJournal = harness(true, 'Prepared', true, false, false, false, false, true);
 assert.throws(() => changedUnmodifiedJournal.fn(...args), /could not be independently confirmed/);
 assert.equal(changedUnmodifiedJournal.journal.Status, 'Committed');
 assert.equal(changedUnmodifiedJournal.journal.External_Unexpected_Field, 'changed', 'unexpected unrelated journal values must remain visible rather than being accepted as the intended after-image');

 const missingDecisionAudit = harness(true, 'Committed', true);
 Object.assign(missingDecisionAudit.journal, {
  Reconciliation_Outcome: 'CONFIRM_COMMITTED', Reconciliation_Evidence_Hash: 'evidence-hash',
  Reconciliation_Previous_Status: 'Prepared', Reconciled_By: 'admin@example.com'
 });
 assert.throws(() => missingDecisionAudit.fn(...args), /matching decision audit is missing/);
 assert.equal(missingDecisionAudit.counts().auditWrites, 0);
 assert.equal(missingDecisionAudit.counts().journalWrites, 0);
});

test('Change Set Journal schema preflight rejects missing reconciliation columns before any transaction', () => {
 const start = source.indexOf('function changeSetAssertJournalSchema_(');
 const end = source.indexOf('\nfunction createAppsScriptChangeSetAdapter_(', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const required = [
  'Change_Set_ID', 'Project_ID', 'Change_Request_ID', 'Actor_ID', 'Status',
  'Operations_JSON', 'Request_Fingerprint', 'Failure_Message', 'Rollback_Errors_JSON',
  'Created_At', 'Updated_At', 'Before_Images_Hash', 'Reconciliation_Outcome',
  'Reconciliation_Evidence_Hash', 'Reconciliation_Previous_Status', 'Reconciled_By', 'Reconciled_At'
 ];
 function invoke(headers) {
  const context = {
   DB_CONFIG: { TABS: { CHANGE_SET_JOURNAL: 'Change_Set_Journal' } },
   getMasterSpreadsheet_: () => ({ getSheetByName: () => ({
    getLastColumn: () => headers.length,
    getLastRow: () => 1,
    getRange: () => ({ getValues: () => [headers] })
   }) })
  };
  return vm.runInNewContext('(' + helper + ')()', context);
 }
 assert.equal(invoke(required), true);
 assert.throws(() => invoke(required.filter(name => name !== 'Before_Images_Hash')),
  /schema is outdated.*Before_Images_Hash/);
});

test('Change Set adapter performs journal schema preflight while holding the transaction lock', () => {
 const start = source.indexOf('function createAppsScriptChangeSetAdapter_(');
 const end = source.indexOf('\nfunction ', start + 1);
 const adapter = source.slice(start, end);
 assert.ok(adapter.includes('lock.waitLock(15000)'));
 const schemaCheck = adapter.indexOf('changeSetAssertJournalSchema_()');
 const transactionRead = adapter.indexOf('getTransactionsForRequest: function');
 assert.ok(schemaCheck > adapter.indexOf('lockedContext = assertPermission_'));
 assert.ok(schemaCheck < transactionRead);
});



test('Change Set request, baseline and project identities fail closed on duplicate IDs', () => {
 const start = source.indexOf('function changeSetFindUniqueRecord_(');
 const end = source.indexOf('function changeSetFingerprint_(', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const context = { getTableRecords_: tab => ({
  Projects: [{ Project_ID: 'P-1' }, { Project_ID: 'P-1' }],
  Change_Requests: [{ Change_Request_ID: 'CR-1' }, { Change_Request_ID: 'CR-1' }],
  Project_Baselines: [{ Baseline_ID: 'B-1' }, { Baseline_ID: 'B-1' }]
 }[tab] || []) };
 vm.runInNewContext(helper, context);
 const fn = context.changeSetFindUniqueRecord_;
 assert.throws(() => fn('Projects', 'Project_ID', 'P-1', 'Project'), /ID is duplicated/);
 assert.throws(() => fn('Change_Requests', 'Change_Request_ID', 'CR-1', 'Change Request'), /ID is duplicated/);
 assert.throws(() => fn('Project_Baselines', 'Baseline_ID', 'B-1', 'Baseline'), /ID is duplicated/);
 context.getTableRecords_ = tab => ({ Projects: [{ Project_ID: 'P-1' }] }[tab] || []);
 assert.equal(fn('Projects', 'Project_ID', 'P-1', 'Project').Project_ID, 'P-1');
 assert.equal(fn('Projects', 'Project_ID', 'missing', 'Project'), null);
});

test('Change Set adapter and Administrator reconciliation use unique request, baseline and project lookups', () => {
 assert.match(source, /changeSetFindUniqueRecord_\(DB_CONFIG\.TABS\.PROJECTS, 'Project_ID', pid, 'Project'\)/);
 assert.match(source, /changeSetFindUniqueRecord_\(DB_CONFIG\.TABS\.CHANGE_REQUESTS, 'Change_Request_ID', changeRequestId, 'Change Request'\)/);
 assert.match(source, /changeSetFindUniqueRecord_\(DB_CONFIG\.TABS\.BASELINES, 'Baseline_ID', baselineId, 'Baseline'\)/);
 assert.match(source, /changeSetFindUniqueRecord_\(DB_CONFIG\.TABS\.CHANGE_REQUESTS, 'Change_Request_ID', journal\.Change_Request_ID, 'Change Request'\)/);
 assert.match(source, /changeSetFindUniqueRecord_\(DB_CONFIG\.TABS\.BASELINES, 'Baseline_ID', pair\[0\], 'Baseline'\)/);
});


test('Change Set reconciliation rejects any conflicting decision audit for the same transaction', () => {
 const start = source.indexOf('function changeSetReconciliationDecisionAuditExists_(');
 const end = source.indexOf('function changeSetReconciliationJournalMatches_', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const expected = {
  Change_Set_ID: 'CS-1', Project_ID: 'P-1', Change_Request_ID: 'CR-1',
  Actor_ID: 'admin@example.com', Prior_Status: 'Prepared',
  Disposition: 'CONFIRM_COMMITTED', Evidence_Hash: 'evidence-1',
  Affected_Operation_Count: 2
 };
 const exactEvent = {
  Project_ID: 'P-1', Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1',
  Actor_ID: 'admin@example.com', Prior_Status: 'Prepared',
  Disposition: 'CONFIRM_COMMITTED', Evidence_Hash: 'evidence-1',
  Affected_Operation_Count: 2
 };
 const row = (event, userEmail = 'admin@example.com') => ({ Action: 'CHANGE_SET_RECONCILIATION', Module_Name: 'Change_Management',
  Record_ID: 'CS-1', User_Email: userEmail, Updated_Value: JSON.stringify(event) });
 const context = {
  DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
  invalidateTableCache_: () => true,
  getTableRecords_: () => [row(exactEvent)],
  changeSetCanonicalJson_: value => JSON.stringify(value)
 };
 vm.runInNewContext(helper, context);
 assert.equal(context.changeSetReconciliationDecisionAuditExists_(expected), true);
 context.getTableRecords_ = () => [row(exactEvent), row(exactEvent)];
 assert.throws(() => context.changeSetReconciliationDecisionAuditExists_(expected), /Duplicate matching reconciliation audit decisions/);
 context.getTableRecords_ = () => [row(exactEvent), row({ ...exactEvent, Evidence_Hash: 'conflicting-evidence' })];
 assert.throws(() => context.changeSetReconciliationDecisionAuditExists_(expected), /conflicting reconciliation audit decision/);
 context.getTableRecords_ = () => [row(exactEvent), { Action: 'CHANGE_SET_RECONCILIATION', Module_Name: 'Change_Management', Record_ID: 'CS-1', Updated_Value: '{malformed' }];
 assert.throws(() => context.changeSetReconciliationDecisionAuditExists_(expected), /conflicting reconciliation audit decision/);
 context.getTableRecords_ = () => [row({ ...exactEvent, Project_ID: 'P-2' })];
 assert.throws(() => context.changeSetReconciliationDecisionAuditExists_(expected), /conflicting reconciliation audit decision/);
 context.getTableRecords_ = () => [row(exactEvent, 'different-admin@example.com')];
 assert.throws(() => context.changeSetReconciliationDecisionAuditExists_(expected), /conflicting reconciliation audit decision/,
  'audit-row actor provenance must match the actor attested inside the decision event');
});


test('Apps Script change-set validator rejects duplicate domain record targets', () => {
 assert.ok(source.includes('const seenTargets = new Set()'));
 assert.ok(source.includes('const targetKey = domain + \':\' + item.recordId'));
 assert.ok(source.includes('Each domain record may appear only once in a change set'));
});


test('Change Set immediate delete compensation refuses changed same-ID replacement rows', () => {
  const start = source.indexOf('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)');
  const end = source.indexOf('restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage)', start);
  assert.ok(start >= 0 && end > start);
  const body = source.slice(start, end);
  assert.match(body, /invalidateTableCache_\(cfg\.tab\)/);
  assert.match(body, /const remainingRows = \(getTableRecords_\(cfg\.tab\) \|\| \[\]\)\.filter/);
  assert.match(body, /remainingRows\.length > 1/);
  assert.match(body, /if \(!restoredRow\)/);
  assert.match(body, /insertRecordWithProvidedId_\(cfg\.tab, cfg\.id, recordId, restore\)/);
  assert.match(body, /restoredRow\[key\] !== current\[key\]/);
  assert.match(body, /Administrator reconciliation/);
});

test('Change Set rollback verifies exact expected after-images before deleting or restoring records', () => {
 const updateStart = source.indexOf('updateRecord: function (domain, recordId, payload)');
 const deleteStart = source.indexOf('deleteRecord: function (domain, recordId, rollbackChangeSetId, expectedAfterImage)', updateStart);
 const restoreStart = source.indexOf('restoreRecord: function (domain, recordId, snapshot, rollbackChangeSetId, operationAction, expectedAfterImage)', deleteStart);
 const auditStart = source.indexOf('writeAudit: function (event)', restoreStart);
 assert.ok(updateStart >= 0 && deleteStart > updateStart && restoreStart > deleteStart && auditStart > restoreStart);
 const update = source.slice(updateStart, deleteStart);
 const deletion = source.slice(deleteStart, restoreStart);
 const restore = source.slice(restoreStart, auditStart);
 assert.match(update, /const expectedAfterImage = Object\.assign\(\{\}, current, clean\)/);
 assert.match(update, /changeSetReconciliationSnapshotMatches_\(reread, expectedAfterImage\)/);
 assert.match(update, /writeError\.expectedAfterImage = expectedAfterImage/);
 assert.match(deletion, /changeSetReconciliationSnapshotMatches_\(current, expectedAfterImage\)/);
 assert.match(restore, /!expectedAfterImage/);
 assert.match(restore, /changeSetReconciliationSnapshotMatches_\(current, expectedAfterImage\)/);
 assert.match(source, /adapter\.restoreRecord\(operation\.domain, operation\.recordId, item\.before,[\s\S]*?operation\.action, expectedAfterImage\)/);
 assert.match(source, /adapter\.deleteRecord\(operation\.domain, operation\.recordId, changeSet\.changeSetId, expectedAfterImage\)/);
});

test('Change Set journal transitions use compare-and-set and never overwrite an uncertain initial write', () => {
 const writerStart = source.indexOf('writeJournal: function (journal, expectedCurrent)');
 const writerEnd = source.indexOf('createRecord: function', writerStart);
 assert.ok(writerStart >= 0 && writerEnd > writerStart);
 const writer = source.slice(writerStart, writerEnd);
 assert.match(writer, /changeSetReconciliationSnapshotMatches_\(existing, expectedCurrent\)/);
 assert.match(writer, /no expected before-image was supplied/);
 assert.match(writer, /invalidateTableCache_\(DB_CONFIG\.TABS\.CHANGE_SET_JOURNAL\)/);
 assert.match(writer, /changeSetReconciliationSnapshotMatches_\(verified\[0\], record\)/);
 assert.match(writer, /verified\.length !== 1/);
 const executorStart = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const executorEnd = source.indexOf('function changeSetReconciliationValueEqual_', executorStart);
 assert.ok(executorStart >= 0 && executorEnd > executorStart);
 const executor = source.slice(executorStart, executorEnd);
 assert.match(executor, /adapter\.writeJournal\(journal, prior\)/);
 assert.match(executor, /adapter\.writeJournal\(Object\.assign\(\{\}, journal, \{ Status: 'Committed'/);
 assert.match(executor, /adapter\.writeJournal\(rollbackJournal, journal\)/);
 assert.match(executor, /Initial Prepared journal write left an uncertain state/);
 assert.match(executor, /preparedJournalWriteSucceeded/);
});






test('Change Set audit append must pass a fresh exact readback before execution proceeds', () => {
 const start = source.indexOf('function createAppsScriptChangeSetAdapter_(');
 const end = source.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const adapterSource = source.slice(start, end);
 function harness(mode) {
  const rows = [];
  let reads = 0;
  const context = {
   DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
   writeAuditLog_: (_ctx, action, moduleName, recordId, _before, event) => {
    if (mode !== 'missing') {
     const persisted = mode === 'mismatch' ? { ...event, Actor_ID: 'other@example.com' } : event;
     rows.push({ Audit_ID: 'AUD-1', Action: action, Module_Name: moduleName, Record_ID: recordId,
      User_Email: 'actor@example.com', Updated_Value: JSON.stringify(persisted) });
     if (mode === 'duplicate') rows.push({ ...rows[0] });
    }
    return 'AUD-1';
   },
   invalidateTableCache_: () => true,
   getTableRecords_: () => { reads++; return rows; },
   changeSetCanonicalJson_: value => JSON.stringify(value)
  };
  const create = vm.runInNewContext('(' + adapterSource + ')', context);
  return { adapter: create('P-1', 'actor@example.com'), rows, reads: () => reads };
 }
 const event = { Action: 'CHANGE_SET_PREPARED', Project_ID: 'P-1', Change_Set_ID: 'CS-1',
  Change_Request_ID: 'CR-1', Actor_ID: 'actor@example.com', Before_Images_Hash: 'hash', Affected_Records_JSON: '[]' };
 const valid = harness('valid');
 assert.equal(valid.adapter.writeAudit(event), true);
 assert.equal(valid.reads(), 1, 'audit append must be followed by a fresh readback');
 const missing = harness('missing');
 assert.throws(() => missing.adapter.writeAudit(event), /readback is missing or ambiguous/);
 const mismatch = harness('mismatch');
 assert.throws(() => mismatch.adapter.writeAudit(event), /does not match the exact audit row metadata and event envelope/);
 const duplicate = harness('duplicate');
 assert.throws(() => duplicate.adapter.writeAudit(event), /readback is missing or ambiguous/);
});


test('Change Set journal write requires exact fresh after-image readback', () => {
 const start = source.indexOf('function createAppsScriptChangeSetAdapter_(');
 const end = source.indexOf('\nfunction ', start + 1);
 assert.ok(start >= 0 && end > start);
 const adapterSource = source.slice(start, end);
 const before = { Change_Set_ID: 'CS-1', Project_ID: 'P-1', Change_Request_ID: 'CR-1', Actor_ID: 'actor@example.com', Status: 'Prepared', Failure_Message: '' };
 const after = { ...before, Status: 'Committed' };
 function harness(mode) {
  const rows = [{ ...before }];
  const context = {
   DB_CONFIG: { TABS: { CHANGE_SET_JOURNAL: 'Change_Set_Journal' } },
   getTableRecords_: () => rows,
   changeSetReconciliationSnapshotMatches_: (actual, expected) => Boolean(actual && Object.keys(expected).every(key => String(actual[key] == null ? '' : actual[key]) === String(expected[key] == null ? '' : expected[key]))),
   updateRecordById_: (_tab, _field, _id, updates) => {
    if (mode === 'missing') return;
    Object.assign(rows[0], updates);
    if (mode === 'duplicate') rows.push({ ...rows[0] });
   },
   insertRecordWithProvidedId_: () => {},
   invalidateTableCache_: () => true
  };
  const factory = vm.runInNewContext('(' + adapterSource + ')', context);
  return { adapter: factory('P-1', 'actor@example.com'), rows };
 }
 const valid = harness('valid');
 assert.equal(valid.adapter.writeJournal(after, before), true);
 assert.equal(valid.rows.length, 1);
 assert.equal(valid.rows[0].Status, 'Committed');
 const missing = harness('missing');
 assert.throws(() => missing.adapter.writeJournal(after, before), /journal write readback is missing/);
 assert.equal(missing.rows[0].Status, 'Prepared');
 const duplicate = harness('duplicate');
 assert.throws(() => duplicate.adapter.writeJournal(after, before), /journal write readback is missing/);
 assert.equal(duplicate.rows.length, 2);
});


test('Change Set approval verification rejects foreign-project rows sharing the request ID', () => {
 const start = source.indexOf('function changeSetGetProjectApprovals_(');
 const end = source.indexOf('function changeSetAssertJournalSchema_(', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const context = {
  DB_CONFIG: { TABS: { CHANGE_APPROVALS: 'Change_Approvals' } },
  getTableRecords_: () => [
   { Change_Request_ID: 'CR-1', Project_ID: 'P-1', Stage_Key: 'PM', Stage_Order: 1, Assigned_To: 'pm@example.com', Status: 'Approved', Decision_By: 'pm@example.com' },
   { Change_Request_ID: 'CR-1', Project_ID: 'P-2', Stage_Key: 'QA', Stage_Order: 2, Assigned_To: 'qa@example.com', Status: 'Approved', Decision_By: 'qa@example.com' }
  ]
 };
 vm.runInNewContext(helper, context);
 assert.throws(() => context.changeSetGetProjectApprovals_('CR-1', 'P-1'), /foreign or inconsistent project owner/);
 context.getTableRecords_ = () => [
  { Change_Request_ID: 'CR-1', Project_ID: 'P-1', Stage_Key: 'PM', Stage_Order: 1, Assigned_To: 'pm@example.com', Status: 'Approved', Decision_By: 'pm@example.com' }
 ];
 assert.equal(context.changeSetGetProjectApprovals_('CR-1', 'P-1').length, 1);
 assert.throws(() => context.changeSetGetProjectApprovals_('CR-1', 'P-2'), /foreign or inconsistent project owner/);
});


test('Change Set reconciliation rejects before-images with mismatched record or project identity', () => {
 const start = source.indexOf('function changeSetReconciliationVerifyOperations_(');
 const end = source.indexOf('\nfunction apiReconcileChangeSetJournal(', start);
 assert.ok(start >= 0 && end > start);
 const helper = source.slice(start, end);
 const context = {
  changeSetDomainConfig_: () => ({ tab: 'Activities', id: 'Activity_ID', project: 'Project_ID' }),
  changeSetDomainRecord_: () => { throw new Error('record read should not occur for invalid before-image identity'); },
  changeSetReconciliationSnapshotMatches_: () => false,
  changeSetValidateDeleteSafety_: () => true,
  changeSetValidateProjectReferences_: () => true,
  changeSetReconciliationAuditExists_: () => true
 };
 vm.runInNewContext(helper, context);
 const journal = { Project_ID: 'P-1', Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1', Actor_ID: 'admin@example.com' };
 const make = before => [{ operation: {
  operationId: 'OP-1', domain: 'schedule', action: 'update', recordId: 'A-1',
  expectedRevision: 1, payload: { Activity_Name: 'After' }
 }, before }];
 assert.throws(() => context.changeSetReconciliationVerifyOperations_(journal,
  make({ Activity_ID: 'A-OTHER', Project_ID: 'P-1', Record_Revision: 1 }), 'CONFIRM_COMMITTED'),
  /before-image identity or project ownership is inconsistent/);
 assert.throws(() => context.changeSetReconciliationVerifyOperations_(journal,
  make({ Activity_ID: 'A-1', Project_ID: 'P-2', Record_Revision: 1 }), 'CONFIRM_COMMITTED'),
  /before-image identity or project ownership is inconsistent/);
});

test('Change Set deletes verify durable absence and compensate uncertain delete responses', () => {
 const factoryStart = source.indexOf('function createAppsScriptChangeSetAdapter_(');
 const factoryOpen = source.indexOf('{', factoryStart);
 let depth = 0, factoryEnd = -1;
 for (let i = factoryOpen; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') {
   depth--;
   if (depth === 0) { factoryEnd = i + 1; break; }
  }
 }
 assert.ok(factoryStart >= 0 && factoryEnd > factoryStart);
 const factory = source.slice(factoryStart, factoryEnd);
 function makeAdapter(mode) {
  const rows = [{ Risk_ID: 'R-1', Project_ID: 'P-1', Risk_Description: 'before' }];
  let invalidations = 0;
  const context = {
   DB_CONFIG: { TABS: { RISKS: 'Risks' } },
   changeSetDomainConfig_: () => ({ tab: 'Risks', id: 'Risk_ID', project: 'Project_ID' }),
   changeSetDomainRecord_: (_domain, id, project) => {
    const found = rows.filter(row => row.Risk_ID === id);
    if (found.length > 1) throw new Error('duplicate target');
    if (!found[0]) return null;
    if (found[0].Project_ID !== project) throw new Error('foreign owner');
    return { ...found[0] };
   },
   changeSetValidateDeleteSafety_: () => true,
   isTruthySheetFlag_: () => false,
   deleteRecordById_: (_tab, _field, id) => {
    if (mode === 'no-op') return;
    const index = rows.findIndex(row => row.Risk_ID === id);
    if (index >= 0) rows.splice(index, 1);
    if (mode === 'delete-then-throw') throw new Error('simulated lost delete response');
   },
   invalidateTableCache_: () => { invalidations++; },
   getTableRecords_: () => rows.map(row => ({ ...row })),
   insertRecordWithProvidedId_: (_tab, _field, _id, record) => { rows.push({ ...record }); },
   changeSetReconciliationSnapshotMatches_: (left, right) => JSON.stringify(left) === JSON.stringify(right)
  };
  vm.createContext(context);
  const create = vm.runInContext('(' + factory + ')', context);
  return { adapter: create('P-1', 'admin@example.com'), rows, invalidations: () => invalidations };
 }
 const successful = makeAdapter('success');
 successful.adapter.deleteRecord('risk', 'R-1');
 assert.equal(successful.rows.length, 0, 'successful delete must be confirmed absent by a fresh read');
 assert.ok(successful.invalidations() >= 1, 'delete readback must invalidate cached table data');

 const noOp = makeAdapter('no-op');
 assert.throws(() => noOp.adapter.deleteRecord('risk', 'R-1'), /readback did not confirm/);
 assert.equal(noOp.rows.length, 1, 'a no-op delete must not be reported as successful or erase the before-image');

 const uncertain = makeAdapter('delete-then-throw');
 assert.throws(() => uncertain.adapter.deleteRecord('risk', 'R-1'), /simulated lost delete response/);
 assert.equal(uncertain.rows.length, 1, 'a delete that persisted before its response failed must restore the exact before-image');
 assert.equal(uncertain.rows[0].Risk_Description, 'before');
 assert.ok(uncertain.invalidations() >= 1, 'uncertain delete recovery must invalidate before its fresh-state read');
});

test('Change Set audit append readback verifies top-level action, module, record and actor metadata', () => {
 const factoryStart = source.indexOf('function createAppsScriptChangeSetAdapter_(');
 const factoryOpen = source.indexOf('{', factoryStart);
 let depth = 0, factoryEnd = -1;
 for (let i = factoryOpen; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') {
   depth--;
   if (depth === 0) { factoryEnd = i + 1; break; }
  }
 }
 assert.ok(factoryStart >= 0 && factoryEnd > factoryStart);
 const factory = source.slice(factoryStart, factoryEnd);
 const event = {
  Action: 'CHANGE_SET_PREPARED', Project_ID: 'P-1', Actor_ID: 'admin@example.com',
  Change_Set_ID: 'CS-1', Change_Request_ID: 'CR-1', Before_Images_Hash: 'hash'
 };
 function invoke(overrides) {
  const rows = [];
  const context = {
   DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
   writeAuditLog_: (_ctx, action, moduleName, recordId, _before, payload) => {
    rows.push({
     Audit_ID: 'AUD-1', Action: action, Module_Name: moduleName, Record_ID: recordId,
     User_Email: 'admin@example.com', Updated_Value: JSON.stringify(payload),
     ...(overrides || {})
    });
    return 'AUD-1';
   },
   invalidateTableCache_: () => true,
   getTableRecords_: () => rows,
   changeSetCanonicalJson_: value => JSON.stringify(value)
  };
  vm.createContext(context);
  const create = vm.runInContext('(' + factory + ')', context);
  return create('P-1', 'admin@example.com').writeAudit(event);
 }
 assert.equal(invoke(null), true);
 for (const overrides of [
  { Action: 'CHANGE_SET_APPLY_ATTEMPT' },
  { Module_Name: 'Other_Module' },
  { Record_ID: 'OTHER-CS' },
  { User_Email: 'other@example.com' }
 ]) {
  assert.throws(() => invoke(overrides), /exact audit row metadata and event envelope/);
 }
});

test('a safely retried Administrator-confirmed Rolled_Back Change Set clears prior reconciliation metadata', () => {
 const start = source.indexOf('function executeApprovedChangeSetAppsScript_(');
 const open = source.indexOf('{', start);
 let depth = 0, end = -1;
 for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth++;
  if (source[i] === '}') {
   depth--;
   if (depth === 0) { end = i + 1; break; }
  }
 }
 assert.ok(start >= 0 && end > start);
 const prior = {
  Change_Set_ID: 'CS-1', Project_ID: 'P-1', Change_Request_ID: 'CR-1',
  Actor_ID: 'admin@example.com', Status: 'Rolled_Back',
  Request_Fingerprint: 'fingerprint-1', Created_At: '2026-12-06T08:00:00.000Z',
  Failure_Message: 'Administrator-confirmed rollback',
  Rollback_Errors_JSON: '[]', Reconciliation_Outcome: 'CONFIRM_ROLLED_BACK',
  Reconciliation_Evidence_Hash: 'old-evidence-hash',
  Reconciliation_Previous_Status: 'Rollback_Failed',
  Reconciled_By: 'admin@example.com', Reconciled_At: '2026-12-07T10:00:00.000Z'
 };
 let journalState = { ...prior };
 let record = { Project_ID: 'P-1', Record_Revision: 1, Risk_Description: 'Before' };
 const execute = vm.runInNewContext('(' + source.slice(start, end) + ')', {
  changeSetFingerprint_: () => 'fingerprint-1',
  assertNoUnappliedApprovedChangeRequest_: () => true,
  getApprovedProjectBaselines_: () => [{ Baseline_ID: 'B-1' }, { Baseline_ID: 'B-2' }],
  getNowTimestamp_: () => '2026-12-07T12:00:00.000Z'
 });
 const adapter = {
  withLock: callback => callback(),
  getTransactionsForRequest: () => [prior],
  getTransaction: () => journalState,
  getChangeRequest: () => ({
   Project_ID: 'P-1', Status: 'Approved',
   Source_Baseline_ID: 'B-1', Source_Baseline_Revision: 1,
   Approved_Baseline_ID: 'B-2', Approved_Baseline_Revision: 2
  }),
  getApprovalSummary: () => ({ complete: true, rejected: false }),
  getBaseline: id => ({ Baseline_ID: id, Status: 'Approved', Revision_Number: id === 'B-1' ? 1 : 2 }),
  readRecord: () => ({ ...record }),
  writeJournal: (value, expectedCurrent) => {
   assert.equal(JSON.stringify(journalState), JSON.stringify(expectedCurrent));
   if (value.Status === 'Prepared') {
    for (const field of ['Reconciliation_Outcome','Reconciliation_Evidence_Hash','Reconciliation_Previous_Status','Reconciled_By','Reconciled_At']) {
     assert.equal(value[field], '', field + ' must be cleared before a new Prepared attempt');
    }
   }
   journalState = { ...value };
  },
  updateRecord: (_domain, _id, payload) => {
   record = { ...record, ...payload };
   return { ...record };
  },
  restoreRecord: () => { throw new Error('unexpected rollback'); },
  deleteRecord: () => { throw new Error('unexpected delete'); },
  createRecord: () => { throw new Error('unexpected create'); },
  writeAudit: () => true
 };
 const result = execute({
  changeSetId: 'CS-1', projectId: 'P-1', changeRequestId: 'CR-1',
  sourceBaselineId: 'B-1', sourceBaselineRevision: 1,
  targetBaselineId: 'B-2', targetBaselineRevision: 2,
  operations: [{ operationId: 'OP-1', domain: 'risk', action: 'update',
   recordId: 'R-1', expectedRevision: 1, payload: { Risk_Description: 'After' } }]
 }, 'admin@example.com', adapter);
 assert.equal(result.success, true);
 assert.equal(journalState.Status, 'Committed');
 assert.equal(journalState.Created_At, '2026-12-06T08:00:00.000Z',
  'a retry must preserve the journal entry original creation timestamp');
 for (const field of ['Reconciliation_Outcome','Reconciliation_Evidence_Hash','Reconciliation_Previous_Status','Reconciled_By','Reconciled_At']) {
  assert.equal(journalState[field], '');
 }
});
