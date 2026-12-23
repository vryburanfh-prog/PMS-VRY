'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');
const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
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
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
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
 
function loadCodeFunction(name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '; globalThis.result = ' + name + ';').runInContext(sandbox);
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


test('Client project selector feed returns only assigned active project heading fields', () => {
  const context = {
    authenticated: true,
    role: 'Client',
    assignedProjectIds: [' P-1 ', 'P-2'],
    permissions: { Projects: { view: true } }
  };
  const rows = [
    {
      Project_ID: 'P-1', Project_Name: 'Assigned Project', Project_Category: 'Fiber',
      Client: 'Client A', Project_Manager: 'PM A', Project_Location: 'Cebu',
      Project_Status: 'Active', Project_Health: 'On Track',
      Contract_Value: 999999, Internal_Remarks: 'must not be returned', Is_Archived: false
    },
    { Project_ID: 'P-2', Project_Name: 'Archived Project', Is_Archived: true },
    { Project_ID: 'P-3', Project_Name: 'Unassigned Project', Is_Archived: false }
  ];
  const reads = [];
  const permissionChecks = [];
  const endpoint = loadCodeFunction('apiGetClientProjectOptions', {
    getCurrentUserContext_: () => context,
    assertPermission_: (...args) => { permissionChecks.push(args); return context; },
    assertProjectAssignment_: (ctx, projectId) => {
      assert.equal(ctx, context);
      assert.ok(context.assignedProjectIds.map(id => String(id).trim()).includes(projectId));
      return ctx;
    },
    getTableRecords_: table => { reads.push(table); return rows; },
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    isTruthySheetFlag_: value => ['true', 'yes', '1'].includes(String(value).trim().toLowerCase())
  });
  const result = endpoint();
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    success: true,
    projects: [{
      Project_ID: 'P-1',
      Project_Name: 'Assigned Project',
      Project_Category: 'Fiber',
      Client: 'Client A',
      Project_Manager: 'PM A',
      Project_Location: 'Cebu',
      Project_Status: 'Active',
      Project_Health: 'On Track'
    }]
  });
  assert.deepEqual(reads, ['Projects']);
  assert.deepEqual(permissionChecks, [['Projects', 'view', null]]);
});

test('Client project selector feed rejects non-Client callers before reading Projects', () => {
  let reads = 0;
  const endpoint = loadCodeFunction('apiGetClientProjectOptions', {
    getCurrentUserContext_: () => ({ authenticated: true, role: 'Project Manager', assignedProjectIds: ['P-1'] }),
    assertPermission_: () => { throw new Error('must not be called'); },
    getTableRecords_: () => { reads++; return []; },
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    isTruthySheetFlag_: () => false
  });
  assert.throws(() => endpoint(), /restricted to Client accounts/);
  assert.equal(reads, 0);
});

test('Client initial refresh uses the lightweight assigned-project feed, not the Portfolio dataset', () => {
  const refresh = extractFunction(html, 'refreshAll');
  const clientLoader = extractFunction(html, 'loadClientProjectOptions_');
  const projectOptions = extractFunction(code, 'apiGetClientProjectOptions');
  assert.match(refresh, /if \(isClientWorkspaceRole_\(\)\)\s*\{[\s\S]*?loadClientProjectOptions_\(\);\s*return;/);
  assert.match(refresh, /\.apiGetPortfolioData\(/, 'Non-Client Portfolio behavior remains available');
  assert.match(clientLoader, /\.apiGetClientProjectOptions\(\)/);
  assert.doesNotMatch(clientLoader, /\.apiGetPortfolioData\(/);
  assert.match(clientLoader, /requestedAssignments/);
  assert.match(projectOptions, /Project_Category/);
  assert.match(projectOptions, /assertPermission_\('Projects', 'view', null\)/);
});

test('Administrator bootstrap defers Users, assignments and credentials reads until User Management opens', () => {
  const context = { authenticated: true, role: 'Administrator', isAdmin: true, assignedProjectIds: [], permissions: { Users_Admin: { view: true } } };
  const cachedReads = [];
  const directReads = [];
  const bootstrap = loadCodeFunction('apiGetBootstrapData', {
    getCurrentUserContext_: () => context,
    getCachedTableRecords_: table => { cachedReads.push(table); return [{ Setting_Key: 'enable_financial_module', Setting_Value: 'TRUE' }]; },
    getTableRecords_: table => { directReads.push(table); throw new Error('Bootstrap must not eagerly read ' + table); },
    DB_CONFIG: { TABS: { SYSTEM_SETTINGS: 'System_Settings' } }
  });
  const result = bootstrap();
  assert.deepEqual(cachedReads, ['System_Settings']);
  assert.deepEqual(directReads, []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.users)), []);
  assert.equal(result.settings.enable_financial_module, 'TRUE');
});

test('Admin Users list is fetched when its page opens, not rendered from bootstrap payload', () => {
  const init = extractFunction(html, 'initApp');
  const visibility = extractFunction(html, 'updateAdminUserUiVisibility_');
  const switchView = extractFunction(html, 'switchView');
  const addUser = extractFunction(html, 'openAddUserPanel');
  assert.match(init, /updateAdminUserUiVisibility_\(\)/);
  assert.doesNotMatch(init, /res\.users/);
  assert.doesNotMatch(visibility, /renderAdminUsersTable/);
  assert.match(switchView, /viewName === 'users'\)\s*\{\s*reloadAdminUsersList_\(\);/);
  assert.doesNotMatch(addUser, /reloadAdminUsersList_\(\)/, 'opening Add User must not duplicate the page-entry read');
});