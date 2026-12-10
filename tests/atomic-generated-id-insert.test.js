const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const start = source.indexOf('function insertRecordWithGeneratedId_(');
const end = source.indexOf('\nfunction ', start + 1);
assert.notEqual(start, -1, 'atomic generated-ID insert helper must exist');
const helperSource = source.slice(start, end === -1 ? source.length : end);

function harness(existingIds, failWrite, persistThenThrow, mutateThenThrow) {
  const headers = ['Name', 'Project_ID', 'Baseline_ID', 'Remarks'];
  const rows = [headers, ...existingIds.map(id => ['existing', 'P-1', id, ''])];
  const events = [];
  const sheet = {
    getLastColumn: () => headers.length,
    getLastRow: () => rows.length,
    deleteRow(rowNumber) { events.push('deleteRow:' + rowNumber); rows.splice(rowNumber - 1, 1); },
    getRange(row, col, numRows, numCols) {
      events.push('read:' + row + ':' + col);
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)];
          return rows.slice(row - 1, row - 1 + numRows).map(r => r.slice(col - 1, col - 1 + numCols));
        },
        setValues(values) {
          events.push('write');
          if (failWrite) throw new Error('mock write failure');
          rows.push(values[0].slice());
          if (mutateThenThrow) { rows[rows.length - 1][0] = 'external edit'; throw new Error('mock append persisted then changed before transport failure'); }
          if (persistThenThrow) throw new Error('mock append persisted before transport failure');
        }
      };
    }
  };
  let lockHeld = false;
  const lock = {
    hasLock: () => lockHeld,
    waitLock: ms => { events.push('lock:' + ms); lockHeld = true; },
    releaseLock: () => { events.push('unlock'); lockHeld = false; }
  };
  const sandbox = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: tab => events.push('invalidate:' + tab),
    String, Math, RegExp, Set, Error
  };
  const fn = vm.runInNewContext('(' + helperSource + ')', sandbox);
  return { fn, rows, events, setLockHeld: value => { lockHeld = Boolean(value); } };
}

test('generated-ID callback runs after ID assignment and before row mapping', () => {
  const h = harness([], false);
  const record = { Name: 'Main WBS', Project_ID: 'P-1', Remarks: '' };
  const id = h.fn('Project_Baselines', 'Baseline_ID', 'MWBS', 3, record, null, (row, generatedId) => {
    assert.equal(row.Baseline_ID, generatedId);
    row.Remarks = generatedId;
  });
  assert.equal(id, 'MWBS-001');
  assert.equal(record.Remarks, 'MWBS-001');
  assert.deepEqual(Array.from(h.rows.at(-1)), ['Main WBS', 'P-1', 'MWBS-001', 'MWBS-001']);
});

test('generated ID and row insertion are performed under one lock; header mapping and collision retry work', () => {
  const h = harness(['BL-001', 'BL-002'], false);
  const record = { Name: 'Baseline', Project_ID: 'P-1', Remarks: 'test' };
  const id = h.fn('Project_Baselines', 'Baseline_ID', 'BL', 3, record);
  assert.equal(id, 'BL-003');
  assert.equal(record.Baseline_ID, id);
  assert.deepEqual(Array.from(h.rows.at(-1)), ['Baseline', 'P-1', 'BL-003', 'test']);
  const lockAt = h.events.indexOf('lock:10000');
  const readAt = h.events.findIndex(e => e.startsWith('read:'));
  const writeAt = h.events.indexOf('write');
  const unlockAt = h.events.indexOf('unlock');
  const invalidateAt = h.events.indexOf('invalidate:Project_Baselines');
  assert.ok(lockAt >= 0 && lockAt < readAt && readAt < writeAt && writeAt < unlockAt);
  assert.ok(writeAt < invalidateAt && invalidateAt < unlockAt);
});

test('lock is released when insertion fails', () => {
  const h = harness([], true);
  assert.throws(() => h.fn('Project_Baselines', 'Baseline_ID', 'BL', 3, { Project_ID: 'P-1' }), /mock write failure/);
  assert.ok(h.events.includes('unlock'));
  assert.ok(h.events.includes('invalidate:Project_Baselines'), 'cache must be invalidated after an attempted write even when it throws');
});


test('generated-ID insert removes a row when append persists and then throws', () => {
  const h = harness([], false, true);
  const record = { Name: 'Persist-then-throw', Project_ID: 'P-1' };
  assert.throws(() => h.fn('Project_Baselines', 'Baseline_ID', 'BL', 3, record),
    /mock append persisted before transport failure/);
  assert.equal(record.Baseline_ID, 'BL-001');
  assert.equal(h.rows.length, 1, 'the partially appended data row must be removed');
  assert.ok(h.events.includes('deleteRow:2'), 'compensation must delete the unique generated-ID row');
  assert.ok(h.events.includes('invalidate:Project_Baselines'));
  assert.ok(h.events.includes('unlock'));
});

test('helper rejects a missing ID column before attempting a write and releases lock', () => {
  const h = harness([], false);
  assert.throws(() => h.fn('Project_Baselines', 'Missing_ID', 'BL', 3, {}), /Column "Missing_ID" not found/);
  assert.ok(h.events.includes('unlock'));
  assert.ok(!h.events.includes('write'));
});


test('user creation uses atomic generated-ID insert rather than split ID generation and append', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateUser(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.USERS, 'User_ID', 'USR', 3, newUser, function(recordObj, headers, rows)"));
  assert.doesNotMatch(fn, /generateNextId_\(DB_CONFIG\.TABS\.USERS/);
});


test('weekly report create path uses atomic ID allocation while update path remains unchanged', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveWeeklyReport(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', record, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.WEEKLY_REPORTS"));
  assert.ok(fn.includes("'WKR', 4, ctx, 'CREATE_WEEKLY_REPORT', 'UPDATE_WEEKLY_REPORT'"));
});

test('team workload create path uses atomic ID allocation and preserves update path', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveTeamWorkloadAssignment(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID', record, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.TEAM_WORKLOAD"));
  assert.ok(fn.includes("'WASG', 4, ctx, 'CREATE_TEAM_WORKLOAD', 'UPDATE_TEAM_WORKLOAD'"));
});


test('procurement create path uses atomic ID insert while edit path stays intact', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveProcurementItem(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(procTab, 'Procurement_ID', record, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(procTab"));
  assert.ok(fn.includes("'PRC', 4, ctx, 'CREATE_PROCUREMENT', 'UPDATE_PROCUREMENT'"));
});


test('financial item create path uses atomic ID insert and keeps update path', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveFinancialItem(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(finTab, 'Financial_ID', record, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(finTab"));
  assert.ok(fn.includes("'FIN', 4, ctx, 'CREATE_FINANCIAL', 'UPDATE_FINANCIAL'"));
});


test('progress log create path uses atomic ID insert and keeps update behavior', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveProgressLog(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', 'LOG', 4, record)"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.PROGRESS_UPDATES"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID'"));
});


test('Main WBS save defaults an omitted WBS_Code to the atomically generated Main_WBS_ID', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveMainWbs(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('String(createdRecord.WBS_Code || generatedId).trim()'));
  assert.ok(fn.includes('assertUniqueMainWbsCode(resolvedCode, generatedId)'));
  assert.ok(fn.includes('WBS_Code: mainWbsCode'));
});


test('Main WBS create path uses atomic generated ID insert and retains edit path', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveMainWbs(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.MAIN_WBS"));
  assert.ok(fn.includes("'MWBS', 3, ctx, 'CREATE_MAIN_WBS', 'UPDATE_MAIN_WBS'"));
});


test('retired Sub-WBS API and table are absent from the active source', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  assert.equal(code.includes('function apiSaveSubWbs('), false);
  assert.doesNotMatch(code, /SUB_WBS|Sub_WBS_ID|Related_Sub_WBS_ID|subWbs|legacySubWbs/);
  assert.doesNotMatch(database, /SUB_WBS|Sub_WBS_ID|Related_Sub_WBS_ID/);
});

test('project-control registry create path uses configured atomic ID helper and update remains intact', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveProjectControlRecord(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("saveRecordAndAuditUnderLock_(cfg.tab, cfg.idCol, cleanRecord, isUpdate, existing"));
  assert.ok(!fn.includes("generateNextId_(cfg.tab"));
  assert.ok(fn.includes("'CREATE_' + cfg.module.toUpperCase(), 'UPDATE_' + cfg.module.toUpperCase()"));
});


test('activity create path uses atomic ID insert while existing activity update path remains intact', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', 'ACT', 4, record)"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'"));
});


test('activity dependency creation uses atomic ID insert', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', 'DEP', 4, dependencyRecord)"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.DEPENDENCIES"));
  assert.ok(fn.includes("Dependency_ID: '', Project_ID: record.Project_ID"));
});


test('project creator assignment uses atomic generated-ID insert', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateProject(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', 'ASG', 4, assignmentRecord)"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS"));
  assert.ok(fn.includes("Assignment_ID: '',"));
});


test('provided-ID insert helper checks duplicates and appends under a single script lock', () => {
  const dbSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = dbSource.indexOf('function insertRecordWithProvidedId_(');
  const end = dbSource.indexOf('\nfunction ', start + 1);
  assert.notEqual(start, -1);
  const helper = dbSource.slice(start, end < 0 ? dbSource.length : end);
  // Isolated mock sheet for the caller-supplied-ID helper.
  const headers = ['Name','Project_ID','Baseline_ID','Remarks'];
  const rows = [headers,['existing','P-1','BL-001','']];
  const sheet = {getLastColumn:()=>headers.length,getLastRow:()=>rows.length,getRange(row,col,numRows,numCols){return {getValues:()=>row===1?[headers.slice(col-1,col-1+numCols)]:rows.slice(row-1,row-1+numRows).map(r=>r.slice(col-1,col-1+numCols)),setValues:v=>rows.push(v[0])};}};
  const testEvents=[];
  const fn2=vm.runInNewContext('('+helper+')',{LockService:{getScriptLock:()=>({hasLock:()=>false,waitLock:ms=>testEvents.push('lock'),releaseLock:()=>testEvents.push('unlock')})},getMasterSpreadsheet_:()=>({getSheetByName:()=>sheet}),invalidateTableCache_:()=>testEvents.push('invalidate'),String,Error});
  const record={Name:'Caller ID record',Project_ID:'P-1',Remarks:'manual'};
  assert.equal(fn2('Project_Baselines','Baseline_ID','BL-002',record),'BL-002');
  assert.equal(record.Baseline_ID,'BL-002');
  assert.deepEqual(rows.at(-1),['Caller ID record','P-1','BL-002','manual']);
  assert.ok(testEvents.indexOf('lock') < testEvents.indexOf('invalidate'));
  assert.ok(testEvents.includes('unlock'));
  assert.throws(()=>fn2('Project_Baselines','Baseline_ID','BL-001',{}),/Duplicate ID/);
});


test('caller-ID insert removes a row when append persists and then throws', () => {
  const dbSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = dbSource.indexOf('function insertRecordWithProvidedId_(');
  const end = dbSource.indexOf('\nfunction ', start + 1);
  const helper = dbSource.slice(start, end < 0 ? dbSource.length : end);
  const headers = ['Name', 'Project_ID', 'Baseline_ID', 'Remarks'];
  const rows = [headers];
  const events = [];
  const sheet = {
    getLastColumn: () => headers.length,
    getLastRow: () => rows.length,
    getRange(row, col, numRows, numCols) {
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)];
          return rows.slice(row - 1, row - 1 + numRows).map(values => values.slice(col - 1, col - 1 + numCols));
        },
        setValues(values) {
          rows.push(values[0]);
          throw new Error('mock caller-ID append persisted before transport failure');
        }
      };
    },
    deleteRow(rowNumber) { events.push('deleteRow:' + rowNumber); rows.splice(rowNumber - 1, 1); }
  };
  let lockHeld = false;
  const lock = {
    hasLock: () => lockHeld,
    waitLock: () => { lockHeld = true; },
    releaseLock: () => { lockHeld = false; events.push('unlock'); }
  };
  const context = {
    LockService: { getScriptLock: () => lock },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: tab => events.push('invalidate:' + tab),
    String, Error
  };
  const insert = vm.runInNewContext('(' + helper + ')', context);
  assert.throws(() => insert('Project_Baselines', 'Baseline_ID', 'BL-900', {
    Name: 'Caller ID partial row', Project_ID: 'P-1'
  }), /mock caller-ID append persisted before transport failure/);
  assert.equal(rows.length, 1, 'the partially appended caller-ID row must be removed');
  assert.ok(events.includes('deleteRow:2'));
  assert.ok(events.includes('invalidate:Project_Baselines'));
  assert.ok(events.includes('unlock'));
});


test('caller-ID insert preserves a changed same-ID row when append compensation runs', () => {
  const dbSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = dbSource.indexOf('function insertRecordWithProvidedId_(');
  const end = dbSource.indexOf('\nfunction ', start + 1);
  const helper = dbSource.slice(start, end < 0 ? dbSource.length : end);
  const headers = ['Name', 'Project_ID', 'Baseline_ID', 'Remarks'];
  const rows = [headers];
  const events = [];
  const sheet = {
    getLastColumn: () => headers.length,
    getLastRow: () => rows.length,
    getRange(row, col, numRows, numCols) {
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)];
          return rows.slice(row - 1, row - 1 + numRows).map(values => values.slice(col - 1, col - 1 + numCols));
        },
        setValues(values) {
          rows.push(values[0].slice());
          rows[rows.length - 1][0] = 'external edit';
          throw new Error('mock caller-ID append persisted then changed');
        }
      };
    },
    deleteRow(rowNumber) { events.push('deleteRow:' + rowNumber); rows.splice(rowNumber - 1, 1); }
  };
  let lockHeld = false;
  const lock = { hasLock: () => lockHeld, waitLock: () => { lockHeld = true; }, releaseLock: () => { lockHeld = false; events.push('unlock'); } };
  const context = { LockService: { getScriptLock: () => lock }, getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }), invalidateTableCache_: tab => events.push('invalidate:' + tab), String, Error };
  const insert = vm.runInNewContext('(' + helper + ')', context);
  let failure;
  try { insert('Project_Baselines', 'Baseline_ID', 'BL-900', { Name: 'Caller ID partial row', Project_ID: 'P-1' }); } catch (error) { failure = error; }
  assert.match(String(failure && failure.message), /automatic rollback was incomplete.*Caller-ID row changed/);
  assert.equal(failure.rollbackFailed, true, 'outer transactions must be told that insert compensation was incomplete');
  assert.equal(rows.length, 2, 'unexpected same-ID row must remain for controlled review');
  assert.equal(rows[1][0], 'external edit');
  assert.ok(!events.some(event => event.startsWith('deleteRow:')));
  assert.ok(events.includes('invalidate:Project_Baselines'));
  assert.ok(events.includes('unlock'));
});

test('project creation uses atomic insert for generated IDs and locked duplicate-check insert for caller IDs', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateProject(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', 'PRJ', 3, record)"));
  assert.ok(fn.includes("insertRecordWithProvidedId_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', newId, record)"));
  assert.ok(!fn.includes("generateNextId_(DB_CONFIG.TABS.PROJECTS"));
});


test('generated-ID inventory gate: no active legacy allocator call sites in Code.gs or Security.gs', () => {
  for (const file of ['Code.gs', 'Security.gs']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const matches = source.match(/generateNextId_\s*\(/g) || [];
    assert.equal(matches.length, 0, file + ' must not call the legacy unlocked allocator.');
  }
});



test('Security generated-ID creation paths use atomic insert helpers', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  assert.ok(security.includes("insertRecordWithGeneratedId_(tabName, 'Permission_ID', 'PRM', 4, values)"));
  assert.ok(security.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', 'CRD', 5, credentialRecord, function(recordObj, headers, rows)"));
  assert.equal((security.match(/insertRecordWithGeneratedId_\(DB_CONFIG\.TABS\.AUTH_SESSIONS, 'Session_ID', 'SES', 6, sessionRecord\)/g) || []).length, 0);
  assert.equal((security.match(/saveRecordAndAuditUnderLock_\(\s*DB_CONFIG\.TABS\.AUTH_SESSIONS, 'Session_ID', sessionRecord, false, null, 'SES', 6/g) || []).length, 2);
  assert.ok(security.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', 'AUD', 5, auditRecord)"));
  assert.ok(security.includes("Credential_ID: ''"));
  assert.match(security, /Session_ID:\s*''/);
  assert.ok(security.includes("Audit_ID: ''"));
  assert.ok(security.includes("values.Permission_ID = ''"));
});


test('password-login failure state increments atomically, locks at five, blocks further increments, and resets', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = security.indexOf('function updatePasswordLoginState_(');
  const end = security.indexOf('\nfunction ', start + 1);
  const helper = security.slice(start, end < 0 ? security.length : end);
  const headers = ['Credential_ID','Failed_Attempts','Locked_Until','Updated_At'];
  const row = ['CRD-00001',0,'',''];
  const events = [];
  const sheet = {
    getLastColumn:()=>headers.length,
    getLastRow:()=>2,
    getRange(r,c,nr,nc) {
      if(r===1) return {getValues:()=>[headers.slice(c-1,c-1+nc)]};
      if(r===2 && c===1) return {getValues:()=>[[row[0]]]};
      if(r===2) return {getValue:()=>row[c-1],setValue:v=>{row[c-1]=v;events.push('write:'+c);}};
      return {getValues:()=>[]};
    }
  };
  const fn=vm.runInNewContext('('+helper+')',{
    LockService:{getScriptLock:()=>({hasLock:()=>false,waitLock:ms=>events.push('lock'),releaseLock:()=>events.push('unlock')})},
    getMasterSpreadsheet_:()=>({getSheetByName:()=>sheet}),
    DB_CONFIG:{TABS:{AUTH_CREDENTIALS:'Auth_Credentials'}},
    invalidateTableCache_:()=>events.push('invalidate'),
    getNowTimestamp_:()=> '2026-11-28T00:00:00Z',
    String,Number,Date,Error,Boolean
  });
  assert.equal(fn('CRD-00001','check').locked,false);
  for(let i=0;i<4;i++) assert.equal(fn('CRD-00001','failure').attempts,i+1);
  const fifth=fn('CRD-00001','failure');
  assert.equal(fifth.attempts,5);
  assert.equal(fifth.locked,true);
  const blocked=fn('CRD-00001','failure');
  assert.equal(blocked.attempts,5);
  assert.equal(blocked.locked,true);
  assert.equal(fn('CRD-00001','reset').attempts,0);
  assert.equal(row[1],0);
  assert.equal(row[2],'');
  assert.ok(events.includes('unlock'));
  assert.ok(events.includes('invalidate'));
});


test('project-controls registry rendering escapes untrusted text and restricts links to HTTP(S)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const start = html.indexOf('function renderControlsRegistryShell(');
  const end = html.indexOf('\nfunction ', start + 1);
  const shell = html.slice(start, end < 0 ? html.length : end);
  assert.ok(shell.includes("escapeHtmlSafe_(f.label)"));
  assert.ok(shell.includes("escapeHtmlSafe_(o)"));
  assert.ok(shell.includes("escapeHtmlSafe_(s)"));
  assert.ok(shell.includes("safeJsArg_(st.key)"));
  const tableStart = html.indexOf('function renderControlsRegistryTable(');
  const tableEnd = html.indexOf('\nfunction ', tableStart + 1);
  const table = html.slice(tableStart, tableEnd < 0 ? html.length : tableEnd);
  assert.ok(table.includes("const safeVal = escapeHtmlSafe_(val)"));
  assert.ok(table.includes('${safeVal}</span></td>'));
  assert.ok(table.includes('${safeVal}</td>'));
  assert.ok(table.includes("const safeLinkUrl = /^https?:"));
  assert.ok(table.includes(".test(rawUrl)"));
  assert.ok(table.includes("rel=\"noopener noreferrer\""));
});


test('inline JavaScript in index.html parses after registry rendering changes', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const scripts = [];
  let cursor = 0;
  while (cursor < html.length) {
    const open = html.indexOf('<script', cursor);
    if (open < 0) break;
    const openEnd = html.indexOf('>', open);
    const close = html.indexOf('</script>', openEnd);
    if (openEnd < 0 || close < 0) break;
    scripts.push(html.slice(openEnd + 1, close));
    cursor = close + 9;
  }
  const nonEmpty = scripts.filter(source => source.trim());
  assert.ok(nonEmpty.length > 0);
  nonEmpty.forEach((source, i) => {
    const sanitized = source.replace("<?!= JSON.stringify(googleClientId || '') ?>", "''");
    assert.doesNotThrow(() => new vm.Script(sanitized), 'inline script ' + i + ' must parse');
  });
});



test('WBS, baseline, portfolio, project register, and filter renderers escape dynamic sheet values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const required = [
    "escapeHtmlSafe_(m.Main_WBS_ID)",
    "escapeHtmlSafe_(m.WBS_Weight == null || m.WBS_Weight === '' ? '—' : m.WBS_Weight)",
    "escapeHtmlSafe_(a.Activity_Weight == null || a.Activity_Weight === '' ? '—' : a.Activity_Weight)",
    "escapeHtmlSafe_(d.Lag_Or_Lead_Days || 0)",
    "escapeHtmlSafe_(b.Approved_By || '-')",
    "escapeHtmlSafe_(b.Remarks || '-')",
    "escapeHtmlSafe_(p.Client || '-')",
    "escapeHtmlSafe_(p.Project_Manager || '-')",
    "escapeHtmlSafe_(p.Project_Status || '-')",
    "escapeHtmlSafe_(mod)",
    "escapeHtmlSafe_(m)",
    "escapeHtmlSafe_(c)"
  ];
  required.forEach(fragment => assert.ok(html.includes(fragment), 'missing escape in rendering path: ' + fragment));
  assert.ok(html.includes("startEditProject(JSON.parse("));
});


test('remaining Gantt and registry labels escape dynamic values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes("formatOverviewProgress_(proj.Overall_Planned_Progress, 1)"));
  assert.ok(html.includes("formatOverviewProgress_(proj.Overall_Actual_Progress, 1)"));
  assert.ok(html.includes("escapeHtmlSafe_(r.bStart)"));
  assert.ok(html.includes("escapeHtmlSafe_(r.bEnd)"));
  assert.ok(html.includes("Loading ${escapeHtmlSafe_(registryKey)} registry"));
  assert.ok(html.includes("Total ${escapeHtmlSafe_(st.key)}"));
});


test('progress-log table escapes data fields and notes attribute', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const start = html.indexOf('function renderDailyLogsTable(');
  const end = html.indexOf('\nfunction ', start + 1);
  const fn = html.slice(start, end < 0 ? html.length : end);
  for (const field of ['Log_Date','Submitted_By','Notes']) {
    assert.ok(fn.includes('escapeHtmlSafe_(l.' + field), 'progress table must escape ' + field);
  }
  assert.ok(fn.includes("l.Quantity_Accomplished == null || l.Quantity_Accomplished === '' ? '—' : escapeHtmlSafe_(l.Quantity_Accomplished)"));
  assert.ok(fn.includes('formatOverviewProgress_(l.Reported_Progress_Pct, 1)'));
  assert.ok(fn.includes('escapeHtmlSafe_(scopeLabel)'));
  assert.ok(fn.includes('escapeHtmlSafe_(status)'));
});


test('weekly-report cards and printable export escape user-controlled narrative fields', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const field of ['Accomplishments','Ongoing_Activities','Pending_Activities','Next_Steps','Issues_Encountered','Mitigation_Measures','Management_Support_Needed','Responsible_Team_Lead','Remarks']) {
    assert.ok(html.includes('escapeHtmlSafe_(r.' + field), 'weekly-report output must escape ' + field);
  }
  for (const field of ['Log_ID','Log_Date','Activity_ID','Submitted_By','Approval_Status','Notes']) {
    assert.ok(html.includes('escapeHtmlSafe_(l.' + field), 'printable progress export must escape ' + field);
  }
  assert.ok(html.includes('escapeHtmlSafe_(proj.Project_Name || \'\')'));
});


test('team workload assignment renderer escapes all sheet-backed fields', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const start = html.indexOf('function renderProjectWorkloadTable(');
  const end = html.indexOf('\nfunction ', start + 1);
  const fn = html.slice(start, end < 0 ? html.length : end);
  for (const field of ['Employee_Name','Employee_ID','Main_Scope_Of_Responsibility','Workload_Allocation_Pct','Assignment_Status']) {
    assert.ok(fn.includes('escapeHtmlSafe_(w.' + field), 'workload renderer must escape ' + field);
  }
  assert.ok(fn.includes("escapeHtmlSafe_([w.Position, w.Department_Or_Team].filter(Boolean).join(' • ') || '-')"));
  assert.ok(fn.includes('escapeHtmlSafe_(wbsStr)'));
  assert.ok(fn.includes('escapeHtmlSafe_(dateStr)'));
});


test('procurement and financial tables escape all text fields', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const field of ['PO_Or_Reference','Item_Description','Vendor_Or_Carrier','Quantity','Expected_Delivery_Date','Delivery_Status']) {
    assert.ok(html.includes('escapeHtmlSafe_(p.' + field), 'procurement output must escape ' + field);
  }
  for (const field of ['Cost_Category','Line_Item_Description','Burn_Pct']) {
    assert.ok(html.includes('escapeHtmlSafe_(f.' + field), 'financial output must escape ' + field);
  }
  assert.ok(html.includes('safeJsArg_(activeSub)'));
});


test('team workload rollup escapes position and department values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes("escapeHtmlSafe_([r.position, r.department].filter(Boolean).join(' • ') || '-')"));
});


test('audit-log and portfolio rollup tables escape sheet-backed values', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const field of ['ts','actor','action','entity','note']) {
    assert.ok(html.includes('escapeHtmlSafe_(' + field + ')'), 'audit log must escape ' + field);
  }
  for (const field of ['Project_ID','Project_Name','Status','Latest_Progress','Overallocated_Resources']) {
    assert.ok(html.includes('escapeHtmlSafe_(r.' + field + ')'), 'portfolio rollup must escape ' + field);
  }
});


test('generated-ID helper prepare callback runs under lock before row append', () => {
  const dbSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = dbSource.indexOf('function insertRecordWithGeneratedId_(');
  const end = dbSource.indexOf('\nfunction ', start + 1);
  const helper = dbSource.slice(start, end < 0 ? dbSource.length : end);
  const headers = ['Baseline_ID','Project_ID','Revision_Number','Baseline_Name'];
  const rows = [headers,['BL-001','PRJ-001',1,'Baseline Rev 1'],['BL-002','PRJ-001',2,'Baseline Rev 2']];
  const events=[];
  const sheet={getLastColumn:()=>headers.length,getLastRow:()=>rows.length,getRange(r,c,nr,nc){
    if(r===1)return {getValues:()=>[headers.slice(c-1,c-1+nc)]};
    return {getValues:()=>rows.slice(r-1,r-1+nr).map(row=>row.slice(c-1,c-1+nc)),setValues:v=>{rows.push(v[0]);events.push('append');}};
  }};
  const fn=vm.runInNewContext('('+helper+')',{LockService:{getScriptLock:()=>({hasLock:()=>false,waitLock:ms=>events.push('lock'),releaseLock:()=>events.push('unlock')})},getMasterSpreadsheet_:()=>({getSheetByName:()=>sheet}),invalidateTableCache_:()=>events.push('invalidate'),String,Math,parseInt,Error});
  const rec={Baseline_ID:'',Project_ID:'PRJ-001',Revision_Number:0,Baseline_Name:''};
  const id=fn('Project_Baselines','Baseline_ID','BL',3,rec,(recordObj,headers,existingRows)=>{events.push('prepare');const p=headers.indexOf('Project_ID'),rev=headers.indexOf('Revision_Number');recordObj.Revision_Number=existingRows.reduce((max,row)=>row[p]==='PRJ-001'?Math.max(max,Number(row[rev])||0):max,0)+1;recordObj.Baseline_Name='Baseline Rev '+recordObj.Revision_Number;});
  assert.equal(id,'BL-003');
  assert.equal(rec.Revision_Number,3);
  assert.equal(rec.Baseline_Name,'Baseline Rev 3');
  assert.ok(events.indexOf('lock')<events.indexOf('prepare'));
  assert.ok(events.indexOf('prepare')<events.indexOf('append'));
  assert.ok(events.includes('unlock'));
});


test('baseline snapshot helper reads project-filtered tables and active dependencies from live sheets', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function buildProjectBaselineSnapshotUnderLock_(');
  const end = code.indexOf('\nfunction ', start + 1);
  const helper = code.slice(start, end < 0 ? code.length : end);
  const sheets = {
    Main_WBS: [['Main_WBS_ID','Project_ID','Module_Name'],['MWBS-001','PRJ-001','Main One'],['MWBS-002','PRJ-002','Other Project']],
    Activities_Schedule: [['Activity_ID','Project_ID','Activity_Name'],['ACT-0001','PRJ-001','Activity One']],
    Schedule_Dependencies: [['Dependency_ID','Project_ID','Status'],['DEP-0001','PRJ-001','Active'],['DEP-0002','PRJ-001','Inactive'],['DEP-0003','PRJ-002','Active']]
  };
  const sheetObjs={};
  Object.entries(sheets).forEach(([name,rows])=>{
    sheetObjs[name]={getLastColumn:()=>rows[0].length,getLastRow:()=>rows.length,getRange(r,c,nr,nc){return {getValues:()=>rows.slice(r-1,r-1+nr).map(row=>row.slice(c-1,c-1+nc))};}};
  });
  const fn=vm.runInNewContext('('+helper+')',{getMasterSpreadsheet_:()=>({getSheetByName:name=>sheetObjs[name]}),DB_CONFIG:{TABS:{MAIN_WBS:'Main_WBS',ACTIVITIES:'Activities_Schedule',DEPENDENCIES:'Schedule_Dependencies'}},getNowTimestamp_:()=> '2026-11-28T00:00:00Z',isActiveDependencyRecord_:r=>r.Status==='Active',String,Error});
  const snapshot=fn('PRJ-001');
  assert.equal(snapshot.capturedAt,'2026-11-28T00:00:00Z');
  assert.equal(snapshot.mainWbs.length,1);
  assert.equal(snapshot.activities.length,1);
  assert.equal(snapshot.dependencies.length,1);
  assert.equal(snapshot.dependencies[0].Dependency_ID,'DEP-0001');
});

test('baseline API captures snapshot and calculates revision inside the atomic prepare callback', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateProjectBaseline(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', 'BL', 3, record, function(recordObj, headers, rows)"));
  assert.ok(fn.includes("recordObj.Revision_Number = nextRev"));
  assert.ok(fn.includes("recordObj.Snapshot_JSON = JSON.stringify(buildProjectBaselineSnapshotUnderLock_(pid))"));
  assert.ok(!fn.includes("getTableRecords_(DB_CONFIG.TABS.MAIN_WBS"));
});


test('CSV export neutralizes formula-like text while preserving numeric negative values', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function convertRecordsToCsv_(');
  const end = code.indexOf('\nfunction ', start + 1);
  const helper = code.slice(start, end < 0 ? code.length : end);
  const fn = vm.runInNewContext('(' + helper + ')', {String,Object,RegExp});
  const csv = fn([
    {TextFormula:'=HYPERLINK("https://example.invalid","click")',AtFormula:'  @SUM(1,2)',NumericNegative:-25,Quoted:'a,b'}
  ]);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes("'  @SUM"));
  assert.ok(csv.includes(',-25,'));
  assert.ok(csv.includes('"a,b"'));
});


test('Google ID token login safely handles malformed claims and validates audience, azp, subject, and time bounds', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = security.indexOf('function apiLoginWithGoogleCredential(');
  const end = security.indexOf('\nfunction ', start + 1);
  const fn = security.slice(start, end < 0 ? security.length : end);
  assert.ok(fn.includes('try { claims = JSON.parse(response.getContentText() || \'{}\'); } catch (e)'));
  assert.ok(fn.includes('authorizedParty && authorizedParty !== clientId'));
  assert.ok(fn.includes('!subject'));
  assert.ok(fn.includes('issuedAt > nowSeconds + 60'));
  assert.ok(fn.includes('nowSeconds - issuedAt > 3600'));
});


test('password credential username uniqueness is checked inside atomic insertion lock', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = security.indexOf('function createPasswordCredential_(');
  const end = security.indexOf('\nfunction ', start + 1);
  const fn = security.slice(start, end < 0 ? security.length : end);
  assert.ok(fn.includes("insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', 'CRD', 5, credentialRecord, function(recordObj, headers, rows)"));
  assert.ok(fn.includes("rows.some(row => String(row[usernameIndex] || '').trim().toLowerCase() === normalized)"));
  const insert = fn.indexOf("insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', 'CRD', 5, credentialRecord, function(recordObj, headers, rows)");
  const callbackEnd = fn.indexOf("\n  });", insert);
  const uniqueness = fn.indexOf("rows.some(row => String(row[usernameIndex] || '').trim().toLowerCase() === normalized)");
  const readback = fn.indexOf("const persistedMatches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS)", callbackEnd);
  assert.ok(insert >= 0 && callbackEnd > insert && uniqueness > insert && uniqueness < callbackEnd,
    'username uniqueness must remain inside the atomic generated-ID insertion callback');
  assert.ok(readback > callbackEnd,
    'post-insert read-back is allowed only after the atomic uniqueness check and append complete');
});


test('generated-ID helper reuses an already-held script lock and does not release the caller lock', () => {
  const h = harness([], false);
  h.setLockHeld(true);
  const record = { Name: 'Nested audit', Project_ID: 'P-1', Remarks: 'outer lock' };
  const id = h.fn('Project_Baselines', 'Baseline_ID', 'BL', 3, record);
  assert.equal(id, 'BL-001');
  assert.ok(!h.events.some(e => e.startsWith('lock:')), 'nested helper must not wait on its own outer lock');
  assert.ok(!h.events.includes('unlock'), 'nested helper must not release a lock it does not own');
  assert.ok(h.events.includes('write'), 'nested helper must still append while caller holds the lock');
});

test('provided-ID helper is also lock-aware for nested critical sections', () => {
  const database = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = database.indexOf('function insertRecordWithProvidedId_(');
  const end = database.indexOf('\nfunction ', start + 1);
  const helper = database.slice(start, end < 0 ? database.length : end);
  assert.ok(helper.includes('const ownsLock = !lock.hasLock();'));
  assert.ok(helper.includes('if (ownsLock) lock.waitLock(10000);'));
  assert.ok(helper.includes('if (ownsLock) lock.releaseLock();'));
});


test('user creation compensates partial cross-sheet writes while retaining the original failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateUser(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('let createdUserId ='));
  assert.ok(fn.includes('trustedAdminEmailsBefore = getTrustedAdminEmails_()'));
  assert.ok(fn.includes('createdTrustedAdminEmail = email'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS"));
  assert.ok(fn.includes("deleteRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', createdUserId)"));
  assert.ok(fn.includes('attemptRollback(\'project assignments\''));
  assert.ok(fn.includes('attemptRollback(\'password credentials\''));
  assert.ok(fn.includes('attemptRollback(\'user profile\''));
  assert.ok(fn.includes('createdUserAfterImage = Object.assign({}, createdUserMatches[0])'));
  assert.ok(fn.includes('Created user differs from its transaction after-image; deletion is unsafe.'));
  assert.ok(fn.includes('Partially persisted user differs from its generated insert payload; deletion is unsafe.'));

  assert.ok(fn.includes('automatic rollback was incomplete'));
  assert.match(fn, /throw error;\s*\} finally \{\s*lock\.releaseLock\(\);/);
});


test('password credential creation exposes its generated insert image before a partial append can throw', () => {
  const security = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
  const start = security.indexOf('function createPasswordCredential_(userId, username, password, creationState) {');
  const open = security.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < security.length; i += 1) {
    if (security[i] === '{') depth += 1;
    if (security[i] === '}') { depth -= 1; if (depth === 0) { end = i + 1; break; } }
  }
  assert.ok(start >= 0 && end > start);
  const context = {
    ensureHybridAuthTables_: () => {},
    Utilities: { Charset: { UTF_8: 'UTF_8' }, DigestAlgorithm: { SHA_256: 'SHA_256' }, base64EncodeWebSafe: () => 'encoded-salt', computeDigest: () => [] },
    authRandomToken_: () => 'random-token',
    hashPassword_: () => 'password-hash',
    getNowTimestamp_: () => '2026-12-08 00:00:00',
    DB_CONFIG: { TABS: { AUTH_CREDENTIALS: 'Auth_Credentials' } },
    insertRecordWithGeneratedId_: (tab, idField, prefix, pad, record) => {
      record[idField] = 'CRD-00001';
      throw new Error('credential append persisted then threw');
    }
  };
  vm.createContext(context);
  const create = vm.runInContext('(' + security.slice(start, end) + ')', context);
  const state = { record: null };
  assert.throws(() => create('USR-001', 'new.user', 'long-temporary-password', state), /credential append persisted then threw/);
  assert.equal(state.record.Credential_ID, 'CRD-00001',
    'the exact generated credential ID must remain available to the outer compensation');
});

test('user creation credential rollback removes only the exact transaction-created credential', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateUser(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('credentialCreationAttempted = true'));
  assert.ok(fn.includes('credentialCreationState.record'));
  assert.ok(fn.includes('Created credential identity is missing, duplicated, or accompanied by unexpected rows; cleanup is unsafe.'));
  assert.ok(fn.includes('Created credential differs from its generated insert image; deletion is unsafe.'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', [credentialId])"));
  assert.ok(fn.includes('Created credential cleanup readback found a row that remains.'));
});

test('user creation assignment rollback restores legacy rows only from exact transaction after-images', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateUser(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('originalEmailAssignments ='));
  assert.ok(fn.includes('assignmentSyncAttempted = true'));
  assert.ok(fn.includes('assignmentAfterImages = Object.create(null)'));
  assert.ok(fn.includes('An unrelated assignment field changed during user creation; after-image is unsafe'));
  assert.ok(fn.includes('Existing assignment differs from both before-image and intended new-user sync'));
  assert.ok(fn.includes('Created assignment differs from its transaction after-image; deletion is unsafe'));
  assert.ok(fn.includes('Created assignment is missing, ambiguous, or changed from its transaction after-image'));
  assert.ok(fn.includes('Original assignment differs from its transaction after-image; restoration is unsafe'));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', id, restore)"));
  assert.ok(!fn.includes("updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', row.Assignment_ID, restored)"),
    'user creation rollback must not blindly overwrite a stale assignment snapshot');
  assert.ok(!fn.includes('insertRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, [row])'),
    'user creation rollback must not recreate an assignment that disappeared outside the transaction');
});

test('apiUpdateUser snapshots and compensates all related records when a post-write step fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiUpdateUser(userId, payload) {');
  const end = code.indexOf('\nfunction apiAdminResetPassword(', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('rollbackSnapshots = {'));
  assert.ok(fn.includes('user: Object.assign({}, existing)'));
  assert.ok(fn.includes('credential: oldCredential'));
  assert.ok(fn.includes('sessions: oldSessions'));
  assert.ok(fn.includes('assignments: oldAssignments'));
  assert.ok(fn.includes('trustedAdminEmails: oldTrustedAdminEmails'));
  assert.ok(fn.includes("updatedUserAfterImage = Object.assign({}, result.updated)"));
  assert.ok(fn.includes("matchesImage(current, updatedUserAfterImage)"));
  assert.ok(fn.includes("User profile differs from the attempted update after-image; restoration is unsafe"));
  assert.ok(fn.includes("assertAuthSessionRollbackMatchesBeforeImage_(currentSession, session, userId)"));
  assert.ok(fn.includes("currentRevokedAt !== sessionRevocationTimestamp"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionId, {"));
  assert.ok(fn.includes("if (!sessionRevocationAttempted) return;"));
  assert.ok(fn.includes("Session disappeared during rollback; restoration is unsafe"));
  assert.ok(!fn.includes("insertRecords_(DB_CONFIG.TABS.AUTH_SESSIONS, [session])"),
    'user update rollback must not recreate a session that disappeared outside the transaction');
  assert.ok(fn.includes("Session restoration errors"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', createdIds)"));
  assert.ok(fn.includes('setTrustedAdminEmails_(rollbackSnapshots.trustedAdminEmails)'));
  assert.ok(fn.includes('automatic rollback was incomplete'));
  assert.ok(fn.includes('lock.releaseLock()'));
  assert.ok(fn.indexOf('rollbackSnapshots = {') < fn.indexOf('const patch ='));
});


test('apiAdminDeleteUser snapshots and restores all related account records after a partial deletion failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiAdminDeleteUser(userId, confirmationText) {');
  const end = code.indexOf('\nfunction apiToggleUserStatus(', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('deletionSnapshots = {'));
  assert.ok(fn.includes('credentials: credentialSnapshots'));
  assert.ok(fn.includes('sessions: sessionSnapshots'));
  assert.ok(fn.includes('assignments: assignmentSnapshots'));
  assert.ok(fn.includes('trustedAdminEmails: trustedAdminEmails'));
  assert.ok(fn.includes('priorDeleteAuditIds: priorDeleteAuditIds'));
  assert.ok(fn.includes("restoreRows(DB_CONFIG.TABS.USERS, 'User_ID', [deletionSnapshots.user])"));
  assert.ok(fn.includes("restoreRows(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', deletionSnapshots.credentials)"));
  assert.ok(fn.includes("restoreRows(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', deletionSnapshots.sessions)"));
  assert.ok(fn.includes("restoreRows(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', deletionSnapshots.assignments)"));
  assert.ok(fn.includes('setTrustedAdminEmails_(deletionSnapshots.trustedAdminEmails)'));
  assert.ok(fn.includes('failed deletion audit entry'));
  assert.ok(fn.includes('automatic rollback was incomplete'));
  assert.ok(fn.includes('lock.releaseLock()'));
  assert.ok(fn.indexOf('deletionSnapshots = {') < fn.indexOf("writeAuditLog_(ctx, 'DELETE_USER'"));
});


test('project progress recalculation snapshots and restores project and active hierarchy rollups on a later write failure', () => {
  const db = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const start = db.indexOf('function recalculateProjectProgressEngine_(projectId) {');
  const end = db.indexOf('function runPMSecurityMigration_()', start + 1);
  const fn = db.slice(start, end < 0 ? db.length : end);
  assert.ok(fn.includes('progressSnapshots = {'));
  assert.ok(fn.includes('project: Object.assign({}, project)'),
    'the project rollback snapshot must retain its full ownership and before-image fields');
  assert.ok(fn.includes('mainWbs: mainWbsList.map(row => Object.assign({}, row))'),
    'Main WBS rollback snapshots must retain full rows, including Project_ID');
  assert.ok(fn.includes('progressExpectedAfter.mainWbs, pid)'),
    'progress rollback must bind each restore to the project being recalculated');
  assert.doesNotMatch(fn, /SUB_WBS|Sub_WBS_ID|subWbs/, 'retired Sub-WBS must not be included in active progress snapshots');
  assert.doesNotMatch(fn, /batchUpdateRecordsById_\(DB_CONFIG\.TABS\.SUB_WBS/, 'retired Sub-WBS rows must never receive progress writes');
  assert.ok(fn.includes("batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID'"));
  assert.ok(fn.includes('Project progress recalculation failed and rollback was incomplete'));
  assert.ok(fn.includes('mutationLock.releaseLock()'));
});


test('progress log save compensates the log, linked activity, and audit entry when schedule rollup fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveProgressLog(');
  const end = code.indexOf('function apiReviewProgressLog(', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('activitySnapshot ='));
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Progress log save failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', [logId])"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', record.Activity_ID"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds)"));
});

test('progress log review fails closed when its linked Activity is missing or belongs to another project', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiReviewProgressLog(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end);
  assert.ok(fn.includes("assertRecordProjectOwnership_(linkedActivity, pid, 'Progress activity')"));
  assert.ok(fn.indexOf('assertRecordProjectOwnership_(linkedActivity') < fn.indexOf('const reviewActivity ='));
  assert.ok(fn.includes('const linkedActivity = existing.Activity_ID'));
});

test('progress log review restores approval, activity, and audit state if schedule rollup fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiReviewProgressLog(');
  const end = code.indexOf('function apiSaveWeeklyReport(', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('activitySnapshot ='));
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Progress review failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("restoreProgressLogIfUnchanged_(logId, pid, prevClean, patch)"));
  assert.ok(fn.includes("restoreProgressLogActivityIfUnchanged_(existing.Activity_ID, pid, activitySnapshot, expectedActivityAfterImage)"));
  assert.ok(fn.includes("progressPersistedFieldsMatch_(persistedLog, expectedLogAfterImage, Object.keys(patch))"));
  assert.ok(fn.includes("progressPersistedFieldsMatch_(persistedActivity, expectedActivityAfterImage, Object.keys(actPatch))"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds)"));
});


test('user activation and deactivation compensate profile, sessions, allowlist, and audit on partial failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiToggleUserStatus(');
  const end = code.indexOf('function apiAdminDeleteUser(', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('oldSessions ='));
  assert.ok(fn.includes('oldTrustedAdminEmails ='));
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('User activation/deactivation failed and automatic rollback was incomplete'));
  assert.ok(fn.includes('userMutationAttempted = true;'));
  assert.ok(fn.includes('if (!userMutationAttempted) return;'));
  assert.ok(fn.includes('const expectedUpdatedAt = String(userUpdateTimestamp'));
  assert.ok(fn.includes("User_ID is missing or ambiguous during status rollback; restoration is unsafe"));
  assert.ok(fn.includes("User profile differs from the status-change before-image; restoration is unsafe"));
  assert.ok(fn.includes("User status fields changed after the attempted status update; restoration is unsafe"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id, restorePatch)"));
  assert.ok(!fn.includes("updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id, targetUser)"));
  assert.ok(fn.includes("setTrustedAdminEmails_(oldTrustedAdminEmails)"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds)"));
});


test('project-scoped delete APIs serialize authorization and compensate delete/audit partial failures', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const apiNames = [
    'apiDeleteWbsRecord', 'apiDeleteProjectControlRecord', 'apiDeleteWeeklyReport',
    'apiDeleteTeamWorkloadAssignment', 'apiDeleteProcurementItem', 'apiDeleteFinancialItem'
  ];
  apiNames.forEach(name => {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('LockService.getScriptLock()'), name + ' must serialize');
    assert.ok(fn.includes('deleteRecordWithAuditRollbackUnderLock_'), name + ' must use compensating helper');
  });
  const wbsStart = code.indexOf('function apiDeleteWbsRecord(');
  const wbsEnd = code.indexOf('\\nfunction ', wbsStart + 10);
  const wbs = code.slice(wbsStart, wbsEnd < 0 ? code.length : wbsEnd);
  assert.ok(wbs.includes('DELETE_WBS_RECORD'));
  assert.ok(wbs.includes("changeSetValidateDeleteSafety_('scope', recordId, pid, existing, null)"));
  assert.ok(wbs.includes("changeSetValidateDeleteSafety_('schedule', recordId, pid, existing, null)"));
  assert.ok(wbs.includes('changeSetHasProjectReference_'));
  assert.doesNotMatch(wbs, /type === 'sub'|SUB_WBS|Sub_WBS_ID/);
  const helper = code.slice(code.indexOf('function deleteRecordWithAuditRollbackUnderLock_'), code.indexOf('function apiDeleteWbsRecord('));
  assert.ok(helper.includes('automatic rollback was incomplete'));
  assert.ok(helper.includes('insertRecords_(tabName, [snapshot])'));
  assert.ok(helper.includes('deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS,'));
});


test('project baseline capture and audit write are serialized and compensate partial failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCreateProjectBaseline(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('LockService.getScriptLock()'));
  assert.ok(fn.includes('buildProjectBaselineSnapshotUnderLock_'));
  assert.ok(fn.includes('writeAuditLog_(ctx, auditAction, auditModule,'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', [baselineId])"));
  assert.ok(fn.includes('Baseline creation failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('weekly report and workload saves use transactional audit rollback helper', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  for (const name of ['apiSaveWeeklyReport', 'apiSaveTeamWorkloadAssignment']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('saveRecordAndAuditUnderLock_'), name + ' must use transactional helper');
    assert.ok(fn.includes('LockService.getScriptLock()'), name + ' must serialize');
  }
  const helperStart = code.indexOf('function saveRecordAndAuditUnderLock_');
  const helperEnd = code.indexOf('\nfunction ', helperStart + 10);
  const helper = code.slice(helperStart, helperEnd < 0 ? code.length : helperEnd);
  assert.ok(helper.includes('writeAuditLog_(ctx, action'));
  assert.ok(helper.includes('findRecordRowById_(tabName, idColumn, attemptedRecordId)'));
  assert.ok(helper.includes('restorePatch'));
  assert.ok(helper.includes('expected transaction after-image'));
  assert.ok(helper.includes('deleteRecordsByIds_(tabName, idColumn, [attemptedRecordId])'));
  assert.ok(helper.includes('automatic rollback was incomplete'));
});


test('project update and procurement/financial save paths use shared transactional save helper', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  for (const name of ['apiUpdateProject', 'apiSaveProcurementItem', 'apiSaveFinancialItem']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('saveRecordAndAuditUnderLock_'), name + ' must use the rollback-aware helper');
    assert.ok(fn.includes('LockService.getScriptLock()'), name + ' must serialize writes');
  }
});



test('risk registry delete runs Unified Action reference preflight before deleting', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiDeleteProjectControlRecord(');
  const end = code.indexOf('\\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  const preflight = "changeSetValidateDeleteSafety_('risk', recordId, pid, existing, null)";
  assert.ok(fn.includes("registryKey === 'Risks'"), 'risk deletion must use the Risk-specific preflight');
  assert.ok(fn.indexOf(preflight) < fn.indexOf('deleteRecordWithAuditRollbackUnderLock_'),
    'risk deletion must validate Unified Action links before deleting');
});

test('dedicated financial delete runs EVM reference preflight before deleting', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiDeleteFinancialItem(');
  const end = code.indexOf('\\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  const preflight = "changeSetValidateDeleteSafety_('cost', financialId, pid, existing, null)";
  assert.ok(fn.includes(preflight), 'financial delete must protect linked EVM actual-cost evidence');
  assert.ok(fn.indexOf(preflight) < fn.indexOf('deleteRecordWithAuditRollbackUnderLock_'),
    'financial delete must run reference preflight before deleting');
});

test('financial, procurement and workload writes validate Main WBS references before persistence', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  for (const name of ['apiSaveFinancialItem', 'apiSaveProcurementItem']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    const validation = "changeSetValidateProjectReferences_('cost', pid, record)";
    assert.ok(fn.includes(validation), name + ' must validate Main WBS ownership');
    assert.ok(fn.indexOf(validation) < fn.indexOf('saveRecordAndAuditUnderLock_'),
      name + ' must validate references before writing');
  }
  const start = code.indexOf('function apiSaveTeamWorkloadAssignment(');
  const end = code.indexOf('\\nfunction ', start + 10);
  const workload = code.slice(start, end < 0 ? code.length : end);
  const validation = "findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record.Main_WBS_ID)";
  assert.ok(workload.includes(validation), 'workload must resolve the direct Main WBS');
  assert.ok(workload.includes("assertRecordProjectOwnership_(main, pid, 'Workload Main WBS')"));
  assert.ok(workload.indexOf(validation) < workload.indexOf('saveRecordAndAuditUnderLock_'),
    'workload must validate Main WBS before writing');
});


test('project controls saves and project archive/restore use transactional save/audit helper', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  for (const name of ['apiSaveProjectControlRecord', 'apiArchiveProject']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('saveRecordAndAuditUnderLock_'), name + ' must compensate partial writes');
    assert.ok(fn.includes('LockService.getScriptLock()'), name + ' must serialize');
  }
});


test('activity save compensates activity/dependency rows and audit if audit write fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Activity save failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', [actId])"));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, existing)"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', [createdDependencyId])"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('digest trigger config restores property, triggers, and failed audit on partial configuration failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveDigestTriggerConfig(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('oldRaw = properties.getProperty(PHASE17_PROP_KEY_)'));
  assert.ok(fn.includes('oldTriggerCount = existingTriggers.length'));
  assert.ok(fn.includes('writeAuditLog_(ctx, auditAction'));
  assert.ok(fn.includes('Digest trigger configuration failed and automatic rollback was incomplete'));
  assert.ok(fn.includes('properties.setProperty(PHASE17_PROP_KEY_, oldRaw)'));
  assert.ok(fn.includes('ScriptApp.deleteTrigger(t)'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('database backup and template creation compensate partial Drive-copy failures', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  for (const name of ['apiCreateDatabaseBackupCopy', 'apiCreateDatabaseTemplateCopy']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('LockService.getScriptLock()'), name + ' must serialize');
    assert.ok(fn.includes('automatic rollback was incomplete'), name + ' must report rollback failure');
    assert.ok(fn.includes('setTrashed(true)'), name + ' must clean up a partial copy');
  }
  const backup = code.slice(code.indexOf('function apiCreateDatabaseBackupCopy('), code.indexOf('\nfunction ', code.indexOf('function apiCreateDatabaseBackupCopy(') + 10));
  assert.ok(backup.includes('writeAuditLog_(ctx, auditAction, auditModule'));
  assert.ok(backup.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('administrator password reset restores credential, sessions, and audit on partial failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiAdminResetPassword(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('oldCredential = Object.assign({}, credential)'));
  assert.ok(fn.includes('oldSessions ='));
  assert.ok(fn.includes('Password reset failed and automatic rollback was incomplete'));
  assert.ok(fn.includes('resetCredentialPatch = {'));
  assert.ok(fn.includes('Credential record differs from the password-reset before-image; restoration is unsafe'));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', oldCredential.Credential_ID, restorePatch)"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
  assert.ok(fn.includes('oldSessions.forEach(function(row)'));
  assert.ok(fn.includes('catch (deleteError)'), 'each newly created session cleanup must be isolated');
  assert.ok(fn.includes('catch (restoreError)'), 'each prior session restoration must be isolated');
  assert.ok(fn.includes('invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS)'));
  assert.ok(fn.includes('Duplicate Session_ID; restoration is unsafe'));
  assert.ok(fn.includes('Session rollback errors'));
});

test('WBS archive/restore uses transactional audit helper', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSetWbsRecordArchived(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('saveRecordAndAuditUnderLock_'));
  assert.ok(fn.includes('LockService.getScriptLock()'));
});


test('Gantt quick-update compensates activity, roll-up, and audit on failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiQuickUpdateGanttActivity(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Gantt update failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId, existing)"));
  assert.ok(fn.includes('recalculateProjectProgressEngine_(existing.Project_ID)'));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('escalation upsert serializes audit and compensates failed writes', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiUpsertEscalationItem(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('LockService.getScriptLock()'));
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Escalation save failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("deleteRecordsByIds_(tabName, 'Escalation_ID', [escId])"));
  assert.ok(fn.includes("updateRecordById_(tabName, 'Escalation_ID', escId, previousRecord)"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('PMO snapshot append and audit run under lock with rollback on audit failure', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiCapturePmoSnapshot(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('LockService.getScriptLock()'));
  assert.ok(fn.includes('sheet.appendRow'));
  assert.ok(fn.includes('writeAuditLog_(ctx, action'));
  assert.ok(fn.includes('PMO snapshot capture failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("deleteRecordsByIds_(sheet.getName(), 'Snapshot_ID', [snapshotId])"));
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('start-fresh and database-import snapshot destination tabs and compensate multi-tab failures', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const helperStart = code.indexOf('function restoreDatabaseSheetSnapshot_');
  const helperEnd = code.indexOf('\nfunction ', helperStart + 10);
  const helper = code.slice(helperStart, helperEnd < 0 ? code.length : helperEnd);
  assert.ok(helper.includes('snapshot.values'));
  assert.ok(helper.includes('snapshot.formulas'));
  assert.ok(helper.includes('setFormula(formula)'));
  for (const name of ['apiStartFreshDatabase', 'apiImportDatabaseFromGoogleSheet']) {
    const start = code.indexOf('function ' + name + '(');
    const end = code.indexOf('\nfunction ', start + 10);
    const fn = code.slice(start, end < 0 ? code.length : end);
    assert.ok(fn.includes('automatic rollback was incomplete'), name + ' must report rollback failures');
    assert.ok(fn.includes('restoreDatabaseSheetSnapshot_(item)'), name + ' must restore original sheet data');
    assert.ok(fn.includes('priorAuditIds ='), name + ' must clean failed audit rows');
    assert.ok(fn.toLowerCase().includes('backup retained if created'), name + ' must retain backup if rollback fails');
  }
});


test('weighted progress recalculation restores project and WBS fields if audit fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiRecalculateWeightedProgress(');
  const end = code.indexOf('\nfunction ', start + 10);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('snapshots = {'));
  assert.ok(fn.includes('priorAuditIds ='));
  assert.ok(fn.includes('Weighted progress recalculation failed and automatic rollback was incomplete'));
  assert.ok(fn.includes("updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, snapshots.project)"));
  assert.ok(fn.includes("batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'"));
  assert.doesNotMatch(fn, /SUB_WBS|Sub_WBS_ID/);
  assert.ok(fn.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)"));
});


test('CSV exports audit only after successful conversion and digest email surfaces audit failure without retrying send', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const exportStart = code.indexOf('function apiExportScopedDatasetCsv(');
  const exportEnd = code.indexOf('\nfunction ', exportStart + 10);
  const exportFn = code.slice(exportStart, exportEnd < 0 ? code.length : exportEnd);
  assert.ok(exportFn.indexOf('convertRecordsToCsv_(rows)') < exportFn.indexOf('writeAuditLog_(auditCtx'));
  const digestStart = code.indexOf('function apiDispatchPmoDigestEmail(');
  const digestEnd = code.indexOf('\nfunction ', digestStart + 10);
  const digestFn = code.slice(digestStart, digestEnd < 0 ? code.length : digestEnd);
  assert.ok(digestFn.includes('auditWarning ='));
  assert.ok(digestFn.includes('Email was sent successfully, but audit logging failed'));
  assert.ok(digestFn.includes('auditWarning: auditWarning'));
  assert.ok(digestFn.includes('MailApp.sendEmail'));
});


test('activity edits preserve independently managed CPM relationships', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  assert.ok(fn.includes('const managedDependencyRows = dependencyRows.filter'), 'only legacy activity-form links should be managed');
  assert.ok(fn.includes("String(d.Remarks || '').trim() === 'Linked via WBS & Schedule'"), 'legacy form links must be identified explicitly');
  assert.ok(fn.includes('managedDependencyRows.forEach'), 'only managed links may be deactivated');
  assert.ok(fn.includes('const existingUnmanagedSelection'), 'existing independent links must be recognized');
  assert.ok(fn.includes('separately managed CPM relationship'), 'conflicting edits must fail instead of mutating independent links');
  assert.ok(!fn.includes('dependencyRows.forEach(function (d) {\n        if (!selectedPredecessor'),
    'activity edits must not deactivate every active dependency for the successor');
});


test('activity save recalculates project progress and restores it during rollback', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiSaveActivity(');
  const end = code.indexOf('\\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  const recalc = 'recalculateProjectProgressEngine_(record.Project_ID)';
  assert.ok(fn.includes('activityProgressRollup = ' + recalc), 'successful activity writes must refresh derived progress');
  assert.ok(fn.includes("attemptActivityRollback('project progress roll-up'"), 'audit rollback must restore derived progress');
  const mutationCatch = fn.indexOf('} catch (dependencyError)');
  const activityRestore = fn.indexOf("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, existing)", mutationCatch);
  const recalcRestore = fn.indexOf(recalc, activityRestore);
  assert.ok(mutationCatch >= 0 && activityRestore > mutationCatch && recalcRestore > activityRestore,
    'failed dependency/progress transaction must restore the activity before recalculating prior progress');
  assert.ok(fn.includes('rollSummary: activityProgressRollup'), 'caller should receive the refreshed progress summary');
});


test('Main WBS and Activity deletion refresh progress and restore record plus audit if roll-up fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function apiDeleteWbsRecord(');
  const end = code.indexOf('\\nfunction ', start + 1);
  const fn = code.slice(start, end < 0 ? code.length : end);
  const deleteCall = fn.indexOf('deleteRecordWithAuditRollbackUnderLock_');
  const hierarchyBranch = fn.indexOf("if (type === 'activity' || type === 'main')", deleteCall);
  const recalc = fn.indexOf('deletion.rollSummary = recalculateProjectProgressEngine_(pid)', hierarchyBranch);
  const rollback = fn.indexOf('rollbackDeletedWbsRecordAndRecalculate_', recalc);
  assert.ok(deleteCall >= 0 && hierarchyBranch > deleteCall && recalc > hierarchyBranch,
    'Main WBS and Activity progress must be recalculated only after the audited delete succeeds');
  assert.ok(rollback > recalc, 'failed recalculation must invoke the shared WBS delete compensation helper');
  const helperStart = code.indexOf('function rollbackDeletedWbsRecordAndRecalculate_(');
  const helperEnd = code.indexOf('\\nfunction apiDeleteWbsRecord(', helperStart);
  const helper = code.slice(helperStart, helperEnd);
  const restore = helper.indexOf('insertRecords_(tabName, [snapshot])');
  const auditCleanup = helper.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds)");
  const restoreRollup = helper.indexOf('recalculateProjectProgressEngine_');
  assert.ok(restore > 0 && auditCleanup > restore && restoreRollup > auditCleanup,
    'failed recalculation must restore the hierarchy record, remove the new delete audit, then restore the prior roll-up');
});


test('generated-ID insert preserves a changed same-ID row when append compensation runs', () => {
  const h = harness([], false, false, true);
  const record = { Name: 'Expected row', Project_ID: 'P-1' };
  let failure;
  try { h.fn('Project_Baselines', 'Baseline_ID', 'BL', 3, record); } catch (error) { failure = error; }
  assert.match(String(failure && failure.message), /automatic rollback was incomplete.*Generated-ID row changed/);
  assert.equal(failure.rollbackFailed, true, 'outer transactions must be told that insert compensation was incomplete');
  assert.equal(h.rows.length, 2, 'unexpected same-ID row must remain for controlled review');
  assert.equal(h.rows[1][0], 'external edit');
  assert.ok(!h.events.some(event => event.startsWith('deleteRow:')), 'compensation must not delete an externally changed row');
  assert.ok(h.events.includes('invalidate:Project_Baselines'));
  assert.ok(h.events.includes('unlock'));
});



