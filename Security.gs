/**
 * Security.gs
 * Central authentication, role policy, page authorization, project scoping,
 * and audit logging for the PM Dashboard.
 *
 * The role policy below is a server-side permission ceiling. Role_Permissions
 * may further restrict a role, but cannot grant permissions beyond this policy.
 */

const SYSTEM_MODULES = [
  'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure', 'Schedule_Activities', 'Dependencies', 'Gantt_Chart', 'Progress', 'Milestones',
  'Deliverables', 'Permits', 'Risks', 'Issues', 'Repository',
  'Weekly_Reports', 'Team_Workload', 'Approvals', 'Change_Management', 'Action_Register', 'Meeting_Management', 'Document_Control', 'Quality_Management',
  'Procurement_Logistics', 'Financial_Monitoring', 'Excel_Import_Export',
  'Users_Admin', 'Audit_Logs'
];

const REQUIRED_SYSTEM_ROLES = [
  'Administrator', 'Project Director', 'Project Manager',
  'Assistant Project Manager', 'Management', 'Project Team Member', 'Client'
];

const PERMISSION_ACTIONS_ = ['view', 'create', 'edit', 'delete', 'approve', 'import', 'export'];

function isTruthySheetFlag_(val) {
  if (val === true) return true;
  const normalized = String(val === undefined || val === null ? '' : val).trim().toUpperCase();
  return normalized === 'TRUE' || normalized === 'YES' || normalized === '1';
}

function isExplicitFalseSheetFlag_(val) {
  if (val === false) return true;
  const normalized = String(val === undefined || val === null ? '' : val).trim().toUpperCase();
  return normalized === 'FALSE' || normalized === 'NO' || normalized === '0';
}

function normalizeRoleName_(roleName) {
  const value = String(roleName || '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (value === 'admin' || value === 'administrator') return 'Administrator';
  if (value === 'project director') return 'Project Director';
  if (value === 'project manager') return 'Project Manager';
  if (value === 'assistant project manager' || value === 'apm') return 'Assistant Project Manager';
  if (value === 'management') return 'Management';
  if (value === 'project team member' || value === 'team member') return 'Project Team Member';
  if (value === 'client' || value === 'external client') return 'Client';
  return String(roleName || '').trim();
}

function getTrustedAdminEmails_() {
  const raw = PropertiesService.getScriptProperties().getProperty('PM_ADMIN_EMAILS') || '[]';
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  } catch (e) {}
  return String(raw).split(/[;,\n]/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
}

function setTrustedAdminEmails_(emails) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const normalized = (emails || []).map(function (x) { return String(x || '').trim().toLowerCase(); })
      .filter(function (x, i, all) { return x && all.indexOf(x) === i; });
    PropertiesService.getScriptProperties().setProperty('PM_ADMIN_EMAILS', JSON.stringify(normalized));
    return normalized;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}


function addTrustedAdminEmail_(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return getTrustedAdminEmails_();
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const current = getTrustedAdminEmails_();
    if (current.indexOf(normalized) !== -1) return current;
    return setTrustedAdminEmails_(current.concat([normalized]));
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}


function removeTrustedAdminEmail_(email) {
  const normalized = String(email || '').trim().toLowerCase();
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    return setTrustedAdminEmails_(getTrustedAdminEmails_().filter(function (x) { return x !== normalized; }));
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function isTrustedAdministratorEmail_(email) {
  return getTrustedAdminEmails_().indexOf(String(email || '').trim().toLowerCase()) !== -1;
}

/** Run from the Apps Script editor as a trusted project maintainer to set the super-admin allowlist. */
function setPMSuperAdminEmails_(emails) {
  const caller = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const effective = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!caller || (effective && caller !== effective)) throw new Error('Run this function from the Apps Script editor as the script owner / trusted maintainer.');
  const list = Array.isArray(emails) ? emails : String(emails || '').split(/[;,\n]/);
  const saved = setTrustedAdminEmails_(list);
  return { success: true, trustedAdministratorEmails: saved };
}

function isPrivilegedProjectRole_(roleName) {
  return ['Administrator', 'Project Director', 'Project Manager', 'Assistant Project Manager']
    .indexOf(normalizeRoleName_(roleName)) !== -1;
}

function getRolePermissionCeiling_(roleName, moduleName) {
  const role = normalizeRoleName_(roleName);
  const mod = String(moduleName || '').trim();
  const no = { view: false, create: false, edit: false, delete: false, approve: false, import: false, export: false };
  const full = { view: true, create: true, edit: true, delete: true, approve: true, import: true, export: true };
  const view = { view: true, create: false, edit: false, delete: false, approve: false, import: false, export: false };

  if (role === 'Administrator') return full;
  if (['Project Director', 'Project Manager', 'Assistant Project Manager'].indexOf(role) !== -1) {
    if (mod === 'Users_Admin' || mod === 'Audit_Logs') return no;
    return full;
  }
  if (role === 'Management') {
    // Management is a read-only portfolio/project stakeholder role. It can
    // view all 15 project workspace pages, including WBS, permits, risks,
    // issues, repository, weekly reports, approvals, procurement and finance.
    // It cannot modify records or access administration/import-export tools.
    const managementViewModules = [
      'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure',
      'Schedule_Activities', 'Dependencies', 'Gantt_Chart', 'Progress',
      'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues',
      'Repository', 'Weekly_Reports', 'Team_Workload', 'Approvals',
      'Change_Management', 'Action_Register', 'Meeting_Management', 'Document_Control', 'Quality_Management',
      'Procurement_Logistics', 'Financial_Monitoring'
    ];
    if (managementViewModules.indexOf(mod) !== -1) return view;
    return no;
  }
  if (role === 'Client') {
    // External client portal: strictly read-only and limited to the explicitly
    // approved client-facing project workspace modules. Project assignment
    // enforcement remains mandatory in assertPermission_ for every project ID.
    const clientViewModules = [
      'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure',
      'Schedule_Activities', 'Dependencies', 'Gantt_Chart', 'Progress',
      'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues',
      'Repository', 'Weekly_Reports'
    ];
    return clientViewModules.indexOf(mod) !== -1 ? view : no;
  }
  if (role === 'Project Team Member') {
    if (['Portfolio', 'Projects', 'WBS_Schedule', 'Gantt_Chart', 'Team_Workload', 'Milestones', 'Deliverables'].indexOf(mod) !== -1) return view;
    if (['Schedule_Activities', 'Dependencies'].indexOf(mod) !== -1) return { view: true, create: true, edit: true, delete: false, approve: false, import: false, export: false };
    if (mod === 'Progress') return { view: true, create: true, edit: true, delete: false, approve: false, import: false, export: true };
    if (['Permits', 'Risks', 'Issues', 'Repository', 'Weekly_Reports', 'Approvals',
      'Change_Management', 'Action_Register', 'Meeting_Management', 'Quality_Management'].indexOf(mod) !== -1) {
      return { view: true, create: true, edit: true, delete: false, approve: false, import: false, export: false };
    }
    if (mod === 'Document_Control') return view;
    return no;
  }
  return no;
}

function getRolePageAccess_(roleName) {
  const role = normalizeRoleName_(roleName);
  const privileged = isPrivilegedProjectRole_(role);
  const management = role === 'Management';
  const member = role === 'Project Team Member';
  const client = role === 'Client';
  const knownRole = REQUIRED_SYSTEM_ROLES.indexOf(role) !== -1;
  const pages = {
    Portfolio: knownRole,
    Project_Register: knownRole && privileged,
    Users_Permissions: role === 'Administrator',
    Project_Overview: knownRole,
    WBS_Schedule: knownRole && (privileged || member || management),
    Gantt_Chart: knownRole,
    Project_Progress: knownRole,
    Milestones: knownRole,
    Deliverables: knownRole,
    Permits: knownRole,
    Risks: knownRole,
    Issues: knownRole,
    Repository: knownRole,
    Weekly_Reports: knownRole,
    Approvals: knownRole,
    Change_Management: knownRole,
    Action_Register: knownRole,
    Meeting_Management: knownRole,
    Document_Control: knownRole,
    Quality_Management: knownRole,
    Team_Workload: knownRole,
    Procurement_Logistics: knownRole && (privileged || management),
    Financial_Monitoring: knownRole && (privileged || management),
    Excel_Import_Export: knownRole && privileged,
    Audit_Logs: role === 'Administrator'
  };
  if (client) {
    return {
      Portfolio: true,
      Project_Register: false,
      Users_Permissions: false,
      Project_Overview: true,
      WBS_Schedule: true,
      Gantt_Chart: true,
      Project_Progress: true,
      Milestones: true,
      Deliverables: true,
      Permits: true,
      Risks: true,
      Issues: true,
      Repository: true,
      Weekly_Reports: true,
      Approvals: false,
      Change_Management: false,
      Action_Register: false,
      Meeting_Management: false,
      Document_Control: false,
      Quality_Management: false,
      Team_Workload: false,
      Procurement_Logistics: false,
      Financial_Monitoring: false,
      Excel_Import_Export: false,
      Audit_Logs: false
    };
  }
  return pages;
}

function getEffectiveRolePermissions_(roleName, configuredRows) {
  const role = normalizeRoleName_(roleName);
  const configured = {};
  (configuredRows || []).forEach(function (row) {
    if (!row || !row.Module_Name) return;
    if (normalizeRoleName_(row.Role_Name) !== role) return;
    configured[String(row.Module_Name).trim()] = row;
  });

  const effective = {};
  SYSTEM_MODULES.forEach(function (moduleName) {
    const ceiling = getRolePermissionCeiling_(role, moduleName);
    const row = configured[moduleName];
    const permissions = {};
    PERMISSION_ACTIONS_.forEach(function (action) {
      const field = 'Can_' + action.charAt(0).toUpperCase() + action.slice(1);
      // Missing database rows inherit the conservative server-side role policy.
      // Existing rows can reduce access but cannot grant access above the ceiling.
      const configuredValue = role === 'Administrator' ? true : (row ? isTruthySheetFlag_(row[field]) : true);
      permissions[action] = Boolean(ceiling[action] && configuredValue);
    });
    effective[moduleName] = permissions;
  });
  return effective;
}

/**
 * Safe, additive seed. Existing permission rows and assignments are never
 * overwritten. Missing role/module combinations are appended only.
 */
function seedDefaultPermissions_() {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.ROLE_PERMISSIONS);
  if (!sheet) throw new Error('Sheet not found: ' + DB_CONFIG.TABS.ROLE_PERMISSIONS);
  const existingRows = getCachedTableRecords_(DB_CONFIG.TABS.ROLE_PERMISSIONS) || [];
  const existingKeys = {};
  let maxId = 0;
  existingRows.forEach(function (row) {
    const role = normalizeRoleName_(row.Role_Name);
    const moduleName = String(row.Module_Name || '').trim();
    existingKeys[role + '|' + moduleName] = row;
    const match = String(row.Permission_ID || '').match(/^PRM-(\d+)$/i);
    if (match) maxId = Math.max(maxId, Number(match[1]) || 0);
  });

  let updated = 0;
  REQUIRED_SYSTEM_ROLES.forEach(function (role) {
    SYSTEM_MODULES.forEach(function (moduleName) {
      const key = role + '|' + moduleName;
      const p = getRolePermissionCeiling_(role, moduleName);
      const patch = {
        Role_Name: role, Module_Name: moduleName,
        Can_View: p.view, Can_Create: p.create, Can_Edit: p.edit,
        Can_Delete: p.delete, Can_Approve: p.approve,
        Can_Import: p.import, Can_Export: p.export
      };
      const existing = existingKeys[key];
      if (!existing) {
        maxId++;
        patch.Permission_ID = 'PRM-' + String(maxId).padStart(4, '0');
        insertRecord_(DB_CONFIG.TABS.ROLE_PERMISSIONS, patch);
        existingKeys[key] = patch;
        updated++;
      } else if (existing.Permission_ID) {
        // Populate newly introduced / blank permission columns from the role
        // policy, but never overwrite an explicit TRUE or FALSE configured by
        // an Administrator. The server-side ceiling still caps every grant.
        const blankOnlyPatch = {};
        ['Can_View', 'Can_Create', 'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export'].forEach(function (field) {
          if (existing[field] === undefined || existing[field] === null || String(existing[field]).trim() === '') {
            blankOnlyPatch[field] = patch[field];
          }
        });
        if (Object.keys(blankOnlyPatch).length) {
          updateRecordById_(DB_CONFIG.TABS.ROLE_PERMISSIONS, 'Permission_ID', existing.Permission_ID, blankOnlyPatch);
          updated++;
        }
      }
    });
  });
  return 'Role permission matrix checked for all required system roles. Added missing role/module combinations and initialized blank permission fields in ' + updated + ' rows; explicit permission settings and other roles were preserved.';
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Public, owner-run bootstrap for a fresh Role_Permissions sheet.
 * This deliberately initializes only the RBAC reference matrix; it does not
 * run the broader database migration or modify users, credentials, or audit history.
 */
function initializeDefaultRolePermissions() {
  const caller = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const effective = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!caller || (effective && caller !== effective)) {
    throw new Error('Run this function from the Apps Script editor as the script owner / trusted maintainer.');
  }

  const tabName = DB_CONFIG.TABS.ROLE_PERMISSIONS;
  const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
  if (!sheet) throw new Error('Sheet not found: ' + tabName);

  const requiredHeaders = [
    'Permission_ID', 'Role_Name', 'Module_Name', 'Can_View', 'Can_Create',
    'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export'
  ];
  const lastColumn = sheet.getLastColumn();
  const headers = lastColumn > 0
    ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (value) {
        return String(value || '').trim();
      })
    : [];
  const missingHeaders = requiredHeaders.filter(function (header) {
    return headers.indexOf(header) === -1;
  });
  if (missingHeaders.length) {
    throw new Error('Role_Permissions bootstrap stopped. Missing required headers: ' + missingHeaders.join(', '));
  }

  // The existing seed is additive and preserves explicit TRUE/FALSE settings.
  const seedMessage = seedDefaultPermissions_();
  SpreadsheetApp.flush();

  const rows = getTableRecords_(tabName) || [];
  const expected = {};
  REQUIRED_SYSTEM_ROLES.forEach(function (role) {
    SYSTEM_MODULES.forEach(function (moduleName) {
      expected[role + '|' + moduleName] = 0;
    });
  });

  const seenIds = {};
  const invalidRows = [];
  rows.forEach(function (row) {
    const permissionId = String(row.Permission_ID || '').trim();
    const role = normalizeRoleName_(row.Role_Name);
    const moduleName = String(row.Module_Name || '').trim();
    if (!permissionId) invalidRows.push('blank Permission_ID');
    else if (seenIds[permissionId]) invalidRows.push('duplicate Permission_ID ' + permissionId);
    else seenIds[permissionId] = true;

    const key = role + '|' + moduleName;
    if (Object.prototype.hasOwnProperty.call(expected, key)) {
      expected[key] += 1;
      if (['Can_View', 'Can_Create', 'Can_Edit', 'Can_Delete', 'Can_Approve', 'Can_Import', 'Can_Export']
        .some(function (field) {
          const value = row[field];
          return value === undefined || value === null || String(value).trim() === '';
        })) {
        invalidRows.push('blank permission flags for ' + key);
      }
    }
  });

  const missingPairs = Object.keys(expected).filter(function (key) { return expected[key] === 0; });
  const duplicatePairs = Object.keys(expected).filter(function (key) { return expected[key] > 1; });
  if (missingPairs.length || duplicatePairs.length || invalidRows.length) {
    throw new Error('Role_Permissions bootstrap validation failed. Missing combinations: ' +
      missingPairs.length + '; duplicate combinations: ' + duplicatePairs.length +
      '; invalid rows: ' + invalidRows.length +
      '. Review the sheet before assigning roles. No existing permission settings were intentionally overwritten.');
  }

  return {
    success: true,
    rolesInitialized: REQUIRED_SYSTEM_ROLES.length,
    modulesCovered: SYSTEM_MODULES.length,
    requiredPermissionRows: REQUIRED_SYSTEM_ROLES.length * SYSTEM_MODULES.length,
    totalPermissionRows: rows.length,
    seedMessage: seedMessage,
    message: 'Default role-permission matrix initialized and validated. Existing explicit permission settings were preserved.'
  };
}

/**
 * One-time policy updater: makes Management read-only across all 15 project
 * workspace pages. Run from the Apps Script editor through a temporary wrapper
 * after deploying this Security.gs. Project assignments remain enforced.
 */
function applyManagementViewAllPagesPolicy_() {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    const tabName = DB_CONFIG.TABS.ROLE_PERMISSIONS;
    const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
    if (!sheet) throw new Error('Sheet not found: ' + tabName + '. Run the database migration first.');

    const viewModules = [
      'Portfolio', 'Projects', 'WBS_Schedule', 'WBS_Structure',
      'Schedule_Activities', 'Dependencies', 'Gantt_Chart', 'Progress',
      'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues',
      'Repository', 'Weekly_Reports', 'Team_Workload', 'Approvals',
      'Procurement_Logistics', 'Financial_Monitoring'
    ];
    const rows = getTableRecords_(tabName) || [];
    const byModule = {};
    rows.forEach(function (row) {
      if (normalizeRoleName_(row.Role_Name) === 'Management') {
        const key = String(row.Module_Name || '').trim();
        if (!byModule[key]) byModule[key] = [];
        byModule[key].push(row);
      }
    });

    const updatePlans = [];
    const insertPlans = [];
    function planUpdate(moduleName, patch) {
      const matchingRows = byModule[moduleName] || [];
      if (matchingRows.length > 1) {
        throw new Error('Management permission identity is duplicated for module ' + moduleName + '; Administrator review is required.');
      }
      if (matchingRows.length === 1) updatePlans.push({ before: Object.assign({}, matchingRows[0]), patch: patch });
    }
    viewModules.forEach(function (moduleName) {
      const values = {
        Role_Name: 'Management', Module_Name: moduleName,
        Can_View: true, Can_Create: false, Can_Edit: false,
        Can_Delete: false, Can_Approve: false, Can_Import: false,
        Can_Export: false
      };
      const matchingRows = byModule[moduleName] || [];
      if (matchingRows.length > 1) {
        throw new Error('Management permission identity is duplicated for module ' + moduleName + '; Administrator review is required.');
      }
      if (matchingRows.length === 1) updatePlans.push({ before: Object.assign({}, matchingRows[0]), patch: values });
      else {
        values.Permission_ID = '';
        insertPlans.push(values);
      }
    });

    // Explicitly keep administration and data-transfer modules unavailable.
    ['Users_Admin', 'Audit_Logs', 'Excel_Import_Export'].forEach(function (moduleName) {
      const matchingRows = byModule[moduleName] || [];
      if (matchingRows.length > 1) {
        throw new Error('Management permission identity is duplicated for module ' + moduleName + '; Administrator review is required.');
      }
      if (matchingRows.length === 1) {
        updatePlans.push({
          before: Object.assign({}, matchingRows[0]),
          patch: {
            Role_Name: 'Management', Module_Name: moduleName,
            Can_View: false, Can_Create: false, Can_Edit: false,
            Can_Delete: false, Can_Approve: false, Can_Import: false,
            Can_Export: false
          }
        });
      }
    });

    assertUniqueRecordIdsForMutation_(tabName, 'Permission_ID', updatePlans.map(function (plan) { return plan.before; }));
    const appliedUpdates = [];
    const attemptedInserts = [];
    try {
      updatePlans.forEach(function (plan) {
        appliedUpdates.push(plan);
        updateRecordById_(tabName, 'Permission_ID', plan.before.Permission_ID, plan.patch);
      });
      insertPlans.forEach(function (values) {
        attemptedInserts.push(values);
        insertRecordWithGeneratedId_(tabName, 'Permission_ID', 'PRM', 4, values);
      });
    } catch (error) {
      const rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (rollbackError) { rollbackErrors.push(label + ': ' + rollbackError.message); } }
      for (let i = appliedUpdates.length - 1; i >= 0; i--) {
        const plan = appliedUpdates[i];
        attempt('permission row ' + plan.before.Permission_ID, function () {
          updateRecordById_(tabName, 'Permission_ID', plan.before.Permission_ID, plan.before);
        });
      }
      for (let i = attemptedInserts.length - 1; i >= 0; i--) {
        const permissionId = String(attemptedInserts[i].Permission_ID || '').trim();
        if (permissionId) attempt('new permission row ' + permissionId, function () {
          deleteRecordsByIds_(tabName, 'Permission_ID', [permissionId]);
        });
      }
      if (rollbackErrors.length) {
        throw new Error('Management permission policy update failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }

    return {
      success: true,
      role: 'Management',
      policy: 'Read-only access to all 15 project workspace pages',
      updatedRows: updatePlans.length,
      addedRows: insertPlans.length,
      note: 'Project assignment restrictions remain in force. Project Register, Users & Permissions, Audit Logs and Excel Import/Export remain unavailable.'
    };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/** Identifies the signed-in Google user. Never substitute the script owner identity. */
var AUTH_CONTEXT_CACHE_ = null;
function getCurrentUserContext_() {
  const cacheKey = String(AUTH_CALL_TOKEN_ || '').trim() || ('google:' + String(Session.getActiveUser().getEmail() || '').trim().toLowerCase());
  if (AUTH_CONTEXT_CACHE_ && AUTH_CONTEXT_CACHE_.key === cacheKey) return AUTH_CONTEXT_CACHE_.value;
  const resolved = getCurrentUserContextUncached_();
  AUTH_CONTEXT_CACHE_ = { key: cacheKey, value: resolved };
  return resolved;
}
function getCurrentUserContextUncached_() {
  const token = String(AUTH_CALL_TOKEN_ || '').trim();
  if (token) {
    const session = findValidAuthSession_(token);
    if (!session) return { authenticated: false, email: '', fullName: '', role: '', error: 'Your session has expired. Please sign in again.' };
    const user = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).find(u => String(u.User_ID) === String(session.User_ID));
    if (!user || !isTruthySheetFlag_(user.Is_Active)) return { authenticated: false, email: '', fullName: '', role: '', error: 'Account inactive or unavailable. Contact an Administrator.' };
    const role = normalizeRoleName_(user.Role_Name || user.Role_ID);
    const authMethod = String(session.Auth_Method || '').toUpperCase();
    if (authMethod === 'GOOGLE_OAUTH') {
      const verifiedEmail = String(session.Identity_Email || '').trim().toLowerCase();
      if (!verifiedEmail || verifiedEmail !== String(user.Email || '').trim().toLowerCase()) return { authenticated:false, email:'', fullName:'', role:role, error:'Google identity does not match the registered user.' };
      const trustedAdmin = role === 'Administrator' && isTrustedAdministratorEmail_(verifiedEmail);
      if (role === 'Administrator' && !trustedAdmin) return { authenticated:false, email:verifiedEmail, fullName:user.Full_Name || verifiedEmail, role:role, error:'Administrator privilege is not authorized for this Google account.' };
      return buildAuthenticatedUserContext_(user, verifiedEmail, trustedAdmin);
    }
    if (role === 'Administrator') return { authenticated: false, email: '', fullName: '', role: role, error: 'Administrator accounts must authenticate with a trusted Google account.' };
    return buildAuthenticatedUserContext_(user, String(user.Email || ('username:' + session.Username)).trim().toLowerCase(), false);
  }

  // In the WebApp deployment configured as "Execute as: User accessing the web app",
  // Apps Script supplies the visitor's Google identity directly. No GIS JavaScript
  // origin, OAuth Client ID, or separate Google token exchange is needed.
  const activeEmail = Session.getActiveUser().getEmail();
  const normalizedEmail = String(activeEmail || '').trim().toLowerCase();
  if (!normalizedEmail) return { authenticated: false, email: '', fullName: '', role: '', error: 'Google account not detected. Sign in with your username and password, or use a registered Google account.' };
  const users = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
  const emailMatches = users.filter(u => String((u && u.Email) || '').trim().toLowerCase() === normalizedEmail);
  if (emailMatches.length !== 1) {
    return {
      authenticated: false,
      email: normalizedEmail,
      fullName: '',
      role: '',
      error: emailMatches.length
        ? 'Access denied: this Google email is linked to multiple user profiles. Contact an Administrator.'
        : 'Access denied: your Google account is not registered in the Users sheet.'
    };
  }
  const user = emailMatches[0];
  const userId = String(user.User_ID || '').trim();
  const userIdMatches = userId ? users.filter(candidate => String(candidate.User_ID || '').trim() === userId) : [];
  if (!userId || userIdMatches.length !== 1) {
    return { authenticated: false, email: normalizedEmail, fullName: '', role: '', error: 'Access denied: the registered user identity is missing or ambiguous. Contact an Administrator.' };
  }
  if (!isTruthySheetFlag_(user.Is_Active)) return { authenticated: false, email: normalizedEmail, fullName: String(user.Full_Name || '').trim(), role: String(user.Role_Name || '').trim(), error: 'Account inactive. Contact an Administrator.' };
  const role = normalizeRoleName_(user.Role_Name || user.Role_ID);
  const isAdmin = role === 'Administrator' && isTrustedAdministratorEmail_(normalizedEmail);
  if (role === 'Administrator' && !isAdmin) return { authenticated: false, email: normalizedEmail, fullName: user.Full_Name || normalizedEmail, role: role, error: 'Administrator privilege is not authorized for this Google account.' };
  return buildAuthenticatedUserContext_(user, normalizedEmail, isAdmin);
}

function buildAuthenticatedUserContext_(user, identity, isAdmin) {
  const roleName = normalizeRoleName_(user.Role_Name || user.Role_ID);
  const rolePerms = getEffectiveRolePermissions_(roleName, getCachedTableRecords_(DB_CONFIG.TABS.ROLE_PERMISSIONS) || []);
  let assignedProjectIds = [];
  try {
    const assignments = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
    assignedProjectIds = assignments.filter(function (a) {
      const sameUser = String(a.User_Email || '').trim().toLowerCase() === String(user.Email || '').trim().toLowerCase() ||
        (user.User_ID && String(a.User_ID || '').trim() === String(user.User_ID).trim());
      const assignmentActive = isProjectAssignmentActive_(a);
      return sameUser && assignmentActive && a.Project_ID;
    }).map(a => String(a.Project_ID).trim()).filter((id, index, all) => id && all.indexOf(id) === index);
  } catch (e) { Logger.log('Unable to read project assignments: ' + e.message); }
  const profile = { userId: user.User_ID || '', email: String(identity || user.Email || ''), fullName: user.Full_Name || identity || '', position: user.Position || '', department: user.Department || user.Department_Or_Team || '', roleName: roleName };
  return { authenticated: true, email: profile.email, fullName: profile.fullName, role: roleName, user: profile, isAdmin: Boolean(isAdmin), isGlobalViewer: Boolean(isAdmin), assignedProjectIds: assignedProjectIds, permissions: rolePerms, pageAccess: getRolePageAccess_(roleName) };
}

// Password accounts are non-administrator identities. Tokens are random bearer
// secrets; only their SHA-256 digests are stored in the Auth_Sessions sheet.
var AUTH_CALL_TOKEN_ = '';
var AUTH_SESSION_HOURS_ = 8;
var AUTH_PBKDF2_ITERATIONS_ = 120000;
var AUTH_CREDENTIAL_HEADERS_ = ['Credential_ID','User_ID','Username','Password_Salt','Password_Hash','Is_Active','Failed_Attempts','Locked_Until','Created_At','Updated_At'];
var AUTH_SESSION_HEADERS_ = ['Session_ID','Token_Hash','User_ID','Username','Identity_Email','Auth_Method','Created_At','Expires_At','Revoked_At'];

function ensureHybridAuthTables_() {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const ss = getMasterSpreadsheet_();
    [[DB_CONFIG.TABS.AUTH_CREDENTIALS, AUTH_CREDENTIAL_HEADERS_],[DB_CONFIG.TABS.AUTH_SESSIONS, AUTH_SESSION_HEADERS_]].forEach(function(pair) {
      let sh = ss.getSheetByName(pair[0]);
      if (!sh) { sh = ss.insertSheet(pair[0]); sh.getRange(1,1,1,pair[1].length).setValues([pair[1]]); sh.setFrozenRows(1); }
      else if (sh.getLastRow() === 0) sh.getRange(1,1,1,pair[1].length).setValues([pair[1]]);
      else {
        const lastCol = Math.max(sh.getLastColumn(), 1);
        const existing = sh.getRange(1,1,1,lastCol).getValues()[0].map(v => String(v || '').trim());
        const missing = pair[1].filter(h => existing.indexOf(h) === -1);
        if (missing.length) sh.getRange(1,lastCol+1,1,missing.length).setValues([missing]);
      }
    });
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function authRandomToken_() { return Utilities.getUuid().replace(/-/g,'') + Utilities.getUuid().replace(/-/g,''); }
function hashToken_(token) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token), Utilities.Charset.UTF_8)); }
function hashPassword_(password, salt) {
  const key = Utilities.newBlob(String(password), 'text/plain').getBytes();
  const saltBytes = Utilities.base64DecodeWebSafe(String(salt));
  const block = saltBytes.concat([0,0,0,1]);
  let u = Utilities.computeHmacSha256Signature(block, key), t = u.slice();
  for (let i=1; i<AUTH_PBKDF2_ITERATIONS_; i++) {
    u = Utilities.computeHmacSha256Signature(u, key);
    for (let j=0; j<t.length; j++) t[j] = ((t[j] ^ u[j]) << 24) >> 24;
  }
  return Utilities.base64EncodeWebSafe(t);
}
function createPasswordCredential_(userId, username, password, creationState) {
  ensureHybridAuthTables_();
  const normalized = String(username || '').trim().toLowerCase();
  const salt = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, authRandomToken_(), Utilities.Charset.UTF_8));
  const credentialRecord = { Credential_ID: '', User_ID: userId, Username: normalized, Password_Salt: salt, Password_Hash: hashPassword_(password, salt), Is_Active: 'TRUE', Failed_Attempts: 0, Locked_Until: '', Created_At: getNowTimestamp_(), Updated_At: getNowTimestamp_() };
  if (creationState && typeof creationState === 'object') creationState.record = credentialRecord;
  insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', 'CRD', 5, credentialRecord, function(recordObj, headers, rows) {
    const usernameIndex = headers.indexOf('Username');
    const userIdIndex = headers.indexOf('User_ID');
    if (usernameIndex < 0 || userIdIndex < 0) throw new Error('Credential Username or User_ID column is missing.');
    if (rows.some(row => String(row[usernameIndex] || '').trim().toLowerCase() === normalized)) throw new Error('Username is already registered.');
    if (rows.some(row => String(row[userIdIndex] || '').trim() === String(userId || '').trim())) throw new Error('A password credential is already linked to this user.');
    recordObj.Username = normalized;
  });
  const credentialId = String(credentialRecord.Credential_ID || '').trim();
  if (!credentialId) throw new Error('Password credential insert did not return a Credential_ID.');
  invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
  const persistedMatches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function (row) {
    return String(row.Credential_ID || '').trim() === credentialId;
  });
  if (persistedMatches.length !== 1) throw new Error('Password credential insert read-back is missing or ambiguous.');
  const persisted = persistedMatches[0];
  const expectedKeys = Object.keys(credentialRecord).sort();
  const persistedKeys = Object.keys(persisted).filter(function (key) { return key !== '_rowIndex'; }).sort();
  const mismatches = expectedKeys.filter(function (key, index) {
    if (persistedKeys[index] !== key) return true;
    if (key === 'Is_Active') return isTruthySheetFlag_(persisted[key]) !== isTruthySheetFlag_(credentialRecord[key]);
    return String(persisted[key] == null ? '' : persisted[key]) !== String(credentialRecord[key] == null ? '' : credentialRecord[key]);
  });
  if (expectedKeys.length !== persistedKeys.length || mismatches.length) {
    throw new Error('Password credential insert read-back did not match the intended fields: ' + mismatches.join(', '));
  }
  return credentialRecord;
}

function findValidAuthSession_(token) {
  const raw = String(token || '').trim();
  if (!raw) return null;
  const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.AUTH_SESSIONS);
  if (!sheet) return null;
  const lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return null;
  const headers = sheet.getRange(1,1,1,lastCol).getValues()[0].map(v => String(v || '').trim());
  const hashCol = headers.indexOf('Token_Hash') + 1;
  const sessionIdCol = headers.indexOf('Session_ID') + 1;
  if (!hashCol || !sessionIdCol) throw new Error('Session identity columns are missing from Auth_Sessions.');
  const digest = hashToken_(raw);
  const hashes = sheet.getRange(2,hashCol,lastRow-1,1).getValues();
  const matchingRows = [];
  for (let i=0; i<hashes.length; i++) if (String(hashes[i][0] || '') === digest) matchingRows.push(i+2);
  if (matchingRows.length === 0) return null;
  if (matchingRows.length !== 1) throw new Error('Session token identity is duplicated.');
  const rowNumber = matchingRows[0];
  const row = sheet.getRange(rowNumber,1,1,lastCol).getValues()[0];
  const record = {};
  headers.forEach((h,i) => record[h] = row[i]);
  const sessionId = String(record.Session_ID || '').trim();
  if (!sessionId) throw new Error('Session identity is missing.');
  const sessionIds = sheet.getRange(2,sessionIdCol,lastRow-1,1).getValues();
  const sessionIdMatches = sessionIds.filter(r => String(r[0] || '').trim() === sessionId);
  if (sessionIdMatches.length !== 1) throw new Error('Session identity is duplicated.');
  const expiry = new Date(record.Expires_At).getTime();
  if (record.Revoked_At || !expiry || expiry <= Date.now()) return null;
  record._rowIndex = rowNumber;
  return record;
}

/**
 * Reads or updates password-login failure state from the credential sheet
 * under one script lock, so simultaneous failed logins cannot lose increments.
 * mode: check | failure | reset
 */
function updatePasswordLoginState_(credentialId, mode) {
  const action = String(mode || '').trim().toLowerCase();
  if (['check', 'failure', 'reset'].indexOf(action) === -1) throw new Error('Invalid password-login state operation.');
  const id = String(credentialId || '').trim();
  if (!id) throw new Error('Credential_ID is required.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.AUTH_CREDENTIALS);
    if (!sheet) throw new Error('Authentication credentials table is missing.');
    const lastCol = sheet.getLastColumn();
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
    const idCol = headers.indexOf('Credential_ID') + 1;
    const attemptsCol = headers.indexOf('Failed_Attempts') + 1;
    const lockedCol = headers.indexOf('Locked_Until') + 1;
    const updatedCol = headers.indexOf('Updated_At') + 1;
    if (!idCol || !attemptsCol || !lockedCol || !updatedCol) throw new Error('Password-login state columns are missing.');
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error('Credential not found.');
    const ids = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
    const matchingRows = [];
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === id) matchingRows.push(i + 2);
    }
    if (matchingRows.length !== 1) throw new Error(matchingRows.length ? 'Credential identity is duplicated.' : 'Credential not found.');
    const rowNumber = matchingRows[0];
    const attempts = Number(sheet.getRange(rowNumber, attemptsCol).getValue()) || 0;
    const lockedUntil = String(sheet.getRange(rowNumber, lockedCol).getValue() || '');
    const locked = lockedUntil && new Date(lockedUntil).getTime() > Date.now();
    if (action === 'check') return { locked: Boolean(locked), lockedUntil: lockedUntil, attempts: attempts };
    if (action === 'failure') {
      if (locked) return { locked: true, lockedUntil: lockedUntil, attempts: attempts };
      const nextAttempts = attempts + 1;
      const nextLockedUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : '';
      sheet.getRange(rowNumber, attemptsCol).setValue(nextAttempts);
      sheet.getRange(rowNumber, lockedCol).setValue(nextLockedUntil);
      sheet.getRange(rowNumber, updatedCol).setValue(getNowTimestamp_());
      invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
      return { locked: Boolean(nextLockedUntil), lockedUntil: nextLockedUntil, attempts: nextAttempts };
    }
    sheet.getRange(rowNumber, attemptsCol).setValue(0);
    sheet.getRange(rowNumber, lockedCol).setValue('');
    sheet.getRange(rowNumber, updatedCol).setValue(getNowTimestamp_());
    invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
    return { locked: false, lockedUntil: '', attempts: 0 };
  } finally {
    lock.releaseLock();
  }
}

function apiLoginWithPassword(username, password) {
  ensureHybridAuthTables_();
  const name = String(username || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!name || !pass) return { success:false, error:'Enter your username and password.' };

  const initialCreds = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
  const initialMatches = initialCreds.filter(r => String(r.Username || '').trim().toLowerCase() === name);
  // A username is an authentication identity: never choose an arbitrary row if legacy data is ambiguous.
  if (initialMatches.length !== 1 || !isTruthySheetFlag_(initialMatches[0].Is_Active)) {
    Utilities.sleep(500);
    return { success:false, error:'Invalid username or password.' };
  }
  const initialCred = initialMatches[0];
  if (initialCred.Locked_Until && new Date(initialCred.Locked_Until).getTime() > Date.now()) {
    return { success:false, error:'Account temporarily locked. Contact an Administrator.' };
  }

  // Hash outside the critical section, then re-read and compare the current hash under lock.
  const candidate = hashPassword_(pass, initialCred.Password_Salt);
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);

  let outcome = 'invalid';
  let authenticatedUser = null;
  let token = '';
  let expiry = null;
  try {
    invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
    invalidateTableCache_(DB_CONFIG.TABS.USERS);
    const latestCreds = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
    const currentMatches = latestCreds.filter(r => String(r.Username || '').trim().toLowerCase() === name);
    const current = currentMatches.length === 1 ? currentMatches[0] : null;
    const credentialId = current ? String(current.Credential_ID || '').trim() : '';
    const userCredentialMatches = current
      ? latestCreds.filter(r => String(r.User_ID || '').trim() === String(current.User_ID || '').trim())
      : [];
    const credentialIdMatches = credentialId
      ? latestCreds.filter(r => String(r.Credential_ID || '').trim() === credentialId)
      : [];

    if (currentMatches.length !== 1 || !current || !credentialId || credentialIdMatches.length !== 1 ||
        userCredentialMatches.length !== 1 || !isTruthySheetFlag_(current.Is_Active)) {
      outcome = 'invalid';
    } else if (current.Locked_Until && new Date(current.Locked_Until).getTime() > Date.now()) {
      outcome = 'locked';
    } else if (candidate !== String(current.Password_Hash || '')) {
      const attempts = Number(current.Failed_Attempts || 0) + 1;
      updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', current.Credential_ID, {
        Failed_Attempts: attempts,
        Locked_Until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : '',
        Updated_At: getNowTimestamp_()
      });
      outcome = 'invalid';
    } else {
      const users = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
      const userMatches = users.filter(u => String(u.User_ID || '').trim() === String(current.User_ID || '').trim());
      const currentUser = userMatches.length === 1 ? userMatches[0] : null;
      if (userMatches.length !== 1 || !currentUser || !isTruthySheetFlag_(currentUser.Is_Active) ||
          normalizeRoleName_(currentUser.Role_Name || currentUser.Role_ID) === 'Administrator') {
        outcome = 'ineligible';
      } else {
        updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', current.Credential_ID, {
          Failed_Attempts: 0,
          Locked_Until: '',
          Updated_At: getNowTimestamp_()
        });

        token = authRandomToken_();
        expiry = new Date(Date.now() + AUTH_SESSION_HOURS_ * 60 * 60 * 1000);
        const sessionRecord = {
          Session_ID: '',
          Token_Hash: hashToken_(token),
          User_ID: currentUser.User_ID,
          Username: name,
          Identity_Email: '',
          Auth_Method: 'PASSWORD',
          Created_At: getNowTimestamp_(),
          Expires_At: expiry.toISOString(),
          Revoked_At: ''
        };
        // Persist the session and its audit event as one compensating transaction under the same lock.
        const loginAuditCtx = {
          email: 'username:' + name,
          fullName: currentUser.Full_Name,
          user: { email: 'username:' + name, fullName: currentUser.Full_Name }
        };
        saveRecordAndAuditUnderLock_(
          DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionRecord, false, null, 'SES', 6,
          loginAuditCtx, 'LOGIN', 'LOGIN', 'Authentication', 'Password login', 'Password login',
          currentUser.User_ID, null, { Auth_Method: 'PASSWORD' }
        );
        authenticatedUser = currentUser;
        outcome = 'success';
      }
    }
  } finally {
    if (ownsLock) lock.releaseLock();
  }

  if (outcome === 'locked') return { success:false, error:'Account temporarily locked. Contact an Administrator.' };
  if (outcome === 'ineligible') return { success:false, error:'This account is inactive or not eligible for password login.' };
  if (outcome !== 'success') {
    Utilities.sleep(500);
    return { success:false, error:'Invalid username or password.' };
  }

  return {
    success:true,
    token:token,
    expiresAt:expiry.toISOString(),
    user:{fullName:authenticatedUser.Full_Name,
      role:normalizeRoleName_(authenticatedUser.Role_Name || authenticatedUser.Role_ID)}
  };
}

function apiLoginWithGoogleCredential(idToken) {
  ensureHybridAuthTables_();
  const clientId = String(PropertiesService.getScriptProperties().getProperty('GOOGLE_OAUTH_CLIENT_ID') || '').trim();
  if (!clientId) return { success:false, error:'Google sign-in is not configured. Contact the Administrator.' };
  const token = String(idToken || '').trim();
  if (!token || token.length > 10000) return { success:false, error:'Invalid Google sign-in response.' };
  const response = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions:true });
  if (response.getResponseCode() !== 200) return { success:false, error:'Google could not verify this sign-in. Please try again.' };
  let claims;
  try { claims = JSON.parse(response.getContentText() || '{}'); } catch (e) { return { success:false, error:'Google identity verification failed.' }; }
  if (!claims || typeof claims !== 'object') return { success:false, error:'Google identity verification failed.' };
  const email = String(claims.email || '').trim().toLowerCase();
  const issuer = String(claims.iss || '');
  const expires = Number(claims.exp || 0);
  const issuedAt = Number(claims.iat || 0);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const subject = String(claims.sub || '').trim();
  const authorizedParty = String(claims.azp || '').trim();
  const verified = String(claims.email_verified || '').toLowerCase() === 'true';
  if (String(claims.aud || '') !== clientId || (authorizedParty && authorizedParty !== clientId) || !['accounts.google.com','https://accounts.google.com'].includes(issuer) || !verified || !email || !subject || expires <= nowSeconds || issuedAt <= 0 || issuedAt > nowSeconds + 60 || nowSeconds - issuedAt > 3600) {
    return { success:false, error:'Google identity verification failed.' };
  }
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  let user = null;
  let role = '';
  let isAdmin = false;
  let bearer = '';
  let expiry = null;
  let authError = '';
  try {
    invalidateTableCache_(DB_CONFIG.TABS.USERS);
    const users = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
    const emailMatches = users.filter(u => String(u.Email || '').trim().toLowerCase() === email);
    user = emailMatches.length === 1 ? emailMatches[0] : null;
    const userId = user ? String(user.User_ID || '').trim() : '';
    const userIdMatches = userId ? users.filter(u => String(u.User_ID || '').trim() === userId) : [];
    if (emailMatches.length !== 1 || !user || !userId || userIdMatches.length !== 1 ||
        !isTruthySheetFlag_(user.Is_Active)) {
      authError = 'This Google account is not registered or is inactive.';
    } else {
      role = normalizeRoleName_(user.Role_Name || user.Role_ID);
      isAdmin = role === 'Administrator' && isTrustedAdministratorEmail_(email);
      if (role === 'Administrator' && !isAdmin) {
        authError = 'Administrator access requires a trusted Google account.';
      } else {
        bearer = authRandomToken_();
        expiry = new Date(Date.now() + AUTH_SESSION_HOURS_*60*60*1000);
        const sessionRecord = {
          Session_ID: '',
          Token_Hash: hashToken_(bearer),
          User_ID: user.User_ID,
          Username: '',
          Identity_Email: email,
          Auth_Method: 'GOOGLE_OAUTH',
          Created_At: getNowTimestamp_(),
          Expires_At: expiry.toISOString(),
          Revoked_At: ''
        };
        // Persist the session and its audit event as one compensating transaction under the same lock.
        const loginAuditCtx = { email: email, fullName: user.Full_Name, user: { email: email, fullName: user.Full_Name } };
        saveRecordAndAuditUnderLock_(
          DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionRecord, false, null, 'SES', 6,
          loginAuditCtx, 'LOGIN', 'LOGIN', 'Authentication', 'Google OAuth login', 'Google OAuth login',
          user.User_ID, null, { Auth_Method: 'GOOGLE_OAUTH' }
        );
      }
    }
  } finally {
    if (ownsLock) lock.releaseLock();
  }
  if (authError) return { success:false, error:authError };

  return { success:true, token:bearer, expiresAt:expiry.toISOString(), user:{fullName:user.Full_Name,role:role,isAdmin:isAdmin} };
}

function apiLogout() {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const token = String(AUTH_CALL_TOKEN_ || '').trim();
  if (token) {
    const row = findValidAuthSession_(token);
    if (row) updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', row.Session_ID, { Revoked_At:getNowTimestamp_() });
  }
  return { success:true };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function assertUserAuthSessionIdentitiesUnique_(userId) {
  ensureHybridAuthTables_();
  // Destructive account operations must validate against the current sheet, not a cached session snapshot.
  invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
  const sessions = getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || [];
  const targetSessions = sessions.filter(r => String(r.User_ID || '').trim() === String(userId || '').trim());
  const seen = Object.create(null);
  targetSessions.forEach(function (session) {
    const id = String(session.Session_ID || '').trim();
    if (!id) throw new Error('A user authentication session is missing Session_ID; Administrator review is required.');
    if (seen[id]) throw new Error('A user authentication Session_ID is duplicated; Administrator review is required.');
    seen[id] = true;
    const globalMatches = sessions.filter(r => String(r.Session_ID || '').trim() === id);
    if (globalMatches.length !== 1) throw new Error('A user authentication Session_ID is duplicated across accounts; Administrator review is required.');
  });
  return targetSessions;
}
function revokeUserAuthSessions_(userId, requestedRevokedAt) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    const sessions = assertUserAuthSessionIdentitiesUnique_(userId);
    const activeSessions = sessions.filter(r => !r.Revoked_At);
    if (!activeSessions.length) return;
    const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.AUTH_SESSIONS);
    if (!sheet) throw new Error('Database table not found: ' + DB_CONFIG.TABS.AUTH_SESSIONS);
    const lastCol = sheet.getLastColumn();
    const snapshots = activeSessions.map(function (record) {
      const rowIndex = Number(record._rowIndex);
      if (!Number.isInteger(rowIndex) || rowIndex < 2 || rowIndex > sheet.getLastRow()) {
        throw new Error('A target authentication session has an invalid row reference; Administrator review is required.');
      }
      return { rowIndex:rowIndex, values:sheet.getRange(rowIndex, 1, 1, lastCol).getValues() };
    });
    const attempted = [];
    const revokedAt = String(requestedRevokedAt || getNowTimestamp_());
    try {
      activeSessions.forEach(function (record, index) {
        // Include the current row before writing: a Sheets call may persist and then throw.
        attempted.push(index);
        updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', record.Session_ID, { Revoked_At:revokedAt });
      });
      // Verify the persisted after-image before allowing deactivation or password
      // reset callers to report success. A silent write mismatch is transactional failure.
      // Keep this verification inside the try block so any mismatch enters the same compensating rollback path as a failed write.
      invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
      const persistedSessions = assertUserAuthSessionIdentitiesUnique_(userId);
      activeSessions.forEach(function (originalSession) {
        const sessionId = String(originalSession.Session_ID || '').trim();
        const matches = persistedSessions.filter(function (current) {
          return String(current.Session_ID || '').trim() === sessionId;
        });
        if (matches.length !== 1) throw new Error('Session revocation read-back is missing or ambiguous: ' + sessionId);
        const currentSession = matches[0];
        assertAuthSessionRollbackMatchesBeforeImage_(currentSession, originalSession, userId);
        if (String(currentSession.Revoked_At || '') !== revokedAt) {
          throw new Error('Session revocation read-back did not match the intended after-image: ' + sessionId);
        }
      });
    } catch (error) {
      const rollbackErrors = [];
      attempted.slice().reverse().forEach(function (index) {
        try {
          const snapshot = snapshots[index];
          const originalSession = activeSessions[index];
          // Re-read under the held mutation lock. Never restore a stale whole-row
          // before-image over a same-ID session that has since changed.
          const currentSessions = assertUserAuthSessionIdentitiesUnique_(userId);
          const matches = currentSessions.filter(function (record) {
            return String(record.Session_ID || '').trim() === String(originalSession.Session_ID || '').trim();
          });
          if (matches.length !== 1) {
            throw new Error('Session identity is missing or ambiguous during rollback; restoration is unsafe.');
          }
          const currentSession = matches[0];
          assertAuthSessionRollbackMatchesBeforeImage_(currentSession, originalSession, userId);
          const currentRevokedAt = String(currentSession.Revoked_At || '');
          const originalRevokedAt = String(originalSession.Revoked_At || '');
          if (currentRevokedAt === originalRevokedAt) return;
          if (currentRevokedAt !== String(revokedAt)) {
            throw new Error('Session revocation timestamp changed after the attempted write; restoration is unsafe.');
          }
          // Restore only the field this transaction changed. Other session fields
          // are verified above but are never rewritten during compensation.
          updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID',
            originalSession.Session_ID, { Revoked_At:originalSession.Revoked_At || '' });
        } catch (rollbackError) {
          rollbackErrors.push(String(rollbackError && rollbackError.message || rollbackError));
        }
      });
      invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
      if (rollbackErrors.length) {
        throw new Error('Session revocation failed and rollback was incomplete: ' +
          String(error && error.message || error) + '; rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
    invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function canonicalRoleIsAdmin_(roleName) { return normalizeRoleName_(roleName) === 'Administrator'; }

// Dispatcher is the only RPC surface used by the dashboard frontend. The
// wrappers below also protect direct google.script.run calls to API functions.
var PMS_API_ALLOWLIST_ = ["apiAdminDeleteUser", "apiAdminResetPassword", "apiApplyApprovedChangeSet", "apiReconcileChangeSetJournal", "apiAcknowledgeDocumentTransmittal", "apiAssignProjectCalendar", "apiArchiveProject", "apiBuildUnifiedPmoDigest", "apiCapturePmoSnapshot", "apiCreateDatabaseBackupCopy", "apiCreateProjectCalendarVersion", "apiCreateDocumentRevision", "apiCreateQualityNcr", "apiCreateQualityAction", "apiRecordQualityAcceptance", "apiRecordQualityInspectionResult", "apiTransitionQualityAction", "apiVerifyQualityAction", "apiCreateDatabaseTemplateCopy", "apiStartFreshDatabase", "apiCreateProject", "apiCreateProjectBaseline", "apiCreateUser", "apiDeleteFinancialItem", "apiDeleteProcurementItem", "apiDeleteProjectControlRecord", "apiDeleteTeamWorkloadAssignment", "apiDeleteWbsRecord", "apiDeleteWeeklyReport", "apiDispatchPmoDigestEmail", "apiExportScopedDatasetCsv", "apiApproveEvmCostBaseline", "apiApproveEvmPeriodControl", "apiCalculateEvmPeriod", "apiCreateEvmActualCost", "apiCreateEvmCostBaseline", "apiCreateEvmEarnedValueEvidence", "apiGetEvmProjectData", "apiGenerateClientPresentation", "apiGetAlertThresholdsData", "apiGetBootstrapData", "apiGetCrossModuleWorkData", "apiGetDigestTriggerStatus", "apiGetEscalationsData", "apiGetExecutiveDashboardData", "apiGetGanttAndBaselines", "apiGetGovernanceData", "apiGetPortfolioControlsSummary", "apiGetPortfolioData", "apiGetPresentationScopeOptions", "apiGetProcurementFinancialData", "apiGetProgressAndWeeklyReports", "apiGetProjectCalendar", "apiSubmitDocumentRevisionForReview", "apiRejectDocumentRevision", "apiApproveDocumentRevision", "apiRecordChangeApproval", "apiTransitionChangeRequest", "apiTransitionQualityNcr", "apiGetProjectControlRegistry", "apiGetProjectControlsInputs", "apiGetProjectEmployeeDirectory", "apiGetProjectModuleReportData", "apiGetProjectOverviewData", "apiGetProjectReferenceNames", "apiGetProjectRegisterData", "apiGetProjectWbsAndSchedule", "apiGetRoleAccessAdminData", "apiGetScheduleRiskData", "apiGetSessionContext", "apiGetSnapshotsAndTemplatesData", "apiGetSystemReadinessStatus", "apiGetTeamWorkloadData", "apiGetUsersList", "apiImportDatabaseFromGoogleSheet", "apiLoginWithGoogleCredential", "apiQuickUpdateGanttActivity", "apiRecalculateWeightedProgress", "apiReviewEvmActualCost", "apiReviewEvmEarnedValueEvidence", "apiReviewProgressLog", "apiSaveActivity", "apiSaveSubActivity", "apiSaveTask", "apiSaveExecutionDependency", "apiArchiveExecutionRecord", "apiSaveChangeRequest", "apiSaveQualityInspection", "apiSaveDigestTriggerConfig", "apiSaveFinancialItem", "apiSaveMainWbs", "apiSaveProcurementItem", "apiSaveProgressLog", "apiSaveProjectControlRecord", "apiSaveProjectWbsDepth", "apiSaveTeamWorkloadAssignment", "apiSaveWeeklyReport", "apiSubmitEvmPeriodControl", "apiSetWbsRecordArchived", "apiToggleUserStatus", "apiUpdateProject", "apiUpdateUser", "apiUpsertEscalationItem", "apiUpsertUnifiedAction", "apiTransitionUnifiedAction", "apiSaveMeetingRecord", "apiTransitionMeetingRecord"];
function contractErrorCode_(error) {
  const message = String(error && error.message || error || '').trim();
  if (/authentication required|session has expired|sign in again|account inactive/i.test(message)) return 'AUTHENTICATION_REQUIRED';
  if (/permission denied|not authorized|access denied|not assigned to this project/i.test(message)) return 'PERMISSION_DENIED';
  if (/project not found|project .* archived/i.test(message)) return 'PROJECT_NOT_FOUND';
  if (/record not found|item not found|baseline not found|request not found/i.test(message)) return 'RECORD_NOT_FOUND';
  if (/stale|already exists|already been used|duplicate|conflict|revision mismatch|request fingerprint/i.test(message)) return 'CONFLICT';
  if (/database table not found|schema .* unavailable|column .* not found/i.test(message)) return 'SCHEMA_UNAVAILABLE';
  if (/dependency unavailable|api method not found|not available/i.test(message)) return 'DEPENDENCY_UNAVAILABLE';
  if (/rollback|transaction|change-set application failed|prior execution remains prepared|administrator reconciliation is required/i.test(message)) return 'TRANSACTION_FAILED';
  if (/required|invalid|must be|cannot |unsupported|outside|mismatch|exceeds|only .* can|only .* may/i.test(message)) return 'VALIDATION_ERROR';
  return 'INTERNAL_ERROR';
}

const API_V2_REQUEST_SCHEMAS_ = Object.freeze({
  apiLoginWithPassword: { args: [{ type: 'string', allowEmpty: true }, { type: 'string', allowEmpty: true }] },
  apiLoginWithGoogleCredential: { args: [{ type: 'string', allowEmpty: true }] },
  apiLogout: { args: [] },
  apiCreateProjectCalendarVersion: { args: [{ type: 'object' }, { type: 'string' }] },
  apiAssignProjectCalendar: { args: [{ type: 'string' }, { type: 'string' }, { type: 'integer' }, { type: 'integer' }] },
  apiCreateProjectBaseline: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiRecalculateWeightedProgress: { args: [{ type: 'string' }, { type: 'string' }] },
  apiSaveMainWbs: { args: [{ type: 'object' }] },
  apiSaveActivity: { args: [{ type: 'object' }] },
  apiSaveSubActivity: { args: [{ type: 'object' }] },
  apiSaveTask: { args: [{ type: 'object' }] },
  apiSaveExecutionDependency: { args: [{ type: 'string' }, { type: 'object' }] },
  apiArchiveExecutionRecord: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'boolean' }, { type: 'string', optional: true, nullable: true }] },
  apiSaveProjectWbsDepth: { args: [{ type: 'string' }, { type: 'integer' }] },
  apiQuickUpdateGanttActivity: { args: [{ type: 'string' }, { type: 'object' }] },
  apiSaveProgressLog: { args: [{ type: 'string' }, { type: 'object' }, { type: 'boolean', optional: true, nullable: true }] },
  apiReviewProgressLog: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'boolean', optional: true, nullable: true }] },
  apiSaveWeeklyReport: { args: [{ type: 'string' }, { type: 'object' }] },
  apiSaveTeamWorkloadAssignment: { args: [{ type: 'string' }, { type: 'object' }] },
  apiSaveFinancialItem: { args: [{ type: 'string' }, { type: 'object' }] },
  apiGetProjectControlRegistry: { args: [{ type: 'string' }, { type: 'string' }] },
  apiSaveProjectControlRecord: { args: [{ type: 'string' }, { type: 'string' }, { type: 'object' }] },
  apiDeleteProjectControlRecord: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }] },
  apiGetProjectModuleReportData: { args: [{ type: 'string' }, { type: 'string' }] },
  apiGetProjectControlsInputs: { args: [{ type: 'string' }] },
  apiGetPortfolioControlsSummary: { args: [{ type: 'object', optional: true, nullable: true }] },
  apiSaveMeetingRecord: { args: [{ type: 'string' }, { type: 'object' }] },
  apiTransitionMeetingRecord: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'object' }] },
  apiSaveChangeRequest: { args: [{ type: 'string' }, { type: 'object' }] },
  apiRecordChangeApproval: { args: [{ type: 'string' }, { type: 'string' }, { type: 'object' }] },
  apiTransitionChangeRequest: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }, { type: 'string', optional: true, nullable: true }] },
  apiUpsertUnifiedAction: { args: [{ type: 'string' }, { type: 'object' }] },
  apiTransitionUnifiedAction: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }] },
  apiCreateDocumentRevision: { args: [{ type: 'string' }, { type: 'object' }] },
  apiSubmitDocumentRevisionForReview: { args: [{ type: 'string' }, { type: 'string' }] },
  apiAcknowledgeDocumentTransmittal: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiRejectDocumentRevision: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiApproveDocumentRevision: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiSaveQualityInspection: { args: [{ type: 'string' }, { type: 'object' }] },
  apiRecordQualityInspectionResult: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }, { type: 'string', optional: true, nullable: true }, { type: 'array' }] },
  apiCreateQualityNcr: { args: [{ type: 'string' }, { type: 'object' }] },
  apiCreateQualityAction: { args: [{ type: 'string' }, { type: 'object' }] },
  apiTransitionQualityAction: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }] },
  apiVerifyQualityAction: { args: [{ type: 'string' }, { type: 'string' }, { type: 'array' }, { type: 'boolean' }] },
  apiRecordQualityAcceptance: { args: [{ type: 'string' }, { type: 'object' }] },
  apiTransitionQualityNcr: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'array' }, { type: 'boolean' }] },
  apiCreateEvmCostBaseline: { args: [{ type: 'string' }, { type: 'object' }] },
  apiApproveEvmCostBaseline: { args: [{ type: 'string' }, { type: 'string' }] },
  apiCreateEvmEarnedValueEvidence: { args: [{ type: 'string' }, { type: 'object' }] },
  apiReviewEvmEarnedValueEvidence: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiCreateEvmActualCost: { args: [{ type: 'string' }, { type: 'object' }] },
  apiReviewEvmActualCost: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', optional: true, nullable: true }] },
  apiSubmitEvmPeriodControl: { args: [{ type: 'string' }, { type: 'object' }] },
  apiApproveEvmPeriodControl: { args: [{ type: 'string' }, { type: 'string' }] },
  apiCalculateEvmPeriod: { args: [{ type: 'string' }, { type: 'object' }] },
  apiGetEvmProjectData: { args: [{ type: 'string' }] },
  apiApplyApprovedChangeSet: { args: [{ type: 'string' }, { type: 'object' }] },
  apiReconcileChangeSetJournal: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string' }] },
  apiGetProjectRegisterData: { args: [{ type: 'object' }] },
  apiGetGovernanceData: { args: [{ type: 'string', allowEmpty: true }] },
  apiGetProjectOverviewData: { args: [{ type: 'string', allowEmpty: true }] },
  apiGetProjectEmployeeDirectory: { args: [{ type: 'string', allowEmpty: true }] },
  apiGetProjectWbsAndSchedule: { args: [{ type: 'string' }] },
  apiSetWbsRecordArchived: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'boolean' }, { type: 'string' }] },
  apiDeleteWbsRecord: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string' }] },
  apiGetProjectCalendar: { args: [{ type: 'string' }] },
  apiGetGanttAndBaselines: { args: [{ type: 'string' }] },
  apiArchiveProject: { args: [{ type: 'string' }, { type: 'boolean' }, { type: 'string' }] },
  apiUpdateProject: { args: [{ type: 'string' }, { type: 'object' }, { type: 'string' }] },
  apiCreateProject: { args: [{ type: 'object' }] },
  apiGetPortfolioData: { args: [{ type: 'object' }] },
  apiGetSessionContext: { args: [] },
  apiGetBootstrapData: { args: [] },
  apiGetProgressAndWeeklyReports: { args: [{ type: 'string' }] },
  apiDeleteWeeklyReport: { args: [{ type: 'string' }, { type: 'string' }] },
  apiGetTeamWorkloadData: { args: [{ type: 'string' }] },
  apiDeleteTeamWorkloadAssignment: { args: [{ type: 'string' }, { type: 'string' }] },
  apiGetProcurementFinancialData: { args: [{ type: 'string' }] },
  apiGetProjectReferenceNames: { args: [{ type: 'string' }] },
  apiSaveProcurementItem: { args: [{ type: 'string' }, { type: 'object' }] },
  apiDeleteProcurementItem: { args: [{ type: 'string' }, { type: 'string' }] },
  apiDeleteFinancialItem: { args: [{ type: 'string' }, { type: 'string' }] },
  apiGetExecutiveDashboardData: { args: [{ type: 'string', allowEmpty: true }] },
  apiCreateDatabaseBackupCopy: { args: [] },
  apiCreateDatabaseTemplateCopy: { args: [] },
  apiImportDatabaseFromGoogleSheet: { args: [{ type: 'string' }] },
  apiStartFreshDatabase: { args: [{ type: 'string' }] },
  apiExportScopedDatasetCsv: { args: [{ type: 'string' }, { type: 'string', allowEmpty: true }] },
  apiGetRoleAccessAdminData: { args: [{ type: 'string', allowEmpty: true }] },
  apiGetAlertThresholdsData: { args: [{ type: 'string', allowEmpty: true }, { type: 'object' }] },
  apiGetScheduleRiskData: { args: [{ type: 'string', allowEmpty: true }, { type: 'object' }] },
  apiBuildUnifiedPmoDigest: { args: [{ type: 'string', allowEmpty: true }, { type: 'object' }] },
  apiDispatchPmoDigestEmail: { args: [{ type: 'string' }, { type: 'string' }, { type: 'string' }, { type: 'string', allowEmpty: true }] },
  apiGetDigestTriggerStatus: { args: [{ type: 'string', allowEmpty: true }] },
  apiSaveDigestTriggerConfig: { args: [{ type: 'object' }, { type: 'string', allowEmpty: true }] },
  apiGetEscalationsData: { args: [{ type: 'string', allowEmpty: true }] },
  apiUpsertEscalationItem: { args: [{ type: 'object' }, { type: 'string', allowEmpty: true }] },
  apiGetSnapshotsAndTemplatesData: { args: [{ type: 'string', allowEmpty: true }] },
  apiCapturePmoSnapshot: { args: [{ type: 'object' }, { type: 'string', allowEmpty: true }] },
  apiGetCrossModuleWorkData: { args: [{ type: 'string', allowEmpty: true }, { type: 'object' }] },
  apiGetSystemReadinessStatus: { args: [{ type: 'string', allowEmpty: true }] },
  apiGetPresentationScopeOptions: { args: [{ type: 'string' }] },
  apiGenerateClientPresentation: { args: [{ type: 'object' }] },
  apiToggleUserStatus: { args: [{ type: 'string' }, { type: 'boolean' }, { type: 'string', optional: true }] },
  apiGetUsersList: { args: [] },
  apiAdminResetPassword: { args: [{ type: 'string' }, { type: 'string' }] },
  apiUpdateUser: { args: [{ type: 'string' }, { type: 'object' }] },
  apiCreateUser: { args: [{ type: 'object' }] },
  apiAdminDeleteUser: { args: [{ type: 'string' }, { type: 'string' }] }
});

const API_V2_OBJECT_SCHEMAS_ = Object.freeze({
  apiSaveMainWbs: {
    argumentIndex: 0,
    fields: {
      Project_ID: { type: 'string', required: true },
      Module_Name: { type: 'string', required: true },
      WBS_Code: { type: 'string', allowEmpty: true },
      Sequence: { type: 'number' },
      WBS_Weight: { type: 'number' },
      Baseline_Start_Date: { type: 'string', allowEmpty: true },
      Baseline_Finish_Date: { type: 'string', allowEmpty: true },
      Baseline_Duration: { type: 'number' },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Actual_Finish_Date: { type: 'string', allowEmpty: true },
      Actual_Duration: { type: 'number' },
      Planned_Progress: { type: 'number' },
      Actual_Progress: { type: 'number' },
      Status: { type: 'string', allowEmpty: true },
      Remarks: { type: 'string', allowEmpty: true }
    }
  },
  apiSaveActivity: {
    argumentIndex: 0,
    fields: {
      Project_ID: { type: 'string', required: true },
      Main_WBS_ID: { type: 'string', required: true },
      Activity_Name: { type: 'string', required: true },
      Activity_Weight: { type: 'number' },
      Target_Quantity: { type: 'number' },
      Actual_Quantity: { type: 'number' },
      Baseline_Start_Date: { type: 'string', allowEmpty: true },
      Baseline_Finish_Date: { type: 'string', allowEmpty: true },
      Baseline_Duration: { type: 'number' },
      Forecast_Start_Date: { type: 'string', allowEmpty: true },
      Forecast_Finish_Date: { type: 'string', allowEmpty: true },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Actual_Finish_Date: { type: 'string', allowEmpty: true },
      Planned_Progress: { type: 'number' },
      Actual_Progress: { type: 'number' },
      Predecessor_ID: { type: 'string', allowEmpty: true },
      Dependency_Type: { type: 'string', allowEmpty: true },
      Lag_Or_Lead_Days: { type: 'number' },
      Status: { type: 'string', allowEmpty: true }
    }
  },
  apiSaveSubActivity: {
    argumentIndex: 0,
    fields: {
      Project_ID: { type: 'string', required: true },
      Activity_ID: { type: 'string', required: true },
      Sub_Activity_Name: { type: 'string', required: true },
      Sub_Activity_Code: { type: 'string', allowEmpty: true },
      Sequence: { type: 'number' },
      Target_Quantity: { type: 'number' },
      Actual_Quantity: { type: 'number' },
      Activity_Weight: { type: 'number' },
      Baseline_Start_Date: { type: 'string', allowEmpty: true },
      Baseline_Finish_Date: { type: 'string', allowEmpty: true },
      Baseline_Duration: { type: 'number' },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Actual_Finish_Date: { type: 'string', allowEmpty: true },
      Actual_Duration: { type: 'number' },
      Planned_Progress: { type: 'number' },
      Actual_Progress: { type: 'number' },
      Status: { type: 'string', allowEmpty: true }
    }
  },
  apiSaveExecutionDependency: {
    argumentIndex: 1,
    fields: {
      Predecessor_ID: { type: 'string', allowEmpty: true },
      Successor_ID: { type: 'string', required: true },
      Dependency_Type: { type: 'string', required: true },
      Lag_Or_Lead_Days: { type: 'number', required: true }
    }
  },
  apiSaveTask: {
    argumentIndex: 0,
    fields: {
      Project_ID: { type: 'string', required: true },
      Parent_Type: { type: 'string', allowEmpty: true },
      Parent_ID: { type: 'string', allowEmpty: true },
      Task_Name: { type: 'string', required: true },
      Task_Code: { type: 'string', allowEmpty: true },
      Sequence: { type: 'number' },
      Assigned_To_User_ID: { type: 'string', allowEmpty: true },
      Assigned_To_Email: { type: 'string', allowEmpty: true },
      Target_Quantity: { type: 'number' },
      Actual_Quantity: { type: 'number' },
      Task_Weight: { type: 'number' },
      Baseline_Start_Date: { type: 'string', allowEmpty: true },
      Baseline_Finish_Date: { type: 'string', allowEmpty: true },
      Baseline_Duration: { type: 'number' },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Actual_Finish_Date: { type: 'string', allowEmpty: true },
      Actual_Duration: { type: 'number' },
      Planned_Progress: { type: 'number' },
      Actual_Progress: { type: 'number' },
      Status: { type: 'string', allowEmpty: true }
    }
  },
  apiCreateEvmEarnedValueEvidence: {
    argumentIndex: 1,
    fields: {
      Measurement_Method: { type: 'string', required: true },
      Evidence_Date: { type: 'string', required: true },
      Control_Period: { type: 'string', required: true },
      Earned_Value_Amount: { type: 'number', required: true },
      Currency_Code: { type: 'string', required: true },
      Activity_ID: { type: 'string', allowEmpty: true },
      Sub_Activity_ID: { type: 'string', allowEmpty: true },
      Task_ID: { type: 'string', allowEmpty: true },
      WBS_ID: { type: 'string', allowEmpty: true },
      Source_Acceptance_ID: { type: 'string', allowEmpty: true },
      Evidence_Document_IDs: { type: 'array' }
    }
  },
  apiRecordQualityAcceptance: {
    argumentIndex: 1,
    fields: {
      Activity_ID: { type: 'string', allowEmpty: true },
      Sub_Activity_ID: { type: 'string', allowEmpty: true },
      Task_ID: { type: 'string', allowEmpty: true },
      WBS_ID: { type: 'string', allowEmpty: true },
      Acceptance_Type: { type: 'string', required: true },
      Accepted_Quantity: { type: 'number', required: true },
      Unit: { type: 'string', allowEmpty: true },
      evidenceIds: { type: 'array' }
    }
  },
  apiCreateEvmActualCost: {
    argumentIndex: 1,
    fields: {
      Cost_Date: { type: 'string', required: true },
      Control_Period: { type: 'string', required: true },
      Cost_Category: { type: 'string', required: true },
      Actual_Cost_Amount: { type: 'number', required: true },
      Currency_Code: { type: 'string', required: true },
      Description: { type: 'string', allowEmpty: true },
      Source_Financial_ID: { type: 'string', allowEmpty: true },
      Evidence_Document_IDs: { type: 'array' }
    }
  },
  apiSaveChangeRequest: {
    argumentIndex: 1,
    fields: {
      Title: { type: 'string', aliases: ['title'], required: true },
      Rationale: { type: 'string', aliases: ['rationale'], required: true },
      Impact_Assessment_JSON: { type: 'object', aliases: ['impactAssessment'] },
      supportingDocumentIds: { type: 'array' }
    }
  },
  apiRecordChangeApproval: {
    argumentIndex: 2,
    fields: {
      Stage_Key: { type: 'string', aliases: ['stageKey'], required: true },
      Stage_Order: { type: 'number', aliases: ['order'], required: true },
      Required_Role: { type: 'string', aliases: ['requiredRole'], required: true },
      Assigned_To: { type: 'string', aliases: ['assignedTo'], required: true },
      Status: { type: 'string', aliases: ['status'] },
      Due_At: { type: 'string', aliases: ['dueAt'] },
      Skip_Reason: { type: 'string', aliases: ['skipReason'] }
    }
  },
  apiSaveTeamWorkloadAssignment: {
    argumentIndex: 1,
    fields: {
      Employee_Name: { type: 'string', required: true },
      Workload_Allocation_Pct: { type: 'number' },
      Main_WBS_ID: { type: 'string', allowEmpty: true },
    }
  },
  apiSaveProcurementItem: {
    argumentIndex: 1,
    fields: {
      Item_Description: { type: 'string', required: true },
      Quantity: { type: 'number' },
      Unit_Cost: { type: 'number' },
      Total_Cost: { type: 'number' },
      Main_WBS_ID: { type: 'string', allowEmpty: true }
    }
  },
  apiSaveFinancialItem: {
    argumentIndex: 1,
    fields: {
      Cost_Category: { type: 'string', required: true },
      Budget_Amount: { type: 'number' },
      Committed_Amount: { type: 'number' },
      Actual_Spend: { type: 'number' },
      Main_WBS_ID: { type: 'string', allowEmpty: true }
    }
  },
  apiUpsertUnifiedAction: {
    argumentIndex: 1,
    fields: {
      Source_Module: { type: 'string', aliases: ['sourceModule'], required: true },
      Source_Record_ID: { type: 'string', aliases: ['sourceRecordId'], required: true },
      Title: { type: 'string', aliases: ['title'], required: true },
      Owner_Email: { type: 'string', aliases: ['owner'], required: true },
      Priority: { type: 'string', aliases: ['priority'], required: true },
      Due_Date: { type: 'string', aliases: ['dueDate'], required: true },
      Status: { type: 'string', aliases: ['status'] },
      evidenceIds: { type: 'array' }
    }
  },
  apiSaveQualityInspection: {
    argumentIndex: 1,
    fields: {
      Inspection_Type: { type: 'string', aliases: ['inspectionType'], required: true },
      Activity_ID: { type: 'string', aliases: ['activityId'], allowEmpty: true },
      WBS_ID: { type: 'string', aliases: ['wbsId'], allowEmpty: true },
      evidenceIds: { type: 'array' }
    }
  },
  apiCreateQualityNcr: {
    argumentIndex: 1,
    fields: {
      Description: { type: 'string', aliases: ['description'], required: true },
      Severity: { type: 'string', aliases: ['severity'], required: true },
      Inspection_ID: { type: 'string', aliases: ['inspectionId'], allowEmpty: true },
      Activity_ID: { type: 'string', aliases: ['activityId'], allowEmpty: true },
      WBS_ID: { type: 'string', aliases: ['wbsId'], allowEmpty: true }
    }
  },
  apiCreateQualityAction: {
    argumentIndex: 1,
    fields: {
      NCR_ID: { type: 'string', aliases: ['ncrId'], required: true },
      Action_Type: { type: 'string', aliases: ['actionType'], required: true },
      Description: { type: 'string', aliases: ['description'], required: true },
      Owner_Email: { type: 'string', aliases: ['ownerEmail'], required: true },
      Due_Date: { type: 'string', aliases: ['dueDate'], required: true },
      Verification_Method: { type: 'string', aliases: ['verificationMethod'], required: true }
    }
  },
  apiCreateEvmCostBaseline: {
    argumentIndex: 1,
    fields: {
      Currency_Code: { type: 'string', required: true },
      Budget_At_Completion: { type: 'number', required: true },
      Time_Phased_Periods: { type: 'array', required: true },
      Source_Change_Request_ID: { type: 'string', allowEmpty: true }
    }
  },
  apiSubmitEvmPeriodControl: {
    argumentIndex: 1,
    fields: {
      Control_Period: { type: 'string', required: true },
      Currency_Code: { type: 'string', required: true },
      As_Of_Date: { type: 'string', required: true },
      Period_Start: { type: 'string', required: true },
      Period_End: { type: 'string', required: true },
      Measurement_Method: { type: 'string', required: true },
      Declared_EV_Evidence_Count: { type: 'number', required: true },
      Declared_Earned_Value_Total: { type: 'number', required: true },
      Declared_Actual_Cost_Count: { type: 'number', required: true },
      Declared_Actual_Cost_Total: { type: 'number', required: true },
      Reconciliation_Note: { type: 'string', required: true },
      Evidence_Document_IDs: { type: 'array' }
    }
  },
  apiCalculateEvmPeriod: {
    argumentIndex: 1,
    fields: {
      Control_Period: { type: 'string', required: true },
      Period_Start: { type: 'string', required: true },
      Period_End: { type: 'string', required: true },
      As_Of_Date: { type: 'string', required: true },
      Measurement_Method: { type: 'string', required: true }
    }
  },
  apiSaveMeetingRecord: {
    argumentIndex: 1,
    fields: {
      Meeting_Type: { type: 'string', aliases: ['meetingType'], required: true },
      Title: { type: 'string', aliases: ['title'], required: true },
      Meeting_Date: { type: 'string', aliases: ['meetingDate'], required: true },
      Chair_Email: { type: 'string', aliases: ['chairEmail'], allowEmpty: true },
      Attendees: { type: 'array', aliases: ['attendees'] },
      Agenda_JSON: { type: 'object', aliases: ['agenda'] },
      Decisions_JSON: { type: 'object', aliases: ['decisions'] },
      Minutes: { type: 'string', aliases: ['minutes'], allowEmpty: true }
    }
  },
  apiCreateDocumentRevision: {
    argumentIndex: 1,
    fields: {
      Document_Number: { type: 'string', aliases: ['documentNumber'], required: true },
      Title: { type: 'string', aliases: ['title'], required: true },
      Document_Type: { type: 'string', aliases: ['documentType'], required: true },
      Revision: { type: 'number', aliases: ['revision'], required: true },
      Drive_File_ID: { type: 'string', aliases: ['driveFileId'], required: true },
      Transmittal_Number: { type: 'string', allowEmpty: true },
      Expiry_Date: { type: 'string', allowEmpty: true }
    }
  },
  apiSaveProgressLog: {
    argumentIndex: 1,
    fields: {
      Activity_ID: { type: 'string', allowEmpty: true },
      Main_WBS_ID: { type: 'string', allowEmpty: true },
      Log_Date: { type: 'string', allowEmpty: true },
      Quantity_Accomplished: { type: 'number' },
      Reported_Progress_Pct: { type: 'number' }
    }
  },
  apiSaveWeeklyReport: {
    argumentIndex: 1,
    fields: {
      Reporting_Week: { type: 'string', allowEmpty: true },
      Reporting_Period: { type: 'string', allowEmpty: true },
      Main_WBS_ID: { type: 'string', allowEmpty: true },
      Overall_Planned_Progress: { type: 'number' },
      Overall_Actual_Progress: { type: 'number' }
    }
  },
  apiQuickUpdateGanttActivity: {
    argumentIndex: 1,
    fields: {
      Baseline_Start_Date: { type: 'string', allowEmpty: true },
      Baseline_Finish_Date: { type: 'string', allowEmpty: true },
      Forecast_Start_Date: { type: 'string', allowEmpty: true },
      Forecast_Finish_Date: { type: 'string', allowEmpty: true },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Actual_Finish_Date: { type: 'string', allowEmpty: true },
      Planned_Progress: { type: 'number' },
      Actual_Progress: { type: 'number' },
      Status: { type: 'string', allowEmpty: true },
      Is_Critical: { type: 'boolean' }
    }
  },
  apiSaveChangeRequest: {
    argumentIndex: 1,
    fields: {
      Title: { type: 'string', aliases: ['title'], required: true },
      Rationale: { type: 'string', aliases: ['rationale'], required: true },
      Description: { type: 'string', aliases: ['description'], allowEmpty: true },
      Impact_Assessment_JSON: { type: 'object', aliases: ['impactAssessment'] },
      Supporting_Document_IDs_JSON: { type: 'array', aliases: ['supportingDocumentIds'] }
    }
  },
  apiTransitionMeetingRecord: {
    argumentIndex: 3,
    fields: {
      Cancellation_Reason: { type: 'string', aliases: ['cancellationReason'], allowEmpty: true },
      Minutes: { type: 'string', aliases: ['minutes'], allowEmpty: true },
      Decisions_JSON: { type: 'object', aliases: ['decisions'] }
    }
  },
  apiRecordChangeApproval: {
    argumentIndex: 2,
    fields: {
      Stage_Key: { type: 'string', aliases: ['stageKey'], required: true },
      Stage_Order: { type: 'number', aliases: ['order'], required: true },
      Required_Role: { type: 'string', aliases: ['requiredRole'], required: true },
      Assigned_To: { type: 'string', aliases: ['assignedTo'], required: true },
      Status: { type: 'string', allowEmpty: true },
      Decision: { type: 'string', aliases: ['decision'], allowEmpty: true },
      Comments: { type: 'string', aliases: ['comments'], allowEmpty: true },
      Delegated_From: { type: 'string', allowEmpty: true },
      Due_At: { type: 'string', aliases: ['dueAt'], allowEmpty: true },
      Skip_Reason: { type: 'string', aliases: ['skipReason'], allowEmpty: true }
    }
  },
  apiCreateProject: {
    argumentIndex: 0,
    fields: {
      Project_Name: { type: 'string', required: true },
      Project_ID: { type: 'string', allowEmpty: true },
      Client: { type: 'string', allowEmpty: true },
      Project_Description: { type: 'string', allowEmpty: true },
      Project_Category: { type: 'string', allowEmpty: true },
      Project_Manager: { type: 'string', allowEmpty: true },
      Project_Team: { type: 'string', allowEmpty: true },
      Project_Location: { type: 'string', allowEmpty: true },
      Currency: { type: 'string', allowEmpty: true },
      Contract_Value: { type: 'number' },
      Approved_Budget: { type: 'number' },
      Contract_Start_Date: { type: 'string', allowEmpty: true },
      Contract_Completion_Date: { type: 'string', allowEmpty: true },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Forecast_Completion_Date: { type: 'string', allowEmpty: true },
      Actual_Completion_Date: { type: 'string', allowEmpty: true },
      Progress_Method: { type: 'string', allowEmpty: true },
      Overall_Planned_Progress: { type: 'number' },
      Overall_Actual_Progress: { type: 'number' },
      Project_Status: { type: 'string', allowEmpty: true },
      Project_Health: { type: 'string', allowEmpty: true },
      Priority: { type: 'string', allowEmpty: true },
      Remarks: { type: 'string', allowEmpty: true }
    }
  },
  apiUpdateProject: {
    argumentIndex: 1,
    fields: {
      Project_Name: { type: 'string', allowEmpty: true },
      Client: { type: 'string', allowEmpty: true },
      Project_Description: { type: 'string', allowEmpty: true },
      Project_Category: { type: 'string', allowEmpty: true },
      Project_Manager: { type: 'string', allowEmpty: true },
      Project_Team: { type: 'string', allowEmpty: true },
      Project_Location: { type: 'string', allowEmpty: true },
      Currency: { type: 'string', allowEmpty: true },
      Contract_Value: { type: 'number' },
      Approved_Budget: { type: 'number' },
      Contract_Start_Date: { type: 'string', allowEmpty: true },
      Contract_Completion_Date: { type: 'string', allowEmpty: true },
      Actual_Start_Date: { type: 'string', allowEmpty: true },
      Forecast_Completion_Date: { type: 'string', allowEmpty: true },
      Actual_Completion_Date: { type: 'string', allowEmpty: true },
      Progress_Method: { type: 'string', allowEmpty: true },
      Overall_Planned_Progress: { type: 'number' },
      Overall_Actual_Progress: { type: 'number' },
      Project_Status: { type: 'string', allowEmpty: true },
      Project_Health: { type: 'string', allowEmpty: true },
      Priority: { type: 'string', allowEmpty: true },
      Remarks: { type: 'string', allowEmpty: true }
    }
  }
});

function validateApiV2Request_(endpoint, args) {
  const schema = API_V2_REQUEST_SCHEMAS_[String(endpoint || '').trim()];
  if (!schema) return true;
  const specs = schema.args || [];
  const minimum = specs.filter(function (spec) { return spec.optional !== true; }).length;
  if (args.length < minimum || args.length > specs.length) {
    throw new TypeError('Invalid argument count for ' + endpoint + '; expected ' + minimum + ' to ' + specs.length + '.');
  }
  specs.forEach(function (spec, index) {
    if (index >= args.length) {
      if (spec.optional !== true) throw new TypeError('Missing required argument ' + (index + 1) + ' for ' + endpoint + '.');
      return;
    }
    const value = args[index];
    if ((value === null || value === undefined) && (spec.optional === true || spec.nullable === true)) return;
    let valid = false;
    if (spec.type === 'string') valid = typeof value === 'string' && (spec.allowEmpty === true || value.trim().length > 0);
    else if (spec.type === 'object') valid = value !== null && typeof value === 'object' && !Array.isArray(value);
    else if (spec.type === 'array') valid = Array.isArray(value);
    else if (spec.type === 'boolean') valid = typeof value === 'boolean';
    else if (spec.type === 'integer') valid = Number.isInteger(value) || (typeof value === 'string' && /^-?\d+$/.test(value.trim()));
    else if (spec.type === 'number') valid = Number.isFinite(Number(value));
    if (!valid) throw new TypeError('Invalid ' + spec.type + ' argument ' + (index + 1) + ' for ' + endpoint + '.');
  });
  const nestedSchema = API_V2_OBJECT_SCHEMAS_[String(endpoint || '').trim()];
  if (nestedSchema) {
    const payload = args[nestedSchema.argumentIndex];
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new TypeError('Invalid object argument ' + (nestedSchema.argumentIndex + 1) + ' for ' + endpoint + '.');
    }
    Object.keys(nestedSchema.fields).forEach(function (field) {
      const spec = nestedSchema.fields[field];
      const names = [field].concat(spec.aliases || []);
      let value;
      let supplied = false;
      for (let i = 0; i < names.length; i++) {
        if (Object.prototype.hasOwnProperty.call(payload, names[i])) {
          value = payload[names[i]];
          supplied = true;
          break;
        }
      }
      if (!supplied || value === undefined || value === null || value === '') {
        if (spec.required) throw new TypeError('Missing required field ' + field + ' for ' + endpoint + '.');
        return;
      }
      let valid = false;
      if (spec.type === 'string') valid = typeof value === 'string' && (spec.allowEmpty === true || value.trim().length > 0);
      else if (spec.type === 'array') valid = Array.isArray(value);
      else if (spec.type === 'object') valid = value !== null && typeof value === 'object' && !Array.isArray(value);
      else if (spec.type === 'boolean') valid = typeof value === 'boolean';
      else if (spec.type === 'number') valid = Number.isFinite(Number(value)) && String(value).trim() !== '';
      if (!valid) throw new TypeError('Invalid ' + spec.type + ' field ' + field + ' for ' + endpoint + '.');
    });
    if (String(endpoint || '').trim() === 'apiRecordQualityAcceptance') {
      const childCount = ['Sub_Activity_ID', 'Task_ID'].filter(function (field) {
        return String(payload[field] || '').trim() !== '';
      }).length;
      if (childCount > 1 || (childCount === 0 && !String(payload.Activity_ID || '').trim())) {
        throw new TypeError('Quality Acceptance must identify exactly one Activity, Sub-Activity, or Task execution node.');
      }
    }
    if (String(endpoint || '').trim() === 'apiSaveTask' &&
        !String(payload.Task_ID || '').trim()) {
      if (!String(payload.Parent_Type || '').trim()) {
        throw new TypeError('Missing required field Parent_Type for new Task.');
      }
      if (!String(payload.Parent_ID || '').trim()) {
        throw new TypeError('Missing required field Parent_ID for new Task.');
      }
    }
    if (String(endpoint || '').trim() === 'apiSaveWeeklyReport' &&
        !String(payload.Reporting_Week || payload.Reporting_Period || '').trim()) {
      throw new TypeError('Weekly Report must identify a Reporting_Week or Reporting_Period.');
    }
    if (String(endpoint || '').trim() === 'apiCreateEvmEarnedValueEvidence' &&
        String(payload.Sub_Activity_ID || '').trim() && String(payload.Task_ID || '').trim()) {
      throw new TypeError('EVM evidence cannot identify both a Sub-Activity and a Task as its execution node.');
    }
  }
  return true;
}


const API_V2_RESPONSE_SCHEMAS_ = Object.freeze({
  apiGetSessionContext: { requiredTopLevelFields: ['context'], objectTopLevelFields: ['context'] },
  apiRecalculateWeightedProgress: { requiredTopLevelFields: ['summary'], objectTopLevelFields: ['summary'] },
  apiGetPublishedClientDeckByToken: { requiredTopLevelFields: ['deck'], objectTopLevelFields: ['deck'] },
  apiStartFreshDatabase: { requiredTopLevelFields: ['backupName', 'backupUrl'], stringTopLevelFields: ['backupName', 'backupUrl'], arrayTopLevelFields: ['clearedTabs', 'preserved'], numberTopLevelFields: ['rowsCleared'] },
  apiSaveMainWbs: { recordKey: 'mainWbs', requiredRecordFields: ['Main_WBS_ID', 'Project_ID', 'WBS_Code', 'Module_Name'] },
  apiSaveActivity: { recordKey: 'activity', requiredRecordFields: ['Activity_ID', 'Project_ID', 'Main_WBS_ID', 'Activity_Name'], requireRollSummary: true },
  apiSaveSubActivity: { recordKey: 'subActivity', requiredRecordFields: ['Sub_Activity_ID', 'Project_ID', 'Activity_ID', 'Sub_Activity_Name'], requireRollSummary: true },
  apiSaveTask: { recordKey: 'task', requiredRecordFields: ['Task_ID', 'Project_ID', 'Parent_Type', 'Parent_ID', 'Task_Name'], requireRollSummary: true },
  apiArchiveExecutionRecord: { requiredTopLevelFields: ['recordType', 'recordId', 'isArchived'], booleanTopLevelFields: ['isArchived'] },
  apiSaveProgressLog: { recordKey: 'log', requiredRecordFields: ['Log_ID', 'Project_ID', 'Log_Date', 'Approval_Status'], requireRollSummary: true },
  apiSaveWeeklyReport: { recordKey: 'report', requiredRecordFields: ['Report_ID', 'Project_ID'], requiredOneOfRecordFields: ['Reporting_Week', 'Reporting_Period'] },
  apiSaveTeamWorkloadAssignment: { recordKey: 'assignment', requiredRecordFields: ['Assignment_ID', 'Assigned_Project_ID', 'Employee_Name'] },
  apiSaveFinancialItem: { recordKey: 'item', requiredRecordFields: ['Financial_ID', 'Project_ID', 'Cost_Category'] },
  apiSaveExecutionDependency: { recordKey: 'dependency', allowNullRecord: true, requiredRecordFields: ['Dependency_ID', 'Project_ID', 'Successor_ID', 'Dependency_Type'] },
  apiSaveMeetingRecord: { requiredTopLevelFields: ['meetingId', 'status'] },
  apiTransitionMeetingRecord: { requiredTopLevelFields: ['meetingId', 'status'] },
  apiSaveChangeRequest: { requiredTopLevelFields: ['changeRequestId', 'status'] },
  apiRecordChangeApproval: { requiredTopLevelFields: ['approvalId', 'status'] },
  apiTransitionChangeRequest: { requiredTopLevelFields: ['changeRequestId', 'status'] },
  apiUpsertUnifiedAction: { requiredTopLevelFields: ['actionId', 'status'] },
  apiTransitionUnifiedAction: { requiredTopLevelFields: ['actionId', 'status'] },
  apiCreateDocumentRevision: { requiredTopLevelFields: ['documentRecordId', 'revision'] },
  apiSubmitDocumentRevisionForReview: { requiredTopLevelFields: ['documentRecordId', 'status', 'transmittalNumber'] },
  apiAcknowledgeDocumentTransmittal: { requiredTopLevelFields: ['documentRecordId', 'transmittalNumber', 'receivedAt'] },
  apiRejectDocumentRevision: { requiredTopLevelFields: ['documentRecordId', 'status'] },
  apiApproveDocumentRevision: { requiredTopLevelFields: ['documentRecordId', 'status'] },
  apiSaveQualityInspection: { requiredTopLevelFields: ['inspectionId', 'status'] },
  apiRecordQualityInspectionResult: { requiredTopLevelFields: ['inspectionId', 'status', 'result'] },
  apiCreateQualityNcr: { requiredTopLevelFields: ['ncrId', 'status'] },
  apiCreateQualityAction: { requiredTopLevelFields: ['qualityActionId', 'status'] },
  apiTransitionQualityAction: { requiredTopLevelFields: ['qualityActionId', 'status'] },
  apiVerifyQualityAction: { requiredTopLevelFields: ['qualityActionId', 'status'] },
  apiRecordQualityAcceptance: { requiredTopLevelFields: ['acceptanceId', 'status', 'acceptedQuantity'] },
  apiTransitionQualityNcr: { requiredTopLevelFields: ['ncrId', 'status'] },
  apiCreateEvmCostBaseline: { recordKey: 'item', requiredRecordFields: ['Cost_Baseline_ID', 'Project_ID', 'Baseline_Revision', 'Status', 'Currency_Code'] },
  apiApproveEvmCostBaseline: { requiredTopLevelFields: ['id', 'status'] },
  apiCreateEvmEarnedValueEvidence: { recordKey: 'item', requiredRecordFields: ['EV_Evidence_ID', 'Project_ID', 'Cost_Baseline_ID', 'Control_Period', 'Approval_Status'] },
  apiReviewEvmEarnedValueEvidence: { requiredTopLevelFields: ['id', 'status'] },
  apiCreateEvmActualCost: { recordKey: 'item', requiredRecordFields: ['Actual_Cost_ID', 'Project_ID', 'Cost_Baseline_ID', 'Control_Period', 'Approval_Status'] },
  apiReviewEvmActualCost: { requiredTopLevelFields: ['id', 'status'] },
  apiSubmitEvmPeriodControl: { recordKey: 'item', requiredRecordFields: ['EVM_Control_ID', 'Project_ID', 'Cost_Baseline_ID', 'Control_Period', 'Status'] },
  apiCalculateEvmPeriod: { recordKey: 'item', requiredRecordFields: ['EVM_Period_ID', 'Project_ID', 'Cost_Baseline_ID', 'Control_Period', 'Status'] },
  apiApproveEvmPeriodControl: { requiredTopLevelFields: ['id', 'status', 'reconciledCount', 'reconciledTotal', 'reconciledEarnedValueCount', 'reconciledEarnedValueTotal'] },
  apiExportScopedDatasetCsv: {
    requiredTopLevelFields: ['dataset', 'module', 'rowCount', 'filename', 'csvContent', 'missingTabs'],
    stringTopLevelFields: ['dataset', 'module', 'filename', 'csvContent'],
    numberTopLevelFields: ['rowCount'],
    arrayTopLevelFields: ['missingTabs']
  },
  apiCreateProject: { recordKey: 'project', requiredRecordFields: ['Project_ID', 'Project_Name'] },
  apiUpdateProject: { recordKey: 'project', requiredRecordFields: ['Project_ID', 'Project_Name'] },
  apiArchiveProject: { recordKey: 'project', requiredRecordFields: ['Project_ID', 'Project_Name', 'Project_Status'] },
  apiSetWbsRecordArchived: { requiredTopLevelFields: ['recordType', 'recordId', 'isArchived'], booleanTopLevelFields: ['isArchived'] },
  apiCreateProjectBaseline: { recordKey: 'baseline', requiredRecordFields: ['Baseline_ID', 'Project_ID', 'Revision_Number', 'Baseline_Name'] },
  apiQuickUpdateGanttActivity: { recordKey: 'activity', requiredRecordFields: ['Activity_ID', 'Project_ID', 'Main_WBS_ID', 'Activity_Name'], requireRollSummary: true },
  apiSaveProcurementItem: { recordKey: 'item', requiredRecordFields: ['Procurement_ID', 'Project_ID', 'Item_Description'] },
  apiCreateUser: { recordKey: 'user', requiredRecordFields: ['User_ID'] },
  apiUpdateUser: { recordKey: 'user', requiredRecordFields: ['User_ID'] },
  apiToggleUserStatus: { objectTopLevelFields: ['user'] },
  apiAdminDeleteUser: { requiredTopLevelFields: ['deletedUserId', 'retainedAuditHistory'], stringTopLevelFields: ['deletedUserId'], booleanTopLevelFields: ['retainedAuditHistory'] },
  apiDeleteWbsRecord: { requiredTopLevelFields: ['recordType', 'recordId'], stringTopLevelFields: ['recordType', 'recordId'] },
  apiSaveProjectWbsDepth: { requiredTopLevelFields: ['depth', 'fixed'], numberTopLevelFields: ['depth'], booleanTopLevelFields: ['fixed'] },
  apiCreateProjectCalendarVersion: { requiredTopLevelFields: ['result'], objectTopLevelFields: ['result'] },
  apiAssignProjectCalendar: { requiredTopLevelFields: ['result'], objectTopLevelFields: ['result'] },
  apiSaveProjectControlRecord: { objectTopLevelFields: ['record'] },
  apiReviewProgressLog: { recordKey: 'log', requiredRecordFields: ['Log_ID', 'Project_ID', 'Approval_Status'] },
  apiSaveDigestTriggerConfig: { requiredTopLevelFields: ['isAdmin', 'activeTriggerCount', 'config', 'history'], booleanTopLevelFields: ['isAdmin'], numberTopLevelFields: ['activeTriggerCount'], objectTopLevelFields: ['config'], arrayTopLevelFields: ['history'] },
  apiUpsertEscalationItem: { requiredTopLevelFields: ['escalations', 'candidates', 'counts'], arrayTopLevelFields: ['escalations', 'candidates'], objectTopLevelFields: ['counts'] },
  apiCapturePmoSnapshot: { requiredTopLevelFields: ['current', 'snapshots'], objectTopLevelFields: ['current'], arrayTopLevelFields: ['snapshots'] },
  apiApplyApprovedChangeSet: { requiredTopLevelFields: ['replayed', 'changeSetId'], booleanTopLevelFields: ['replayed'], stringTopLevelFields: ['changeSetId'] },
  apiCreateDatabaseBackupCopy: { requiredTopLevelFields: ['id', 'name', 'url'], stringTopLevelFields: ['id', 'name', 'url'] },
  apiCreateDatabaseTemplateCopy: { requiredTopLevelFields: ['id', 'name', 'url'], stringTopLevelFields: ['id', 'name', 'url'] },
  apiImportDatabaseFromGoogleSheet: { requiredTopLevelFields: ['updated', 'backupUrl', 'backupId'], arrayTopLevelFields: ['updated'], stringTopLevelFields: ['backupUrl', 'backupId'] },
  // Read endpoints with stable, permission-independent response containers.
  apiGetEvmProjectData: { requiredTopLevelFields: ['baselines', 'earnedValueEvidence', 'actualCosts', 'periodControls', 'periodSnapshots'], arrayTopLevelFields: ['baselines', 'earnedValueEvidence', 'actualCosts', 'periodControls', 'periodSnapshots'] },
  apiGetProjectCalendar: { requiredTopLevelFields: ['scheduleCalendar'], objectTopLevelFields: ['scheduleCalendar'] },
  apiGetProjectModuleReportData: { requiredTopLevelFields: ['project', 'module', 'generatedAt', 'records'], objectTopLevelFields: ['project'], stringTopLevelFields: ['module', 'generatedAt'], arrayTopLevelFields: ['records'] },
  apiGetProjectRegisterData: { requiredTopLevelFields: ['projects', 'includeArchived'], arrayTopLevelFields: ['projects'], booleanTopLevelFields: ['includeArchived'] },
  apiGetCrossModuleWorkData: { requiredTopLevelFields: ['items', 'restrictedModules', 'counts'], arrayTopLevelFields: ['items', 'restrictedModules'], objectTopLevelFields: ['counts'] },
  apiGetSnapshotsAndTemplatesData: { requiredTopLevelFields: ['current', 'snapshots'], objectTopLevelFields: ['current'], arrayTopLevelFields: ['snapshots'] },
  apiGetPresentationScopeOptions: { requiredTopLevelFields: ['mainWbs', 'counts', 'decks'], arrayTopLevelFields: ['mainWbs', 'decks'], objectTopLevelFields: ['counts'] },
  apiGetSystemReadinessStatus: { requiredTopLevelFields: ['tabChecks'], arrayTopLevelFields: ['tabChecks'] },
  apiGetGovernanceData: { requiredTopLevelFields: ['coverage'], objectTopLevelFields: ['coverage'] },
  apiGetGanttAndBaselines: { requiredTopLevelFields: ['project', 'mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies', 'baselines', 'canEdit', 'canManageControls', 'canApprove'], objectTopLevelFields: ['project'], arrayTopLevelFields: ['mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies', 'baselines'], booleanTopLevelFields: ['canEdit', 'canManageControls', 'canApprove'] },
  apiGetProjectWbsAndSchedule: { requiredTopLevelFields: ['mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies'], arrayTopLevelFields: ['mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies'] },
  apiGetProgressAndWeeklyReports: { requiredTopLevelFields: ['logs', 'weeklyReports', 'mainWbs', 'activities', 'activeHierarchy', 'wbsHierarchyDepth', 'permissions'], arrayTopLevelFields: ['logs', 'weeklyReports', 'mainWbs', 'activities', 'activeHierarchy'], numberTopLevelFields: ['wbsHierarchyDepth'], objectTopLevelFields: ['permissions'] },
  apiGetTeamWorkloadData: { requiredTopLevelFields: ['assignments', 'resourceRollup', 'allocationCoverage', 'mainWbs', 'permissions'], arrayTopLevelFields: ['assignments', 'resourceRollup', 'mainWbs'], objectTopLevelFields: ['allocationCoverage', 'permissions'] },
  apiGetProcurementFinancialData: { requiredTopLevelFields: ['procurementItems', 'financialItems', 'mainWbs', 'summary', 'permissions'], arrayTopLevelFields: ['procurementItems', 'financialItems', 'mainWbs'], objectTopLevelFields: ['summary', 'permissions'] },
  apiGetExecutiveDashboardData: { requiredTopLevelFields: ['projectRows', 'workloadData', 'auditLogs', 'summary'], arrayTopLevelFields: ['projectRows', 'auditLogs'], objectTopLevelFields: ['workloadData', 'summary'], stringTopLevelFields: ['reportText'] },
  apiGetAlertThresholdsData: { requiredTopLevelFields: ['thresholds', 'workloadData', 'financialData', 'procurementData', 'alerts', 'counts'], objectTopLevelFields: ['thresholds', 'workloadData', 'financialData', 'procurementData', 'counts'], arrayTopLevelFields: ['alerts'], stringTopLevelFields: ['digestText'] },
  apiGetScheduleRiskData: { requiredTopLevelFields: ['items', 'restrictedModules', 'counts'], arrayTopLevelFields: ['items', 'restrictedModules'], objectTopLevelFields: ['counts'], stringTopLevelFields: ['digestText'] },
  apiGetDigestTriggerStatus: { requiredTopLevelFields: ['isAdmin', 'config', 'activeTriggerCount', 'history'], booleanTopLevelFields: ['isAdmin'], objectTopLevelFields: ['config'], numberTopLevelFields: ['activeTriggerCount'], arrayTopLevelFields: ['history'] },
  apiGetEscalationsData: { requiredTopLevelFields: ['escalations', 'candidates', 'counts'], arrayTopLevelFields: ['escalations', 'candidates'], objectTopLevelFields: ['counts'] },
  apiGetProjectEmployeeDirectory: { requiredTopLevelFields: ['employees'], arrayTopLevelFields: ['employees'] },
  apiGetProjectReferenceNames: { requiredTopLevelFields: ['project', 'mainWbs', 'activities', 'employees'], objectTopLevelFields: ['project', 'mainWbs', 'activities', 'employees'] },
  apiGetUsersList: { requiredTopLevelFields: ['users', 'actor'], arrayTopLevelFields: ['users'], stringTopLevelFields: ['actor'] },
  apiGetPortfolioData: { requiredTopLevelFields: ['projects', 'filterOptions', 'kpis', 'moduleVisibility'], arrayTopLevelFields: ['projects'], objectTopLevelFields: ['filterOptions', 'kpis', 'moduleVisibility'] },
  apiGetProjectControlRegistry: { requiredTopLevelFields: ['registryKey', 'idCol', 'records', 'mainWbs', 'permissions'], stringTopLevelFields: ['registryKey', 'idCol'], arrayTopLevelFields: ['records', 'mainWbs'], objectTopLevelFields: ['permissions'] },
  apiGetPortfolioControlsSummary: { requiredTopLevelFields: ['projects'], arrayTopLevelFields: ['projects'] },
  apiBuildUnifiedPmoDigest: { requiredTopLevelFields: ['counts'], stringTopLevelFields: ['digestText'], objectTopLevelFields: ['counts'] },
  apiDispatchPmoDigestEmail: { requiredTopLevelFields: ['recipients', 'subject'], arrayTopLevelFields: ['recipients'], stringTopLevelFields: ['subject', 'auditWarning'] },
  apiGenerateClientPresentation: { requiredTopLevelFields: ['deckId', 'shareToken', 'shareUrl', 'deck'], stringTopLevelFields: ['deckId', 'shareToken', 'shareUrl'], objectTopLevelFields: ['deck'] },
  apiGetBootstrapData: { requiredTopLevelFields: ['context', 'scope', 'settings', 'users'], objectTopLevelFields: ['context', 'scope', 'settings'], arrayTopLevelFields: ['users'] },
  apiGetRoleAccessAdminData: { requiredTopLevelFields: ['isAdmin', 'currentUser', 'currentRole', 'rolePermissions', 'userAssignments'], booleanTopLevelFields: ['isAdmin'], stringTopLevelFields: ['currentUser', 'currentRole'], arrayTopLevelFields: ['rolePermissions', 'userAssignments'] },
  apiGetProjectControlsInputs: { requiredTopLevelFields: ['project', 'statusDate', 'access', 'mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies', 'baselines', 'milestones', 'risks', 'issues', 'financialItems', 'qualityAcceptances'], objectTopLevelFields: ['project', 'access'], arrayTopLevelFields: ['mainWbs', 'activities', 'subActivities', 'tasks', 'dependencies', 'baselines', 'milestones', 'risks', 'issues', 'financialItems', 'qualityAcceptances'], stringTopLevelFields: ['statusDate'] },
  apiGetProjectOverviewData: { requiredTopLevelFields: ['project', 'mainWbs', 'activities', 'subActivities', 'tasks', 'weeklyNarratives'], objectTopLevelFields: ['project'], arrayTopLevelFields: ['mainWbs', 'activities', 'subActivities', 'tasks', 'weeklyNarratives'] }
});

function validateApiV2Response_(endpoint, data) {
  const schema = API_V2_RESPONSE_SCHEMAS_[String(endpoint || '').trim()];
  if (!schema) return true;
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.success !== true) {
    throw new TypeError('Malformed success payload returned by ' + endpoint + '.');
  }
  if (schema.recordKey) {
    const record = data[schema.recordKey];
    if (record === null && schema.allowNullRecord === true) return true;
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new TypeError('Malformed ' + schema.recordKey + ' response record returned by ' + endpoint + '.');
    }
    schema.requiredRecordFields.forEach(function (field) {
      if (record[field] === undefined || record[field] === null || String(record[field]).trim() === '') {
        throw new TypeError('Missing response field ' + schema.recordKey + '.' + field + ' returned by ' + endpoint + '.');
      }
    });
    if (schema.requiredOneOfRecordFields &&
        !schema.requiredOneOfRecordFields.some(function (field) {
          return record[field] !== undefined && record[field] !== null && String(record[field]).trim() !== '';
        })) {
      throw new TypeError('Missing one of response fields ' + schema.requiredOneOfRecordFields.join(' or ') + ' returned by ' + endpoint + '.');
    }
    if (schema.requireRollSummary && data.rollSummary !== undefined &&
        data.rollSummary !== null && (typeof data.rollSummary !== 'object' || Array.isArray(data.rollSummary))) {
      throw new TypeError('Malformed rollSummary returned by ' + endpoint + '.');
    }
  }
  (schema.requiredTopLevelFields || []).forEach(function (field) {
    const value = data[field];
    if (!Object.prototype.hasOwnProperty.call(data, field) || value === undefined || value === null ||
        (typeof value === 'string' && value.trim() === '')) {
      throw new TypeError('Missing response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  (schema.booleanTopLevelFields || []).forEach(function (field) {
    if (typeof data[field] !== 'boolean') {
      throw new TypeError('Invalid response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  (schema.stringTopLevelFields || []).forEach(function (field) {
    if (typeof data[field] !== 'string') {
      throw new TypeError('Invalid response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  (schema.numberTopLevelFields || []).forEach(function (field) {
    if (typeof data[field] !== 'number' || !Number.isFinite(data[field])) {
      throw new TypeError('Invalid response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  (schema.arrayTopLevelFields || []).forEach(function (field) {
    if (!Array.isArray(data[field])) {
      throw new TypeError('Invalid response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  (schema.objectTopLevelFields || []).forEach(function (field) {
    if (!data[field] || typeof data[field] !== 'object' || Array.isArray(data[field])) {
      throw new TypeError('Invalid response field ' + field + ' returned by ' + endpoint + '.');
    }
  });
  return true;
}


// Phase 4 durable RPC idempotency. This is opt-in: legacy callers remain unchanged.
const PMS_IDEMPOTENT_MUTATION_ENDPOINTS_ = Object.freeze([
  'apiCreateProject', 'apiUpdateProject', 'apiArchiveProject',
  'apiSetWbsRecordArchived', 'apiDeleteWbsRecord', 'apiSaveMainWbs',
  'apiSaveActivity', 'apiSaveExecutionDependency', 'apiSaveSubActivity',
  'apiSaveTask', 'apiArchiveExecutionRecord', 'apiCreateProjectCalendarVersion',
  'apiAssignProjectCalendar', 'apiCreateProjectBaseline',
  'apiSaveProjectControlRecord', 'apiDeleteProjectControlRecord',
  'apiSaveProgressLog', 'apiReviewProgressLog', 'apiSaveWeeklyReport', 'apiRecalculateWeightedProgress',
  'apiDeleteWeeklyReport', 'apiSaveTeamWorkloadAssignment',
  'apiDeleteTeamWorkloadAssignment', 'apiSaveProcurementItem',
  'apiDeleteProcurementItem', 'apiSaveFinancialItem', 'apiDeleteFinancialItem',
  'apiQuickUpdateGanttActivity',
  'apiSaveMeetingRecord', 'apiTransitionMeetingRecord', 'apiSaveChangeRequest',
  'apiRecordChangeApproval', 'apiTransitionChangeRequest', 'apiUpsertUnifiedAction',
  'apiTransitionUnifiedAction', 'apiCreateDocumentRevision',
  'apiSubmitDocumentRevisionForReview', 'apiAcknowledgeDocumentTransmittal',
  'apiRejectDocumentRevision', 'apiApproveDocumentRevision',
  'apiSaveQualityInspection', 'apiRecordQualityInspectionResult',
  'apiCreateQualityNcr', 'apiCreateQualityAction', 'apiTransitionQualityAction',
  'apiVerifyQualityAction', 'apiRecordQualityAcceptance', 'apiTransitionQualityNcr',
  'apiSaveDigestTriggerConfig', 'apiUpsertEscalationItem', 'apiCapturePmoSnapshot',
  'apiCreateEvmCostBaseline', 'apiApproveEvmCostBaseline',
  'apiCreateEvmEarnedValueEvidence', 'apiReviewEvmEarnedValueEvidence',
  'apiCreateEvmActualCost', 'apiReviewEvmActualCost',
  'apiSubmitEvmPeriodControl', 'apiApproveEvmPeriodControl', 'apiCalculateEvmPeriod'
]);
const PMS_IDEMPOTENCY_RETENTION_DAYS_ = 90;
const PMS_IDEMPOTENCY_MAX_RESPONSE_CHARS_ = 40000;
const PMS_IDEMPOTENCY_CLEANUP_BATCH_SIZE_ = 20;

function canonicalIdempotencyJson_(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalIdempotencyJson_).join(',') + ']';
  return '{' + Object.keys(value).sort().map(function (key) {
    return JSON.stringify(key) + ':' + canonicalIdempotencyJson_(value[key]);
  }).join(',') + '}';
}
function idempotencyDigest_(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    String(value), Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, '');
}
function idempotencyProjectScope_(endpoint, args) {
  const projectFirstArgument = [
    'apiUpdateProject', 'apiArchiveProject', 'apiSaveExecutionDependency',
    'apiAssignProjectCalendar', 'apiCreateProjectBaseline',
    'apiSaveProjectControlRecord', 'apiDeleteProjectControlRecord',
    'apiSaveProgressLog', 'apiReviewProgressLog', 'apiSaveWeeklyReport',
    'apiDeleteWeeklyReport', 'apiSaveTeamWorkloadAssignment',
    'apiDeleteTeamWorkloadAssignment', 'apiSaveProcurementItem',
    'apiDeleteProcurementItem', 'apiSaveFinancialItem', 'apiDeleteFinancialItem',
    'apiRecalculateWeightedProgress',
    'apiSaveMeetingRecord', 'apiTransitionMeetingRecord', 'apiSaveChangeRequest',
    'apiRecordChangeApproval', 'apiTransitionChangeRequest', 'apiUpsertUnifiedAction',
    'apiTransitionUnifiedAction', 'apiCreateDocumentRevision',
    'apiSubmitDocumentRevisionForReview', 'apiAcknowledgeDocumentTransmittal',
    'apiRejectDocumentRevision', 'apiApproveDocumentRevision',
    'apiSaveQualityInspection', 'apiRecordQualityInspectionResult',
    'apiCreateQualityNcr', 'apiCreateQualityAction', 'apiTransitionQualityAction',
    'apiVerifyQualityAction', 'apiRecordQualityAcceptance', 'apiTransitionQualityNcr',
    'apiCreateEvmCostBaseline', 'apiApproveEvmCostBaseline', 'apiCreateEvmEarnedValueEvidence',
    'apiReviewEvmEarnedValueEvidence', 'apiCreateEvmActualCost', 'apiReviewEvmActualCost',
    'apiSubmitEvmPeriodControl', 'apiApproveEvmPeriodControl', 'apiCalculateEvmPeriod'
  ];
  if (projectFirstArgument.indexOf(endpoint) !== -1 && args && args.length &&
      typeof args[0] === 'string') return String(args[0]).trim();
  let found = '';
  function visit(value, depth) {
    if (found || depth > 3 || !value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(function (item) { visit(item, depth + 1); }); return; }
    ['Project_ID', 'projectId', 'projectID'].some(function (key) {
      if (value[key] != null && String(value[key]).trim()) { found = String(value[key]).trim(); return true; }
      return false;
    });
    if (!found) Object.keys(value).forEach(function (key) {
      if (key === 'project' || key === 'payload' || key === 'record') visit(value[key], depth + 1);
    });
  }
  (args || []).forEach(function (arg) { if (!found) visit(arg, 0); });
  if (found) return found;
  const positionalProjectIndex = {
    apiSetWbsRecordArchived: 2, apiDeleteWbsRecord: 2,
    apiSaveDigestTriggerConfig: 1, apiUpsertEscalationItem: 1, apiCapturePmoSnapshot: 1
  }[endpoint];
  if (positionalProjectIndex !== undefined && args && args.length > positionalProjectIndex &&
      typeof args[positionalProjectIndex] === 'string') return String(args[positionalProjectIndex]).trim();
  return '';
}
function getIdempotencyLedgerSheet_() {
  const ss = getMasterSpreadsheet_();
  const name = DB_CONFIG.TABS.API_REQUEST_LEDGER;
  const sheet = ss.getSheetByName(name);
  if (!sheet) throw new Error('Durable idempotency is not initialized. Run the additive Phase 4 schema migration before enabling keyed mutations.');
  const expected = ['Request_ID','Scope_Key','Endpoint','Actor_ID','Project_ID','Idempotency_Key',
    'Payload_Fingerprint','Status','Response_JSON','Created_At','Updated_At','Expires_At','Failure_Message'];
  const actual = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(function (v) { return String(v || '').trim(); });
  if (actual.length !== expected.length || expected.some(function (field, index) { return actual[index] !== field; })) {
    throw new Error('API_Request_Ledger schema mismatch. No mutation was executed.');
  }
  return sheet;
}
function pruneExpiredIdempotencyLedgerRows_(sheet, values, ix, now, protectedScopeKey) {
  const expiredRows = [];
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][ix.Scope_Key] || '') === String(protectedScopeKey || '')) continue;
    if (['COMPLETED', 'RESET_INVALIDATED'].indexOf(String(values[r][ix.Status] || '')) === -1) continue;
    const expiry = values[r][ix.Expires_At] ? new Date(values[r][ix.Expires_At]).getTime() : 0;
    if (Number.isFinite(expiry) && expiry > 0 && expiry <= now.getTime()) expiredRows.push(r + 1);
  }
  expiredRows.sort(function (a, b) { return b - a; });
  expiredRows.slice(0, PMS_IDEMPOTENCY_CLEANUP_BATCH_SIZE_).forEach(function (rowNumber) {
    sheet.deleteRow(rowNumber);
  });
  return Math.min(expiredRows.length, PMS_IDEMPOTENCY_CLEANUP_BATCH_SIZE_);
}

function invalidateCompletedIdempotencyReplays_(reason, updatedAt) {
  const sheet = getIdempotencyLedgerSheet_();
  const values = sheet.getDataRange().getValues();
  if (!values || values.length < 2) return 0;
  const headers = values[0].map(function (value) { return String(value || '').trim(); });
  const ix = {}; headers.forEach(function (header, index) { ix[header] = index; });
  let invalidated = 0;
  const seenRequestIds = Object.create(null);
  const seenScopeKeys = Object.create(null);
  const completedRequestIds = [];
  for (let row = 1; row < values.length; row++) {
    const status = String(values[row][ix.Status] || '');
    const requestId = String(values[row][ix.Request_ID] || '').trim();
    const scopeKey = String(values[row][ix.Scope_Key] || '').trim();
    if (!requestId) {
      throw new Error('API_Request_Ledger contains a row without Request_ID; reset/import was blocked.');
    }
    if (!scopeKey) {
      throw new Error('API_Request_Ledger contains a row without Scope_Key; reset/import was blocked.');
    }
    if (seenRequestIds[requestId]) {
      throw new Error('API_Request_Ledger contains duplicate Request_ID values; reset/import was blocked.');
    }
    if (seenScopeKeys[scopeKey]) {
      throw new Error('API_Request_Ledger contains duplicate Scope_Key values; reset/import was blocked.');
    }
    seenRequestIds[requestId] = true;
    seenScopeKeys[scopeKey] = true;
    if (status === 'COMPLETED') completedRequestIds.push(requestId);
  }
  completedRequestIds.forEach(function (requestId) {
    updateRecordById_(DB_CONFIG.TABS.API_REQUEST_LEDGER, 'Request_ID', requestId, {
      Status: 'RESET_INVALIDATED', Response_JSON: '',
      Updated_At: String(updatedAt || new Date().toISOString()),
      Failure_Message: String(reason || 'Previous successful response invalidated by database replacement/reset.')
    });
    invalidated++;
  });
  return invalidated;
}

function dispatchIdempotentMutationV2_(endpoint, args, token, key) {
  const normalizedKey = String(key || '').trim();
  if (!/^[A-Za-z0-9._:-]{16,128}$/.test(normalizedKey)) throw new Error('Idempotency-Key must contain 16–128 safe characters.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    AUTH_CALL_TOKEN_ = String(token || '');
    AUTH_CONTEXT_CACHE_ = null;
    let ctx;
    try { ctx = getCurrentUserContext_(); }
    finally { AUTH_CALL_TOKEN_ = ''; AUTH_CONTEXT_CACHE_ = null; }
    if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
    const actor = String((ctx.user && (ctx.user.userId || ctx.user.User_ID)) || ctx.email || '').trim().toLowerCase();
    if (!actor) throw new Error('Unable to establish an authenticated idempotency actor scope.');
    const projectId = idempotencyProjectScope_(endpoint, args);
    const scopeKey = idempotencyDigest_([actor, endpoint, projectId, normalizedKey].join('|'));
    const payloadFingerprint = idempotencyDigest_(canonicalIdempotencyJson_(args));
    const sheet = getIdempotencyLedgerSheet_();
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(function (v) { return String(v || '').trim(); });
    const ix = {}; headers.forEach(function (h, i) { ix[h] = i; });
    const seenRequestIds = Object.create(null);
    const seenScopeKeys = Object.create(null);
    let match = null;
    for (let r = 1; r < values.length; r++) {
      const storedRequestId = String(values[r][ix.Request_ID] || '').trim();
      const storedScopeKey = String(values[r][ix.Scope_Key] || '').trim();
      if (!storedRequestId || seenRequestIds[storedRequestId]) {
        throw new Error('IDEMPOTENCY_LEDGER_INTEGRITY: missing or duplicate Request_ID values exist; no mutation was executed.');
      }
      if (!storedScopeKey || seenScopeKeys[storedScopeKey]) {
        throw new Error('IDEMPOTENCY_LEDGER_INTEGRITY: missing or duplicate Scope_Key values exist; no mutation was executed.');
      }
      seenRequestIds[storedRequestId] = true;
      seenScopeKeys[storedScopeKey] = true;
      if (storedScopeKey === scopeKey) match = { row: r + 1, values: values[r] };
    }
    const now = new Date();
    pruneExpiredIdempotencyLedgerRows_(sheet, values, ix, now, scopeKey);
    const stamp = now.toISOString();
    const expires = new Date(now.getTime() + PMS_IDEMPOTENCY_RETENTION_DAYS_ * 86400000);
    const expiresStamp = expires.toISOString();
    let reuseExpiredRow = false;
    if (match) {
      const old = match.values;
      const status = String(old[ix.Status] || '');
      const expiry = old[ix.Expires_At] ? new Date(old[ix.Expires_At]).getTime() : 0;
      const expiredReusable = ['COMPLETED', 'RESET_INVALIDATED'].indexOf(status) !== -1 &&
        Number.isFinite(expiry) && expiry > 0 && expiry <= now.getTime();
      if (expiredReusable) {
        reuseExpiredRow = true;
      } else {
        if (String(old[ix.Payload_Fingerprint] || '') !== payloadFingerprint) {
          throw new Error('IDEMPOTENCY_CONFLICT: this key was already used for a different request payload.');
        }
        if (status === 'COMPLETED') {
          try { return JSON.parse(String(old[ix.Response_JSON] || '')); }
          catch (_) { throw new Error('IDEMPOTENCY_REPLAY_UNAVAILABLE: stored response is invalid; do not resubmit this mutation.'); }
        }
        if (status === 'RESET_INVALIDATED') {
          throw new Error('IDEMPOTENCY_RESET_INVALIDATED: the prior successful response was invalidated by a database reset/import; submit a new intent with a new key.');
        }
        throw new Error('IDEMPOTENCY_IN_PROGRESS: the original request is ' + status.toLowerCase() +
          '. It will not be executed again automatically; inspect the record and reconcile before retrying.');
      }
    }
    const requestId = Utilities.getUuid();
    const record = {
      Request_ID: requestId, Scope_Key: scopeKey, Endpoint: endpoint, Actor_ID: actor,
      Project_ID: projectId, Idempotency_Key: normalizedKey,
      Payload_Fingerprint: payloadFingerprint, Status: 'IN_PROGRESS', Response_JSON: '',
      Created_At: stamp, Updated_At: stamp, Expires_At: expiresStamp, Failure_Message: ''
    };
    const readLedgerRow = function () {
      const fresh = sheet.getDataRange().getValues();
      const rows = [];
      for (let r = 1; r < fresh.length; r++) {
        if (String(fresh[r][ix.Request_ID] || '').trim() === requestId) {
          const row = {};
          headers.forEach(function (header, index) { row[header] = fresh[r][index]; });
          rows.push(row);
        }
      }
      if (rows.length !== 1) {
        throw new Error('Idempotency ledger read-back is missing or ambiguous for Request_ID ' + requestId + '.');
      }
      return rows[0];
    };
    const matchesAfterImage = function (actual, expected) {
      return Object.keys(expected).every(function (field) {
        return String(actual[field] == null ? '' : actual[field]) ===
          String(expected[field] == null ? '' : expected[field]);
      });
    };
    const verifyLedgerAfterImage = function (expected, label) {
      const current = readLedgerRow();
      const mismatches = Object.keys(expected).filter(function (field) {
        return String(current[field] == null ? '' : current[field]) !==
          String(expected[field] == null ? '' : expected[field]);
      });
      if (mismatches.length) {
        throw new Error('Idempotency ' + label + ' read-back did not match the intended after-image: ' + mismatches.join(', '));
      }
      return current;
    };
    const writeLedgerAndVerify = function (patch, expected, label) {
      try {
        updateRecordById_(DB_CONFIG.TABS.API_REQUEST_LEDGER, 'Request_ID', requestId, patch);
      } catch (writeError) {
        try {
          const afterWrite = readLedgerRow();
          if (matchesAfterImage(afterWrite, expected)) return afterWrite;
        } catch (_) {}
        throw writeError;
      }
      return verifyLedgerAfterImage(expected, label);
    };
    const reservationIdentityFields = [
      'Request_ID', 'Scope_Key', 'Endpoint', 'Actor_ID', 'Project_ID',
      'Idempotency_Key', 'Payload_Fingerprint', 'Created_At', 'Expires_At'
    ];
    const matchesReservationIdentity = function (current) {
      return current && reservationIdentityFields.every(function (field) {
        return String(current[field] == null ? '' : current[field]) ===
          String(record[field] == null ? '' : record[field]);
      });
    };
    let reservationWriteError = null;
    try {
      if (reuseExpiredRow) {
        updateRecordById_(DB_CONFIG.TABS.API_REQUEST_LEDGER, 'Request_ID',
          match.values[ix.Request_ID], record);
      } else {
        insertRecord_(DB_CONFIG.TABS.API_REQUEST_LEDGER, record);
      }
    } catch (writeError) {
      // A Sheets call can persist and still throw; fresh read-back decides.
      reservationWriteError = writeError;
    }
    try {
      verifyLedgerAfterImage(record, 'reservation');
    } catch (reservationError) {
      const cause = reservationWriteError || reservationError;
      throw new Error('IDEMPOTENCY_RESERVATION_UNVERIFIED: no business mutation was executed because the IN_PROGRESS ledger reservation could not be verified. ' +
        String(cause && cause.message || cause).slice(0, 300));
    }
    let response;
    let completionAfterImage = null;
    let indeterminateAfterImage = null;
    try {
      AUTH_CALL_TOKEN_ = String(token || '');
      AUTH_CONTEXT_CACHE_ = null;
      try { response = apiDispatch(endpoint, args, token); }
      finally { AUTH_CALL_TOKEN_ = ''; AUTH_CONTEXT_CACHE_ = null; }
      if (typeof validateApiV2Response_ === 'function') validateApiV2Response_(endpoint, response);
      const serialized = JSON.stringify(response === undefined ? null : response);
      if (serialized.length > PMS_IDEMPOTENCY_MAX_RESPONSE_CHARS_) {
        const patch = {
          Status: 'INDETERMINATE', Updated_At: stamp,
          Failure_Message: 'Response exceeded the durable replay size limit after mutation execution.'
        };
        indeterminateAfterImage = Object.assign({}, record, patch);
        writeLedgerAndVerify(patch, indeterminateAfterImage, 'oversize-response indeterminate state');
        throw new Error('IDEMPOTENCY_RESPONSE_TOO_LARGE: mutation ran but its response cannot be safely replayed; reconcile before retrying.');
      }
      const completedPatch = { Status: 'COMPLETED', Response_JSON: serialized, Updated_At: stamp };
      completionAfterImage = Object.assign({}, record, completedPatch);
      writeLedgerAndVerify(completedPatch, completionAfterImage, 'completed response');
      return response;
    } catch (error) {
      const message = String(error && error.message || error).slice(0, 500);
      try {
        const current = readLedgerRow();
        if (completionAfterImage && matchesAfterImage(current, completionAfterImage)) {
          // The Sheets update may have persisted and then thrown. Exact read-back
          // proves the completed response is durable, so return it as success.
          return response;
        }
        if (current.Status === 'INDETERMINATE') {
          if (indeterminateAfterImage && matchesAfterImage(current, indeterminateAfterImage)) {
            throw new Error(message);
          }
          throw new Error('The ledger is already INDETERMINATE but does not match the expected transaction after-image.');
        }
        if (!matchesReservationIdentity(current) ||
            (current.Status !== 'IN_PROGRESS' && current.Status !== 'COMPLETED')) {
          throw new Error('The ledger row no longer matches this request reservation; automatic status repair was refused.');
        }
        const indeterminatePatch = {
          Status: 'INDETERMINATE', Response_JSON: '', Updated_At: stamp,
          Failure_Message: message
        };
        const expectedIndeterminate = Object.assign({}, current, indeterminatePatch);
        writeLedgerAndVerify(indeterminatePatch, expectedIndeterminate, 'indeterminate recovery state');
      } catch (ledgerError) {
        throw new Error('IDEMPOTENCY_INDETERMINATE: mutation outcome is uncertain and ledger recovery also failed. Original error: ' +
          message + '. Ledger error: ' + String(ledgerError && ledgerError.message || ledgerError).slice(0, 300));
      }
      throw new Error('IDEMPOTENCY_INDETERMINATE: mutation outcome is uncertain; automatic replay is blocked. ' + message);
    }
  } finally {
    AUTH_CALL_TOKEN_ = ''; AUTH_CONTEXT_CACHE_ = null;
    lock.releaseLock();
  }
}
function apiDispatchV2(functionName, args, token, requestIdValue, idempotencyKeyValue) {
  const endpoint = String(functionName || '').trim();
  const suppliedRequestId = String(requestIdValue || '').trim();
  const requestId = /^[A-Za-z0-9._:-]{1,80}$/.test(suppliedRequestId) ? suppliedRequestId : Utilities.getUuid();
  try {
    if (!Array.isArray(args)) throw new Error('API arguments must be an array.');
    validateApiV2Request_(endpoint, args);
    const idempotencyKey = String(idempotencyKeyValue || '').trim();
    const eligibleForIdempotency = typeof PMS_IDEMPOTENT_MUTATION_ENDPOINTS_ !== 'undefined' &&
      PMS_IDEMPOTENT_MUTATION_ENDPOINTS_.indexOf(endpoint) !== -1;
    if (idempotencyKey && !eligibleForIdempotency) throw new Error('This API endpoint does not support durable idempotency.');
    const data = eligibleForIdempotency && idempotencyKey
      ? dispatchIdempotentMutationV2_(endpoint, args, token, idempotencyKey)
      : apiDispatch(endpoint, args, token);
    if (typeof validateApiV2Response_ === 'function') validateApiV2Response_(endpoint, data);
    if (data && data.meta && data.meta.contract === 'pms-vry.apps-script-rpc' &&
        data.meta.schemaVersion === 1 && typeof data.success === 'boolean' &&
        Object.prototype.hasOwnProperty.call(data, 'data') &&
        Object.prototype.hasOwnProperty.call(data, 'error')) {
      const validSuccess = data.success === true && data.error === null;
      const validFailure = data.success === false && data.data === null &&
        data.error && typeof data.error === 'object' &&
        typeof data.error.code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(data.error.code) &&
        typeof data.error.message === 'string' && data.error.message.trim().length > 0 &&
        typeof data.error.retryable === 'boolean';
      if (!validSuccess && !validFailure) {
        throw new Error('API returned a malformed versioned response.');
      }
      return Object.assign({}, data, {
        meta: Object.assign({}, data.meta, {
          contract: 'pms-vry.apps-script-rpc', schemaVersion: 1,
          endpoint: endpoint || 'unknown', requestId: requestId
        })
      });
    }
    if (data && typeof data === 'object' && data.success === false) {
      const legacyError = data.error && typeof data.error === 'object' ? data.error : {};
      const legacyMessage = String(legacyError.message || data.message ||
        (typeof data.error === 'string' ? data.error : '') || data.errorMessage || 'Request failed').trim().slice(0, 500);
      const allowedCodes = ['AUTHENTICATION_REQUIRED', 'PERMISSION_DENIED', 'PROJECT_NOT_FOUND', 'RECORD_NOT_FOUND',
        'VALIDATION_ERROR', 'CONFLICT', 'SCHEMA_UNAVAILABLE', 'DEPENDENCY_UNAVAILABLE', 'TRANSACTION_FAILED', 'INTERNAL_ERROR'];
      const suppliedCode = String(legacyError.code || data.errorCode || data.code || '');
      const code = allowedCodes.indexOf(suppliedCode) !== -1 ? suppliedCode : contractErrorCode_(new Error(legacyMessage));
      const retryable = typeof legacyError.retryable === 'boolean' ? legacyError.retryable :
        /timed out|timeout|temporarily unavailable|service unavailable|lock.*timeout/i.test(legacyMessage);
      const legacyDetails = Object.assign({}, data);
      ['success', 'message', 'error', 'errorCode', 'code', 'retryable'].forEach(function (key) { delete legacyDetails[key]; });
      if (legacyError && Object.keys(legacyError).length) legacyDetails.legacyError = legacyError;
      const errorPayload = { code: code, message: legacyMessage || 'Request failed.', retryable: retryable };
      if (Object.keys(legacyDetails).length) errorPayload.details = legacyDetails;
      return {
        success: false, data: null,
        error: errorPayload,
        meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: endpoint || 'unknown', requestId: requestId }
      };
    }
    return {
      success: true, data: data === undefined ? null : data, error: null,
      meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: endpoint, requestId: requestId }
    };
  } catch (error) {
    const message = String(error && error.message || error || 'Unexpected server error').trim().slice(0, 500);
    const retryable = /timed out|timeout|temporarily unavailable|service unavailable|lock.*timeout/i.test(message);
    return {
      success: false, data: null,
      error: { code: contractErrorCode_(error), message: message || 'Request failed.', retryable: retryable },
      meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: endpoint || 'unknown', requestId: requestId }
    };
  }
}

function apiDispatch(functionName, args, token) {
  const name = String(functionName || '');
  const allowed = PMS_API_ALLOWLIST_.indexOf(name) !== -1 || name === 'apiLoginWithPassword' || name === 'apiLoginWithGoogleCredential' || name === 'apiLogout';
  if (!allowed || name === 'apiDispatch') throw new Error('API method is not available.');
  AUTH_CALL_TOKEN_ = String(token || '');
  AUTH_CONTEXT_CACHE_ = null;
  try {
    if (name !== 'apiLoginWithPassword' && name !== 'apiLoginWithGoogleCredential' && name !== 'apiLogout') {
      const ctx = getCurrentUserContext_();
      if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
    }
    const fn = globalThis[name];
    if (typeof fn !== 'function') throw new Error('API method not found.');
    return fn.apply(null, Array.isArray(args) ? args : []);
  } finally { AUTH_CALL_TOKEN_ = ''; AUTH_CONTEXT_CACHE_ = null; }
}

// Guard every callable API function, including calls made directly from a
// browser console rather than through apiDispatch. Public tokenized deck
// endpoints remain outside this private dashboard API namespace.
function installApiAuthenticationGuards_() {
  PMS_API_ALLOWLIST_.forEach(function(name){
    if (name === 'apiLoginWithGoogleCredential') return;
    const original = globalThis[name];
    if (typeof original !== 'function' || original.__pmoAuthWrapped) return;
    const wrapped = function(){ const ctx=getCurrentUserContext_(); if(!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error)||'Authentication required.'); return original.apply(this, arguments); };
    wrapped.__pmoAuthWrapped = true; globalThis[name] = wrapped;
  });
}
installApiAuthenticationGuards_();

function assertAdministrator_(ctx) {
  const userCtx = ctx || getCurrentUserContext_();
  if (!userCtx || !userCtx.authenticated) throw new Error((userCtx && userCtx.error) || 'Authentication required.');
  if (!userCtx.isAdmin) throw new Error('Permission denied: Administrator access is required.');
  return userCtx;
}

function assertProjectAssignment_(ctx, projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required for this operation.');
  if (ctx.isAdmin) return ctx;
  if (!Array.isArray(ctx.assignedProjectIds) || ctx.assignedProjectIds.indexOf(pid) === -1) {
    throw new Error('Project access denied: you are not assigned to this project.');
  }
  return ctx;
}

function assertPageAccess_(pageName, projectId) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  const pageKey = String(pageName || '').trim();
  const access = ctx.pageAccess || getRolePageAccess_(ctx.role);
  if (access[pageKey] !== true) throw new Error('Permission denied: your role cannot access this page.');
  if (projectId) assertProjectAssignment_(ctx, projectId);
  return ctx;
}

/**
 * Central backend authorization.
 * action: view | create | edit | delete | approve | import | export
 */
function assertPermission_(moduleName, action, projectId) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  const aliases = {
    'Procurement': 'Procurement_Logistics',
    'Procurement & Logistics': 'Procurement_Logistics',
    'Financials': 'Financial_Monitoring',
    'Financial Monitoring': 'Financial_Monitoring'
  };
  const requestedModule = String(moduleName || '').trim();
  const moduleKey = aliases[requestedModule] || requestedModule;
  const actionKey = String(action || '').trim().toLowerCase();
  if (!moduleKey || PERMISSION_ACTIONS_.indexOf(actionKey) === -1) throw new Error('Invalid permission request.');
  const projectOptional = moduleKey === 'Portfolio' || moduleKey === 'Users_Admin' || moduleKey === 'Audit_Logs' ||
    (moduleKey === 'Projects' && (actionKey === 'view' || actionKey === 'create'));
  const pid = String(projectId || '').trim();
  // Archived projects are read-only across every project module. Keep the
  // Projects module writable so authorized users can restore the project.
  // Apply this before the Administrator shortcut as well.
  if (pid && moduleKey !== 'Projects' && actionKey !== 'view') {
    const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (!project) throw new Error('Project not found.');
    if ((typeof isTruthySheetFlag_ === 'function' && isTruthySheetFlag_(project.Is_Archived)) ||
        String(project.Project_Status || '').trim().toLowerCase() === 'archived') {
      throw new Error('Archived projects are read-only. Restore the project before creating, editing, approving or deleting project records.');
    }
  }
  if (ctx.isAdmin) return ctx;

  const modPerms = ctx.permissions && (ctx.permissions[moduleKey] || ctx.permissions[requestedModule]);
  if (!modPerms || modPerms[actionKey] !== true) {
    throw new Error('Permission denied: your role is not authorized to ' + actionKey + ' in ' + moduleKey + '.');
  }

  if (!pid && !projectOptional) throw new Error('Project_ID is required for this operation.');
  if (pid) assertProjectAssignment_(ctx, pid);
  return ctx;
}

/** Writes an audit record. */
function writeAuditLog_(userCtx, action, moduleName, recordId, prevVal, newVal, reason) {
  if (!DB_CONFIG || !DB_CONFIG.TABS || !DB_CONFIG.TABS.AUDIT_LOGS) return;
  const actorEmail = (userCtx && userCtx.user && userCtx.user.email) ||
    (userCtx && userCtx.email) || Session.getActiveUser().getEmail() || 'unknown';
  const actorName = (userCtx && userCtx.user && userCtx.user.fullName) ||
    (userCtx && userCtx.fullName) || actorEmail;
  const auditRecord = { Audit_ID: '', Timestamp: getNowTimestamp_(), User_Email: actorEmail,
    User_Name: actorName, Action: action, Module_Name: moduleName,
    Record_ID: recordId || '',
    Previous_Value: prevVal !== undefined && prevVal !== null ? JSON.stringify(prevVal) : '',
    Updated_Value: newVal !== undefined && newVal !== null ? JSON.stringify(newVal) : '',
    Reason_For_Change: reason || ''
  };
  return insertRecordWithGeneratedId_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', 'AUD', 5, auditRecord);
}
