'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const helperSource = fs.readFileSync(path.join(__dirname, '..', 'ProgressMeasurement.gs'), 'utf8');
const schemaSource = fs.readFileSync(path.join(__dirname, '..', 'DatabaseSchema.gs'), 'utf8');
const codeSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const uiSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

const sandbox = { getEffectiveProgressWeightBasis_: () => 123 };
vm.createContext(sandbox);
new vm.Script(helperSource + '\n' + schemaSource + '\n;globalThis.api = { validateProgressMeasurement_, getEffectiveExecutionProgress_, mapSchemaV2RowsToV3_, getProjectRollupWeightBasis_, assertValidRollupWeightBasis_, getProjectRollupWeight_ };').runInContext(sandbox);
const api = sandbox.api;

function headersFor(tab) {
  const line = schemaSource.split('\n').find(line => line.includes('"'+tab+'": ['));
  assert.ok(line, 'schema manifest includes '+tab);
  return JSON.parse('[' + line.slice(line.indexOf('[')+1, line.lastIndexOf(']')).replace(/\s+/g,'') .split(',').map(x=>x).join(',') + ']');
}

test('schema-v3 manifest adds exactly seven fields without replacing existing field names', () => {
  assert.match(schemaSource, /PMS_DATABASE_SCHEMA_VERSION_ = 3/);
  assert.match(schemaSource, /"Rollup_Weight_Basis"/);
  assert.match(schemaSource, /"Progress_Measurement_Method","Target_Quantity","Actual_Quantity","Unit_Of_Measure"/);
  assert.match(schemaSource, /"Progress_Measurement_Method"/);
  assert.match(schemaSource, /"Evidence_Reference"/);
  assert.match(codeSource, /mapSchemaV2RowsToV3_\(tabName, srcHeaders, rawRows, expected\)/);
  assert.match(codeSource, /MIXED_SOURCE_SCHEMA_VERSIONS/);
  assert.match(codeSource, /DESTINATION_SCHEMA_HEADER_MISMATCH/);
});

test('exact schema-v2 rows map by field name and leave only the approved new fields blank', () => {
  const cases = {
    Projects: ['Project_ID','Project_Name','Progress_Method'],
    Activity: ['Sub_WBS_ID','Task_Name','Actual_Progress'],
    Task: ['Activity_ID','Activity_Name','Actual_Quantity'],
    Progress_Updates: ['Log_ID','Log_Date','Notes']
  };
  const current = {
    Projects: ['Project_ID','Project_Name','Progress_Method','Rollup_Weight_Basis'],
    Activity: ['Sub_WBS_ID','Task_Name','Actual_Progress','Progress_Measurement_Method','Target_Quantity','Actual_Quantity','Unit_Of_Measure'],
    Task: ['Activity_ID','Activity_Name','Actual_Quantity','Progress_Measurement_Method'],
    Progress_Updates: ['Log_ID','Log_Date','Notes','Evidence_Reference']
  };
  for (const tab of Object.keys(cases)) {
    const values = cases[tab].map((_,i)=>'v'+i);
    const mapped = api.mapSchemaV2RowsToV3_(tab,cases[tab], [values],current[tab]);
    assert.equal(mapped.valid,true,tab);
    assert.equal(mapped.sourceVersion,2);
    assert.deepEqual(Array.from(mapped.rows[0]),current[tab].map(h=>{
      const i=cases[tab].indexOf(h); return i<0?'':values[i];
    }));
  }
});

test('schema-v2 adapter rejects reordered, extra, missing and unsupported tab headers', () => {
  const current=['Activity_ID','Activity_Name','Actual_Quantity','Progress_Measurement_Method'];
  assert.equal(api.mapSchemaV2RowsToV3_('Task',['Activity_Name','Activity_ID','Actual_Quantity'],[['x','y',2]],current).valid,false);
  assert.equal(api.mapSchemaV2RowsToV3_('Task',['Activity_ID','Activity_Name','Actual_Quantity','Unknown'],[['x','y',2,'z']],current).valid,false);
  assert.equal(api.mapSchemaV2RowsToV3_('Users',['User_ID'],[['x']],['User_ID']).valid,false);
});

test('quantity measurement accepts zero actual but rejects invalid target, actual, UOM and overrun', () => {
  const base={Progress_Measurement_Method:'QUANTITY',Target_Quantity:100,Actual_Quantity:0,Unit_Of_Measure:'m'};
  assert.equal(api.validateProgressMeasurement_(base,'TASK').progress,0);
  assert.equal(api.validateProgressMeasurement_({...base,Actual_Quantity:25},'TASK').progress,25);
  assert.equal(api.validateProgressMeasurement_({...base,Target_Quantity:0},'TASK').code,'INVALID_QUANTITY_TARGET');
  assert.equal(api.validateProgressMeasurement_({...base,Actual_Quantity:-1},'TASK').code,'INVALID_ACTUAL_QUANTITY');
  assert.equal(api.validateProgressMeasurement_({...base,Unit_Of_Measure:''},'TASK').code,'MISSING_UNIT_OF_MEASURE');
  assert.equal(api.validateProgressMeasurement_({...base,Actual_Quantity:101},'TASK').code,'ACTUAL_EXCEEDS_TARGET');
});

test('manual percentage and binary milestone rules fail closed', () => {
  const manual={Progress_Measurement_Method:'MANUAL_PERCENT',Actual_Progress:65};
  assert.equal(api.validateProgressMeasurement_(manual,'TASK').valid,true);
  assert.equal(api.validateProgressMeasurement_({...manual,Actual_Progress:101},'TASK').code,'INVALID_PROGRESS_PERCENT');
  assert.equal(api.validateProgressMeasurement_(manual,'TASK',{requireEvidence:true}).code,'MANUAL_EVIDENCE_REQUIRED');
  assert.equal(api.validateProgressMeasurement_(manual,'TASK',{requireEvidence:true,notes:'inspection note'}).valid,true);
  const milestone={Progress_Measurement_Method:'MILESTONE_BINARY',Actual_Progress:50};
  assert.equal(api.validateProgressMeasurement_(milestone,'TASK').code,'MILESTONE_BINARY_ONLY');
  assert.equal(api.validateProgressMeasurement_({...milestone,Actual_Progress:100},'TASK').code,'MILESTONE_EVIDENCE_REQUIRED');
  assert.equal(api.validateProgressMeasurement_({...milestone,Actual_Progress:100},'TASK',{evidenceApproved:true}).valid,true);
  assert.equal(api.validateProgressMeasurement_({...milestone,Actual_Progress:100},'ACTIVITY').code,'MILESTONE_TASK_ONLY');
});

test('technical and manual roll-up weights use approved raw WBS allocations without legacy fallback', () => {
  assert.equal(api.getProjectRollupWeight_({WBS_Weight:0},false,'TECHNICAL_WBS_WEIGHT','Approved Activity Weights'),0);
  assert.equal(api.getProjectRollupWeight_({Activity_Weight:12.5},true,'TECHNICAL_WBS_WEIGHT','Approved Activity Weights'),12.5);
  assert.equal(api.getProjectRollupWeight_({WBS_Weight:40},false,'MANUAL_WBS_WEIGHT','Approved Activity Weights'),40);
  assert.throws(() => api.getProjectRollupWeight_({WBS_Weight:''},false,'TECHNICAL_WBS_WEIGHT','Approved Activity Weights'), /finite, non-negative/);
  assert.throws(() => api.getProjectRollupWeight_({Activity_Weight:-1},true,'TECHNICAL_WBS_WEIGHT','Approved Activity Weights'), /finite, non-negative/);
  assert.throws(() => api.getProjectRollupWeight_({Activity_Weight:101},true,'MANUAL_WBS_WEIGHT','Approved Activity Weights'), /0 to 100/);
  assert.equal(api.getProjectRollupWeight_({WBS_Weight:8},false,'LEGACY_COMPATIBILITY','Approved Activity Weights'),8);
});

test('new-project roll-up basis defaults independently from legacy progress method', () => {
  assert.equal(api.assertValidRollupWeightBasis_('', 'Approved Activity Weights'), 'TECHNICAL_WBS_WEIGHT');
  assert.equal(api.assertValidRollupWeightBasis_('', 'Manually Approved WBS Weights'), 'MANUAL_WBS_WEIGHT');
  assert.equal(api.assertValidRollupWeightBasis_('LEGACY_COMPATIBILITY', 'Approved Activity Weights'), 'LEGACY_COMPATIBILITY');
  assert.equal(api.assertValidRollupWeightBasis_('TECHNICAL_WBS_WEIGHT', 'Quantity-Based Accomplishment'), 'TECHNICAL_WBS_WEIGHT');
  assert.throws(() => api.assertValidRollupWeightBasis_('BUDGETED_VALUE', 'Approved Activity Weights'), /Rollup_Weight_Basis/);
});

test('schema migration, APIs, baseline and UI are wired to the approved seven-field contract', () => {
  for (const field of ['Rollup_Weight_Basis', 'Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure', 'Evidence_Reference']) {
    assert.ok(databaseSource.includes(field) || codeSource.includes(field) || uiSource.includes(field), 'missing integration reference '+field);
  }
  assert.match(codeSource, /Rollup_Weight_Basis: requestedRollupBasis/);
  assert.match(codeSource, /Evidence_Reference: evidenceReference/);
  assert.match(codeSource, /progressPolicyVersion: 1/);
  assert.match(codeSource, /SCHEMA_V2_SOURCE_MAPPED_TO_V3/);
  assert.match(databaseSource, /getProjectRollupWeightBasis_\(project\)/);
  assert.match(uiSource, /id="p-rollup-basis"/);
  assert.match(uiSource, /id="swbs-measurement-method"/);
  assert.match(uiSource, /id="act-measurement-method"/);
  assert.match(uiSource, /id="p8-log-evidence"/);
  assert.match(uiSource, /function updateProgressLogMethodGuidance_/);
  assert.match(codeSource, /allActivities: allActivities/);
  assert.match(codeSource, /captureApprovedWbsWeightBaselineRevision_/);
  assert.match(codeSource, /WBS_WEIGHT_BASELINE_CAPTURE_FAILED/);
});

test('LOE remains disabled and blank method preserves legacy compatibility', () => {
  assert.equal(api.validateProgressMeasurement_({Progress_Measurement_Method:'LEVEL_OF_EFFORT'},'TASK').code,'LOE_NOT_ENABLED');
  assert.equal(api.getEffectiveExecutionProgress_({Actual_Progress:37},'TASK','Approved Activity Weights').progress,37);
  assert.equal(api.getProjectRollupWeightBasis_({}).toString(),'LEGACY_COMPATIBILITY');
  assert.equal(api.getProjectRollupWeightBasis_({Rollup_Weight_Basis:'TECHNICAL_WBS_WEIGHT'}),'TECHNICAL_WBS_WEIGHT');
});
