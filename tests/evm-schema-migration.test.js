'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const codeSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const schemas = {
 EVM_COST_BASELINES: ['Cost_Baseline_ID','Project_ID','Baseline_Revision','Status','Currency_Code','Budget_At_Completion','Time_Phased_Periods_JSON','Definition_Hash','Source_Change_Request_ID','Approved_By','Approved_At','Record_Revision'],
 EVM_EARNED_VALUE_EVIDENCE: ['EV_Evidence_ID','Project_ID','Cost_Baseline_ID','Baseline_Revision','Control_Period','Evidence_Date','Measurement_Method','Earned_Value_Amount','Currency_Code','Evidence_Document_IDs_JSON','Approval_Status','Approved_By','Approved_At'],
 EVM_ACTUAL_COSTS: ['Actual_Cost_ID','Project_ID','Cost_Baseline_ID','Baseline_Revision','Cost_Date','Control_Period','Actual_Cost_Amount','Currency_Code','Evidence_Document_IDs_JSON','Approval_Status','Approved_By','Approved_At'],
 EVM_PERIOD_CONTROLS: ['EVM_Control_ID','Project_ID','Cost_Baseline_ID','Baseline_Revision','Control_Period','Period_Start','Period_End','As_Of_Date','Currency_Code','Measurement_Method','Declared_EV_Evidence_Count','Declared_Earned_Value_Total','Declared_Actual_Cost_Count','Declared_Actual_Cost_Total','Reconciliation_Note','Evidence_Document_IDs_JSON','Status','Submitted_By','Submitted_At','Approved_By','Approved_At','Record_Revision'],
 EVM_PERIOD_SNAPSHOTS: ['EVM_Period_ID','Project_ID','Cost_Baseline_ID','Baseline_Revision','Control_Period','Period_Start','Period_End','As_Of_Date','Measurement_Method','Metric_Basis','Earned_Value_Evidence_IDs_JSON','Actual_Cost_Record_IDs_JSON','Currency_Code','Planned_Value','Earned_Value','Actual_Cost','Schedule_Performance_Index','Cost_Performance_Index','Forecast_Method','Calculated_By','Calculated_At']
};

test('EVM source tables are registered in DB_CONFIG', () => {
 const names={EVM_COST_BASELINES:'EVM_Cost_Baselines',EVM_EARNED_VALUE_EVIDENCE:'EVM_Earned_Value_Evidence',EVM_ACTUAL_COSTS:'EVM_Actual_Costs',EVM_PERIOD_SNAPSHOTS:'EVM_Period_Snapshots'};
 Object.entries(names).forEach(([key,value])=>assert.ok(databaseSource.includes(key+": '"+value+"'")));
});

test('backup-first additive migration provisions required EVM fields', () => {
 assert.ok(databaseSource.includes('function runPMSecurityMigration_()'));
 assert.ok(databaseSource.includes('makeCopy(backupName)'));
 Object.entries(schemas).forEach(([key,fields])=>{
  const start=databaseSource.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.'+key+', [');
  assert.notEqual(start,-1,'missing migration schema for '+key);
  const end=databaseSource.indexOf('], true);',start);
  assert.ok(end>start,'unterminated migration schema for '+key);
  const block=databaseSource.slice(start,end);
  fields.forEach(field=>assert.ok(block.includes("'"+field+"'"),key+' missing '+field));
 });
});

test('database reset includes additive EVM tables when present', () => {
 const start=codeSource.indexOf('var phase3ResetTabs = [');
 assert.notEqual(start,-1);
 const end=codeSource.indexOf('];',start);
 const block=codeSource.slice(start,end);
 Object.keys(schemas).forEach(key=>assert.ok(block.includes('DB_CONFIG.TABS.'+key)));
});

test('EVM data sources remain separate from aggregate Financial Monitoring totals', () => {
 assert.ok(databaseSource.includes('Governed EVM source records are separate from aggregate Financial_Monitoring'));
 assert.ok(databaseSource.includes('DB_CONFIG.TABS.EVM_ACTUAL_COSTS'));
 assert.ok(databaseSource.includes('DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE'));
});

test('EVM cost baseline migration includes immutable definition hash column', () => {
 assert.ok(databaseSource.includes("'Definition_Hash'"));
});
