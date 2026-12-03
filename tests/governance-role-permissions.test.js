'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}
const modules = ['Change_Management', 'Action_Register', 'Meeting_Management', 'Document_Control', 'Quality_Management'];
function policy() {
  const context = {
    SYSTEM_MODULES: modules,
    REQUIRED_SYSTEM_ROLES: ['Administrator', 'Project Director', 'Project Manager',
      'Assistant Project Manager', 'Management', 'Project Team Member'],
    PERMISSION_ACTIONS_: ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'],
    normalizeRoleName_: value => String(value || '').trim(),
    isPrivilegedProjectRole_: role => ['Administrator', 'Project Director', 'Project Manager',
      'Assistant Project Manager'].includes(role)
  };
  vm.createContext(context);
  vm.runInContext([extract('getRolePermissionCeiling_'), extract('getRolePageAccess_')].join('\n'), context);
  return context;
}

test('Phase 3 governance modules are registered in the system permission catalog', () => {
  const match = source.match(/const SYSTEM_MODULES = \[([\s\S]*?)\];/);
  assert.ok(match);
  for (const moduleName of modules) assert.match(match[1], new RegExp("'" + moduleName + "'"));
});

test('Project Manager and Project Director can administer governance modules within project scope', () => {
  const context = policy();
  for (const role of ['Project Manager', 'Project Director', 'Administrator']) {
    for (const moduleName of modules) {
      const permissions = context.getRolePermissionCeiling_(role, moduleName);
      assert.equal(permissions.view, true);
      assert.equal(permissions.create, true);
      assert.equal(permissions.edit, true);
      assert.equal(permissions.approve, true);
    }
  }
});

test('Management is read-only and Project Team Members cannot approve governance changes', () => {
  const context = policy();
  for (const moduleName of modules) {
    const management = context.getRolePermissionCeiling_('Management', moduleName);
    assert.equal(management.view, true);
    assert.equal(management.edit, false);
    assert.equal(management.approve, false);
    const member = context.getRolePermissionCeiling_('Project Team Member', moduleName);
    assert.equal(member.view, true);
    assert.equal(member.approve, false);
    if (moduleName === 'Document_Control') {
      assert.equal(member.create, false);
      assert.equal(member.edit, false);
    } else {
      assert.equal(member.create, true);
      assert.equal(member.edit, true);
    }
  }
});

test('new governance pages are included in the role page-access catalog', () => {
  const context = policy();
  const pages = context.getRolePageAccess_('Project Manager');
  for (const moduleName of modules) assert.equal(pages[moduleName], true);
});
