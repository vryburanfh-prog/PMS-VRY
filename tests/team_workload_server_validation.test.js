'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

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
