'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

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

test('Team Workload accepts whole-number allocations from 0 to 100 and supported statuses', () => {
  const validate = loadFunction('validateTeamWorkloadAssignment_', {});
  for (const allocation of [0, 1, 50, 100]) {
    assert.doesNotThrow(() => validate({
      Workload_Allocation_Pct: allocation,
      Assignment_Status: 'Active',
      Assignment_Start_Date: '2026-12-01',
      Assignment_End_Date: '2026-12-31'
    }));
  }
  for (const allocation of [-1, 101, 1.5, NaN, Infinity]) {
    assert.throws(() => validate({ Workload_Allocation_Pct: allocation, Assignment_Status: 'Active' }), /whole number between 0 and 100/);
  }
  assert.throws(() => validate({ Workload_Allocation_Pct: 50, Assignment_Status: 'Unknown' }), /Unsupported Assignment Status/);
});

test('Team Workload validates date format, calendar dates and date order', () => {
  const validate = loadFunction('validateTeamWorkloadAssignment_', {});
  assert.throws(() => validate({ Workload_Allocation_Pct: 50, Assignment_Status: 'Active', Assignment_Start_Date: '2026-02-30' }), /not a valid calendar date/);
  assert.throws(() => validate({ Workload_Allocation_Pct: 50, Assignment_Status: 'Active', Assignment_Start_Date: '2026-12-20', Assignment_End_Date: '2026-12-19' }), /cannot precede/);
});

test('Team Workload UI maximum matches the approved 100 percent per-assignment contract', () => {
  assert.match(html, /step="1" min="0" max="100" id="wl-alloc"/);
});

test('Team Workload API invokes server-side field and WBS relationship validators before writes', () => {
  const body = extractFunction(code, 'apiSaveTeamWorkloadAssignmentLocked_');
  assert.match(body, /validateTeamWorkloadAssignment_\(record\)/);
  assert.match(body, /assertProjectControlWbsScope_\(pid/);
  assert.match(body, /Assigned_Project_ID: pid/);
});


function loadTeamWorkloadApi(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  ['createTeamWorkloadMutationContext_','runTeamWorkloadMutationStep_','teamWorkloadMutationFailureResult_',
   'apiSaveTeamWorkloadAssignment','apiSaveTeamWorkloadAssignmentLocked_',
   'apiDeleteTeamWorkloadAssignment','apiDeleteTeamWorkloadAssignmentLocked_']
    .forEach(fn => new vm.Script(extractFunction(code, fn)).runInContext(sandbox));
  return (...args) => sandbox[name](...args);
}
function teamWorkloadFailureGlobals(overrides) {
  return Object.assign({
    DB_CONFIG:{TABS:{TEAM_WORKLOAD:'Team_Workload'}},
    withWbsExecutionMutationLock_:callback=>callback(),
    assertPermission_:()=>({user:{email:'admin@example.test'}}),
    assertRecordProjectOwnership_:()=>true,findRecordRowById_:()=>null,
    generateNextId_:()=>'WASG-0001',validateTeamWorkloadAssignment_:()=>true,
    assertProjectControlWbsScope_:()=>true,insertRecord_:()=>true,updateRecordById_:()=>true,
    invalidateTableCache_:()=>true,
    getMasterSpreadsheet_:()=>({getSheetByName:()=>({deleteRow:()=>true})}),
    Utilities:{getUuid:()=>'operation-test-id'},writeAuditLog_:()=>true
  },overrides||{});
}
test('Team Workload create write failure returns uncertain outcome and journals attempted stage',()=>{
  const actions=[];
  const api=loadTeamWorkloadApi('apiSaveTeamWorkloadAssignment',teamWorkloadFailureGlobals({
    insertRecord_:()=>{throw new Error('insert outcome unknown');},
    writeAuditLog_:(ctx,action)=>{actions.push(action);return true;}
  }));
  const result=api('P-1',{Employee_Name:'Test Employee',Workload_Allocation_Pct:50,Assignment_Status:'Active'});
  assert.equal(result.success,false);assert.equal(result.partialFailure,true);assert.equal(result.outcome,'uncertain');
  assert.equal(result.failedStage,'Assignment record inserted');assert.deepEqual(Array.from(result.completedStages),[]);
  assert.equal(result.journaled,true);assert.deepEqual(actions,['TEAM_WORKLOAD_PARTIAL_FAILURE']);
});
test('Team Workload update audit failure preserves completed write stage and journals uncertainty',()=>{
  let calls=0;
  const existing={Assignment_ID:'WASG-0007',Assigned_Project_ID:'P-1',Employee_Name:'Old Name',Workload_Allocation_Pct:25,Assignment_Status:'Active',_rowIndex:4};
  const api=loadTeamWorkloadApi('apiSaveTeamWorkloadAssignment',teamWorkloadFailureGlobals({
    findRecordRowById_:()=>existing,
    writeAuditLog_:()=>{calls++;if(calls===1)throw new Error('normal audit failed');return true;}
  }));
  const result=api('P-1',{Assignment_ID:'WASG-0007',Employee_Name:'New Name',Workload_Allocation_Pct:50,Assignment_Status:'Active'});
  assert.equal(result.outcome,'uncertain');assert.equal(result.operation,'UPDATE_TEAM_WORKLOAD');
  assert.equal(result.failedStage,'UPDATE_TEAM_WORKLOAD audit written');
  assert.deepEqual(Array.from(result.completedStages),['Assignment record updated']);
  assert.equal(result.journaled,true);assert.equal(calls,2);
});
test('Team Workload delete audit failure reports deleted row as uncertain and journals recovery evidence',()=>{
  let deleted=false,calls=0;
  const existing={Assignment_ID:'WASG-0009',Assigned_Project_ID:'P-1',Employee_Name:'Test',Workload_Allocation_Pct:25,Assignment_Status:'Active',_rowIndex:9};
  const api=loadTeamWorkloadApi('apiDeleteTeamWorkloadAssignment',teamWorkloadFailureGlobals({
    findRecordRowById_:()=>existing,
    getMasterSpreadsheet_:()=>({getSheetByName:()=>({deleteRow:()=>{deleted=true;}})}),
    writeAuditLog_:()=>{calls++;if(calls===1)throw new Error('delete audit failed');return true;}
  }));
  const result=api('P-1','WASG-0009');
  assert.equal(deleted,true);assert.equal(result.outcome,'uncertain');assert.equal(result.operation,'DELETE_TEAM_WORKLOAD');
  assert.equal(result.failedStage,'DELETE_TEAM_WORKLOAD audit written');
  assert.deepEqual(Array.from(result.completedStages),['Assignment row deleted']);
  assert.equal(result.journaled,true);assert.equal(calls,2);
});
test('Team Workload frontend refreshes after uncertain responses and transport failures',()=>{
  const submit=extractFunction(html,'submitWorkloadForm'),remove=extractFunction(html,'deleteWorkloadAssignment');
  assert.match(submit,/partialFailure === true && res\.outcome === 'uncertain'/);
  assert.match(submit,/withFailureHandler\(err => \{[\s\S]*openTeamWorkloadModule\(\);[\s\S]*refreshAll\(\);/);
  assert.match(remove,/partialFailure && res\.outcome === 'uncertain'/);
  assert.match(remove,/withFailureHandler\(err => \{[\s\S]*openTeamWorkloadModule\(\);[\s\S]*refreshAll\(\);/);
});
