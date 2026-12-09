'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Security.gs'), 'utf8');
const codeSource = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = codeSource.indexOf('{', start);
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
    SYSTEM_MODULES: ["Portfolio","Projects","WBS_Schedule","WBS_Structure","Schedule_Activities","Dependencies","Gantt_Chart","Progress","Milestones","Deliverables","Permits","Risks","Issues","Repository","Weekly_Reports","Team_Workload","Approvals","Change_Management","Action_Register","Meeting_Management","Document_Control","Quality_Management","Procurement_Logistics","Financial_Monitoring","Excel_Import_Export","Users_Admin","Audit_Logs"],
    REQUIRED_SYSTEM_ROLES: ['Administrator', 'Project Director', 'Project Manager',
      'Assistant Project Manager', 'Management', 'Project Team Member', 'Client'],
    PERMISSION_ACTIONS_: ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'],
    normalizeRoleName_: value => String(value || '').trim(),
    isPrivilegedProjectRole_: role => ['Administrator', 'Project Director', 'Project Manager',
      'Assistant Project Manager'].includes(role)
  };
  vm.createContext(context);
  vm.runInContext([extract('getRolePermissionCeiling_'), extract('getRolePageAccess_')].join('\n'), context);
  return context;
}


test('Client role is read-only and limited to the approved client-facing modules', () => {
  const context = policy();
  const allowed = ['Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure',
    'Schedule_Activities', 'Dependencies', 'Gantt_Chart', 'Progress',
    'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues',
    'Repository', 'Weekly_Reports'];
  for (const moduleName of context.SYSTEM_MODULES || []) {
    const permissions = context.getRolePermissionCeiling_('Client', moduleName);
    assert.equal(permissions.view, allowed.includes(moduleName), moduleName);
    for (const action of ['create', 'edit', 'delete', 'approve', 'import', 'export']) {
      assert.equal(permissions[action], false, moduleName + ':' + action);
    }
  }
  const pages = context.getRolePageAccess_('Client');
  for (const page of ['Project_Overview', 'WBS_Schedule', 'Gantt_Chart', 'Project_Progress',
    'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository', 'Weekly_Reports']) {
    assert.equal(pages[page], true, page);
  }
  for (const page of ['Project_Register', 'Users_Permissions', 'Approvals',
    'Change_Management', 'Action_Register', 'Meeting_Management', 'Document_Control',
    'Quality_Management', 'Team_Workload', 'Procurement_Logistics',
    'Financial_Monitoring', 'Excel_Import_Export', 'Audit_Logs']) {
    assert.equal(pages[page], false, page);
  }
});


test('Client project reads require an active project assignment and cannot write', () => {
  const assigned = ['P-CLIENT-1'];
  const context = {
    getCurrentUserContext_: () => ({
      authenticated: true, isAdmin: false, role: 'Client', assignedProjectIds: assigned,
      permissions: { WBS_Schedule: { view: true, create: false, edit: false, delete: false, approve: false, import: false, export: false } }
    }),
    PERMISSION_ACTIONS_: ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'],
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    findRecordRowById_: () => ({ Project_ID: 'P-CLIENT-1', Project_Status: 'Active' }),
    isTruthySheetFlag_: () => false,
    assertProjectAssignment_: (ctx, pid) => {
      if (!ctx.assignedProjectIds.includes(pid)) throw new Error('Project access denied');
      return ctx;
    }
  };
  vm.createContext(context);
  vm.runInContext(extract('assertPermission_'), context);
  assert.equal(context.assertPermission_('WBS_Schedule', 'view', 'P-CLIENT-1').role, 'Client');
  assert.throws(() => context.assertPermission_('WBS_Schedule', 'view', 'P-OTHER'), /Project access denied/);
  assert.throws(() => context.assertPermission_('WBS_Schedule', 'edit', 'P-CLIENT-1'), /Permission denied/);
});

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


test('archived projects are read-only across modules while project restore remains available', () => {
  let archived = true;
  const context = {
    getCurrentUserContext_: () => ({ authenticated: true, isAdmin: true }),
    PERMISSION_ACTIONS_: ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'],
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    findRecordRowById_: () => ({ Project_ID: 'P-ARCH', Is_Archived: archived ? 'TRUE' : 'FALSE',
      Project_Status: archived ? 'Archived' : 'Active' }),
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value || '').trim().toUpperCase())
  };
  vm.createContext(context);
  vm.runInContext(extract('assertPermission_'), context);
  assert.throws(() => context.assertPermission_('Quality_Management', 'create', 'P-ARCH'), /Archived projects are read-only/);
  assert.throws(() => context.assertPermission_('WBS_Structure', 'edit', 'P-ARCH'), /Archived projects are read-only/);
  assert.equal(context.assertPermission_('Quality_Management', 'view', 'P-ARCH').isAdmin, true);
  assert.equal(context.assertPermission_('Projects', 'edit', 'P-ARCH').isAdmin, true);
  archived = false;
  assert.equal(context.assertPermission_('Quality_Management', 'create', 'P-ARCH').isAdmin, true);
});


test('fresh Role_Permissions bootstrap creates and validates the complete required matrix', () => {
  let roles = [];
  let systemModules = [];
  const context = {
    DB_CONFIG: { TABS: { ROLE_PERMISSIONS: 'Role_Permissions' } },
    Session: {
      getActiveUser: () => ({ getEmail: () => 'owner@example.com' }),
      getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' })
    },
    LockService: { getScriptLock: () => ({ hasLock: () => false, waitLock: () => {}, releaseLock: () => {} }) },
    SpreadsheetApp: { flush: () => {} },
    getMasterSpreadsheet_: () => ({
      getSheetByName: () => ({
        getLastColumn: () => 10,
        getRange: () => ({ getValues: () => [[
          'Permission_ID', 'Role_Name', 'Module_Name', 'Can_View', 'Can_Create',
          'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export'
        ]] })
      })
    }),
    normalizeRoleName_: value => String(value || '').trim(),
    seedDefaultPermissions_: () => {
      context.rows = [];
      let id = 0;
      for (const role of roles) {
        for (const moduleName of systemModules) {
          id++;
          context.rows.push({
            Permission_ID: 'PRM-' + String(id).padStart(4, '0'),
            Role_Name: role, Module_Name: moduleName,
            Can_View: false, Can_Create: false, Can_Edit: false,
            Can_Delete: false, Can_Approve: false, Can_Import: false, Can_Export: false
          });
        }
      }
      return 'seeded';
    },
    getTableRecords_: () => context.rows || []
  };
  vm.createContext(context);
  vm.runInContext(source.match(/const SYSTEM_MODULES = \[[\s\S]*?\];/)[0] + '\n' +
    source.match(/const REQUIRED_SYSTEM_ROLES = \[[\s\S]*?\];/)[0], context);
  roles = vm.runInContext('REQUIRED_SYSTEM_ROLES', context);
  systemModules = vm.runInContext('SYSTEM_MODULES', context);
  vm.runInContext(extract('initializeDefaultRolePermissions'), context);
  const result = context.initializeDefaultRolePermissions();
  assert.equal(result.success, true);
  assert.equal(result.rolesInitialized, 7);
  assert.equal(result.requiredPermissionRows, systemModules.length * 7);
  assert.equal(result.totalPermissionRows, result.requiredPermissionRows);
});

test('fresh Role_Permissions bootstrap refuses execution outside the trusted owner context', () => {
  let seeded = false;
  const context = {
    Session: {
      getActiveUser: () => ({ getEmail: () => 'other@example.com' }),
      getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' })
    },
    seedDefaultPermissions_: () => { seeded = true; }
  };
  vm.createContext(context);
  vm.runInContext(extract('initializeDefaultRolePermissions'), context);
  assert.throws(() => context.initializeDefaultRolePermissions(), /script owner \/ trusted maintainer/);
  assert.equal(seeded, false);
});

test('Client portfolio project summary uses an allowlist and excludes internal project fields', () => {
  const start = codeSource.indexOf('function sanitizeClientProjectSummary_(');
  assert.ok(start >= 0, 'Client project sanitizer must exist');
  const open = source.indexOf('{', start);
  let depth = 0, end = -1;
  for (let i = open; i < codeSource.length; i++) {
    if (codeSource[i] === '{') depth++;
    if (codeSource[i] === '}' && --depth === 0) { end = i + 1; break; }
  }
  assert.ok(end > start, 'Client project sanitizer must be extractable');
  const sanitize = vm.runInNewContext('(' + codeSource.slice(start, end) + ')', {
    nullableProgressPercent_: value => value == null ? null : Number(value)
  });
  const result = sanitize({
    Project_ID: 'P-1', Project_Name: 'Client Project', Client: 'Client A',
    Project_Status: 'Active', Project_Health: 'Green',
    Overall_Actual_Progress: '25', Overall_Planned_Progress: '30',
    Budget_Amount: 999999, Actual_Spend: 12345, Project_Manager: 'Internal PM',
    Remarks: 'Internal PMO note', Risk_Reserve: 5000
  });
  assert.equal(result.Project_ID, 'P-1');
  assert.equal(result.Overall_Actual_Progress, 25);
  assert.equal(Object.hasOwn(result, 'Budget_Amount'), false);
  assert.equal(Object.hasOwn(result, 'Actual_Spend'), false);
  assert.equal(Object.hasOwn(result, 'Project_Manager'), false);
  assert.equal(Object.hasOwn(result, 'Remarks'), false);
  assert.equal(Object.hasOwn(result, 'Risk_Reserve'), false);
});
