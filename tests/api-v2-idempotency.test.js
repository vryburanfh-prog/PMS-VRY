'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const securitySource = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const helperStart = securitySource.indexOf('const PMS_IDEMPOTENT_MUTATION_ENDPOINTS_');
const helperEnd = securitySource.indexOf('function apiDispatchV2(', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'Phase 4 idempotency helpers must exist');
const helperSource = securitySource.slice(helperStart, helperEnd);

function createHarness(options) {
  options = options || {};
  const headers = ['Request_ID','Scope_Key','Endpoint','Actor_ID','Project_ID','Idempotency_Key',
    'Payload_Fingerprint','Status','Response_JSON','Created_At','Updated_At','Expires_At','Failure_Message'];
  const rows = [headers];
  let calls = 0, lockedDuringMutation = false, shouldThrow = Boolean(options.throwMutation);
  const sheet = {
    getLastColumn: () => headers.length,
    getRange: (row, col, count) => ({ getValues: () => [headers] }),
    getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
    deleteRow: rowNumber => rows.splice(rowNumber - 1, 1)
  };
  const context = {
    DB_CONFIG: { TABS: { API_REQUEST_LEDGER: 'API_Request_Ledger' } },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF-8' },
      formatDate: (date) => date.toISOString().replace(/\.000Z$/, 'Z'),
      computeDigest: (_algorithm, value) => Array.from(crypto.createHash('sha256').update(String(value)).digest()),
      base64EncodeWebSafe: bytes => Buffer.from(bytes).toString('base64').replace(/\+/g,'-').replace(/\//g,'_'),
      getUuid: () => 'REQ-' + (rows.length + 1)
    },
    Session: { getScriptTimeZone: () => 'UTC' },
    LockService: { getScriptLock: () => ({
      waitLock: () => { context.locked = true; },
      releaseLock: () => { context.locked = false; }
    }) },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    getCurrentUserContext_: () => ({ authenticated: true, email: 'pm@example.test', user: { userId: 'USER-1' } }),
    apiDispatch: () => {
      calls++;
      lockedDuringMutation = context.locked === true;
      if (shouldThrow) throw new Error('simulated write interruption');
      return { success: true, recordId: 'REC-1' };
    },
    validateApiV2Response_: () => true,
    insertRecord_: (_tab, record) => rows.push(headers.map(h => record[h] === undefined ? '' : record[h])),
    updateRecordById_: (_tab, idField, id, patch) => {
      const ix = headers.indexOf(idField), row = rows.find(r => String(r[ix]) === String(id));
      if (!row) throw new Error('missing ledger row');
      Object.keys(patch).forEach(k => { row[headers.indexOf(k)] = patch[k]; });
    },
    findRecordRowById_: (_tab, idField, id) => {
      const ix = headers.indexOf(idField), row = rows.find(r => String(r[ix]) === String(id));
      if (!row) return null;
      return Object.fromEntries(headers.map((h, i) => [h, row[i]]));
    },
    locked: false
  };
  vm.createContext(context);
  vm.runInContext(helperSource, context);
  return { context, rows, headers, get calls(){return calls;}, get lockedDuringMutation(){return lockedDuringMutation;}, set throwMutation(v){shouldThrow=v;} };
}

const endpoint = 'apiSaveMainWbs';
const key = 'intent-2026-12-05-save-0001';

test('same actor, endpoint, project and key replays the stored response without a second mutation', () => {
  const h = createHarness();
  const args = [{ Project_ID: 'P-1', Module_Name: 'Civil' }];
  const first = h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  const second = h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  assert.deepEqual(JSON.parse(JSON.stringify(first)), JSON.parse(JSON.stringify(second)));
  assert.equal(h.calls, 1);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'COMPLETED');
});

test('same key with a different payload is rejected before executing another mutation', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1', Module_Name: 'Civil' }], 'token', key);
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1', Module_Name: 'Electrical' }], 'token', key), /IDEMPOTENCY_CONFLICT/);
  assert.equal(h.calls, 1);
});

test('an interrupted mutation is marked indeterminate and is never replayed automatically', () => {
  const h = createHarness({ throwMutation: true });
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /simulated write interruption/);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
  h.throwMutation = false;
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_IN_PROGRESS/);
  assert.equal(h.calls, 1);
});

test('the mutation executes while the shared script lock is held', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  assert.equal(h.lockedDuringMutation, true);
});

test('idempotency key validation fails closed and requires caller-supplied intent keys', () => {
  const h = createHarness();
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', 'short'), /Idempotency-Key/);
  assert.equal(h.calls, 0);
});

test('ledger entries receive the documented 90-day retention expiry', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  const created = new Date(h.rows[1][h.headers.indexOf('Created_At')]).getTime();
  const expires = new Date(h.rows[1][h.headers.indexOf('Expires_At')]).getTime();
  assert.equal(expires - created, 90 * 86400000);
});

test('project-first mutation contracts are scoped to their first Project_ID argument', () => {
  const h = createHarness();
  const scope = h.context.idempotencyProjectScope_('apiSaveProgressLog', ['P-9', { note: 'weekly update' }]);
  assert.equal(scope, 'P-9');
});


test('all explicit project-first mutation contracts retain their project scope', () => {
  const h = createHarness();
  const endpoints = [
    'apiUpdateProject', 'apiArchiveProject', 'apiSaveExecutionDependency',
    'apiAssignProjectCalendar', 'apiCreateProjectBaseline',
    'apiSaveProjectControlRecord', 'apiDeleteProjectControlRecord',
    'apiSaveProgressLog', 'apiReviewProgressLog', 'apiSaveWeeklyReport',
    'apiRecalculateWeightedProgress', 'apiDeleteWeeklyReport',
    'apiSaveTeamWorkloadAssignment', 'apiDeleteTeamWorkloadAssignment',
    'apiSaveProcurementItem', 'apiDeleteProcurementItem',
    'apiSaveFinancialItem', 'apiDeleteFinancialItem'
  ];
  endpoints.forEach(endpoint => {
    assert.equal(h.context.idempotencyProjectScope_(endpoint, ['P-9', { note: 'mutation' }]), 'P-9', endpoint);
  });
});

test('project context supplied as the second PMO mutation argument is retained', () => {
  const h = createHarness();
  ['apiSaveDigestTriggerConfig', 'apiUpsertEscalationItem', 'apiCapturePmoSnapshot'].forEach(endpoint => {
    assert.equal(h.context.idempotencyProjectScope_(endpoint, [{ title: 'change' }, 'P-7']), 'P-7', endpoint);
  });
});


test('payload project ownership takes precedence over a fallback active project argument', () => {
  const h = createHarness();
  assert.equal(h.context.idempotencyProjectScope_('apiUpsertEscalationItem',
    [{ Project_ID: 'P-PAYLOAD' }, 'P-ACTIVE']), 'P-PAYLOAD');
  assert.equal(h.context.idempotencyProjectScope_('apiCapturePmoSnapshot',
    [{ Project_ID: 'P-PAYLOAD' }, 'P-ACTIVE']), 'P-PAYLOAD');
  assert.equal(h.context.idempotencyProjectScope_('apiSaveDigestTriggerConfig',
    [{ projectId: 'P-TARGET' }, 'P-ACTIVE']), 'P-TARGET');
});


test('completed keys may be reused only after their 90-day expiry and reuse the ledger row', () => {
  const h = createHarness();
  const args = [{ Project_ID: 'P-1', Module_Name: 'Civil' }];
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  const beforeCount = h.rows.length;
  h.rows[1][h.headers.indexOf('Expires_At')] = '2020-01-01T00:00:00Z';
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  assert.equal(h.calls, 2);
  assert.equal(h.rows.length, beforeCount);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'COMPLETED');
});

test('client RPC exposes an explicit per-intent key without changing legacy calls', () => {
  for (const file of ['index.html', 'Presentation.html']) {
    const client = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.match(client, /withIdempotencyKey/);
    assert.match(client, /\.apiDispatchV2\(prop, args, token, '', idempotencyKey\)/);
    assert.match(client, /pendingIdempotencyKey = ''/);
    assert.match(client, /function pmsIdempotencyIntent_\(endpoint, intentId\)/);
    assert.match(client, /const projectScope = typeof APP_STATE !== 'undefined'/);
    assert.match(client, /function pmsIdempotencyStorageGet_\(key\)/);
    assert.match(client, /window\.localStorage\.getItem\(key\)/);
    assert.match(client, /window\.localStorage\.removeItem\(key\)/);
    assert.match(client, /withIdempotencyKey\(idempotencyIntent\)/);
    assert.match(client, /apiSaveMainWbs\(payload\)/);
  }
});

test('only the explicit mutation allowlist is eligible; authentication and read APIs are excluded', () => {
  const h = createHarness();
  assert.equal(vm.runInContext('PMS_IDEMPOTENT_MUTATION_ENDPOINTS_', h.context).includes('apiSaveMainWbs'), true);
  assert.equal(vm.runInContext('PMS_IDEMPOTENT_MUTATION_ENDPOINTS_', h.context).includes('apiLoginWithPassword'), false);
  assert.equal(vm.runInContext('PMS_IDEMPOTENT_MUTATION_ENDPOINTS_', h.context).includes('apiGetProjectOverviewData'), false);
  assert.equal(vm.runInContext('PMS_IDEMPOTENT_MUTATION_ENDPOINTS_', h.context).includes('apiAdminResetPassword'), false);
});


test('ledger-only migration is additive and does not invoke Drive backup or destructive reset', () => {
  const start = databaseSource.indexOf('function runPMPhase4IdempotencyMigration_()');
  const end = databaseSource.indexOf('\nfunction runPMSecurityMigration_()', start);
  assert.ok(start >= 0 && end > start);
  const migration = databaseSource.slice(start, end);
  assert.match(databaseSource.slice(0, 1800), /API_REQUEST_LEDGER:\s*'API_Request_Ledger'/);
  assert.match(migration, /insertSheet\(name\)/);
  assert.match(migration, /setValues\(\[headers\]\)/);
  assert.match(migration, /No changes were made/);
  assert.doesNotMatch(migration, /DriveApp|deleteSheet|clear\(|apiStartFreshDatabase/);
  assert.doesNotMatch(migration, /setActiveSpreadsheet|openById/);
});

test('ledger migration defines the exact ordered headers required by the V2 gateway', () => {
  const migrationStart = databaseSource.indexOf('function runPMPhase4IdempotencyMigration_()');
  const migrationEnd = databaseSource.indexOf('\nfunction runPMSecurityMigration_()', migrationStart);
  const migration = databaseSource.slice(migrationStart, migrationEnd);
  const expected = ['Request_ID','Scope_Key','Endpoint','Actor_ID','Project_ID','Idempotency_Key',
    'Payload_Fingerprint','Status','Response_JSON','Created_At','Updated_At','Expires_At','Failure_Message'];
  expected.forEach((header, index) => {
    const position = migration.indexOf("'" + header + "'");
    assert.ok(position >= 0, 'missing ledger header ' + header);
    if (index > 0) assert.ok(position > migration.indexOf("'" + expected[index - 1] + "'"));
  });
});


test('duplicate scope rows in the durable ledger fail closed before mutation', () => {
  const h = createHarness();
  const args = [{ Project_ID: 'P-1' }];
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  h.rows.push(h.rows[1].slice());
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key),
    /IDEMPOTENCY_LEDGER_INTEGRITY/);
  assert.equal(h.calls, 1);
});


test('duplicate Request_ID values anywhere in the ledger fail closed before mutation', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  const duplicate = h.rows[1].slice();
  duplicate[h.headers.indexOf('Scope_Key')] = 'unrelated-scope-key';
  h.rows.push(duplicate);
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-2' }], 'token', 'intent-2026-12-07-save-0002'),
    /duplicate Request_ID/);
  assert.equal(h.calls, 1);
});

test('duplicate Scope_Key values in another project scope fail closed before mutation', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  const duplicate = h.rows[1].slice();
  duplicate[h.headers.indexOf('Request_ID')] = 'REQ-UNIQUE-2';
  h.rows.push(duplicate);
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-2' }], 'token', 'intent-2026-12-07-save-0003'),
    /duplicate Scope_Key/);
  assert.equal(h.calls, 1);
});

test('different project scopes do not collide when the same actor reuses a key', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-2' }], 'token', key);
  assert.equal(h.calls, 2);
  assert.equal(h.rows.length, 3);
});

test('ledger reservation failure prevents the business mutation from running', () => {
  const h = createHarness();
  h.context.insertRecord_ = () => { throw new Error('ledger unavailable'); };
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /ledger unavailable/);
  assert.equal(h.calls, 0);
});

test('an unresolved in-progress ledger record is not dispatched a second time', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  h.rows[1][h.headers.indexOf('Status')] = 'IN_PROGRESS';
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_IN_PROGRESS/);
  assert.equal(h.calls, 1);
});


test('every eligible mutation call in both PMO clients explicitly supplies a stable intent key', () => {
  const allowStart = securitySource.indexOf('const PMS_IDEMPOTENT_MUTATION_ENDPOINTS_');
  const allowEnd = securitySource.indexOf('const PMS_IDEMPOTENCY_RETENTION_DAYS_', allowStart);
  const eligible = [...securitySource.slice(allowStart, allowEnd).matchAll(/'([^']+)'/g)].map(match => match[1]);
  for (const file of ['index.html', 'Presentation.html']) {
    const client = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    for (const endpoint of eligible) {
      let offset = 0;
      while ((offset = client.indexOf('.' + endpoint + '(', offset)) >= 0) {
        const callContext = client.slice(Math.max(0, offset - 1000), offset);
        const keyCall = callContext.lastIndexOf("pmsIdempotencyIntent_('" + endpoint + "'");
        assert.ok(keyCall >= 0, file + ': ' + endpoint + ' call has no endpoint-specific key factory');
        if (endpoint === 'apiSaveMainWbs') {
          assert.ok(callContext.includes('.withIdempotencyKey(idempotencyIntent)'));
        } else {
          assert.ok(callContext.slice(Math.max(0, keyCall - 120), keyCall).includes('withIdempotencyKey'),
            file + ': ' + endpoint + ' call does not pass its key to the V2 proxy');
        }
        offset += endpoint.length + 2;
      }
    }
  }
});


test('baseline creation returns a compact replay-safe response without its full snapshot JSON', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateProjectBaseline(');
  assert.ok(start >= 0);
  const body = code.slice(start, start + 10000);
  assert.match(body, /const responseBaseline = Object\.assign\(\{\}, record\)/);
  assert.match(body, /delete responseBaseline\.Snapshot_JSON/);
  assert.match(body, /snapshotCaptured: true/);
});


test('every allowlisted endpoint is present and safe to invoke under the gateway ScriptLock', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const governance = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
  const evm = fs.readFileSync(path.join(__dirname, '..', 'EVM.gs'), 'utf8');
  const allowlist = vm.runInContext('PMS_IDEMPOTENT_MUTATION_ENDPOINTS_', createHarness().context);
  for (const endpoint of allowlist) {
    const source = [code, governance, evm].find(text => text.includes('function ' + endpoint + '('));
    assert.ok(source, 'missing source for allowlisted endpoint ' + endpoint);
    const start = source.indexOf('function ' + endpoint + '(');
    const end = source.indexOf('\nfunction ', start + 10);
    const body = source.slice(start, end > start ? end : start + 6000);
    if (body.includes('waitLock')) {
      assert.match(body, /hasLock\(\)/, endpoint + ' must recognize a gateway-owned ScriptLock');
      assert.match(body, /if\s*\(\s*owns[A-Za-z]*Lock\s*\)\s*[A-Za-z]*lock\.releaseLock\(\)/i,
        endpoint + ' must release only a lock it acquired');
    }
  }
});


test('retention cleanup deletes only expired completed rows in bounded batches', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  h.rows[1][h.headers.indexOf('Expires_At')] = '2020-01-01T00:00:00.000Z';
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-2' }], 'token', 'intent-2026-12-05-save-0002');
  assert.equal(h.rows.length, 2);
  assert.equal(h.rows[1][h.headers.indexOf('Project_ID')], 'P-2');
});

test('retention cleanup never deletes expired INDETERMINATE records', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  h.rows[1][h.headers.indexOf('Expires_At')] = '2020-01-01T00:00:00.000Z';
  h.rows[1][h.headers.indexOf('Status')] = 'INDETERMINATE';
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-2' }], 'token', 'intent-2026-12-05-save-0002');
  assert.equal(h.rows.length, 3);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
});



test('ledger reservation must be read back before the business mutation can execute', () => {
  const h = createHarness();
  h.context.insertRecord_ = () => {};
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_RESERVATION_UNVERIFIED/);
  assert.equal(h.calls, 0, 'business mutation must not run without a verified IN_PROGRESS reservation');
  assert.equal(h.rows.length, 1, 'a missing reservation is not silently recreated by the gateway');
});

test('completion no-op is converted to verified INDETERMINATE state and blocks replay', () => {
  const h = createHarness();
  const originalUpdate = h.context.updateRecordById_;
  h.context.updateRecordById_ = function (tab, idField, id, patch) {
    if (patch.Status === 'COMPLETED') return;
    return originalUpdate(tab, idField, id, patch);
  };
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_INDETERMINATE/);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
  assert.equal(h.rows[1][h.headers.indexOf('Response_JSON')], '');
  assert.equal(h.calls, 1);
  h.context.updateRecordById_ = originalUpdate;
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_IN_PROGRESS/);
  assert.equal(h.calls, 1);
});

test('completion write that throws after persisting exact after-image is treated as durable success', () => {
  const h = createHarness();
  const originalUpdate = h.context.updateRecordById_;
  h.context.updateRecordById_ = function (tab, idField, id, patch) {
    originalUpdate(tab, idField, id, patch);
    if (patch.Status === 'COMPLETED') throw new Error('completion call threw after persistence');
  };
  const result = h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { success: true, recordId: 'REC-1' });
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'COMPLETED');
  assert.equal(h.calls, 1);
});

test('mismatched completed ledger after-image is invalidated to prevent unsafe replay', () => {
  const h = createHarness();
  const originalUpdate = h.context.updateRecordById_;
  h.context.updateRecordById_ = function (tab, idField, id, patch) {
    if (patch.Status === 'COMPLETED') {
      return originalUpdate(tab, idField, id, Object.assign({}, patch, { Response_JSON: '{"success":false}' }));
    }
    return originalUpdate(tab, idField, id, patch);
  };
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_INDETERMINATE/);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
  assert.equal(h.rows[1][h.headers.indexOf('Response_JSON')], '');
  assert.equal(h.calls, 1);
});

test('completion persistence failure is converted to INDETERMINATE and blocks replay', () => {
  const h = createHarness();
  const originalUpdate = h.context.updateRecordById_;
  h.context.updateRecordById_ = function (tab, idField, id, patch) {
    if (patch.Status === 'COMPLETED') throw new Error('completion write failed');
    return originalUpdate(tab, idField, id, patch);
  };
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_INDETERMINATE/);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
  h.context.updateRecordById_ = originalUpdate;
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_IN_PROGRESS/);
  assert.equal(h.calls, 1);
});

test('script-lock acquisition timeout prevents reservation and business mutation', () => {
  const h = createHarness();
  h.context.LockService.getScriptLock = () => ({
    waitLock: () => { throw new Error('lock timeout'); },
    releaseLock: () => { throw new Error('must not release unacquired lock'); }
  });
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /lock timeout/);
  assert.equal(h.rows.length, 1);
  assert.equal(h.calls, 0);
});


test('oversize replay response becomes INDETERMINATE rather than silently rerunning the mutation', () => {
  const h = createHarness();
  let calls = 0;
  h.context.apiDispatch = () => { calls++; return { success: true, detail: 'x'.repeat(41000) }; };
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_RESPONSE_TOO_LARGE/);
  assert.equal(h.rows[1][h.headers.indexOf('Status')], 'INDETERMINATE');
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /IDEMPOTENCY_IN_PROGRESS/);
  assert.equal(calls, 1);
});


test('ledger schema mismatch fails closed before any business mutation', () => {
  const h = createHarness();
  h.headers[0] = 'Wrong_Request_ID';
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint,
    [{ Project_ID: 'P-1' }], 'token', key), /schema mismatch/);
  assert.equal(h.calls, 0);
});

test('the same endpoint key is isolated by authenticated actor', () => {
  const h = createHarness();
  const args = [{ Project_ID: 'P-1' }];
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  h.context.getCurrentUserContext_ = () => ({ authenticated: true, email: 'other@example.test', user: { userId: 'USER-2' } });
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  assert.equal(h.calls, 2);
  assert.equal(h.rows.length, 3);
});

test('expired completed cleanup is bounded to twenty rows per request', () => {
  const h = createHarness();
  for (let i = 0; i < 22; i++) {
    h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-' + i }], 'token',
      'intent-2026-12-05-cleanup-' + String(i).padStart(3, '0'));
  }
  for (let r = 1; r < h.rows.length; r++) {
    h.rows[r][h.headers.indexOf('Expires_At')] = '2020-01-01T00:00:00.000Z';
  }
  const before = h.rows.length;
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-NEW' }], 'token',
    'intent-2026-12-05-cleanup-new');
  assert.equal(before, 23);
  assert.equal(h.rows.length, 4);
});


test('database reset invalidates completed responses but preserves unresolved ledger states', () => {
  const h = createHarness();
  h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  const row = fields => h.headers.map(header => fields[header] === undefined ? '' : fields[header]);
  h.rows.push(row({ Request_ID: 'REQ-IN-PROGRESS', Status: 'IN_PROGRESS', Scope_Key: 'scope-in-progress' }));
  h.rows.push(row({ Request_ID: 'REQ-INDETERMINATE', Status: 'INDETERMINATE', Scope_Key: 'scope-indeterminate' }));
  const invalidated = h.context.invalidateCompletedIdempotencyReplays_('Start Fresh invalidated old success responses.', '2026-12-06T00:00:00.000Z');
  const statusIndex = h.headers.indexOf('Status');
  const responseIndex = h.headers.indexOf('Response_JSON');
  const failureIndex = h.headers.indexOf('Failure_Message');
  assert.equal(invalidated, 1);
  assert.equal(h.rows[1][statusIndex], 'RESET_INVALIDATED');
  assert.equal(h.rows[1][responseIndex], '');
  assert.match(h.rows[1][failureIndex], /Start Fresh/);
  assert.equal(h.rows[2][statusIndex], 'IN_PROGRESS');
  assert.equal(h.rows[3][statusIndex], 'INDETERMINATE');

  const duplicate = createHarness();
  duplicate.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
  duplicate.rows.push(duplicate.rows[1].slice());
  assert.throws(() => duplicate.context.invalidateCompletedIdempotencyReplays_('reset', '2026-12-06T00:00:00.000Z'), /duplicate Request_ID/);
  assert.equal(duplicate.rows[1][statusIndex], 'COMPLETED', 'ledger identity preflight must finish before the first update');
});

test('reset-invalidated idempotency keys block stale replay until their original retention expires', () => {
  const h = createHarness();
  const args = [{ Project_ID: 'P-1', Module_Name: 'Civil' }];
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  const statusIndex = h.headers.indexOf('Status');
  const responseIndex = h.headers.indexOf('Response_JSON');
  const expiryIndex = h.headers.indexOf('Expires_At');
  h.rows[1][statusIndex] = 'RESET_INVALIDATED';
  h.rows[1][responseIndex] = '';
  assert.throws(() => h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key), /IDEMPOTENCY_RESET_INVALIDATED/);
  assert.equal(h.calls, 1, 'stale successful mutation must not be replayed');
  h.rows[1][expiryIndex] = '2020-01-01T00:00:00Z';
  h.context.dispatchIdempotentMutationV2_(endpoint, args, 'token', key);
  assert.equal(h.calls, 2, 'the key may be reused after the original 90-day retention window');
  assert.equal(h.rows[1][statusIndex], 'COMPLETED');
});

test('database reset/import invalidation rejects missing identities and duplicate scopes across every ledger state', () => {
  function completedLedger() {
    const h = createHarness();
    h.context.dispatchIdempotentMutationV2_(endpoint, [{ Project_ID: 'P-1' }], 'token', key);
    return h;
  }
  const statusIndex = h => h.headers.indexOf('Status');

  const duplicateScope = completedLedger();
  const row = fields => duplicateScope.headers.map(header =>
    fields[header] === undefined ? '' : fields[header]);
  duplicateScope.rows.push(row({
    Request_ID: 'REQ-OTHER-PROJECT',
    Scope_Key: duplicateScope.rows[1][duplicateScope.headers.indexOf('Scope_Key')],
    Status: 'IN_PROGRESS'
  }));
  assert.throws(() => duplicateScope.context.invalidateCompletedIdempotencyReplays_('reset', '2026-12-08T00:00:00.000Z'),
    /duplicate Scope_Key/);
  assert.equal(duplicateScope.rows[1][statusIndex(duplicateScope)], 'COMPLETED',
    'the full ledger identity preflight must finish before invalidating any completed response');

  const missingRequest = completedLedger();
  missingRequest.rows.push(missingRequest.headers.map(header =>
    header === 'Scope_Key' ? 'scope-without-request-id' :
      header === 'Status' ? 'IN_PROGRESS' : ''));
  assert.throws(() => missingRequest.context.invalidateCompletedIdempotencyReplays_('reset', '2026-12-08T00:00:00.000Z'),
    /row without Request_ID/);
  assert.equal(missingRequest.rows[1][statusIndex(missingRequest)], 'COMPLETED');

  const missingScope = completedLedger();
  missingScope.rows.push(missingScope.headers.map(header =>
    header === 'Request_ID' ? 'REQ-WITHOUT-SCOPE' :
      header === 'Status' ? 'IN_PROGRESS' : ''));
  assert.throws(() => missingScope.context.invalidateCompletedIdempotencyReplays_('reset', '2026-12-08T00:00:00.000Z'),
    /row without Scope_Key/);
  assert.equal(missingScope.rows[1][statusIndex(missingScope)], 'COMPLETED');
});
