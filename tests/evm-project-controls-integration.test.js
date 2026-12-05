'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { buildPmsProjectControlsReportFromApi } = require('../src/pms-project-controls');

const evmSource = fs.readFileSync(path.join(__dirname, '..', 'EVM.gs'), 'utf8');
const codeSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extract(source, name) {
 const start = source.indexOf('function ' + name + '(');
 assert.notEqual(start, -1, name + ' must exist');
 const open = source.indexOf('{', start);
 let depth = 0;
 for (let i=open;i<source.length;i++) {
  if(source[i]==='{') depth++;
  if(source[i]==='}') { depth--; if(depth===0) return source.slice(start,i+1); }
 }
 throw new Error('unterminated '+name);
}

test('EVM project-controls adapter returns the latest snapshot for the latest approved baseline', () => {
 const baseline = {
  Cost_Baseline_ID:'CB-2',Project_ID:'P-1',Baseline_Revision:2,Status:'Approved',
  Currency_Code:'PHP',Budget_At_Completion:1000,
  Time_Phased_Periods_JSON:JSON.stringify([
   {controlPeriod:'2026-12',startDate:'2026-12-01',endDate:'2026-12-31',plannedValue:400},
   {controlPeriod:'2027-01',startDate:'2027-01-01',endDate:'2027-01-31',plannedValue:600}
  ])
 };
 const snapshots = [
  {EVM_Period_ID:'EVM-1',Project_ID:'P-1',Cost_Baseline_ID:'CB-2',Baseline_Revision:2,Control_Period:'2026-12',Period_Start:'2026-12-01',Period_End:'2026-12-31',As_Of_Date:'2026-12-31',Measurement_Method:'Weighted Milestones',Currency_Code:'PHP',Earned_Value_Evidence_IDs_JSON:'["EV-1"]',Planned_Value:400,Earned_Value:300,Actual_Cost:250,Metric_Basis:'Cumulative-to-date at approved period-end status date',Forecast_Method:'BAC / cumulative CPI',Status:'Calculated',Calculated_At:'2026-12-31T12:00:00Z'},
  {EVM_Period_ID:'EVM-2',Project_ID:'P-1',Cost_Baseline_ID:'CB-2',Baseline_Revision:2,Control_Period:'2027-01',Period_Start:'2027-01-01',Period_End:'2027-01-31',As_Of_Date:'2027-01-31',Measurement_Method:'Weighted Milestones',Currency_Code:'PHP',Earned_Value_Evidence_IDs_JSON:'["EV-1","EV-2"]',Planned_Value:1000,Earned_Value:800,Actual_Cost:700,Schedule_Performance_Index:0.8,Cost_Performance_Index:800/700,Estimate_At_Completion:875,Estimate_To_Complete:175,Variance_At_Completion:125,Metric_Basis:'Cumulative-to-date at approved period-end status date',Forecast_Method:'BAC / cumulative CPI',Status:'Calculated',Calculated_At:'2027-01-31T12:00:00Z'}
 ];
 const fn=extract(evmSource,'buildLatestApprovedEvmPeriodForProject_');
 const context={
  evmGetLatestApprovedBaseline_: pid=>{assert.equal(pid,'P-1');return baseline;},
  DB_CONFIG:{TABS:{EVM_PERIOD_SNAPSHOTS:'EVM_Period_Snapshots'}},
  getTableRecords_:tab=>{assert.equal(tab,'EVM_Period_Snapshots');return snapshots;}
 };
 const result=vm.runInNewContext('('+fn+')',context)('P-1');
 assert.equal(result.snapshotId,'EVM-2');
 assert.equal(result.baseline.revision,2);
 assert.equal(result.pv,1000);
 assert.equal(result.ev,800);
 assert.equal(result.ac,700);
 assert.equal(result.earnedValueSourceComplete,true);
});

test('project-controls endpoint includes EVM only when schedule and finance permissions are both granted', () => {
 const fn=extract(codeSource,'apiGetProjectControlsInputs');
 const body=fn;
 assert.ok(body.includes('if (scheduleAllowed && financeAllowed'));
 assert.ok(body.includes('buildLatestApprovedEvmPeriodForProject_(pid)'));
 assert.ok(body.includes('evmPeriod: evmPeriod'));
});

test('API report adapter computes EVM from the integrated period snapshot only with both permissions', () => {
 const apiData={
  success:true,project:{Project_ID:'P-1',Project_Name:'Test'},
  statusDate:'2027-01-31',
  access:{schedule:true,financialMonitoring:true,milestones:true,risks:true,issues:true,qualityManagement:true},
  activities:[{Project_ID:'P-1',Activity_ID:'A',Baseline_Duration:1,Activity_Weight:100,Planned_Progress:80,Actual_Progress:80,Baseline_Start_Date:'2026-12-01',Baseline_Finish_Date:'2026-12-01'}],
  dependencies:[],baselines:[],mainWbs:[],subWbs:[],milestones:[],risks:[],issues:[],financialItems:[],
  evmPeriod:{
   baseline:{baselineId:'CB-2',revision:2,status:'Approved',timePhased:true,currencyCode:'PHP',bac:1000,periods:[
    {controlPeriod:'2026-12',startDate:'2026-12-01',endDate:'2026-12-31',plannedValue:400},
    {controlPeriod:'2027-01',startDate:'2027-01-01',endDate:'2027-01-31',plannedValue:600}
   ]},
   controlPeriod:'2027-01',periodStart:'2027-01-01',periodEnd:'2027-01-31',asOfDate:'2027-01-31',
   measurementMethod:'Weighted Milestones',earnedValueEvidenceIds:['EV-1','EV-2'],
   earnedValueSourceComplete:true,actualCostSource:'Approved EVM ledger',pv:1000,ev:800,ac:700
  }
 };
 const report=buildPmsProjectControlsReportFromApi(apiData);
 assert.equal(report.evm.available,true);
 assert.equal(report.evm.metrics.spi.value,0.8);
 assert.equal(report.evm.metrics.cpi.value,800/700);
 const denied=buildPmsProjectControlsReportFromApi({...apiData,access:{...apiData.access,financialMonitoring:false}});
 assert.equal(denied.evm.available,false);
});


test('project controls UI displays cumulative EVM indices and forecast values from the approved snapshot', () => {
 const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
 assert.ok(index.includes('const evmPeriod = res.access.schedule && res.access.financialMonitoring ? res.evmPeriod : null'));
 assert.ok(index.includes('Cumulative EVM ('));
 assert.ok(index.includes('SPI '));
 assert.ok(index.includes('CPI '));
 assert.ok(index.includes('EAC '));
 assert.ok(index.includes('ETC '));
 assert.ok(index.includes('VAC '));
 assert.ok(index.includes('EVM unavailable: no approved cumulative period snapshot'));
});

test('project-controls EVM adapter rejects tampered cumulative snapshot metrics', () => {
 const helper=extract(evmSource,'buildLatestApprovedEvmPeriodForProject_');
 const baseline={Cost_Baseline_ID:'CB-2',Project_ID:'P-1',Baseline_Revision:2,Status:'Approved',Currency_Code:'PHP',Budget_At_Completion:1000,Time_Phased_Periods_JSON:JSON.stringify([
  {controlPeriod:'2026-12',startDate:'2026-12-01',endDate:'2026-12-31',plannedValue:400},
  {controlPeriod:'2027-01',startDate:'2027-01-01',endDate:'2027-01-31',plannedValue:600}
 ])};
 const snapshot={EVM_Period_ID:'EVM-2',Project_ID:'P-1',Cost_Baseline_ID:'CB-2',Baseline_Revision:2,Control_Period:'2027-01',Period_Start:'2027-01-01',Period_End:'2027-01-31',As_Of_Date:'2027-01-31',Measurement_Method:'Weighted Milestones',Currency_Code:'PHP',Earned_Value_Evidence_IDs_JSON:'["EV-1"]',Planned_Value:1000,Earned_Value:800,Actual_Cost:700,Schedule_Performance_Index:0.8,Cost_Performance_Index:800/700,Estimate_At_Completion:875,Estimate_To_Complete:175,Variance_At_Completion:125,Metric_Basis:'Cumulative-to-date at approved period-end status date',Forecast_Method:'BAC / cumulative CPI',Status:'Calculated'};
 const context={evmGetLatestApprovedBaseline_:()=>baseline,DB_CONFIG:{TABS:{EVM_PERIOD_SNAPSHOTS:'snap'}},getTableRecords_:()=>[{...snapshot,Schedule_Performance_Index:0.5}]};
 assert.throws(()=>vm.runInNewContext('('+helper+')',context)('P-1'),/performance indices or forecasts do not reconcile/);
});
