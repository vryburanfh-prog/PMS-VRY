'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProjectProvisioningProject.gs'), 'utf8');
const EXPECTED_HASH = '984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51';
const PROJECT_NAMES = ['Escalations','Module','Activity','Task','Schedule_Dependencies','Project_Baselines','Progress_Updates','Milestones','Deliverables','Permits','Risks','Issues','Repository_Links','Weekly_Reports','Team_Workload','Approvals','Procurement_Logistics','Financial_Monitoring','PMO_Snapshots','Project_Database_Metadata','Project_Event_Outbox'];
const METADATA_HEADERS = ['Project_ID','Project_Database_ID','Schema_Family','Schema_Contract_Version','Schema_Manifest_Hash','Initializer_Version','Initialized_At','Initialized_By','Created_At','Created_By'];
const OUTBOX_HEADERS = ['Event_ID','Operation_ID','Event_Sequence','Project_ID','Project_Database_ID','Entity_Type','Record_ID','Event_Type','Event_Version','Actor_User_ID','Actor_Email','Occurred_At','Previous_Value_JSON','Updated_Value_JSON','Reason','Event_Hash','Mutation_Status','Prepared_At','Committed_At','Aborted_At','Delivery_Status','Delivery_Attempts','Last_Attempt_At','Delivered_At','Central_Audit_ID','Last_Error_Code','Last_Error_At'];
function buildManifest() {
  const tabs = PROJECT_NAMES.map((name, i) => ({name, required:true, headers: name==='Project_Database_Metadata'?METADATA_HEADERS.slice():name==='Project_Event_Outbox'?OUTBOX_HEADERS.slice():Array.from({length:i===0?12:18},(_,j)=>`${name}_H${j+1}`)}));
  assert.equal(tabs.reduce((n,t)=>n+t.headers.length,0),373);
  return {schemaFamily:'V9',databaseRole:'PROJECT',contractVersion:'PMS_PROJECT_V2',tabs,tabCount:21,headerCount:373,manifestHash:EXPECTED_HASH};
}
class Sheet {
  constructor(name,onWrite) { this.name=name; this.onWrite=onWrite; this.rows=[['']]; this.frozen=0; this.hidden=false; this.protections=[]; }
  getName(){return this.name;} setName(n){this.name=n;}
  getLastRow(){let last=0;this.rows.forEach((r,i)=>{if(r.some(v=>v!==''&&v!==null&&v!==undefined))last=i+1;});return last;}
  getLastColumn(){let max=0;this.rows.forEach(r=>r.forEach((v,i)=>{if(v!==''&&v!==null&&v!==undefined)max=Math.max(max,i+1);}));return max;}
  getRange(row,col,nr,nc){const s=this;return {
    setValues(values){if(s.onWrite)s.onWrite(s,row,col,values);values.forEach((r,ri)=>{const target=row-1+ri;s.rows[target]=s.rows[target]||[];for(let ci=0;ci<nc;ci++)s.rows[target][col-1+ci]=r[ci];});},
    getValues(){return Array.from({length:nr},(_,ri)=>Array.from({length:nc},(_,ci)=>(s.rows[row-1+ri]||[])[col-1+ci]??''));},
    getDisplayValues(){return this.getValues().map(r=>r.map(v=>v instanceof Date?v.toISOString():String(v??'')));},
    getFormulas(){return Array.from({length:nr},()=>Array(nc).fill(''));}
  };}
  setFrozenRows(n){this.frozen=n;} getFrozenRows(){return this.frozen;}
  isSheetHidden(){return this.hidden;} getProtections(){return this.protections.slice();}
}
class Spreadsheet {
  constructor(id,onWrite){this.id=id;this.onWrite=onWrite;this.sheets=[new Sheet('Sheet1',onWrite)];}
  getId(){return this.id;} getSheets(){return this.sheets.slice();}
  getSheetByName(n){return this.sheets.find(s=>s.name===n)||null;}
  insertSheet(n){if(this.getSheetByName(n))throw Error('duplicate sheet');const s=new Sheet(n,this.onWrite);this.sheets.push(s);return s;}
}
function harness(opts={}) {
  const projectManifest=buildManifest();
  const centralHeaders=['Journal_Entry_ID','Operation_ID','Step_Sequence','Request_Key','Request_Fingerprint','Operation_Type','Project_ID','Project_Database_ID','Spreadsheet_ID','Step_Name','Step_Status','Attempt_Number','Actor_User_ID','Actor_Email','Started_At','Completed_At','Correlation_ID','Result_Code','Error_Code','Error_Message_Redacted','Evidence_Reference','Reconciliation_Status','Reconciled_By','Reconciled_At'];
  const centralManifest={tabs:[{name:'Database_Operation_Journal',headers:centralHeaders}]};
  const operation='OP-1', projectId='PRJ-001', dbId='PDB-1', fileId='FILE-1', actorId='USR-1', email='creator@example.com';
  const stepNames=['REQUEST_VALIDATED','CENTRAL_RESERVATION_STARTED','PROJECT_RECORD_CREATED','CREATOR_ASSIGNMENT_CREATED','REGISTRY_RESERVED','DRIVE_CREATE_STARTED','DRIVE_FILE_IDENTIFIED','DRIVE_FILE_PLACED_AND_MARKED'];
  const journal=stepNames.map((Step_Name,i)=>({Journal_Entry_ID:`JRN-${i+1}`,Operation_ID:operation,Step_Sequence:i+1,Request_Key:'request-001',Request_Fingerprint:'a'.repeat(64),Operation_Type:'PROJECT_PROVISION',Project_ID:projectId,Project_Database_ID:dbId,Spreadsheet_ID:i>=6?fileId:'',Step_Name,Step_Status:'COMPLETED',Attempt_Number:1,Actor_User_ID:actorId,Actor_Email:email}));
  const project={Project_ID:projectId,Created_At:'2026-12-01T00:00:00.000Z'};
  const assignment={Project_ID:projectId,User_ID:actorId,User_Email:email,Assignment_Status:'Active',Is_Active:'TRUE'};
  const registry={Project_ID:projectId,Project_Database_ID:dbId,Spreadsheet_ID:fileId,Lifecycle_State:'INITIALIZING',Verification_Status:'PENDING',Provisioning_Operation_ID:operation,Last_Operation_ID:operation,Last_Operation_Status:'IN_PROGRESS',Schema_Family:'V9',Schema_Contract_Version:'PMS_PROJECT_V2',Schema_Manifest_Hash:EXPECTED_HASH};
  const tables={Database_Operation_Journal:journal,Project_Database_Registry:[registry],Projects:[project],Project_Assignments:[assignment]};
  const centralSheet={getLastRow:()=>tables.Database_Operation_Journal.length+1,getRange(row,col,nr,nc){return {setValues(values){values.forEach(v=>{const rec={};centralHeaders.forEach((h,i)=>rec[h]=v[i]??'');tables.Database_Operation_Journal.push(rec);if(opts.corruptJournalReadbackField)rec[opts.corruptJournalReadbackField]='CORRUPTED';});}};}};
  const centralContext={kind:'CENTRAL',spreadsheet:{getSheetByName:n=>n==='Database_Operation_Journal'?centralSheet:null},spreadsheetId:'CENTRAL'};
  let sheetWriteCount=0, flushCount=0;
  const onSheetWrite=(sheet,row,col,values)=>{sheetWriteCount++;if(opts.failSheetWriteAt===sheetWriteCount)throw Error('SIMULATED_SHEET_WRITE_FAILURE');if(opts.corruptMetadata&&sheet.name==='Project_Database_Metadata'&&row===2)values[0][0]='CORRUPTED';};
  const spreadsheet=new Spreadsheet(fileId,onSheetWrite);
  const marker={markerVersion:1,Project_ID:projectId,Project_Database_ID:dbId,Operation_ID:operation,Schema_Family:'V9',Schema_Contract_Version:'PMS_PROJECT_V2',Schema_Manifest_Hash:EXPECTED_HASH};
  const file={getId:()=>fileId,getMimeType:()=>opts.wrongMime?'application/pdf':'application/vnd.google-apps.spreadsheet',getName:()=>`PMS-VRY-PROJECT-DB__${projectId}__${dbId}__${operation}`,getDescription:()=>JSON.stringify(opts.badMarker?{...marker,Project_ID:'PRJ-OTHER'}:marker),getParents:()=>{let used=false;return {hasNext:()=>!used,next:()=>{used=true;return {getId:()=>opts.wrongFolder?'OTHER':'FOLDER-1'};}};}};
  let uuid=0;
  const sandbox={
    WeakSet,Object,Array,String,Number,Date,JSON,Math,RegExp,Error,
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='PMS_PROJECT_DATABASE_FOLDER_ID'?'FOLDER-1':'FOLDER-V1'})},
    DriveApp:{getFileById:()=>file,getFolderById:()=>({getId:()=> 'FOLDER-1'})},
    SpreadsheetApp:{openById:()=>spreadsheet,flush(){flushCount++;if(opts.failFlushAt===flushCount)throw Error('SIMULATED_FLUSH_FAILURE');},ProtectionType:{SHEET:'SHEET',RANGE:'RANGE'}},
    Session:{getEffectiveUser:()=>({getEmail:()=>email})},Utilities:{getUuid:()=>`UUID-${++uuid}`},
    withPmsProjectProvisioningCentralLock_:fn=>fn(),
    assertPmsDatabaseContext_:(c,role)=>{if(c!==centralContext||c.kind!==role)throw Error('DATABASE_CONTEXT_UNTRUSTED');return c;},
    assertPmsAuthenticatedUserContext_:u=>{if(!u||!u.__trusted)throw Error('CENTRAL_AUTH_CONTEXT_UNTRUSTED');return u;},
    getPmsDatabaseRoleManifest_:role=>role==='PROJECT'?projectManifest:centralManifest,
    validatePmsDatabaseRoleManifest_:m=>({valid:true,manifestHash:m.manifestHash}),
    getPmsContextTableRecords_:(c,name)=>tables[name]||[]
  };
  const actor={__trusted:true,email,isAdmin:false,permissions:{Projects:{create:true}},user:{userId:actorId}};
  vm.createContext(sandbox);new vm.Script(source).runInContext(sandbox);
  const descriptor=opts.deferDescriptor?null:sandbox.createPmsProjectProvisioningProjectDescriptor_(centralContext,actor,operation);
  return {sandbox,descriptor,spreadsheet,tables,centralContext,actor,projectManifest};
}

test('creates factory-authentic descriptor only from fresh CENTRAL and Drive evidence',()=>{
 const h=harness();assert.ok(Object.isFrozen(h.descriptor));assert.throws(()=>h.sandbox.assertPmsProjectProvisioningProjectDescriptor_(JSON.parse(JSON.stringify(h.descriptor))),/DESCRIPTOR_UNTRUSTED/);
});
test('initializes exactly 21 PROJECT V2 tabs, 373 headers and one metadata row',()=>{
 const h=harness();const result=h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor);
 assert.equal(result.outcome,'INITIALIZED_PENDING_VERIFICATION');assert.equal(result.tabCount,21);assert.equal(result.headerCount,373);
 assert.equal(h.spreadsheet.getSheets().length,21);assert.equal(h.spreadsheet.getSheetByName('Project_Database_Metadata').getLastRow(),2);
 assert.equal(h.spreadsheet.getSheetByName('Project_Event_Outbox').getLastRow(),1);
 assert.deepEqual(h.tables.Database_Operation_Journal.slice(-3).map(r=>r.Step_Name),['PROJECT_MANIFEST_INITIALIZATION_STARTED','PROJECT_METADATA_WRITTEN','PROJECT_MANIFEST_INITIALIZED']);
});
test('rejects nonblank default sheet before journal or workbook mutation',()=>{
 const h=harness();h.spreadsheet.sheets[0].rows=[['existing data']];
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/DEFAULT_SHEET_UNSAFE/);
 assert.equal(h.spreadsheet.getSheets().length,1);assert.equal(h.tables.Database_Operation_Journal.length,8);
});
test('rejects wrong configured folder without creating a descriptor',()=>{
 const h=harness({wrongFolder:true,deferDescriptor:true});
 assert.throws(()=>h.sandbox.createPmsProjectProvisioningProjectDescriptor_(h.centralContext,h.actor,'OP-1'),/DRIVE_FOLDER_MISMATCH/);
});
test('read-only verifier detects extra tab and does not mutate workbook or journal',()=>{
 const h=harness();h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor);
 const before=h.tables.Database_Operation_Journal.length;h.spreadsheet.insertSheet('Unexpected');
 const result=h.sandbox.verifyPmsProjectProvisioningProjectDatabase_(h.descriptor);
 assert.equal(result.valid,false);assert.ok(result.errors.includes('TAB_ORDER_OR_MEMBERSHIP_MISMATCH'));
 assert.equal(h.tables.Database_Operation_Journal.length,before);assert.equal(h.spreadsheet.getSheets().length,22);assert.equal(result.readOnly,true);
});
test('descriptor rejects stale CENTRAL lifecycle before initialization',()=>{
 const h=harness();h.tables.Project_Database_Registry[0].Lifecycle_State='ACTIVE';
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/CENTRAL_STATE_CHANGED/);
 assert.equal(h.spreadsheet.getSheets().length,1);
});
test('repeated initializer call is blocked without duplicating metadata or journal steps',()=>{
 const h=harness();h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor);
 const metadata=h.spreadsheet.getSheetByName('Project_Database_Metadata').getRange(2,1,1,10).getValues();
 const journalCount=h.tables.Database_Operation_Journal.length;
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/INITIALIZATION_ALREADY_ATTEMPTED/);
 assert.equal(h.tables.Database_Operation_Journal.length,journalCount);
 assert.deepEqual(h.spreadsheet.getSheetByName('Project_Database_Metadata').getRange(2,1,1,10).getValues(),metadata);
});
test('verifier detects metadata identity corruption and does not repair it',()=>{
 const h=harness();h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor);
 const metadata=h.spreadsheet.getSheetByName('Project_Database_Metadata');metadata.getRange(2,1,1,10).setValues([['PRJ-WRONG','PDB-1','V9','PMS_PROJECT_V2',EXPECTED_HASH,'MDB07-06E3_V1','2026-12-01T00:00:00.000Z','creator@example.com','2026-12-01T00:00:00.000Z','creator@example.com']]);
 const before=metadata.getRange(2,1,1,10).getValues();const journalCount=h.tables.Database_Operation_Journal.length;
 const result=h.sandbox.verifyPmsProjectProvisioningProjectDatabase_(h.descriptor);
 assert.equal(result.valid,false);assert.ok(result.errors.some(e=>e.includes('METADATA_BINDING_MISMATCH:Project_ID')));
 assert.deepEqual(metadata.getRange(2,1,1,10).getValues(),before);assert.equal(h.tables.Database_Operation_Journal.length,journalCount);
});
test('descriptor fails closed for incorrect Drive MIME type and marker identity',()=>{
 const badMime=harness({wrongMime:true,deferDescriptor:true});
 assert.throws(()=>badMime.sandbox.createPmsProjectProvisioningProjectDescriptor_(badMime.centralContext,badMime.actor,'OP-1'),/FILE_TYPE_OR_ID_MISMATCH/);
 const badMarker=harness({badMarker:true,deferDescriptor:true});
 assert.throws(()=>badMarker.sandbox.createPmsProjectProvisioningProjectDescriptor_(badMarker.centralContext,badMarker.actor,'OP-1'),/DRIVE_MARKER_MISMATCH/);
});
test('source does not create Drive files or use active spreadsheet fallback',()=>{
 assert.doesNotMatch(source,/DriveApp\.createFile|SpreadsheetApp\.getActiveSpreadsheet|getActiveSpreadsheet\s*\(/);
 assert.match(source,/SpreadsheetApp\.openById\(spreadsheetId\)/);
});

test('header write failure stops at step 9 and does not attempt automatic retry',()=>{
 const h=harness({failSheetWriteAt:1});
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/SIMULATED_SHEET_WRITE_FAILURE/);
 assert.equal(h.tables.Database_Operation_Journal.length,9);assert.equal(h.spreadsheet.getSheets().length,1);
 assert.equal(h.spreadsheet.getSheets()[0].getName(),'Escalations');
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/INITIALIZATION_ALREADY_ATTEMPTED/);
 assert.equal(h.tables.Database_Operation_Journal.length,9);
});
test('flush failure after metadata write does not append completion journal steps or retry',()=>{
 const h=harness({failFlushAt:2});
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/SIMULATED_FLUSH_FAILURE/);
 assert.equal(h.tables.Database_Operation_Journal.length,9);
 assert.equal(h.tables.Database_Operation_Journal.at(-1).Step_Name,'PROJECT_MANIFEST_INITIALIZATION_STARTED');
 assert.equal(h.spreadsheet.getSheetByName('Project_Database_Metadata').getLastRow(),2);
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/INITIALIZATION_ALREADY_ATTEMPTED/);
});
test('metadata read-back mismatch stops before journal step 10',()=>{
 const h=harness({corruptMetadata:true});
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/METADATA_READBACK_MISMATCH:Project_ID/);
 assert.equal(h.tables.Database_Operation_Journal.length,9);
 assert.equal(h.tables.Database_Operation_Journal.at(-1).Step_Name,'PROJECT_MANIFEST_INITIALIZATION_STARTED');
});

test('journal append read-back rejects corruption in any manifest-owned field',()=>{
 const h=harness({corruptJournalReadbackField:'Request_Fingerprint'});
 assert.throws(()=>h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor),/JOURNAL_READBACK_MISMATCH:Request_Fingerprint/);
 assert.equal(h.tables.Database_Operation_Journal.length,9);
 assert.equal(h.tables.Database_Operation_Journal.at(-1).Step_Name,'PROJECT_MANIFEST_INITIALIZATION_STARTED');
});
test('descriptor revalidation rejects post-factory journal identity mutation',()=>{
 const h=harness();h.tables.Database_Operation_Journal[1].Actor_User_ID='USR-TAMPERED';
 assert.throws(()=>h.sandbox.assertPmsProjectProvisioningProjectDescriptor_(h.descriptor),/JOURNAL_IDENTITY_MISMATCH:Actor_User_ID/);
});
test('descriptor revalidation rejects registry Last_Operation_ID drift',()=>{
 const h=harness();h.tables.Project_Database_Registry[0].Last_Operation_ID='OP-OTHER';
 assert.throws(()=>h.sandbox.assertPmsProjectProvisioningProjectDescriptor_(h.descriptor),/CENTRAL_STATE_CHANGED/);
});
test('descriptor revalidation checks identity across newly appended E3 steps',()=>{
 const h=harness();h.sandbox.initializePmsProjectProvisioningProjectDatabase_(h.descriptor);
 h.tables.Database_Operation_Journal[9].Request_Key='request-other';
 assert.throws(()=>h.sandbox.verifyPmsProjectProvisioningProjectDatabase_(h.descriptor),/JOURNAL_IDENTITY_MISMATCH:Request_Key/);
});
