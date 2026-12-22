'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  for (let i = open + 1; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
    if (depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function loadFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(security, name) + '; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

const normalizeRole = role => {
  const value = String(role || '').trim().toLowerCase();
  if (value === 'client') return 'Client';
  if (value === 'management') return 'Management';
  return String(role || '').trim();
};
const isPrivileged = role => ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager'].includes(role);
const no = { view: false, create: false, edit: false, delete: false, approve: false, import: false, export: false };

test('Client is a required system role and can be normalized', () => {
  assert.match(security, /'Management', 'Client', 'Project Team Member'/);
  const normalize = loadFunction('normalizeRoleName_', {});
  assert.equal(normalize(' client '), 'Client');
});

test('Client has Management-equivalent read-only access to tabs 1–13 only', () => {
  const ceiling = loadFunction('getRolePermissionCeiling_', {
    normalizeRoleName_: normalizeRole,
    isPrivilegedProjectRole_: isPrivileged
  });
  const allowed = [
    'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure', 'Task', 'Dependencies',
    'Gantt_Chart', 'Progress', 'Milestones', 'Deliverables', 'Permits', 'Risks',
    'Issues', 'Repository', 'Weekly_Reports', 'Team_Workload', 'Approvals'
  ];
  for (const moduleName of allowed) {
    assert.deepEqual(JSON.parse(JSON.stringify(ceiling('Client', moduleName))), {
      view: true, create: false, edit: false, delete: false, approve: false, import: false, export: false
    }, moduleName);
  }
  for (const moduleName of ['Procurement_Logistics', 'Financial_Monitoring', 'Excel_Import_Export', 'Users_Admin', 'Audit_Logs']) {
    assert.deepEqual(JSON.parse(JSON.stringify(ceiling('Client', moduleName))), no, moduleName);
  }
});

test('Client page access allows workspace tabs 1–13 and denies tabs 14–15', () => {
  const pageAccess = loadFunction('getRolePageAccess_', {
    normalizeRoleName_: normalizeRole,
    isPrivilegedProjectRole_: isPrivileged,
    REQUIRED_SYSTEM_ROLES: ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager', 'Management', 'Client', 'Project Team Member']
  })('Client');
  for (const key of [
    'Project_Overview', 'WBS_Schedule', 'Gantt_Chart', 'Project_Progress', 'Milestones',
    'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository', 'Weekly_Reports', 'Team_Workload', 'Approvals'
  ]) assert.equal(pageAccess[key], true, key);
  assert.equal(pageAccess.Procurement_Logistics, false);
  assert.equal(pageAccess.Financial_Monitoring, false);
  assert.equal(pageAccess.Project_Register, false);
  assert.equal(pageAccess.Users_Permissions, false);
  assert.equal(pageAccess.Audit_Logs, false);
});

test('User creation and editing forms expose Client as a selectable role', () => {
  assert.match(html, /<option value="Client">Client<\/option>/);
  assert.match(html, /<option>Client<\/option>/);
});
