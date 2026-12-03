'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const databaseSource = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const codeSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

const schemas = {
  EVM_COST_BASELINES: ['Cost_Baseline_ID', 'Project_ID', 'Baseline_Revision', 'Status', 'Currency_Code', 'Budget_At_Completion', 'Time_Phased_Periods_JSON', 'Source_Change_Request_ID', 'Approved_By', 'Approved_At', 'Record_Revision'],
  EVM_EARNED_VALUE_EVIDENCE: ['EV_Evidence_ID', 'Project_ID', 'Control_Period', 'Evidence_Date', 'Measurement_Method', 'Earned_Value_Amount', 'Currency_Code', 'Evidence_Document_IDs_JSON', 'Approval_Status', 'Approved_By', 'Approved_At'],
  EVM_ACTUAL_COSTS: ['Actual_Cost_ID', 'Project_ID', 'Cost_Date', 'Control_Period', 'Actual_Cost_Amount', 'Currency_Code', 'Evidence_Document_IDs_JSON', 'Approval_Status', 'Approved_By', 'Approved_At'],
  EVM_PERIOD_SNAPSHOTS: ['EVM_Period_ID', 'Project_ID', 'Cost_Baseline_ID', 'Baseline_Revision', 'Control_Period', 'Period_Start', 'Period_End', 'As_Of_Date', 'Earned_Value_Evidence_IDs_JSON', 'Actual_Cost_Record_IDs_JSON', 'Currency_Code', 'Planned_Value', 'Earned_Value', 'Actual_Cost', 'Schedule_Performance_Index', 'Cost_Performance_Index', 'Calculated_By', 'Calculated_At']
};

test('EVM source tables are registered in the database configuration', () => {
  Object.entries({ EVM_COST_BASELINES: 'EVM_Cost_Baselines', EVM_EARNED_VALUE_EVIDENCE: 'EVM_Earned_Value_Evidence', EVM_ACTUAL_COSTS: 'EVM_Actual_Costs', EVM_PERIOD_SNAPSHOTS: 'EVM_Period_Snapshots' }).forEach(([key, value]) => {
    assert.match(databaseSource, new RegExp(key + ": '" + value + "'"));
  });
});

test('backup-first additive migration provisions every required EVM field', () => {
  assert.match(databaseSource, /function runPMSecurityMigration_\\(\\)/);
  assert.match(databaseSource, /makeCopy\\(backupName\\)/);
  Object.entries(schemas).forEach(([key, fields]) => {
    const escapedKey = key.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
    const match = databaseSource.match(new RegExp('ensureSheetAndHeaders\\(DB_CONFIG\\.TABS\\.' + escapedKey + ', \\[([\\s\\S]*?)\\], true\\);'));
    assert.ok(match, 'missing migration schema for ' + key);
    fields.forEach(field => assert.ok(match[1].includes("'" + field + "'"), key + ' missing ' + field));
  });
});

test('database reset includes the additive EVM tables when present', () => {
  const start = codeSource.indexOf('var phase3ResetTabs = [');
  assert.notEqual(start, -1);
  const end = codeSource.indexOf('];', start);
  const resetBlock = codeSource.slice(start, end);
  Object.keys(schemas).forEach(key => assert.ok(resetBlock.includes('DB_CONFIG.TABS.' + key)));
});

test('EVM tables are separate from aggregate Financial Monitoring records', () => {
  assert.match(databaseSource, /Governed EVM source records are separate from aggregate Financial_Monitoring/);
  assert.match(databaseSource, /DB_CONFIG\\.TABS\\.EVM_ACTUAL_COSTS/);
  assert.match(databaseSource, /DB_CONFIG\\.TABS\\.EVM_EARNED_VALUE_EVIDENCE/);
});
