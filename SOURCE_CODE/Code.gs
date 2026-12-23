function doGet(e) {
  const params = (e && e.parameter) || {};

  if (params.action === 'getDeck' && params.token) {
    const result = apiGetPublishedClientDeckByToken(params.token);
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (params.page === 'deck') {
    const tpl = HtmlService.createTemplateFromFile('Presentation');
    tpl.deckToken = String(params.token || '');
    return tpl.evaluate()
      .setTitle('Client Project Presentation');
  }

  const tpl = HtmlService.createTemplateFromFile('index');
  tpl.googleClientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_OAUTH_CLIENT_ID') || '';
  return tpl.evaluate().setTitle('Project Portfolio & Controls System');
}


function apiGetSessionContext() {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) return { success: false, error: (ctx && ctx.error) || 'Not authenticated' };
  return { success: true, context: ctx };
}


function apiGetBootstrapData() {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) {
    return {
      success: false,
      error: (ctx && ctx.error) || 'Not authenticated',
      email: (ctx && ctx.email) || ''
    };
  }

  const settings = getCachedTableRecords_(DB_CONFIG.TABS.SYSTEM_SETTINGS) || [];
  const settingsMap = {};
  // Only expose explicitly approved, non-sensitive UI preferences to the browser.
  // Never serialize the entire System_Settings sheet into a client response.
  const clientVisibleSettingKeys = ['enable_financial_module'];
  settings.forEach(function (s) {
    const key = String((s && s.Setting_Key) || '').trim();
    if (key && clientVisibleSettingKeys.indexOf(key) !== -1) {
      settingsMap[key] = s.Setting_Value;
    }
  });

  // Normalize workscope visibility independently of Administrator privilege
  const roleUpper = String(ctx.role || '').toUpperCase();
  const isAdmin = roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR' || Boolean(ctx.isAdmin);
  const isGlobalViewer = Boolean(ctx.isGlobalViewer) || isAdmin;
  const assignedProjectIds = Array.isArray(ctx.assignedProjectIds)
    ? ctx.assignedProjectIds.map(function (id) { return String(id).trim(); }).filter(Boolean)
    : [];

  const scopedContext = Object.assign({}, ctx, {
    isAdmin: isAdmin,
    isGlobalViewer: isGlobalViewer,
    assignedProjectIds: assignedProjectIds
  });

  let usersList = [];
  if (ctx.permissions && ctx.permissions['Users_Admin'] && ctx.permissions['Users_Admin'].view) {
    const rawUsers = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
    const assignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
    const passwordUserIds = new Set(
      (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [])
        .filter(function (credential) { return isTruthySheetFlag_(credential.Is_Active); })
        .map(function (credential) { return String(credential.User_ID || ''); })
    );
    const assignedByUser = {};
    assignmentRows.forEach(function (a) {
      const activeStatus = a.Assignment_Status !== undefined && a.Assignment_Status !== '' ? !['inactive','revoked','removed','false','0'].includes(String(a.Assignment_Status).trim().toLowerCase()) : true;
      const activeFlag = a.Is_Active === undefined || a.Is_Active === '' ? true : isTruthySheetFlag_(a.Is_Active);
      if (!activeStatus || !activeFlag || !a.Project_ID) return;
      const key = String(a.User_ID || '').trim();
      if (!key) return;
      if (!assignedByUser[key]) assignedByUser[key] = [];
      const pid = String(a.Project_ID).trim();
      if (assignedByUser[key].indexOf(pid) === -1) assignedByUser[key].push(pid);
    });
    // Redact sensitive columns and reuse one assignment read for the entire list.
    usersList = rawUsers.map(function (u) {
      return {
        User_ID: u.User_ID || '', Email: u.Email || '', Full_Name: u.Full_Name || '',
        Position: u.Position || '', Department: u.Department || '',
        Department_Or_Team: u.Department_Or_Team || '', Role_Name: u.Role_Name || '',
        Role_ID: u.Role_ID || '', Assigned_Project_IDs: assignedByUser[String(u.User_ID || '').trim()] || [],
        Has_Password_Login: passwordUserIds.has(String(u.User_ID || '')),
        Is_Active: u.Is_Active, Created_At: u.Created_At || '', Updated_At: u.Updated_At || ''
      };
    });
  }

  return {
    success: true,
    context: scopedContext,
    scope: {
      isGlobalViewer: isGlobalViewer,
      assignedProjectIds: assignedProjectIds
    },
    settings: settingsMap,
    users: usersList
  };
}


function getUserAssignedProjectIds_(userId, email) {
  const uid = String(userId || '').trim();
  const mail = String(email || '').trim().toLowerCase();
  return (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (a) {
    const matches = (uid && String(a.User_ID || '').trim() === uid) ||
      (mail && String(a.User_Email || '').trim().toLowerCase() === mail);
    const active = isProjectAssignmentActive_(a);
    return matches && active && a.Project_ID;
  }).map(function (a) { return String(a.Project_ID).trim(); })
    .filter(function (id, index, all) { return id && all.indexOf(id) === index; });
}


function isProjectAssignmentActive_(assignment) {
  var row = assignment || {};
  var status = String(row.Assignment_Status == null ? '' : row.Assignment_Status).trim().toLowerCase();
  if (status) {
    if (['active'].indexOf(status) !== -1) return true;
    if (['inactive', 'revoked', 'removed', 'false', '0', 'suspended', 'completed'].indexOf(status) !== -1) return false;
    return false;
  }
  return row.Is_Active === undefined || row.Is_Active === '' ? true : isTruthySheetFlag_(row.Is_Active);
}


function syncUserProjectAssignments_(userRecord, requestedProjectIds, actorCtx) {
  const user = userRecord || {};
  const userId = String(user.User_ID || '').trim();
  const email = String(user.Email || '').trim().toLowerCase();
  const role = normalizeRoleName_(user.Role_Name || user.Role_ID);
  const desired = Array.isArray(requestedProjectIds)
    ? requestedProjectIds.map(function (id) { return String(id || '').trim(); }).filter(function (id, i, all) { return id && all.indexOf(id) === i; })
    : [];
  const projects = getTableRecords_(DB_CONFIG.TABS.PROJECTS) || [];
  const known = {};
  projects.forEach(function (p) { if (p.Project_ID) known[String(p.Project_ID).trim()] = true; });
  desired.forEach(function (pid) { if (!known[pid]) throw new Error('Cannot assign user to unknown Project_ID: ' + pid); });

  const sheetRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
  const activeRows = sheetRows.filter(function (a) {
    const matches = (userId && String(a.User_ID || '').trim() === userId) ||
      (email && String(a.User_Email || '').trim().toLowerCase() === email);
    const active = isProjectAssignmentActive_(a);
    return matches && active;
  });
  const activeByProject = {};
  activeRows.forEach(function (a) { activeByProject[String(a.Project_ID || '').trim()] = a; });
  const now = getNowTimestamp_();
  const assignmentUpdates = [];
  activeRows.forEach(function (a) {
    const pid = String(a.Project_ID || '').trim();
    if (desired.indexOf(pid) === -1) assignmentUpdates.push({ id:a.Assignment_ID, updates:{ Assignment_Status:'Inactive', Is_Active:'FALSE', Last_Updated:now } });
  });
  const newAssignments = [];
  let maxAssignmentNumber = 0;
  sheetRows.forEach(function (a) {
    const match = String(a.Assignment_ID || '').match(/^ASG-(\d+)$/);
    if (match) maxAssignmentNumber = Math.max(maxAssignmentNumber, Number(match[1]));
  });
  desired.forEach(function (pid) {
    if (activeByProject[pid]) {
      assignmentUpdates.push({ id:activeByProject[pid].Assignment_ID, updates:{
        User_ID:userId, User_Email:email, Assigned_Role:role, Project_Role:role,
        Assignment_Status:'Active', Is_Active:'TRUE', Last_Updated:now
      }});
    } else {
      maxAssignmentNumber++;
      newAssignments.push({
        Assignment_ID:'ASG-' + String(maxAssignmentNumber).padStart(4,'0'),
        User_ID:userId, User_Email:email, Project_ID:pid,
        Project_Role:role, Assigned_Role:role, Assignment_Status:'Active',
        Is_Active:'TRUE', Assigned_By:actorCtx && actorCtx.user ? actorCtx.user.email : '',
        Assigned_At:now, Assignment_Date:now, Last_Updated:now
      });
    }
  });
  if (assignmentUpdates.length) batchUpdateRecordsById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignmentUpdates);
  if (newAssignments.length) insertRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, newAssignments);
  return desired;
}


function withUserAdminMutationLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}


/** Track ordered Users Admin writes; a script lock does not make Sheets writes atomic. */
function createUserAdminMutationContext_(operation, userId) {
  return { operation: String(operation || 'USER_ADMIN_MUTATION'), userId: String(userId || '').trim(), completedStages: [], currentStage: '', writeAttempted: false, actorContext: null };
}
function runUserAdminMutationStep_(mutation, stageName, callback) {
  mutation.currentStage = String(stageName || 'Unspecified write stage'); mutation.writeAttempted = true;
  const result = callback(); mutation.completedStages.push(mutation.currentStage); mutation.currentStage = ''; return result;
}
function userAdminMutationFailureResult_(mutation, error) {
  if (!mutation || !mutation.writeAttempted) return { success: false, partialFailure: false, outcome: 'rejected', error: String(error && error.message || error || 'Operation was rejected before writes began') };
  let journaled = false;
  const details = { Operation: mutation.operation, User_ID: mutation.userId, Completed_Stages: mutation.completedStages.slice(), Failed_Stage: mutation.currentStage || 'Unknown stage', Outcome: 'UNCERTAIN' };
  try { writeAuditLog_(mutation.actorContext, 'USER_ADMIN_PARTIAL_FAILURE', 'Users_Admin', mutation.userId || mutation.operation, null, details, 'A multi-step user-administration operation failed after writes began. Inspect target records before retrying.'); journaled = true; } catch (auditError) { journaled = false; }
  return { success: false, partialFailure: true, outcome: 'uncertain', operation: mutation.operation, userId: mutation.userId, completedStages: mutation.completedStages.slice(), failedStage: mutation.currentStage || 'Unknown stage', journaled: journaled, error: String(error && error.message || error || 'Unknown mutation failure') };
}

function assertAnotherActiveTrustedAdministratorRemains_(excludedUserId, operation) {
  const activeAdmins = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (user) {
    return normalizeRoleName_(user.Role_Name || user.Role_ID) === 'Administrator' &&
      isTruthySheetFlag_(user.Is_Active) && isTrustedAdministratorEmail_(user.Email);
  });
  const remaining = activeAdmins.filter(function (user) {
    return String(user.User_ID || '').trim() !== String(excludedUserId || '').trim();
  });
  if (activeAdmins.some(user => String(user.User_ID || '').trim() === String(excludedUserId || '').trim()) && remaining.length === 0) {
    throw new Error('Cannot ' + String(operation || 'change this account') + ': the last active trusted Administrator must remain active. Add and verify another trusted Administrator first.');
  }
  return remaining.length;
}


function apiCreateUser(userPayload) {
  const mutation = createUserAdminMutationContext_('CREATE_USER', '');
  return withUserAdminMutationLock_(function () { try { return apiCreateUserLocked_(userPayload, mutation); } catch (e) { return userAdminMutationFailureResult_(mutation, e); } });
}

function apiCreateUserLocked_(userPayload, mutation) {
  const ctx = assertPermission_('Users_Admin', 'create', null);
  mutation = mutation || createUserAdminMutationContext_('CREATE_USER', '');
  mutation.actorContext = ctx;
  userPayload = userPayload || {};

  const email = String(userPayload.email || '').trim().toLowerCase();
  const fullName = String(userPayload.fullName || '').trim();
  const roleName = String(userPayload.roleName || '').trim();
  const deptVal = String(userPayload.department || '').trim();
  const posVal = String(userPayload.position || '').trim();

  const username = String(userPayload.username || '').trim().toLowerCase();
  const initialPassword = String(userPayload.initialPassword || '');
  const wantsPasswordLogin = Boolean(username || initialPassword);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid Google email address.');
  if (!email && !wantsPasswordLogin) throw new Error('Provide a Google email or create a username/password login.');
  if (wantsPasswordLogin && (!username || !initialPassword)) throw new Error('Both username and temporary password are required for password login.');
  if (wantsPasswordLogin && canonicalRoleIsAdmin_(roleName)) throw new Error('Administrators must use trusted Google account authentication only.');
  if (wantsPasswordLogin && (username.length < 3 || username.length > 64 || !/^[a-z0-9._-]+$/.test(username))) throw new Error('Username must be 3–64 characters and use only letters, numbers, dots, underscores, or hyphens.');
  if (wantsPasswordLogin && initialPassword.length < 12) throw new Error('Temporary password must be at least 12 characters.');
  if (email.length > 254 || fullName.length > 150 || roleName.length > 80) throw new Error('One or more user fields exceed the allowed length.');
  if (!ctx.isAdmin && /^(admin|administrator)$/i.test(roleName)) throw new Error('Only an Administrator can create an Administrator account.');
  const canonicalRole = normalizeRoleName_(roleName);
  if (REQUIRED_SYSTEM_ROLES.indexOf(canonicalRole) === -1) throw new Error('The selected role is not one of the supported system roles.');

  if ((!email && !wantsPasswordLogin) || !fullName || !roleName) {
    throw new Error('Google email or password-login credentials, Full Name, and Role are required.');
  }

  if (wantsPasswordLogin) {
    runUserAdminMutationStep_(mutation, 'Authentication tables prepared', function () { return ensureHybridAuthTables_(); });
    const existingCredentials = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
    if (existingCredentials.some(r => String(r.Username || '').trim().toLowerCase() === username)) throw new Error('Username is already registered.');
  }
  const existingUsers = getTableRecords_(DB_CONFIG.TABS.USERS);
  if (email && existingUsers.some(u => String(u.Email || '').trim().toLowerCase() === email)) {
    throw new Error('A user with email "' + email + '" already exists.');
  }
  // Validate project references before creating the user row so an invalid
  // assignment cannot leave a partially-created account behind.
  const requestedAssignments = Array.isArray(userPayload.assignedProjectIds) ? userPayload.assignedProjectIds : [];
  const knownProjectIds = {};
  (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).forEach(function (p) { knownProjectIds[String(p.Project_ID || '').trim()] = true; });
  requestedAssignments.forEach(function (id) {
    const pid = String(id || '').trim();
    if (pid && !knownProjectIds[pid]) throw new Error('Cannot assign user to unknown Project_ID: ' + pid);
  });

  const newUser = {
    User_ID: generateNextId_(DB_CONFIG.TABS.USERS, 'User_ID', 'USR', 3),
    Email: email,
    Full_Name: fullName,
    Position: posVal,
    Department: deptVal,
    Department_Or_Team: deptVal,
    Role_Name: canonicalRole,
    Role_ID: canonicalRole,
    Is_Active: 'TRUE',
    Created_At: getNowTimestamp_(),
    Updated_At: getNowTimestamp_()
  };

  mutation.userId = String(newUser.User_ID);
  runUserAdminMutationStep_(mutation, 'Users profile inserted', function () { return insertRecord_(DB_CONFIG.TABS.USERS, newUser); });
  if (canonicalRole === 'Administrator') runUserAdminMutationStep_(mutation, 'Trusted Administrator email registered', function () { return addTrustedAdminEmail_(email); });
  if (wantsPasswordLogin) runUserAdminMutationStep_(mutation, 'Password credential created', function () { return createPasswordCredential_(newUser.User_ID, username, initialPassword); });
  const assignedProjectIds = runUserAdminMutationStep_(mutation, 'Project assignments synchronized', function () { return syncUserProjectAssignments_(newUser, userPayload.assignedProjectIds || [], ctx); });
  runUserAdminMutationStep_(mutation, 'CREATE_USER audit written', function () { return writeAuditLog_(ctx, 'CREATE_USER', 'Users_Admin', newUser.User_ID, null, newUser, 'Registered new system user'); });

  return { success: true, user: newUser, assignedProjectIds: assignedProjectIds };
}


function apiUpdateUser(userId, payload) {
  const mutation = createUserAdminMutationContext_('UPDATE_USER', userId);
  return withUserAdminMutationLock_(function () { try { return apiUpdateUserLocked_(userId, payload, mutation); } catch (e) { return userAdminMutationFailureResult_(mutation, e); } });
}

function apiUpdateUserLocked_(userId, payload, mutation) {
  const ctx = assertAdministrator_();
  mutation = mutation || createUserAdminMutationContext_('UPDATE_USER', userId);
  mutation.actorContext = ctx;
  if (!userId) throw new Error('User_ID is required.');
  payload = payload || {};
  // Reuse one Users snapshot for both target lookup and duplicate-email validation.
  // Both operations previously read the full Users range independently.
  const userRecords = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
  const existing = userRecords.find(function (user) {
    return String(user.User_ID).trim() === String(userId).trim();
  }) || null;
  if (!existing) throw new Error('User not found.');
  runUserAdminMutationStep_(mutation, 'Authentication tables prepared', function () { return ensureHybridAuthTables_(); });
  const email = String(payload.email !== undefined ? payload.email : existing.Email).trim().toLowerCase();
  const fullName = String(payload.fullName !== undefined ? payload.fullName : existing.Full_Name).trim();
  if (payload.assignedProjectIds !== undefined) {
    const requested = Array.isArray(payload.assignedProjectIds) ? payload.assignedProjectIds : [];
    const known = {};
    (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).forEach(function (p) { known[String(p.Project_ID || '').trim()] = true; });
    requested.forEach(function (id) { const pid = String(id || '').trim(); if (pid && !known[pid]) throw new Error('Cannot assign user to unknown Project_ID: ' + pid); });
  }
  const roleName = normalizeRoleName_(payload.roleName !== undefined ? payload.roleName : existing.Role_Name);
  const existingRoleName = normalizeRoleName_(existing.Role_Name || existing.Role_ID);
  if (existingRoleName === 'Administrator' && roleName !== 'Administrator' &&
      isTruthySheetFlag_(existing.Is_Active) && isTrustedAdministratorEmail_(existing.Email)) {
    assertAnotherActiveTrustedAdministratorRemains_(userId, 'change the role');
  }
  const department = String(payload.department !== undefined ? payload.department : existing.Department || existing.Department_Or_Team || '').trim();
  const position = String(payload.position !== undefined ? payload.position : existing.Position || '').trim();
  const existingCredential = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).find(r => String(r.User_ID) === String(userId));
  const hasPasswordCredential = Boolean(existingCredential && isTruthySheetFlag_(existingCredential.Is_Active));
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid Google email address.');
  if (!email && (!hasPasswordCredential || roleName === 'Administrator')) throw new Error('A valid Google email is required unless this non-administrator has an active password login.');
  if (!fullName) throw new Error('Full Name is required.');
  if (REQUIRED_SYSTEM_ROLES.indexOf(roleName) === -1) throw new Error('Unsupported role.');
  const isEditingSelf = String(existing.Email || '').trim().toLowerCase() === String(ctx.email || '').trim().toLowerCase();
  if (isEditingSelf && (roleName !== 'Administrator' || email !== String(ctx.email || '').trim().toLowerCase())) {
    throw new Error('For security, an Administrator cannot change their own role or sign-in email. Ask another trusted Administrator to make that change.');
  }
  const duplicate = email && userRecords.some(function (u) {
    return String(u.User_ID) !== String(userId) && String(u.Email || '').trim().toLowerCase() === email;
  });
  if (duplicate) throw new Error('Another user already uses this email address.');
  const patch = { Email: email, Full_Name: fullName, Role_Name: roleName, Role_ID: roleName, Department: department, Department_Or_Team: department, Position: position, Updated_At: getNowTimestamp_() };
  const result = runUserAdminMutationStep_(mutation, 'Users profile updated', function () { return updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', userId, patch); });
  if (roleName === 'Administrator' && existingCredential && isTruthySheetFlag_(existingCredential.Is_Active)) runUserAdminMutationStep_(mutation, 'Password credential disabled for Administrator role', function () { return updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', existingCredential.Credential_ID, { Is_Active:'FALSE', Updated_At:getNowTimestamp_() }); });
  if (roleName !== normalizeRoleName_(existing.Role_Name || existing.Role_ID) || email !== String(existing.Email || '').trim().toLowerCase()) runUserAdminMutationStep_(mutation, 'Authentication sessions revoked', function () { return revokeUserAuthSessions_(userId); });
  if (normalizeRoleName_(existing.Role_Name || existing.Role_ID) === 'Administrator' && (roleName !== 'Administrator' || email !== String(existing.Email || '').trim().toLowerCase())) runUserAdminMutationStep_(mutation, 'Previous trusted Administrator email removed', function () { return removeTrustedAdminEmail_(existing.Email); });
  if (roleName === 'Administrator') runUserAdminMutationStep_(mutation, 'Trusted Administrator email registered', function () { return addTrustedAdminEmail_(email); });
  const legacyAssignments = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (a) { return (a.User_ID && String(a.User_ID).trim() === String(userId)) || String(a.User_Email || '').trim().toLowerCase() === String(existing.Email || '').trim().toLowerCase(); });
  if (legacyAssignments.length) runUserAdminMutationStep_(mutation, 'Legacy project assignment rows synchronized', function () { legacyAssignments.forEach(function (a) { updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', a.Assignment_ID, { User_ID: userId, User_Email: email, Assigned_Role: roleName, Project_Role: roleName, Last_Updated: getNowTimestamp_() }); }); });
  const assigned = runUserAdminMutationStep_(mutation, 'Project assignments synchronized', function () { return syncUserProjectAssignments_(result.updated, payload.assignedProjectIds !== undefined ? payload.assignedProjectIds : getUserAssignedProjectIds_(userId, email), ctx); });
  runUserAdminMutationStep_(mutation, 'UPDATE_USER audit written', function () { return writeAuditLog_(ctx, 'UPDATE_USER', 'Users_Admin', userId, result.previous, result.updated, 'Updated user profile and project assignments'); });
  return { success: true, user: result.updated, assignedProjectIds: assigned };
}


function apiAdminResetPassword(userId, newPassword) {
  const mutation = createUserAdminMutationContext_('RESET_PASSWORD', userId);
  return withUserAdminMutationLock_(function () { try { return apiAdminResetPasswordLocked_(userId, newPassword, mutation); } catch (e) { return userAdminMutationFailureResult_(mutation, e); } });
}

function apiAdminResetPasswordLocked_(userId, newPassword, mutation) {
  const ctx = assertAdministrator_();
  mutation = mutation || createUserAdminMutationContext_('RESET_PASSWORD', userId);
  mutation.actorContext = ctx;
  const user = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId);
  if (!user) throw new Error('User not found.');
  if (normalizeRoleName_(user.Role_Name || user.Role_ID) === 'Administrator') throw new Error('Administrator accounts must use Google authentication.');
  if (String(newPassword || '').length < 12) throw new Error('Password must be at least 12 characters.');
  const creds = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
  const credential = creds.find(r => String(r.User_ID) === String(userId));
  if (!credential) throw new Error('This user does not have a password login.');
  const salt = authRandomToken_();
  runUserAdminMutationStep_(mutation, 'Password credential reset', function () { return updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', credential.Credential_ID, { Password_Salt: salt, Password_Hash: hashPassword_(newPassword, salt), Failed_Attempts: 0, Locked_Until: '', Updated_At: getNowTimestamp_() }); });
  runUserAdminMutationStep_(mutation, 'Authentication sessions revoked', function () { return revokeUserAuthSessions_(userId); });
  runUserAdminMutationStep_(mutation, 'RESET_PASSWORD audit written', function () { return writeAuditLog_(ctx, 'RESET_PASSWORD', 'Users_Admin', userId, null, { Password_Reset: true }, 'Administrator reset password'); });
  return { success: true, userId: String(userId) };
}

/**
 * Permanently deletes a user account and its authentication/access records.
 * Historical audit-log entries and project records are intentionally retained.
 * Only a trusted Administrator may perform this operation.
 */

function apiAdminDeleteUser(userId, confirmationText) {
  const mutation = createUserAdminMutationContext_('DELETE_USER', userId);
  return withUserAdminMutationLock_(function () { try { return apiAdminDeleteUserLocked_(userId, confirmationText, mutation); } catch (e) { return userAdminMutationFailureResult_(mutation, e); } });
}

function apiAdminDeleteUserLocked_(userId, confirmationText, mutation) {
  const ctx = assertAdministrator_();
  mutation = mutation || createUserAdminMutationContext_('DELETE_USER', userId);
  mutation.actorContext = ctx;
  const id = String(userId || '').trim();
  if (!id) throw new Error('User_ID is required.');
  if (String(confirmationText || '').trim() !== id) throw new Error('Deletion was not confirmed. Enter the exact User ID.');

  const target = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', id);
  if (!target) throw new Error('User not found. Refresh the user list and try again.');
  const actorId = String(ctx.user && ctx.user.userId || '').trim();
  if (actorId && actorId === id) throw new Error('You cannot delete your own Administrator account.');

  const targetRole = normalizeRoleName_(target.Role_Name || target.Role_ID);
  if (targetRole === 'Administrator' && isTruthySheetFlag_(target.Is_Active) && isTrustedAdministratorEmail_(target.Email)) {
    assertAnotherActiveTrustedAdministratorRemains_(id, 'delete the account');
  }
  runUserAdminMutationStep_(mutation, 'Authentication tables prepared', function () { return ensureHybridAuthTables_(); });

  const oldProfile = Object.assign({}, target);
  runUserAdminMutationStep_(mutation, 'DELETE_USER intent audit written', function () { return writeAuditLog_(ctx, 'DELETE_USER', 'Users_Admin', id, oldProfile, null, 'Deletion initiated; inspect operation outcome before assuming all related records were removed.'); });
  const sessions = getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || [];
  const sessionIds = sessions.filter(r => String(r.User_ID) === id).map(r => r.Session_ID);
  if (sessionIds.length) runUserAdminMutationStep_(mutation, 'Authentication sessions deleted', function () { return deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionIds); });
  const credentials = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
  const credentialIds = credentials.filter(r => String(r.User_ID) === id).map(r => r.Credential_ID);
  if (credentialIds.length) runUserAdminMutationStep_(mutation, 'Password credentials deleted', function () { return deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', credentialIds); });
  const assignments = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
  const targetEmail = String(target.Email || '').trim().toLowerCase();
  const assignmentIds = assignments.filter(function (r) { return String(r.User_ID || '').trim() === id || (targetEmail && String(r.User_Email || '').trim().toLowerCase() === targetEmail); }).map(r => r.Assignment_ID);
  if (assignmentIds.length) runUserAdminMutationStep_(mutation, 'Project assignments deleted', function () { return deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignmentIds); });
  runUserAdminMutationStep_(mutation, 'Users profile deleted', function () { return deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id]); });
  if (targetRole === 'Administrator') runUserAdminMutationStep_(mutation, 'Trusted Administrator email removed', function () { return removeTrustedAdminEmail_(target.Email); });
  runUserAdminMutationStep_(mutation, 'DELETE_USER completion audit written', function () { return writeAuditLog_(ctx, 'DELETE_USER_COMPLETED', 'Users_Admin', id, oldProfile, null, 'User profile and related access records were deleted.'); });
  return { success: true, deletedUserId: id, retainedAuditHistory: true };
}


function apiToggleUserStatus(userId, setActive, reason) {
  const mutation = createUserAdminMutationContext_(setActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', userId);
  return withUserAdminMutationLock_(function () { try { return apiToggleUserStatusLocked_(userId, setActive, reason, mutation); } catch (e) { return userAdminMutationFailureResult_(mutation, e); } });
}

function apiToggleUserStatusLocked_(userId, setActive, reason, mutation) {
  const ctx = assertPermission_('Users_Admin', 'edit', null);
  mutation = mutation || createUserAdminMutationContext_(setActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', userId);
  mutation.actorContext = ctx;

  if (!userId) {
    throw new Error('User ID is required.');
  }

  if (String(userId).trim() === String(ctx.user.userId).trim() && !setActive) {
    throw new Error('You cannot deactivate your own active Administrator account.');
  }

  const targetUser = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId);
  if (!targetUser) throw new Error('User not found.');
  const targetRole = normalizeRoleName_(targetUser.Role_Name || targetUser.Role_ID);
  if (!setActive && targetRole === 'Administrator' && isTruthySheetFlag_(targetUser.Is_Active) && isTrustedAdministratorEmail_(targetUser.Email)) {
    assertAnotherActiveTrustedAdministratorRemains_(userId, 'deactivate the account');
  }
  const activeFlagStr = setActive ? 'TRUE' : 'FALSE';
  const result = runUserAdminMutationStep_(mutation, 'Users active status updated', function () { return updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', userId, { Is_Active: activeFlagStr, Updated_At: getNowTimestamp_() }); });
  if (!setActive) runUserAdminMutationStep_(mutation, 'Authentication sessions revoked', function () { return revokeUserAuthSessions_(userId); });
  if (targetRole === 'Administrator') {
    if (setActive) runUserAdminMutationStep_(mutation, 'Trusted Administrator email registered', function () { return addTrustedAdminEmail_(targetUser.Email); });
    else runUserAdminMutationStep_(mutation, 'Trusted Administrator email removed', function () { return removeTrustedAdminEmail_(targetUser.Email); });
  }
  runUserAdminMutationStep_(mutation, 'Status audit written', function () { return writeAuditLog_(ctx, setActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', 'Users_Admin', userId, result.previous, result.updated, reason || (setActive ? 'Reactivated user account' : 'Deactivated/removed user access')); });
  return { success: true, user: result.updated };
}

/**
 * Returns accessible projects, portfolio KPIs, and summary counts
 * from the master Google Sheet.
 */

function assertPrivilegedManagementRole_(projectId) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  if (projectId) assertProjectAssignment_(ctx, projectId);
  if (!isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: this PMO management function is restricted to Administrator, Project Director, Project Manager, and Assistant Project Manager.');
  return ctx;
}

/**
 * Enforce source-module view permissions for composite endpoints.
 * The primary endpoint permission already establishes authentication and project scope;
 * this helper prevents it from implicitly granting access to other modules' data.
 */

function assertCompositeSourcePermissions_(ctx, moduleNames) {
  const permissions = (ctx && ctx.permissions) || {};
  const missing = (moduleNames || []).filter(moduleName =>
    !(permissions[moduleName] && permissions[moduleName].view === true)
  );
  if (missing.length) {
    throw new Error('Permission denied: view access is required for source module(s): ' + missing.join(', ') + '.');
  }
  return true;
}


function summarizeProjectApprovals_(records, projectId) {
  const finalStatuses = ['approved', 'approved with comments', 'approved with conditions', 'rejected'];
  const scopedRecords = (records || []).filter(function (record) {
    return String(record.Project_ID || '').trim() === String(projectId || '').trim();
  });
  const closed = scopedRecords.filter(function (record) {
    return finalStatuses.indexOf(String(record.Approval_Status || '').trim().toLowerCase()) !== -1;
  }).length;
  return { total: scopedRecords.length, open: scopedRecords.length - closed, closed: closed };
}


function apiGetProjectOverviewData(projectId) {
  const ctx = assertPermission_('Projects', 'view', projectId);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Deliverables', 'Risks', 'Issues', 'Milestones', 'Weekly_Reports']);
  const pid = String(projectId || '').trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || (isTruthySheetFlag_(project.Is_Archived) && !isPrivilegedProjectRole_(ctx.role))) throw new Error('Project not found or archived.');
  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); });
  const rawSubWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); });
  const rawActivities = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); });
  const taskValidation = validateTaskParentChain_(pid, mainWbs, rawSubWbs, rawActivities);
  const progressMethod = normalizeProgressMethod_(project.Progress_Method);
  const progressProjection = buildProjectWbsProgressProjection_(project, mainWbs, rawSubWbs, rawActivities);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(project, mainWbs, rawSubWbs, rawActivities, progressProjection);
  const rollupBasis = progressProjection.rollupWeightBasis;
  const deliverables = getTableRecords_(DB_CONFIG.TABS.DELIVERABLES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }).map(function (r) { const copy = Object.assign({}, r); delete copy._rowIndex; return copy; });
  const risks = getTableRecords_(DB_CONFIG.TABS.RISKS).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }).map(function (r) { const copy = Object.assign({}, r); delete copy._rowIndex; return copy; });
  const issues = getTableRecords_(DB_CONFIG.TABS.ISSUES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }).map(function (r) { const copy = Object.assign({}, r); delete copy._rowIndex; return copy; });
  const milestoneRecords = getTableRecords_(DB_CONFIG.TABS.MILESTONES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }).map(function (r) { const copy = Object.assign({}, r); delete copy._rowIndex; return copy; });
  const milestoneSummary = { total: milestoneRecords.length, achieved: milestoneRecords.filter(function (m) { return ['completed','achieved'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length, delayed: milestoneRecords.filter(function (m) { return ['delayed','overdue'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length, ongoing: milestoneRecords.filter(function (m) { return ['in progress','ongoing'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length };
  const weekly = getTableRecords_(DB_CONFIG.TABS.WEEKLY_REPORTS)
    .filter(function (r) { return String(r.Project_ID || '').trim() === pid; })
    .map(normalizeWeeklyReportRecord_)
    .filter(function (r) { return r.Report_Status !== 'Voided'; });
  // Current reporting week is based on the ISO-8601 calendar week in Philippine time,
  // not on whichever reporting week happens to have the latest submitted report.
  const currentLocalDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Manila', 'yyyy-MM-dd');
  const getIsoWeekInfo_ = function (dateText) {
    const m = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (isNaN(d.getTime())) return null;
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const isoYear = d.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return { year: isoYear, week: week, key: isoYear + '-W' + String(week).padStart(2, '0') };
  };
  const currentIsoWeek = getIsoWeekInfo_(currentLocalDate);
  const currentReportingWeek = currentIsoWeek ? currentIsoWeek.key : '';
  const getReportIsoWeek_ = function (r) {
    const period = String(r.Reporting_Period || '').trim();
    const periodDates = period.match(/\d{4}-\d{2}-\d{2}/g);
    if (periodDates && periodDates.length) return getIsoWeekInfo_(periodDates[0]);
    const label = String(r.Reporting_Week || '').trim();
    let m = label.match(/(?:^|\D)(\d{4})\s*[-/]?\s*W(?:EEK)?\s*0?(\d{1,2})(?:\D|$)/i);
    if (m) return { year: Number(m[1]), week: Number(m[2]) };
    m = label.match(/\bW(?:EEK)?\s*0?(\d{1,2})\D+(\d{4})\b/i);
    if (m) return { week: Number(m[1]), year: Number(m[2]) };
    m = label.match(/\bW(?:EEK)?\s*0?(\d{1,2})\b/i);
    if (m) return { week: Number(m[1]), year: null };
    return null;
  };
  const currentWeekReports = currentIsoWeek ? weekly.filter(function (r) {
    const reportWeek = getReportIsoWeek_(r);
    return Boolean(reportWeek && reportWeek.week === currentIsoWeek.week &&
      (reportWeek.year === null || reportWeek.year === currentIsoWeek.year));
  }) : [];
  const latestReportByMainWbs = {};
  currentWeekReports.forEach(function (r) {
    const mainId = String(r.Main_WBS_ID || '').trim();
    if (!mainId) return; // Project-wide reports are not duplicated under every module.
    const previous = latestReportByMainWbs[mainId];
    if (isWeeklyReportLaterSubmission_(r, previous)) latestReportByMainWbs[mainId] = r;
  });
  // Completed Main WBS modules are omitted from the narrative panel. Their records
  // remain in the WBS hierarchy and all project progress calculations.
  const activeNarrativeMainWbs = mainWbs.filter(function (w) {
    if (!progressSummary.available) return true;
    const summary = progressSummary.modules[String(w.Main_WBS_ID || '').trim()];
    return !summary || Number(summary.actual) < 100;
  });
  const mainAssignedShare = function (w) {
    return Number(progressProjection.mainWeightById[String(w.Main_WBS_ID || '').trim()] || 0);
  };
  const openDeliverables = deliverables.filter(function (d) { return !['approved', 'closed', 'completed'].includes(String(d.General_Status || d.Status || '').trim().toLowerCase()); });
  const openRisks = risks.filter(function (r) { return !['closed', 'resolved', 'accepted'].includes(String(r.Current_Status || r.Status || '').trim().toLowerCase()); });
  const openIssues = issues.filter(function (r) { return !['closed', 'resolved'].includes(String(r.Issue_Status || r.Status || '').trim().toLowerCase()); });
  // Administrators bypass module-level restrictions in assertPermission_; keep the
  // Project Overview KPI consistent with that authorization contract. Other roles
  // must still hold the explicit Approvals.view permission.
  const canViewApprovals = ctx.isAdmin === true || Boolean(ctx.permissions && ctx.permissions.Approvals && ctx.permissions.Approvals.view === true);
  const approvalSourceRecords = canViewApprovals ? getTableRecords_(DB_CONFIG.TABS.APPROVALS) : null;
  const approvalRecords = canViewApprovals
    ? approvalSourceRecords.filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }).map(function (r) { const copy = Object.assign({}, r); delete copy._rowIndex; return copy; })
    : null;
  const approvalSummary = canViewApprovals
    ? summarizeProjectApprovals_(approvalRecords, pid)
    : null;
  return {
    success: true,
    project: { Project_ID: project.Project_ID, Project_Name: project.Project_Name, Project_Status: project.Project_Status, Project_Health: project.Project_Health, Progress_Method: normalizeProgressMethod_(project.Progress_Method), Rollup_Weight_Basis: rollupBasis, Overall_Planned_Progress: progressSummary.available ? progressSummary.overallPlanned : null, Overall_Actual_Progress: progressSummary.available ? progressSummary.overallActual : null, Progress_Data_Quality: progressSummary.available ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE', Progress_Unavailable_Reason: progressSummary.available ? '' : String(progressSummary.reason || 'PROJECT_PROGRESS_UNAVAILABLE'), Contract_Start_Date: project.Contract_Start_Date || '', Contract_Completion_Date: project.Contract_Completion_Date || '', Actual_Start_Date: project.Actual_Start_Date || '', Forecast_Completion_Date: project.Forecast_Completion_Date || '', Actual_Completion_Date: project.Actual_Completion_Date || '', Project_Description: project.Project_Description || '', Remarks: project.Remarks || '' },
    mainWbs: taskValidation.activeMainRows.map(function (w) { const id = String(w.Main_WBS_ID || '').trim(); const moduleSummary = progressSummary.available ? progressSummary.modules[id] : null; const progress = moduleSummary ? Number(moduleSummary.actual) : null; const planned = moduleSummary ? Number(moduleSummary.planned) : null; const assigned = Number(progressProjection.mainWeightById[id] || 0); return { id: w.Main_WBS_ID, name: w.Module_Name, weight: Number(w.WBS_Weight) || 0, effectiveWeightBasis: getProjectRollupWeight_(w, false, rollupBasis, progressMethod), assignedProjectWeight: assigned, earnedProjectWeight: progress === null ? null : assigned * Math.max(0, Math.min(100, progress)) / 100, targetQuantity: Number(w.Target_Quantity) || 0, baselineDuration: Number(w.Baseline_Duration) || 0, progress: progress, planned: planned, status: w.Status || '' }; }),
    subWbs: taskValidation.activeSubRows.map(function (w) { const id = String(w.Sub_WBS_ID || '').trim(); const activitySummary = progressSummary.available ? progressSummary.activities[id] : null; const progress = activitySummary ? Number(activitySummary.actual) : null; const planned = activitySummary ? Number(activitySummary.planned) : null; const assigned = Number(progressProjection.subWeightById[id] || 0); return { id: w.Sub_WBS_ID, parentId: w.Parent_Main_WBS_ID, name: w.Task_Name, weight: Number(w.WBS_Weight) || 0, measurementMethod: w.Progress_Measurement_Method || '', effectiveWeightBasis: getProjectRollupWeight_(w, false, rollupBasis, progressMethod), assignedProjectWeight: assigned, earnedProjectWeight: progress === null ? null : assigned * Math.max(0, Math.min(100, progress)) / 100, targetQuantity: Number(w.Target_Quantity) || 0, actualQuantity: Number(w.Actual_Quantity) || 0, unitOfMeasure: w.Unit_Of_Measure || '', baselineDuration: Number(w.Baseline_Duration) || 0, progress: progress, planned: planned, status: w.Status || '' }; }),
    activities: taskValidation.validTasks.map(function (a) { return {
      id: a.Activity_ID, mainWbsId: a.Main_WBS_ID || '', subWbsId: a.Sub_WBS_ID || '', name: a.Activity_Name || '',
      weight: Number(a.Activity_Weight) || 0, measurementMethod: a.Progress_Measurement_Method || '', effectiveWeightBasis: getProjectRollupWeight_(a, true, rollupBasis, progressMethod),
      targetQuantity: Number(a.Target_Quantity) || 0, actualQuantity: Number(a.Actual_Quantity) || 0,
      baselineDuration: Number(a.Baseline_Duration) || 0, progress: progressSummary.available ? Number(progressProjection.activityProgressById[String(a.Activity_ID || '').trim()] ?? 0) : null,
      rawActualProgress: Number(a.Actual_Progress) || 0, effectiveActualProgress: progressSummary.available ? Number(progressProjection.activityProgressById[String(a.Activity_ID || '').trim()] ?? 0) : null,
      assignedProjectWeight: Number(progressProjection.activityWeightById[String(a.Activity_ID || '').trim()] || 0),
      status: a.Status || ''
    }; }),
    orphanTaskCount: taskValidation.orphanTasks.length,
    orphanTaskIds: taskValidation.orphanTaskIds,
    orphanTasks: taskValidation.orphanTasks.map(function(a) { return {
      id: String(a.Activity_ID || ''), name: String(a.Activity_Name || ''),
      mainWbsId: String(a.Main_WBS_ID || ''), subWbsId: String(a.Sub_WBS_ID || ''),
      reason: String(a.Orphan_Reason || '')
    }; }),
    deliverables: { total: deliverables.length, pending: openDeliverables.length, statuses: openDeliverables.reduce(function (acc, d) { const k = String(d.General_Status || d.Status || 'Pending'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) },
    milestoneSummary: milestoneSummary,
    risks: { open: openRisks.length, statuses: openRisks.reduce(function (acc, r) { const k = String(r.Current_Status || r.Status || 'Open'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) },
    issues: { open: openIssues.length, statuses: openIssues.reduce(function (acc, r) { const k = String(r.Issue_Status || r.Status || 'Open'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) },
    approvals: approvalSummary,
    deliverableRecords: deliverables,
    riskRecords: risks,
    issueRecords: issues,
    milestoneRecords: milestoneRecords,
    approvalRecords: approvalRecords,
    currentReportingWeek: currentReportingWeek,
    weeklyNarratives: activeNarrativeMainWbs.map(function (w) {
      const id = String(w.Main_WBS_ID || '').trim();
      const r = latestReportByMainWbs[id];
      const moduleSummary = progressSummary.modules[id] || null;
      const effectiveActual = progressSummary.available && moduleSummary ? Number(moduleSummary.actual) : null;
      const effectivePlanned = progressSummary.available && moduleSummary ? Number(moduleSummary.planned) : null;
      return {
        Main_WBS_ID: w.Main_WBS_ID || '',
        Project_Module: w.Module_Name || '',
        Actual_Progress: effectiveActual,
        Planned_Progress: effectivePlanned,
        Reported_Snapshot_Actual_Progress: r ? r.Overall_Actual_Progress : null,
        Reported_Snapshot_Planned_Progress: r ? r.Overall_Planned_Progress : null,
        Report_Snapshot_Source: r ? String(r.Snapshot_Source || '') : '',
        Report_Snapshot_As_Of: r ? String(r.Snapshot_As_Of || '') : '',
        Report_Snapshot_Submission_Date: r ? (r.Submission_Date || r.Created_At || '') : '',
        Assigned_Weight: mainAssignedShare(w),
        Earned_Weight: effectiveActual === null ? null : mainAssignedShare(w) * effectiveActual / 100,
        Project_Module_Lead: r ? (r.Responsible_Team_Lead || '') : '',
        Reporting_Week: currentReportingWeek,
        Submitted: Boolean(r),
        Key_Accomplishments: r ? (r.Accomplishments || r.Key_Accomplishments || '') : '',
        Ongoing_Activities: r ? (r.Ongoing_Activities || r.Activities_Completed || '') : '',
        Major_Concerns_Risks: r ? (r.Issues_Encountered || '') : '',
        Management_Attention_Required: r ? (r.Management_Attention_Required || r.Management_Support_Needed || '') : '',
        Next_Steps: r ? (r.Next_Steps || r.Planned_Activities || '') : '',
        Submission_Date: r ? (r.Submission_Date || r.Created_At || '') : ''
      };
    })
  };
}


function indexActiveWbsRowsByProjectId_(rows) {
  const byProjectId = Object.create(null);
  (Array.isArray(rows) ? rows : []).forEach(function(row) {
    if (!row) return;
    const projectId = String(row.Project_ID || '').trim();
    if (!projectId || isTruthySheetFlag_(row.Is_Archived)) return;
    if (!byProjectId[projectId]) byProjectId[projectId] = [];
    byProjectId[projectId].push(row);
  });
  return byProjectId;
}

/**
 * Lightweight, Client-only project selector feed.
 * The Client landing page needs project identity/heading fields only; it must not
 * load the full Portfolio's WBS, Milestone, Risk, Issue, or Deliverable datasets.
 */
function apiGetClientProjectOptions() {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error('Authentication required.');
  if (String(ctx.role || '').trim() !== 'Client') {
    throw new Error('This project selector endpoint is restricted to Client accounts.');
  }
  assertPermission_('Projects', 'view', null);

  const assignedProjectIds = new Set(
    (Array.isArray(ctx.assignedProjectIds) ? ctx.assignedProjectIds : [])
      .map(function(id) { return String(id || '').trim(); })
      .filter(Boolean)
  );
  if (!assignedProjectIds.size) return { success: true, projects: [] };

  const projects = getTableRecords_(DB_CONFIG.TABS.PROJECTS) || [];
  const options = [];
  projects.forEach(function(project) {
    const projectId = String(project && project.Project_ID || '').trim();
    if (!projectId || !assignedProjectIds.has(projectId) || isTruthySheetFlag_(project.Is_Archived)) return;
    assertProjectAssignment_(ctx, projectId);
    options.push({
      Project_ID: project.Project_ID,
      Project_Name: project.Project_Name || projectId,
      Project_Category: project.Project_Category || '',
      Client: project.Client || '',
      Project_Manager: project.Project_Manager || '',
      Project_Location: project.Project_Location || '',
      Project_Status: project.Project_Status || '',
      Project_Health: project.Project_Health || ''
    });
  });
  return { success: true, projects: options };
}

function apiGetPortfolioData(filters) {
  const ctx = assertPermission_('Portfolio', 'view', null);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Risks', 'Issues', 'Deliverables']);

  filters = filters || {};
  if (filters.includeArchived && !isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: archived Project Register records are restricted to Administrator, Project Director, Project Manager, and Assistant Project Manager.');

  const allProjects = getTableRecords_(DB_CONFIG.TABS.PROJECTS);
  const milestones = getTableRecords_(DB_CONFIG.TABS.MILESTONES);
  const risks = getTableRecords_(DB_CONFIG.TABS.RISKS);
  const issues = getTableRecords_(DB_CONFIG.TABS.ISSUES);
  const deliverables = getTableRecords_(DB_CONFIG.TABS.DELIVERABLES);

  // Filter projects by user access scope first
  let visibleProjects = allProjects.filter(p => {
    const pid = String(p.Project_ID || '').trim();
    if (!pid) return false;
    if (ctx.isGlobalViewer) return true;
    return ctx.assignedProjectIds.includes(pid);
  });

  // Optional archive filter (by default hide archived unless includeArchived = true)
  if (!filters.includeArchived) {
    visibleProjects = visibleProjects.filter(p => !isTruthySheetFlag_(p.Is_Archived));
  }

  // Apply user-selected filters
  if (filters.projectId && filters.projectId !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Project_ID) === String(filters.projectId));
  }
  if (filters.manager && filters.manager !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Project_Manager || '') === String(filters.manager));
  }
  if (filters.client && filters.client !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Client || '') === String(filters.client));
  }
  if (filters.status && filters.status !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Project_Status || '') === String(filters.status));
  }
  if (filters.health && filters.health !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Project_Health || '') === String(filters.health));
  }
  if (filters.priority && filters.priority !== 'ALL') {
    visibleProjects = visibleProjects.filter(p => String(p.Priority || '') === String(filters.priority));
  }
  if (filters.search) {
    const q = String(filters.search).toLowerCase().trim();
    visibleProjects = visibleProjects.filter(p =>
      String(p.Project_ID || '').toLowerCase().includes(q) ||
      String(p.Project_Name || '').toLowerCase().includes(q) ||
      String(p.Client || '').toLowerCase().includes(q) ||
      String(p.Project_Location || '').toLowerCase().includes(q)
    );
  }

  const visibleIds = new Set(visibleProjects.map(p => String(p.Project_ID).trim()));
  const portfolioMainWbsByProjectId = indexActiveWbsRowsByProjectId_(getTableRecords_(DB_CONFIG.TABS.MAIN_WBS));
  const portfolioActivitiesByProjectId = indexActiveWbsRowsByProjectId_(getTableRecords_(DB_CONFIG.TABS.SUB_WBS));
  const portfolioTasksByProjectId = indexActiveWbsRowsByProjectId_(getTableRecords_(DB_CONFIG.TABS.ACTIVITIES));
  let progressUnavailableCount = 0;
  visibleProjects = visibleProjects.map(function(project) {
    const pid = String(project.Project_ID || '').trim();
    try {
      const mains = (portfolioMainWbsByProjectId[pid] || []).slice();
      const activities = (portfolioActivitiesByProjectId[pid] || []).slice();
      const tasks = (portfolioTasksByProjectId[pid] || []).slice();
      const projection = buildProjectWbsProgressProjection_(project, mains, activities, tasks);
      const summary = calculateProjectProgressSummaryFromProjection_(project, mains, activities, tasks, projection);
      if (!summary.available) throw new Error(summary.reason || 'Project WBS progress is unavailable.');
      return Object.assign({}, project, {
        Effective_Overall_Planned_Progress: summary.overallPlanned,
        Effective_Overall_Actual_Progress: summary.overallActual,
        Rollup_Weight_Basis: summary.rollupWeightBasis,
        Progress_Data_Quality: summary.orphanTaskCount ? 'DEGRADED' : 'VALID',
        Progress_Unavailable_Reason: ''
      });
    } catch (progressError) {
      progressUnavailableCount++;
      return Object.assign({}, project, {
        Effective_Overall_Planned_Progress: null,
        Effective_Overall_Actual_Progress: null,
        Rollup_Weight_Basis: getProjectRollupWeightBasis_(project),
        Progress_Data_Quality: 'UNAVAILABLE',
        Progress_Unavailable_Reason: String(progressError && progressError.message || progressError)
      });
    }
  });
  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  const totalProjects = visibleProjects.length;
  const activeProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Active').length;
  const completedProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Completed').length;
  const onHoldProjects = visibleProjects.filter(p => String(p.Project_Status) === 'On Hold').length;
  const delayedProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Delayed').length;

  let aheadCount = 0;
  let behindCount = 0;
  let progressSum = 0;

  const availableProgressProjects = visibleProjects.filter(p => p.Effective_Overall_Actual_Progress !== null && p.Effective_Overall_Actual_Progress !== undefined);
  visibleProjects.forEach(p => {
    if (p.Effective_Overall_Actual_Progress === null || p.Effective_Overall_Actual_Progress === undefined) return;
    const planned = Number(p.Effective_Overall_Planned_Progress) || 0;
    const actual = Number(p.Effective_Overall_Actual_Progress) || 0;
    progressSum += actual;
    if (actual > planned + 0.01) aheadCount++;
    else if (actual < planned - 0.01) behindCount++;
  });

  const avgPortfolioProgress = totalProjects > 0 && progressUnavailableCount === 0
    ? Number((progressSum / totalProjects).toFixed(2))
    : null;

  const delayedMilestones = milestones.filter(m =>
    visibleIds.has(String(m.Project_ID).trim()) &&
    String(m.Milestone_Status) !== 'Completed' &&
    m.Forecast_Date && String(m.Forecast_Date) < todayStr
  ).length;

  const criticalRisks = risks.filter(r =>
    visibleIds.has(String(r.Project_ID).trim()) &&
    String(r.Current_Status) !== 'Closed' &&
    (String(r.Risk_Rating).toUpperCase().includes('CRITICAL') || String(r.Risk_Rating).toUpperCase().includes('HIGH') || Number(r.Risk_Rating) >= 15)
  ).length;

  const openIssues = issues.filter(i =>
    visibleIds.has(String(i.Project_ID).trim()) &&
    !['Closed', 'Resolved'].includes(String(i.Issue_Status))
  ).length;

  const pendingDeliverables = deliverables.filter(d =>
    visibleIds.has(String(d.Project_ID).trim()) &&
    !['Approved', 'Closed'].includes(String(d.General_Status))
  ).length;




  // Unique filter option lists from accessible projects
  const managers = [...new Set(visibleProjects.map(p => String(p.Project_Manager || '').trim()).filter(Boolean))];
  const clients = [...new Set(visibleProjects.map(p => String(p.Client || '').trim()).filter(Boolean))];

  const responseProjects = visibleProjects.map(function (project) { const copy = Object.assign({}, project); delete copy._rowIndex; return copy; });

  return {
    success: true,
    projects: responseProjects,
    filterOptions: { managers: managers, clients: clients },
    kpis: {
      totalProjects: totalProjects,
      activeProjects: activeProjects,
      completedProjects: completedProjects,
      onHoldProjects: onHoldProjects,
      delayedProjects: delayedProjects,
      projectsAhead: aheadCount,
      projectsBehind: behindCount,
      avgPortfolioProgress: avgPortfolioProgress,
      progressUnavailableProjects: progressUnavailableCount,
      delayedMilestones: delayedMilestones,
      criticalRisks: criticalRisks,
      openIssues: openIssues,
      pendingDeliverables: pendingDeliverables
    }
  };
}

/**
 * Creates a new project in Projects, assigns the creator/PM in Project_Assignments,
 * and writes an Audit_Logs entry.
 */

/**
 * Project Register data is intentionally separated from the portfolio feed.
 * The portfolio API is available to assigned workspace viewers; this endpoint
 * enforces the stricter Project_Register page policy on the server.
 */

// Keep the database adapter's private physical row locator inside server-side code only; API read projections must not expose it.
function stripInternalSheetRowIndex_(record) {
  if (!record || typeof record !== 'object') return record;
  const copy = Object.assign({}, record);
  delete copy._rowIndex;
  return copy;
}


function apiGetProjectRegisterData(filters) {
  const ctx = assertPageAccess_('Project_Register');
  const options = filters || {};
  const includeArchived = isTruthySheetFlag_(options.includeArchived);
  const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS);
  const activityRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS);
  const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES);
  const projects = (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).filter(function (p) {
    const pid = String(p.Project_ID || '').trim();
    if (!pid) return false;
    if (!ctx.isAdmin && (!Array.isArray(ctx.assignedProjectIds) || ctx.assignedProjectIds.indexOf(pid) === -1)) return false;
    if (!includeArchived && isTruthySheetFlag_(p.Is_Archived)) return false;
    return true;
  }).map(function(p) {
    const pid = String(p.Project_ID || '').trim();
    try {
      assertPermission_('WBS_Schedule', 'view', pid);
      const mains = mainRows.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      const activities = activityRows.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      const tasks = taskRows.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      const projection = buildProjectWbsProgressProjection_(p, mains, activities, tasks);
      const summary = calculateProjectProgressSummaryFromProjection_(p, mains, activities, tasks, projection);
      if (!summary.available) throw new Error(summary.reason || 'Project WBS progress unavailable.');
      return Object.assign({}, p, {
        Progress_Method: normalizeProgressMethod_(p.Progress_Method),
        Effective_Overall_Planned_Progress: summary.overallPlanned,
        Effective_Overall_Actual_Progress: summary.overallActual,
        Rollup_Weight_Basis: summary.rollupWeightBasis,
        Progress_Data_Quality: summary.orphanTaskCount ? 'DEGRADED' : 'VALID',
        Progress_Unavailable_Reason: ''
      });
    } catch (progressError) {
      return Object.assign({}, p, {
        Progress_Method: normalizeProgressMethod_(p.Progress_Method),
        Effective_Overall_Planned_Progress: null,
        Effective_Overall_Actual_Progress: null,
        Rollup_Weight_Basis: getProjectRollupWeightBasis_(p),
        Progress_Data_Quality: String(progressError && progressError.message || progressError).indexOf('Permission Denied') === 0 ? 'PERMISSION_DENIED' : 'UNAVAILABLE',
        Progress_Unavailable_Reason: String(progressError && progressError.message || progressError)
      });
    }
  }).map(stripInternalSheetRowIndex_);
  return { success: true, projects: projects, includeArchived: includeArchived };
}

/**
 * Project-level planned/actual progress is a derived WBS output, not a Project
 * Register input. Validate any supplied value, then reject the direct write.
 */

function assertNoProjectProgressOverrides_(payload, operationLabel) {
  const source = payload || {};
  ['Overall_Planned_Progress', 'Overall_Actual_Progress'].forEach(function(field) {
    if (!Object.prototype.hasOwnProperty.call(source, field)) return;
    const raw = source[field];
    if (raw !== '' && raw !== null && raw !== undefined) {
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        throw new Error(field + ' must be a numeric value between 0 and 100.');
      }
    }
    throw new Error(field + ' is derived from the WBS and is read-only during ' + String(operationLabel || 'Project Register operations') + '.');
  });
}

/** Enforces immutable project ownership before a record can be updated. */

function assertRecordProjectOwnership_(existing, requestedProjectId, recordLabel) {
  if (!existing) throw new Error((recordLabel || 'Record') + ' was not found.');
  if (isTruthySheetFlag_(existing.Is_Archived)) throw new Error((recordLabel || 'Record') + ' is archived and cannot be referenced or modified.');
  const requested = String(requestedProjectId || '').trim();
  const stored = String(existing.Project_ID || existing.Assigned_Project_ID || '').trim();
  if (!requested || !stored || stored !== requested) {
    throw new Error((recordLabel || 'Record') + ' does not belong to the active project.');
  }
}


function auditProjectCreatePartialFailure_(ctx, projectId, stage, projectRecord, assignmentRecord, persistedProject, projectReadSucceeded, persistedAssignment, assignmentReadSucceeded, originalError) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'PROJECT_CREATE_PARTIAL_FAILURE', 'Projects', projectId, null, {
      Persistence_Stage: stage,
      Project_Record_Attempted: clean(projectRecord),
      Assignment_Record_Attempted: clean(assignmentRecord),
      Persisted_Project: clean(persistedProject),
      Project_State_Readable: Boolean(projectReadSucceeded),
      Persisted_Assignment: clean(persistedAssignment),
      Assignment_State_Readable: Boolean(assignmentReadSucceeded),
      Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Project creation stopped after a partial or uncertain write; inspect the Project and creator assignment before retrying.');
  } catch (auditError) {
    // Preserve the original Project creation failure.
  }
}


function apiCreateProject(payload) {
  return withWbsExecutionMutationLock_(function () {
    return apiCreateProjectLocked_(payload);
  });
}


/**
 * Creates a Project, its initiating-user assignment and the primary audit event
 * under the shared script mutation lock. The lock serializes ID generation and
 * the related multi-record write/reconciliation sequence with other mutations.
 */
function apiCreateProjectLocked_(payload) {
  const ctx = assertPermission_('Projects', 'create', null);
  payload = payload || {};
  assertNoProjectProgressOverrides_(payload, 'Project creation');
  const requestedProgressMethod = assertValidProgressMethod_(payload.Progress_Method);
  const requestedRollupBasis = assertValidRollupWeightBasis_(payload.Rollup_Weight_Basis, requestedProgressMethod);
  if (requestedProgressMethod !== 'Approved Activity Weights' || requestedRollupBasis !== PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL) {
    assertPermission_('WBS_Schedule', 'edit', null);
  }

  const projectName = String(payload.Project_Name || '').trim();
  const client = String(payload.Client || '').trim();
  if (!projectName) {
    throw new Error('Project Name is required.');
  }

  const newId = payload.Project_ID && String(payload.Project_ID).trim()
    ? String(payload.Project_ID).trim()
    : generateNextId_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', 'PRJ', 3);

  const existing = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', newId);
  if (existing) {
    throw new Error('A project with Project_ID "' + newId + '" already exists.');
  }

  const nowDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const nowTs = getNowTimestamp_();

  const record = {
    Project_ID: newId,
    Project_Name: projectName,
    Client: client,
    Project_Description: String(payload.Project_Description || '').trim(),
    Project_Category: String(payload.Project_Category || 'General').trim(),
    Project_Manager: String(payload.Project_Manager || ctx.user.email).trim(),
    Project_Team: String(payload.Project_Team || '').trim(),
    Project_Location: String(payload.Project_Location || '').trim(),
    Contract_Value: payload.Contract_Value !== '' && payload.Contract_Value !== undefined ? Number(payload.Contract_Value) : 0,
    Approved_Budget: payload.Approved_Budget !== '' && payload.Approved_Budget !== undefined ? Number(payload.Approved_Budget) : 0,
    Currency: String(payload.Currency || 'USD').trim(),
    Contract_Start_Date: String(payload.Contract_Start_Date || '').trim(),
    Contract_Completion_Date: String(payload.Contract_Completion_Date || '').trim(),
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Forecast_Completion_Date: String(payload.Forecast_Completion_Date || '').trim(),
    Actual_Completion_Date: String(payload.Actual_Completion_Date || '').trim(),
    Progress_Method: requestedProgressMethod,
    Rollup_Weight_Basis: requestedRollupBasis,
    WBS_Hierarchy_Depth: Math.max(1, Math.min(3, Number(payload.WBS_Hierarchy_Depth) || 2)),
    Overall_Planned_Progress: Number(payload.Overall_Planned_Progress) || 0,
    Overall_Actual_Progress: Number(payload.Overall_Actual_Progress) || 0,
    Project_Status: String(payload.Project_Status || 'Planning').trim(),
    Project_Health: String(payload.Project_Health || 'On Track').trim(),
    Priority: String(payload.Priority || 'Medium').trim(),
    Is_Archived: 'FALSE',
    Remarks: String(payload.Remarks || '').trim(),
    Created_At: nowDate,
    Updated_At: nowTs
  };

  // Generate the assignment ID before the first write so ID-generation failure cannot strand a new Project.
  const assignId = generateNextId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', 'ASG', 4);
  const assignmentRecord = {
    Assignment_ID: assignId,
    Project_ID: newId,
    User_ID: ctx.user.userId || '',
    User_Email: ctx.user.email,
    Project_Role: ctx.role || 'Project Lead',
    Assigned_Role: ctx.role || 'Project Lead',
    Assignment_Status: 'Active',
    Assigned_By: ctx.user.email,
    Assigned_At: nowDate,
    Assignment_Date: nowDate,
    Last_Updated: nowTs,
    Is_Active: 'TRUE'
  };

  let stage = 'PROJECT_ROW_WRITE';
  try {
    insertRecord_(DB_CONFIG.TABS.PROJECTS, record);
    stage = 'PROJECT_ASSIGNMENT_WRITE';
    insertRecord_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, assignmentRecord);
    stage = 'PROJECT_PRIMARY_AUDIT';
    writeAuditLog_(ctx, 'CREATE_PROJECT', 'Projects', newId, null, record, 'Created project record');
  } catch (createError) {
    let persistedProject = null, persistedAssignment = null;
    let projectReadSucceeded = false, assignmentReadSucceeded = false;
    try {
      persistedProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', newId);
      projectReadSucceeded = true;
    } catch (readError) {
      // Project persistence remains unknown.
    }
    try {
      persistedAssignment = findRecordRowById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignId);
      assignmentReadSucceeded = true;
    } catch (readError) {
      // Creator assignment persistence remains unknown.
    }
    auditProjectCreatePartialFailure_(ctx, newId, stage, record, assignmentRecord,
      persistedProject, projectReadSucceeded, persistedAssignment, assignmentReadSucceeded, createError);
    throw createError;
  }
  return { success: true, project: record };
}

/**
 * Updates an existing project and logs previous/updated values in Audit_Logs.
 */

function apiUpdateProject(projectId, updates, reason) {
  return withWbsExecutionMutationLock_(function () {
    return apiUpdateProjectLocked_(projectId, updates, reason);
  });
}


function auditProjectUpdatePartialFailure_(ctx, projectId, stage, previousRecord, attemptedRecord, persistedRecord, persistedReadSucceeded, originalError, rollupCompleted) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'PROJECT_UPDATE_PARTIAL_FAILURE', 'Projects', projectId,
      clean(previousRecord), {
        Persistence_Stage: stage,
        Attempted_Record: clean(attemptedRecord),
        Persisted_Record: clean(persistedRecord),
        Persisted_State_Readable: Boolean(persistedReadSucceeded),
        Weighted_Rollup_Completed: Boolean(rollupCompleted),
        Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
      }, 'Project update or its audit did not complete cleanly; inspect the persisted Project record and related roll-up/audit state before retrying.');
  } catch (auditError) {
    // Preserve the original Project update or audit failure.
  }
}


function apiUpdateProjectLocked_(projectId, updates, reason) {
  const ctx = assertPermission_('Projects', 'edit', projectId);
  updates = updates || {};
  if (!projectId) throw new Error('Project_ID is required.');
  assertNoProjectProgressOverrides_(updates, 'Project Register updates');

  const allowedFields = [
    'Project_Name', 'Client', 'Project_Description', 'Project_Category', 'Project_Manager',
    'Project_Team', 'Project_Location', 'Contract_Value', 'Approved_Budget', 'Currency',
    'Contract_Start_Date', 'Contract_Completion_Date', 'Actual_Start_Date',
    'Forecast_Completion_Date', 'Actual_Completion_Date', 'Progress_Method', 'Rollup_Weight_Basis',
    'Project_Status',
    'Project_Health', 'Priority', 'Remarks'
  ];
  const cleanUpdates = {};
  Object.keys(updates || {}).forEach(function (key) {
    if (allowedFields.indexOf(key) !== -1) cleanUpdates[key] = updates[key];
  });
  cleanUpdates.Updated_At = getNowTimestamp_();

  const projectBefore = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  if (!projectBefore) throw new Error('Project not found: ' + projectId);
  const previousMethodRaw = String(projectBefore.Progress_Method || 'Approved Activity Weights').trim();
  const hasRequestedMethod = Object.prototype.hasOwnProperty.call(cleanUpdates, 'Progress_Method');
  const requestedMethodRaw = hasRequestedMethod
    ? String(cleanUpdates.Progress_Method == null ? '' : cleanUpdates.Progress_Method).trim()
    : previousMethodRaw;
  const previousMethod = normalizeProgressMethod_(previousMethodRaw);
  const requestedMethod = requestedMethodRaw ? normalizeProgressMethod_(requestedMethodRaw) : previousMethod;
  const methodChanged = requestedMethod !== previousMethod;
  const previousRollupBasis = getProjectRollupWeightBasis_(projectBefore);
  const hasRequestedRollupBasis = Object.prototype.hasOwnProperty.call(cleanUpdates, 'Rollup_Weight_Basis');
  const requestedRollupBasis = hasRequestedRollupBasis
    ? assertValidRollupWeightBasis_(cleanUpdates.Rollup_Weight_Basis, requestedMethod)
    : previousRollupBasis;
  const rollupBasisChanged = requestedRollupBasis !== previousRollupBasis;
  if (hasRequestedRollupBasis) {
    if (rollupBasisChanged) cleanUpdates.Rollup_Weight_Basis = requestedRollupBasis;
    else delete cleanUpdates.Rollup_Weight_Basis;
  }
  if (hasRequestedMethod) {
    if (requestedMethodRaw && methodChanged) cleanUpdates.Progress_Method = assertValidProgressMethod_(requestedMethodRaw);
    else delete cleanUpdates.Progress_Method; // Preserve the persisted historical label when the selection is unchanged or blank.
  }

  // Enforce the additional WBS permission before persisting any Project Register fields.
  const weightingChanged = methodChanged || rollupBasisChanged;
  const progressCtx = weightingChanged
    ? assertPermission_('WBS_Schedule', 'approve', projectId)
    : null;

  let result;
  try {
    result = updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId, cleanUpdates);
  } catch (projectWriteError) {
    let persistedProject = null;
    let persistedReadSucceeded = false;
    try {
      persistedProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
      persistedReadSucceeded = Boolean(persistedProject);
    } catch (readError) {
      // Persisted outcome remains unknown; do not retry or compensate speculatively.
    }
    auditProjectUpdatePartialFailure_(ctx, projectId, 'PROJECT_ROW_WRITE',
      projectBefore, cleanUpdates, persistedProject, persistedReadSucceeded, projectWriteError, false);
    throw projectWriteError;
  }

  let rollupSummary = null;
  if (weightingChanged) {
    try {
      rollupSummary = recalculateProjectProgressEngine_(String(projectId).trim());
    } catch (rollupError) {
      let rollback = null;
      let rollbackError = null;
      let rollbackAuditError = null;
      try {
        rollback = updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId, {
          Progress_Method: projectBefore.Progress_Method,
          Rollup_Weight_Basis: projectBefore.Rollup_Weight_Basis || '',
          Updated_At: getNowTimestamp_()
        });
      } catch (error) {
        rollbackError = error;
      }
      if (!rollbackError) {
        try {
          writeAuditLog_(ctx, 'ROLLBACK_PROGRESS_POLICY_CHANGE', 'Projects', projectId,
            result.updated, rollback && rollback.updated,
            'Weighting-method roll-up failed; restored the previous method. Cause: ' + String(rollupError && rollupError.message || rollupError));
        } catch (error) {
          rollbackAuditError = error;
        }
      }
      if (rollbackError || rollbackAuditError) {
        auditProgressMethodRollbackFailure_(ctx, projectId, previousMethod, requestedMethod,
          rollbackError ? 'METHOD_ROLLBACK' : 'ROLLBACK_AUDIT', rollupError, rollbackError, rollbackAuditError);
      }
      if (rollbackError) {
        throw new Error('Project fields were saved, but weighted recalculation failed and restoring the previous Progress_Method also failed. Inspect Project ' + projectId + ' before retrying. Rollback error: ' + String(rollbackError && rollbackError.message || rollbackError) + '. Original roll-up error: ' + String(rollupError && rollupError.message || rollupError));
      }
      if (rollbackAuditError) {
        throw new Error('Project fields were saved and the previous Progress_Method was restored, but its rollback audit failed. Inspect Project ' + projectId + ' audit history. Original roll-up error: ' + String(rollupError && rollupError.message || rollupError));
      }
      throw new Error('Project fields were saved, but the Progress_Method was restored because its weighted roll-up failed. ' + String(rollupError && rollupError.message || rollupError));
    }

    try {
      writeAuditLog_(progressCtx, 'RECALCULATE_PROGRESS', 'WBS_Schedule', projectId, null, rollupSummary,
        'Project Register progress policy changed from ' + previousMethod + '/' + previousRollupBasis + ' to ' + requestedMethod + '/' + requestedRollupBasis);
    } catch (recalculationAuditError) {
      auditWeightedRecalculationAuditFailure_(progressCtx, projectId, rollupSummary, recalculationAuditError);
      auditProjectUpdatePartialFailure_(ctx, projectId, 'WEIGHTED_ROLLUP_COMPLETED_AUDIT_FAILED',
        result.previous, result.updated, result.updated, true, recalculationAuditError, true);
      throw recalculationAuditError;
    }
  }

  let baselineCapture = { required: false, success: true };
  if (weightingChanged) {
    baselineCapture = { required: true, success: false, uncertain: false, baseline: null };
    try {
      const captured = apiCreateProjectBaselineLocked_(String(projectId).trim(),
        'Progress Policy Revision — ' + requestedRollupBasis,
        'Approved Project progress policy change from ' + previousMethod + '/' + previousRollupBasis +
          ' to ' + requestedMethod + '/' + requestedRollupBasis + '. ' + String(reason || '').trim());
      baselineCapture.success = true;
      baselineCapture.baseline = captured && captured.baseline ? captured.baseline : null;
    } catch (baselineError) {
      baselineCapture.uncertain = true;
      baselineCapture.error = String(baselineError && baselineError.message || baselineError);
      try {
        writeAuditLog_(progressCtx, 'PROGRESS_POLICY_BASELINE_CAPTURE_FAILED', 'WBS_Schedule', projectId,
          null, { previousMethod: previousMethod, requestedMethod: requestedMethod,
            previousRollupBasis: previousRollupBasis, requestedRollupBasis: requestedRollupBasis,
            error: baselineCapture.error },
          'Progress policy was updated and recalculated, but automatic baseline revision capture has an uncertain outcome. Inspect Project_Baselines and Audit_Logs before retrying.');
      } catch (baselineAuditError) {
        baselineCapture.auditUncertain = true;
      }
    }
  }

  try {
    writeAuditLog_(ctx, 'UPDATE_PROJECT', 'Projects', projectId, result.previous, result.updated,
      reason || 'Updated project details');
  } catch (projectAuditError) {
    auditProjectUpdatePartialFailure_(ctx, projectId, 'PROJECT_PRIMARY_AUDIT',
      result.previous, result.updated, result.updated, true, projectAuditError, Boolean(weightingChanged));
    throw projectAuditError;
  }

  return {
    success: true,
    project: result.updated,
    rollupSummary: rollupSummary,
    baselineCapture: baselineCapture
  };
}
/**
 * Read-only reconciliation projection for the authoritative Schedule_Dependencies
 * relation and the legacy Task.Predecessor_ID compatibility mirror.
 * Conflicts are reported; this helper never chooses, repairs, or writes a relation.
 */

function assertPrivilegedWbsRole_(projectId, action) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  assertProjectAssignment_(ctx, projectId);
  if (!isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: only Administrator, Project Director, Project Manager, or Assistant Project Manager may manage WBS structures.');
  return assertPermission_('WBS_Structure', action || 'edit', projectId);
}


function withWbsExecutionMutationLock_(callback) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(30000);
  try {
    return callback();
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}


function getActivityExecutionState_(projectId, subWbsId) {
  const pid = String(projectId || '').trim();
  const sid = String(subWbsId || '').trim();
  if (!pid || !sid) return null;
  const rawModules = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || [];
  const rawActivities = getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || [];
  const rawTasks = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || [];
  const validation = validateTaskParentChain_(pid, rawModules, rawActivities, rawTasks);
  const activity = validation.activeSubById && validation.activeSubById[sid];
  if (!activity) return null;
  const activeTasks = validation.tasksBySubId && validation.tasksBySubId[sid] || [];
  const orphanTasks = (validation.orphanTasks || []).filter(function (task) {
    return String(task.Sub_WBS_ID || '').trim() === sid;
  });
  const snapshot = {
    Sub_WBS_ID: sid,
    Parent_Main_WBS_ID: String(activity.Parent_Main_WBS_ID || '').trim(),
    Planned_Progress: Number(activity.Planned_Progress) || 0,
    Actual_Progress: Number(activity.Actual_Progress) || 0,
    Status: String(activity.Status || '').trim(),
    Actual_Start_Date: String(activity.Actual_Start_Date || '').trim(),
    Actual_Finish_Date: String(activity.Actual_Finish_Date || '').trim()
  };
  return {
    projectId: pid,
    subWbsId: sid,
    mode: orphanTasks.length ? 'INVALID_PARENT_CHAIN' : activeTasks.length ? 'TASK_BEARING' : 'LEAF_ACTIVITY',
    activeTaskCount: activeTasks.length,
    activeTaskIds: activeTasks.map(function (task) { return String(task.Activity_ID || '').trim(); }),
    orphanTaskCount: orphanTasks.length,
    orphanTaskIds: orphanTasks.map(function (task) { return String(task.Activity_ID || '').trim(); }),
    activitySnapshot: snapshot
  };
}


function auditActivityExecutionModeTransition_(ctx, subWbsId, beforeState, afterState, reason) {
  if (!beforeState || !afterState || beforeState.mode === afterState.mode) return false;
  writeAuditLog_(ctx, 'WBS_EXECUTION_MODE_TRANSITION', 'WBS_Schedule', subWbsId,
    beforeState, afterState, reason || 'Activity execution mode changed');
  return true;
}


function apiSetWbsRecordArchived(recordType, recordId, projectId, archiveFlag, reason) {
  return withWbsExecutionMutationLock_(function () {
    return apiSetWbsRecordArchivedLocked_(recordType, recordId, projectId, archiveFlag, reason);
  });
}


function auditWbsMutationPartialFailure_(ctx, action, recordType, recordId, projectId, stage, flags, previousRecord, attemptedState, originalError) {
  try {
    writeAuditLog_(ctx, 'WBS_MUTATION_PARTIAL_FAILURE', 'WBS_Structure', recordId, previousRecord || null, {
      Action: action, Record_Type: recordType, Record_ID: recordId, Project_ID: projectId,
      Persistence_Stage: stage,
      Record_Write_Completed: Boolean(flags && flags.recordWriteCompleted),
      Primary_Audit_Completed: Boolean(flags && flags.primaryAuditCompleted),
      Rollup_Completed: Boolean(flags && flags.rollupCompleted),
      Transition_Audit_Completed: Boolean(flags && flags.transitionAuditCompleted),
      Attempted_State: attemptedState || null,
      Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'WBS archive/delete operation may be partially persisted; inspect record, Project roll-up and audit history before retrying.');
  } catch (auditError) { /* Preserve the original mutation failure. */ }
}


function apiSetWbsRecordArchivedLocked_(recordType, recordId, projectId, archiveFlag, reason) {
  const ctx = assertPrivilegedWbsRole_(projectId, 'edit');
  const types = { main: [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'], sub: [DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID'], activity: [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'] };
  const type = String(recordType || '').toLowerCase();
  if (!types[type]) throw new Error('Invalid WBS record type.');
  const cfg = types[type];
  const existing = findRecordRowById_(cfg[0], cfg[1], recordId);
  assertRecordProjectOwnership_(existing, projectId, type + ' record');
  const pid = String(projectId).trim();
  const isArchived = isTruthySheetFlag_(existing.Is_Archived);
  const shouldArchive = Boolean(archiveFlag);
  if (isArchived === shouldArchive) {
    return { success: true, recordType: type, recordId: String(recordId), projectId: pid, isArchived: shouldArchive, unchanged: true };
  }

  const beforeExecutionState = type === 'activity' && String(existing.Sub_WBS_ID || '').trim()
    ? getActivityExecutionState_(pid, existing.Sub_WBS_ID)
    : null;

  if (shouldArchive) {
    if (type === 'main') {
      const activeSubs = (getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || []).filter(function (r) {
        return String(r.Project_ID || '').trim() === pid &&
          String(r.Parent_Main_WBS_ID || '').trim() === String(recordId).trim() &&
          !isTruthySheetFlag_(r.Is_Archived);
      });
      const activeTasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(function (r) {
        return String(r.Project_ID || '').trim() === pid &&
          String(r.Main_WBS_ID || '').trim() === String(recordId).trim() &&
          !isTruthySheetFlag_(r.Is_Archived);
      });
      if (activeSubs.length || activeTasks.length) {
        throw new Error('Cannot archive this Module while active Activities or Tasks remain. Archive its children first.');
      }
    } else if (type === 'sub') {
      const activeTasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(function (r) {
        return String(r.Project_ID || '').trim() === pid &&
          String(r.Sub_WBS_ID || '').trim() === String(recordId).trim() &&
          !isTruthySheetFlag_(r.Is_Archived);
      });
      if (activeTasks.length) throw new Error('Cannot archive this Activity while active Tasks remain. Archive its Tasks first.');
    }
  } else {
    if (type === 'sub') {
      const parentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', existing.Parent_Main_WBS_ID);
      assertRecordProjectOwnership_(parentMain, pid, 'Parent Module');
      if (isTruthySheetFlag_(parentMain.Is_Archived)) throw new Error('Restore the parent Module before restoring this Activity.');
    } else if (type === 'activity') {
      const parentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', existing.Main_WBS_ID);
      assertRecordProjectOwnership_(parentMain, pid, 'Task parent Module');
      if (isTruthySheetFlag_(parentMain.Is_Archived)) throw new Error('Restore the parent Module before restoring this Task.');
      const parentSubId = String(existing.Sub_WBS_ID || '').trim();
      if (!parentSubId) throw new Error('This Task has no Activity parent and cannot be restored until it is reconciled under an active Activity.');
      const parentSub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', parentSubId);
      assertRecordProjectOwnership_(parentSub, pid, 'Task parent Activity');
      if (isTruthySheetFlag_(parentSub.Is_Archived) ||
          String(parentSub.Parent_Main_WBS_ID || '').trim() !== String(existing.Main_WBS_ID || '').trim()) {
        throw new Error('Restore the Task parent Activity and verify its Module relationship before restoring this Task.');
      }
    }
  }

  const mutationFlags = { recordWriteCompleted: false, primaryAuditCompleted: false, rollupCompleted: false, transitionAuditCompleted: false };
  let mutationStage = 'ARCHIVE_RECORD_WRITE';
  let result;
  try {
    result = updateRecordById_(cfg[0], cfg[1], recordId, { Is_Archived: shouldArchive ? 'TRUE' : 'FALSE' });
    mutationFlags.recordWriteCompleted = true;
    mutationStage = 'ARCHIVE_AUDIT';
    writeAuditLog_(ctx, shouldArchive ? 'ARCHIVE_WBS_RECORD' : 'RESTORE_WBS_RECORD', 'WBS_Structure', recordId,
      result.previous, result.updated, reason || (shouldArchive ? 'Archived WBS record' : 'Restored WBS record'));
    mutationFlags.primaryAuditCompleted = true;
  } catch (mutationError) {
    auditWbsMutationPartialFailure_(ctx, shouldArchive ? 'ARCHIVE' : 'RESTORE', type, recordId, pid,
      mutationStage, mutationFlags, existing, { Is_Archived: shouldArchive ? 'TRUE' : 'FALSE' }, mutationError);
    throw mutationError;
  }

  let rollSummary = null;
  try {
    if (type === 'main' || type === 'sub' || type === 'activity') {
      rollSummary = recalculateProjectProgressEngine_(pid);
    }
    mutationFlags.rollupCompleted = true;
  } catch (rollupError) {
    try {
      writeAuditLog_(ctx, 'WBS_ARCHIVE_ROLLUP_FAILED', 'WBS_Structure', recordId, result.previous, result.updated,
        'WBS archive/restore was persisted but Project roll-up failed: ' + String(rollupError && rollupError.message || rollupError));
    } catch (auditError) { /* Preserve the original roll-up failure. */ }
    auditWbsMutationPartialFailure_(ctx, shouldArchive ? 'ARCHIVE' : 'RESTORE', type, recordId, pid,
      'PROJECT_ROLLUP', mutationFlags, existing, result.updated, rollupError);
    throw rollupError;
  }
  if (type === 'activity' && String(existing.Sub_WBS_ID || '').trim()) {
    try {
      const afterExecutionState = getActivityExecutionState_(pid, existing.Sub_WBS_ID);
      auditActivityExecutionModeTransition_(ctx, existing.Sub_WBS_ID, beforeExecutionState, afterExecutionState,
        shouldArchive ? 'Task archived; Activity returned to leaf mode when no active Tasks remain' : 'Task restored; Activity returned to Task-bearing mode');
      mutationFlags.transitionAuditCompleted = true;
    } catch (transitionError) {
      auditWbsMutationPartialFailure_(ctx, shouldArchive ? 'ARCHIVE' : 'RESTORE', type, recordId, pid,
        'EXECUTION_MODE_TRANSITION_AUDIT', mutationFlags, existing, result.updated, transitionError);
      throw transitionError;
    }
  }
  return { success: true, recordType: type, recordId: String(recordId), projectId: pid, isArchived: shouldArchive, rollSummary: rollSummary };
}



/**
 * Builds a bounded, project-scoped explanation of the records that prevent a WBS hard delete.
 * This is diagnostic only: it never changes or deletes dependent records.
 */
function buildWbsDeleteBlockers_(recordType, recordId, projectId, subRows, taskRows, progressLogs, dependencies) {
  const type = String(recordType || '').toLowerCase();
  const id = String(recordId || '');
  const pid = String(projectId || '');
  // Sheet values may contain imported whitespace; normalize every key before
  // comparing project ownership or hierarchy references so valid dependents
  // cannot be omitted from the hard-delete diagnostic.
  const key = value => String(value == null ? '' : value).trim();
  const sameProject = row => key(row && row.Project_ID) === key(pid);
  const same = value => key(value) === key(id);
  const modules = (subRows || []).filter(sameProject);
  const tasks = (taskRows || []).filter(sameProject);
  const logs = (progressLogs || []).filter(sameProject);
  const deps = (dependencies || []).filter(sameProject);
  const blockers = [];
  const add = (category, recordTypeLabel, recordIdValue, description) => blockers.push({
    category: category,
    recordType: recordTypeLabel,
    recordId: String(recordIdValue || '(ID unavailable)'),
    description: String(description || '')
  });
  const activityIds = new Set();
  const taskIds = new Set();
  const label = (row, fields) => {
    for (let i = 0; i < fields.length; i++) {
      const value = String(row[fields[i]] || '').trim();
      if (value) return value;
    }
    return '';
  };
  const progressLogDescription = row => [
    label(row, ['Log_Date', 'Date']),
    label(row, ['Approval_Status', 'Status']),
    label(row, ['Approved_By']) ? 'Reviewed by ' + label(row, ['Approved_By']) : ''
  ].filter(Boolean).join(' · ');

  if (type === 'main') {
    modules.filter(row => same(row.Parent_Main_WBS_ID)).forEach(row => {
      const childId = key(row.Sub_WBS_ID || row.Activity_ID);
      if (childId) activityIds.add(childId);
      add('Child Activity', 'Activity', childId, label(row, ['Activity_Name', 'Task_Name', 'Sub_WBS_Name']));
    });
    tasks.filter(row => same(row.Main_WBS_ID) || activityIds.has(key(row.Sub_WBS_ID))).forEach(row => {
      if (key(row.Activity_ID)) taskIds.add(key(row.Activity_ID));
      add('Child Task', 'Task', row.Activity_ID, label(row, ['Activity_Name', 'Task_Name']));
    });
    logs.filter(row => same(row.Main_WBS_ID) ||
      activityIds.has(key(row.Sub_WBS_ID)) ||
      taskIds.has(key(row.Activity_ID))).forEach(row => {
      add('Progress Log History', 'Progress Log', row.Log_ID, [
        progressLogDescription(row),
        row.Activity_ID ? 'Task ' + row.Activity_ID : '',
        row.Sub_WBS_ID ? 'Activity ' + row.Sub_WBS_ID : ''
      ].filter(Boolean).join(' · '));
    });
  } else if (type === 'sub') {
    tasks.filter(row => same(row.Sub_WBS_ID)).forEach(row => {
      if (key(row.Activity_ID)) taskIds.add(key(row.Activity_ID));
      add('Child Task', 'Task', row.Activity_ID, label(row, ['Activity_Name', 'Task_Name']));
    });
    logs.filter(row => same(row.Sub_WBS_ID) || taskIds.has(key(row.Activity_ID)) ||
      same(row.Activity_ID)).forEach(row => {
      add('Progress Log History', 'Progress Log', row.Log_ID, [
        progressLogDescription(row),
        row.Activity_ID ? 'Task ' + row.Activity_ID : ''
      ].filter(Boolean).join(' · '));
    });
  } else if (type === 'activity') {
    logs.filter(row => same(row.Activity_ID)).forEach(row => {
      add('Progress Log History', 'Progress Log', row.Log_ID, progressLogDescription(row));
    });
    deps.filter(row => same(row.Predecessor_ID) || same(row.Successor_ID)).forEach(row => {
      const direction = same(row.Predecessor_ID) ? 'Predecessor' : 'Successor';
      const other = same(row.Predecessor_ID) ? row.Successor_ID : row.Predecessor_ID;
      add('Schedule Dependency', 'Dependency', row.Dependency_ID,
        direction + ' link to Task ' + String(other || '(ID unavailable)') +
        (row.Dependency_Type ? ' · ' + row.Dependency_Type : ''));
    });
  }
  return blockers;
}

function formatWbsDeleteBlockers_(recordType, recordId, blockers) {
  const label = String(recordType || '').toLowerCase() === 'main' ? 'Module' :
    String(recordType || '').toLowerCase() === 'sub' ? 'Activity' : 'Task';
  const rows = blockers || [];
  const counts = {};
  rows.forEach(row => { counts[row.category] = (counts[row.category] || 0) + 1; });
  const summary = Object.keys(counts).map(key => key + ': ' + counts[key]).join('; ');
  const lines = rows.slice(0, 12).map(row =>
    '- ' + row.category + ' — ' + row.recordType + ' ' + row.recordId +
    (row.description ? ' — ' + row.description : ''));
  if (rows.length > 12) lines.push('- …and ' + (rows.length - 12) + ' additional blocking record(s).');
  const legacyGuardText = String(recordType || '').toLowerCase() === 'main'
    ? ' while child records or Progress Log history reference it'
    : String(recordType || '').toLowerCase() === 'sub'
      ? ' while child Tasks or Progress Log history reference it'
      : ' while Progress Log or schedule dependency history references it';
  return 'WBS_DELETE_BLOCKED\nCannot permanently delete this ' + label + legacyGuardText + '.' +
    ' No deletion was performed. ' + rows.length + ' blocking record(s) found.' +
    (summary ? '\nSummary: ' + summary : '') +
    (lines.length ? '\nBlocking records:\n' + lines.join('\n') : '') +
    '\nArchive the ' + label + ' if its dependent records or history must be retained.';
}

function apiDeleteWbsRecord(recordType, recordId, projectId, reason) {
  return withWbsExecutionMutationLock_(function () {
    return apiDeleteWbsRecordLocked_(recordType, recordId, projectId, reason);
  });
}


function apiDeleteWbsRecordLocked_(recordType, recordId, projectId, reason) {
  const ctx = assertPrivilegedWbsRole_(projectId, 'delete');
  const types = { main: [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'], sub: [DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID'], activity: [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'] };
  const type = String(recordType || '').toLowerCase();
  if (!types[type]) throw new Error('Invalid WBS record type.');
  const cfg = types[type];
  const existing = findRecordRowById_(cfg[0], cfg[1], recordId);
  assertRecordProjectOwnership_(existing, projectId, type + ' record');
  const pid = String(projectId).trim();
  const progressLogs = getTableRecords_(DB_CONFIG.TABS.PROGRESS_UPDATES) || [];
  const dependencies = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
  const subRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || [];
  const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || [];
  const blockers = buildWbsDeleteBlockers_(type, recordId, pid, subRows, taskRows, progressLogs, dependencies);
  if (blockers.length) throw new Error(formatWbsDeleteBlockers_(type, recordId, blockers));
  const deleteFlags = { recordWriteCompleted: false, primaryAuditCompleted: false, rollupCompleted: false, transitionAuditCompleted: false };
  let deleteStage = 'DELETE_RECORD';
  let previous;
  try {
    previous = deleteRecordById_(cfg[0], cfg[1], recordId);
    deleteFlags.recordWriteCompleted = true;
    deleteStage = 'DELETE_AUDIT';
    writeAuditLog_(ctx, 'DELETE_WBS_RECORD', 'WBS_Structure', recordId, previous, null, reason || 'Deleted WBS record');
    deleteFlags.primaryAuditCompleted = true;
  } catch (deleteError) {
    auditWbsMutationPartialFailure_(ctx, 'DELETE', type, recordId, pid, deleteStage, deleteFlags,
      existing, { deleted: true }, deleteError);
    throw deleteError;
  }
  let rollSummary = null;
  try {
    rollSummary = recalculateProjectProgressEngine_(pid);
    deleteFlags.rollupCompleted = true;
  } catch (rollupError) {
    try {
      writeAuditLog_(ctx, 'DELETE_WBS_ROLLUP_FAILED', 'WBS_Structure', recordId, previous, null,
        'WBS record was deleted but Project roll-up failed: ' + String(rollupError && rollupError.message || rollupError));
    } catch (auditError) { /* Preserve the original roll-up failure. */ }
    auditWbsMutationPartialFailure_(ctx, 'DELETE', type, recordId, pid, 'PROJECT_ROLLUP', deleteFlags,
      existing, { deleted: true }, rollupError);
    throw rollupError;
  }
  return { success: true, recordType: type, recordId: String(recordId), projectId: pid, rollSummary: rollSummary };
}


function assertScheduleActivityPermission_(projectId, action, existingActivity) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  assertProjectAssignment_(ctx, projectId);
  if (['create', 'edit'].indexOf(action) === -1) throw new Error('Permission denied for Task operation.');
  if (!isPrivilegedProjectRole_(ctx.role) && normalizeRoleName_(ctx.role) !== 'Project Team Member') throw new Error('Permission denied for Task operation.');
  if (normalizeRoleName_(ctx.role) === 'Project Team Member' && action === 'edit') {
    const owner = String((existingActivity && (existingActivity.Created_By_Email || existingActivity.Owner_Email || existingActivity.Assigned_To_Email || existingActivity.Created_By)) || '').trim().toLowerCase();
    if (!owner || owner !== String(ctx.email || '').trim().toLowerCase()) {
      throw new Error('Project Team Members may edit only activities assigned to or created by their own account.');
    }
  }
  return assertPermission_('Task', action, projectId);
}


function apiSaveMainWbs(payload) {
  return withWbsExecutionMutationLock_(function () {
    return apiSaveMainWbsLocked_(payload);
  });
}


function auditMainWbsSavePartialFailure_(ctx, moduleId, projectId, stage, flags, error, previousRecord, attemptedRecord, persistedRecord, persistedReadSucceeded) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'MAIN_WBS_SAVE_PARTIAL_FAILURE', 'WBS_Schedule', moduleId, clean(previousRecord), {
      Main_WBS_ID: moduleId,
      Project_ID: projectId,
      Persistence_Stage: stage,
      Module_Save_Attempted: Boolean(flags && flags.moduleSaveAttempted),
      Module_Save_Completed: Boolean(flags && flags.moduleSaveCompleted),
      Save_Audit_Completed: Boolean(flags && flags.saveAuditCompleted),
      Project_Rollup_Started: Boolean(flags && flags.projectRollupStarted),
      Project_Rollup_Completed: Boolean(flags && flags.projectRollupCompleted),
      Persisted_Module_Readable: Boolean(persistedReadSucceeded),
      Persisted_Module: clean(persistedRecord),
      Attempted_Record: clean(attemptedRecord),
      Error: String(error && error.message || error || 'Unknown error')
    }, 'Module save or Project roll-up may be partially persisted; inspect the Module and Project roll-up before retrying');
  } catch (auditError) {
    // Preserve the original Module persistence/audit/roll-up failure.
  }
}


function validateScheduleDateValue_(value, fieldName) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const text = Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())
    ? Utilities.formatDate(value, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd')
    : String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error(fieldName + ' must be a valid YYYY-MM-DD calendar date.');
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const epoch = Date.UTC(year, month - 1, day);
  const parsed = new Date(epoch);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new Error(fieldName + ' must be a real calendar date.');
  }
  return epoch;
}


function validateScheduleDatePair_(startValue, finishValue, startField, finishField) {
  const startDay = validateScheduleDateValue_(startValue, startField);
  const finishDay = validateScheduleDateValue_(finishValue, finishField);
  if (startDay !== null && finishDay !== null && finishDay < startDay) {
    throw new Error(finishField + ' must be on or after ' + startField + '.');
  }
}


function validateNonNegativeScheduleDuration_(value, fieldName) {
  if (value === null || value === undefined || value === '') return;
  const duration = Number(value);
  if (!Number.isFinite(duration) || duration < 0) {
    throw new Error(fieldName + ' must be a finite non-negative number of calendar days.');
  }
}



function assertProgressPercentInput_(payload) {
  const input = payload || {};
  ['Planned_Progress', 'Actual_Progress'].forEach(function(field) {
    if (!Object.prototype.hasOwnProperty.call(input, field)) return;
    const raw = input[field];
    if (raw === '' || raw === null || raw === undefined) return;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error(field + ' must be a finite number between 0 and 100.');
    }
  });
}

function apiSaveMainWbsLocked_(payload) {
  const submittedPayload = Object.assign({}, payload || {});
  const existing = payload.Main_WBS_ID ? findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, payload.Project_ID, 'Main WBS record');
  const ctx = assertPrivilegedWbsRole_(payload.Project_ID, isUpdate ? 'edit' : 'create');
  const weightChanged = isUpdate && Object.prototype.hasOwnProperty.call(payload, 'WBS_Weight') && Number(existing.WBS_Weight || 0) !== Number(payload.WBS_Weight || 0);
  const weightApprovalCtx = weightChanged ? assertPermission_('WBS_Schedule', 'approve', payload.Project_ID) : null;
  // Preserve fields not exposed by the current edit form.
  if (isUpdate) payload = Object.assign({}, existing, payload);

  const depthProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', payload.Project_ID);
  if (Number(depthProject && depthProject.WBS_Hierarchy_Depth || 2) < 1) throw new Error('Invalid WBS hierarchy configuration.');
  if (!payload.Project_ID || !String(payload.Module_Name || '').trim()) {
    throw new Error('Project ID and Module Name are required for a Module.');
  }
  assertProgressPercentInput_(submittedPayload);

  validateScheduleDatePair_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, 'Baseline_Start_Date', 'Baseline_Finish_Date');
  validateScheduleDatePair_(payload.Actual_Start_Date, payload.Actual_Finish_Date, 'Actual_Start_Date', 'Actual_Finish_Date');
  validateNonNegativeScheduleDuration_(payload.Baseline_Duration, 'Baseline_Duration');
  validateNonNegativeScheduleDuration_(payload.Actual_Duration, 'Actual_Duration');
  const hasBaselineDuration = payload.Baseline_Duration !== '' && payload.Baseline_Duration !== undefined && payload.Baseline_Duration !== null;
  const hasActualDuration = payload.Actual_Duration !== '' && payload.Actual_Duration !== undefined && payload.Actual_Duration !== null;
  const baseDur = hasBaselineDuration
    ? Number(payload.Baseline_Duration)
    : calculateDurationDays_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, false);

  const actDur = hasActualDuration
    ? Number(payload.Actual_Duration)
    : calculateDurationDays_(payload.Actual_Start_Date, payload.Actual_Finish_Date, false);

  const mainWbsId = isUpdate ? String(payload.Main_WBS_ID).trim() : generateNextId_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', 'MOD', 3);
  const mainWbsCode = String(payload.WBS_Code || mainWbsId).trim();
  if (!mainWbsCode) throw new Error('Module Code is required.');
  if ((getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).some(function (x) {
    return String(x.Project_ID) === String(payload.Project_ID) &&
      String(x.WBS_Code || x.Main_WBS_ID || '').trim().toLowerCase() === mainWbsCode.toLowerCase() &&
      String(x.Main_WBS_ID) !== mainWbsId && !isTruthySheetFlag_(x.Is_Archived);
  })) throw new Error('Duplicate Module Code in this project.');
  const now = getNowTimestamp_();
  const record = {
    Main_WBS_ID: mainWbsId,
    WBS_Code: mainWbsCode, WBS_Level: 1, WBS_Type: 'Main WBS',
    Sequence: Number(payload.Sequence) || 0, Parent_WBS_ID: '',
    Description: String(payload.Description || payload.Module_Description || '').trim(),
    Created_By: isUpdate ? existing.Created_By : ctx.email, Created_Date: isUpdate ? existing.Created_Date : now,
    Updated_By: ctx.email, Updated_Date: now,
    Project_ID: String(payload.Project_ID).trim(),
    Module_Name: String(payload.Module_Name).trim(),
    Module_Description: String(payload.Module_Description || '').trim(),
    Responsible_Team_Lead: String(payload.Responsible_Team_Lead || '').trim(),
    WBS_Weight: Number(payload.WBS_Weight) || 0,
    Baseline_Start_Date: String(payload.Baseline_Start_Date || '').trim(),
    Baseline_Finish_Date: String(payload.Baseline_Finish_Date || '').trim(),
    Baseline_Duration: baseDur,
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Actual_Finish_Date: String(payload.Actual_Finish_Date || '').trim(),
    Actual_Duration: actDur,
    Planned_Progress: Number(payload.Planned_Progress) || 0,
    Actual_Progress: Number(payload.Actual_Progress) || 0,
    Status: String(payload.Status || 'Not Started').trim(),
    Is_Archived: 'FALSE',
    Remarks: String(payload.Remarks || '').trim()
  };

  const failureFlags = { moduleSaveAttempted: false, moduleSaveCompleted: false, saveAuditCompleted: false };
  let persistenceStage = isUpdate ? 'MODULE_UPDATE' : 'MODULE_INSERT';
  try {
    if (isUpdate) {
      failureFlags.moduleSaveAttempted = true;
      const res = updateRecordById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record.Main_WBS_ID, record);
      failureFlags.moduleSaveCompleted = true;
      persistenceStage = 'MODULE_AUDIT';
      writeAuditLog_(ctx, 'UPDATE_MAIN_WBS', 'WBS_Schedule', record.Main_WBS_ID, res.previous, res.updated, 'Updated Main WBS');
    } else {
      failureFlags.moduleSaveAttempted = true;
      insertRecord_(DB_CONFIG.TABS.MAIN_WBS, record);
      failureFlags.moduleSaveCompleted = true;
      persistenceStage = 'MODULE_AUDIT';
      writeAuditLog_(ctx, 'CREATE_MAIN_WBS', 'WBS_Schedule', record.Main_WBS_ID, null, record, 'Created Main WBS');
    }
    failureFlags.saveAuditCompleted = true;
  } catch (saveError) {
    auditMainWbsSavePartialFailure_(ctx, record.Main_WBS_ID, record.Project_ID, persistenceStage,
      failureFlags, saveError, existing, record);
    throw saveError;
  }

  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', record.Project_ID);
  const progressMethod = String(project && project.Progress_Method || 'Approved Activity Weights').trim();
  const rollupBasis = getProjectRollupWeightBasis_(project);
  const manualWeighting = rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL || (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && progressMethod === 'Manually Approved WBS Weights');
  let rollSummary = null;

  // Manual sibling weights are deliberately staged through individual Module edits.
  // Do not recalculate until the user explicitly runs the Project weighting recalculation.
  if (!manualWeighting) {
    failureFlags.projectRollupStarted = true;
    persistenceStage = 'PROJECT_ROLLUP';
    try {
      rollSummary = recalculateProjectProgressEngine_(record.Project_ID);
      failureFlags.projectRollupCompleted = true;
    } catch (rollupError) {
      let persistedModule = null;
      let persistedReadSucceeded = false;
      try {
        persistedModule = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record.Main_WBS_ID);
        persistedReadSucceeded = Boolean(persistedModule);
      } catch (readError) {
        // Preserve the roll-up error; the persisted Module outcome may be unknown.
      }
      auditMainWbsSavePartialFailure_(ctx, record.Main_WBS_ID, record.Project_ID, persistenceStage,
        failureFlags, rollupError, existing, record, persistedModule, persistedReadSucceeded);
      throw rollupError;
    }
  }

  let baselineCapture = null;
  if (weightChanged) {
    if (manualWeighting) {
      baselineCapture = { required: true, success: false, deferredUntilRecalculation: true, uncertain: false };
    } else {
      baselineCapture = captureApprovedWbsWeightBaselineRevision_(weightApprovalCtx, record.Project_ID,
        'Module', record.Main_WBS_ID, existing, record, 'Approved Module WBS weight change');
    }
  }
  return { success: true, mainWbs: record, rollSummary: rollSummary, baselineCapture: baselineCapture };
}


function auditLeafActivityProgressPartialFailure_(ctx, projectId, activityId, stage, previousRecord, attemptedPatch, persistedRecord, persistedReadSucceeded, rollupCompleted, originalError) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'LEAF_ACTIVITY_PROGRESS_PARTIAL_FAILURE', 'WBS_Schedule', activityId,
      clean(previousRecord), {
        Project_ID: projectId,
        Persistence_Stage: stage,
        Attempted_Update: clean(attemptedPatch),
        Persisted_Activity: clean(persistedRecord),
        Persisted_State_Readable: Boolean(persistedReadSucceeded),
        Project_Rollup_Completed: Boolean(rollupCompleted),
        Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
      }, 'Leaf Activity progress update did not complete cleanly; inspect the Activity and Project roll-up before retrying.');
  } catch (auditError) {
    // Preserve the original Activity progress failure.
  }
}


function apiUpdateLeafActivityProgress(projectId, subWbsId, updates) {
  return withWbsExecutionMutationLock_(function () {
    if (!projectId || !subWbsId) throw new Error('Project_ID and Sub_WBS_ID are required.');
    const pid = String(projectId).trim();
    const sid = String(subWbsId).trim();
    const ctx = assertPrivilegedWbsRole_(pid, 'edit');
    const state = getActivityExecutionState_(pid, sid);
    if (!state) throw new Error('Activity not found, archived, or outside the active Project.');
    if (state.mode !== 'LEAF_ACTIVITY') {
      throw new Error(state.mode === 'INVALID_PARENT_CHAIN' ? 'This Activity has Task records with invalid parent references. Reconcile those Tasks before updating Activity progress.' : 'This Activity has active Tasks. Its progress and status are calculated from Tasks and cannot be edited directly.');
    }

    const activity = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', sid);
    const parentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', activity.Parent_Main_WBS_ID);
    assertRecordProjectOwnership_(parentMain, pid, 'Parent Module');
    if (isTruthySheetFlag_(parentMain.Is_Archived)) throw new Error('Restore the parent Module before updating Activity progress.');

    const input = updates || {};
    const patch = {};
    const leafMethod = String(activity.Progress_Measurement_Method || '').trim().toUpperCase();
    if (leafMethod === 'QUANTITY' && Object.prototype.hasOwnProperty.call(input, 'Actual_Progress')) {
      throw new Error('Quantity-based Activity progress is derived from approved quantities and cannot be directly assigned.');
    }
    if (leafMethod === 'MANUAL_PERCENT' && Object.prototype.hasOwnProperty.call(input, 'Actual_Progress')) {
      const manualCorrection = validateProgressMeasurement_(Object.assign({}, activity, { Actual_Progress: input.Actual_Progress }), 'ACTIVITY', {
        requireEvidence: true, notes: input.Remarks
      });
      if (!manualCorrection.valid) throw new Error(manualCorrection.message);
    }
    ['Planned_Progress', 'Actual_Progress'].forEach(function (field) {
      if (input[field] === undefined) return;
      const value = Number(input[field]);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        throw new Error(field + ' must be a number between 0 and 100.');
      }
      patch[field] = value;
    });
    ['Actual_Start_Date', 'Actual_Finish_Date'].forEach(function (field) {
      if (input[field] === undefined) return;
      const value = String(input[field] || '').trim();
      if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error(field + ' must use YYYY-MM-DD format.');
      }
      if (value) {
        const parsed = new Date(value + 'T00:00:00Z');
        if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
          throw new Error(field + ' must be a valid calendar date.');
        }
      }
      patch[field] = value;
    });
    if (input.Status !== undefined) {
      const status = String(input.Status || '').trim();
      if (!status) throw new Error('Status cannot be blank.');
      patch.Status = status;
    }
    if (input.Remarks !== undefined) patch.Remarks = String(input.Remarks || '').trim();
    const allowedKeys = ['Planned_Progress', 'Actual_Progress', 'Actual_Start_Date', 'Actual_Finish_Date', 'Status', 'Remarks'];
    if (!allowedKeys.some(function (key) { return Object.prototype.hasOwnProperty.call(patch, key); })) {
      throw new Error('Provide at least one supported Activity progress field to update.');
    }

    patch.Updated_By = ctx.email;
    patch.Updated_Date = getNowTimestamp_();
    const activityBefore = Object.assign({}, activity);
    delete activityBefore._rowIndex;
    let result = null;
    try {
      result = updateRecordById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', sid, patch);
    } catch (activityWriteError) {
      let persistedActivity = null;
      let persistedReadSucceeded = false;
      try {
        persistedActivity = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', sid);
        persistedReadSucceeded = Boolean(persistedActivity);
      } catch (readError) {
        // Persisted Activity state remains unknown; do not retry or compensate speculatively.
      }
      auditLeafActivityProgressPartialFailure_(ctx, pid, sid, 'ACTIVITY_PROGRESS_WRITE',
        activityBefore, patch, persistedActivity, persistedReadSucceeded, false, activityWriteError);
      throw activityWriteError;
    }

    try {
      writeAuditLog_(ctx, 'UPDATE_LEAF_ACTIVITY_PROGRESS', 'WBS_Schedule', sid,
        result.previous, result.updated, 'Updated executable leaf Activity progress');
    } catch (activityAuditError) {
      auditLeafActivityProgressPartialFailure_(ctx, pid, sid, 'ACTIVITY_PROGRESS_PRIMARY_AUDIT',
        result.previous, patch, result.updated, true, false, activityAuditError);
      throw activityAuditError;
    }

    let rollupSummary;
    try {
      rollupSummary = recalculateProjectProgressEngine_(pid);
    } catch (err) {
      try {
        writeAuditLog_(ctx, 'LEAF_ACTIVITY_PROGRESS_ROLLUP_FAILED', 'WBS_Schedule', sid,
          result.previous, result.updated, 'Activity progress was saved but Project roll-up failed: ' + String(err && err.message || err));
      } catch (auditError) {
        // Preserve the original roll-up failure if the secondary audit write also fails.
      }
      throw err;
    }
    return { success: true, activity: result.updated, rollupSummary: rollupSummary };
  });
}


function apiSaveSubWbs(payload) {
  return withWbsExecutionMutationLock_(function () {
    return apiSaveSubWbsLocked_(payload);
  });
}


function assertManualWbsHierarchyAllocations_(projectId, activityOverride, taskOverride) {
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  const basis = getProjectRollupWeightBasis_(project);
  const method = normalizeProgressMethod_(project && project.Progress_Method);
  const manualWeights = basis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ||
    (basis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && method === 'Manually Approved WBS Weights');
  if (!manualWeights) return;

  const pid = String(projectId || '').trim();
  const modules = (getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).filter(row =>
    String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived));
  const moduleIds = Object.create(null);
  modules.forEach(row => { moduleIds[String(row.Main_WBS_ID || '').trim()] = true; });
  const subs = (getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || []).filter(row =>
    String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived) &&
    moduleIds[String(row.Parent_Main_WBS_ID || '').trim()])
    .map(row => activityOverride && String(row.Sub_WBS_ID || '').trim() === String(activityOverride.id || '').trim()
      ? Object.assign({}, row, { Parent_Main_WBS_ID: String(activityOverride.mainId || '').trim() }) : row);
  const subById = Object.create(null);
  subs.forEach(row => { subById[String(row.Sub_WBS_ID || '').trim()] = row; });
  const tasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(row =>
    String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived))
    .map(row => taskOverride && String(row.Activity_ID || '').trim() === String(taskOverride.id || '').trim()
      ? Object.assign({}, row, { Main_WBS_ID: String(taskOverride.mainId || '').trim(), Sub_WBS_ID: String(taskOverride.subId || '').trim() }) : row);
  const tasksBySub = Object.create(null);
  tasks.forEach(task => {
    const mainId = String(task.Main_WBS_ID || '').trim(), subId = String(task.Sub_WBS_ID || '').trim();
    if (!moduleIds[mainId] || !subId) return;
    const parent = subById[subId];
    if (parent && String(parent.Parent_Main_WBS_ID || '').trim() === mainId) {
      (tasksBySub[subId] = tasksBySub[subId] || []).push(task);
    }
  });
  const validate = function(items, field, label, require100) {
    if (!items.length) return;
    let total = 0;
    items.forEach(item => {
      const raw = item[field], value = Number(raw);
      if (raw === null || raw === undefined || String(raw).trim() === '' ||
          !Number.isFinite(value) || value < 0 || value > 100) {
        throw new Error(label + ': weights must be numeric values between 0 and 100%.');
      }
      total += value;
    });
    if (require100 && Math.abs(total - 100) > 0.01) {
      throw new Error(label + ': manually assigned sibling weights total ' + total.toFixed(2) +
        '%. They must total exactly 100%. No automatic normalization was applied.');
    }
  };
  validate(modules, 'WBS_Weight', 'Module allocation', true);
  modules.forEach(module => {
    const mid = String(module.Main_WBS_ID || '').trim();
    const childActivities = subs.filter(activity => String(activity.Parent_Main_WBS_ID || '').trim() === mid);
    validate(childActivities, 'WBS_Weight', 'Activities under Module ' + mid, false);
    if (childActivities.length) {
      const total = childActivities.reduce((sum, activity) => sum + Number(activity.WBS_Weight), 0);
      if (Math.abs(total - 100) > 0.01) {
        throw new Error('Activities under Module ' + mid + ': manually assigned weights total ' +
          total.toFixed(2) + '%. They must total exactly 100%. No automatic normalization was applied.');
      }
    }
    childActivities.forEach(activity => validate(tasksBySub[String(activity.Sub_WBS_ID || '').trim()] || [],
      'Activity_Weight', 'Tasks under Activity ' + activity.Sub_WBS_ID, true));
  });
}

function assertManualWbsWeightsAfterActivityReparent_(projectId, subWbsId, targetMainId) {
  return assertManualWbsHierarchyAllocations_(projectId, { id: subWbsId, mainId: targetMainId }, null);
}

function assertManualWbsWeightsAfterTaskReparent_(projectId, taskId, targetMainId, targetSubId) {
  return assertManualWbsHierarchyAllocations_(projectId, null, { id: taskId, mainId: targetMainId, subId: targetSubId });
}





function compensateActivityReparentTaskReferences_(ctx, activityId, projectId, taskRows, oldParentId, stage, originalError) {
  const result = { attempted: false, completed: false, changedCount: 0, expectedCount: (taskRows || []).length, error: '' };
  if (!taskRows || !taskRows.length) return result;
  result.attempted = true;
  try {
    result.changedCount = batchUpdateRecordsById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', taskRows.map(task =>
      ({ id: task.Activity_ID, updates: { Main_WBS_ID: oldParentId } })));
    result.completed = result.changedCount === result.expectedCount;
    if (!result.completed) result.error = 'Compensation updated ' + result.changedCount + ' of ' + result.expectedCount + ' child Tasks.';
  } catch (rollbackError) {
    result.error = String(rollbackError && rollbackError.message || rollbackError);
  }
  if (!result.completed) {
    try {
      writeAuditLog_(ctx, 'ACTIVITY_REPARENT_COMPENSATION_FAILED', 'WBS_Schedule', activityId, null, {
        Activity_ID: activityId, Project_ID: projectId, Stage: stage,
        Expected_Task_Count: result.expectedCount, Restored_Task_Count: result.changedCount,
        Compensation_Error: result.error, Original_Error: String(originalError && originalError.message || originalError || '')
      }, 'Child Task Module-reference compensation was incomplete; reconcile Activity and Task parent references.');
    } catch (auditError) { /* Preserve the original reparent failure. */ }
  }
  return result;
}


function auditActivityReparentPartialFailure_(ctx, activityId, projectId, stage, flags, originalError, compensation, persistedParentId) {
  try {
    writeAuditLog_(ctx, 'ACTIVITY_REPARENT_PARTIAL_FAILURE', 'WBS_Schedule', activityId, null, {
      Activity_ID: activityId, Project_ID: projectId, Persistence_Stage: stage,
      Child_Task_Count: Number(flags && flags.childTaskCount) || 0,
      Child_Task_References_Updated: Boolean(flags && flags.childTaskReferencesUpdated),
      Child_Task_Audits_Completed: Boolean(flags && flags.childTaskAuditsCompleted),
      Activity_Save_Completed: Boolean(flags && flags.activitySaveCompleted),
      Activity_Audit_Completed: Boolean(flags && flags.activityAuditCompleted),
      Persisted_Parent_Main_WBS_ID: persistedParentId || '',
      Compensation: compensation || null,
      Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Activity reparent encountered a partial failure; reconcile Activity and child Task parent references before retrying.');
  } catch (auditError) { /* Preserve the original reparent failure. */ }
}


function auditSubWbsSavePartialFailure_(ctx, action, record, stage, flags, previousRecord, originalError) {
  try {
    writeAuditLog_(ctx, 'SUB_WBS_SAVE_PARTIAL_FAILURE', 'WBS_Structure',
      record && record.Sub_WBS_ID, previousRecord || null, {
        Action: action,
        Record_Type: 'Activity',
        Sub_WBS_ID: record && record.Sub_WBS_ID || '',
        Project_ID: record && record.Project_ID || '',
        Persistence_Stage: stage,
        Save_Attempted: Boolean(flags && flags.saveAttempted),
        Save_Completed: Boolean(flags && flags.saveCompleted),
        Save_Audit_Completed: Boolean(flags && flags.saveAuditCompleted),
        Attempted_Record: record || null,
        Error: String(originalError && originalError.message || originalError || 'Unknown error')
      }, 'Activity create/update may be partially persisted; inspect the Activity row and audit history before retrying.');
  } catch (auditError) { /* Preserve the original Activity save failure. */ }
}


function assertActivityExecutionModeAllowsProgressEdit_(submittedPayload, existing, executionState) {
  if (!existing || !executionState || executionState.mode !== 'TASK_BEARING') return true;
  const fields = ['Planned_Progress', 'Actual_Progress', 'Status', 'Actual_Start_Date', 'Actual_Finish_Date', 'Remarks'];
  fields.forEach(function (field) {
    if (!Object.prototype.hasOwnProperty.call(submittedPayload || {}, field)) return;
    const submitted = submittedPayload[field];
    const previous = existing[field];
    const isNumeric = field === 'Planned_Progress' || field === 'Actual_Progress';
    const changed = isNumeric
      ? (Number(submitted) || 0) !== (Number(previous) || 0)
      : String(submitted == null ? '' : submitted).trim() !== String(previous == null ? '' : previous).trim();
    if (changed) throw new Error('This Activity has active Tasks. Its progress, status, actual dates and remarks are calculated/read-only; update the Tasks instead.');
  });
  return true;
}


function apiSaveSubWbsLocked_(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Activity payload is required.');
  const submittedPayload = Object.assign({}, payload);
  const existing = payload.Sub_WBS_ID ? findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', payload.Sub_WBS_ID) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, payload.Project_ID, 'Sub WBS record');
  const ctx = assertPrivilegedWbsRole_(payload.Project_ID, isUpdate ? 'edit' : 'create');
  const weightChanged = isUpdate && Object.prototype.hasOwnProperty.call(submittedPayload, 'WBS_Weight') && Number(existing.WBS_Weight || 0) !== Number(submittedPayload.WBS_Weight || 0);
  const oldParentIdForGovernance = isUpdate ? String(existing.Parent_Main_WBS_ID || '').trim() : '';
  const newParentIdForGovernance = String((isUpdate ? Object.assign({}, existing, payload) : payload).Parent_Main_WBS_ID || '').trim();
  const activityReparented = Boolean(isUpdate && oldParentIdForGovernance !== newParentIdForGovernance);
  const weightApprovalCtx = weightChanged ? assertPermission_('WBS_Schedule', 'approve', payload.Project_ID) : null;
  const reparentApprovalCtx = activityReparented ? assertPermission_('WBS_Schedule', 'approve', payload.Project_ID) : null;
  const executionState = isUpdate ? getActivityExecutionState_(payload.Project_ID, existing.Sub_WBS_ID) : null;
  assertActivityExecutionModeAllowsProgressEdit_(submittedPayload, existing, executionState);
  // Preserve fields not exposed by the current edit form.
  if (isUpdate) payload = Object.assign({}, existing, payload);

  const depthProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', payload.Project_ID);
  if (Number(depthProject && depthProject.WBS_Hierarchy_Depth || 2) < 2) throw new Error('This project is configured for Level 1 WBS only.');
  if (!payload.Project_ID || !payload.Parent_Main_WBS_ID || !String(payload.Task_Name || '').trim()) {
    throw new Error('Project ID, Parent Module ID, and Activity Name are required for an Activity.');
  }
  assertProgressPercentInput_(submittedPayload);
  const parentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Parent_Main_WBS_ID);
  assertRecordProjectOwnership_(parentMain, payload.Project_ID, 'Parent Main WBS');
  if (isTruthySheetFlag_(parentMain.Is_Archived)) throw new Error('Restore the parent Module before saving this Activity.');

  validateScheduleDatePair_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, 'Baseline_Start_Date', 'Baseline_Finish_Date');
  validateScheduleDatePair_(payload.Actual_Start_Date, payload.Actual_Finish_Date, 'Actual_Start_Date', 'Actual_Finish_Date');
  validateNonNegativeScheduleDuration_(payload.Baseline_Duration, 'Baseline_Duration');
  validateNonNegativeScheduleDuration_(payload.Actual_Duration, 'Actual_Duration');
  const hasBaselineDuration = payload.Baseline_Duration !== '' && payload.Baseline_Duration !== undefined && payload.Baseline_Duration !== null;
  const hasActualDuration = payload.Actual_Duration !== '' && payload.Actual_Duration !== undefined && payload.Actual_Duration !== null;
  const baseDur = hasBaselineDuration
    ? Number(payload.Baseline_Duration)
    : calculateDurationDays_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, false);

  const actDur = hasActualDuration
    ? Number(payload.Actual_Duration)
    : calculateDurationDays_(payload.Actual_Start_Date, payload.Actual_Finish_Date, false);

  const activityMeasurementMethod = String(payload.Progress_Measurement_Method || '').trim().toUpperCase();
  if (activityMeasurementMethod) {
    const privilegedCorrection = isPrivilegedProjectRole_(ctx.role) && Boolean(String(payload.Remarks || '').trim());
    if (isUpdate && Object.prototype.hasOwnProperty.call(submittedPayload, 'Actual_Progress') &&
        Number(submittedPayload.Actual_Progress || 0) !== Number(existing.Actual_Progress || 0)) {
      if (activityMeasurementMethod === 'QUANTITY') throw new Error('Quantity-based Activity progress is derived from approved quantities and cannot be directly assigned.');
      if (!privilegedCorrection) throw new Error('Measured Activity progress is applied through an approved Progress Log. A privileged direct correction requires a documented reason.');
    }
    if (isUpdate && Object.prototype.hasOwnProperty.call(submittedPayload, 'Actual_Quantity') &&
        Number(submittedPayload.Actual_Quantity || 0) !== Number(existing.Actual_Quantity || 0) && !privilegedCorrection) {
      throw new Error('Activity actual quantity is applied through an approved Progress Log. A privileged direct correction requires a documented reason.');
    }
    if (!isUpdate && (Number(payload.Actual_Progress || 0) !== 0 || Number(payload.Actual_Quantity || 0) !== 0) && !privilegedCorrection) {
      throw new Error('A new measured Activity starts at zero actual progress and quantity. Submit an evidence-backed Progress Log to record accomplishment.');
    }
  }
  if (executionState && executionState.mode === 'TASK_BEARING') {
    ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'].forEach(function(field) {
      if (!Object.prototype.hasOwnProperty.call(submittedPayload, field)) return;
      if (String(submittedPayload[field] == null ? '' : submittedPayload[field]).trim() !== String(existing[field] == null ? '' : existing[field]).trim()) {
        throw new Error('This Activity has active Tasks. Its execution measurement fields are read-only; configure measurement on the Tasks instead.');
      }
    });
  } else {
    const activityMeasurement = validateProgressMeasurement_(Object.assign({}, payload, {
      Progress_Measurement_Method: activityMeasurementMethod,
      Actual_Quantity: payload.Actual_Quantity === '' || payload.Actual_Quantity === undefined ? 0 : payload.Actual_Quantity,
      Actual_Progress: payload.Actual_Progress === '' || payload.Actual_Progress === undefined ? 0 : payload.Actual_Progress
    }), 'ACTIVITY', { requireEvidence: true, evidenceReference: payload.Evidence_Reference, notes: payload.Remarks });
    if (!activityMeasurement.valid) throw new Error(activityMeasurement.message);
  }

  const subWbsId = isUpdate ? String(payload.Sub_WBS_ID).trim() : generateNextId_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', 'ACT', 3);
  const subWbsCode = String(payload.WBS_Code || subWbsId).trim();
  if (!subWbsCode) throw new Error('Activity Code is required.');
  if ((getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || []).some(function (x) {
    return String(x.Project_ID) === String(payload.Project_ID) &&
      String(x.Parent_Main_WBS_ID) === String(payload.Parent_Main_WBS_ID) &&
      String(x.WBS_Code || x.Sub_WBS_ID || '').trim().toLowerCase() === subWbsCode.toLowerCase() &&
      String(x.Sub_WBS_ID) !== subWbsId && !isTruthySheetFlag_(x.Is_Archived);
  })) throw new Error('Duplicate Activity Code under this Module.');
  const oldParentId = isUpdate ? String(existing.Parent_Main_WBS_ID || '').trim() : '';
  const newParentId = String(payload.Parent_Main_WBS_ID).trim();
  const isReparent = Boolean(isUpdate && oldParentId !== newParentId);
  const childTasks = isReparent ? (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(task =>
    String(task.Sub_WBS_ID || '').trim() === subWbsId) : [];
  if (isReparent) {
    childTasks.forEach(task => {
      if (String(task.Project_ID || '').trim() !== String(payload.Project_ID).trim() ||
          String(task.Main_WBS_ID || '').trim() !== oldParentId) {
        throw new Error('Activity reparent blocked: a child Task has an inconsistent Project or Module reference. Reconcile the orphan before moving this Activity.');
      }
    });
    assertManualWbsWeightsAfterActivityReparent_(payload.Project_ID, subWbsId, newParentId);
  }
  const now = getNowTimestamp_();
  const record = {
    Sub_WBS_ID: subWbsId,
    WBS_Code: subWbsCode, WBS_Level: 2, WBS_Type: 'Sub WBS',
    Sequence: Number(payload.Sequence) || 0, Parent_WBS_ID: String(payload.Parent_Main_WBS_ID).trim(),
    Description: String(payload.Description || payload.Task_Description || '').trim(),
    Created_By: isUpdate ? existing.Created_By : ctx.email, Created_Date: isUpdate ? existing.Created_Date : now,
    Updated_By: ctx.email, Updated_Date: now,
    Project_ID: String(payload.Project_ID).trim(),
    Parent_Main_WBS_ID: String(payload.Parent_Main_WBS_ID).trim(),
    Task_Name: String(payload.Task_Name).trim(),
    Task_Description: String(payload.Task_Description || '').trim(),
    Responsible_Person: String(payload.Responsible_Person || '').trim(),
    WBS_Weight: Number(payload.WBS_Weight) || 0,
    Progress_Measurement_Method: activityMeasurementMethod,
    Target_Quantity: payload.Target_Quantity === '' || payload.Target_Quantity === undefined ? '' : Number(payload.Target_Quantity),
    Actual_Quantity: payload.Actual_Quantity === '' || payload.Actual_Quantity === undefined ? 0 : Number(payload.Actual_Quantity),
    Unit_Of_Measure: String(payload.Unit_Of_Measure || '').trim(),
    Baseline_Start_Date: String(payload.Baseline_Start_Date || '').trim(),
    Baseline_Finish_Date: String(payload.Baseline_Finish_Date || '').trim(),
    Baseline_Duration: baseDur,
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Actual_Finish_Date: String(payload.Actual_Finish_Date || '').trim(),
    Actual_Duration: actDur,
    Predecessor_Activity: String(payload.Predecessor_Activity || '').trim(),
    Dependency_Type: String(payload.Dependency_Type || 'FS').trim(),
    Lag_Or_Lead: Number(payload.Lag_Or_Lead) || 0,
    Planned_Progress: Number(payload.Planned_Progress) || 0,
    Actual_Progress: Number(payload.Actual_Progress) || 0,
    Status: String(payload.Status || 'Not Started').trim(),
    Is_Archived: 'FALSE',
    Remarks: String(payload.Remarks || '').trim()
  };

  if (isReparent && childTasks.length) {
    const flags = { childTaskCount: childTasks.length, childTaskReferencesUpdated: false, childTaskAuditsCompleted: false, activitySaveCompleted: false, activityAuditCompleted: false };
    let stage = 'CHILD_TASK_BATCH_UPDATE';
    try {
      const updates = childTasks.map(task => ({ id: task.Activity_ID, updates: { Main_WBS_ID: newParentId } }));
      const changed = batchUpdateRecordsById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', updates);
      if (changed !== childTasks.length) throw new Error('Activity reparent aborted: only ' + changed + ' of ' + childTasks.length + ' child Task references were updated.');
      flags.childTaskReferencesUpdated = true;
      stage = 'CHILD_TASK_AUDIT';
      childTasks.forEach(task => writeAuditLog_(ctx, 'REPARENT_TASK_WITH_ACTIVITY', 'WBS_Schedule',
        task.Activity_ID, task, Object.assign({}, task, { Main_WBS_ID: newParentId }),
        'Updated Task Module reference with its Activity reparent'));
      flags.childTaskAuditsCompleted = true;
    } catch (reparentError) {
      const compensation = compensateActivityReparentTaskReferences_(ctx, subWbsId, payload.Project_ID, childTasks, oldParentId, stage, reparentError);
      auditActivityReparentPartialFailure_(ctx, subWbsId, payload.Project_ID, stage, flags, reparentError, compensation, oldParentId);
      throw reparentError;
    }
    let activityRes;
    stage = 'ACTIVITY_UPDATE';
    try {
      activityRes = updateRecordById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', record.Sub_WBS_ID, record);
      flags.activitySaveCompleted = true;
      stage = 'ACTIVITY_AUDIT';
      writeAuditLog_(ctx, 'REPARENT_SUB_WBS', 'WBS_Schedule', record.Sub_WBS_ID,
        activityRes.previous, activityRes.updated, 'Reparented Activity');
      flags.activityAuditCompleted = true;
    } catch (activitySaveError) {
      let persistedParentId = '';
      let parentReadSucceeded = false;
      try {
        const persistedActivity = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subWbsId);
        persistedParentId = String(persistedActivity && persistedActivity.Parent_Main_WBS_ID || '').trim();
        parentReadSucceeded = Boolean(persistedActivity);
      } catch (readError) { /* An unreadable state is uncertain; do not compensate speculatively. */ }
      let compensation = { attempted: false, completed: false, expectedCount: childTasks.length, changedCount: 0, error: '' };
      if (parentReadSucceeded && persistedParentId !== newParentId) {
        compensation = compensateActivityReparentTaskReferences_(ctx, subWbsId, payload.Project_ID, childTasks, oldParentId, stage, activitySaveError);
      } else if (!parentReadSucceeded) {
        compensation.error = 'Activity parent state could not be read; child Task references were not changed again.';
      }
      auditActivityReparentPartialFailure_(ctx, subWbsId, payload.Project_ID, stage, flags, activitySaveError, compensation, persistedParentId);
      throw activitySaveError;
    }
  } else {
    const saveAction = isUpdate ? 'UPDATE' : 'CREATE';
    const saveFlags = { saveAttempted: false, saveCompleted: false, saveAuditCompleted: false };
    let saveStage = isUpdate ? 'ACTIVITY_UPDATE' : 'ACTIVITY_INSERT';
    try {
      saveFlags.saveAttempted = true;
      if (isUpdate) {
        const res = updateRecordById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', record.Sub_WBS_ID, record);
        saveFlags.saveCompleted = true;
        saveStage = 'ACTIVITY_AUDIT';
        writeAuditLog_(ctx, 'UPDATE_SUB_WBS', 'WBS_Schedule', record.Sub_WBS_ID, res.previous, res.updated, 'Updated Sub WBS');
      } else {
        insertRecord_(DB_CONFIG.TABS.SUB_WBS, record);
        saveFlags.saveCompleted = true;
        saveStage = 'ACTIVITY_AUDIT';
        writeAuditLog_(ctx, 'CREATE_SUB_WBS', 'WBS_Schedule', record.Sub_WBS_ID, null, record, 'Created Sub WBS');
      }
      saveFlags.saveAuditCompleted = true;
    } catch (saveError) {
      auditSubWbsSavePartialFailure_(ctx, saveAction, record, saveStage, saveFlags, existing, saveError);
      throw saveError;
    }
  }
  const projectPolicy = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', record.Project_ID);
  const projectRollupBasis = getProjectRollupWeightBasis_(projectPolicy);
  const projectProgressMethod = normalizeProgressMethod_(projectPolicy && projectPolicy.Progress_Method);
  const manualWeighting = projectRollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ||
    (projectRollupBasis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && projectProgressMethod === 'Manually Approved WBS Weights');
  let rollSummary = null;
  try {
    if (!(weightChanged && manualWeighting && !activityReparented)) rollSummary = recalculateProjectProgressEngine_(record.Project_ID);
  } catch (rollupError) {
    try {
      writeAuditLog_(ctx, 'SUB_WBS_ROLLUP_FAILED', 'WBS_Schedule', record.Sub_WBS_ID,
        existing || null, record, 'Activity was saved but Project roll-up failed: ' + String(rollupError && rollupError.message || rollupError));
    } catch (auditError) {
      // Preserve the original roll-up failure if the secondary audit write also fails.
    }
    throw rollupError;
  }
  const baselineApprovalCtx = weightChanged ? weightApprovalCtx : reparentApprovalCtx;
  const baselineReason = activityReparented && weightChanged
    ? 'Approved Activity WBS reparent and weight revision'
    : activityReparented ? 'Approved Activity WBS reparent revision' : 'Approved Activity WBS weight change';
  const baselineCapture = (weightChanged && manualWeighting && !activityReparented)
    ? { required: true, success: false, deferredUntilRecalculation: true, uncertain: false,
        reason: 'Manual weighting revision requires approved recalculation' }
    : (weightChanged || activityReparented)
      ? captureApprovedWbsWeightBaselineRevision_(baselineApprovalCtx, record.Project_ID, 'Activity', record.Sub_WBS_ID,
          existing, record, baselineReason)
      : null;
  return { success: true, subWbs: record, rollSummary: rollSummary, reparentedTaskCount: isReparent ? childTasks.length : 0, baselineCapture: baselineCapture };
}


function apiSaveProjectWbsDepth(projectId, depth) {
  // Backward-compatible endpoint retained; the active dashboard uses a fixed two-tier hierarchy.
  assertPrivilegedWbsRole_(projectId, 'edit');
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  if (!project) throw new Error('Project not found.');
  return { success: true, depth: 2, fixed: true };
}


function isActiveDependencyRecord_(dependency) {
  if (!dependency) return false;
  if (dependency.Is_Active === undefined || dependency.Is_Active === '') return true;
  return isTruthySheetFlag_(dependency.Is_Active);
}


function wouldCreateDependencyCycle_(projectId, predecessorId, successorId) {
  const pred = String(predecessorId || '').trim();
  const succ = String(successorId || '').trim();
  if (!pred || !succ) return false;
  if (pred === succ) return true;
  const deps = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (d) {
    return String(d.Project_ID || '').trim() === String(projectId).trim() && isActiveDependencyRecord_(d);
  });
  const next = {};
  deps.forEach(function (d) {
    const from = String(d.Predecessor_ID || '').trim();
    const to = String(d.Successor_ID || '').trim();
    if (!from || !to) return;
    (next[from] = next[from] || []).push(to);
  });
  const stack = [succ];
  const visited = {};
  while (stack.length) {
    const current = stack.pop();
    if (current === pred) return true;
    if (visited[current]) continue;
    visited[current] = true;
    (next[current] || []).forEach(function (n) { stack.push(n); });
  }
  return false;
}


function normalizeTaskDependencyPayload_(inputPayload, existingTask, activeDependencies) {
  const input = inputPayload || {};
  const hasRelationObject = input.Dependency_Relation && typeof input.Dependency_Relation === 'object';
  const source = hasRelationObject ? input.Dependency_Relation : input;
  const explicit = Boolean(hasRelationObject ||
    Object.prototype.hasOwnProperty.call(input, 'Predecessor_ID') ||
    Object.prototype.hasOwnProperty.call(input, 'Dependency_Type') ||
    Object.prototype.hasOwnProperty.call(input, 'Lag_Or_Lead_Days'));
  const active = Array.isArray(activeDependencies) ? activeDependencies : [];
  if (active.length > 1) {
    throw new Error('Dependency reconciliation required: this Task has multiple active Schedule_Dependencies rows. No relation was selected or changed.');
  }
  const legacyPredecessor = String(existingTask && existingTask.Predecessor_ID || '').trim();
  const predecessorId = String(source.Predecessor_ID || '').trim();
  const legacyOnly = Boolean(existingTask && legacyPredecessor && active.length === 0);
  if (legacyOnly && explicit && !predecessorId) {
    throw new Error('Dependency reconciliation required: the legacy Task predecessor has no active Schedule_Dependencies row. Select the intended predecessor explicitly after reviewing the reconciliation warning.');
  }
  if (!explicit) {
    if (active.length === 1) {
      return {
        predecessorId: String(active[0].Predecessor_ID || '').trim(),
        dependencyType: String(active[0].Dependency_Type || 'FS').trim().toUpperCase(),
        lagDays: Number(active[0].Lag_Or_Lead_Days) || 0,
        shouldSync: false,
        explicit: false
      };
    }
    return {
      predecessorId: legacyOnly ? legacyPredecessor : '',
      dependencyType: String(existingTask && existingTask.Dependency_Type || 'FS').trim().toUpperCase(),
      lagDays: Number(existingTask && existingTask.Lag_Or_Lead_Days) || 0,
      shouldSync: false,
      explicit: false
    };
  }
  const dependencyType = String(source.Dependency_Type || 'FS').trim().toUpperCase();
  if (!['FS', 'SS', 'FF', 'SF'].includes(dependencyType)) throw new Error('Dependency_Type must be FS, SS, FF, or SF.');
  const rawLag = source.Lag_Or_Lead_Days === '' || source.Lag_Or_Lead_Days === undefined ? 0 : Number(source.Lag_Or_Lead_Days);
  if (!Number.isSafeInteger(rawLag)) throw new Error('Lag_Or_Lead_Days must be a finite whole calendar-day value (negative values represent lead).');
  return { predecessorId: predecessorId, dependencyType: dependencyType, lagDays: rawLag, shouldSync: true, explicit: true };
}


function apiSaveActivity(payload) {
  return withWbsExecutionMutationLock_(function () {
    return apiSaveActivityLocked_(payload);
  });
}


function auditActivitySavePartialFailure_(ctx, activityId, projectId, stage, flags, error, previousRecord, attemptedRecord, persistedActivity, activityReadSucceeded, dependencySnapshot, dependencyReadSucceeded) {
  // A Sheets write sequence is not transactional. Preserve a reconciliation breadcrumb
  // when the Task row, dependency synchronization, or roll-up fails partway through.
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'ACTIVITY_SAVE_PARTIAL_FAILURE', 'WBS_Schedule', activityId,
      previousRecord || null, {
        Activity_ID: activityId,
        Project_ID: projectId,
        Persistence_Stage: stage,
        Activity_Save_Attempted: Boolean(flags && flags.activitySaveAttempted),
        Activity_Save_Completed: Boolean(flags && flags.activitySaveCompleted),
        Activity_Primary_Audit_Completed: Boolean(flags && flags.activityPrimaryAuditCompleted),
        Dependency_Sync_Started: Boolean(flags && flags.dependencySyncStarted),
        Dependency_Sync_Completed: Boolean(flags && flags.dependencySyncCompleted),
        Dependency_Sync_Journal_Started: Boolean(flags && flags.dependencySyncJournalStarted),
        Dependency_Sync_Journal_Completed: Boolean(flags && flags.dependencySyncJournalCompleted),
        Rollup_Completed: Boolean(flags && flags.rollupCompleted),
        Execution_Mode_Transition_Audit_Started: Boolean(flags && flags.executionModeTransitionAuditStarted),
        Execution_Mode_Transition_Audit_Completed: Boolean(flags && flags.executionModeTransitionAuditCompleted),
        Persisted_Activity_Readable: Boolean(activityReadSucceeded),
        Persisted_Activity: clean(persistedActivity),
        Related_Dependencies_Readable: Boolean(dependencyReadSucceeded),
        Related_Dependencies: (dependencySnapshot || []).map(clean),
        Attempted_Record: attemptedRecord || null,
        Error: String(error && error.message || error || 'Unknown error')
      }, 'Partial Task save/dependency/roll-up failure; inspect Task and dependency records before retrying');
  } catch (auditError) {
    // Never mask the original persistence error with a secondary audit failure.
  }
}


function apiSaveActivityLocked_(payload) {
  const inputPayload = Object.assign({}, payload || {});
  const existing = inputPayload.Activity_ID ? findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', inputPayload.Activity_ID) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, inputPayload.Project_ID, 'Activity record');
  const ctx = assertScheduleActivityPermission_(inputPayload.Project_ID, isUpdate ? 'edit' : 'create', existing);
  const weightChanged = isUpdate && Object.prototype.hasOwnProperty.call(inputPayload, 'Activity_Weight') && Number(existing.Activity_Weight || 0) !== Number(inputPayload.Activity_Weight || 0);
  const weightApprovalCtx = weightChanged ? assertPermission_('WBS_Schedule', 'approve', inputPayload.Project_ID) : null;
  // Preserve fields not exposed by the current edit form; relation data is normalized separately.
  payload = isUpdate ? Object.assign({}, existing, inputPayload) : inputPayload;
  if (isUpdate && String(existing.Project_ID || '').trim() !== String(payload.Project_ID || '').trim()) {
    throw new Error('Cross-Project Task migration is not supported.');
  }
  if (isUpdate && isTruthySheetFlag_(existing.Is_Archived)) {
    throw new Error('Archived Tasks must be restored before they can be edited.');
  }

  const affectedExecutionSubIds = Array.from(new Set([
    isUpdate ? String(existing.Sub_WBS_ID || '').trim() : '',
    String(payload.Sub_WBS_ID || '').trim()
  ].filter(Boolean)));
  const beforeExecutionStates = {};
  affectedExecutionSubIds.forEach(function (subId) {
    beforeExecutionStates[subId] = getActivityExecutionState_(payload.Project_ID, subId);
  });

  if (!payload.Project_ID || !String(payload.Activity_Name || '').trim()) {
    throw new Error('Project ID and Activity Name are required.');
  }
  assertProgressPercentInput_(inputPayload);
  let activityMain = null;
  let activitySub = null;
  if (payload.Main_WBS_ID) {
    activityMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID);
    assertRecordProjectOwnership_(activityMain, payload.Project_ID, 'Activity Main WBS');
  }
  if (payload.Sub_WBS_ID) {
    activitySub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', payload.Sub_WBS_ID);
    assertRecordProjectOwnership_(activitySub, payload.Project_ID, 'Activity Sub WBS');
    if (payload.Main_WBS_ID && String(activitySub.Parent_Main_WBS_ID || '') !== String(payload.Main_WBS_ID)) throw new Error('Selected Activity does not belong to the selected Module.');
    if (!payload.Main_WBS_ID) payload.Main_WBS_ID = String(activitySub.Parent_Main_WBS_ID || '');
  }
  // Every Task must be nested beneath an active Activity; the Module reference
  // is retained for compatibility and must match that Activity's parent.
  if (!payload.Sub_WBS_ID) throw new Error('Select a parent Activity for this Task. Direct Module-to-Task assignment is not permitted.');
  const activeParentSub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', payload.Sub_WBS_ID);
  assertRecordProjectOwnership_(activeParentSub, payload.Project_ID, 'Task parent Activity');
  if (isTruthySheetFlag_(activeParentSub.Is_Archived)) throw new Error('Tasks cannot be created or moved under an archived Activity.');
  const activityParentModuleId = String(activeParentSub.Parent_Main_WBS_ID || '').trim();
  if (!activityParentModuleId) throw new Error('The selected Activity has no valid parent Module.');
  if (payload.Main_WBS_ID && String(payload.Main_WBS_ID).trim() !== activityParentModuleId) {
    throw new Error('Selected Activity does not belong to the selected Module.');
  }
  payload.Main_WBS_ID = activityParentModuleId;
  const activeParentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID);
  assertRecordProjectOwnership_(activeParentMain, payload.Project_ID, 'Task parent Module');
  if (isTruthySheetFlag_(activeParentMain.Is_Archived)) throw new Error('Tasks cannot be created or moved under an archived Module.');
  const taskReparented = Boolean(isUpdate && (
    String(existing.Main_WBS_ID || '').trim() !== String(payload.Main_WBS_ID || '').trim() ||
    String(existing.Sub_WBS_ID || '').trim() !== String(payload.Sub_WBS_ID || '').trim()
  ));
  const reparentApprovalCtx = taskReparented
    ? assertPermission_('WBS_Schedule', 'approve', payload.Project_ID)
    : null;
  if (taskReparented) {
    assertManualWbsWeightsAfterTaskReparent_(payload.Project_ID, existing.Activity_ID,
      payload.Main_WBS_ID, payload.Sub_WBS_ID);
  }
  const allDependencyRowsForReview = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
  if (isUpdate) {
    const projectTasksForReview = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).filter(function (task) {
      return String(task.Project_ID || '').trim() === String(payload.Project_ID || '').trim() && !isTruthySheetFlag_(task.Is_Archived);
    });
    const dependencyReview = buildScheduleDependencyProjection_(payload.Project_ID, projectTasksForReview, allDependencyRowsForReview);
    const dependencyStatus = dependencyReview.statusBySuccessor[String(existing.Activity_ID)] || 'OK';
    if (dependencyReview.conflictBySuccessor[String(existing.Activity_ID)]) {
      throw new Error('Dependency reconciliation required (' + dependencyStatus + '): inspect the read-only Schedule_Dependencies findings before editing this Task.');
    }
  }
  const currentActivityDependencies = allDependencyRowsForReview.filter(function (d) {
    return String(d.Project_ID || '').trim() === String(payload.Project_ID).trim() &&
      String(d.Successor_ID || '').trim() === String(isUpdate ? existing.Activity_ID : '').trim() && isActiveDependencyRecord_(d);
  });
  const dependencyRelation = normalizeTaskDependencyPayload_(inputPayload, existing, currentActivityDependencies);
  const dependencyMutationRequested = Boolean(dependencyRelation.shouldSync &&
    (currentActivityDependencies.length > 0 || dependencyRelation.predecessorId));
  payload.Predecessor_ID = dependencyRelation.predecessorId;
  payload.Dependency_Type = dependencyRelation.dependencyType;
  payload.Lag_Or_Lead_Days = dependencyRelation.lagDays;
  if (dependencyMutationRequested) {
    assertPermission_('Dependencies', isUpdate ? 'edit' : 'create', payload.Project_ID);
  }
  if (dependencyRelation.predecessorId) {
    const predecessorId = dependencyRelation.predecessorId;
    const predecessorRecord = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', predecessorId);
    assertRecordProjectOwnership_(predecessorRecord, payload.Project_ID, 'Predecessor activity');
    if (isTruthySheetFlag_(predecessorRecord.Is_Archived)) throw new Error('Archived Tasks cannot be selected as predecessors.');
    const successorIdForCycle = isUpdate ? String(existing.Activity_ID) : 'PENDING_NEW_ACTIVITY';
    if (isUpdate && wouldCreateDependencyCycle_(payload.Project_ID, predecessorId, successorIdForCycle)) throw new Error('This dependency would create a circular schedule relationship.');
    if (isUpdate && predecessorId === String(existing.Activity_ID)) throw new Error('A Task cannot be its own predecessor.');
  }

  validateScheduleDatePair_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, 'Baseline_Start_Date', 'Baseline_Finish_Date');
  validateScheduleDatePair_(payload.Forecast_Start_Date, payload.Forecast_Finish_Date, 'Forecast_Start_Date', 'Forecast_Finish_Date');
  validateScheduleDatePair_(payload.Actual_Start_Date, payload.Actual_Finish_Date, 'Actual_Start_Date', 'Actual_Finish_Date');
  validateNonNegativeScheduleDuration_(payload.Baseline_Duration, 'Baseline_Duration');
  const hasBaselineDuration = payload.Baseline_Duration !== '' && payload.Baseline_Duration !== undefined && payload.Baseline_Duration !== null;
  const baseDur = hasBaselineDuration
    ? Number(payload.Baseline_Duration)
    : calculateDurationDays_(payload.Baseline_Start_Date, payload.Baseline_Finish_Date, false);

  const taskMeasurementMethod = String(payload.Progress_Measurement_Method || '').trim().toUpperCase();
  if (taskMeasurementMethod) {
    const privilegedCorrection = isPrivilegedProjectRole_(ctx.role) && Boolean(String(payload.Remarks || '').trim());
    if (isUpdate && Object.prototype.hasOwnProperty.call(inputPayload, 'Actual_Progress') &&
        Number(inputPayload.Actual_Progress || 0) !== Number(existing.Actual_Progress || 0)) {
      if (taskMeasurementMethod === 'QUANTITY' || taskMeasurementMethod === 'MILESTONE_BINARY') {
        throw new Error('Quantity and binary milestone progress are derived/approval-controlled and cannot be directly assigned.');
      }
      if (!privilegedCorrection) throw new Error('Measured Task progress is applied through an approved Progress Log. A privileged direct correction requires a documented reason.');
    }
    if (isUpdate && Object.prototype.hasOwnProperty.call(inputPayload, 'Actual_Quantity') &&
        Number(inputPayload.Actual_Quantity || 0) !== Number(existing.Actual_Quantity || 0) && !privilegedCorrection) {
      throw new Error('Task actual quantity is applied through an approved Progress Log. A privileged direct correction requires a documented reason.');
    }
    if (!isUpdate && (Number(payload.Actual_Progress || 0) !== 0 || Number(payload.Actual_Quantity || 0) !== 0) && !privilegedCorrection) {
      throw new Error('A new measured Task starts at zero actual progress and quantity. Submit an evidence-backed Progress Log to record accomplishment.');
    }
  }
  const taskMeasurement = validateProgressMeasurement_(Object.assign({}, payload, {
    Progress_Measurement_Method: taskMeasurementMethod,
    Actual_Quantity: payload.Actual_Quantity === '' || payload.Actual_Quantity === undefined ? 0 : payload.Actual_Quantity,
    Actual_Progress: payload.Actual_Progress === '' || payload.Actual_Progress === undefined ? 0 : payload.Actual_Progress
  }), 'TASK', {
    requireEvidence: true,
    evidenceReference: payload.Evidence_Reference,
    notes: payload.Remarks,
    evidenceApproved: taskMeasurementMethod === 'MILESTONE_BINARY' && Number(payload.Actual_Progress) === 100 && isUpdate && hasApprovedProgressEvidenceForTask_(existing)
  });
  if (!taskMeasurement.valid) throw new Error(taskMeasurement.message);

  const refFinish = payload.Actual_Finish_Date || payload.Forecast_Finish_Date || '';
  const varianceDays = calculateScheduleVarianceDays_(payload.Baseline_Finish_Date, refFinish);

  const actId = isUpdate
    ? String(payload.Activity_ID).trim()
    : generateNextId_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', 'TSK', 4);

  const record = {
    Activity_ID: actId,
    Project_ID: String(payload.Project_ID).trim(),
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Sub_WBS_ID: String(payload.Sub_WBS_ID || '').trim(),
    Predecessor_ID: String(payload.Predecessor_ID || '').trim(),
    Dependency_Type: String(payload.Dependency_Type || 'FS').trim(),
    Lag_Or_Lead_Days: Number(payload.Lag_Or_Lead_Days) || 0,
    Created_By_Email: isUpdate ? String(existing.Created_By_Email || ctx.email).trim().toLowerCase() : String(ctx.email || '').trim().toLowerCase(),
    Updated_By_Email: String(ctx.email || '').trim().toLowerCase(),
    Activity_Name: String(payload.Activity_Name).trim(),
    Responsible_Person: String(payload.Responsible_Person || '').trim(),
    Activity_Weight: Number(payload.Activity_Weight) || 0,
    Target_Quantity: Number(payload.Target_Quantity) || 0,
    Actual_Quantity: Number(payload.Actual_Quantity) || 0,
    Unit_Of_Measure: String(payload.Unit_Of_Measure || '').trim(),
    Progress_Measurement_Method: taskMeasurementMethod,
    Baseline_Start_Date: String(payload.Baseline_Start_Date || '').trim(),
    Baseline_Finish_Date: String(payload.Baseline_Finish_Date || '').trim(),
    Baseline_Duration: baseDur,
    Forecast_Start_Date: String(payload.Forecast_Start_Date || '').trim(),
    Forecast_Finish_Date: String(payload.Forecast_Finish_Date || '').trim(),
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Actual_Finish_Date: String(payload.Actual_Finish_Date || '').trim(),
    Planned_Progress: Number(payload.Planned_Progress) || 0,
    Actual_Progress: Number(payload.Actual_Progress) || 0,
    Schedule_Variance_Days: varianceDays,
    Is_Critical: payload.Is_Critical ? 'TRUE' : 'FALSE',
    Status: String(payload.Status || 'Not Started').trim(),
    Remarks: String(payload.Remarks || '').trim()
  };

  const failureFlags = {
    activitySaveAttempted: false,
    activitySaveCompleted: false,
    activityPrimaryAuditCompleted: false,
    dependencySyncStarted: false,
    dependencySyncCompleted: false,
    dependencySyncJournalStarted: false,
    dependencySyncJournalCompleted: false,
    rollupCompleted: false,
    executionModeTransitionAuditStarted: false,
    executionModeTransitionAuditCompleted: false
  };
  let persistenceStage = 'ACTIVITY_PERSISTENCE';
  try {
    if (dependencyMutationRequested) {
      persistenceStage = 'DEPENDENCY_SYNC_JOURNAL_START';
      writeAuditLog_(ctx, 'TASK_DEPENDENCY_SYNC_STARTED', 'Dependencies', actId,
        { Active_Dependencies: currentActivityDependencies, Legacy_Predecessor_ID: existing && existing.Predecessor_ID || '' },
        { Requested_Relation: { Predecessor_ID: dependencyRelation.predecessorId,
          Dependency_Type: dependencyRelation.dependencyType, Lag_Or_Lead_Days: dependencyRelation.lagDays }, Stage: 'STARTED' },
        'Task dependency synchronization journal started before primary Task mutation');
      failureFlags.dependencySyncJournalStarted = true;
    }
    persistenceStage = 'ACTIVITY_PERSISTENCE';
    if (isUpdate) {
      failureFlags.activitySaveAttempted = true;
      const res = updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, record);
      failureFlags.activitySaveCompleted = true;
      persistenceStage = 'ACTIVITY_PRIMARY_AUDIT';
      writeAuditLog_(ctx, 'UPDATE_ACTIVITY', 'WBS_Schedule', actId, res.previous, res.updated, 'Updated schedule activity');
      failureFlags.activityPrimaryAuditCompleted = true;
    } else {
      failureFlags.activitySaveAttempted = true;
      insertRecord_(DB_CONFIG.TABS.ACTIVITIES, record);
      failureFlags.activitySaveCompleted = true;
      persistenceStage = 'ACTIVITY_PRIMARY_AUDIT';
      writeAuditLog_(ctx, 'CREATE_ACTIVITY', 'WBS_Schedule', actId, null, record, 'Created schedule activity');
      failureFlags.activityPrimaryAuditCompleted = true;
    }
  
    // Schedule_Dependencies is authoritative. Task.Predecessor_ID is a compatibility mirror.
    persistenceStage = 'DEPENDENCY_SYNCHRONIZATION';
    if (dependencyMutationRequested) {
      failureFlags.dependencySyncStarted = true;
      const dependencyRows = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (d) {
        return String(d.Project_ID || '').trim() === record.Project_ID && String(d.Successor_ID || '').trim() === actId && isActiveDependencyRecord_(d);
      });
      const signature = function (rows) {
        return (rows || []).map(function (d) {
          return [d.Dependency_ID, d.Predecessor_ID, d.Successor_ID, d.Dependency_Type, d.Lag_Or_Lead_Days].map(function (v) { return String(v || '').trim(); }).join('|');
        }).sort().join('\\n');
      };
      if (signature(dependencyRows) !== signature(currentActivityDependencies)) {
        throw new Error('Dependency relation changed during Task save preflight. The Task row may have been saved, but no dependency relation was changed; inspect the journal and reconcile before retrying.');
      }
      const selectedPredecessor = dependencyRelation.predecessorId;
      const dependencyType = dependencyRelation.dependencyType;
      const lagDays = dependencyRelation.lagDays;
      const sameDependency = selectedPredecessor ? dependencyRows.find(function (d) { return String(d.Predecessor_ID || '').trim() === selectedPredecessor; }) : null;
      dependencyRows.forEach(function (d) {
        if (!selectedPredecessor || String(d.Predecessor_ID || '').trim() !== selectedPredecessor) {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', d.Dependency_ID, { Is_Active: 'FALSE', Updated_By: ctx.email, Updated_At: getNowTimestamp_() });
        }
      });
      if (selectedPredecessor) {
        if (sameDependency) {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', sameDependency.Dependency_ID, { Dependency_Type: dependencyType, Lag_Or_Lead_Days: lagDays, Is_Active: 'TRUE', Updated_By: ctx.email, Updated_At: getNowTimestamp_() });
        } else {
          const depId = generateNextId_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', 'DEP', 4);
          insertRecord_(DB_CONFIG.TABS.DEPENDENCIES, {
            Dependency_ID: depId, Project_ID: record.Project_ID,
            Predecessor_ID: selectedPredecessor, Successor_ID: actId,
            Dependency_Type: dependencyType, Lag_Or_Lead_Days: lagDays,
            Is_Active: 'TRUE', Created_By: ctx.email, Created_At: getNowTimestamp_(),
            Updated_By: ctx.email, Updated_At: getNowTimestamp_(), Remarks: 'Linked via WBS & Schedule'
          });
        }
      }
      const resultingDependencies = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (d) {
        return String(d.Project_ID || '').trim() === record.Project_ID && String(d.Successor_ID || '').trim() === actId && isActiveDependencyRecord_(d);
      });
      writeAuditLog_(ctx, 'TASK_DEPENDENCY_SYNC_COMPLETED', 'Dependencies', actId,
        { Stage: 'STARTED', Active_Dependencies: currentActivityDependencies },
        { Stage: 'COMPLETED', Active_Dependencies: resultingDependencies },
        'Task dependency synchronization completed');
      failureFlags.dependencySyncJournalCompleted = true;
    }
    failureFlags.dependencySyncCompleted = true;
    persistenceStage = 'PROJECT_ROLLUP';
    const projectPolicy = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', record.Project_ID);
    const projectRollupBasis = getProjectRollupWeightBasis_(projectPolicy);
    const projectProgressMethod = normalizeProgressMethod_(projectPolicy && projectPolicy.Progress_Method);
    const manualWeighting = projectRollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ||
      (projectRollupBasis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && projectProgressMethod === 'Manually Approved WBS Weights');
    let rollSummary = null;
    if (!(weightChanged && manualWeighting && !taskReparented)) {
      rollSummary = recalculateProjectProgressEngine_(record.Project_ID);
      failureFlags.rollupCompleted = true;
    }
    persistenceStage = 'EXECUTION_MODE_TRANSITION_AUDIT';
    failureFlags.executionModeTransitionAuditStarted = true;
    affectedExecutionSubIds.forEach(function (subId) {
      const afterState = getActivityExecutionState_(record.Project_ID, subId);
      auditActivityExecutionModeTransition_(ctx, subId, beforeExecutionStates[subId], afterState,
        'Task create/update/reparent changed the Activity execution mode');
    });
    failureFlags.executionModeTransitionAuditCompleted = true;
    const baselineApprovalCtx = weightChanged ? weightApprovalCtx : reparentApprovalCtx;
    const baselineReason = taskReparented && weightChanged
      ? 'Approved Task WBS reparent and Activity_Weight revision'
      : taskReparented ? 'Approved Task WBS reparent revision' : 'Approved Task Activity_Weight change';
    const baselineCapture = (weightChanged && manualWeighting && !taskReparented)
      ? { required: true, success: false, deferredUntilRecalculation: true, uncertain: false,
          reason: 'Manual weighting revision requires approved recalculation' }
      : (weightChanged || taskReparented)
        ? captureApprovedWbsWeightBaselineRevision_(baselineApprovalCtx, record.Project_ID, 'Task', record.Activity_ID,
            existing, record, baselineReason)
        : null;
    return { success: true, activity: record, rollSummary: rollSummary, baselineCapture: baselineCapture };
  } catch (saveError) {
    let persistedActivity = null;
    let activityReadSucceeded = false;
    let dependencySnapshot = [];
    let dependencyReadSucceeded = false;
    try {
      persistedActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId);
      activityReadSucceeded = Boolean(persistedActivity);
    } catch (readError) {
      // Preserve unknown Task row state; never retry or compensate speculatively.
    }
    try {
      dependencySnapshot = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (dependency) {
        return String(dependency.Project_ID || '').trim() === record.Project_ID &&
          String(dependency.Successor_ID || '').trim() === actId;
      });
      dependencyReadSucceeded = true;
    } catch (readError) {
      // Preserve unknown dependency state for controlled reconciliation.
    }
    auditActivitySavePartialFailure_(ctx, actId, record.Project_ID, persistenceStage,
      failureFlags, saveError, isUpdate ? existing : null, record,
      persistedActivity, activityReadSucceeded, dependencySnapshot, dependencyReadSucceeded);
    throw saveError;
  }
}


function buildScheduleDependencyProjection_(projectId, activities, dependencies) {
  const pid = String(projectId || '').trim();
  const tasks = (activities || []).filter(function(task) {
    return String(task.Project_ID || '').trim() === pid && !isTruthySheetFlag_(task.Is_Archived);
  });
  const taskById = Object.create(null);
  tasks.forEach(function(task) {
    const id = String(task.Activity_ID || '').trim();
    if (id) taskById[id] = task;
  });

  const bySuccessor = Object.create(null);
  const graph = Object.create(null);
  const diagnostics = [];
  (dependencies || []).filter(isActiveDependencyRecord_).forEach(function(dependency) {
    const dependencyProjectId = String(dependency.Project_ID || '').trim();
    const predecessorId = String(dependency.Predecessor_ID || '').trim();
    const successorId = String(dependency.Successor_ID || '').trim();
    const dependencyId = String(dependency.Dependency_ID || '');
    const predecessorInProject = Boolean(taskById[predecessorId]);
    const successorInProject = Boolean(taskById[successorId]);

    if (dependencyProjectId !== pid) {
      if (predecessorInProject || successorInProject) {
        diagnostics.push({ code: 'DEPENDENCY_PROJECT_MISMATCH', dependencyId: dependencyId,
          dependencyProjectId: dependencyProjectId, predecessorId: predecessorId, successorId: successorId });
      }
      return;
    }
    if (!successorId || !successorInProject) {
      diagnostics.push({ code: 'MISSING_OR_ARCHIVED_SUCCESSOR', successorId: successorId,
        predecessorId: predecessorId, dependencyId: dependencyId });
      return;
    }
    if (!bySuccessor[successorId]) bySuccessor[successorId] = [];
    bySuccessor[successorId].push(dependency);
  });

  const relationBySuccessor = Object.create(null);
  const statusBySuccessor = Object.create(null);
  const reasonBySuccessor = Object.create(null);
  const conflictBySuccessor = Object.create(null);
  const validEdges = [];

  tasks.forEach(function(task) {
    const taskId = String(task.Activity_ID || '').trim();
    const legacyPredecessorId = String(task.Predecessor_ID || '').trim();
    const legacyTypeRaw = String(task.Dependency_Type || '').trim().toUpperCase();
    const legacyType = legacyTypeRaw || 'FS';
    const legacyLagRaw = task.Lag_Or_Lead_Days;
    const legacyLag = legacyLagRaw === '' || legacyLagRaw == null ? 0 : Number(legacyLagRaw);
    const edges = bySuccessor[taskId] || [];
    let status = 'OK', reason = '', conflict = false;

    if (edges.length > 1) {
      const predecessorIds = edges.map(function(edge) { return String(edge.Predecessor_ID || '').trim(); });
      const allSamePredecessor = predecessorIds.every(function(id) { return id === predecessorIds[0]; });
      status = allSamePredecessor ? 'DUPLICATE_ACTIVE_EDGE' : 'MULTIPLE_ACTIVE_RELATIONS';
      reason = allSamePredecessor
        ? 'Duplicate active Schedule_Dependencies rows target this Task. No duplicate was selected or repaired.'
        : 'More than one active predecessor relation targets this Task. The single-predecessor Task form cannot represent this state.';
      conflict = true;
      diagnostics.push({ code: status, taskId: taskId, legacyPredecessorId: legacyPredecessorId,
        predecessorIds: predecessorIds, dependencyIds: edges.map(function(edge) { return String(edge.Dependency_ID || ''); }) });
    } else if (edges.length === 1) {
      const edge = edges[0];
      const predecessorId = String(edge.Predecessor_ID || '').trim();
      const predecessor = taskById[predecessorId];
      const type = String(edge.Dependency_Type || 'FS').trim().toUpperCase();
      const lagRaw = edge.Lag_Or_Lead_Days;
      const lag = lagRaw === '' || lagRaw == null ? 0 : Number(lagRaw);
      let invalidReason = '';
      if (!predecessor) invalidReason = 'The active predecessor is missing, archived, or outside this Project.';
      else if (predecessorId === taskId) invalidReason = 'A Task cannot depend on itself.';
      else if (!['FS', 'SS', 'FF', 'SF'].includes(type)) invalidReason = 'The active dependency type is unsupported.';
      else if (!Number.isSafeInteger(lag)) invalidReason = 'Lag_Or_Lead_Days must be a finite whole calendar-day value.';
      if (invalidReason) {
        status = 'INVALID_ACTIVE_RELATION'; reason = invalidReason; conflict = true;
        diagnostics.push({ code: status, taskId: taskId, predecessorId: predecessorId,
          dependencyId: String(edge.Dependency_ID || ''), reason: reason });
      } else {
        relationBySuccessor[taskId] = edge;
        validEdges.push({ predecessorId: predecessorId, successorId: taskId });
        if (legacyPredecessorId !== predecessorId || legacyType !== type ||
            !Number.isFinite(legacyLag) || legacyLag !== lag) {
          status = 'TASK_MIRROR_MISMATCH';
          reason = 'Schedule_Dependencies is authoritative; the legacy Task mirror differs and can be synchronized on an explicit Task save.';
          conflict = false;
          diagnostics.push({ code: status, taskId: taskId, legacyPredecessorId: legacyPredecessorId,
            normalizedPredecessorId: predecessorId, legacyDependencyType: legacyTypeRaw,
            normalizedDependencyType: type, legacyLagOrLeadDays: legacyLagRaw,
            normalizedLagOrLeadDays: lag, dependencyId: String(edge.Dependency_ID || '') });
        }
      }
    } else {
      const mirrorHasData = Boolean(legacyPredecessorId) || legacyType !== 'FS' ||
        (Number.isFinite(legacyLag) && legacyLag !== 0);
      if (mirrorHasData) {
        status = 'LEGACY_MIRROR_ONLY';
        reason = 'Task predecessor fields are populated but no active Schedule_Dependencies relation exists. Choose the intended predecessor explicitly before saving.';
        conflict = false;
        diagnostics.push({ code: status, taskId: taskId, legacyPredecessorId: legacyPredecessorId,
          legacyDependencyType: legacyTypeRaw, legacyLagOrLeadDays: legacyLagRaw });
      }
    }
    statusBySuccessor[taskId] = status;
    reasonBySuccessor[taskId] = reason;
    conflictBySuccessor[taskId] = conflict;
  });

  validEdges.forEach(function(edge) {
    if (!graph[edge.predecessorId]) graph[edge.predecessorId] = [];
    graph[edge.predecessorId].push(edge.successorId);
  });
  const visiting = Object.create(null), visited = Object.create(null), stack = [], cycleIds = Object.create(null);
  function visit(node) {
    if (visiting[node]) {
      const startIndex = stack.indexOf(node);
      (startIndex >= 0 ? stack.slice(startIndex) : [node]).forEach(function(id) { cycleIds[id] = true; });
      cycleIds[node] = true;
      return;
    }
    if (visited[node]) return;
    visiting[node] = true; stack.push(node);
    (graph[node] || []).forEach(visit);
    stack.pop(); visiting[node] = false; visited[node] = true;
  }
  Object.keys(graph).forEach(visit);
  const cycleTaskIds = Object.keys(cycleIds);
  if (cycleTaskIds.length) {
    cycleTaskIds.forEach(function(taskId) {
      statusBySuccessor[taskId] = 'CYCLE_DETECTED';
      reasonBySuccessor[taskId] = 'Active Schedule_Dependencies edges form a directed cycle involving this Task.';
      conflictBySuccessor[taskId] = true;
    });
    diagnostics.push({ code: 'CYCLE_DETECTED', taskIds: cycleTaskIds });
  }

  return {
    relationBySuccessor: relationBySuccessor,
    statusBySuccessor: statusBySuccessor,
    reasonBySuccessor: reasonBySuccessor,
    conflictBySuccessor: conflictBySuccessor,
    diagnostics: diagnostics,
    issueCount: diagnostics.length,
    conflictCount: Object.keys(conflictBySuccessor).filter(function(id) { return conflictBySuccessor[id]; }).length,
    cycleTaskIds: cycleTaskIds,
    readOnly: true
  };
}


function apiGetProjectWbsAndSchedule(projectId) {
  const ctx = assertPermission_('WBS_Schedule', 'view', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found: ' + pid);
  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const activities = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const allDependencyRows = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
  const dependencies = allDependencyRows.filter(r => String(r.Project_ID || '').trim() === pid && isActiveDependencyRecord_(r));
  const dependencyProjection = buildScheduleDependencyProjection_(pid, activities, allDependencyRows);
  const taskValidation = validateTaskParentChain_(pid, mainWbs, subWbs, activities);
  const progressProjection = buildProjectWbsProgressProjection_(project, mainWbs, subWbs, activities);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(project, mainWbs, subWbs, activities, progressProjection);
  const rollupBasis = progressProjection.rollupWeightBasis;
  const effectiveWeightMethod = rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL ? 'Approved Activity Weights'
    : (rollupBasis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ? 'Manually Approved WBS Weights' : normalizeProgressMethod_(project.Progress_Method));
  const orphanReasonById = Object.create(null);
  progressProjection.orphanTasks.forEach(function (item) {
    orphanReasonById[String(item.activityId || '').trim()] = String(item.reason || 'INVALID_PARENT_CHAIN');
  });

  const effectiveMainWbs = taskValidation.activeMainRows.map(function (row) {
    const id = String(row.Main_WBS_ID || '').trim();
    return Object.assign({}, row, {
      Effective_Weight_Basis: getProjectRollupWeight_(row, false, rollupBasis, normalizeProgressMethod_(project.Progress_Method)),
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available && progressSummary.modules[id] ? progressSummary.modules[id].actual : null,
      Effective_Planned_Progress: progressSummary.available && progressSummary.modules[id] ? progressSummary.modules[id].planned : null,
      Assigned_Project_Weight: Number(progressProjection.mainWeightById[id] || 0)
    });
  });
  const effectiveSubWbs = taskValidation.activeSubRows.map(function (row) {
    const id = String(row.Sub_WBS_ID || '').trim();
    return Object.assign({}, row, {
      Effective_Weight_Basis: getProjectRollupWeight_(row, false, rollupBasis, normalizeProgressMethod_(project.Progress_Method)),
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available && progressSummary.activities[id] ? progressSummary.activities[id].actual : null,
      Effective_Planned_Progress: progressSummary.available && progressSummary.activities[id] ? progressSummary.activities[id].planned : null,
      Assigned_Project_Weight: Number(progressProjection.subWeightById[id] || 0)
    });
  });
  const effectiveActivities = activities.map(function (row) {
    const id = String(row.Activity_ID || '').trim();
    const isOrphan = Object.prototype.hasOwnProperty.call(orphanReasonById, id);
    const relation = dependencyProjection.relationBySuccessor[id] || null;
    return Object.assign({}, row, {
      Effective_Weight_Basis: getProjectRollupWeight_(row, true, rollupBasis, normalizeProgressMethod_(project.Progress_Method)),
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available ? getEffectiveTaskActualProgress_(row, project.Progress_Method) : null,
      Assigned_Project_Weight: isOrphan ? 0 : Number(progressProjection.activityWeightById[id] || 0),
      Is_Orphan: isOrphan,
      Orphan_Reason: orphanReasonById[id] || '',
      Legacy_Predecessor_ID: String(row.Predecessor_ID || ''),
      Predecessor_ID: relation ? String(relation.Predecessor_ID || '') : '',
      Dependency_Type: relation ? String(relation.Dependency_Type || 'FS') : '',
      Lag_Or_Lead_Days: relation ? Number(relation.Lag_Or_Lead_Days) || 0 : 0,
      Dependency_Integrity_Status: dependencyProjection.statusBySuccessor[id] || 'OK',
      Dependency_Integrity_Reason: dependencyProjection.reasonBySuccessor[id] || '',
      Dependency_Conflict: Boolean(dependencyProjection.conflictBySuccessor[id])
    });
  });
  const responseMainWbs = effectiveMainWbs.map(stripInternalSheetRowIndex_);
  const responseSubWbs = effectiveSubWbs.map(stripInternalSheetRowIndex_);
  const responseActivities = effectiveActivities.map(stripInternalSheetRowIndex_);
  const responseDependencies = dependencies.map(stripInternalSheetRowIndex_);

  return {
    success: true,
    progressSummary: progressSummary,
    rollupWeightBasis: rollupBasis,
    legacyProgressMethod: normalizeProgressMethod_(project.Progress_Method),
    mainWbs: responseMainWbs,
    subWbs: responseSubWbs,
    activities: responseActivities,
    progressIntegrity: {
      orphanTaskCount: taskValidation.orphanTasks.length,
      orphanTaskIds: taskValidation.orphanTaskIds,
      orphanTasks: taskValidation.orphanTasks.map(function (row) {
        return { Activity_ID: String(row.Activity_ID || ''), Activity_Name: String(row.Activity_Name || ''),
          Main_WBS_ID: String(row.Main_WBS_ID || ''), Sub_WBS_ID: String(row.Sub_WBS_ID || ''),
          Reason: String(row.Orphan_Reason || '') };
      })
    },
    dependencies: responseDependencies,
    dependencyIntegrity: {
      issueCount: dependencyProjection.issueCount,
      conflictCount: dependencyProjection.conflictCount,
      diagnostics: dependencyProjection.diagnostics,
      readOnly: true
    },
    wbsHierarchyDepth: 2,
    canManageWbs: Boolean(ctx.permissions && ctx.permissions.WBS_Structure &&
      (ctx.permissions.WBS_Structure.create || ctx.permissions.WBS_Structure.edit || ctx.permissions.WBS_Structure.delete)),
    canCreateWbsStructures: Boolean(ctx.permissions && ctx.permissions.WBS_Structure && ctx.permissions.WBS_Structure.create),
    canEditWbsStructures: Boolean(ctx.permissions && ctx.permissions.WBS_Structure && ctx.permissions.WBS_Structure.edit),
    canCreateActivities: Boolean(ctx.permissions && ctx.permissions.Task && ctx.permissions.Task.create),
    canEditActivities: Boolean(ctx.permissions && ctx.permissions.Task && ctx.permissions.Task.edit),
    canCreate: Boolean(ctx.permissions && ctx.permissions.Task && ctx.permissions.Task.create),
    canEdit: Boolean(ctx.permissions && ctx.permissions.Task && ctx.permissions.Task.edit)
  };
}

function getProjectPreArchiveStatusFromAudit_(projectId) {
  const pid = String(projectId || '').trim();
  const auditRows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  const events = [];
  const parseValue = function (value) {
    if (!value) return {};
    try { return JSON.parse(String(value)); } catch (err) { return {}; }
  };
  auditRows.forEach(function (row) {
    if (String(row.Module_Name || '') !== 'Projects' || String(row.Record_ID || '').trim() !== pid) return;
    const action = String(row.Action || '').trim();
    if (action === 'ARCHIVE_PROJECT' || action === 'RESTORE_PROJECT') {
      events.push({ action: action, timestamp: String(row.Timestamp || ''), rowIndex: Number(row._rowIndex) || 0,
        previous: parseValue(row.Previous_Value), updated: parseValue(row.Updated_Value), partial: false });
    } else if (action === 'PROJECT_ARCHIVE_PARTIAL_FAILURE') {
      const updated = parseValue(row.Updated_Value);
      if ((updated.Action === 'ARCHIVE_PROJECT' || updated.Action === 'RESTORE_PROJECT') &&
          updated.Write_Outcome === 'REQUESTED_STATE_PERSISTED') {
        events.push({ action: updated.Action, timestamp: String(row.Timestamp || ''), rowIndex: Number(row._rowIndex) || 0,
          previous: {}, updated: updated, partial: true });
      }
    }
  });
  events.sort(function (a, b) {
    if (a.timestamp !== b.timestamp) return a.timestamp < b.timestamp ? -1 : 1;
    return a.rowIndex - b.rowIndex;
  });
  const latest = events.length ? events[events.length - 1] : null;
  if (!latest || latest.action !== 'ARCHIVE_PROJECT') return '';
  const status = latest.partial
    ? (latest.updated.Persisted_Is_Archived === true ? latest.updated.Previous_Project_Status : '')
    : latest.previous.Project_Status;
  const normalized = String(status || '').trim();
  return normalized && normalized.toLowerCase() !== 'archived' ? normalized : '';
}


function apiArchiveProject(projectId, archiveFlag, reason, restoreStatus) {
  return withWbsExecutionMutationLock_(function () {
    return apiArchiveProjectLocked_(projectId, archiveFlag, reason, restoreStatus);
  });
}


function auditProjectArchivePartialFailure_(ctx, projectId, action, requestedArchived, stage,
    recordWriteCompleted, persistedArchived, persistedStateReadable, previousProjectStatus,
    requestedRestoreStatus, originalError) {
  try {
    writeAuditLog_(ctx, 'PROJECT_ARCHIVE_PARTIAL_FAILURE', 'Projects', projectId, null, {
      Action: action,
      Requested_Is_Archived: Boolean(requestedArchived),
      Persisted_Is_Archived: persistedArchived,
      Persisted_State_Readable: Boolean(persistedStateReadable),
      Persistence_Stage: stage,
      Record_Write_Completed: Boolean(recordWriteCompleted),
      Previous_Project_Status: String(previousProjectStatus || ''),
      Requested_Restore_Status: String(requestedRestoreStatus || ''),
      Write_Outcome: !persistedStateReadable ? 'UNKNOWN' : (Boolean(persistedArchived) === Boolean(requestedArchived) ? 'REQUESTED_STATE_PERSISTED' : 'REQUESTED_STATE_NOT_PERSISTED'),
      Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Project archive/restore may be partially persisted; inspect Project state and audit history before retrying.');
  } catch (auditError) { /* Preserve the original Project archive/restore error. */ }
}

/** Project-level archive participates in the WBS lock and never cascades to child records. */

function apiArchiveProjectLocked_(projectId, archiveFlag, reason, restoreStatus) {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();
  const ctx = assertPermission_('Projects', 'edit', pid);
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found: ' + pid);

  const previousProjectStatus = String(project.Project_Status || '').trim();
  let restoreStatusToApply = '';
  if (archiveFlag) {
    if (isTruthySheetFlag_(project.Is_Archived)) throw new Error('Project is already archived.');
    const activeChildren = [
      { tab: DB_CONFIG.TABS.MAIN_WBS, label: 'Modules' },
      { tab: DB_CONFIG.TABS.SUB_WBS, label: 'Activities' },
      { tab: DB_CONFIG.TABS.ACTIVITIES, label: 'Tasks' }
    ].reduce(function (all, item) {
      const active = (getTableRecords_(item.tab) || []).filter(function (row) {
        return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived);
      });
      if (active.length) all.push(item.label + ': ' + active.length);
      return all;
    }, []);
    if (activeChildren.length) {
      throw new Error('Archive the Project only after all child WBS records are archived. Active records remain — ' + activeChildren.join(', ') + '. No child records were changed.');
    }
  } else {
    if (!isTruthySheetFlag_(project.Is_Archived)) throw new Error('Project is not archived.');
    const recordedStatus = getProjectPreArchiveStatusFromAudit_(pid);
    const requestedStatus = String(restoreStatus || '').trim();
    if (recordedStatus && requestedStatus && recordedStatus !== requestedStatus) {
      throw new Error('The audit history records the pre-archive status as "' + recordedStatus + '". Restore using that recorded status; do not override it.');
    }
    restoreStatusToApply = recordedStatus || requestedStatus;
    if (!restoreStatusToApply || restoreStatusToApply.toLowerCase() === 'archived') {
      throw new Error('RESTORE_STATUS_REQUIRED: No recoverable pre-archive Project_Status exists in the audit history. Choose the Project status explicitly before restoring this legacy archived Project.');
    }
  }

  const action = archiveFlag ? 'ARCHIVE_PROJECT' : 'RESTORE_PROJECT';
  let result;
  try {
    result = updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
      Is_Archived: archiveFlag ? 'TRUE' : 'FALSE',
      Project_Status: archiveFlag ? 'Archived' : restoreStatusToApply,
      Updated_At: getNowTimestamp_()
    });
  } catch (projectWriteError) {
    let persistedArchived = null;
    let persistedStateReadable = false;
    try {
      const persistedProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
      if (persistedProject) {
        persistedArchived = isTruthySheetFlag_(persistedProject.Is_Archived);
        persistedStateReadable = true;
      }
    } catch (readError) {
      // Keep the write outcome unknown; never guess or compensate speculatively.
    }
    auditProjectArchivePartialFailure_(ctx, pid, action, archiveFlag, 'PROJECT_WRITE_OUTCOME_READ',
      false, persistedArchived, persistedStateReadable, previousProjectStatus, restoreStatusToApply, projectWriteError);
    throw projectWriteError;
  }

  try {
    writeAuditLog_(ctx, action, 'Projects', pid, result.previous, result.updated,
      reason || (archiveFlag ? 'Archived project' : 'Restored project to its pre-archive status'));
  } catch (projectAuditError) {
    auditProjectArchivePartialFailure_(ctx, pid, action, archiveFlag, 'PROJECT_PRIMARY_AUDIT',
      true, isTruthySheetFlag_(result.updated && result.updated.Is_Archived), true,
      previousProjectStatus, restoreStatusToApply, projectAuditError);
    throw projectAuditError;
  }

  return { success: true, project: result.updated };
}

/**
 * Returns full Gantt dataset, saved baselines, and project weighting method.
 */

function apiGetGanttAndBaselines(projectId) {
  const ctx = assertPermission_('Gantt_Chart', 'view', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found: ' + pid);

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const activities = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));
  const progressMethod = normalizeProgressMethod_(project.Progress_Method);
  const progressProjection = buildProjectWbsProgressProjection_(project, mainWbs, subWbs, activities);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(project, mainWbs, subWbs, activities, progressProjection);
  const rollupBasis = progressProjection.rollupWeightBasis;
  const orphanById = Object.create(null);
  progressProjection.orphanTasks.forEach(function(item) {
    orphanById[String(item.activityId || '')] = item;
  });
  const effectiveMainWbs = progressProjection.mainWbs.map(function(item) {
    const id = String(item.Main_WBS_ID || '').trim();
    return Object.assign({}, item, {
      Effective_Weight_Basis: getProjectRollupWeight_(item, false, rollupBasis, progressMethod),
      Actual_Progress: progressSummary.available ? item.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? item.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available && progressSummary.modules[id] ? progressSummary.modules[id].actual : null,
      Effective_Planned_Progress: progressSummary.available && progressSummary.modules[id] ? progressSummary.modules[id].planned : null,
      Assigned_Project_Weight: Number(progressProjection.mainWeightById[id] || 0)
    });
  });
  const effectiveSubWbs = progressProjection.subWbs.map(function(item) {
    const id = String(item.Sub_WBS_ID || '').trim();
    return Object.assign({}, item, {
      Effective_Weight_Basis: getProjectRollupWeight_(item, false, rollupBasis, progressMethod),
      Actual_Progress: progressSummary.available ? item.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? item.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available && progressSummary.activities[id] ? progressSummary.activities[id].actual : null,
      Effective_Planned_Progress: progressSummary.available && progressSummary.activities[id] ? progressSummary.activities[id].planned : null,
      Assigned_Project_Weight: Number(progressProjection.subWeightById[id] || 0)
    });
  });
  const allDependencyRows = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || [];
  const dependencies = allDependencyRows
    .filter(r => String(r.Project_ID || '').trim() === pid && isActiveDependencyRecord_(r));
  const dependencyProjection = buildScheduleDependencyProjection_(pid, activities, allDependencyRows);

  const effectiveActivities = progressProjection.activities.map(function(item) {
    const id = String(item.Activity_ID || '').trim();
    const orphan = orphanById[id] || null;
    const relation = dependencyProjection.relationBySuccessor[id] || null;
    return Object.assign({}, item, {
      Actual_Progress: progressSummary.available ? item.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? item.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available ? Number(progressProjection.activityProgressById[id] ?? 0) : null,
      Effective_Weight_Basis: getProjectRollupWeight_(item, true, rollupBasis, progressMethod),
      Assigned_Project_Weight: Number(progressProjection.activityWeightById[id] || 0),
      Is_Orphan: Boolean(orphan),
      Orphan_Reason: orphan ? String(orphan.reason || 'INVALID_PARENT_CHAIN') : '',
      Legacy_Predecessor_ID: String(item.Predecessor_ID || ''),
      Predecessor_ID: relation ? String(relation.Predecessor_ID || '') : '',
      Dependency_Type: relation ? String(relation.Dependency_Type || 'FS') : '',
      Lag_Or_Lead_Days: relation ? Number(relation.Lag_Or_Lead_Days) || 0 : 0,
      Dependency_Integrity_Status: dependencyProjection.statusBySuccessor[id] || 'OK',
      Dependency_Integrity_Reason: dependencyProjection.reasonBySuccessor[id] || '',
      Dependency_Conflict: Boolean(dependencyProjection.conflictBySuccessor[id])
    });
  });
  const orphanTasks = progressProjection.orphanTasks.map(function(item) {
    const source = activities.find(function(task) { return String(task.Activity_ID || '') === String(item.activityId || ''); }) || {};
    return {
      Activity_ID: String(item.activityId || ''),
      Activity_Name: String(source.Activity_Name || ''),
      Main_WBS_ID: String(item.mainWbsId || ''),
      Sub_WBS_ID: String(item.subWbsId || ''),
      Reason: String(item.reason || 'INVALID_PARENT_CHAIN')
    };
  });
  const progressIntegrity = { orphanTaskCount: orphanTasks.length, orphanTasks: orphanTasks };

  const baselines = getTableRecords_(DB_CONFIG.TABS.BASELINES)
    .filter(r => String(r.Project_ID).trim() === pid)
    .sort((a, b) => Number(b.Revision_Number || 0) - Number(a.Revision_Number || 0));

  const responseProject = stripInternalSheetRowIndex_(Object.assign({}, project, {
    Progress_Method: progressMethod, Rollup_Weight_Basis: rollupBasis,
    Overall_Planned_Progress: progressSummary.available ? progressSummary.overallPlanned : null,
    Overall_Actual_Progress: progressSummary.available ? progressSummary.overallActual : null,
    Progress_Data_Quality: progressSummary.available ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
    Progress_Unavailable_Reason: progressSummary.available ? '' : String(progressSummary.reason || 'PROJECT_PROGRESS_UNAVAILABLE')
  }));
  const responseMainWbs = effectiveMainWbs.map(stripInternalSheetRowIndex_);
  const responseSubWbs = effectiveSubWbs.map(stripInternalSheetRowIndex_);
  const responseActivities = effectiveActivities.map(stripInternalSheetRowIndex_);
  const responseDependencies = dependencies.map(stripInternalSheetRowIndex_);
  const responseBaselines = baselines.map(stripInternalSheetRowIndex_);

  // Gantt remains a schedule/monitoring surface; progress-edit permissions are exposed by the Project Progress API.
  return {
    success: true,
    project: responseProject,
    mainWbs: responseMainWbs,
    subWbs: responseSubWbs,
    activities: responseActivities,
    progressIntegrity: progressIntegrity,
    orphanTaskCount: orphanTasks.length,
    orphanTaskIds: progressProjection.orphanTaskIds,
    orphanTasks: orphanTasks,
    dependencies: responseDependencies,
    dependencyIntegrity: {
      issueCount: dependencyProjection.issueCount,
      conflictCount: dependencyProjection.conflictCount,
      diagnostics: dependencyProjection.diagnostics,
      readOnly: true
    },
    baselines: responseBaselines,
    canEdit: Boolean(ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].edit),
    canManageControls: isPrivilegedProjectRole_(ctx.role),
    canApprove: Boolean(ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].approve)
  };
}

/**
 * Captures an immutable schedule baseline snapshot in Project_Baselines.
 */


function apiCreateProjectBaseline(projectId, baselineName, remarks) {
  return withWbsExecutionMutationLock_(function () {
    return apiCreateProjectBaselineLocked_(projectId, baselineName, remarks);
  });
}

/**
 * Records a reconciliation breadcrumb when baseline capture or its audit fails.
 * A Sheets insert can be uncertain if the call throws after the underlying write;
 * callers must inspect Baseline_ID/revision before retrying.
 */

function auditProjectBaselinePartialFailure_(ctx, baselineId, projectId, stage, flags, error, attemptedRecord) {
  try {
    writeAuditLog_(ctx, 'BASELINE_CREATE_PARTIAL_FAILURE', 'WBS_Schedule', baselineId, null, {
      Baseline_ID: baselineId,
      Project_ID: projectId,
      Revision_Number: attemptedRecord ? attemptedRecord.Revision_Number : null,
      Persistence_Stage: stage,
      Baseline_Insert_Attempted: Boolean(flags && flags.baselineInsertAttempted),
      Baseline_Insert_Completed: Boolean(flags && flags.baselineInsertCompleted),
      Creation_Audit_Completed: Boolean(flags && flags.baselineAuditCompleted),
      Attempted_Record: attemptedRecord || null,
      Error: String(error && error.message || error || 'Unknown error')
    }, 'Baseline capture may be partially persisted; inspect baseline ID and revision before retrying');
  } catch (auditError) {
    // Preserve the original insert/audit error if the secondary audit also fails.
  }
}


function normalizeProjectBaselineDefiningValue_(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeProjectBaselineDefiningValue_).sort(function (a, b) {
      return JSON.stringify(a).localeCompare(JSON.stringify(b));
    });
  }
  if (!value || typeof value !== 'object') return value;
  const excluded = /(^|_)(actual|planned_progress|planned_percent|planned_completion|current|earned|forecast|variance|percent_complete|completion_percent|status|status_date|updated|created|modified|last_updated|last_modified|timestamp|remarks|comments|notes|progress_update)(_|$)/i;
  const normalized = {};
  Object.keys(value).sort().forEach(function (key) {
    if (excluded.test(key)) return;
    const child = value[key];
    if (child === undefined || typeof child === 'function') return;
    normalized[key] = normalizeProjectBaselineDefiningValue_(child);
  });
  return normalized;
}

function buildProjectBaselineDefiningState_(projectRecord, snapshot) {
  const project = projectRecord || {};
  const source = snapshot || {};
  const config = source.progressConfiguration || {};
  return {
    project: {
      Project_ID: String(project.Project_ID || ''),
      Progress_Method: String(config.Progress_Method || project.Progress_Method || ''),
      Rollup_Weight_Basis: String(config.Rollup_Weight_Basis || getProjectRollupWeightBasis_(project) || ''),
      Baseline_Start_Date: project.Baseline_Start_Date || '',
      Baseline_Finish_Date: project.Baseline_Finish_Date || '',
      Baseline_Duration: project.Baseline_Duration || '',
      Planned_Start_Date: project.Planned_Start_Date || '',
      Planned_Finish_Date: project.Planned_Finish_Date || '',
      Planned_Duration: project.Planned_Duration || ''
    },
    projectSchedule: normalizeProjectBaselineDefiningValue_(source.projectSchedule || null),
    mainWbs: normalizeProjectBaselineDefiningValue_(source.mainWbs || []),
    subWbs: normalizeProjectBaselineDefiningValue_(source.subWbs || []),
    activities: normalizeProjectBaselineDefiningValue_(source.activities || []),
    dependencies: normalizeProjectBaselineDefiningValue_(source.dependencies || [])
  };
}

function captureWeightedRecalculationBaselineIfChanged_(approvalCtx, projectId, previousRecord, updatedRecord, reason) {
  const pid = String(projectId || '').trim();
  const baselines = (getTableRecords_(DB_CONFIG.TABS.BASELINES) || [])
    .filter(function (row) { return String(row.Project_ID || '').trim() === pid; })
    .sort(function (a, b) { return (Number(b.Revision_Number) || 0) - (Number(a.Revision_Number) || 0); });
  if (!baselines.length) {
    return captureApprovedWbsWeightBaselineRevision_(approvalCtx, pid, 'Project Progress Policy', pid,
      previousRecord, updatedRecord, reason || 'Initial approved weighted progress baseline');
  }

  let latestSnapshot;
  try {
    latestSnapshot = JSON.parse(String(baselines[0].Snapshot_JSON || ''));
    if (!latestSnapshot || typeof latestSnapshot !== 'object') throw new Error('Snapshot is not an object.');
  } catch (error) {
    return {
      required: true, success: false, uncertain: true, baseline: null,
      error: 'Latest approved baseline snapshot is unreadable; no automatic revision was created. Inspect Project_Baselines before retrying. ' + String(error && error.message || error)
    };
  }

  const currentProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!currentProject) throw new Error('Project not found while checking baseline revision: ' + pid);
  const currentSnapshot = {
    progressConfiguration: {
      Progress_Method: String(currentProject.Progress_Method || ''),
      Rollup_Weight_Basis: getProjectRollupWeightBasis_(currentProject)
    },
    projectSchedule: {
      Baseline_Start_Date: currentProject.Baseline_Start_Date || '',
      Baseline_Finish_Date: currentProject.Baseline_Finish_Date || '',
      Baseline_Duration: currentProject.Baseline_Duration || '',
      Planned_Start_Date: currentProject.Planned_Start_Date || '',
      Planned_Finish_Date: currentProject.Planned_Finish_Date || '',
      Planned_Duration: currentProject.Planned_Duration || ''
    },
    mainWbs: getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(function (row) { return String(row.Project_ID || '').trim() === pid; }),
    subWbs: getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(function (row) { return String(row.Project_ID || '').trim() === pid; }),
    activities: getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(function (row) { return String(row.Project_ID || '').trim() === pid; }),
    dependencies: getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES).filter(function (row) {
      return String(row.Project_ID || '').trim() === pid && isActiveDependencyRecord_(row);
    })
  };
  const approvedState = buildProjectBaselineDefiningState_(currentProject, latestSnapshot);
  const currentState = buildProjectBaselineDefiningState_(currentProject, currentSnapshot);
  if (JSON.stringify(approvedState) === JSON.stringify(currentState)) {
    return {
      required: false, success: true, unchanged: true, uncertain: false,
      baseline: baselines[0], message: 'No baseline-defining changes detected; no duplicate revision was created.'
    };
  }
  return captureApprovedWbsWeightBaselineRevision_(approvalCtx, pid, 'Project Progress Policy', pid,
    previousRecord, updatedRecord, reason || 'Approved weighted recalculation with baseline-defining changes');
}

function captureApprovedWbsWeightBaselineRevision_(approvalCtx, projectId, scope, recordId, previousRecord, updatedRecord, reason) {
  const result = { required: true, success: false, uncertain: false, baseline: null, error: '' };
  try {
    const captured = apiCreateProjectBaselineLocked_(String(projectId).trim(),
      'WBS Weight Revision — ' + String(scope || 'WBS') + ' ' + String(recordId || ''),
      String(reason || 'Approved WBS weight revision') + ' Previous: ' + JSON.stringify(previousRecord || {}) +
        ' Updated: ' + JSON.stringify(updatedRecord || {}));
    result.success = true;
    result.baseline = captured && captured.baseline ? captured.baseline : null;
  } catch (error) {
    result.uncertain = true;
    result.error = String(error && error.message || error);
    try {
      writeAuditLog_(approvalCtx, 'WBS_WEIGHT_BASELINE_CAPTURE_FAILED', 'WBS_Schedule', projectId,
        previousRecord || null, updatedRecord || null,
        'WBS weight change was approved and saved, but baseline revision capture has an uncertain outcome. Inspect Project_Baselines and Audit_Logs before retrying. ' + result.error);
    } catch (auditError) {
      result.auditUncertain = true;
    }
  }
  return result;
}

function apiCreateProjectBaselineLocked_(projectId, baselineName, remarks) {
  const ctx = assertPermission_('WBS_Schedule', 'approve', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const projectRecord = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!projectRecord) throw new Error('Project not found: ' + pid);
  const existingBaselines = getTableRecords_(DB_CONFIG.TABS.BASELINES)
    .filter(b => String(b.Project_ID).trim() === pid);

  const nextRev = existingBaselines.reduce((max, b) => Math.max(max, Number(b.Revision_Number) || 0), 0) + 1;
  const baselineId = generateNextId_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', 'BL', 3);
  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(r => String(r.Project_ID).trim() === pid);
  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(r => String(r.Project_ID).trim() === pid);
  const activities = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(r => String(r.Project_ID).trim() === pid);
  const dependencies = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES).filter(r => String(r.Project_ID).trim() === pid && isActiveDependencyRecord_(r));

  const snapshot = {
    snapshotSchemaVersion: 2,
    progressConfiguration: {
      progressPolicyVersion: 1,
      capturedAt: getNowTimestamp_(),
      statusDate: todayStr,
      Progress_Method: String(projectRecord.Progress_Method || ''),
      Rollup_Weight_Basis: getProjectRollupWeightBasis_(projectRecord),
      calculationContractVersion: 'WP-SI03-1'
    },
    projectSchedule: {
      Baseline_Start_Date: projectRecord.Baseline_Start_Date || '',
      Baseline_Finish_Date: projectRecord.Baseline_Finish_Date || '',
      Baseline_Duration: projectRecord.Baseline_Duration || '',
      Planned_Start_Date: projectRecord.Planned_Start_Date || '',
      Planned_Finish_Date: projectRecord.Planned_Finish_Date || '',
      Planned_Duration: projectRecord.Planned_Duration || ''
    },
    capturedAt: getNowTimestamp_(),
    mainWbs: mainWbs,
    subWbs: subWbs,
    activities: activities,
    dependencies: dependencies
  };

  const record = {
    Baseline_ID: baselineId,
    Project_ID: pid,
    Revision_Number: nextRev,
    Baseline_Name: String(baselineName || ('Baseline Rev ' + nextRev)).trim(),
    Approved_By: ctx.user.fullName + ' (' + ctx.user.email + ')',
    Approved_Date: todayStr,
    Snapshot_JSON: JSON.stringify(snapshot),
    Remarks: String(remarks || '').trim()
  };

  let baselineInsertCompleted = false;
  let baselineAuditCompleted = false;
  let persistenceStage = 'BASELINE_INSERT';
  try {
    insertRecord_(DB_CONFIG.TABS.BASELINES, record);
    baselineInsertCompleted = true;
    persistenceStage = 'BASELINE_AUDIT';
    writeAuditLog_(ctx, 'CREATE_BASELINE', 'WBS_Schedule', baselineId, null,
      { Baseline_ID: baselineId, Project_ID: pid, Revision_Number: nextRev }, record.Baseline_Name);
    baselineAuditCompleted = true;
  } catch (error) {
    auditProjectBaselinePartialFailure_(ctx, baselineId, pid, persistenceStage, {
      baselineInsertAttempted: true,
      baselineInsertCompleted: baselineInsertCompleted,
      baselineAuditCompleted: baselineAuditCompleted
    }, error, record);
    throw error;
  }

  return { success: true, baseline: record };
}

/**
 * Triggers the weighted progress roll-up engine for a project and logs it.
 */

function apiRecalculateWeightedProgress(projectId, newProgressMethod) {
  return withWbsExecutionMutationLock_(function () {
    return apiRecalculateWeightedProgressLocked_(projectId, newProgressMethod);
  });
}


function auditProgressMethodRollbackFailure_(ctx, projectId, previousMethod, requestedMethod, stage, originalError, rollbackError, rollbackAuditError) {
  try {
    writeAuditLog_(ctx, 'PROGRESS_METHOD_CHANGE_ROLLBACK_FAILED', 'Projects', projectId, {
      Progress_Method: requestedMethod
    }, {
      Previous_Progress_Method: previousMethod,
      Persistence_Stage: stage,
      Rollback_Error: String(rollbackError && rollbackError.message || rollbackError || ''),
      Rollback_Audit_Error: String(rollbackAuditError && rollbackAuditError.message || rollbackAuditError || ''),
      Original_Rollup_Error: String(originalError && originalError.message || originalError || '')
    }, 'Progress method rollback or its audit failed; inspect the persisted Project method and roll-up state before retrying.');
  } catch (auditError) { /* Preserve the original roll-up failure. */ }
}


function auditProgressMethodWriteFailure_(ctx, projectId, previousMethod, requestedMethod, persistedMethod, readSucceeded, originalError) {
  try {
    writeAuditLog_(ctx, 'PROGRESS_METHOD_CHANGE_WRITE_FAILED', 'Projects', projectId, {
      Progress_Method: previousMethod
    }, {
      Requested_Progress_Method: requestedMethod,
      Persisted_Progress_Method: persistedMethod,
      Persistence_Stage: readSucceeded ? 'PROJECT_METHOD_WRITE_OUTCOME_READ' : 'PROJECT_METHOD_WRITE_OUTCOME_UNKNOWN',
      Persisted_State_Readable: Boolean(readSucceeded),
      Write_Outcome: !readSucceeded ? 'UNKNOWN' : (persistedMethod === requestedMethod ? 'REQUESTED_METHOD_PERSISTED' : (persistedMethod === previousMethod ? 'PREVIOUS_METHOD_REMAINS' : 'OTHER_METHOD_PERSISTED')),
      Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Progress_Method update threw; inspect the persisted Project method before retrying. Weighted roll-up was not started.');
  } catch (auditError) { /* Preserve the original Project method write error. */ }
}


function auditWeightedRecalculationAuditFailure_(ctx, projectId, summary, originalError) {
  try {
    writeAuditLog_(ctx, 'WEIGHTED_RECALCULATION_AUDIT_FAILED', 'WBS_Schedule', projectId, null, {
      Persistence_Stage: 'PROJECT_ROLLUP_COMPLETED_PRIMARY_AUDIT_FAILED',
      Rollup_Completed: true,
      Summary: summary || null,
      Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Weighted Project roll-up completed but its primary audit failed; inspect persisted Project roll-up and audit history before retrying.');
  } catch (auditError) { /* Preserve the original recalculation audit error. */ }
}


function apiRecalculateWeightedProgressLocked_(projectId, newProgressMethod) {
  const ctx = assertPermission_('WBS_Schedule', 'approve', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const projectBefore = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!projectBefore) throw new Error('Project not found: ' + pid);
  const previousMethodRaw = String(projectBefore.Progress_Method || 'Approved Activity Weights').trim();
  const requestedMethodRaw = newProgressMethod ? String(newProgressMethod).trim() : previousMethodRaw;
  const previousMethod = normalizeProgressMethod_(previousMethodRaw);
  const requestedMethod = normalizeProgressMethod_(requestedMethodRaw);
  const methodChanged = requestedMethod !== previousMethod;
  if (methodChanged) {
    assertValidProgressMethod_(requestedMethodRaw);
    try {
      updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
        Progress_Method: requestedMethod,
        Updated_At: getNowTimestamp_()
      });
    } catch (methodWriteError) {
      let persistedMethod = null;
      let persistedStateReadable = false;
      try {
        const persistedProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
        if (persistedProject) {
          persistedMethod = String(persistedProject.Progress_Method || 'Approved Activity Weights').trim();
          persistedStateReadable = true;
        }
      } catch (readError) {
        // A failed reread leaves the write outcome unknown; do not guess or roll back.
      }
      auditProgressMethodWriteFailure_(ctx, pid, previousMethod, requestedMethod,
        persistedMethod, persistedStateReadable, methodWriteError);
      throw methodWriteError;
    }
  }

  let summary;
  try {
    summary = recalculateProjectProgressEngine_(pid);
  } catch (error) {
    if (methodChanged) {
      let rollbackError = null;
      let rollbackAuditError = null;
      let rollback = null;
      try {
        rollback = updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
          Progress_Method: projectBefore.Progress_Method,
          Updated_At: getNowTimestamp_()
        });
      } catch (failure) {
        rollbackError = failure;
      }
      if (!rollbackError) {
        try {
          writeAuditLog_(ctx, 'ROLLBACK_PROGRESS_METHOD_CHANGE', 'Projects', pid,
            null, rollback && rollback.updated,
            'Weighted recalculation failed; restored the previous method. Cause: ' + String(error && error.message || error));
        } catch (failure) {
          rollbackAuditError = failure;
        }
      }
      if (rollbackError || rollbackAuditError) {
        auditProgressMethodRollbackFailure_(ctx, pid, previousMethod, requestedMethod,
          rollbackError ? 'METHOD_ROLLBACK' : 'ROLLBACK_AUDIT', error, rollbackError, rollbackAuditError);
      }
      if (rollbackError) {
        throw new Error('Weighted recalculation failed and restoring the previous Progress_Method also failed. Inspect Project ' + pid + ' before retrying. Rollback error: ' + String(rollbackError && rollbackError.message || rollbackError) + '. Original roll-up error: ' + String(error && error.message || error));
      }
      if (rollbackAuditError) {
        throw new Error('The previous Progress_Method was restored, but its rollback audit failed. Inspect Project ' + pid + ' audit history. Original roll-up error: ' + String(error && error.message || error));
      }
      throw new Error('Progress weighting method was not changed because its roll-up failed. The previous method was restored. ' + String(error && error.message || error));
    }
    throw error;
  }
  try {
    writeAuditLog_(ctx, 'RECALCULATE_PROGRESS', 'WBS_Schedule', pid, null, summary, 'Weighted progress roll-up executed');
  } catch (recalculationAuditError) {
    auditWeightedRecalculationAuditFailure_(ctx, pid, summary, recalculationAuditError);
    throw recalculationAuditError;
  }

  const currentProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  const baselineCapture = captureWeightedRecalculationBaselineIfChanged_(ctx, pid,
    projectBefore, currentProject, 'Approved weighted progress recalculation and baseline-defining revision checkpoint');
  return { success: true, summary: summary, baselineCapture: baselineCapture };
}

/**
 * Quick-updates an activity's dates, progress, or critical flag directly from the Gantt chart,
 * then automatically rolls up weighted progress.
 */


// Update progress for a childless Module. A Module with active Activities or
// active child Activities remain a derived parent and cannot be edited here.
function apiUpdateChildlessModuleProgress(projectId, mainWbsId, updates) {
  return withWbsExecutionMutationLock_(function () {
    const pid = String(projectId || '').trim();
    const mid = String(mainWbsId || '').trim();
    if (!pid || !mid) throw new Error('Project_ID and Main_WBS_ID are required.');
    const ctx = assertPrivilegedWbsRole_(pid, 'edit');
    const module = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mid);
    assertRecordProjectOwnership_(module, pid, 'Module');
    if (isTruthySheetFlag_(module.Is_Archived)) throw new Error('Archived Modules cannot receive progress updates.');
    const validation = validateTaskParentChain_(pid, getTableRecords_(DB_CONFIG.TABS.MAIN_WBS),
      getTableRecords_(DB_CONFIG.TABS.SUB_WBS), getTableRecords_(DB_CONFIG.TABS.ACTIVITIES));
    if (!validation.activeMainById || !validation.activeMainById[mid]) throw new Error('Module is not part of the active Project hierarchy.');
    const activeActivities = (validation.activeSubRows || []).filter(row => String(row.Parent_Main_WBS_ID || '').trim() === mid);
    const moduleOrphanTasks = (validation.orphanTasks || []).filter(row => String(row.Main_WBS_ID || '').trim() === mid);
    if (moduleOrphanTasks.length) throw new Error('This Module has active Task records with invalid Activity parent references. Reconcile those Tasks before updating Module progress.');
    if (activeActivities.length) throw new Error('This Module has active child Activities. Its progress is derived from those Activities and is read-only.');
    const input = updates && typeof updates === 'object' ? updates : {};
    const method = getProgressMeasurementMethod_(module);
    if ([PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY, PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE,
      PMS_PROGRESS_MEASUREMENT_METHODS_.LOE].includes(method)) {
      throw new Error('This Module measurement method does not permit direct manual progress updates. Update its approved measurement records instead.');
    }
    if (method !== PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY && method !== PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL) {
      throw new Error('This Module has an unsupported progress measurement method.');
    }
    if (input.Actual_Progress === undefined) throw new Error('Actual_Progress is required.');
    const measured = validateProgressMeasurement_(Object.assign({}, module, { Actual_Progress: input.Actual_Progress }), 'MODULE', {
      requireEvidence: method === PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL, notes: input.Remarks
    });
    if (!measured.valid) throw new Error(measured.message);
    const patch = { Actual_Progress: measured.legacy ? Number(input.Actual_Progress) : measured.progress };
    if (!Number.isFinite(patch.Actual_Progress) || patch.Actual_Progress < 0 || patch.Actual_Progress > 100) throw new Error('Actual_Progress must be a finite number between 0 and 100.');
    if (input.Planned_Progress !== undefined) {
      const planned = Number(input.Planned_Progress);
      if (!Number.isFinite(planned) || planned < 0 || planned > 100) throw new Error('Planned_Progress must be a finite number between 0 and 100.');
      patch.Planned_Progress = planned;
    }
    if (input.Remarks !== undefined) patch.Remarks = String(input.Remarks || '').trim();
    patch.Updated_By = ctx.email;
    patch.Updated_Date = getNowTimestamp_();
    const before = Object.assign({}, module); delete before._rowIndex;
    let saved;
    try { saved = updateRecordById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mid, patch); }
    catch (writeError) {
      let persisted = null, readSucceeded = false;
      try { persisted = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mid); readSucceeded = Boolean(persisted); } catch (readError) {}
      try { writeAuditLog_(ctx, 'CHILDLESS_MODULE_PROGRESS_WRITE_UNCERTAIN', 'WBS_Schedule', mid, before,
        { attempted: patch, persisted: persisted, persistedReadSucceeded: readSucceeded },
        'Module progress write failed; persisted outcome requires inspection: ' + String(writeError && writeError.message || writeError)); } catch (auditError) {}
      throw writeError;
    }
    try { writeAuditLog_(ctx, 'UPDATE_CHILDLESS_MODULE_PROGRESS', 'WBS_Schedule', mid, saved.previous, saved.updated, 'Updated executable childless Module progress'); }
    catch (auditError) {
      try { writeAuditLog_(ctx, 'CHILDLESS_MODULE_PROGRESS_AUDIT_UNCERTAIN', 'WBS_Schedule', mid, saved.previous, saved.updated,
        'Module progress was saved but its primary audit write failed: ' + String(auditError && auditError.message || auditError)); } catch (secondaryAuditError) {}
      throw auditError;
    }
    let rollupSummary;
    try { rollupSummary = recalculateProjectProgressEngine_(pid); }
    catch (rollupError) {
      try { writeAuditLog_(ctx, 'CHILDLESS_MODULE_PROGRESS_ROLLUP_FAILED', 'WBS_Schedule', mid, saved.previous, saved.updated,
        'Module progress was saved but Project roll-up failed: ' + String(rollupError && rollupError.message || rollupError)); } catch (auditError) {}
      throw rollupError;
    }
    return { success: true, module: saved.updated, rollupSummary: rollupSummary };
  });
}

function apiQuickUpdateGanttActivity(activityId, updates) {
  return withWbsExecutionMutationLock_(function () {
    return apiQuickUpdateGanttActivityLocked_(activityId, updates);
  });
}


function apiQuickUpdateGanttActivityLocked_(activityId, updates) {
  const existing = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId);
  if (!existing || isTruthySheetFlag_(existing.Is_Archived)) throw new Error('Active Task not found: ' + activityId);
  const pid = String(existing.Project_ID || '').trim();
  const ctx = assertPermission_('WBS_Schedule', 'edit', pid);
  const input = updates && typeof updates === 'object' ? updates : {};
  const quickMeasurementMethod = String(existing.Progress_Measurement_Method || '').trim().toUpperCase();
  // Legacy Tasks still follow the Project's quantity-based earning rule when no item-level method is set.
  const directActualRequested = Object.prototype.hasOwnProperty.call(input, 'Actual_Progress');
  if (directActualRequested && !quickMeasurementMethod) {
    const taskProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (normalizeProgressMethod_(taskProject && taskProject.Progress_Method) === 'Quantity-Based Accomplishment') {
      throw new Error('Quantity-based Task progress is derived from approved quantities and cannot be directly assigned.');
    }
  }
  if (directActualRequested && quickMeasurementMethod) {
    if (quickMeasurementMethod === 'QUANTITY' || quickMeasurementMethod === 'MILESTONE_BINARY') {
      throw new Error('Quantity and binary milestone progress are derived/approval-controlled and cannot be directly assigned in Gantt.');
    }
    if (!(isPrivilegedProjectRole_(ctx.role) && String(input.Remarks || '').trim())) {
      throw new Error('A privileged manual progress correction requires a documented reason.');
    }
    const manualCheck = validateProgressMeasurement_(Object.assign({}, existing, { Actual_Progress: input.Actual_Progress }), 'TASK', {
      requireEvidence: true, notes: input.Remarks
    });
    if (!manualCheck.valid) throw new Error(manualCheck.message);
  }
  // Revalidate the Task's parent chain while holding the same mutation lock
  // used by Activity/Task create, archive, restore, reparent and deletion.
  const parentMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', existing.Main_WBS_ID);
  assertRecordProjectOwnership_(parentMain, pid, 'Task parent Module');
  if (isTruthySheetFlag_(parentMain.Is_Archived)) throw new Error('Cannot quick-update a Task under an archived Module.');
  const parentSubId = String(existing.Sub_WBS_ID || '').trim();
  if (!parentSubId) throw new Error('Cannot quick-update a Task without an Activity parent. Reconcile the Task hierarchy first.');
  const parentSub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', parentSubId);
  assertRecordProjectOwnership_(parentSub, pid, 'Task parent Activity');
  if (isTruthySheetFlag_(parentSub.Is_Archived) ||
      String(parentSub.Parent_Main_WBS_ID || '').trim() !== String(existing.Main_WBS_ID || '').trim()) {
    throw new Error('Cannot quick-update a Task with an archived or inconsistent Activity parent.');
  }

  const bStart = input.Baseline_Start_Date !== undefined ? input.Baseline_Start_Date : existing.Baseline_Start_Date;
  const bEnd = input.Baseline_Finish_Date !== undefined ? input.Baseline_Finish_Date : existing.Baseline_Finish_Date;
  const fStart = input.Forecast_Start_Date !== undefined ? input.Forecast_Start_Date : existing.Forecast_Start_Date;
  const fEnd = input.Forecast_Finish_Date !== undefined ? input.Forecast_Finish_Date : existing.Forecast_Finish_Date;
  const aStart = input.Actual_Start_Date !== undefined ? input.Actual_Start_Date : existing.Actual_Start_Date;
  const aEnd = input.Actual_Finish_Date !== undefined ? input.Actual_Finish_Date : existing.Actual_Finish_Date;

  validateScheduleDatePair_(bStart, bEnd, 'Baseline_Start_Date', 'Baseline_Finish_Date');
  validateScheduleDatePair_(fStart, fEnd, 'Forecast_Start_Date', 'Forecast_Finish_Date');
  validateScheduleDatePair_(aStart, aEnd, 'Actual_Start_Date', 'Actual_Finish_Date');
  const baseDur = calculateDurationDays_(bStart, bEnd, false);
  const refFinish = aEnd || fEnd || '';
  const varianceDays = calculateScheduleVarianceDays_(bEnd, refFinish);

  const patch = {
    Baseline_Start_Date: bStart,
    Baseline_Finish_Date: bEnd,
    Baseline_Duration: baseDur,
    Forecast_Start_Date: fStart,
    Forecast_Finish_Date: fEnd,
    Actual_Start_Date: aStart,
    Actual_Finish_Date: aEnd,
    Schedule_Variance_Days: varianceDays
  };

  if (input.Planned_Progress !== undefined) {
    const value = Number(input.Planned_Progress);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error('Planned_Progress must be between 0 and 100.');
    patch.Planned_Progress = value;
  }
  if (input.Actual_Progress !== undefined) {
    const value = Number(input.Actual_Progress);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error('Actual_Progress must be between 0 and 100.');
    patch.Actual_Progress = value;
  }
  if (input.Status !== undefined) {
    const status = String(input.Status || '').trim();
    if (!status) throw new Error('Status cannot be blank.');
    patch.Status = status;
  }
  if (input.Is_Critical !== undefined) patch.Is_Critical = input.Is_Critical ? 'TRUE' : 'FALSE';
  if (input.Remarks !== undefined) patch.Remarks = String(input.Remarks || '').trim();
  // Keep the audit description aligned with the caller: Project Progress updates execution values; Gantt edits schedule fields.
  const isProgressUpdate = Object.prototype.hasOwnProperty.call(input, 'Actual_Progress') ||
    Object.prototype.hasOwnProperty.call(input, 'Planned_Progress');
  const failureFlags = { taskSaveAttempted: false, rollupCompleted: false };
  let persistenceStage = 'TASK_PERSISTENCE';
  try {
    failureFlags.taskSaveAttempted = true;
      const res = updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId, patch);
      persistenceStage = 'PROJECT_ROLLUP';
    const rollSummary = recalculateProjectProgressEngine_(pid);
    failureFlags.rollupCompleted = true;
    
      writeAuditLog_(ctx, 'GANTT_UPDATE_ACTIVITY', 'WBS_Schedule', activityId, res.previous, res.updated,
        (isProgressUpdate ? 'Updated Task progress from Project Progress' : 'Updated Task schedule from Gantt Chart') +
        (String(input.Remarks || '').trim() ? ': ' + String(input.Remarks).trim() : ''));
    return { success: true, activity: res.updated, rollSummary: rollSummary };
  } catch (quickUpdateError) {
    try {
      writeAuditLog_(ctx, 'GANTT_UPDATE_PARTIAL_FAILURE', 'WBS_Schedule', activityId,
        existing, {
          Activity_ID: activityId,
          Project_ID: pid,
          Persistence_Stage: persistenceStage,
          Task_Save_Attempted: failureFlags.taskSaveAttempted,
          Rollup_Completed: failureFlags.rollupCompleted,
          Attempted_Updates: input,
          Error: String(quickUpdateError && quickUpdateError.message || quickUpdateError || 'Unknown error')
        }, 'Gantt quick update partially failed; inspect Task and Project roll-up before retrying');
    } catch (auditError) {
      // Preserve the original persistence/roll-up error.
    }
    throw quickUpdateError;
  }
}

// ============================================================================
// PHASE 7: PROJECT CONTROLS REGISTRIES (MILESTONES, DELIVERABLES, PERMITS,
// RISKS W/ MATRIX, ISSUES, REPOSITORY LINKS & APPROVALS)
// ============================================================================

function getControlsRegistryConfig_() {
  return {
  'Milestones': {
    tab: DB_CONFIG.TABS.MILESTONES,
    module: 'Milestones',
    idCol: 'Milestone_ID',
    prefix: 'MLS',
    pad: 4,
    wbsMainCol: 'Main_WBS_ID',
    wbsSubCol: 'Sub_WBS_ID'
  },
  'Deliverables': {
    tab: DB_CONFIG.TABS.DELIVERABLES,
    module: 'Deliverables',
    idCol: 'Deliverable_ID',
    prefix: 'DEL',
    pad: 4,
    wbsMainCol: 'Main_WBS_ID',
    wbsSubCol: 'Sub_WBS_ID'
  },
  'Permits': {
    tab: DB_CONFIG.TABS.PERMITS,
    module: 'Permits',
    idCol: 'Permit_ID',
    prefix: 'PMT',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Risks': {
    tab: DB_CONFIG.TABS.RISKS,
    module: 'Risks',
    idCol: 'Risk_ID',
    prefix: 'RSK',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Issues': {
    tab: DB_CONFIG.TABS.ISSUES,
    module: 'Issues',
    idCol: 'Issue_ID',
    prefix: 'ISS',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  },
  'Repository': {
    tab: DB_CONFIG.TABS.REPOSITORY,
    module: 'Repository',
    idCol: 'Repository_ID',
    prefix: 'REP',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: ''
  },
  'Approvals': {
    tab: DB_CONFIG.TABS.APPROVALS,
    module: 'Approvals',
    idCol: 'Approval_ID',
    prefix: 'APR',
    pad: 4,
    wbsMainCol: 'Related_Main_WBS_ID',
    wbsSubCol: 'Related_Sub_WBS_ID'
  }
  };
}

/**
 * Fetches all records for a given Project Controls registry tab, scoped to projectId,
 * along with WBS lookup lists and the user's module permissions.
 */

function apiGetProjectControlRegistry(projectId, registryKey) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');

  const ctx = assertPermission_(cfg.module, 'view', projectId);
  const pid = String(projectId).trim();

  const records = getTableRecords_(cfg.tab)
    .filter(r => String(r.Project_ID || '').trim() === pid)
    .map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(s => String(s.Project_ID || '').trim() === pid && !isTruthySheetFlag_(s.Is_Archived))
    .map(s => ({ id: s.Sub_WBS_ID, parentId: s.Parent_Main_WBS_ID, name: s.Task_Name }));

  const modPerms = ctx.permissions[cfg.module] || {};

  return {
    success: true,
    registryKey: registryKey,
    idCol: cfg.idCol,
    records: records,
    mainWbs: mainWbs,
    subWbs: subWbs,
    permissions: {
      create: Boolean(modPerms.create),
      edit: Boolean(modPerms.edit),
      delete: Boolean(modPerms.delete),
      approve: Boolean(modPerms.approve)
    }
  };
}

/**
 * Computes numeric & qualitative Risk Rating from Probability (1-5) and Impact (1-5).
 */

function computeRiskRatingLabel_(probVal, impactVal) {
  const mapScore = (v) => {
    const n = parseInt(v, 10);
    if (!isNaN(n) && n >= 1 && n <= 5) return n;
    const s = String(v || '').trim().toLowerCase();
    if (s.startsWith('1') || s === 'very low' || s === 'rare') return 1;
    if (s.startsWith('2') || s === 'low' || s === 'unlikely') return 2;
    if (s.startsWith('3') || s === 'medium' || s === 'moderate' || s === 'possible') return 3;
    if (s.startsWith('4') || s === 'high' || s === 'likely') return 4;
    if (s.startsWith('5') || s === 'very high' || s === 'critical' || s === 'almost certain') return 5;
    return 3;
  };

  const p = mapScore(probVal);
  const i = mapScore(impactVal);
  const score = p * i;

  let band = 'Low';
  if (score >= 15) band = 'Critical';
  else if (score >= 10) band = 'High';
  else if (score >= 5) band = 'Medium';

  return { score: score, label: score + ' - ' + band };
}

function getProjectControlFieldContract_(cfg) {
  const fields = (typeof PMS_DATABASE_SCHEMA_HEADERS_ !== 'undefined' && PMS_DATABASE_SCHEMA_HEADERS_[cfg.tab])
    ? PMS_DATABASE_SCHEMA_HEADERS_[cfg.tab]
    : null;
  if (!Array.isArray(fields) || !fields.length) {
    throw new Error('Project Controls field contract is unavailable for ' + cfg.tab + '. Save was rejected.');
  }
  return fields.slice();
}


function validateProjectControlRecord_(registryKey, record) {
  const requiredByRegistry = {
    Milestones: ['Milestone_Name'],
    Deliverables: ['Deliverable_Description'],
    Permits: ['Permit_Name', 'Government_Agency'],
    Risks: ['Risk_Description', 'Probability', 'Impact_Level'],
    Issues: ['Issue_Subject'],
    Repository: ['Repository_Name', 'Repository_URL'],
    Approvals: ['Approval_Description']
  };
  (requiredByRegistry[registryKey] || []).forEach(function (field) {
    if (!String(record[field] == null ? '' : record[field]).trim()) {
      throw new Error(field.replace(/_/g, ' ') + ' is required.');
    }
  });

  const enumFields = {
    Milestone_Status: ['Pending', 'In Progress', 'Completed', 'Delayed', 'Missed'],
    Approval_Status: ['Not Submitted', 'Under Internal Review', 'Submitted to Client', 'Approved', 'Approved with Comments', 'Rejected',
      'Pending Submission', 'Submitted', 'Under Review', 'Approved with Conditions'],
    General_Status: ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Delayed', 'Closed'],
    Permit_Status: ['Not Started', 'Preparing Docs', 'Submitted', 'Under Review', 'Approved', 'Issued', 'Expired', 'Rejected'],
    Current_Status: ['Open', 'Mitigating', 'Monitoring', 'Escalated', 'Closed'],
    Issue_Status: ['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'],
    Priority: ['Low', 'Medium', 'High', 'Critical'],
    Cloud_Storage_Provider: ['Google Drive', 'SharePoint', 'OneDrive', 'Dropbox', 'Box', 'Other'],
    Access_Classification: ['Internal Team', 'Client Shared', 'Confidential / Restricted', 'Public / Reference'],
    Approval_Category: ['Design / Technical', 'Budget / Change Order', 'Schedule Baseline', 'Procurement / Award', 'Contractual', 'Other']
  };
  Object.keys(enumFields).forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (value && enumFields[field].indexOf(value) === -1) {
      throw new Error('Unsupported ' + field.replace(/_/g, ' ') + ' value: ' + value);
    }
  });

  ['Probability', 'Impact_Level'].forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (value) {
      const score = parseInt(value, 10);
      if (!Number.isFinite(score) || score < 1 || score > 5) {
        throw new Error(field.replace(/_/g, ' ') + ' must be a supported value from 1 to 5.');
      }
    }
  });

  const dateFields = [
    'Baseline_Date', 'Forecast_Date', 'Actual_Date',
    'Internal_Submission_Date', 'Client_Submission_Date', 'Actual_Submission_Date',
    'Submission_Date', 'Expected_Approval_Date', 'Actual_Approval_Date',
    'Validity_Start_Date', 'Expiration_Date', 'Target_Resolution_Date',
    'Due_Date', 'Resolution_Date', 'Required_Approval_Date'
  ];
  dateFields.forEach(function (field) {
    const value = String(record[field] == null ? '' : record[field]).trim();
    if (!value) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(field.replace(/_/g, ' ') + ' must use a valid YYYY-MM-DD date.');
    }
    const parsed = new Date(value + 'T00:00:00Z');
    if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new Error(field.replace(/_/g, ' ') + ' is not a valid calendar date.');
    }
  });

  if (registryKey === 'Repository') {
    const url = String(record.Repository_URL || '').trim();
    if (!/^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(url)) {
      throw new Error('Repository URL must be a valid HTTP or HTTPS URL.');
    }
  }
}


function assertProjectControlWbsScope_(projectId, cfg, record, existing) {
  const mainField = cfg.wbsMainCol;
  const subField = cfg.wbsSubCol;
  if (!mainField) return;
  const mainId = String(record[mainField] || '').trim();
  const subId = subField ? String(record[subField] || '').trim() : '';
  const oldMainId = existing ? String(existing[mainField] || '').trim() : '';
  const oldSubId = existing && subField ? String(existing[subField] || '').trim() : '';
  if (mainId === oldMainId && subId === oldSubId) return;
  if (subId && !mainId) throw new Error('An Activity reference requires its parent Module reference.');

  let main = null;
  if (mainId) {
    main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
    if (!main || String(main.Project_ID || '').trim() !== projectId ||
        isTruthySheetFlag_(main.Is_Archived)) {
      throw new Error('The selected Module must be active and belong to the same Project.');
    }
  }
  if (subId) {
    const sub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subId);
    if (!sub || String(sub.Project_ID || '').trim() !== projectId ||
        isTruthySheetFlag_(sub.Is_Archived) ||
        String(sub.Parent_Main_WBS_ID || '').trim() !== mainId) {
      throw new Error('The selected Activity must be active and belong to the selected Module and Project.');
    }
  }
}


/**
 * Creates or updates a record in any Phase 7 Project Controls registry tab.
 */
function createProjectControlMutationContext_(operation, projectId, registryKey, recordId) {
  return { operation:String(operation || 'PROJECT_CONTROLS_REGISTRY_MUTATION'),
    projectId:String(projectId || '').trim(), registryKey:String(registryKey || '').trim(),
    recordId:String(recordId || '').trim(), completedStages:[], currentStage:'',
    writeAttempted:false, actorContext:null };
}
function runProjectControlMutationStep_(mutation, stageName, callback) {
  mutation.currentStage=String(stageName || 'Unspecified write stage');
  mutation.writeAttempted=true;
  const result=callback();
  mutation.completedStages.push(mutation.currentStage);
  mutation.currentStage='';
  return result;
}
function projectControlMutationFailureResult_(mutation, error) {
  const message=String(error && error.message || error || 'Unknown Project Controls registry mutation failure');
  if (!mutation || !mutation.writeAttempted) {
    return {success:false,partialFailure:false,outcome:'rejected',error:message};
  }
  let journaled=false;
  const details={Operation:mutation.operation,Project_ID:mutation.projectId,Registry_Key:mutation.registryKey,
    Record_ID:mutation.recordId,Completed_Stages:mutation.completedStages.slice(),
    Failed_Stage:mutation.currentStage || 'Unknown stage',Outcome:'UNCERTAIN'};
  try {
    writeAuditLog_(mutation.actorContext,'PROJECT_CONTROLS_REGISTRY_PARTIAL_FAILURE',
      mutation.registryKey || 'Project_Controls',mutation.recordId || mutation.projectId,null,details,
      'A Project Controls registry mutation failed after a write was attempted. Inspect the registry record and Audit_Logs before retrying.');
    journaled=true;
  } catch (auditError) { journaled=false; }
  return {success:false,partialFailure:true,outcome:'uncertain',operation:mutation.operation,
    projectId:mutation.projectId,registryKey:mutation.registryKey,recordId:mutation.recordId,
    completedStages:mutation.completedStages.slice(),failedStage:mutation.currentStage || 'Unknown stage',
    journaled:journaled,error:message};
}

function apiSaveProjectControlRecord(projectId, registryKey, payload) {
  const registryConfig = getControlsRegistryConfig_();
  const recordId=payload && payload[registryConfig[registryKey] && registryConfig[registryKey].idCol] || '';
  const mutation=createProjectControlMutationContext_(
    String(recordId || '').trim() ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY',
    projectId,registryKey,recordId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiSaveProjectControlRecordLocked_(projectId,registryKey,payload,mutation); }
    catch (error) { return projectControlMutationFailureResult_(mutation,error); }
  });
}

function apiSaveProjectControlRecordLocked_(projectId, registryKey, payload, mutation) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');
  payload = payload || {};
  if (typeof payload !== 'object' || Array.isArray(payload)) throw new Error('A record payload is required.');

  const pid = String(projectId).trim();
  const allowedFields = getProjectControlFieldContract_(cfg);
  const unknownFields = Object.keys(payload).filter(function (field) {
    return field !== '_rowIndex' && allowedFields.indexOf(field) === -1;
  });
  if (unknownFields.length) throw new Error('Unsupported fields for ' + registryKey + ': ' + unknownFields.join(', '));

  const rawId = String(payload[cfg.idCol] || '').trim();
  const existing = rawId ? findRecordRowById_(cfg.tab, cfg.idCol, rawId) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, registryKey + ' record');

  const ctx = assertPermission_(cfg.module, isUpdate ? 'edit' : 'create', pid);
  mutation = mutation || createProjectControlMutationContext_(isUpdate ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY', pid, registryKey, rawId);
  mutation.operation = isUpdate ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY';
  mutation.projectId = pid; mutation.registryKey = registryKey; mutation.recordId = rawId; mutation.actorContext = ctx;
  const recordId = isUpdate ? rawId : generateNextId_(cfg.tab, cfg.idCol, cfg.prefix, cfg.pad);
  mutation.recordId = recordId;

  const cleanRecord = Object.assign({}, existing || {});
  Object.keys(payload).forEach(function (field) {
    if (field !== '_rowIndex' && field !== cfg.idCol && field !== 'Project_ID') {
      cleanRecord[field] = payload[field];
    }
  });
  cleanRecord[cfg.idCol] = recordId;
  cleanRecord.Project_ID = pid;

  validateProjectControlRecord_(registryKey, cleanRecord);
  assertProjectControlWbsScope_(pid, cfg, cleanRecord, existing);

  if (registryKey === 'Risks') {
    const ratingInfo = computeRiskRatingLabel_(cleanRecord.Probability, cleanRecord.Impact_Level);
    cleanRecord.Risk_Rating = ratingInfo.label;
  }

  if (isUpdate) {
    const res = runProjectControlMutationStep_(mutation, 'Registry record updated', function () {
      return updateRecordById_(cfg.tab, cfg.idCol, recordId, cleanRecord);
    });
    runProjectControlMutationStep_(mutation, 'UPDATE_' + cfg.module.toUpperCase() + ' audit written', function () {
      return writeAuditLog_(ctx, 'UPDATE_' + cfg.module.toUpperCase(), cfg.module, recordId, res.previous, res.updated, 'Updated ' + registryKey + ' record');
    });
    return { success: true, record: res.updated };
  }
  runProjectControlMutationStep_(mutation, 'Registry record inserted', function () {
    return insertRecord_(cfg.tab, cleanRecord);
  });
  runProjectControlMutationStep_(mutation, 'CREATE_' + cfg.module.toUpperCase() + ' audit written', function () {
    return writeAuditLog_(ctx, 'CREATE_' + cfg.module.toUpperCase(), cfg.module, recordId, null, cleanRecord, 'Created ' + registryKey + ' record');
  });
  return { success: true, record: cleanRecord };
}

/**
 * Deletes a record from a Phase 7 Project Controls registry (requires Can_Delete permission)
 * and records the deleted snapshot in Audit_Logs.
 */

function apiDeleteProjectControlRecord(projectId, registryKey, recordId) {
  const mutation=createProjectControlMutationContext_('DELETE_PROJECT_CONTROL_REGISTRY',projectId,registryKey,recordId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiDeleteProjectControlRecordLocked_(projectId,registryKey,recordId,mutation); }
    catch (error) { return projectControlMutationFailureResult_(mutation,error); }
  });
}

function apiDeleteProjectControlRecordLocked_(projectId, registryKey, recordId, mutation) {
  const cfg = getControlsRegistryConfig_()[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId || !recordId) throw new Error('Project_ID and Record ID are required.');

  const pid = String(projectId).trim();
  const ctx = assertPermission_(cfg.module, 'delete', pid);

  const existing = findRecordRowById_(cfg.tab, cfg.idCol, recordId);
  if (!existing) throw new Error('Record not found: ' + recordId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Record does not belong to the active project.');
  }

  mutation = mutation || createProjectControlMutationContext_('DELETE_PROJECT_CONTROL_REGISTRY', pid, registryKey, recordId);
  mutation.projectId = pid; mutation.registryKey = registryKey; mutation.recordId = String(recordId); mutation.actorContext = ctx;
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(cfg.tab);
  runProjectControlMutationStep_(mutation, 'Registry record deleted', function () {
    sheet.deleteRow(existing._rowIndex);
    invalidateTableCache_(cfg.tab);
  });
  runProjectControlMutationStep_(mutation, 'DELETE_' + cfg.module.toUpperCase() + ' audit written', function () {
    return writeAuditLog_(ctx, 'DELETE_' + cfg.module.toUpperCase(), cfg.module, recordId, existing, null, 'Deleted ' + registryKey + ' record');
  });
  return { success: true, status: 'DELETED', entityType: registryKey, recordId: String(recordId), projectId: pid, operationId: Utilities.getUuid(), compensationStatus: 'NOT_REQUIRED' };
}

// ============================================================================
// PHASE 8: DAILY PROGRESS LOGS & WEEKLY PROJECT REPORTS
// ============================================================================

/**
 * Fetches Daily Progress Logs (Progress_Updates), Weekly Reports (Weekly_Reports),
 * and WBS/Activity reference options for a given project.
 */

function apiGetProgressAndWeeklyReports(projectId) {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const progCtx = assertPermission_('Progress', 'view', pid);
  // WBS lookup rows are a separate source domain; Progress.view alone does not grant WBS visibility.
  assertCompositeSourcePermissions_(progCtx, ['WBS_Schedule']);
  const canViewWeekly = Boolean(progCtx.permissions['Weekly_Reports'] && progCtx.permissions['Weekly_Reports'].view);

  const isTeamMember = normalizeRoleName_(progCtx.role) === 'Project Team Member';
  const logs = getTableRecords_(DB_CONFIG.TABS.PROGRESS_UPDATES)
    .filter(r => {
      if (String(r.Project_ID || '').trim() !== pid) return false;
      if (!isTeamMember) return true;
      const owner = String(r.Submitted_By_Email || '').trim().toLowerCase();
      const legacyMatch = String(r.Submitted_By || '').toLowerCase().indexOf(String(progCtx.email || '').toLowerCase()) !== -1;
      return owner ? owner === String(progCtx.email || '').trim().toLowerCase() : legacyMatch;
    })
    .map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    })
    .sort((a, b) => String(b.Log_Date || '').localeCompare(String(a.Log_Date || '')) || String(b.Log_ID || '').localeCompare(String(a.Log_ID || '')));

  let weeklyReports = [];
  if (canViewWeekly) {
    weeklyReports = getTableRecords_(DB_CONFIG.TABS.WEEKLY_REPORTS)
      .filter(r => String(r.Project_ID || '').trim() === pid)
      .map(normalizeWeeklyReportRecord_)
      .sort((a, b) => String(b.Reporting_Week || '').localeCompare(String(a.Reporting_Week || '')) || String(b.Report_ID || '').localeCompare(String(a.Report_ID || '')));
  }

  const proj = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!proj) throw new Error('Project not found: ' + pid);
  const progressMethod = normalizeProgressMethod_(proj.Progress_Method);
  const mainWbsRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived));
  const subWbsRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(s => String(s.Project_ID || '').trim() === pid && !isTruthySheetFlag_(s.Is_Archived));
  const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(a => String(a.Project_ID || '').trim() === pid && !isTruthySheetFlag_(a.Is_Archived));
  const progressProjection = buildProjectWbsProgressProjection_(proj, mainWbsRows, subWbsRows, taskRows);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(proj, mainWbsRows, subWbsRows, taskRows, progressProjection);
  const mainWbs = mainWbsRows.map(m => {
    const id = String(m.Main_WBS_ID || '').trim();
    const summary = progressSummary.modules[id] || null;
    return { id: m.Main_WBS_ID, name: m.Module_Name,
      measurementMethod: m.Progress_Measurement_Method || '',
      actualPct: progressSummary.available && summary ? summary.actual : null,
      plannedPct: progressSummary.available && summary ? summary.planned : null };
  });
  const subWbs = subWbsRows.map(s => {
    const effective = progressSummary.activities[String(s.Sub_WBS_ID || '').trim()];
    const leafProgress = progressProjection.subProgressById[String(s.Sub_WBS_ID || '').trim()];
    return {
      id: s.Sub_WBS_ID, parentId: s.Parent_Main_WBS_ID, name: s.Task_Name,
      measurementMethod: s.Progress_Measurement_Method || '', targetQty: Number(s.Target_Quantity) || 0,
      actualQty: Number(s.Actual_Quantity) || 0, uom: s.Unit_Of_Measure || '',
      actualPct: progressSummary.available
        ? (effective ? effective.actual : (leafProgress === undefined ? Number(s.Actual_Progress) || 0 : Number(leafProgress)))
        : null,
      plannedPct: progressSummary.available ? (effective ? effective.planned : Number(s.Planned_Progress) || 0) : null
    };
  });

  const allActivities = taskRows.map(a => {
    const effectiveProgress = getEffectiveTaskActualProgress_(a, progressMethod);
    return {
      id: a.Activity_ID,
      name: a.Activity_Name,
      mainWbsId: a.Main_WBS_ID,
      subWbsId: a.Sub_WBS_ID,
      targetQty: Number(a.Target_Quantity) || 0,
      actualQty: Number(a.Actual_Quantity) || 0,
      uom: a.Unit_Of_Measure || '',
      measurementMethod: a.Progress_Measurement_Method || '',
      actualPct: progressSummary.available ? effectiveProgress : null,
      plannedPct: progressSummary.available ? (Number(a.Planned_Progress) || 0) : null,
      isOrphan: (progressProjection.orphanTaskIds || []).indexOf(String(a.Activity_ID || '')) !== -1,
      status: a.Status || 'Not Started'
    };
  });
  const activities = allActivities.filter(a =>
    ['Not Started', 'In Progress'].indexOf(String(a.status).trim()) !== -1 && Number(a.actualPct) < 100);

  const progPerms = progCtx.permissions['Progress'] || {};
  const wkPerms = progCtx.permissions['Weekly_Reports'] || {};

  return {
    success: true,
    project: proj ? {
      Project_ID: proj.Project_ID,
      Project_Name: proj.Project_Name,
      Client: proj.Client,
      Project_Manager: proj.Project_Manager,
      Overall_Planned_Progress: progressSummary.available ? progressSummary.overallPlanned : null,
      Overall_Actual_Progress: progressSummary.available ? progressSummary.overallActual : null,
      Progress_Data_Quality: progressSummary.available ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
      Progress_Unavailable_Reason: progressSummary.available ? '' : String(progressSummary.reason || 'PROJECT_PROGRESS_UNAVAILABLE'),
      Project_Status: proj.Project_Status,
      Project_Health: proj.Project_Health,
      Progress_Method: progressMethod,
      Rollup_Weight_Basis: getProjectRollupWeightBasis_(proj)
    } : null,
    logs: logs,
    weeklyReports: weeklyReports,
    mainWbs: mainWbs,
    subWbs: subWbs,
    activities: activities,
    // Keep the full active Task set for existing Progress Log edit resolution; new-entry choices stay filtered.
    allActivities: allActivities,
    wbsHierarchyDepth: 2,
    permissions: {
      // Mirror the privileged-WBS edit gate in the Project Progress UI; mutation APIs revalidate it under lock.
      progressCreate: Boolean(progPerms.create),
      progressDelete: Boolean(progPerms.delete || (isTeamMember && progPerms.edit)),
      progressEdit: Boolean(progPerms.edit),
      wbsStructureEdit: Boolean(typeof isPrivilegedProjectRole_ === 'function' && isPrivilegedProjectRole_(progCtx.role) && progCtx.permissions['WBS_Structure'] && progCtx.permissions['WBS_Structure'].edit),
      wbsScheduleEdit: Boolean(progCtx.permissions['WBS_Schedule'] && progCtx.permissions['WBS_Schedule'].edit),
      wbsPrivileged: Boolean(typeof isPrivilegedProjectRole_ === 'function' && isPrivilegedProjectRole_(progCtx.role)),
      progressApprove: Boolean(progPerms.approve),
      progressExport: Boolean(progPerms.export),
      weeklyView: canViewWeekly,
      weeklyCreate: Boolean(wkPerms.create),
      weeklyEdit: Boolean(wkPerms.edit),
      weeklyDelete: Boolean(wkPerms.delete),
      weeklyExport: Boolean(wkPerms.export)
    }
  };
}

/**
 * Creates or updates a Daily Progress Log entry in Progress_Updates.
 * If applyToActivityAndRollup is true (or status is Approved), updates the linked Activity
 * and recalculates project weighted progress.
 */

function auditProgressLogMutationPartialFailure_(ctx, action, logId, stage, recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted, previousRecord, attemptedRecord, persistedRecord, persistedReadSucceeded, originalError) {
  try {
    const persistedClean = persistedRecord ? Object.assign({}, persistedRecord) : null;
    if (persistedClean) delete persistedClean._rowIndex;
    writeAuditLog_(ctx, action, 'Progress', logId, previousRecord || null, {
      Persistence_Stage: stage,
      Record_Write_Attempted: Boolean(recordWriteAttempted),
      Record_Write_Completed: Boolean(recordWriteCompleted),
      Primary_Audit_Completed: Boolean(primaryAuditCompleted),
      Persisted_Record_Readable: Boolean(persistedReadSucceeded),
      Persisted_Record: persistedClean,
      Attempted_Record: attemptedRecord || null,
      Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, action === 'PROGRESS_LOG_REVIEW_PARTIAL_FAILURE'
      ? 'Progress Log review persistence/audit did not complete cleanly; inspect Approval_Status and audit history before retrying.'
      : 'Progress Log save persistence/audit did not complete cleanly; inspect the Log_ID and persisted row before retrying.');
  } catch (auditError) {
    // Preserve the original Progress Log write/audit failure.
  }
}


function apiSaveProgressLog(projectId, payload, applyToSchedule) {
  return withWbsExecutionMutationLock_(function () {
    return apiSaveProgressLogLocked_(projectId, payload, applyToSchedule);
  });
}


function apiSaveProgressLogLocked_(projectId, payload, applyToSchedule) {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const rawId = String(payload.Log_ID || '').trim();
  const existing = rawId ? findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', rawId) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) {
    assertRecordProjectOwnership_(existing, pid, 'Progress log');
    if (String(existing.Approval_Status || 'Submitted') !== 'Submitted') {
      throw new Error('Approved or Rejected Progress Logs are immutable. Submit a new correction log referencing the original Log_ID.');
    }
  }

  const ctx = assertPermission_('Progress', isUpdate ? 'edit' : 'create', pid);
  const isTeamMember = normalizeRoleName_(ctx.role) === 'Project Team Member';
  if (isTeamMember && isUpdate) {
    const submittedByMatch = String(existing.Submitted_By || '').match(/\(([^)]+@[^)]+)\)/);
    const ownerEmail = String(existing.Submitted_By_Email || '').trim().toLowerCase() || (submittedByMatch ? submittedByMatch[1].toLowerCase() : '');
    if (!ownerEmail || ownerEmail.toLowerCase() !== String(ctx.email).toLowerCase()) throw new Error('You may edit only your own Daily Progress Logs.');
    if (['Approved', 'Rejected'].indexOf(String(existing.Approval_Status || 'Submitted')) !== -1) throw new Error('Reviewed Daily Progress Logs cannot be edited by Project Team Members.');
  }

  const logDate = String(payload.Log_Date || '').trim() || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const rawQuantity = payload.Quantity_Accomplished;
  const rawReportedPercent = payload.Reported_Progress_Pct;
  let qtyDone = rawQuantity !== '' && rawQuantity !== undefined ? Number(rawQuantity) : 0;
  let pctVal = rawReportedPercent !== '' && rawReportedPercent !== undefined
    ? Math.min(100, Math.max(0, Number(rawReportedPercent) || 0)) : 0;

  let progressActivity = null;
  if (payload.Main_WBS_ID) assertRecordProjectOwnership_(findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID), pid, 'Progress Main WBS');
  let progressSub = null;
  if (payload.Sub_WBS_ID) {
    if (!payload.Main_WBS_ID) throw new Error('Select a Module before selecting an Activity.');
    progressSub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', payload.Sub_WBS_ID);
    assertRecordProjectOwnership_(progressSub, pid, 'Progress Sub WBS');
    if (payload.Main_WBS_ID && String(progressSub.Parent_Main_WBS_ID || '') !== String(payload.Main_WBS_ID)) throw new Error('Selected Activity does not belong to the selected Module.');
  }
  if (!payload.Sub_WBS_ID && !payload.Activity_ID) {
    throw new Error('Select an Activity or Task for a Daily Progress Log. For a Module without Activities, use Update WBS Progress to record its leaf progress.');
  }
  if (!isUpdate && !payload.Activity_ID && payload.Sub_WBS_ID) {
    const submissionMode = getActivityExecutionState_(pid, payload.Sub_WBS_ID);
    if (!submissionMode || submissionMode.mode !== 'LEAF_ACTIVITY') {
      throw new Error(submissionMode && submissionMode.mode === 'INVALID_PARENT_CHAIN' ? 'This Activity has Tasks with invalid parent references. Reconcile them before submitting an Activity-level Progress Log.' : 'Activity-only Progress Logs are allowed only while the Activity has no active Tasks. Select a Task instead.');
    }
  }
  if (payload.Activity_ID) {
    progressActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', payload.Activity_ID);
    assertRecordProjectOwnership_(progressActivity, pid, 'Progress activity');
    // Validate the strict Task → Activity → Module parent chain.
    const activitySubWbsId = String(progressActivity.Sub_WBS_ID || '').trim();
    const selectedSubWbsId = String(payload.Sub_WBS_ID || '').trim();
    const activityMainWbsId = String(progressActivity.Main_WBS_ID || '').trim();
    const selectedMainWbsId = String(payload.Main_WBS_ID || '').trim();

    if (!activitySubWbsId) throw new Error('This Task has no Activity parent. Assign it to an Activity before submitting or applying progress.');
    if (!selectedSubWbsId || activitySubWbsId !== selectedSubWbsId || !progressSub ||
        String(progressSub.Sub_WBS_ID || '').trim() !== activitySubWbsId) {
      throw new Error('Selected Task does not belong to the selected Activity.');
    }
    if (!selectedMainWbsId || activityMainWbsId !== selectedMainWbsId) {
      throw new Error('Selected Task does not belong to the selected Module.');
    }
    if (selectedMainWbsId && activityMainWbsId && activityMainWbsId !== selectedMainWbsId) {
      throw new Error('Selected Task does not belong to the selected Module.');
    }
    if (['Completed', 'Closed'].indexOf(String(progressActivity.Status || '').trim()) !== -1 || Number(progressActivity.Actual_Progress || 0) >= 100) throw new Error('Completed activities cannot be selected for a new Daily Progress Log.');
    if (!['Not Started', 'In Progress'].includes(String(progressActivity.Status || '').trim())) throw new Error('Only Not Started or In Progress activities can be selected.');
  }
  const evidenceReference = String(payload.Evidence_Reference || (existing && existing.Evidence_Reference) || '').trim();
  const correctionOfLogId = String(payload.Correction_Of_Log_ID || '').trim();
  if (correctionOfLogId) {
    if (isUpdate) throw new Error('A correction must be submitted as a new Progress Log, not by editing an existing log.');
    const originalLog = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', correctionOfLogId);
    if (!originalLog || String(originalLog.Project_ID || '').trim() !== pid) throw new Error('The referenced original Progress Log was not found in this project.');
    if (!['Approved', 'Rejected'].includes(String(originalLog.Approval_Status || ''))) throw new Error('A correction may reference only an Approved or Rejected original Progress Log.');
    if (String(originalLog.Main_WBS_ID || '') !== String(payload.Main_WBS_ID || '') ||
        String(originalLog.Sub_WBS_ID || '') !== String(payload.Sub_WBS_ID || '') ||
        String(originalLog.Activity_ID || '') !== String(payload.Activity_ID || '')) {
      throw new Error('A correction must retain the original Progress Log execution scope.');
    }
  }
  const measurementTarget = progressActivity || progressSub;
  if (measurementTarget) {
    const targetType = progressActivity ? 'TASK' : 'ACTIVITY';
    const measurementMethod = getProgressMeasurementMethod_(measurementTarget);
    if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY) {
      if (rawQuantity === '' || rawQuantity === undefined || !Number.isFinite(Number(rawQuantity)) || Number(rawQuantity) < 0) {
        throw new Error('Quantity-based Progress Logs require a finite, non-negative cumulative Quantity Accomplished value.');
      }
      qtyDone = Number(rawQuantity);
      const quantityCheck = validateProgressMeasurement_(Object.assign({}, measurementTarget, { Actual_Quantity: qtyDone }), targetType);
      if (!quantityCheck.valid) throw new Error(quantityCheck.message);
      pctVal = quantityCheck.progress;
    } else if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL || measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE) {
      if (rawReportedPercent === '' || rawReportedPercent === undefined || !Number.isFinite(Number(rawReportedPercent))) {
        throw new Error('This progress measurement method requires an explicit numeric reported percentage.');
      }
      pctVal = Number(rawReportedPercent);
      const check = validateProgressMeasurement_(Object.assign({}, measurementTarget, { Actual_Progress: pctVal }), targetType, {
        requireEvidence: true, evidenceReference: evidenceReference, notes: payload.Notes,
        evidenceSubmitted: Boolean(evidenceReference || String(payload.Notes || '').trim())
      });
      if (!check.valid) throw new Error(check.message);
    } else if (measurementMethod !== PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) {
      throw new Error('The selected progress measurement method is not available for Progress Log submission.');
    }
  }
  // Owner-approved WP-SI05 policy: every role saves evidence as Submitted only.
  // Review decisions are exclusively performed by apiReviewProgressLogLocked_.
  const statusVal = 'Submitted';

  const logId = isUpdate ? rawId : generateNextId_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', 'LOG', 4);

  const record = {
    Log_ID: logId,
    Project_ID: pid,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Sub_WBS_ID: String(payload.Sub_WBS_ID || '').trim(),
    Activity_ID: String(payload.Activity_ID || '').trim(),
    Log_Date: logDate,
    Quantity_Accomplished: qtyDone,
    Reported_Progress_Pct: pctVal,
    Submitted_By: existing ? String(existing.Submitted_By || '') : (ctx.user.fullName + ' (' + ctx.user.email + ')'),
    Submitted_By_Email: existing ? String(existing.Submitted_By_Email || '').trim().toLowerCase() : String(ctx.email || '').trim().toLowerCase(),
    Approval_Status: statusVal,
    Approved_By: '',
    Notes: (correctionOfLogId ? '[Correction of ' + correctionOfLogId + '] ' : '') + String(payload.Notes || '').trim(),
    Evidence_Reference: evidenceReference
  };

  let prevClean = null;
  if (existing) {
    prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
  }

  let saveStage = 'PROGRESS_LOG_RECORD_WRITE';
  let recordWriteAttempted = false;
  let recordWriteCompleted = false;
  let primaryAuditCompleted = false;
  try {
    recordWriteAttempted = true;
    if (isUpdate) {
      updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, record);
    } else {
      insertRecord_(DB_CONFIG.TABS.PROGRESS_UPDATES, record);
    }
    recordWriteCompleted = true;
    saveStage = 'PROGRESS_LOG_PRIMARY_AUDIT';
    if (isUpdate) {
      writeAuditLog_(ctx, 'UPDATE_PROGRESS_LOG', 'Progress', logId, prevClean, record, 'Updated daily progress log');
    } else {
      writeAuditLog_(ctx, 'CREATE_PROGRESS_LOG', 'Progress', logId, null, record, 'Submitted daily progress log');
    }
    primaryAuditCompleted = true;
  } catch (saveError) {
    let persistedRecord = null;
    let persistedReadSucceeded = false;
    try {
      persistedRecord = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
      persistedReadSucceeded = true;
    } catch (readError) {
      // Preserve an unknown persisted outcome; never retry or compensate speculatively.
    }
    auditProgressLogMutationPartialFailure_(ctx, 'PROGRESS_LOG_SAVE_PARTIAL_FAILURE', logId,
      saveStage, recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted,
      prevClean, record, persistedRecord, persistedReadSucceeded, saveError);
    throw saveError;
  }

  // Submission is evidence only. Schedule application is exclusively handled
  // by the separately permission-checked Progress Log review endpoint.
  return { success: true, log: record, rollupSummary: null };
}

/**
 * Approves or rejects a Daily Progress Log (requires Progress approve permission).
 * Optionally applies approved progress to the linked Activity and recalculates project roll-up.
 */

/**
 * Returns true when the audit trail records a successful application of this log.
 */
function hasProgressLogBeenApplied_(logId) {
  const id = String(logId || '').trim();
  if (!id) return false;
  return (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).some(function (row) {
    return String(row.Action || '') === 'APPLY_PROGRESS_LOG' && String(row.Record_ID || '').trim() === id;
  });
}

function apiDeleteProgressLog(projectId, logId, reason) {
  return withWbsExecutionMutationLock_(function () {
    return apiDeleteProgressLogLocked_(projectId, logId, reason);
  });
}

function apiDeleteProgressLogLocked_(projectId, logId, reason) {
  if (!projectId || !logId) throw new Error('Project_ID and Log_ID are required.');
  const pid = String(projectId).trim();
  const id = String(logId).trim();
  const ctx = assertPermission_('Progress', 'edit', pid);
  const isTeamMember = normalizeRoleName_(ctx.role) === 'Project Team Member';
  if (!isTeamMember) assertPermission_('Progress', 'delete', pid);
  const existing = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', id);
  if (!existing) throw new Error('Progress Log not found: ' + id);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Progress Log does not belong to the active Project.');
  }
  if (String(existing.Approval_Status || 'Submitted') !== 'Submitted') {
    throw new Error('Only unreviewed Submitted Progress Logs may be deleted. Approved and Rejected logs are immutable evidence.');
  }
  if (hasProgressLogBeenApplied_(id)) {
    throw new Error('This Progress Log has already been applied to schedule progress and cannot be deleted. Submit a correction log instead.');
  }
  if (isTeamMember) {
    const submittedByMatch = String(existing.Submitted_By || '').match(/\(([^)]+@[^)]+)\)/);
    const ownerEmail = String(existing.Submitted_By_Email || '').trim().toLowerCase() ||
      (submittedByMatch ? submittedByMatch[1].toLowerCase() : '');
    if (!ownerEmail || ownerEmail !== String(ctx.email || '').trim().toLowerCase()) {
      throw new Error('You may delete only your own Submitted Daily Progress Logs.');
    }
  }

  const previous = Object.assign({}, existing);
  delete previous._rowIndex;
  let recordWriteAttempted = false;
  let recordWriteCompleted = false;
  let primaryAuditCompleted = false;
  let deleteStage = 'PROGRESS_LOG_ROW_DELETE';
  try {
    recordWriteAttempted = true;
    deleteRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', id);
    recordWriteCompleted = true;
    deleteStage = 'PROGRESS_LOG_DELETE_AUDIT';
    writeAuditLog_(ctx, 'DELETE_PROGRESS_LOG', 'Progress', id, previous, null,
      String(reason || 'Deleted unreviewed Submitted Progress Log').trim());
    primaryAuditCompleted = true;
  } catch (deleteError) {
    let persistedRecord = null;
    let persistedReadSucceeded = false;
    try {
      persistedRecord = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', id);
      persistedReadSucceeded = true;
    } catch (readError) {
      // Preserve an unknown outcome; never retry or recreate a record speculatively.
    }
    try {
      const persistedClean = persistedRecord ? Object.assign({}, persistedRecord) : null;
      if (persistedClean) delete persistedClean._rowIndex;
      writeAuditLog_(ctx, 'PROGRESS_LOG_DELETE_PARTIAL_FAILURE', 'Progress', id, previous, {
        Persistence_Stage: deleteStage,
        Record_Write_Attempted: recordWriteAttempted,
        Record_Write_Completed: recordWriteCompleted,
        Primary_Audit_Completed: primaryAuditCompleted,
        Persisted_Record_Readable: persistedReadSucceeded,
        Persisted_Record: persistedClean,
        Original_Error: String(deleteError && deleteError.message || deleteError || 'Unknown error')
      }, 'Progress Log deletion/audit did not complete cleanly; inspect the Log_ID and audit history before retrying.');
    } catch (auditError) {
      // Preserve the original deletion/audit failure.
    }
    throw deleteError;
  }
  return { success: true, status: 'DELETED', logId: id, projectId: pid };
}

function apiReviewProgressLog(projectId, logId, decision, applyToSchedule) {
  return withWbsExecutionMutationLock_(function () {
    return apiReviewProgressLogLocked_(projectId, logId, decision, applyToSchedule);
  });
}


function auditProgressLogSkippedApplicationAuditFailure_(ctx, projectId, logId, application, originalError) {
  try {
    writeAuditLog_(ctx, 'PROGRESS_LOG_SKIP_AUDIT_FAILED', 'Progress', logId, null, {
      Project_ID: projectId,
      Approval_Status: 'Approved',
      Application_Requested: true,
      Application_Applied: false,
      Application_Reason: String(application && application.reason || 'application_not_performed'),
      Target_Type: String(application && application.targetType || ''),
      Target_ID: String(application && application.targetId || ''),
      Stale: Boolean(application && application.stale),
      Latest_Applied_Log_Date: String(application && application.latestAppliedLogDate || ''),
      Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
    }, 'Progress Log application was intentionally skipped; the skip audit failed. Inspect the existing Progress Log and Audit_Logs before retrying.');
  } catch (auditError) {
    // Preserve the original skip-audit failure.
  }
}


function apiReviewProgressLogLocked_(projectId, logId, decision, applyToSchedule) {
  if (!projectId || !logId) throw new Error('Project_ID and Log_ID are required.');
  const pid = String(projectId).trim();
  const ctx = assertPermission_('Progress', 'approve', pid);

  const normalized = String(decision || '').trim();
  if (!['Approved', 'Rejected'].includes(normalized)) {
    throw new Error('Decision must be Approved or Rejected.');
  }

  const existing = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
  if (!existing) throw new Error('Progress log not found: ' + logId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Progress log does not belong to the active project.');
  }
  if (String(existing.Approval_Status || 'Submitted') !== 'Submitted') {
    throw new Error('Only Submitted Progress Logs can be reviewed. Reviewed evidence is immutable.');
  }
  if (normalized === 'Rejected' && hasProgressLogBeenApplied_(logId)) {
    throw new Error('An applied Progress Log cannot be rejected. Submit and approve a separate correction log; do not roll back execution history speculatively.');
  }

  const prevClean = Object.assign({}, existing);
  delete prevClean._rowIndex;

  const patch = {
    Approval_Status: normalized,
    Approved_By: ctx.user.fullName + ' (' + ctx.user.email + ')'
  };

  let res = null;
  let updatedClean = null;
  let reviewStage = 'PROGRESS_LOG_REVIEW_WRITE';
  let recordWriteAttempted = false;
  let recordWriteCompleted = false;
  let primaryAuditCompleted = false;
  try {
    recordWriteAttempted = true;
    res = updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, patch);
    recordWriteCompleted = true;
    updatedClean = Object.assign({}, res.updated);
    delete updatedClean._rowIndex;

    reviewStage = 'PROGRESS_LOG_REVIEW_PRIMARY_AUDIT';
    writeAuditLog_(ctx, 'REVIEW_PROGRESS_LOG', 'Progress', logId, prevClean, updatedClean, 'Progress log ' + normalized);
    primaryAuditCompleted = true;
  } catch (reviewError) {
    let persistedRecord = updatedClean;
    let persistedReadSucceeded = Boolean(updatedClean);
    if (!persistedReadSucceeded) {
      try {
        persistedRecord = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
        persistedReadSucceeded = true;
      } catch (readError) {
        // Approval state remains unknown; do not apply the log or speculate with rollback.
      }
    }
    auditProgressLogMutationPartialFailure_(ctx, 'PROGRESS_LOG_REVIEW_PARTIAL_FAILURE', logId,
      reviewStage, recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted,
      prevClean, Object.assign({ Log_ID: logId }, patch), persistedRecord, persistedReadSucceeded, reviewError);
    throw reviewError;
  }

  let rollupSummary = null;
  let application = null;
  if (normalized === 'Approved' && applyToSchedule) {
    try {
      application = applyApprovedProgressLogToExecutionTarget_(ctx, pid, updatedClean);
    } catch (applicationError) {
      // Approval remains a review decision; a failed schedule application is
      // retained as evidence and must be visible in the existing audit trail.
      try {
        writeAuditLog_(ctx, 'PROGRESS_LOG_APPLICATION_FAILED', 'Progress', logId,
          updatedClean, {
            Approval_Status: normalized,
            Application_Requested: true,
            Application_Applied: false,
            Application_Error: String(applicationError && applicationError.message || applicationError)
          }, 'Approved Progress Log could not be applied to the execution target.');
      } catch (auditError) {
        // Preserve the original application failure for the caller.
      }
      throw applicationError;
    }
    rollupSummary = application && application.rollupSummary ? application.rollupSummary : null;
    if (application && application.applied !== true) {
      const applicationReason = String(application.reason || 'application_not_performed');
      try {
        writeAuditLog_(ctx, 'SKIP_PROGRESS_LOG_APPLICATION', 'Progress', logId, updatedClean, {
          Approval_Status: normalized,
          Application_Requested: true,
          Application_Applied: false,
          Application_Reason: applicationReason,
          Target_Type: String(application.targetType || ''),
          Target_ID: String(application.targetId || ''),
          Stale: Boolean(application.stale),
          Latest_Applied_Log_Date: String(application.latestAppliedLogDate || '')
        }, 'Approved Progress Log retained as evidence; schedule application skipped: ' + applicationReason);
      } catch (skipAuditError) {
        auditProgressLogSkippedApplicationAuditFailure_(ctx, pid, logId, application, skipAuditError);
        throw skipAuditError;
      }
    }
  }

  return { success: true, log: updatedClean, rollupSummary: rollupSummary, application: application };
}

/**
 * Creates or updates a Weekly Project Report in Weekly_Reports.
 */
/**
 * Reads prior successful Progress Log applications from the existing Audit_Logs
 * table. This is schema-neutral and provides a durable idempotency/order record.
 */

function getProgressLogApplicationAuditState_(targetType, targetId, logId) {
  const rows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  const targetKey = String(targetType || '') + ':' + String(targetId || '');
  let latest = null;
  let alreadyApplied = false;
  rows.forEach(function (row) {
    if (String(row.Action || '') !== 'APPLY_PROGRESS_LOG') return;
    const appliedLogId = String(row.Record_ID || '').trim();
    if (logId && appliedLogId === String(logId).trim()) alreadyApplied = true;
    let value = {};
    try { value = JSON.parse(String(row.Updated_Value || '{}')); } catch (e) { return; }
    if (String(value.Target_Type || '') + ':' + String(value.Target_ID || '') !== targetKey) return;
    const date = String(value.Log_Date || '').trim();
    if (date && (!latest || date > latest.logDate)) latest = { logDate: date, logId: appliedLogId };
  });
  return { alreadyApplied: alreadyApplied, latest: latest };
}

/**
 * Applies an approved cumulative Progress Log to its current execution owner.
 * Activity-only logs stay historical evidence if Tasks have since been added.
 */

function auditProgressLogApplicationPartialFailure_(ctx, projectId, logId, stage, targetType, targetId, previousRecord, attemptedPatch, persistedRecord, persistedReadSucceeded, rollupCompleted, originalError) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE', 'Progress', logId,
      clean(previousRecord), {
        Project_ID: projectId,
        Persistence_Stage: stage,
        Target_Type: targetType,
        Target_ID: targetId,
        Attempted_Target_Update: clean(attemptedPatch),
        Persisted_Target: clean(persistedRecord),
        Persisted_Target_Readable: Boolean(persistedReadSucceeded),
        Rollup_Completed: Boolean(rollupCompleted),
        Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
      }, 'Approved Progress Log application did not complete cleanly; reconcile the execution target and Project roll-up before retrying.');
  } catch (auditError) {
    // Preserve the original Progress Log application failure.
  }
}


function applyApprovedProgressLogToExecutionTarget_(ctx, projectId, log) {
  const pid = String(projectId || '').trim();
  const logId = String(log && log.Log_ID || '').trim();
  if (!pid || !logId) throw new Error('Project and Progress Log identifiers are required for application.');
  if (String(log.Approval_Status || '') !== 'Approved') return { applied: false, reason: 'not_approved' };

  const logDate = String(log.Log_Date || '').trim();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(logDate) ? new Date(logDate + 'T00:00:00Z') : null;
  if (!parsedDate || isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== logDate) {
    throw new Error('Progress Log Date must be a valid YYYY-MM-DD date before it can be applied.');
  }

  const taskId = String(log.Activity_ID || '').trim();
  const subId = String(log.Sub_WBS_ID || '').trim();
  let targetType = '', targetId = '', targetRecord = null, targetTable = '', targetIdColumn = '';

  if (taskId) {
    targetRecord = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', taskId);
    if (!targetRecord || String(targetRecord.Project_ID || '').trim() !== pid || isTruthySheetFlag_(targetRecord.Is_Archived)) return { applied: false, reason: 'task_not_active' };
    const mainId = String(targetRecord.Main_WBS_ID || '').trim();
    const logMainId = String(log.Main_WBS_ID || '').trim();
    if (!logMainId || logMainId !== mainId) return { applied: false, reason: 'task_parent_module_mismatch' };
    const main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
    if (!main || String(main.Project_ID || '').trim() !== pid || isTruthySheetFlag_(main.Is_Archived)) return { applied: false, reason: 'task_parent_module_not_active' };
    const actualSubId = String(targetRecord.Sub_WBS_ID || '').trim();
    if (actualSubId) {
      const sub = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', actualSubId);
      if (!sub || String(sub.Project_ID || '').trim() !== pid || isTruthySheetFlag_(sub.Is_Archived) ||
          String(sub.Parent_Main_WBS_ID || '').trim() !== mainId || subId !== actualSubId) return { applied: false, reason: 'task_parent_activity_not_active' };
    } else return { applied: false, reason: 'task_parent_activity_missing' };
    targetType = 'TASK'; targetId = taskId; targetTable = DB_CONFIG.TABS.ACTIVITIES; targetIdColumn = 'Activity_ID';
  } else if (subId) {
    targetRecord = findRecordRowById_(DB_CONFIG.TABS.SUB_WBS, 'Sub_WBS_ID', subId);
    if (!targetRecord || String(targetRecord.Project_ID || '').trim() !== pid || isTruthySheetFlag_(targetRecord.Is_Archived)) return { applied: false, reason: 'activity_not_active' };
    const mainId = String(targetRecord.Parent_Main_WBS_ID || '').trim();
    if (String(log.Main_WBS_ID || '').trim() !== mainId) return { applied: false, reason: 'activity_parent_module_mismatch' };
    const main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
    if (!main || String(main.Project_ID || '').trim() !== pid || isTruthySheetFlag_(main.Is_Archived)) return { applied: false, reason: 'activity_parent_module_not_active' };
    const executionState = getActivityExecutionState_(pid, subId);
    if (!executionState || executionState.mode !== 'LEAF_ACTIVITY') return { applied: false, reason: 'activity_is_task_bearing_historical_log_only' };
    targetType = 'ACTIVITY_LEAF'; targetId = subId; targetTable = DB_CONFIG.TABS.SUB_WBS; targetIdColumn = 'Sub_WBS_ID';
  } else return { applied: false, reason: 'no_execution_target' };

  const auditState = getProgressLogApplicationAuditState_(targetType, targetId, logId);
  if (auditState.alreadyApplied) return { applied: false, alreadyApplied: true, reason: 'log_already_applied' };
  if (auditState.latest && logDate < auditState.latest.logDate) return { applied: false, stale: true, reason: 'older_than_latest_applied_log', latestAppliedLogDate: auditState.latest.logDate };

  let pctVal = Number(log.Reported_Progress_Pct);
  const qtyDone = Number(log.Quantity_Accomplished);
  const measurementMethod = getProgressMeasurementMethod_(targetRecord);
  if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY) {
    const quantityCheck = validateProgressMeasurement_(Object.assign({}, targetRecord, { Actual_Quantity: qtyDone }), targetType);
    if (!quantityCheck.valid) throw new Error(quantityCheck.message);
    pctVal = quantityCheck.progress;
  } else if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL) {
    const manualCheck = validateProgressMeasurement_(Object.assign({}, targetRecord, { Actual_Progress: pctVal }), targetType, {
      requireEvidence: true, evidenceReference: log.Evidence_Reference, notes: log.Notes
    });
    if (!manualCheck.valid) throw new Error(manualCheck.message);
  } else if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE) {
    const milestoneCheck = validateProgressMeasurement_(Object.assign({}, targetRecord, { Actual_Progress: pctVal }), targetType, {
      evidenceApproved: true
    });
    if (!milestoneCheck.valid || !String(log.Evidence_Reference || log.Notes || '').trim()) {
      throw new Error(milestoneCheck.message || 'Binary milestone completion requires approved supporting evidence.');
    }
  } else if (measurementMethod !== PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) {
    throw new Error('The selected progress measurement method cannot be applied.');
  }
  if (!Number.isFinite(pctVal) || pctVal < 0 || pctVal > 100) throw new Error('Approved progress must be a finite value from 0 to 100.');
  const patch = { Actual_Progress: pctVal, Status: pctVal >= 100 ? 'Completed' : (pctVal > 0 ? 'In Progress' : targetRecord.Status) };
  if (measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY) patch.Actual_Quantity = qtyDone;
  else if (targetType === 'TASK' && measurementMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) {
    patch.Actual_Quantity = qtyDone > 0 ? qtyDone : (Number(targetRecord.Actual_Quantity) || 0);
  }
  if (!targetRecord.Actual_Start_Date && pctVal > 0) patch.Actual_Start_Date = logDate;
  if (pctVal >= 100 && !targetRecord.Actual_Finish_Date) patch.Actual_Finish_Date = logDate;

  let updated = null;
  try {
    updated = updateRecordById_(targetTable, targetIdColumn, targetId, patch);
  } catch (targetWriteError) {
    let persistedTarget = null;
    let persistedReadSucceeded = false;
    try {
      persistedTarget = findRecordRowById_(targetTable, targetIdColumn, targetId);
      persistedReadSucceeded = Boolean(persistedTarget);
    } catch (readError) {
      // A failed reread leaves target persistence unknown; do not retry or compensate speculatively.
    }
    auditProgressLogApplicationPartialFailure_(ctx, pid, logId, 'EXECUTION_TARGET_WRITE',
      targetType, targetId, targetRecord, patch, persistedTarget, persistedReadSucceeded, false, targetWriteError);
    throw targetWriteError;
  }

  let rollupSummary = null;
  try {
    rollupSummary = recalculateProjectProgressEngine_(pid);
  } catch (err) {
    try {
      writeAuditLog_(ctx, 'APPLY_PROGRESS_LOG_ROLLUP_FAILED', 'Progress', logId, updated.previous, updated.updated,
        'Progress snapshot persisted but project roll-up failed: ' + err.message);
    } catch (auditError) {
      // Preserve the original roll-up failure.
    }
    auditProgressLogApplicationPartialFailure_(ctx, pid, logId, 'PROJECT_ROLLUP',
      targetType, targetId, updated.previous, patch, updated.updated, true, false, err);
    throw err;
  }
  try {
    writeAuditLog_(ctx, 'APPLY_PROGRESS_LOG', 'Progress', logId, updated.previous,
      { Target_Type: targetType, Target_ID: targetId, Log_Date: logDate, Reported_Progress_Pct: pctVal },
      'Applied approved cumulative Progress Log snapshot to ' + targetType + ' execution target');
  } catch (applicationAuditError) {
    auditProgressLogApplicationPartialFailure_(ctx, pid, logId, 'APPLICATION_PRIMARY_AUDIT',
      targetType, targetId, updated.previous, patch, updated.updated, true, true, applicationAuditError);
    throw applicationAuditError;
  }
  return { applied: true, targetType: targetType, targetId: targetId, rollupSummary: rollupSummary };
}

/**
 * Projects Weekly_Reports rows and legacy request aliases onto the canonical
 * UI/API contract. Canonical nonblank values always win; historical aliases
 * are read only and are never rewritten by this projection.
 */

/**
 * SI05-F06/F15: preserve original submission chronology and choose ties deterministically.
 * Stable submission ordering for Project Overview narrative selection.
 * Submission_Date is immutable after creation; Created_At is a legacy fallback.
 * Report_ID provides a deterministic tie-break when timestamps are equal or absent.
 */
function getWeeklyReportSubmissionSortValue_(record) {
  const row = record || {};
  const value = row.Submission_Date || row.Created_At || '';
  const parsed = value instanceof Date ? value.getTime() : Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function isWeeklyReportLaterSubmission_(candidate, current) {
  if (!current) return true;
  const candidateTime = getWeeklyReportSubmissionSortValue_(candidate);
  const currentTime = getWeeklyReportSubmissionSortValue_(current);
  if (candidateTime !== currentTime) return candidateTime > currentTime;
  return String(candidate && candidate.Report_ID || '').localeCompare(
    String(current && current.Report_ID || '')
  ) > 0;
}


function normalizeWeeklyReportRecord_(record) {
  const source = record || {};
  const firstNonBlank = function (values) {
    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      if (value !== null && value !== undefined && String(value).trim() !== '') return String(value);
    }
    return '';
  };
  const legacyConcerns = [source.Major_Concerns, source.Risks_and_Issues]
    .map(function (value) { return String(value || '').trim(); })
    .filter(function (value, index, values) { return value && values.indexOf(value) === index; })
    .join(' · ');
  const normalized = Object.assign({}, source);
  normalized.Accomplishments = firstNonBlank([source.Accomplishments, source.Key_Accomplishments]);
  normalized.Ongoing_Activities = firstNonBlank([source.Ongoing_Activities, source.Activities_Completed, source.Ongoing_Tasks]);
  normalized.Pending_Activities = firstNonBlank([source.Pending_Activities, source.Pending_Tasks]);
  normalized.Issues_Encountered = firstNonBlank([source.Issues_Encountered, legacyConcerns]);
  normalized.Next_Steps = firstNonBlank([source.Next_Steps, source.Planned_Activities]);
  normalized.Management_Attention_Required = firstNonBlank([
    source.Management_Attention_Required,
    source.Management_Support_Required,
    source.Management_Support_Needed
  ]);
  const rawReportStatus = String(source.Report_Status || 'Submitted').trim() || 'Submitted';
  const canonicalReportStatus = { draft: 'Draft', submitted: 'Submitted', approved: 'Approved', voided: 'Voided' };
  normalized.Report_Status = canonicalReportStatus[rawReportStatus.toLowerCase()] || rawReportStatus;
  normalized.Void_Reason = String(source.Void_Reason || '').trim();
  normalized.Corrects_Report_ID = String(source.Corrects_Report_ID || '').trim();
  delete normalized._rowIndex;
  return normalized;
}


/**
 * Serializes Weekly Report create/update/delete operations within this Apps Script project.
 * The lock covers identity lookup, mutation and audit so concurrent writers cannot race IDs or rows.
 */
function withWeeklyReportMutationLock_(callback) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(30000);
  try {
    return callback();
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

/**
 * Best-effort reconciliation record for a Weekly Report mutation whose persistence
 * or primary audit outcome is uncertain. Never retries or compensates the mutation.
 */
function auditWeeklyReportMutationPartialFailure_(ctx, operation, reportId, stage,
  recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted,
  previousRecord, attemptedRecord, persistedRecord, persistedReadSucceeded, originalError) {
  try {
    const clean = function (record) {
      if (!record) return null;
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    };
    writeAuditLog_(ctx, 'WEEKLY_REPORT_MUTATION_PARTIAL_FAILURE', 'Weekly_Reports', reportId,
      clean(previousRecord), {
        Mutation_Operation: String(operation || ''),
        Persistence_Stage: String(stage || ''),
        Record_Write_Attempted: Boolean(recordWriteAttempted),
        Record_Write_Completed: Boolean(recordWriteCompleted),
        Primary_Audit_Completed: Boolean(primaryAuditCompleted),
        Attempted_Record: clean(attemptedRecord),
        Persisted_Record: clean(persistedRecord),
        Persisted_Record_Readable: Boolean(persistedReadSucceeded),
        Original_Error: String(originalError && originalError.message || originalError || 'Unknown error')
      }, 'Weekly Report mutation did not complete cleanly; inspect the current row and Audit_Logs before retrying.');
  } catch (auditError) {
    // Preserve the original mutation/audit failure; never mask it with secondary audit failure.
  }
}

/**
 * Validate the Weekly_Reports lifecycle/provenance contract without changing the sheet.
 * Schema repair is an explicit, separately approved migration; record operations must
 * never append columns or otherwise mutate database structure as a side effect.
 * Missing or ambiguous schema is a migration gate, not an invitation to self-repair.
 */
function assertWeeklyReportRetentionHeaders_() {
  const required = ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of'];
  const sheetName = DB_CONFIG.TABS.WEEKLY_REPORTS;
  const sheet = getMasterSpreadsheet_().getSheetByName(sheetName);
  if (!sheet) throw new Error('Database table not found: ' + sheetName);
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) throw new Error('SCHEMA_MIGRATION_REQUIRED: Weekly_Reports has no header row.');
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); });
  const missing = required.filter(function (name) { return headers.indexOf(name) === -1; });
  const duplicates = required.filter(function (name) { return headers.filter(function (header) { return header === name; }).length > 1; });
  if (missing.length || duplicates.length) {
    const details = [];
    if (missing.length) details.push('missing: ' + missing.join(', '));
    if (duplicates.length) details.push('duplicated: ' + duplicates.join(', '));
    throw new Error('SCHEMA_MIGRATION_REQUIRED: Weekly_Reports lifecycle/provenance schema is incomplete (' +
      details.join('; ') + '). No columns were added. Complete the approved schema audit and migration before retrying this operation.');
  }
  return { valid: true, headers: headers };
}


function normalizeWeeklyReportSnapshotSource_(value) {
  const source = String(value || 'SYSTEM_WBS').trim().toUpperCase();
  if (source !== 'SYSTEM_WBS' && source !== 'USER_ATTESTED') {
    throw new Error('Snapshot Source must be SYSTEM_WBS or USER_ATTESTED.');
  }
  return source;
}


/**
 * Validate the canonical ISO-8601 Weekly Report identity.
 * Reporting_Period must be an exact Monday-to-Sunday date range belonging
 * to the ISO week identified by Reporting_Week. This validates new writes;
 * legacy records remain readable and are not rewritten.
 */
function validateWeeklyReportPeriod_(reportingWeek, reportingPeriod) {
  const week = String(reportingWeek || '').trim();
  const period = String(reportingPeriod || '').trim();
  const weekMatch = week.match(/^(\d{4})-W(\d{2})$/);
  const periodMatch = period.match(/^(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})$/);
  if (!weekMatch) throw new Error('Reporting Week must use the ISO 8601 format YYYY-Www (for example, 2026-W51).');
  if (!periodMatch) throw new Error('Reporting Period must use YYYY-MM-DD to YYYY-MM-DD and cover Monday through Sunday.');
  const year = Number(weekMatch[1]);
  const weekNumber = Number(weekMatch[2]);
  const parseDate = function (value) {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
    return d;
  };
  const start = parseDate(periodMatch[1]);
  const end = parseDate(periodMatch[2]);
  if (!start || !end) throw new Error('Reporting Period contains an invalid calendar date.');
  const isoInfo = function (date) {
    const d = new Date(date.getTime());
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const isoYear = d.getUTCFullYear();
    const firstThursday = new Date(Date.UTC(isoYear, 0, 4));
    const firstDay = firstThursday.getUTCDay() || 7;
    firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDay + 1);
    const weekNo = Math.floor((d - firstThursday) / 604800000) + 1;
    return { year: isoYear, week: weekNo };
  };
  const startInfo = isoInfo(start);
  const endInfo = isoInfo(end);
  const expectedEnd = new Date(start.getTime());
  expectedEnd.setUTCDate(expectedEnd.getUTCDate() + 6);
  if (start.getUTCDay() !== 1 || end.getTime() !== expectedEnd.getTime() ||
      startInfo.year !== year || startInfo.week !== weekNumber ||
      endInfo.year !== year || endInfo.week !== weekNumber) {
    throw new Error('Reporting Period must be the Monday–Sunday date range matching Reporting Week ' + week + '.');
  }
  return { reportingWeek: week, reportingPeriod: period };
}


function apiSaveWeeklyReport(projectId, payload) {
  return withWeeklyReportMutationLock_(function () {
    return apiSaveWeeklyReportLocked_(projectId, payload);
  });
}

function apiSaveWeeklyReportLocked_(projectId, payload) {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();
  payload = payload || {};
  const normalizedPayload = normalizeWeeklyReportRecord_(payload);

  const rawId = String(payload.Report_ID || '').trim();
  const existing = rawId ? findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', rawId) : null;
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, 'Weekly report');

  const ctx = assertPermission_('Weekly_Reports', isUpdate ? 'edit' : 'create', pid);
  assertPermission_('WBS_Schedule', 'view', pid);
  assertWeeklyReportRetentionHeaders_();
  const correctionReportId = isUpdate
    ? String(existing.Corrects_Report_ID || '').trim()
    : String(payload.Corrects_Report_ID || '').trim();
  if (correctionReportId) {
    if (correctionReportId === rawId) throw new Error('A Weekly Report cannot correct itself.');
    const correctedReport = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', correctionReportId);
    if (!correctedReport) throw new Error('The referenced Weekly Report to correct was not found: ' + correctionReportId);
    if (String(correctedReport.Project_ID || '').trim() !== pid) throw new Error('The referenced Weekly Report to correct must belong to the same project.');
    if (normalizeWeeklyReportRecord_(correctedReport).Report_Status !== 'Voided') {
      throw new Error('A correction report may only reference a previously voided Weekly Report.');
    }
  }

  if (isUpdate) {
    const latestExisting = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', rawId);
    if (!latestExisting) throw new Error('Weekly report not found: ' + rawId);
    const state = normalizeWeeklyReportRecord_(latestExisting).Report_Status;
    if (['Draft', 'Submitted', 'Approved', 'Voided'].indexOf(state) === -1) throw new Error('Weekly Report has an unsupported lifecycle state: ' + state);
    if (state === 'Voided') throw new Error('Voided Weekly Reports are retained as historical records and cannot be edited.');
    if (state === 'Approved') throw new Error('Approved Weekly Reports are final and cannot be edited. Create a correction report instead.');
  }

  if (payload.Main_WBS_ID) assertRecordProjectOwnership_(findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID), pid, 'Weekly report Main WBS');
  const reportingWeek = String(payload.Reporting_Week || '').trim();
  const reportingPeriod = String(payload.Reporting_Period || '').trim();
  if (!reportingWeek || !reportingPeriod) {
    throw new Error('Both Reporting Week and Reporting Period are required.');
  }
  validateWeeklyReportPeriod_(reportingWeek, reportingPeriod);

  const proj = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!proj) throw new Error('Project not found: ' + pid);
  const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
  const activityRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
  const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
  const projection = buildProjectWbsProgressProjection_(proj, mainRows, activityRows, taskRows);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(proj, mainRows, activityRows, taskRows, projection);
  const defaultPlanned = progressSummary.available ? progressSummary.overallPlanned : null;
  const defaultActual = progressSummary.available ? progressSummary.overallActual : null;

  const requestedSnapshotSource = String(payload.Snapshot_Source || '').trim().toUpperCase();
  const existingSnapshotSource = String(existing && existing.Snapshot_Source || '').trim().toUpperCase();
  const preserveUnknownLegacySnapshot = isUpdate && !existingSnapshotSource &&
    (!requestedSnapshotSource || requestedSnapshotSource === 'UNCLASSIFIED_LEGACY');
  const snapshotSource = preserveUnknownLegacySnapshot
    ? ''
    : normalizeWeeklyReportSnapshotSource_(requestedSnapshotSource || existingSnapshotSource || 'SYSTEM_WBS');
  const plannedPct = snapshotSource === 'SYSTEM_WBS'
    ? (defaultPlanned === null ? NaN : defaultPlanned)
    : snapshotSource === 'USER_ATTESTED'
      ? (payload.Overall_Planned_Progress === '' || payload.Overall_Planned_Progress === null || payload.Overall_Planned_Progress === undefined ? NaN : Number(payload.Overall_Planned_Progress))
      : existing.Overall_Planned_Progress;
  const actualPct = snapshotSource === 'SYSTEM_WBS'
    ? (defaultActual === null ? NaN : defaultActual)
    : snapshotSource === 'USER_ATTESTED'
      ? (payload.Overall_Actual_Progress === '' || payload.Overall_Actual_Progress === null || payload.Overall_Actual_Progress === undefined ? NaN : Number(payload.Overall_Actual_Progress))
      : existing.Overall_Actual_Progress;
  if (snapshotSource && (!Number.isFinite(Number(plannedPct)) || Number(plannedPct) < 0 || Number(plannedPct) > 100)) {
    throw new Error('Overall Planned Progress must be a finite number between 0 and 100.');
  }
  if (snapshotSource && (!Number.isFinite(Number(actualPct)) || Number(actualPct) < 0 || Number(actualPct) > 100)) {
    throw new Error('Overall Actual Progress must be a finite number between 0 and 100.');
  }

  const reportId = isUpdate ? rawId : generateNextId_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', 'WKR', 4);

  const record = {
    Report_ID: reportId,
    Project_ID: pid,
    Reporting_Week: reportingWeek,
    Reporting_Period: reportingPeriod,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Ongoing_Activities: normalizedPayload.Ongoing_Activities,
    Accomplishments: normalizedPayload.Accomplishments,
    Pending_Activities: normalizedPayload.Pending_Activities,
    Issues_Encountered: normalizedPayload.Issues_Encountered,
    Mitigation_Measures: String(payload.Mitigation_Measures || '').trim(),
    Next_Steps: normalizedPayload.Next_Steps,
    Responsible_Team_Lead: String(payload.Responsible_Team_Lead || (proj ? proj.Project_Manager : ctx.user.fullName)).trim(),
    Overall_Planned_Progress: plannedPct,
    Overall_Actual_Progress: actualPct,
    Snapshot_Source: snapshotSource,
    Snapshot_As_Of: snapshotSource ? getNowTimestamp_() : String(existing && existing.Snapshot_As_Of || ''),
    Project_Status: String((proj && proj.Project_Status) || payload.Project_Status || '').trim(),
    Management_Attention_Required: normalizedPayload.Management_Attention_Required,
    // Submission attribution is immutable after initial creation. Edits are
    // attributed separately by the UPDATE_WEEKLY_REPORT audit event.
    Submitted_By: isUpdate ? String(existing.Submitted_By || '') : ctx.user.fullName + ' (' + ctx.user.email + ')',
    // Preserve the original submission chronology; Created_At is a legacy fallback.
    Submission_Date: isUpdate ? String(existing.Submission_Date || existing.Created_At || '') : getNowTimestamp_(),
    Report_Status: isUpdate ? normalizeWeeklyReportRecord_(existing).Report_Status : 'Submitted',
    Voided_At: isUpdate ? String(existing.Voided_At || '') : '',
    Voided_By: isUpdate ? String(existing.Voided_By || '') : '',
    Void_Reason: isUpdate ? String(existing.Void_Reason || '') : '',
    Corrects_Report_ID: correctionReportId,
    Remarks: String(payload.Remarks || '').trim()
  };

  let prevClean = null;
  if (existing) {
    prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
  }

  let saveStage = 'WEEKLY_REPORT_RECORD_WRITE';
  let recordWriteAttempted = false;
  let recordWriteCompleted = false;
  let primaryAuditCompleted = false;
  try {
    recordWriteAttempted = true;
    if (isUpdate) {
      updateRecordById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId, record);
    } else {
      insertRecord_(DB_CONFIG.TABS.WEEKLY_REPORTS, record);
    }
    recordWriteCompleted = true;
    saveStage = 'WEEKLY_REPORT_PRIMARY_AUDIT';
    if (isUpdate) {
      writeAuditLog_(ctx, 'UPDATE_WEEKLY_REPORT', 'Weekly_Reports', reportId, prevClean, record, 'Updated weekly project report');
    } else {
      writeAuditLog_(ctx, 'CREATE_WEEKLY_REPORT', 'Weekly_Reports', reportId, null, record, 'Created weekly project report');
    }
    primaryAuditCompleted = true;
  } catch (saveError) {
    let persistedRecord = null;
    let persistedReadSucceeded = false;
    try {
      persistedRecord = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId);
      persistedReadSucceeded = true;
    } catch (readError) {
      // Preserve unknown persistence; never retry or compensate speculatively.
    }
    auditWeeklyReportMutationPartialFailure_(ctx, isUpdate ? 'UPDATE' : 'CREATE', reportId,
      saveStage, recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted,
      prevClean, record, persistedRecord, persistedReadSucceeded, saveError);
    throw saveError;
  }

  return { success: true, report: record };
}

/**
 * Deletes a Weekly Project Report (requires Weekly_Reports delete permission) and logs to Audit_Logs.
 */

function apiDeleteWeeklyReport(projectId, reportId) {
  return withWeeklyReportMutationLock_(function () {
    return apiDeleteWeeklyReportLocked_(projectId, reportId);
  });
}

function apiDeleteWeeklyReportLocked_(projectId, reportId) {
  if (!projectId || !reportId) throw new Error('Project_ID and Report_ID are required.');
  const pid = String(projectId).trim();
  const ctx = assertPermission_('Weekly_Reports', 'delete', pid);
  assertWeeklyReportRetentionHeaders_();

  const existing = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId);
  if (!existing) throw new Error('Weekly report not found: ' + reportId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Weekly report does not belong to the active project.');
  }
  const reportState = normalizeWeeklyReportRecord_(existing).Report_Status;
  if (reportState !== 'Draft') {
    throw new Error('Only Draft Weekly Reports may be permanently deleted. Submitted, Approved and legacy reports must be voided with a reason.');
  }

  const prevClean = Object.assign({}, existing);
  delete prevClean._rowIndex;

  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(DB_CONFIG.TABS.WEEKLY_REPORTS);
  let deleteStage = 'WEEKLY_REPORT_ROW_DELETE';
  let recordWriteAttempted = false;
  let recordWriteCompleted = false;
  let primaryAuditCompleted = false;
  try {
    recordWriteAttempted = true;
    sheet.deleteRow(existing._rowIndex);
    invalidateTableCache_(DB_CONFIG.TABS.WEEKLY_REPORTS);
    recordWriteCompleted = true;
    deleteStage = 'WEEKLY_REPORT_PRIMARY_AUDIT';
    writeAuditLog_(ctx, 'DELETE_WEEKLY_REPORT', 'Weekly_Reports', reportId, prevClean, null, 'Deleted weekly project report');
    primaryAuditCompleted = true;
  } catch (deleteError) {
    let persistedRecord = null;
    let persistedReadSucceeded = false;
    try {
      persistedRecord = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId);
      persistedReadSucceeded = true;
    } catch (readError) {
      // Preserve unknown persistence; never retry or restore speculatively.
    }
    auditWeeklyReportMutationPartialFailure_(ctx, 'DELETE', reportId, deleteStage,
      recordWriteAttempted, recordWriteCompleted, primaryAuditCompleted,
      prevClean, null, persistedRecord, persistedReadSucceeded, deleteError);
    throw deleteError;
  }
  return { success: true, status: 'DELETED', reportId: String(reportId), projectId: pid };
}

/** Voids a submitted/final Weekly Report while retaining its full historical row. */
function apiVoidWeeklyReport(projectId, reportId, reason) {
  return withWeeklyReportMutationLock_(function () {
    return apiVoidWeeklyReportLocked_(projectId, reportId, reason);
  });
}

function apiVoidWeeklyReportLocked_(projectId, reportId, reason) {
  if (!projectId || !reportId) throw new Error('Project_ID and Report_ID are required.');
  const pid = String(projectId).trim();
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) throw new Error('A reason is required to void a Weekly Report.');
  if (cleanReason.length > 2000) throw new Error('Void reason must not exceed 2,000 characters.');
  const ctx = assertPermission_('Weekly_Reports', 'delete', pid);
  assertWeeklyReportRetentionHeaders_();
  const existing = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId);
  if (!existing) throw new Error('Weekly report not found: ' + reportId);
  if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Weekly report does not belong to the active project.');
  const state = normalizeWeeklyReportRecord_(existing).Report_Status;
  if (['Draft', 'Submitted', 'Approved', 'Voided'].indexOf(state) === -1) throw new Error('Weekly Report has an unsupported lifecycle state: ' + state);
  if (state === 'Draft') throw new Error('Draft reports should be deleted, not voided.');
  if (state === 'Voided') throw new Error('Weekly Report is already voided.');
  const before = Object.assign({}, existing);
  delete before._rowIndex;
  const now = getNowTimestamp_();
  const attempted = Object.assign({}, before, {
    Report_Status: 'Voided',
    Voided_At: now,
    Voided_By: String(ctx.user && (ctx.user.fullName || ctx.user.email) || 'Unknown'),
    Void_Reason: cleanReason
  });
  let stage = 'WEEKLY_REPORT_VOID_WRITE';
  let writeAttempted = false, writeCompleted = false, auditCompleted = false;
  try {
    writeAttempted = true;
    updateRecordById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId, {
      Report_Status: 'Voided', Voided_At: now, Voided_By: attempted.Voided_By, Void_Reason: cleanReason
    });
    invalidateTableCache_(DB_CONFIG.TABS.WEEKLY_REPORTS);
    writeCompleted = true;
    stage = 'WEEKLY_REPORT_VOID_AUDIT';
    writeAuditLog_(ctx, 'VOID_WEEKLY_REPORT', 'Weekly_Reports', reportId, before, attempted, 'Voided Weekly Report; retained for audit and historical reference.');
    auditCompleted = true;
  } catch (voidError) {
    let persisted = null, readSucceeded = false;
    try { persisted = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId); readSucceeded = true; } catch (readError) {}
    auditWeeklyReportMutationPartialFailure_(ctx, 'VOID', reportId, stage, writeAttempted, writeCompleted,
      auditCompleted, before, attempted, persisted, readSucceeded, voidError);
    throw voidError;
  }
  return { success: true, status: 'VOIDED', reportId: String(reportId), projectId: pid, report: attempted };
}


// ============================================================================
// PHASE 9: TEAM WORKLOAD & MULTI-PROJECT RESOURCE UTILIZATION
// ============================================================================

/**
 * Fetches project-scoped Team_Workload assignments plus deduplicated,
 * cross-project resource utilization across all projects accessible to the user.
 */

function apiGetProjectReferenceNames(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error('Authentication required.');
  assertProjectAssignment_(ctx, pid);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Team_Workload']);
  const main = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(r => String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const sub = getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(r => String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const acts = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(r => String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const employees = getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD).filter(r => String(r.Assigned_Project_ID) === pid);
  const projects = getTableRecords_(DB_CONFIG.TABS.PROJECTS).filter(r => String(r.Project_ID) === pid);
  return {
    success: true,
    projectId: pid,
    project: Object.fromEntries(projects.map(r => [String(r.Project_ID), String(r.Project_Name || r.Project_ID)])),
    mainWbs: Object.fromEntries(main.map(r => [String(r.Main_WBS_ID), String(r.Module_Name || r.Main_WBS_ID)])),
    subWbs: Object.fromEntries(sub.map(r => [String(r.Sub_WBS_ID), String(r.Task_Name || r.Sub_WBS_ID)])),
    activities: Object.fromEntries(acts.map(r => [String(r.Activity_ID), String(r.Activity_Name || r.Activity_ID)])),
    employees: Object.fromEntries(employees.filter(r => r.Employee_ID && r.Employee_Name).map(r => [String(r.Employee_ID), String(r.Employee_Name)]))
  };
}


function apiGetProjectEmployeeDirectory(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  assertPermission_('Team_Workload', 'view', pid);
  const rows = getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD)
    .filter(r => String(r.Assigned_Project_ID || '').trim() === pid)
    .filter(r => !['Cancelled', 'Released', 'Inactive'].includes(String(r.Assignment_Status || 'Active').trim()));
  const byName = {};
  rows.forEach(r => {
    const name = String(r.Employee_Name || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!byName[key]) byName[key] = { name: name, employeeId: String(r.Employee_ID || '').trim(), position: String(r.Position || '').trim() };
  });
  return { success: true, employees: Object.keys(byName).sort().map(k => byName[k]) };
}



function apiGetTeamWorkloadData(projectId) {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const ctx = assertPermission_('Team_Workload', 'view', pid);
  const perms = ctx.permissions['Team_Workload'] || {};

  const allProjects = getTableRecords_(DB_CONFIG.TABS.PROJECTS);
  const projectMap = {};
  const visibleProjectIds = new Set();

  allProjects.forEach(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey) return;
    projectMap[pKey] = p.Project_Name || pKey;
    if (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(pKey)) {
      visibleProjectIds.add(pKey);
    }
  });

  const allWorkload = getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD).map(r => {
    const copy = Object.assign({}, r);
    delete copy._rowIndex;
    return copy;
  });

  // 1. Assignments scoped to the active project
  const projectAssignments = allWorkload.filter(
    w => String(w.Assigned_Project_ID || '').trim() === pid
  );

  // 2. Deduplicated cross-project utilization across accessible projects
  const empMap = {};
  allWorkload
    .filter(w => visibleProjectIds.has(String(w.Assigned_Project_ID || '').trim()) &&
      (normalizeRoleName_(ctx.role) !== 'Client' || String(w.Assigned_Project_ID || '').trim() === pid))
    .forEach(w => {
      const empId = String(w.Employee_ID || '').trim();
      const empName = String(w.Employee_Name || '').trim();
      const empKey = (empId || empName).toLowerCase();
      if (!empKey) return;

      const status = String(w.Assignment_Status || 'Active').trim();
      const isActiveAlloc = !['Completed', 'Cancelled', 'Released', 'Inactive'].includes(status);
      const allocPct = parseFloat(w.Workload_Allocation_Pct) || 0;
      const wProjId = String(w.Assigned_Project_ID || '').trim();

      if (!empMap[empKey]) {
        empMap[empKey] = {
          empKey: empKey,
          employeeId: empId || '-',
          employeeName: empName || empId,
          position: String(w.Position || '').trim(),
          department: String(w.Department_Or_Team || '').trim(),
          totalActiveAllocationPct: 0,
          totalAllAllocationPct: 0,
          activeAssignmentsCount: 0,
          projectIdsSet: {},
          assignments: []
        };
      }

      const entry = empMap[empKey];
      if (!entry.position && w.Position) entry.position = String(w.Position).trim();
      if (!entry.department && w.Department_Or_Team) entry.department = String(w.Department_Or_Team).trim();

      entry.totalAllAllocationPct = Number((entry.totalAllAllocationPct + allocPct).toFixed(1));
      if (isActiveAlloc) {
        entry.totalActiveAllocationPct = Number((entry.totalActiveAllocationPct + allocPct).toFixed(1));
        entry.activeAssignmentsCount++;
        if (wProjId) entry.projectIdsSet[wProjId] = projectMap[wProjId] || wProjId;
      }

      entry.assignments.push({
        Assignment_ID: w.Assignment_ID,
        Project_ID: wProjId,
        Project_Name: projectMap[wProjId] || wProjId,
        Main_WBS_ID: w.Main_WBS_ID || '',
        Sub_WBS_ID: w.Sub_WBS_ID || '',
        Main_Scope: w.Main_Scope_Of_Responsibility || '',
        Allocation_Pct: allocPct,
        Status: status,
        Start_Date: w.Assignment_Start_Date || '',
        End_Date: w.Assignment_End_Date || ''
      });
    });

  const resourceRollup = Object.keys(empMap)
    .map(k => {
      const e = empMap[k];
      const activeProjectsList = Object.keys(e.projectIdsSet).map(id => id + ' (' + e.projectIdsSet[id] + ')');
      return {
        employeeId: e.employeeId,
        employeeName: e.employeeName,
        position: e.position,
        department: e.department,
        activeProjectsCount: activeProjectsList.length,
        activeProjectsSummary: activeProjectsList.join(', '),
        activeAssignmentsCount: e.activeAssignmentsCount,
        totalActiveAllocationPct: e.totalActiveAllocationPct,
        isOverallocated: e.totalActiveAllocationPct > 100,
        assignments: e.assignments
      };
    })
    .sort((a, b) => b.totalActiveAllocationPct - a.totalActiveAllocationPct || a.employeeName.localeCompare(b.employeeName));

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  const subWbs = getTableRecords_(DB_CONFIG.TABS.SUB_WBS)
    .filter(s => String(s.Project_ID || '').trim() === pid && !isTruthySheetFlag_(s.Is_Archived))
    .map(s => ({ id: s.Sub_WBS_ID, parentId: s.Parent_Main_WBS_ID, name: s.Task_Name }));

  return {
    success: true,
    projectId: pid,
    assignments: projectAssignments,
    resourceRollup: resourceRollup,
    mainWbs: mainWbs,
    subWbs: subWbs,
    permissions: {
      create: Boolean(perms.create),
      edit: Boolean(perms.edit),
      delete: Boolean(perms.delete),
      export: Boolean(perms.export)
    }
  };
}

/**
 * Creates or updates a Team_Workload assignment row and writes an Audit_Logs entry.
 */

function validateTeamWorkloadAssignment_(record) {
  const allocation = Number(record.Workload_Allocation_Pct);
  if (!Number.isFinite(allocation) || !Number.isInteger(allocation) || allocation < 0 || allocation > 100) {
    throw new Error('Workload Allocation must be a finite whole number between 0 and 100.');
  }
  const status = String(record.Assignment_Status || '').trim();
  if (['Active', 'Planned', 'On Hold', 'Completed'].indexOf(status) === -1) {
    throw new Error('Unsupported Assignment Status: ' + status);
  }
  const start = String(record.Assignment_Start_Date || '').trim();
  const end = String(record.Assignment_End_Date || '').trim();
  [ ['Assignment_Start_Date', start], ['Assignment_End_Date', end] ].forEach(function (pair) {
    if (!pair[1]) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pair[1])) throw new Error(pair[0] + ' must use a valid YYYY-MM-DD date.');
    const parsed = new Date(pair[1] + 'T00:00:00Z');
    if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== pair[1]) {
      throw new Error(pair[0] + ' is not a valid calendar date.');
    }
  });
  if (start && end && end < start) throw new Error('Assignment End Date cannot precede Assignment Start Date.');
}


/** Track ordered Team Workload writes; this is not a multi-sheet transaction. */
function createTeamWorkloadMutationContext_(operation, projectId, assignmentId) {
  return { operation:String(operation || 'TEAM_WORKLOAD_MUTATION'), projectId:String(projectId || '').trim(),
    assignmentId:String(assignmentId || '').trim(), completedStages:[], currentStage:'', writeAttempted:false, actorContext:null };
}
function runTeamWorkloadMutationStep_(mutation, stageName, callback) {
  mutation.currentStage=String(stageName || 'Unspecified write stage'); mutation.writeAttempted=true;
  const result=callback(); mutation.completedStages.push(mutation.currentStage); mutation.currentStage=''; return result;
}
function teamWorkloadMutationFailureResult_(mutation, error) {
  const message=String(error && error.message || error || 'Unknown Team Workload mutation failure');
  if (!mutation || !mutation.writeAttempted) return {success:false,partialFailure:false,outcome:'rejected',error:message};
  let journaled=false;
  const details={Operation:mutation.operation,Project_ID:mutation.projectId,Assignment_ID:mutation.assignmentId,
    Completed_Stages:mutation.completedStages.slice(),Failed_Stage:mutation.currentStage || 'Unknown stage',Outcome:'UNCERTAIN'};
  try {
    writeAuditLog_(mutation.actorContext,'TEAM_WORKLOAD_PARTIAL_FAILURE','Team_Workload',
      mutation.assignmentId || mutation.projectId,null,details,
      'A Team Workload mutation failed after a write was attempted. Inspect Team_Workload and Audit_Logs before retrying.');
    journaled=true;
  } catch (auditError) { journaled=false; }
  return {success:false,partialFailure:true,outcome:'uncertain',operation:mutation.operation,
    projectId:mutation.projectId,assignmentId:mutation.assignmentId,completedStages:mutation.completedStages.slice(),
    failedStage:mutation.currentStage || 'Unknown stage',journaled:journaled,error:message};
}

function apiSaveTeamWorkloadAssignment(projectId, payload) {
  const operation=payload && String(payload.Assignment_ID || '').trim() ? 'UPDATE_TEAM_WORKLOAD' : 'CREATE_TEAM_WORKLOAD';
  const mutation=createTeamWorkloadMutationContext_(operation,projectId,payload && payload.Assignment_ID);
  return withWbsExecutionMutationLock_(function () {
    try { return apiSaveTeamWorkloadAssignmentLocked_(projectId,payload,mutation); }
    catch (error) { return teamWorkloadMutationFailureResult_(mutation,error); }
  });
}
function apiSaveTeamWorkloadAssignmentLocked_(projectId, payload, mutation) {
  if (!projectId) throw new Error('Project_ID is required.');
  payload=payload || {};
  const pid=String(projectId).trim();
  const rawId=String(payload.Assignment_ID || '').trim();
  const existing=rawId ? findRecordRowById_(DB_CONFIG.TABS.TEAM_WORKLOAD,'Assignment_ID',rawId) : null;
  const isUpdate=Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing,pid,'Workload assignment');
  const ctx=assertPermission_('Team_Workload',isUpdate ? 'edit' : 'create',pid);
  mutation=mutation || createTeamWorkloadMutationContext_(isUpdate ? 'UPDATE_TEAM_WORKLOAD' : 'CREATE_TEAM_WORKLOAD',pid,rawId);
  mutation.operation=isUpdate ? 'UPDATE_TEAM_WORKLOAD' : 'CREATE_TEAM_WORKLOAD';
  mutation.projectId=pid; mutation.assignmentId=rawId; mutation.actorContext=ctx;
  const empName=String(payload.Employee_Name || '').trim();
  if (!empName) throw new Error('Employee Name is required for a workload assignment.');
  const allocSource=payload.Workload_Allocation_Pct !== undefined ? payload.Workload_Allocation_Pct : (existing ? existing.Workload_Allocation_Pct : 0);
  const allocPct=allocSource !== '' && allocSource !== null ? Number(allocSource) : 0;
  const assignmentId=isUpdate ? rawId : generateNextId_(DB_CONFIG.TABS.TEAM_WORKLOAD,'Assignment_ID','WASG',4);
  mutation.assignmentId=assignmentId;
  const record={
    Assignment_ID:assignmentId,Employee_ID:String(payload.Employee_ID || (existing ? existing.Employee_ID : '')).trim(),
    Employee_Name:empName,Position:String(payload.Position || '').trim(),Department_Or_Team:String(payload.Department_Or_Team || '').trim(),
    Main_Scope_Of_Responsibility:String(payload.Main_Scope_Of_Responsibility || '').trim(),
    Supporting_Scope:String(payload.Supporting_Scope || '').trim(),Assigned_Project_ID: pid,
    Main_WBS_ID:String(payload.Main_WBS_ID !== undefined ? payload.Main_WBS_ID : (existing ? existing.Main_WBS_ID : '') || '').trim(),
    Sub_WBS_ID:String(payload.Sub_WBS_ID !== undefined ? payload.Sub_WBS_ID : (existing ? existing.Sub_WBS_ID : '') || '').trim(),
    Assignment_Start_Date:String(payload.Assignment_Start_Date !== undefined ? payload.Assignment_Start_Date : (existing ? existing.Assignment_Start_Date : '') || '').trim(),
    Assignment_End_Date:String(payload.Assignment_End_Date !== undefined ? payload.Assignment_End_Date : (existing ? existing.Assignment_End_Date : '') || '').trim(),
    Workload_Allocation_Pct:allocPct,Assignment_Status:String(payload.Assignment_Status !== undefined ? payload.Assignment_Status : (existing ? existing.Assignment_Status : 'Active')).trim(),
    Project_Manager_Remarks:String(payload.Project_Manager_Remarks || '').trim()
  };
  validateTeamWorkloadAssignment_(record);
  assertProjectControlWbsScope_(pid,{wbsMainCol:'Main_WBS_ID',wbsSubCol:'Sub_WBS_ID'},record,
    existing ? {Main_WBS_ID:existing.Main_WBS_ID,Sub_WBS_ID:existing.Sub_WBS_ID} : null);
  let prevClean=null;
  if (existing) { prevClean=Object.assign({},existing); delete prevClean._rowIndex; }
  if (isUpdate) {
    runTeamWorkloadMutationStep_(mutation,'Assignment record updated',function(){return updateRecordById_(DB_CONFIG.TABS.TEAM_WORKLOAD,'Assignment_ID',assignmentId,record);});
    runTeamWorkloadMutationStep_(mutation,'UPDATE_TEAM_WORKLOAD audit written',function(){return writeAuditLog_(ctx,'UPDATE_TEAM_WORKLOAD','Team_Workload',assignmentId,prevClean,record,'Updated team workload assignment');});
  } else {
    runTeamWorkloadMutationStep_(mutation,'Assignment record inserted',function(){return insertRecord_(DB_CONFIG.TABS.TEAM_WORKLOAD,record);});
    runTeamWorkloadMutationStep_(mutation,'CREATE_TEAM_WORKLOAD audit written',function(){return writeAuditLog_(ctx,'CREATE_TEAM_WORKLOAD','Team_Workload',assignmentId,null,record,'Created team workload assignment');});
  }
  return {success:true,assignment:record};
}

/**
 * Deletes a Team_Workload assignment row (requires Team_Workload delete permission)
 * and writes an Audit_Logs entry.
 */

function apiDeleteTeamWorkloadAssignment(projectId, assignmentId) {
  const mutation=createTeamWorkloadMutationContext_('DELETE_TEAM_WORKLOAD',projectId,assignmentId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiDeleteTeamWorkloadAssignmentLocked_(projectId,assignmentId,mutation); }
    catch (error) { return teamWorkloadMutationFailureResult_(mutation,error); }
  });
}
function apiDeleteTeamWorkloadAssignmentLocked_(projectId, assignmentId, mutation) {
  if (!projectId || !assignmentId) throw new Error('Project_ID and Assignment_ID are required.');
  const pid=String(projectId).trim();
  const ctx=assertPermission_('Team_Workload','delete',pid);
  const existing=findRecordRowById_(DB_CONFIG.TABS.TEAM_WORKLOAD,'Assignment_ID',assignmentId);
  if (!existing) throw new Error('Workload assignment not found: '+assignmentId);
  if (String(existing.Assigned_Project_ID || '').trim() !== pid) throw new Error('Assignment does not belong to the active project.');
  mutation=mutation || createTeamWorkloadMutationContext_('DELETE_TEAM_WORKLOAD',pid,assignmentId);
  mutation.projectId=pid; mutation.assignmentId=String(assignmentId); mutation.actorContext=ctx;
  const prevClean=Object.assign({},existing); delete prevClean._rowIndex;
  const sheet=getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.TEAM_WORKLOAD);
  runTeamWorkloadMutationStep_(mutation,'Assignment row deleted',function(){
    sheet.deleteRow(existing._rowIndex); invalidateTableCache_(DB_CONFIG.TABS.TEAM_WORKLOAD);
  });
  runTeamWorkloadMutationStep_(mutation,'DELETE_TEAM_WORKLOAD audit written',function(){
    return writeAuditLog_(ctx,'DELETE_TEAM_WORKLOAD','Team_Workload',assignmentId,prevClean,null,'Deleted team workload assignment');
  });
  return {success:true,status:'DELETED',entityType:'Team_Workload',recordId:String(assignmentId),projectId:pid,
    operationId:Utilities.getUuid(),compensationStatus:'NOT_REQUIRED'};
}

// ============================================================================
// PHASE 10: PROCUREMENT, LOGISTICS & FINANCIAL MONITORING MODULE
// ============================================================================


function resolvePhase10TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'procurement') {
    return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  }
  return tabs.FINANCIALS || tabs.FINANCIAL_MONITORING || 'Financial_Monitoring';
}

/**
 * Resolve the physical identity and approved legacy aliases for Phase 10 storage.
 * This is a header-only inspection; it never creates or changes columns.
 */

function getPhase10StorageContract_(kind) {
  const tab = resolvePhase10TabName_(kind);
  const sheet = getMasterSpreadsheet_().getSheetByName(tab);
  if (!sheet) throw new Error('Database table not found: ' + tab);
  const lastCol = sheet.getLastColumn();
  const headers = lastCol > 0
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim())
    : [];
  const seenHeaders = new Set();
  const duplicateHeaders = headers.filter(header => {
    if (!header) return false;
    if (seenHeaders.has(header)) return true;
    seenHeaders.add(header);
    return false;
  });
  if (duplicateHeaders.length) throw new Error('Phase 10 schema contract error: duplicate headers in ' + tab + ': ' + duplicateHeaders.join(', '));
  const identityHeaders = kind === 'financials'
    ? ['Financial_ID', 'Financial_Record_ID']
    : ['Procurement_ID'];
  const availableIds = identityHeaders.filter(name => headers.indexOf(name) >= 0);
  if (!availableIds.length) throw new Error('Phase 10 schema contract error: no supported identity column in ' + tab + '.');
  return {
    kind: kind,
    tab: tab,
    headers: headers,
    identityHeaders: availableIds,
    preferredIdentityHeader: availableIds[0],
    aliases: kind === 'financials' ? {
      Financial_ID: ['Financial_Record_ID'],
      Cost_Category: ['Budget_Category'],
      Budget_Amount: ['Approved_Budget'],
      Actual_Spend: ['Actual_Expenditure']
    } : {
      Main_WBS_ID: ['Related_Main_WBS_ID'],
      PO_Or_Reference: ['Purchase_Order_Number'],
      Vendor_Or_Carrier: ['Supplier_Or_Vendor']
    }
  };
}

/** Add canonical read aliases without removing or rewriting physical legacy fields. */
/** Report whether the current physical schema can safely persist the full Phase 10 form. */

function getPhase10WriteCompatibility_(kind) {
  const contract = getPhase10StorageContract_(kind);
  const required = kind === 'financials'
    ? ['Financial_ID', 'Project_ID', 'Main_WBS_ID', 'Cost_Category', 'Line_Item_Description',
       'Budget_Amount', 'Committed_Amount', 'Actual_Spend', 'Forecast_Cost', 'Remaining_Budget',
       'Cost_Variance', 'Financial_Status', 'Payment_Milestone', 'Payment_Status', 'Transaction_Date', 'Remarks']
    : ['Procurement_ID', 'Project_ID', 'Main_WBS_ID', 'PO_Or_Reference', 'Item_Description',
       'Item_Category', 'Vendor_Or_Carrier', 'Required_Quantity', 'Ordered_Quantity',
       'Unit_Of_Measure', 'Delivered_Quantity', 'Outstanding_Quantity', 'Unit_Cost', 'Total_Cost',
       'Expected_Delivery_Date', 'Actual_Delivery_Date', 'Manufacturing_Status', 'Delivery_Status',
       'Logistics_Status', 'Remarks'];
  const unsupported = required.filter(field =>
    contract.headers.indexOf(field) < 0 &&
    !(contract.aliases[field] || []).some(alias => contract.headers.indexOf(alias) >= 0)
  );
  return {
    canWrite: unsupported.length === 0,
    unsupportedFields: unsupported,
    identityColumn: contract.preferredIdentityHeader,
    availableHeaders: contract.headers.slice()
  };
}

/**
 * Read-only, project-scoped report of identity and approved-alias discrepancies.
 * Does not select a winning value, mutate rows, or expose other projects' records.
 */

function buildPhase10SchemaDiagnostics_(kind, physicalRecords, projectId, suppliedContract) {
  const contract = suppliedContract || getPhase10StorageContract_(kind);
  const pid = String(projectId || '').trim();
  const scoped = (physicalRecords || []).filter(row => String(row.Project_ID || '').trim() === pid);
  const aliasConflicts = [];
  const identityConflicts = [];
  const identityGroups = {};

  scoped.forEach(row => {
    const normalized = normalizePhase10Record_(kind, row, contract);
    const identityValues = contract.identityHeaders
      .map(header => ({ header: header, value: String(row[header] || '').trim() }))
      .filter(item => item.value);
    const id = identityValues.length ? identityValues[0].value : '';
    if (normalized._phase10AliasConflicts && normalized._phase10AliasConflicts.length) {
      aliasConflicts.push({
        recordId: id || '(missing identity)',
        row: row._rowIndex || null,
        fields: normalized._phase10AliasConflicts.map(item => item.canonical + ' / ' + item.legacy)
      });
    }
    if (identityValues.length > 1 && identityValues.some(item => item.value !== identityValues[0].value)) {
      identityConflicts.push({
        recordId: id || '(conflicting identity)',
        row: row._rowIndex || null,
        values: identityValues
      });
    }
    if (id) {
      if (!identityGroups[id]) identityGroups[id] = [];
      identityGroups[id].push(row._rowIndex || null);
    }
  });

  const duplicateIdentities = Object.keys(identityGroups)
    .filter(id => identityGroups[id].length > 1)
    .map(id => ({ recordId: id, rows: identityGroups[id] }));

  return {
    projectId: pid,
    aliasConflictCount: aliasConflicts.length,
    identityConflictCount: identityConflicts.length,
    duplicateIdentityCount: duplicateIdentities.length,
    aliasConflicts: aliasConflicts.slice(0, 50),
    identityConflicts: identityConflicts.slice(0, 50),
    duplicateIdentities: duplicateIdentities.slice(0, 50),
    truncated: aliasConflicts.length > 50 || identityConflicts.length > 50 || duplicateIdentities.length > 50
  };
}

/**
 * Convert discrepancy diagnostics into a metadata-only reconciliation artifact.
 * Cell values and financial amounts are deliberately excluded from the export.
 */

function buildPhase10ReconciliationExportRows_(kind, diagnostics, contract, projectId) {
  const reportRows = [];
  const moduleName = kind === 'financials' ? 'Financial Monitoring' : 'Procurement & Logistics';
  const tab = contract.tab;
  const pid = String(projectId || '').trim();

  (diagnostics.aliasConflicts || []).forEach(item => {
    reportRows.push({
      module: moduleName,
      tab: tab,
      issueType: 'APPROVED_ALIAS_VALUE_CONFLICT',
      projectId: pid,
      rowNumber: item.row || '',
      identityColumn: contract.preferredIdentityHeader,
      fields: (item.fields || []).join(' / '),
      recommendedAction: 'Review both physical fields and approve a source value before any future migration.'
    });
  });

  (diagnostics.identityConflicts || []).forEach(item => {
    reportRows.push({
      module: moduleName,
      tab: tab,
      issueType: 'CONFLICTING_IDENTITY_COLUMNS',
      projectId: pid,
      rowNumber: item.row || '',
      identityColumn: (item.values || []).map(value => value.header).join(' / '),
      fields: (item.values || []).map(value => value.header).join(' / '),
      recommendedAction: 'Reconcile the physical identity columns before update or delete operations.'
    });
  });

  (diagnostics.duplicateIdentities || []).forEach(item => {
    reportRows.push({
      module: moduleName,
      tab: tab,
      issueType: 'DUPLICATE_RECORD_IDENTITY',
      projectId: pid,
      rowNumber: (item.rows || []).filter(Boolean).join(' / '),
      identityColumn: contract.identityHeaders.join(' / '),
      fields: contract.identityHeaders.join(' / '),
      recommendedAction: 'Review the duplicate row group and establish one approved record identity.'
    });
  });

  return reportRows;
}

/** Quote one CSV cell; no spreadsheet or external file is written. */

function phase10CsvCell_(value) {
  let text = String(value == null ? '' : value);
  // Prevent spreadsheet formula execution when a metadata field begins with a formula marker.
  if (/^[\s\u0000-\u001F]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.split('"').join('""') + '"';
}

/**
 * Return a permission-scoped, read-only CSV reconciliation artifact.
 * It includes row references and field names only, never underlying cell values.
 */

function apiExportPhase10ReconciliationReport(projectId) {
  return withPhase10MutationLock_(function () {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();
  assertPermission_('Procurement_Logistics', 'view', pid);
  assertPermission_('Financial_Monitoring', 'view', pid);

  const procurementContract = getPhase10StorageContract_('procurement');
  const financialContract = getPhase10StorageContract_('financials');
  const procurementDiagnostics = buildPhase10SchemaDiagnostics_(
    'procurement', getTableRecords_(procurementContract.tab), pid, procurementContract
  );
  const financialDiagnostics = buildPhase10SchemaDiagnostics_(
    'financials', getTableRecords_(financialContract.tab), pid, financialContract
  );

  const rows = buildPhase10ReconciliationExportRows_(
    'procurement', procurementDiagnostics, procurementContract, pid
  ).concat(buildPhase10ReconciliationExportRows_(
    'financials', financialDiagnostics, financialContract, pid
  ));
  const headers = [
    'Module', 'Physical_Tab', 'Issue_Type', 'Project_ID',
    'Row_Number', 'Identity_Column', 'Fields', 'Recommended_Action'
  ];
  const csv = [headers].concat(rows.map(row => [
    row.module, row.tab, row.issueType, row.projectId,
    row.rowNumber, row.identityColumn, row.fields, row.recommendedAction
  ])).map(line => line.map(phase10CsvCell_).join(',')).join('\r\n');

  return {
    success: true,
    projectId: pid,
    rowCount: rows.length,
    truncated: Boolean(procurementDiagnostics.truncated || financialDiagnostics.truncated),
    maxExamplesPerIssueType: 50,
    includesCellValues: false,
    csvContent: csv
  };
  });
}


function normalizePhase10Record_(kind, physicalRecord, suppliedContract) {
  const record = Object.assign({}, physicalRecord || {});
  const contract = suppliedContract || getPhase10StorageContract_(kind);
  const conflicts = [];
  Object.keys(contract.aliases).forEach(canonical => {
    const aliases = contract.aliases[canonical];
    aliases.forEach(alias => {
      const canonicalValue = record[canonical];
      const legacyValue = record[alias];
      const canonicalHasValue = canonicalValue !== undefined && canonicalValue !== null && canonicalValue !== '';
      const legacyHasValue = legacyValue !== undefined && legacyValue !== null && legacyValue !== '';
      if (canonicalHasValue && legacyHasValue && String(canonicalValue) !== String(legacyValue)) {
        conflicts.push({ canonical: canonical, legacy: alias });
      } else if (!canonicalHasValue && legacyHasValue) {
        record[canonical] = legacyValue;
      }
    });
  });
  if (conflicts.length) record._phase10AliasConflicts = conflicts;
  return record;
}

/** Locate a Phase 10 row using either supported identity header; reject ambiguity. */

/**
 * Committed aggregation accepts only canonical Committed_Amount.
 * Legacy Committed_Cost is intentionally not aliased: its historical treatment
 * of actual spend is unverified and cannot safely inherit the approved v8 meaning.
 */
function summarizePhase10CommittedAmounts_(records, physicalHeaders) {
  const headers = Array.isArray(physicalHeaders) ? physicalHeaders : [];
  const rows = Array.isArray(records) ? records : [];
  const fieldAvailable = headers.indexOf('Committed_Amount') >= 0;
  if (!fieldAvailable) return { available: false, total: null, reason: 'FIELD_NOT_PRESENT' };

  const hasAliasConflict = rows.some(record =>
    (record._phase10AliasConflicts || []).some(conflict => conflict.canonical === 'Committed_Amount')
  );
  if (hasAliasConflict) return { available: false, total: null, reason: 'ALIAS_CONFLICT' };

  const hasMissingValue = rows.some(record => record.Committed_Amount === undefined || record.Committed_Amount === null || String(record.Committed_Amount).trim() === '');
  if (hasMissingValue) return { available: false, total: null, reason: 'MISSING_VALUE' };
  const hasInvalidValue = rows.some(record => !Number.isFinite(Number(record.Committed_Amount)));
  if (hasInvalidValue) return { available: false, total: null, reason: 'NON_NUMERIC_VALUE' };
  const hasNegativeValue = rows.some(record => Number(record.Committed_Amount) < 0);
  if (hasNegativeValue) return { available: false, total: null, reason: 'NEGATIVE_VALUE' };

  const total = rows.reduce((sum, record) => sum + Number(record.Committed_Amount), 0);
  return { available: true, total: Number(total.toFixed(2)), reason: '' };
}

/** Single Financial_Monitoring aggregation for committed amounts; never reads Procurement. */

function findPhase10RecordRowById_(kind, recordId) {
  const contract = getPhase10StorageContract_(kind);
  const records = getTableRecords_(contract.tab);
  const matches = records.filter(record => contract.identityHeaders.some(header =>
    String(record[header] || '').trim() === String(recordId || '').trim()
  ));
  if (matches.length > 1) throw new Error('Duplicate Phase 10 identity "' + recordId + '" in ' + contract.tab + '; no record was changed.');
  if (!matches.length) return null;
  const physical = matches[0];
  const populatedIds = contract.identityHeaders
    .map(header => ({ header: header, value: String(physical[header] || '').trim() }))
    .filter(item => item.value);
  if (populatedIds.length > 1 && populatedIds.some(item => item.value !== populatedIds[0].value)) {
    throw new Error('Conflicting canonical and legacy identity values in ' + contract.tab + ' row ' + physical._rowIndex + '; reconcile before mutation.');
  }
  const normalized = normalizePhase10Record_(kind, physical);
  normalized._phase10PhysicalIdColumn = populatedIds.length ? populatedIds[0].header : contract.preferredIdentityHeader;
  normalized._phase10PhysicalId = populatedIds.length ? populatedIds[0].value : String(recordId || '').trim();
  return normalized;
}

/**
 * Map canonical API fields to the exact available physical headers.
 * Unsupported nonblank values fail closed; legacy-only columns are preserved
 * by omitting them from the update object rather than writing blanks.
 */

function buildPhase10PhysicalRecord_(kind, canonicalRecord, existingRecord) {
  const contract = getPhase10StorageContract_(kind);
  if (existingRecord && existingRecord._phase10AliasConflicts && existingRecord._phase10AliasConflicts.length) {
    throw new Error('Conflicting canonical/legacy Phase 10 fields must be reconciled before saving: ' +
      existingRecord._phase10AliasConflicts.map(item => item.canonical + '/' + item.legacy).join(', '));
  }
  const physical = {};
  const unsupported = [];
  Object.keys(canonicalRecord || {}).forEach(field => {
    if (field.charAt(0) === '_') return;
    const value = canonicalRecord[field];
    if (contract.headers.indexOf(field) >= 0) {
      physical[field] = value;
      // In a mixed schema, keep an approved legacy mirror in sync when both
      // physical columns exist. Existing conflicts are rejected above.
      (contract.aliases[field] || []).forEach(aliasName => {
        if (contract.headers.indexOf(aliasName) >= 0) physical[aliasName] = value;
      });
      return;
    }
    const alias = (contract.aliases[field] || []).find(name => contract.headers.indexOf(name) >= 0);
    if (alias) {
      physical[alias] = value;
      return;
    }
    if (value !== undefined && value !== null && value !== '') unsupported.push(field);
  });
  if (unsupported.length) {
    throw new Error('The existing ' + contract.tab + ' header layout cannot safely store these Phase 10 fields: ' +
      unsupported.join(', ') + '. No row was changed. A separately approved schema change or a confirmed semantic mapping is required.');
  }
  // Omit untouched legacy-only headers from the update object. The generic
  // update helper leaves omitted columns unchanged, including formulas and dates.
  return { contract: contract, physicalRecord: physical };
}


function safeGetRecordsBySheetName_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    const kind = sheetName === resolvePhase10TabName_('procurement') ? 'procurement'
      : (sheetName === resolvePhase10TabName_('financials') ? 'financials' : '');
    const readRows = function () {
      const contract = kind ? getPhase10StorageContract_(kind) : null;
      return getTableRecords_(sheetName).map(r => {
        const copy = kind ? normalizePhase10Record_(kind, r, contract) : Object.assign({}, r);
        delete copy._rowIndex;
        return copy;
      });
    };
    return kind ? withPhase10MutationLock_(readRows) : readRows();
  } catch (e) {
    return [];
  }
}


function resolvePhase10PermCtx_(action, pid, preferredKeys) {
  const keys = preferredKeys || ['Financials', 'Financial Monitoring', 'Budget & Financials', 'Procurement & Financials', 'Procurement'];
  let lastErr = null;

  for (let i = 0; i < keys.length; i++) {
    try {
      return assertPermission_(keys[i], action, pid);
    } catch (e) {
      lastErr = e;
    }
  }

  try {
    const fallbackCtx = assertPermission_('Projects', 'view', pid);
    const roleStr = String(fallbackCtx.role || fallbackCtx.userRole || '').trim().toLowerCase();
    if (roleStr === 'administrator' || roleStr === 'admin' || fallbackCtx.isGlobalViewer) {
      return fallbackCtx;
    }
  } catch (ignore) {}

  throw lastErr || new Error('Permission Denied');
}

/**
 * Summarize procurement statuses without conflating delivery and logistics states.
 * Missing Delivery_Status is unclassified, not implicitly Pending.
 */

function summarizePhase10ProcurementStatus_(records, availableHeaders) {
  const closedDeliveryStates = ['delivered', 'received', 'completed', 'closed', 'cancelled'];
  const deliveryStatusFieldAvailable = (availableHeaders || []).indexOf('Delivery_Status') >= 0;
  let openShipmentsCount = 0;
  let unclassifiedDeliveryStatusCount = 0;
  let delayedLogisticsCount = 0;

  (records || []).forEach(record => {
    if (deliveryStatusFieldAvailable) {
      const deliveryStatus = String(record.Delivery_Status || '').trim().toLowerCase();
      if (!deliveryStatus) {
        unclassifiedDeliveryStatusCount++;
      } else if (!closedDeliveryStates.includes(deliveryStatus)) {
        openShipmentsCount++;
      }
    }

    if (String(record.Logistics_Status || '').toLowerCase().includes('delay')) {
      delayedLogisticsCount++;
    }
  });

  return {
    deliveryStatusFieldAvailable: deliveryStatusFieldAvailable,
    openShipmentsCount: openShipmentsCount,
    unclassifiedDeliveryStatusCount: unclassifiedDeliveryStatusCount,
    delayedLogisticsCount: delayedLogisticsCount
  };
}

/**
 * Fetches project-scoped Procurement & Logistics records and Financial Monitoring
 * records, plus variance and budget burn summaries.
 */
/** Fetches project-scoped Procurement and Financial records with schema compatibility diagnostics. */

function apiGetProcurementFinancialData(projectId) {
  return withPhase10MutationLock_(function () {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const ctx = assertPermission_('Procurement_Logistics', 'view', pid);
  assertPermission_('Financial_Monitoring', 'view', pid);
  const finPerms = ctx.permissions['Financial_Monitoring'] || {};
  const procPerms = ctx.permissions['Procurement_Logistics'] || {};

  const procTab = resolvePhase10TabName_('procurement');
  const finTab = resolvePhase10TabName_('financials');

  const procurementItems = safeGetRecordsBySheetName_(procTab)
    .filter(item => String(item.Project_ID || '').trim() === pid);

  const financialItems = safeGetRecordsBySheetName_(finTab)
    .filter(item => String(item.Project_ID || '').trim() === pid);

  let totalBudget = 0;
  let totalActual = 0;
  const financialSchemaCompatibility = getPhase10WriteCompatibility_('financials');
  const committedSummary = summarizePhase10CommittedAmounts_(financialItems, financialSchemaCompatibility.availableHeaders);

  const enrichedFinancials = financialItems.map(f => {
    const budget = Number(f.Budget_Amount) || 0;
    const committedConflict = (f._phase10AliasConflicts || []).some(conflict => conflict.canonical === 'Committed_Amount');
    const committedRaw = f.Committed_Amount;
    const committedKnown = committedSummary.reason !== 'FIELD_NOT_PRESENT' && !committedConflict && committedRaw !== undefined && committedRaw !== null &&
      String(committedRaw).trim() !== '' && Number.isFinite(Number(committedRaw)) && Number(committedRaw) >= 0;
    const committed = committedKnown ? Number(committedRaw) : null;
    const actual = Number(f.Actual_Spend) || 0;
    const forecast = f.Forecast_Cost === '' || f.Forecast_Cost == null ? null : Number(f.Forecast_Cost);
    const variance = Number((budget - actual).toFixed(2));
    const remaining = committedKnown ? Number((budget - actual - committed).toFixed(2)) : null;
    const forecastVariance = forecast !== null && Number.isFinite(forecast) ? Number((budget - forecast).toFixed(2)) : null;
    const burnPct = budget > 0 ? Number(((actual / budget) * 100).toFixed(1)) : 0;
    totalBudget += budget;
    totalActual += actual;
    return Object.assign({}, f, {
      Budget_Amount: budget, Committed_Amount: committed, Actual_Spend: actual,
      Forecast_Cost: forecast, Remaining_Budget: remaining, Cost_Variance: forecastVariance,
      Committed_Available: committedKnown, Variance_Amount: variance, Burn_Pct: burnPct
    });
  });

  const totalProcurementValue = procurementItems.reduce((sum, p) => {
    const lineCost = Number(p.Total_Cost);
    if (!isNaN(lineCost) && lineCost > 0) return sum + lineCost;
    const qty = Number(p.Quantity) || 0;
    const unit = Number(p.Unit_Cost) || 0;
    return sum + (qty * unit);
  }, 0);

  const procurementSchemaCompatibility = getPhase10WriteCompatibility_('procurement');
  const procurementStatusSummary = summarizePhase10ProcurementStatus_(
    procurementItems, procurementSchemaCompatibility.availableHeaders
  );

  const totalVariance = Number((totalBudget - totalActual).toFixed(2));
  const overallBurnPct = totalBudget > 0 ? Number(((totalActual / totalBudget) * 100).toFixed(1)) : 0;

  const mainWbs = safeGetRecordsBySheetName_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  return {
    success: true,
    projectId: pid,
    procurementItems: procurementItems,
    financialItems: enrichedFinancials,
    mainWbs: mainWbs,
    summary: {
      procurementCount: procurementItems.length,
      deliveryStatusFieldAvailable: procurementStatusSummary.deliveryStatusFieldAvailable,
      openShipmentsCount: procurementStatusSummary.openShipmentsCount,
      unclassifiedDeliveryStatusCount: procurementStatusSummary.unclassifiedDeliveryStatusCount,
      delayedLogisticsCount: procurementStatusSummary.delayedLogisticsCount,
      totalProcurementValue: Number(totalProcurementValue.toFixed(2)),
      totalBudget: Number(totalBudget.toFixed(2)),
      totalCommitted: committedSummary.total,
      committedAvailable: committedSummary.available,
      committedUnavailableReason: committedSummary.reason,
      totalActual: Number(totalActual.toFixed(2)),
      totalVariance: totalVariance,
      overallBurnPct: overallBurnPct
    },
    schemaCompatibility: {
      procurement: procurementSchemaCompatibility,
      financials: financialSchemaCompatibility
    },
    schemaDiagnostics: {
      procurement: buildPhase10SchemaDiagnostics_('procurement', getTableRecords_(procTab), pid),
      financials: buildPhase10SchemaDiagnostics_('financials', getTableRecords_(finTab), pid)
    },
    permissions: {
      procurement: {
        create: Boolean(procPerms.create),
        edit: Boolean(procPerms.edit),
        delete: Boolean(procPerms.delete)
      },
      financials: {
        create: Boolean(finPerms.create),
        edit: Boolean(finPerms.edit),
        delete: Boolean(finPerms.delete)
      }
    }
  };
  });
}

/**
 * Serialize a Phase 10 mutation across identity read, row mutation, and audit write.
 * Database helpers detect an already-held script lock and do not release the caller's lock.
 */

function withPhase10MutationLock_(callback) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(30000);
  try {
    return callback();
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

/** Delete one already-verified Phase 10 row by its physical identity without compaction. */

function deletePhase10RowByIdentity_(tabName, idColumn, recordId) {
  const matches = getTableRecords_(tabName).filter(row =>
    String(row[idColumn] || '').trim() === String(recordId || '').trim()
  );
  if (matches.length !== 1) {
    throw new Error('Phase 10 rollback expected one row for ' + idColumn + ' ' + recordId +
      ' but found ' + matches.length + '.');
  }
  getMasterSpreadsheet_().getSheetByName(tabName).deleteRow(matches[0]._rowIndex);
  invalidateTableCache_(tabName);
  return true;
}

/** Restore a deleted Phase 10 row at its original position, preserving formulas. */

function restorePhase10DeletedRow_(tabName, rowIndex, values, formulas) {
  const sheet = getMasterSpreadsheet_().getSheetByName(tabName);
  if (!sheet) throw new Error('Database table not found while restoring deleted Phase 10 row: ' + tabName);
  sheet.insertRowBefore(rowIndex);
  const range = sheet.getRange(rowIndex, 1, 1, values.length);
  range.setValues([values]);
  (formulas || []).forEach((formula, index) => {
    if (formula) sheet.getRange(rowIndex, index + 1).setFormula(formula);
  });
  invalidateTableCache_(tabName);
  return true;
}

/**
 * Read back a Phase 10 row set after an uncertain primary write. Cache invalidation
 * is required because the write helper may have thrown before its normal invalidation.
 */

function getPhase10RowsByIdentity_(tabName, idColumn, recordId) {
  invalidateTableCache_(tabName);
  return getTableRecords_(tabName).filter(row =>
    String(row[idColumn] || '').trim() === String(recordId || '').trim()
  );
}

/** Compensate a create helper that threw after it may have persisted the new row. */

function recoverPhase10CreateWriteFailure_(tabName, idColumn, recordId, label, primaryError) {
  const matches = getPhase10RowsByIdentity_(tabName, idColumn, recordId);
  if (!matches.length) {
    throw new Error(label + ' write failed and no row with the generated identity was found. Inspect the sheet before retrying. Primary error: ' + primaryError.message);
  }
  if (matches.length !== 1) {
    throw new Error(label + ' write failed and ' + matches.length + ' rows now share the generated identity. Manual reconciliation is required. Primary error: ' + primaryError.message);
  }
  try {
    deletePhase10RowByIdentity_(tabName, idColumn, recordId);
  } catch (rollbackError) {
    throw new Error(label + ' write failed after a row appeared, and cleanup could not be confirmed. Manual reconciliation is required. Primary error: ' +
      primaryError.message + ' | Cleanup error: ' + rollbackError.message);
  }
  throw new Error(label + ' write failed after the row was persisted; the new row was removed. Primary error: ' + primaryError.message);
}

/**
 * Recover an update helper that threw. Restore only when every affected field is
 * still either its before-value or requested after-value; unknown third-party
 * values are never overwritten automatically.
 */

function recoverPhase10UpdateWriteFailure_(tabName, idColumn, recordId, desiredPatch, rollbackPatch, label, primaryError) {
  const matches = getPhase10RowsByIdentity_(tabName, idColumn, recordId);
  if (matches.length !== 1) {
    throw new Error(label + ' update failed and the target identity is not unique after the write attempt. Manual reconciliation is required. Primary error: ' + primaryError.message);
  }
  const current = matches[0];
  const keys = Object.keys(rollbackPatch || {});
  const isSame = (a, b) => String(a == null ? '' : a) === String(b == null ? '' : b);
  let changed = false;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const before = rollbackPatch[key];
    const after = desiredPatch[key];
    if (isSame(current[key], before)) continue;
    if (isSame(current[key], after)) {
      changed = true;
      continue;
    }
    throw new Error(label + ' update failed and field ' + key + ' contains an unexpected value. No automatic rollback was attempted; manual reconciliation is required. Primary error: ' + primaryError.message);
  }
  if (!changed) {
    throw new Error(label + ' update failed before any requested field change was observed. Verify the record before retrying. Primary error: ' + primaryError.message);
  }
  try {
    updateRecordById_(tabName, idColumn, recordId, rollbackPatch);
    const restored = getPhase10RowsByIdentity_(tabName, idColumn, recordId);
    if (restored.length !== 1 || keys.some(key => !isSame(restored[0][key], rollbackPatch[key]))) {
      throw new Error('Restored field values did not verify.');
    }
  } catch (rollbackError) {
    throw new Error(label + ' update failed and compensating restoration could not be confirmed. Manual reconciliation is required. Primary error: ' +
      primaryError.message + ' | Rollback error: ' + rollbackError.message);
  }
  throw new Error(label + ' update was restored after the primary write reported an error. Primary error: ' + primaryError.message);
}

/** Recover a delete helper that threw after it may have removed the target row. */

function recoverPhase10DeleteWriteFailure_(tabName, rowIndex, idColumn, recordId, values, formulas, label, primaryError) {
  const matches = getPhase10RowsByIdentity_(tabName, idColumn, recordId);
  if (matches.length === 1) {
    throw new Error(label + ' deletion failed before the target row was removed. Verify the record before retrying. Primary error: ' + primaryError.message);
  }
  if (matches.length > 1) {
    throw new Error(label + ' deletion failed and duplicate identities are present. Manual reconciliation is required. Primary error: ' + primaryError.message);
  }
  try {
    restorePhase10DeletedRow_(tabName, rowIndex, values, formulas);
    const restored = getPhase10RowsByIdentity_(tabName, idColumn, recordId);
    if (restored.length !== 1) throw new Error('Restored identity could not be verified.');
  } catch (rollbackError) {
    throw new Error(label + ' deletion failed after the row disappeared and restoration could not be confirmed. Manual reconciliation is required. Primary error: ' +
      primaryError.message + ' | Restore error: ' + rollbackError.message);
  }
  throw new Error(label + ' deletion was restored after the primary delete reported an error. Primary error: ' + primaryError.message);
}

/**
 * Creates or updates a Procurement & Logistics record and writes an Audit_Logs entry.
 */

function assertPhase10ModuleScope_(projectId, moduleId) {
  const pid = String(projectId || '').trim();
  const mid = String(moduleId || '').trim();
  if (!mid) return true;
  const module = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mid);
  if (!module || String(module.Project_ID || '').trim() !== pid || isTruthySheetFlag_(module.Is_Archived)) {
    throw new Error('The selected Module must be active and belong to the same Project.');
  }
  return true;
}


function apiSaveProcurementItem(projectId, payload) {
  return withPhase10MutationLock_(function () {
    if (!projectId) throw new Error('Project_ID is required.');
    const pid = String(projectId).trim(); payload = payload || {};
    const rawId = String(payload.Procurement_ID || '').trim(), isUpdate = Boolean(rawId);
    const ctx = assertPermission_('Procurement', isUpdate ? 'edit' : 'create', pid);
    const contract = getPhase10StorageContract_('procurement'), tab = contract.tab;
    const compatibility = getPhase10WriteCompatibility_('procurement');
    if (!compatibility.canWrite) throw new Error('Procurement schema is not ready for safe writes. Unsupported fields: ' + compatibility.unsupportedFields.join(', '));
    const existing = rawId ? findPhase10RecordRowById_('procurement', rawId) : null;
    if (rawId && !existing) throw new Error('Procurement item not found: ' + rawId);
    if (existing) assertRecordProjectOwnership_(existing, pid, 'Procurement item');
    const description = String(payload.Item_Description || '').trim();
    if (!description) throw new Error('Item Description is required.');
    assertPhase10ModuleScope_(pid, payload.Main_WBS_ID);
    const qty = field => { const raw=payload[field]; if(raw==null||String(raw).trim()==='')return 0; const n=Number(raw); if(!Number.isFinite(n)||n<0)throw new Error(field.replace(/_/g,' ')+' must be a valid non-negative number.'); return n; };
    const required=qty('Required_Quantity'), ordered=qty('Ordered_Quantity'), delivered=qty('Delivered_Quantity'), unitCost=qty('Unit_Cost');
    if(delivered>ordered) throw new Error('Delivered Quantity cannot exceed Ordered Quantity.');
    const date = (value,label) => { const v=String(value||'').trim(); if(!v)return ''; if(!/^\d{4}-\d{2}-\d{2}$/.test(v))throw new Error(label+' must use YYYY-MM-DD format.'); const d=new Date(v+'T00:00:00Z'); if(isNaN(d.getTime())||d.toISOString().slice(0,10)!==v)throw new Error(label+' is not a valid calendar date.'); return v; };
    const id=isUpdate?rawId:generateNextId_(tab,contract.preferredIdentityHeader,'PRC',4);
    const record={Procurement_ID:id,Project_ID:pid,Main_WBS_ID:String(payload.Main_WBS_ID||'').trim(),
      PO_Or_Reference:String(payload.PO_Or_Reference||'').trim(),Item_Description:description,
      Item_Category:String(payload.Item_Category||'').trim(),Vendor_Or_Carrier:String(payload.Vendor_Or_Carrier||'').trim(),
      Required_Quantity:required,Ordered_Quantity:ordered,Unit_Of_Measure:String(payload.Unit_Of_Measure||'').trim(),
      Delivered_Quantity:delivered,Outstanding_Quantity:Number((ordered-delivered).toFixed(6)),
      Unit_Cost:unitCost,Total_Cost:Number((ordered*unitCost).toFixed(2)),
      Expected_Delivery_Date:date(payload.Expected_Delivery_Date,'Expected Delivery Date'),
      Actual_Delivery_Date:date(payload.Actual_Delivery_Date,'Actual Delivery Date'),
      Manufacturing_Status:String(payload.Manufacturing_Status||'Pending').trim(),
      Delivery_Status:String(payload.Delivery_Status||'Pending').trim(),
      Logistics_Status:String(payload.Logistics_Status||'Pending').trim(),Remarks:String(payload.Remarks||'').trim()};
    let previous=null;
    if(existing){
      previous=Object.assign({},existing); ['_rowIndex','_phase10PhysicalIdColumn','_phase10PhysicalId','_phase10AliasConflicts'].forEach(k=>delete previous[k]);
      const physical=buildPhase10PhysicalRecord_('procurement',record,existing), rollback={};
      Object.keys(physical.physicalRecord).forEach(k=>rollback[k]=existing[k]===undefined?'':existing[k]);
      try{updateRecordById_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,physical.physicalRecord);}
      catch(err){recoverPhase10UpdateWriteFailure_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,physical.physicalRecord,rollback,'Procurement',err);}
      try{writeAuditLog_(ctx,'UPDATE_PROCUREMENT',tab,id,previous,record,'Updated procurement/logistics item');}
      catch(err){try{updateRecordById_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,rollback);}catch(rb){throw new Error('Procurement update audit failed and rollback could not be confirmed. '+err.message+' | '+rb.message);}throw new Error('Procurement update was rolled back because its audit record could not be written: '+err.message);}
    }else{
      const physical=buildPhase10PhysicalRecord_('procurement',record,null);
      try{insertRecord_(tab,physical.physicalRecord);}catch(err){recoverPhase10CreateWriteFailure_(tab,contract.preferredIdentityHeader,id,'Procurement',err);}
      try{writeAuditLog_(ctx,'CREATE_PROCUREMENT',tab,id,null,record,'Created procurement/logistics item');}
      catch(err){try{deletePhase10RowByIdentity_(tab,contract.preferredIdentityHeader,id);}catch(rb){throw new Error('Procurement create audit failed and rollback could not be confirmed. '+err.message+' | '+rb.message);}throw new Error('Procurement creation was rolled back because its audit record could not be written: '+err.message);}
    }
    return {success:true,item:record};
  });
}

/**
 * Deletes a Procurement & Logistics record and writes an Audit_Logs entry.
 */

function apiDeleteProcurementItem(projectId, procurementId) {
  return withPhase10MutationLock_(function () {
  if (!projectId || !procurementId) throw new Error('Project_ID and Procurement_ID are required.');
  const pid = String(projectId).trim();
  const ctx = assertPermission_('Procurement', 'delete', pid);

  const procTab = resolvePhase10TabName_('procurement');
  const existing = findPhase10RecordRowById_('procurement', procurementId);
  if (!existing) throw new Error('Procurement item not found: ' + procurementId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Procurement item does not belong to the active project.');
  }

  const prevClean = Object.assign({}, existing);
  delete prevClean._rowIndex;
  delete prevClean._phase10PhysicalIdColumn;
  delete prevClean._phase10PhysicalId;
  delete prevClean._phase10AliasConflicts;

  const sheet = getMasterSpreadsheet_().getSheetByName(procTab);
  const lastCol = sheet.getLastColumn();
  const rowRange = sheet.getRange(existing._rowIndex, 1, 1, lastCol);
  const previousValues = rowRange.getValues()[0];
  const previousFormulas = rowRange.getFormulas()[0];
  try {
    sheet.deleteRow(existing._rowIndex);
    invalidateTableCache_(procTab);
  } catch (writeError) {
    recoverPhase10DeleteWriteFailure_(procTab, existing._rowIndex, existing._phase10PhysicalIdColumn, existing._phase10PhysicalId, previousValues, previousFormulas, 'Procurement', writeError);
  }
  try {
    writeAuditLog_(ctx, 'DELETE_PROCUREMENT', procTab, procurementId, prevClean, null, 'Deleted procurement/logistics item');
  } catch (auditError) {
    try {
      restorePhase10DeletedRow_(procTab, existing._rowIndex, previousValues, previousFormulas);
    } catch (rollbackError) {
      throw new Error('Procurement delete audit failed and row restoration could not be confirmed. Manual reconciliation is required. Audit error: ' +
        auditError.message + ' | Rollback error: ' + rollbackError.message);
    }
    throw new Error('Procurement deletion was rolled back because its audit record could not be written: ' + auditError.message);
  }
  return { success: true, status: 'DELETED', entityType: 'Procurement', recordId: String(procurementId), projectId: pid };
  });
}

/**
 * Creates or updates a Financial Monitoring record and writes an Audit_Logs entry.
 */

function apiSaveFinancialItem(projectId, payload) {
  return withPhase10MutationLock_(function () {
    if (!projectId) throw new Error('Project_ID is required.');
    const pid=String(projectId).trim(); payload=payload||{};
    const rawId=String(payload.Financial_ID||'').trim(), isUpdate=Boolean(rawId);
    const ctx=assertPermission_('Financials',isUpdate?'edit':'create',pid);
    const contract=getPhase10StorageContract_('financials'), tab=contract.tab;
    const compatibility=getPhase10WriteCompatibility_('financials');
    if(!compatibility.canWrite)throw new Error('Financial schema is not ready for safe writes. Unsupported fields: '+compatibility.unsupportedFields.join(', '));
    const existing=rawId?findPhase10RecordRowById_('financials',rawId):null;
    if(rawId&&!existing)throw new Error('Financial item not found: '+rawId);
    if(existing)assertRecordProjectOwnership_(existing,pid,'Financial item');
    const category=String(payload.Cost_Category||'').trim(); if(!category)throw new Error('Cost Category is required.');
    assertPhase10ModuleScope_(pid, payload.Main_WBS_ID);
    const amount=(field,label,optional)=>{const raw=payload[field];if(raw==null||String(raw).trim()===''){return optional?null:0;}const n=Number(raw);if(!Number.isFinite(n)||n<0)throw new Error(label+' must be a valid non-negative amount.');return Number(n.toFixed(2));};
    const budget=amount('Budget_Amount','Budget Amount',false), committed=amount('Committed_Amount','Committed Amount',true);
    const actual=amount('Actual_Spend','Actual Spend',false), forecast=amount('Forecast_Cost','Forecast Cost',true);
    const remaining=committed===null?'':Number((budget-actual-committed).toFixed(2));
    const costVariance=forecast===null?'':Number((budget-forecast).toFixed(2));
    const transactionDate=String(payload.Transaction_Date||'').trim();
    if(transactionDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)||isNaN(new Date(transactionDate+'T00:00:00Z').getTime())||new Date(transactionDate+'T00:00:00Z').toISOString().slice(0,10)!==transactionDate))throw new Error('Transaction Date must be a valid calendar date in YYYY-MM-DD format.');
    const id=isUpdate?rawId:generateNextId_(tab,contract.preferredIdentityHeader,'FIN',4);
    const record={Financial_ID:id,Project_ID:pid,Main_WBS_ID:String(payload.Main_WBS_ID||'').trim(),
      Cost_Category:category,Line_Item_Description:String(payload.Line_Item_Description||'').trim(),
      Budget_Amount:budget,Committed_Amount:committed===null?'':committed,Actual_Spend:actual,
      Forecast_Cost:forecast===null?'':forecast,Remaining_Budget:remaining,Cost_Variance:costVariance,
      Financial_Status:String(payload.Financial_Status||'On Track').trim(),
      Payment_Milestone:String(payload.Payment_Milestone||'').trim(),Payment_Status:String(payload.Payment_Status||'').trim(),
      Transaction_Date:transactionDate,Remarks:String(payload.Remarks||'').trim()};
    if(existing){
      const previous=Object.assign({},existing);['_rowIndex','_phase10PhysicalIdColumn','_phase10PhysicalId','_phase10AliasConflicts'].forEach(k=>delete previous[k]);
      const physical=buildPhase10PhysicalRecord_('financials',record,existing),rollback={};
      Object.keys(physical.physicalRecord).forEach(k=>rollback[k]=existing[k]===undefined?'':existing[k]);
      try{updateRecordById_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,physical.physicalRecord);}
      catch(err){recoverPhase10UpdateWriteFailure_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,physical.physicalRecord,rollback,'Financial',err);}
      try{writeAuditLog_(ctx,'UPDATE_FINANCIAL',tab,id,previous,record,'Updated financial monitoring item');}
      catch(err){try{updateRecordById_(tab,existing._phase10PhysicalIdColumn,existing._phase10PhysicalId,rollback);}catch(rb){throw new Error('Financial update audit failed and rollback could not be confirmed. '+err.message+' | '+rb.message);}throw new Error('Financial update was rolled back because its audit record could not be written: '+err.message);}
    }else{
      const physical=buildPhase10PhysicalRecord_('financials',record,null);
      try{insertRecord_(tab,physical.physicalRecord);}catch(err){recoverPhase10CreateWriteFailure_(tab,contract.preferredIdentityHeader,id,'Financial',err);}
      try{writeAuditLog_(ctx,'CREATE_FINANCIAL',tab,id,null,record,'Created financial monitoring item');}
      catch(err){try{deletePhase10RowByIdentity_(tab,contract.preferredIdentityHeader,id);}catch(rb){throw new Error('Financial create audit failed and rollback could not be confirmed. '+err.message+' | '+rb.message);}throw new Error('Financial creation was rolled back because its audit record could not be written: '+err.message);}
    }
    return {success:true,item:record};
  });
}

/**
 * Deletes a Financial Monitoring record and writes an Audit_Logs entry.
 */

function apiDeleteFinancialItem(projectId, financialId) {
  return withPhase10MutationLock_(function () {
  if (!projectId || !financialId) throw new Error('Project_ID and Financial_ID are required.');
  const pid = String(projectId).trim();
  const ctx = assertPermission_('Financials', 'delete', pid);

  const finTab = resolvePhase10TabName_('financials');
  const existing = findPhase10RecordRowById_('financials', financialId);
  if (!existing) throw new Error('Financial item not found: ' + financialId);
  if (String(existing.Project_ID || '').trim() !== pid) {
    throw new Error('Financial item does not belong to the active project.');
  }

  const prevClean = Object.assign({}, existing);
  delete prevClean._rowIndex;
  delete prevClean._phase10PhysicalIdColumn;
  delete prevClean._phase10PhysicalId;
  delete prevClean._phase10AliasConflicts;

  const sheet = getMasterSpreadsheet_().getSheetByName(finTab);
  const lastCol = sheet.getLastColumn();
  const rowRange = sheet.getRange(existing._rowIndex, 1, 1, lastCol);
  const previousValues = rowRange.getValues()[0];
  const previousFormulas = rowRange.getFormulas()[0];
  try {
    sheet.deleteRow(existing._rowIndex);
    invalidateTableCache_(finTab);
  } catch (writeError) {
    recoverPhase10DeleteWriteFailure_(finTab, existing._rowIndex, existing._phase10PhysicalIdColumn, existing._phase10PhysicalId, previousValues, previousFormulas, 'Financial', writeError);
  }
  try {
    writeAuditLog_(ctx, 'DELETE_FINANCIAL', finTab, financialId, prevClean, null, 'Deleted financial monitoring item');
  } catch (auditError) {
    try {
      restorePhase10DeletedRow_(finTab, existing._rowIndex, previousValues, previousFormulas);
    } catch (rollbackError) {
      throw new Error('Financial delete audit failed and row restoration could not be confirmed. Manual reconciliation is required. Audit error: ' +
        auditError.message + ' | Rollback error: ' + rollbackError.message);
    }
    throw new Error('Financial deletion was rolled back because its audit record could not be written: ' + auditError.message);
  }
  return { success: true, status: 'DELETED', entityType: 'Financial_Monitoring', recordId: String(financialId), projectId: pid };
  });
}

// ============================================================================
// PHASE 11: EXECUTIVE PORTFOLIO DASHBOARD, REPORTS & AUDIT TRAIL MODULE
// ============================================================================


function resolvePhase11TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'audit') return tabs.AUDIT_LOGS || tabs.AUDIT || 'Audit_Logs';
  if (kind === 'weekly') return tabs.WEEKLY_REPORTS || 'Weekly_Reports';
  // Progress reporting is stored in the canonical Progress_Updates table.
  // Keep dashboard/digest reads aligned with DB_CONFIG and DatabaseSchema.gs.
  if (kind === 'progress') return tabs.PROGRESS_UPDATES || 'Progress_Updates';
  if (kind === 'workload') return tabs.TEAM_WORKLOAD || 'Team_Workload';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  if (kind === 'financials') return tabs.FINANCIALS || tabs.FINANCIAL_MONITORING || 'Financial_Monitoring';
  return tabs.PROJECTS || 'Projects';
}


function safePhase11Records_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    if (!ss.getSheetByName(sheetName)) throw new Error('Required database table is missing.');
    const kind = sheetName === resolvePhase10TabName_('procurement') ? 'procurement'
      : (sheetName === resolvePhase10TabName_('financials') ? 'financials' : '');
    const readRows = function () {
      const contract = kind ? getPhase10StorageContract_(kind) : null;
      return getTableRecords_(sheetName).map(r => {
        const copy = kind ? normalizePhase10Record_(kind, r, contract) : Object.assign({}, r);
        delete copy._rowIndex;
        return copy;
      });
    };
    return kind ? withPhase10MutationLock_(readRows) : readRows();
  } catch (e) {
    throw new Error('Executive Dashboard source unavailable [' + sheetName + ']: ' + String(e && e.message || e));
  }
}

/** Builds the Executive Portfolio Dashboard roll-up and permission-scoped audit payload. */

function apiGetExecutiveDashboardData(activeProjectId) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  const ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Progress', 'Weekly_Reports', 'WBS_Schedule']);

  const projectsAll = safePhase11Records_(resolvePhase11TabName_('projects'));
  const visibleProjects = projectsAll.filter(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey) return false;
    return ctx.isGlobalViewer || ctx.assignedProjectIds.includes(pKey);
  });

  const visibleIdSet = new Set(visibleProjects.map(p => String(p.Project_ID || '').trim()));
  const dashboardMainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS);
  const dashboardActivities = getTableRecords_(DB_CONFIG.TABS.SUB_WBS);
  const dashboardTasks = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES);

  const workloadAll = safePhase11Records_(resolvePhase11TabName_('workload'))
    .filter(w => visibleIdSet.has(String(w.Assigned_Project_ID || '').trim()));

  const canViewFinancial = Boolean(ctx.permissions['Financial_Monitoring'] && ctx.permissions['Financial_Monitoring'].view);
  const canViewProcurement = Boolean(ctx.permissions['Procurement_Logistics'] && ctx.permissions['Procurement_Logistics'].view);
  const finAll = canViewFinancial ? safePhase11Records_(resolvePhase11TabName_('financials')).filter(f => visibleIdSet.has(String(f.Project_ID || '').trim())) : [];
  let financialHeaders = [];
  let financialSchemaReadable = canViewFinancial;
  if (canViewFinancial) {
    try {
      financialHeaders = getPhase10StorageContract_('financials').headers;
    } catch (schemaError) {
      financialSchemaReadable = false;
    }
  }
  const portfolioCommittedSummary = !canViewFinancial
    ? { available: false, total: null, reason: 'PERMISSION_DENIED' }
    : (!financialSchemaReadable
      ? { available: false, total: null, reason: 'SCHEMA_UNAVAILABLE' }
      : summarizePhase10CommittedAmounts_(finAll, financialHeaders));
  const procAll = canViewProcurement ? safePhase11Records_(resolvePhase11TabName_('procurement')).filter(pr => visibleIdSet.has(String(pr.Project_ID || '').trim())) : [];

  const progressAll = safePhase11Records_(resolvePhase11TabName_('progress'))
    .filter(pl => visibleIdSet.has(String(pl.Project_ID || '').trim()));

  const weeklyAll = safePhase11Records_(resolvePhase11TabName_('weekly'))
    .filter(wr => visibleIdSet.has(String(wr.Project_ID || '').trim()));

  // Deduplicated active workload across visible projects
  const empAllocMap = {};
  const projOverloadCount = {};

  workloadAll.forEach(w => {
    const empId = String(w.Employee_ID || '').trim();
    const empName = String(w.Employee_Name || '').trim();
    const empKey = (empId || empName).toLowerCase();
    const status = String(w.Assignment_Status || 'Active').trim();
    const isActive = !['Completed', 'Cancelled', 'Released', 'Inactive'].includes(status);
    const pct = parseFloat(w.Workload_Allocation_Pct) || 0;
    const wPid = String(w.Assigned_Project_ID || '').trim();

    if (isActive && empKey) {
      if (!empAllocMap[empKey]) {
        empAllocMap[empKey] = {
          employeeName: empName || empId,
          totalPct: 0,
          projects: new Set()
        };
      }
      empAllocMap[empKey].totalPct = Number((empAllocMap[empKey].totalPct + pct).toFixed(1));
      if (wPid) empAllocMap[empKey].projects.add(wPid);
    }
  });

  const overallocatedPeople = [];
  Object.keys(empAllocMap).forEach(k => {
    const item = empAllocMap[k];
    if (item.totalPct > 100) {
      overallocatedPeople.push({
        employeeName: item.employeeName,
        totalPct: item.totalPct,
        projects: Array.from(item.projects)
      });
      item.projects.forEach(pId => {
        projOverloadCount[pId] = (projOverloadCount[pId] || 0) + 1;
      });
    }
  });

  // Per-project roll-up rows
  let portfolioBudget = 0;
  let portfolioActual = 0;

  const projectRows = visibleProjects.map(p => {
    const pId = String(p.Project_ID || '').trim();
    const pFin = finAll.filter(f => String(f.Project_ID || '').trim() === pId);
    const pProc = procAll.filter(pr => String(pr.Project_ID || '').trim() === pId);
    const pProg = progressAll.filter(pl => String(pl.Project_ID || '').trim() === pId);
    const pWeek = weeklyAll.filter(wr => String(wr.Project_ID || '').trim() === pId);

    const budget = pFin.reduce((s, f) => s + (Number(f.Budget_Amount) || 0), 0);
    const actual = pFin.reduce((s, f) => s + (Number(f.Actual_Spend) || 0), 0);
    const projectCommittedSummary = !canViewFinancial
      ? { available: false, total: null, reason: 'PERMISSION_DENIED' }
      : (!financialSchemaReadable
        ? { available: false, total: null, reason: 'SCHEMA_UNAVAILABLE' }
        : summarizePhase10CommittedAmounts_(pFin, financialHeaders));
    const variance = Number((budget - actual).toFixed(2));
    const burnPct = budget > 0 ? Number(((actual / budget) * 100).toFixed(1)) : 0;

    portfolioBudget += budget;
    portfolioActual += actual;

    // Executive progress is derived from effective WBS execution leaves, never from submitted Progress Log snapshots.
    let progressSummary = null;
    let progressError = '';
    try {
      const mains = dashboardMainWbs.filter(row => String(row.Project_ID || '').trim() === pId && !isTruthySheetFlag_(row.Is_Archived));
      const activities = dashboardActivities.filter(row => String(row.Project_ID || '').trim() === pId && !isTruthySheetFlag_(row.Is_Archived));
      const tasks = dashboardTasks.filter(row => String(row.Project_ID || '').trim() === pId && !isTruthySheetFlag_(row.Is_Archived));
      const projection = buildProjectWbsProgressProjection_(p, mains, activities, tasks);
      progressSummary = calculateProjectProgressSummaryFromProjection_(p, mains, activities, tasks, projection);
      if (!progressSummary.available) progressError = progressSummary.reason || 'PROJECT_PROGRESS_UNAVAILABLE';
    } catch (error) {
      progressError = String(error && error.message || error);
    }
    const latestProgress = progressSummary && progressSummary.available ? progressSummary.overallActual : null;
    const plannedProgress = progressSummary && progressSummary.available ? progressSummary.overallPlanned : null;

    return {
      Project_ID: pId,
      Project_Name: p.Project_Name || pId,
      Status: p.Status || p.Project_Status || 'Active',
      Budget_Amount: canViewFinancial ? Number(budget.toFixed(2)) : null,
      Committed_Amount: projectCommittedSummary.total,
      Committed_Available: projectCommittedSummary.available,
      Committed_Unavailable_Reason: projectCommittedSummary.reason,
      Actual_Spend: canViewFinancial ? Number(actual.toFixed(2)) : null,
      Variance_Amount: canViewFinancial ? variance : null,
      Burn_Pct: canViewFinancial ? burnPct : null,
      Procurement_Count: canViewProcurement ? pProc.length : null,
      Progress_Logs_Count: pProg.length,
      Weekly_Reports_Count: pWeek.length,
      Latest_Progress: latestProgress,
      Planned_Progress: plannedProgress,
      Progress_Data_Quality: progressSummary && progressSummary.available ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
      Progress_Unavailable_Reason: progressError,
      Rollup_Weight_Basis: progressSummary && progressSummary.available ? progressSummary.rollupWeightBasis : getProjectRollupWeightBasis_(p),
      Overallocated_Resources: projOverloadCount[pId] || 0
    };
  });

  // Audit logs (respecting global vs user scope)
  const rawAudit = safePhase11Records_(resolvePhase11TabName_('audit'));
  const currentUserEmail = String(ctx.userEmail || ctx.email || '').trim().toLowerCase();

  const filteredAudit = ctx.isAdmin ? rawAudit
    .filter(a => {
      if (ctx.isGlobalViewer) return true;
      const aProj = String(a.Project_ID || '').trim();
      if (aProj && visibleIdSet.has(aProj)) return true;
      const actor = String(a.Actor_Email || a.User_Email || a.Changed_By || '').trim().toLowerCase();
      return currentUserEmail && actor === currentUserEmail;
    })
    .slice(-100)
    .reverse() : [];

  const reportTargetId = (pid && visibleIdSet.has(pid))
    ? pid
    : (projectRows.length ? projectRows[0].Project_ID : '');

  const reportTargetRow = projectRows.find(r => r.Project_ID === reportTargetId) || null;
  const reportText = buildExecutiveReportText_(projectRows, reportTargetRow, overallocatedPeople);

  return {
    success: true,
    activeProjectId: reportTargetId,
    projectRows: projectRows,
    overallocatedPeople: overallocatedPeople,
    auditLogs: filteredAudit,
    reportText: reportText,
    moduleVisibility: { workload: true, progress: true, weeklyReports: true, financials: canViewFinancial, committed: portfolioCommittedSummary.available, procurement: canViewProcurement },
    summary: {
      visibleProjectsCount: projectRows.length,
      portfolioBudget: canViewFinancial ? Number(portfolioBudget.toFixed(2)) : null,
      portfolioCommitted: portfolioCommittedSummary.total,
      committedAvailable: portfolioCommittedSummary.available,
      committedUnavailableReason: portfolioCommittedSummary.reason,
      portfolioActual: canViewFinancial ? Number(portfolioActual.toFixed(2)) : null,
      portfolioVariance: canViewFinancial ? Number((portfolioBudget - portfolioActual).toFixed(2)) : null,
      overallocatedCount: overallocatedPeople.length,
      auditEventsCount: filteredAudit.length
    }
  };
}


function buildExecutiveReportText_(projectRows, focusProject, overallocatedPeople) {
  const lines = [];
  lines.push('EXECUTIVE PORTFOLIO & PROJECT STATUS BRIEF');
  lines.push('==========================================');
  lines.push('Visible Projects: ' + projectRows.length);

  const hasFinancialAccess = projectRows.every(r => r.Budget_Amount !== null && r.Actual_Spend !== null);
  const totBudget = hasFinancialAccess ? projectRows.reduce((s, r) => s + (Number(r.Budget_Amount) || 0), 0) : null;
  const totActual = hasFinancialAccess ? projectRows.reduce((s, r) => s + (Number(r.Actual_Spend) || 0), 0) : null;
  const totVar = hasFinancialAccess ? (totBudget - totActual).toFixed(2) : null;
  const hasCommittedAccess = hasFinancialAccess && projectRows.every(r => r.Committed_Available === true);
  const totCommitted = hasCommittedAccess
    ? projectRows.reduce((sum, r) => sum + (Number(r.Committed_Amount) || 0), 0)
    : null;
  lines.push('Portfolio Budget vs. Actual: ' + (hasFinancialAccess
    ? totBudget.toFixed(2) + ' / ' + totActual.toFixed(2) + ' (Variance: ' + totVar + ')'
    : 'Restricted (Financial_Monitoring.view required)'));
  lines.push('Portfolio Committed: ' + (!hasFinancialAccess
    ? 'Restricted (Financial_Monitoring.view required)'
    : (hasCommittedAccess ? totCommitted.toFixed(2) : 'Unavailable (Committed_Amount not present or conflicting)')));
  lines.push('Over-Allocated Team Members (>100%): ' + overallocatedPeople.length);
  lines.push('');

  if (focusProject) {
    lines.push('ACTIVE PROJECT FOCUS: ' + focusProject.Project_ID + ' — ' + focusProject.Project_Name);
    lines.push('- Status: ' + focusProject.Status);
    lines.push('- Budget / Actual / Variance: ' + (focusProject.Budget_Amount === null
      ? 'Restricted (Financial_Monitoring.view required)'
      : focusProject.Budget_Amount.toFixed(2) + ' / ' + focusProject.Actual_Spend.toFixed(2) + ' / ' + focusProject.Variance_Amount.toFixed(2) + ' (' + focusProject.Burn_Pct + '% burn)'));
    lines.push('- Committed: ' + (focusProject.Budget_Amount === null
      ? 'Restricted (Financial_Monitoring.view required)'
      : (focusProject.Committed_Available ? Number(focusProject.Committed_Amount).toFixed(2) : 'Unavailable')));
    lines.push('- Procurement Items: ' + (focusProject.Procurement_Count === null ? 'Restricted' : focusProject.Procurement_Count) +
      ' | Progress Logs: ' + focusProject.Progress_Logs_Count + ' | Weekly Reports: ' + focusProject.Weekly_Reports_Count);
    lines.push('- Progress: ' + (focusProject.Latest_Progress === null ? 'Unavailable (' + focusProject.Progress_Unavailable_Reason + ')' : focusProject.Latest_Progress + '% actual / ' + focusProject.Planned_Progress + '% planned'));
    lines.push('- Over-Allocated Resources on Project: ' + focusProject.Overallocated_Resources);
    lines.push('');
  }

  lines.push('PORTFOLIO BREAKDOWN:');
  projectRows.forEach(r => {
    const spendText = r.Budget_Amount === null ? 'Spend: Restricted' : 'Spend: ' + r.Actual_Spend.toFixed(2) + '/' + r.Budget_Amount.toFixed(2);
    const committedText = r.Budget_Amount === null ? 'Committed: Restricted' :
      (r.Committed_Available ? 'Committed: ' + Number(r.Committed_Amount).toFixed(2) : 'Committed: Unavailable');
    lines.push('* [' + r.Project_ID + '] ' + r.Project_Name + ' | Status: ' + r.Status + ' | Progress: ' + (r.Latest_Progress === null ? 'Unavailable' : r.Latest_Progress + '%') + ' | ' + spendText + ' | ' + committedText + ' | Over-Alloc: ' + r.Overallocated_Resources);
  });

  if (overallocatedPeople.length) {
    lines.push('');
    lines.push('RESOURCE CAPACITY ALERTS (>100%):');
    overallocatedPeople.forEach(o => {
      lines.push('* ' + o.employeeName + ' — ' + o.totalPct + '% across [' + o.projects.join(', ') + ']');
    });
  }

  return lines.join('\n');
}

// ============================================================================
// PHASE 12: ROLE & ACCESS ADMIN, SCOPED CSV EXPORT & PRODUCTION HARDENING
// ============================================================================


function resolvePhase12TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'roles') return tabs.ROLE_PERMISSIONS || tabs.PERMISSIONS || 'Role_Permissions';
  if (kind === 'users') return tabs.USERS || tabs.USER_ACCESS || 'Users';
  if (kind === 'workload') return tabs.TEAM_WORKLOAD || 'Team_Workload';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  if (kind === 'financials') return tabs.FINANCIALS || tabs.FINANCIAL_MONITORING || 'Financial_Monitoring';
  if (kind === 'projects') return tabs.PROJECTS || 'Projects';
  return kind;
}


function safePhase12Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    if (!ss.getSheetByName(sheetName)) throw new Error('Required database table is missing.');
    const kind = sheetName === resolvePhase10TabName_('procurement') ? 'procurement'
      : (sheetName === resolvePhase10TabName_('financials') ? 'financials' : '');
    const readRows = function () {
      const contract = kind ? getPhase10StorageContract_(kind) : null;
      return getTableRecords_(sheetName).map(r => {
        const copy = kind ? normalizePhase10Record_(kind, r, contract) : Object.assign({}, r);
        delete copy._rowIndex;
        return copy;
      });
    };
    return kind ? withPhase10MutationLock_(readRows) : readRows();
  } catch (e) {
    throw new Error('Scoped export/admin source unavailable [' + sheetName + ']: ' + String(e && e.message || e));
  }
}


function isPhase12AdminCtx_(ctx) {
  if (!ctx) return false;
  if (ctx.isGlobalViewer) return true;
  const roleVal = String(ctx.role || ctx.userRole || '').trim().toLowerCase();
  return roleVal === 'administrator' || roleVal === 'admin' || roleVal === 'super admin';
}

/**
 * Returns role permission entries and user access mappings for administrators.
 */
/** Returns role permission entries and user access mappings for authorized administrators. */

function apiGetRoleAccessAdminData(projectId) {
  const pid = projectId ? String(projectId).trim() : '';
  const ctx = assertPermission_('Projects', 'view', pid || null);
  const isAdmin = isPhase12AdminCtx_(ctx);

  const roleRows = safePhase12Rows_(resolvePhase12TabName_('roles'));
  const userRows = safePhase12Rows_(resolvePhase12TabName_('users')).map(u => {
    const clean = Object.assign({}, u);
    // Avoid exposing sensitive token/password fields if present
    Object.keys(clean).forEach(k => {
      if (/password|secret|token|hash/i.test(k)) delete clean[k];
    });
    return clean;
  });

  return {
    success: true,
    isAdmin: isAdmin,
    currentUser: ctx.userEmail || ctx.email || 'Current User',
    currentRole: ctx.role || ctx.userRole || (isAdmin ? 'Administrator' : 'Member'),
    rolePermissions: isAdmin ? roleRows : [],
    userAssignments: isAdmin ? userRows : []
  };
}

/**
 * Builds CSV text for an allowed dataset scoped to projectId (or accessible portfolio)
 * and records an EXPORT audit log entry.
 */

function apiExportScopedDatasetCsv(datasetKey, projectId) {
  const rawKey = String(datasetKey == null ? '' : datasetKey);
  const allowedKeys = ['portfolio', 'workload', 'procurement', 'financials'];
  if (rawKey !== rawKey.trim() || allowedKeys.indexOf(rawKey) === -1) {
    throw new Error('Unsupported CSV dataset key. Choose exactly one of: portfolio, workload, procurement, financials.');
  }
  const key = rawKey;
  const pid = projectId ? String(projectId).trim() : '';

  let moduleName = '';
  let rows = [];
  let filename = 'export.csv';
  let auditContext = null;
  let auditModule = '';
  let auditRecordId = '';
  let auditReason = '';

  if (key === 'workload') {
    if (!pid) throw new Error('Project_ID is required to export Team Workload.');
    moduleName = 'Team_Workload';
    auditContext = assertPermission_('Team_Workload', 'export', pid);
    auditModule = 'Team_Workload'; auditRecordId = pid; auditReason = 'Exported team workload CSV';
    rows = safePhase12Rows_(resolvePhase12TabName_('workload'))
      .filter(r => String(r.Assigned_Project_ID || '').trim() === pid);
    filename = 'team_workload_' + pid + '.csv';
  } else if (key === 'procurement') {
    if (!pid) throw new Error('Project_ID is required to export Procurement.');
    moduleName = 'Procurement';
    auditContext = resolvePhase10PermCtx_('export', pid, ['Procurement_Logistics', 'Procurement', 'Procurement & Logistics']);
    auditModule = 'Procurement'; auditRecordId = pid; auditReason = 'Exported procurement CSV';
    rows = safePhase12Rows_(resolvePhase12TabName_('procurement'))
      .filter(r => String(r.Project_ID || '').trim() === pid);
    filename = 'procurement_' + pid + '.csv';
  } else if (key === 'financials') {
    if (!pid) throw new Error('Project_ID is required to export Financials.');
    moduleName = 'Financials';
    auditContext = resolvePhase10PermCtx_('export', pid, ['Financial_Monitoring', 'Financials', 'Financial Monitoring']);
    auditModule = 'Financials'; auditRecordId = pid; auditReason = 'Exported financials CSV';
    rows = safePhase12Rows_(resolvePhase12TabName_('financials'))
      .filter(r => String(r.Project_ID || '').trim() === pid);
    filename = 'financials_' + pid + '.csv';
  } else {
    moduleName = 'Projects';
    auditContext = assertPermission_('Projects', 'view', pid || null);
    // Portfolio export may intentionally span every project visible to the user.
    // The central permission helper requires a Project_ID for WBS_Schedule, so
    // validate its view grant directly when no single project is selected.
    if (pid) {
      assertPermission_('WBS_Schedule', 'view', pid);
    } else if (!isPhase12AdminCtx_(auditContext) &&
        !(auditContext.permissions && auditContext.permissions['WBS_Schedule'] &&
          auditContext.permissions['WBS_Schedule'].view === true)) {
      throw new Error('Permission Denied: View is not enabled for WBS/Schedule portfolio data.');
    }
    const p = auditContext.permissions['Projects'] || {};
    if (!isPhase12AdminCtx_(auditContext) && p.export === false) {
      throw new Error('Permission Denied: Export is not enabled for Portfolio Projects.');
    }
    const allProjs = safePhase12Rows_(resolvePhase12TabName_('projects'));
    const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS);
    const activityRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS);
    const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES);
    rows = allProjs.filter(r => {
      const pKey = String(r.Project_ID || '').trim();
      if (!pKey) return false;
      return auditContext.isGlobalViewer || auditContext.assignedProjectIds.includes(pKey);
    }).map(function(project) {
      const projectId = String(project.Project_ID || '').trim();
      try {
        const mains = mainRows.filter(function(row) { return String(row.Project_ID || '').trim() === projectId && !isTruthySheetFlag_(row.Is_Archived); });
        const activities = activityRows.filter(function(row) { return String(row.Project_ID || '').trim() === projectId && !isTruthySheetFlag_(row.Is_Archived); });
        const tasks = taskRows.filter(function(row) { return String(row.Project_ID || '').trim() === projectId && !isTruthySheetFlag_(row.Is_Archived); });
        const projection = buildProjectWbsProgressProjection_(project, mains, activities, tasks);
        const summary = calculateProjectProgressSummaryFromProjection_(project, mains, activities, tasks, projection);
        if (!summary.available) throw new Error(summary.reason || 'Project WBS progress unavailable.');
        return Object.assign({}, project, {
          Effective_Overall_Planned_Progress: summary.overallPlanned,
          Effective_Overall_Actual_Progress: summary.overallActual,
          Rollup_Weight_Basis: summary.rollupWeightBasis,
          Progress_Data_Quality: summary.orphanTaskCount ? 'DEGRADED' : 'VALID',
          Progress_Unavailable_Reason: ''
        });
      } catch (error) {
        return Object.assign({}, project, {
          Effective_Overall_Planned_Progress: '',
          Effective_Overall_Actual_Progress: '',
          Rollup_Weight_Basis: getProjectRollupWeightBasis_(project),
          Progress_Data_Quality: 'UNAVAILABLE',
          Progress_Unavailable_Reason: String(error && error.message || error)
        });
      }
    });
    filename = 'portfolio_projects_summary.csv';
    auditModule = 'Projects'; auditRecordId = pid || 'PORTFOLIO'; auditReason = 'Exported portfolio projects CSV';
  }

  // Complete the read and CSV serialization before recording a successful export.
  // A valid zero-row result is still a successful export; read failures throw above.
  const csvText = convertRecordsToCsv_(rows, getScopedCsvHeaders_(key));
  try {
    writeAuditLog_(auditContext, 'EXPORT_CSV', auditModule, auditRecordId, null,
      { count: rows.length, dataset: key }, auditReason);
  } catch (auditError) {
    return {
      success: false, uncertain: true, dataset: key, module: moduleName,
      rowCount: rows.length, filename: filename,
      error: 'CSV data was prepared but export audit persistence could not be confirmed. Do not treat this as a verified export. ' +
        String(auditError && auditError.message || auditError)
    };
  }
  return { success: true, dataset: key, module: moduleName, rowCount: rows.length,
    filename: filename, csvContent: csvText };
}


function getScopedCsvHeaders_(datasetKey) {
  var tabName = datasetKey === 'portfolio' ? DB_CONFIG.TABS.PROJECTS
    : datasetKey === 'workload' ? resolvePhase12TabName_('workload')
    : datasetKey === 'procurement' ? resolvePhase12TabName_('procurement')
    : datasetKey === 'financials' ? resolvePhase12TabName_('financials') : '';
  if (!tabName) throw new Error('Unsupported CSV dataset key.');
  var schema = getPMSDatabaseSchema_();
  var definition = (schema.tabs || []).find(function(tab) { return tab.name === tabName; });
  if (!definition) throw new Error('CSV schema headers are unavailable for ' + tabName + '.');
  var headers = definition.headers.slice();
  if (datasetKey === 'portfolio') {
    ['Effective_Overall_Planned_Progress', 'Effective_Overall_Actual_Progress', 'Rollup_Weight_Basis',
      'Progress_Data_Quality', 'Progress_Unavailable_Reason'].forEach(function(field) {
      if (headers.indexOf(field) === -1) headers.push(field);
    });
  }
  return headers;
}

function convertRecordsToCsv_(rows, fallbackHeaders) {
  const headers = [], seen = {};
  (fallbackHeaders || []).forEach(function(header) {
    if (!seen[header]) { seen[header] = true; headers.push(header); }
  });
  (rows || []).forEach(function(row) {
    Object.keys(row || {}).forEach(function(key) {
      if (!seen[key]) { seen[key] = true; headers.push(key); }
    });
  });
  const escapeCell = function(value) {
    if (value === null || value === undefined) return '';
    var typedNumber = typeof value === 'number' && Number.isFinite(value);
    var text = String(value);
    if (!typedNumber && /^[\s\u0000-\u001F]*[=+\-@]/.test(text)) text = "'" + text;
    if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  };
  if (!headers.length) return 'No_Records\n';
  var lines = [headers.map(escapeCell).join(',')];
  (rows || []).forEach(function(row) {
    lines.push(headers.map(function(header) { return escapeCell(row[header]); }).join(','));
  });
  return lines.join('\r\n');
}
// ============================================================================
// PHASE 14: AUTOMATED ALERTS, THRESHOLD WARNINGS & DIGEST READINESS
// ============================================================================


function resolvePhase14TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'projects') return tabs.PROJECTS || 'Projects';
  if (kind === 'workload') return tabs.TEAM_WORKLOAD || 'Team_Workload';
  if (kind === 'financials') return tabs.FINANCIALS || tabs.FINANCIAL_MONITORING || 'Financial_Monitoring';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  return kind;
}


function safePhase14Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    if (!ss.getSheetByName(sheetName)) throw new Error('Required database table is missing.');
    const kind = sheetName === resolvePhase14TabName_('procurement') ? 'procurement'
      : (sheetName === resolvePhase14TabName_('financials') ? 'financials' : '');
    const readRows = function () {
      const contract = kind ? getPhase10StorageContract_(kind) : null;
      return getTableRecords_(sheetName).map(r => {
        const copy = kind ? normalizePhase10Record_(kind, r, contract) : Object.assign({}, r);
        delete copy._rowIndex;
        return copy;
      });
    };
    return kind ? withPhase10MutationLock_(readRows) : readRows();
  } catch (e) {
    throw new Error('Alert Thresholds source unavailable [' + sheetName + ']: ' + String(e && e.message || e));
  }
}

/** Evaluates resource allocation, financial burn, and procurement/logistics alert thresholds. */

function apiGetAlertThresholdsData(activeProjectId, options) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const opts = options || {};
  const maxAllocPct = Math.max(1, Number(opts.maxAllocPct) || 100);
  const budgetWarnPct = Math.max(1, Number(opts.budgetWarnPct) || 85);

  const ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics']);

  const projectsAll = safePhase14Rows_(resolvePhase14TabName_('projects'));
  const projectMap = {};
  const visibleIds = new Set();

  projectsAll.forEach(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey) return;
    projectMap[pKey] = p.Project_Name || pKey;
    if (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(pKey)) {
      visibleIds.add(pKey);
    }
  });

  const workloadRows = safePhase14Rows_(resolvePhase14TabName_('workload'))
    .filter(w => visibleIds.has(String(w.Assigned_Project_ID || '').trim()));

  const financialRows = safePhase14Rows_(resolvePhase14TabName_('financials'))
    .filter(f => visibleIds.has(String(f.Project_ID || '').trim()));

  const procurementRows = safePhase14Rows_(resolvePhase14TabName_('procurement'))
    .filter(pr => visibleIds.has(String(pr.Project_ID || '').trim()));

  const alerts = [];

  // 1. Deduplicated resource over-allocation check
  const empMap = {};
  workloadRows.forEach(w => {
    const status = String(w.Assignment_Status || 'Active').trim();
    const isActive = !['Completed', 'Cancelled', 'Released', 'Inactive'].includes(status);
    if (!isActive) return;

    const empId = String(w.Employee_ID || '').trim();
    const empName = String(w.Employee_Name || '').trim();
    const key = (empId || empName).toLowerCase();
    if (!key) return;

    const pct = parseFloat(w.Workload_Allocation_Pct) || 0;
    const wPid = String(w.Assigned_Project_ID || '').trim();

    if (!empMap[key]) {
      empMap[key] = {
        name: empName || empId,
        totalPct: 0,
        projects: new Set()
      };
    }
    empMap[key].totalPct = Number((empMap[key].totalPct + pct).toFixed(1));
    if (wPid) empMap[key].projects.add(wPid);
  });

  Object.keys(empMap).forEach(k => {
    const emp = empMap[k];
    if (emp.totalPct > maxAllocPct) {
      const projList = Array.from(emp.projects);
      const isFocus = pid && projList.includes(pid);
      alerts.push({
        severity: 'HIGH',
        category: 'Resource Capacity',
        projectId: projList.length === 1 ? projList[0] : '',
        projectIds: projList.slice(),
        scopeType: projList.length > 1 ? 'PORTFOLIO' : 'PROJECT',
        isFocus: Boolean(isFocus),
        title: emp.name + ' at ' + emp.totalPct + '% active allocation (cap: ' + maxAllocPct + '%)',
        detail: 'Assigned across: ' + projList.map(id => id + (projectMap[id] ? ' (' + projectMap[id] + ')' : '')).join(', ')
      });
    }
  });

  // 2. Financial overrun & high burn threshold check
  financialRows.forEach(f => {
    const fPid = String(f.Project_ID || '').trim();
    const budget = Number(f.Budget_Amount) || 0;
    const actual = Number(f.Actual_Spend) || 0;
    if (budget <= 0 && actual <= 0) return;

    const variance = Number((budget - actual).toFixed(2));
    const burnPct = budget > 0 ? Number(((actual / budget) * 100).toFixed(1)) : 999;
    const label = (f.Financial_ID ? f.Financial_ID + ': ' : '') + (f.Cost_Category || f.Line_Item_Description || 'Budget Item');

    if (variance < 0) {
      alerts.push({
        severity: 'HIGH',
        category: 'Budget Overrun',
        projectId: fPid,
        isFocus: Boolean(pid && fPid === pid),
        title: label + ' exceeded budget by ' + Math.abs(variance).toFixed(2),
        detail: 'Project ' + fPid + ' | Budget: ' + budget.toFixed(2) + ' | Actual: ' + actual.toFixed(2) + ' (' + burnPct + '% burn)'
      });
    } else if (burnPct >= budgetWarnPct) {
      alerts.push({
        severity: 'MEDIUM',
        category: 'High Budget Burn',
        projectId: fPid,
        isFocus: Boolean(pid && fPid === pid),
        title: label + ' at ' + burnPct + '% budget burn (threshold: ' + budgetWarnPct + '%)',
        detail: 'Project ' + fPid + ' | Budget: ' + budget.toFixed(2) + ' | Actual: ' + actual.toFixed(2)
      });
    }
  });

  // Manufacturing and logistics remain distinct. No Delivery_Status alias is inferred.
  let manufacturingDelayCount = 0;
  let logisticsDelayCount = 0;
  procurementRows.forEach(pr => {
    const prPid = String(pr.Project_ID || '').trim();
    const desc = (pr.Procurement_ID ? pr.Procurement_ID + ': ' : '') + (pr.Item_Description || pr.PO_Or_Reference || 'Procurement Item');
    const detail = 'Project ' + prPid + (pr.Expected_Delivery_Date ? ' | ETA: ' + pr.Expected_Delivery_Date : '') + (pr.Vendor_Or_Carrier ? ' | Vendor: ' + pr.Vendor_Or_Carrier : '');

    const manufacturingStatus = String(pr.Manufacturing_Status || '').trim();
    if (manufacturingStatus.toLowerCase().includes('delay')) {
      manufacturingDelayCount++;
      alerts.push({
        severity: 'LOW',
        category: 'Manufacturing Delay',
        projectId: prPid,
        isFocus: Boolean(pid && prPid === pid),
        title: desc + ' [Manufacturing: ' + manufacturingStatus + ']',
        detail: detail
      });
    }

    const logisticsStatus = String(pr.Logistics_Status || '').trim();
    if (logisticsStatus.toLowerCase().includes('delay')) {
      logisticsDelayCount++;
      alerts.push({
        severity: 'LOW',
        category: 'Logistics Delay',
        projectId: prPid,
        isFocus: Boolean(pid && prPid === pid),
        title: desc + ' [Logistics: ' + logisticsStatus + ']',
        detail: detail
      });
    }
  });

  const digestLines = [
    'PMO ALERTS & THRESHOLD DIGEST',
    '==============================',
    'Thresholds: Max Allocation ' + maxAllocPct + '% | Budget Burn Warning ' + budgetWarnPct + '%',
    'Total Alerts: ' + alerts.length + ' (High: ' + alerts.filter(a => a.severity === 'HIGH').length +
      ', Medium: ' + alerts.filter(a => a.severity === 'MEDIUM').length +
      ', Open Procurement: Unavailable — no canonical Delivery_Status field' + ')',
    ''
  ];

  if (!alerts.length) {
    digestLines.push('No threshold exceptions or open procurement items detected.');
  } else {
    alerts.forEach(a => {
      digestLines.push('[' + a.severity + '] [' + a.category + '] ' + a.title + ' — ' + a.detail);
    });
  }

  return {
    success: true,
    activeProjectId: pid,
    thresholds: { maxAllocPct: maxAllocPct, budgetWarnPct: budgetWarnPct },
    alerts: alerts,
    counts: {
      total: alerts.length,
      high: alerts.filter(a => a.severity === 'HIGH').length,
      medium: alerts.filter(a => a.severity === 'MEDIUM').length,
      openProcurement: null,
      deliveryStatusAvailable: false,
      manufacturingDelay: manufacturingDelayCount,
      logisticsDelay: logisticsDelayCount
    },
    digestText: digestLines.join('\n')
  };
}

// ============================================================================
// PHASE 15: SCHEDULE, MILESTONE & DELIVERABLE DEADLINE RISK MONITORING
// ============================================================================


function resolvePhase15TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'projects') return tabs.PROJECTS || 'Projects';
  if (kind === 'sub_wbs') return tabs.SUB_WBS || 'Activity';
  if (kind === 'tasks') return tabs.ACTIVITIES || 'Task';
  if (kind === 'milestones') return tabs.MILESTONES || 'Milestones';
  if (kind === 'deliverables') return tabs.DELIVERABLES || 'Deliverables';
  if (kind === 'permits') return tabs.PERMITS || 'Permits';
  return kind;
}


function safePhase15Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    if (!ss.getSheetByName(sheetName)) throw new Error('Required database table is missing: ' + sheetName);
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('Schedule Risk source unavailable [' + sheetName + ']: ' + String(e && e.message || e));
  }
}


function parsePhase15Date_(val) {
  if (!val) return null;
  const timeZone = Session.getScriptTimeZone() || 'UTC';
  let dateText = '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    dateText = Utilities.formatDate(val, timeZone, 'yyyy-MM-dd');
  } else {
    const str = String(val).trim();
    if (!str) return null;
    const dateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      const year = Number(dateOnly[1]), month = Number(dateOnly[2]), day = Number(dateOnly[3]);
      const epoch = Date.UTC(year, month - 1, day);
      const check = new Date(epoch);
      if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
      return new Date(epoch);
    }
    const parsed = new Date(str);
    if (isNaN(parsed.getTime())) return null;
    dateText = Utilities.formatDate(parsed, timeZone, 'yyyy-MM-dd');
  }
  const match = dateText.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const epoch = Date.UTC(year, month - 1, day);
  const check = new Date(epoch);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return new Date(epoch);
}


function isPhase15CompletedStatus_(statusVal) {
  const s = String(statusVal || '').trim().toLowerCase();
  return ['completed', 'complete', 'done', 'closed', 'approved', 'issued', 'delivered', 'resolved', 'cancelled'].includes(s);
}

/**
 * Scans schema-v2 Activity, Task, Milestone, Deliverable and Permit deadlines.
 * Distinct deliverable/permit dates remain separate risk events; baseline dates
 * are used only as labelled fallbacks when a forecast date is absent.
 */

function apiGetScheduleRiskData(activeProjectId, options) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const opts = options || {};
  const lookaheadDays = Math.max(1, Math.min(90, Number(opts.lookaheadDays) || 7));

  const ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits']);

  const projectsAll = safePhase15Rows_(resolvePhase15TabName_('projects'));
  const projectMap = {};
  const visibleIds = new Set();

  projectsAll.forEach(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey) return;
    projectMap[pKey] = p.Project_Name || pKey;
    if (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(pKey)) visibleIds.add(pKey);
  });

  const now = new Date();
  const businessTimeZone = Session.getScriptTimeZone() || 'UTC';
  const todayText = Utilities.formatDate(now, businessTimeZone, 'yyyy-MM-dd');
  const today = parsePhase15Date_(todayText);
  const cutoff = new Date(today.getTime() + lookaheadDays * 86400000);

  const sources = [
    {
      kind: 'Activity', label: 'Activity', rows: safePhase15Rows_(resolvePhase15TabName_('sub_wbs')),
      idField: 'Sub_WBS_ID', titleField: 'Task_Name',
      dateEvents: [{ field: 'Baseline_Finish_Date', type: 'Baseline Finish' }],
      actualField: 'Actual_Finish_Date', statusField: 'Status'
    },
    {
      kind: 'Task', label: 'Task', rows: safePhase15Rows_(resolvePhase15TabName_('tasks')),
      idField: 'Activity_ID', titleField: 'Activity_Name',
      dateEvents: [{ field: 'Forecast_Finish_Date', type: 'Forecast Finish' }, { field: 'Baseline_Finish_Date', type: 'Baseline Finish', fallback: true }],
      actualField: 'Actual_Finish_Date', statusField: 'Status'
    },
    {
      kind: 'Milestones', label: 'Milestone', rows: safePhase15Rows_(resolvePhase15TabName_('milestones')),
      idField: 'Milestone_ID', titleField: 'Milestone_Name',
      dateEvents: [{ field: 'Forecast_Date', type: 'Forecast Date' }, { field: 'Baseline_Date', type: 'Baseline Date', fallback: true }],
      actualField: 'Actual_Date', statusField: 'Milestone_Status'
    },
    {
      kind: 'Deliverables', label: 'Deliverable', rows: safePhase15Rows_(resolvePhase15TabName_('deliverables')),
      idField: 'Deliverable_ID', titleField: 'Deliverable_Description',
      dateEvents: [
        { field: 'Internal_Submission_Date', type: 'Internal Submission' },
        { field: 'Client_Submission_Date', type: 'Client Submission' }
      ],
      statusField: 'General_Status', secondaryStatusField: 'Approval_Status'
    },
    {
      kind: 'Permits', label: 'Permit', rows: safePhase15Rows_(resolvePhase15TabName_('permits')),
      idField: 'Permit_ID', titleField: 'Permit_Name',
      dateEvents: [
        { field: 'Expected_Approval_Date', type: 'Expected Approval', actualField: 'Actual_Approval_Date' },
        { field: 'Expiration_Date', type: 'Expiration' }
      ],
      statusField: 'Permit_Status'
    }
  ];

  const items = [];
  sources.forEach(src => {
    src.rows.forEach(r => {
      const rPid = String(r.Project_ID || '').trim();
      if (!rPid || !visibleIds.has(rPid)) return;
      const status = String(r[src.statusField] || r[src.secondaryStatusField] || 'In Progress').trim();
      const normalizedStatus = status.toLowerCase();
      if (src.kind === 'Permits') {
        if (['cancelled', 'closed'].includes(normalizedStatus)) return;
      } else if (isPhase15CompletedStatus_(status)) {
        return;
      }
      const recId = String(r[src.idField] || '').trim();
      const recTitle = String(r[src.titleField] || r.Title || r.Description || src.label).trim();
      const events = src.dateEvents.filter(event => {
        if (src.kind === 'Permits' && event.type === 'Expected Approval' && ['approved', 'issued'].includes(normalizedStatus)) return false;
        if (event.fallback && src.dateEvents.some(primary => !primary.fallback && r[primary.field])) return false;
        if (event.actualField && r[event.actualField]) return false;
        if (src.actualField && r[src.actualField]) return false;
        return Boolean(r[event.field]);
      });
      events.forEach(event => {
        const targetDate = parsePhase15Date_(r[event.field]);
        if (!targetDate) {
          throw new Error('Schedule Risk contains an invalid populated date: ' + src.kind + '.' + event.field + ' (' + (recId || 'unknown record') + ').');
        }
        const diffDays = Math.round((targetDate.getTime() - today.getTime()) / 86400000);
        const riskLevel = targetDate.getTime() < today.getTime() ? 'OVERDUE'
          : (targetDate.getTime() <= cutoff.getTime() ? 'DUE_SOON' : '');
        if (!riskLevel) return;
        items.push({
          riskLevel: riskLevel,
          source: src.kind,
          label: src.label,
          deadlineType: event.type,
          dateField: event.field,
          projectId: rPid,
          projectName: projectMap[rPid] || rPid,
          isFocus: Boolean(pid && rPid === pid),
          recordId: recId,
          title: (recId ? recId + ': ' : '') + recTitle + ' — ' + event.type,
          dueDate: String(r[event.field]).trim(),
          daysDelta: diffDays,
          status: status,
          approvalStatus: src.secondaryStatusField ? String(r[src.secondaryStatusField] || '').trim() : ''
        });
      });
    });
  });

  // Sort OVERDUE first (most overdue first), then DUE_SOON (soonest first)
  items.sort((a, b) => {
    if (a.riskLevel !== b.riskLevel) {
      return a.riskLevel === 'OVERDUE' ? -1 : 1;
    }
    return a.daysDelta - b.daysDelta;
  });

  const overdueCount = items.filter(i => i.riskLevel === 'OVERDUE').length;
  const dueSoonCount = items.filter(i => i.riskLevel === 'DUE_SOON').length;

  const digestLines = [
    'SCHEDULE & DEADLINE RISK BRIEF',
    '==============================',
    'Lookahead Window: Next ' + lookaheadDays + ' day(s)',
    'Overdue Items: ' + overdueCount + ' | Due Soon: ' + dueSoonCount,
    ''
  ];

  if (!items.length) {
    digestLines.push('No overdue or upcoming deadline risks found in the selected window.');
  } else {
    items.forEach(it => {
      const timing = it.riskLevel === 'OVERDUE'
        ? Math.abs(it.daysDelta) + ' day(s) overdue'
        : (it.daysDelta === 0 ? 'Due today' : 'Due in ' + it.daysDelta + ' day(s)');
      digestLines.push('[' + it.riskLevel + '] [' + it.projectId + '] [' + it.source + '] ' + it.title + ' — ' + timing + ' (Status: ' + it.status + ')');
    });
  }

  return {
    success: true,
    activeProjectId: pid,
    lookaheadDays: lookaheadDays,
    items: items,
    counts: {
      total: items.length,
      overdue: overdueCount,
      dueSoon: dueSoonCount
    },
    digestText: digestLines.join('\n')
  };
}

// ============================================================================
// PHASE 16: UNIFIED PMO DIGEST & ESCALATION DISPATCH
// ============================================================================

/**
 * Combines Executive Dashboard summary, Alert Thresholds, and Schedule Risk
 * into a single unified PMO digest payload.
 */

function apiBuildUnifiedPmoDigest(activeProjectId, options) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const opts = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
  const toBoundedNumber = function (value, fallback, min, max) {
    if (value === null || value === undefined || String(value).trim() === '') return fallback;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };
  const maxAllocPct = toBoundedNumber(opts.maxAllocPct, 100, 1, 1000);
  const budgetWarnPct = toBoundedNumber(opts.budgetWarnPct, 85, 1, 1000);
  const lookaheadDays = Math.round(toBoundedNumber(opts.lookaheadDays, 7, 1, 90));

  const ctx = assertPermission_('Projects', 'view', pid || null);

  const execData = (typeof apiGetExecutiveDashboardData === 'function')
    ? apiGetExecutiveDashboardData(pid)
    : { summary: {}, projectRows: [] };

  const alertData = (typeof apiGetAlertThresholdsData === 'function')
    ? apiGetAlertThresholdsData(pid, { maxAllocPct: maxAllocPct, budgetWarnPct: budgetWarnPct })
    : { alerts: [], counts: { total: 0, high: 0, medium: 0, openProcurement: null, deliveryStatusAvailable: false } };

  const schedData = (typeof apiGetScheduleRiskData === 'function')
    ? apiGetScheduleRiskData(pid, { lookaheadDays: lookaheadDays })
    : { items: [], counts: { total: 0, overdue: 0, dueSoon: 0 } };

  const eSum = execData.summary || {};
  const aCounts = alertData.counts || {};
  const sCounts = schedData.counts || {};

  const lines = [
    'UNIFIED PMO HEALTH & ESCALATION DIGEST',
    '======================================',
    'Generated By: ' + (ctx.userEmail || ctx.email || 'System User'),
    'Scope Context: ' + (pid ? 'Focus Project ' + pid + ' (with accessible portfolio)' : 'Accessible Portfolio'),
    '',
    '1. PORTFOLIO & FINANCIAL SNAPSHOT',
    '- Accessible Projects: ' + (eSum.visibleProjectsCount || 0),
    '- Budget / Committed / Actual / Variance: ' +
      Number(eSum.portfolioBudget || 0).toFixed(2) + ' / ' +
      (eSum.committedAvailable === false || eSum.portfolioCommitted === null || eSum.portfolioCommitted === undefined
        ? 'Unavailable' : Number(eSum.portfolioCommitted).toFixed(2)) + ' / ' +
      Number(eSum.portfolioActual || 0).toFixed(2) + ' / ' +
      Number(eSum.portfolioVariance || 0).toFixed(2),
    '- Over-Allocated Team Members (> ' + maxAllocPct + '%): ' + (eSum.overallocatedCount || 0),
    '',
    '2. THRESHOLD & OPERATIONAL ALERTS (' + (aCounts.total || 0) + ')',
    '- High Severity: ' + (aCounts.high || 0) +
      ' | Budget Burn Warnings (>= ' + budgetWarnPct + '%): ' + (aCounts.medium || 0) +
      ' | Open Procurement: ' + (aCounts.deliveryStatusAvailable === false || aCounts.openProcurement === null || aCounts.openProcurement === undefined
        ? 'Unavailable (no canonical Delivery_Status field)' : aCounts.openProcurement),
    '',
    '3. SCHEDULE & DEADLINE RISKS (Next ' + lookaheadDays + 'd: ' + (sCounts.total || 0) + ')',
    '- Overdue Items: ' + (sCounts.overdue || 0) + ' | Due Soon: ' + (sCounts.dueSoon || 0),
    ''
  ];

  const topAlerts = (alertData.alerts || []).slice(0, 10);
  if (topAlerts.length) {
    lines.push('TOP ALERTS:');
    topAlerts.forEach(a => {
      lines.push('* [' + a.severity + '] [' + a.category + '] ' + a.title + ' (' + a.projectId + ')');
    });
    lines.push('');
  }

  const topSched = (schedData.items || []).slice(0, 10);
  if (topSched.length) {
    lines.push('TOP SCHEDULE / DEADLINE ITEMS:');
    topSched.forEach(s => {
      const when = s.riskLevel === 'OVERDUE'
        ? Math.abs(s.daysDelta) + 'd overdue'
        : (s.daysDelta === 0 ? 'Due today' : 'In ' + s.daysDelta + 'd');
      lines.push('* [' + s.riskLevel + '] [' + s.projectId + '] ' + s.title + ' — ' + when + ' (' + s.status + ')');
    });
  }

  return {
    success: true,
    activeProjectId: pid,
    digestText: lines.join('\n'),
    counts: {
      projects: eSum.visibleProjectsCount || 0,
      alerts: aCounts.total || 0,
      highAlerts: aCounts.high || 0,
      overdue: sCounts.overdue || 0,
      dueSoon: sCounts.dueSoon || 0
    },
    options: {
      maxAllocPct: maxAllocPct,
      budgetWarnPct: budgetWarnPct,
      lookaheadDays: lookaheadDays
    }
  };
}

/**
 * Sends the unified PMO digest via email to the specified recipient(s)
 * and logs a governance audit event.
 */

function apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId, digestOptions, requestKey) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);
  var key = String(requestKey || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) throw new Error('A valid client-generated request key is required.');
  var toList = String(recipientEmail || '').split(/[,;\s]+/).map(function(s){return s.trim();}).filter(Boolean);
  if (!toList.length) throw new Error('Please enter at least one recipient email address.');
  if (toList.length > 50) throw new Error('A PMO digest may be sent to no more than 50 recipients.');
  toList.forEach(function(email){if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email))throw new Error('Invalid digest recipient email address: '+email);});
  if (typeof apiBuildUnifiedPmoDigest !== 'function') throw new Error('Server-side PMO digest builder is unavailable.');
  var options = digestOptions && typeof digestOptions === 'object' && !Array.isArray(digestOptions) ? digestOptions : {};
  var digest = apiBuildUnifiedPmoDigest(pid, options), body = String(digest && digest.digestText || '').trim();
  if (!body) throw new Error('Server-side PMO digest content is empty. No email was sent.');
  var subject = String(subjectLine || '').trim().slice(0,200) || ('PMO Health & Escalation Digest' + (pid ? ' — ' + pid : ''));
  return dispatchPmoDigestWithLedger_({requestKey:key,dispatchType:'MANUAL',projectId:pid||'PORTFOLIO',actorIdentity:String(ctx.userEmail||ctx.email||'UNKNOWN').trim().toLowerCase(),triggerUid:'',scheduledOccurrence:''},toList,subject,body,ctx,false);
}
// ============================================================================
// PHASE 17: AUTOMATED TIME-DRIVEN DIGEST TRIGGERS & RUN HISTORY
// ============================================================================

var PHASE17_TRIGGER_HANDLER_ = 'runScheduledPmoDigestTrigger';
var PHASE17_PROP_KEY_ = 'PHASE17_DIGEST_SCHEDULE_CONFIG';


function isPhase17Admin_(ctx) {
  if (!ctx) return false;
  if (ctx.isGlobalViewer) return true;
  var r = String(ctx.role || ctx.userRole || '').trim().toLowerCase();
  return r === 'administrator' || r === 'admin' || r === 'super admin';
}


function readPhase17Config_() {
  var defaults = {
    enabled: false,
    frequency: 'WEEKLY',
    hourOfDay: 8,
    recipients: '',
    projectId: '',
    triggerUid: ''
  };
  var raw = '';
  try {
    raw = PropertiesService.getScriptProperties().getProperty(PHASE17_PROP_KEY_);
  } catch (e) {
    return Object.assign({}, defaults, {
      configStatus: 'UNAVAILABLE',
      configError: 'Script Properties could not be read.'
    });
  }
  if (!raw) {
    return Object.assign({}, defaults, {
      configStatus: 'NOT_CONFIGURED',
      configError: ''
    });
  }

  var parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return Object.assign({}, defaults, {
      configStatus: 'INVALID',
      configError: 'Stored digest schedule configuration is not valid JSON.'
    });
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return Object.assign({}, defaults, {
      configStatus: 'INVALID',
      configError: 'Stored digest schedule configuration has an invalid structure.'
    });
  }

  var issues = [];
  var frequency = String(parsed.frequency || '').toUpperCase();
  if (typeof parsed.enabled !== 'boolean') issues.push('enabled must be a Boolean');
  if (frequency !== 'DAILY' && frequency !== 'WEEKLY') issues.push('frequency must be DAILY or WEEKLY');
  if (!Number.isInteger(parsed.hourOfDay) || parsed.hourOfDay < 0 || parsed.hourOfDay > 23) {
    issues.push('hourOfDay must be a whole number from 0 to 23');
  }
  if (typeof parsed.recipients !== 'string') issues.push('recipients must be a string');
  if (typeof parsed.projectId !== 'string') issues.push('projectId must be a string');
  // A trigger UID is required only for an enabled schedule. Older disabled
  // configurations may legitimately predate this field.
  if (parsed.enabled === true && (typeof parsed.triggerUid !== 'string' || !String(parsed.triggerUid).trim())) {
    issues.push('triggerUid is required when the schedule is enabled');
  } else if (parsed.triggerUid !== undefined && typeof parsed.triggerUid !== 'string') {
    issues.push('triggerUid must be a string when supplied');
  }
  if (parsed.enabled === true && typeof parsed.recipients === 'string' && !String(parsed.recipients).trim()) {
    issues.push('recipients are required when the schedule is enabled');
  }

  if (issues.length) {
    // Preserve safe, validated display fields from the stored record so the
    // administrator sees the intended schedule state while it remains INVALID.
    // This is display-only: all dispatch paths continue to fail closed unless
    // configStatus is VALID.
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
      frequency: frequency === 'DAILY' || frequency === 'WEEKLY' ? frequency : defaults.frequency,
      hourOfDay: Number.isInteger(parsed.hourOfDay) && parsed.hourOfDay >= 0 && parsed.hourOfDay <= 23
        ? parsed.hourOfDay : defaults.hourOfDay,
      recipients: typeof parsed.recipients === 'string' ? parsed.recipients : defaults.recipients,
      projectId: typeof parsed.projectId === 'string' ? parsed.projectId : defaults.projectId,
      triggerUid: typeof parsed.triggerUid === 'string' ? parsed.triggerUid : defaults.triggerUid,
      configStatus: 'INVALID',
      configError: 'Stored digest schedule configuration is invalid: ' + issues.join('; ')
        + '. The displayed settings are retained for review; dispatch remains blocked until repaired.'
    };
  }

  return {
    enabled: parsed.enabled,
    frequency: frequency,
    hourOfDay: parsed.hourOfDay,
    recipients: parsed.recipients,
    projectId: parsed.projectId,
    triggerUid: String(parsed.triggerUid || ''),
    configStatus: 'VALID',
    configError: ''
  };
}

function getPhase17History_(ctx, visibleIdSet) {
  var rows = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('audit'))
    : [];
  var userEmail = String((ctx && (ctx.userEmail || ctx.email)) || '').trim().toLowerCase();

  return rows
    .filter(function(a) {
      var act = String(a.Action || a.Event_Type || '').trim().toUpperCase();
      if (act !== 'SEND_PMO_DIGEST') return false;
      if (ctx && ctx.isGlobalViewer) return true;
      var pid = String(a.Project_ID || '').trim();
      if (pid && pid !== 'PORTFOLIO' && visibleIdSet && visibleIdSet.has(pid)) return true;
      var actor = String(a.Actor_Email || a.User_Email || a.Changed_By || '').trim().toLowerCase();
      return userEmail && actor === userEmail;
    })
    .slice(-30)
    .reverse();
}

/**
 * Returns trigger configuration, active Apps Script trigger status, and recent
 * digest dispatch history.
 */

function apiGetDigestTriggerStatus(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);
  var isAdmin = isPhase17Admin_(ctx);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var triggerInventoryAvailable = false;
  var triggers = [];
  try {
    var triggerResult = ScriptApp.getProjectTriggers();
    if (!Array.isArray(triggerResult)) throw new Error('Apps Script returned an invalid trigger inventory.');
    triggers = triggerResult;
    triggerInventoryAvailable = true;
  } catch (e) {
    triggers = [];
  }
  var matching = triggers.filter(function(t) {
    return t.getHandlerFunction && t.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
  });

  var cfg = readPhase17Config_();
  var countsAvailable = triggerInventoryAvailable &&
    (cfg.configStatus === 'VALID' || cfg.configStatus === 'NOT_CONFIGURED');
  var currentTriggerCount = null;
  var staleTriggerCount = null;
  if (countsAvailable) {
    currentTriggerCount = cfg.enabled && cfg.triggerUid
      ? matching.filter(function(t) {
          return t.getUniqueId && String(t.getUniqueId()) === cfg.triggerUid;
        }).length
      : 0;
    staleTriggerCount = matching.length - currentTriggerCount;
  }

  var warnings = [];
  if (!triggerInventoryAvailable) {
    warnings.push('Trigger inventory is unavailable for the current user; trigger presence is unknown.');
  }
  // Configuration errors are returned separately as configError and rendered
  // in the primary validation panel. Do not duplicate them as cleanup warnings.
  if (countsAvailable && cfg.enabled && currentTriggerCount === 0) {
    warnings.push('The configured digest trigger is not visible to the current user. This does not prove it is absent for all project users.');
  }
  if (countsAvailable && staleTriggerCount > 0) {
    warnings.push('One or more stale digest triggers remain visible to the current user. They are not the configured trigger and require review.');
  }

  return {
    success: true,
    activeProjectId: pid,
    isAdmin: isAdmin,
    configStatus: cfg.configStatus,
    configError: cfg.configError || '',
    triggerInventoryAvailable: triggerInventoryAvailable,
    triggerInventoryScope: 'CURRENT_USER',
    config: {
      enabled: cfg.enabled,
      frequency: cfg.frequency,
      hourOfDay: cfg.hourOfDay,
      recipients: isAdmin ? cfg.recipients : '',
      projectId: cfg.projectId
    },
    activeTriggerCount: currentTriggerCount,
    staleTriggerCount: staleTriggerCount,
    cleanupWarning: warnings.join(' '),
    history: getPhase17History_(ctx, visibleIds)
  };
}

function apiSaveDigestTriggerConfig(payload, activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiSaveDigestTriggerConfigLocked_(payload, activeProjectId);
  });
}


/**
 * Replaces scheduled digest trigger/configuration state while holding the shared
 * Apps Script mutation lock so concurrent administrator saves cannot interleave.
 */
function apiSaveDigestTriggerConfigLocked_(payload, activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  var ctx = assertPermission_('Projects', 'view', pid || null);
  if (!isPhase17Admin_(ctx)) {
    throw new Error('Permission Denied: Only Administrators can configure scheduled digest triggers.');
  }

  var p = payload || {};
  var enabled = Boolean(p.enabled);
  var frequency = p.frequency === 'DAILY' ? 'DAILY' : 'WEEKLY';
  var hourInput = p.hourOfDay === undefined || p.hourOfDay === null || p.hourOfDay === '' ? 8 : Number(p.hourOfDay);
  if (!Number.isInteger(hourInput) || hourInput < 0 || hourInput > 23) {
    throw new Error('Hour of day must be a whole number from 0 to 23.');
  }
  var hourOfDay = hourInput;
  var recipients = String(p.recipients || '').trim();
  var targetPid = String(p.projectId || '').trim();

  if (targetPid) assertPermission_('Projects', 'view', targetPid);
  var recipientList = recipients.split(/[,;\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  if (enabled && !recipientList.length) {
    throw new Error('Please enter at least one recipient email before enabling the scheduled trigger.');
  }
  if (recipientList.length > 50) throw new Error('A scheduled PMO digest may have no more than 50 recipients.');
  recipientList.forEach(function (email) {
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) {
      throw new Error('Invalid scheduled digest recipient email address: ' + email);
    }
  });

  var nextCfg = {
    enabled: enabled,
    frequency: frequency,
    hourOfDay: hourOfDay,
    recipients: recipients,
    projectId: targetPid,
    triggerUid: ''
  };
  var existingTriggers = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction && t.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
  });
  var newTrigger = null;

  // Install the replacement first. Its UID is committed with config so any
  // older trigger becomes inert before cleanup, avoiding duplicate dispatch.
  if (enabled) {
    var builder = ScriptApp.newTrigger(PHASE17_TRIGGER_HANDLER_).timeBased();
    if (frequency === 'DAILY') {
      builder.everyDays(1).atHour(hourOfDay);
    } else {
      builder.everyWeeks(1).onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(hourOfDay);
    }
    newTrigger = builder.create();
    if (!newTrigger || !newTrigger.getUniqueId || !newTrigger.getUniqueId()) {
      if (newTrigger) ScriptApp.deleteTrigger(newTrigger);
      throw new Error('TRIGGER_CREATE_UNVERIFIED: Replacement trigger did not return a unique ID; previous configuration was retained.');
    }
    nextCfg.triggerUid = String(newTrigger.getUniqueId());
  }

  try {
    PropertiesService.getScriptProperties().setProperty(PHASE17_PROP_KEY_, JSON.stringify(nextCfg));
  } catch (configError) {
    if (newTrigger) {
      try { ScriptApp.deleteTrigger(newTrigger); } catch (cleanupError) {}
    }
    throw new Error('CONFIG_SAVE_FAILED: Previous digest trigger configuration was retained. ' + String(configError && configError.message || configError));
  }

  var cleanupWarnings = [];
  existingTriggers.forEach(function (trigger) {
    if (newTrigger && trigger.getUniqueId && String(trigger.getUniqueId()) === nextCfg.triggerUid) return;
    try {
      ScriptApp.deleteTrigger(trigger);
    } catch (deleteError) {
      cleanupWarnings.push(String(deleteError && deleteError.message || deleteError));
    }
  });

  try {
    writeAuditLog_(
      ctx,
      enabled ? 'ENABLE_DIGEST_TRIGGER' : 'DISABLE_DIGEST_TRIGGER',
      'PMO_Digest_Trigger',
      targetPid || 'PORTFOLIO',
      null,
      { enabled: enabled, frequency: frequency, hourOfDay: hourOfDay, recipientsCount: recipientList.length, triggerUid: nextCfg.triggerUid },
      enabled ? 'Configured automated PMO digest trigger' : 'Disabled automated PMO digest trigger'
    );
  } catch (auditError) {
    throw new Error('CONFIG_SAVED_AUDIT_FAILED: Trigger configuration was saved. Inspect trigger status and audit history before retrying.');
  }

  var status = apiGetDigestTriggerStatus(pid);
  if (cleanupWarnings.length) {
    status.cleanupWarning = 'Older trigger cleanup is incomplete; old trigger IDs are stale and must not dispatch. ' + cleanupWarnings.join('; ');
  }
  return status;
}

/**
 * Executed automatically by Apps Script time-driven trigger.
 */

function runScheduledPmoDigestTrigger(e) {
  var triggerUid=String(e&&e.triggerUid||'');
  if(!triggerUid)throw new Error('This function can only be executed by its installed time-driven trigger.');
  var valid=ScriptApp.getProjectTriggers().some(function(t){return t.getHandlerFunction&&t.getHandlerFunction()===PHASE17_TRIGGER_HANDLER_&&t.getUniqueId&&String(t.getUniqueId())===triggerUid;});
  if(!valid)throw new Error('Invalid or unrecognized scheduled trigger event.');
  return runScheduledPmoDigestTrigger_(triggerUid,e);
}

function runScheduledPmoDigestTrigger_(triggerUid,eventObject) {
  var cfg=readPhase17Config_();
  if (cfg.configStatus === 'UNAVAILABLE') throw new Error('SCHEDULED_DISPATCH_CONFIG_UNAVAILABLE: Stored digest configuration could not be read; dispatch was not attempted.');
  if (cfg.configStatus === 'INVALID') throw new Error('SCHEDULED_DISPATCH_CONFIG_INVALID: Stored digest configuration is incomplete or invalid; dispatch was not attempted.');
  if (!cfg.enabled) return { success: true, status: 'DISABLED' };
  if (!cfg.triggerUid || !cfg.recipients) throw new Error('SCHEDULED_DISPATCH_CONFIG_INVALID: Enabled digest configuration requires a recipient list and configured trigger identity.');
  if (String(triggerUid || '') !== cfg.triggerUid) return { success: true, status: 'STALE_TRIGGER_IGNORED' };
  var occurrence=getPmoDigestScheduledOccurrence_(eventObject);
  var toList=cfg.recipients.split(/[,;\s]+/).map(function(s){return s.trim();}).filter(Boolean);
  if(!toList.length)return{success:true,status:'NO_RECIPIENTS'};
  if(toList.length>50||toList.some(function(email){return !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email);}))throw new Error('SCHEDULED_DISPATCH_REJECTED: Recipient configuration is invalid.');
  var digest=apiBuildUnifiedPmoDigest(cfg.projectId||'',{}),body=String(digest&&digest.digestText||'').trim();
  if(!body)throw new Error('SCHEDULED_DISPATCH_REJECTED: Server-generated digest is empty.');
  var subject='Scheduled PMO Health Digest ('+cfg.frequency+')'+(cfg.projectId?' — '+cfg.projectId:'');
  var actor=(typeof getSafeActiveUserEmail_==='function'&&getSafeActiveUserEmail_())||'scheduled-trigger';
  var auditCtx={userEmail:actor,email:actor,role:'Administrator',user:{email:actor,fullName:'Scheduled PMO Digest'}};
  return dispatchPmoDigestWithLedger_({requestKey:'SCHEDULED:'+String(triggerUid)+':'+occurrence.key,dispatchType:'SCHEDULED',projectId:cfg.projectId||'PORTFOLIO',actorIdentity:'scheduled-trigger',triggerUid:String(triggerUid),scheduledOccurrence:occurrence.key},toList,subject,body,auditCtx,true);
}
// ============================================================================
// PHASE 18: EXCEPTION & ESCALATION WORKFLOW RULES
// ============================================================================

var PHASE18_HEADERS_ = [
  'Escalation_ID',
  'Project_ID',
  'Source_Type',
  'Severity',
  'Title',
  'Owner_Email',
  'Status',
  'Notes',
  'Created_By',
  'Created_At',
  'Updated_At',
  'Scope_Type'
];

var PHASE18_LINK_HEADERS_ = ['Link_ID', 'Escalation_ID', 'Project_ID', 'Link_Role', 'Created_By', 'Created_At'];


function resolvePhase18TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.ESCALATIONS || tabs.EXCEPTION_ESCALATIONS || 'Escalations';
}


function assertAncillarySheetHeaders_(sheet, expectedHeaders, tabName) {
  if (!sheet) throw new Error('Ancillary table is unavailable: ' + tabName);
  const lastColumn = sheet.getLastColumn();
  if (lastColumn !== expectedHeaders.length || sheet.getLastRow() < 1) {
    throw new Error('Schema mismatch in ' + tabName + ': expected exactly ' + expectedHeaders.length + ' ordered columns.');
  }
  const actualHeaders = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (h) { return String(h || '').trim(); });
  const seen = new Set();
  actualHeaders.forEach(function (header) {
    if (!header || seen.has(header)) throw new Error('Schema mismatch in ' + tabName + ': blank or duplicate header.');
    seen.add(header);
  });
  if (JSON.stringify(actualHeaders) !== JSON.stringify(expectedHeaders)) {
    throw new Error('Schema mismatch in ' + tabName + ': ordered headers do not match the application contract.');
  }
  return true;
}


function ensurePhase18Sheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase18TabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE18_HEADERS_.length).setValues([PHASE18_HEADERS_]);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE18_HEADERS_.length).setValues([PHASE18_HEADERS_]);
    return sheet;
  }
  var actual = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var legacy = PHASE18_HEADERS_.slice(0, PHASE18_HEADERS_.length - 1);
  if (JSON.stringify(actual) === JSON.stringify(legacy)) {
    throw new Error('SCHEMA_MIGRATION_REQUIRED: Escalations uses the schema-v6 header. An Administrator must run the backup-first schema-v7 migration before this module can read or write it.');
  }
  assertAncillarySheetHeaders_(sheet, PHASE18_HEADERS_, tabName);
  return sheet;
}

function resolvePhase18LinksTabName_() {
  return 'Escalation_Project_Links';
}

function ensurePhase18LinksSheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase18LinksTabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE18_LINK_HEADERS_.length).setValues([PHASE18_LINK_HEADERS_]);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE18_LINK_HEADERS_.length).setValues([PHASE18_LINK_HEADERS_]);
  }
  assertAncillarySheetHeaders_(sheet, PHASE18_LINK_HEADERS_, tabName);
  return sheet;
}

function readPhase18LinksSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var sheet = ss.getSheetByName(resolvePhase18LinksTabName_());
    if (!sheet) return [];
    ensurePhase18LinksSheet_();
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(resolvePhase18LinksTabName_()).map(function(row) {
      var copy = Object.assign({}, row);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('Escalation project links source unavailable: ' + String(e && e.message || e));
  }
}

function replacePhase18Links_(escalationId, projectIds, actor, createdAt) {
  var sheet = ensurePhase18LinksSheet_();
  var headers = PHASE18_LINK_HEADERS_;
  var lastRow = sheet.getLastRow();
  var previousRows = [];
  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][1] || '').trim() === String(escalationId)) {
        previousRows.push({ rowIndex: i + 2, values: values[i] });
      }
    }
  }
  try {
    previousRows.slice().sort(function(a, b) { return b.rowIndex - a.rowIndex; }).forEach(function(row) {
      sheet.deleteRow(row.rowIndex);
    });
    (projectIds || []).forEach(function(projectId) {
      sheet.appendRow([
        'EPL-' + Utilities.getUuid(),
        String(escalationId),
        String(projectId),
        'AFFECTED_PROJECT',
        String(actor || ''),
        String(createdAt || new Date().toISOString())
      ]);
    });
    return previousRows;
  } catch (e) {
    try {
      restorePhase18Links_(escalationId, previousRows);
    } catch (rollbackError) {
      throw new Error('UNKNOWN_DO_NOT_RETRY: Escalation project-link replacement failed and link compensation could not be confirmed. ' +
        String(e && e.message || e) + ' / rollback: ' + String(rollbackError && rollbackError.message || rollbackError));
    }
    throw e;
  }
}

function restorePhase18Links_(escalationId, previousRows) {
  var sheet = ensurePhase18LinksSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '').trim() === String(escalationId)) sheet.deleteRow(i + 2);
    }
  }
  (previousRows || []).slice().sort(function(a, b) { return a.rowIndex - b.rowIndex; }).forEach(function(row) {
    sheet.appendRow(row.values);
  });
}

function assertPortfolioEscalationAuthority_(ctx) {
  var role = normalizeRoleName_(ctx && ctx.role);
  if (role !== 'Administrator' && role !== 'Project Director') {
    throw new Error('Permission denied: portfolio-level escalations require Administrator or Project Director authority.');
  }
  return true;
}

function normalizeEscalationProjectIds_(values) {
  var seen = {};
  return (Array.isArray(values) ? values : []).map(function(value) {
    return String(value || '').trim();
  }).filter(function(value) {
    if (!value || seen[value]) return false;
    seen[value] = true;
    return true;
  });
}

function validateEscalationProjectLinks_(projectIds) {
  if (!projectIds.length) throw new Error('A portfolio escalation must link at least one affected Project.');
  var projects = getTableRecords_(DB_CONFIG.TABS.PROJECTS) || [];
  var byId = {};
  projects.forEach(function(project) {
    var id = String(project.Project_ID || '').trim();
    if (id && !isTruthySheetFlag_(project.Is_Archived)) byId[id] = project;
  });
  var missing = projectIds.filter(function(id) { return !byId[id]; });
  if (missing.length) throw new Error('Invalid or archived portfolio Project link(s): ' + missing.join(', '));
  return true;
}


function readPhase18RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var tabName = resolvePhase18TabName_();
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) return [];
    sheet = ensurePhase18Sheet_();
    assertAncillarySheetHeaders_(sheet, PHASE18_HEADERS_, tabName);
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('Escalations source unavailable: ' + String(e && e.message || e));
  }
}

/**
 * Returns logged escalations visible to the current user plus suggested live
 * exceptions from threshold alerts and overdue items.
 */

function apiGetEscalationsData(activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiGetEscalationsDataLocked_(activeProjectId);
  });
}

function apiGetEscalationsDataLocked_(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits', 'Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics']);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var portfolioAuthority = ['Administrator', 'Project Director'].indexOf(normalizeRoleName_(ctx.role)) !== -1;
  var linksByEscalation = {};
  readPhase18LinksSafe_().forEach(function(link) {
    var key = String(link.Escalation_ID || '').trim();
    if (!key) return;
    if (!linksByEscalation[key]) linksByEscalation[key] = [];
    linksByEscalation[key].push(String(link.Project_ID || '').trim());
  });
  var escalations = readPhase18RowsSafe_().map(function(row) {
    var copy = Object.assign({}, row);
    var scope = String(copy.Scope_Type || (String(copy.Project_ID || '').trim() === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT')).toUpperCase();
    copy.Scope_Type = scope;
    if (scope === 'PORTFOLIO') {
      var allLinks = linksByEscalation[String(copy.Escalation_ID || '').trim()] || [];
      var visibleLinks = allLinks.filter(function(projectId) { return visibleIds.has(projectId); });
      if (!portfolioAuthority && !visibleLinks.length) return null;
      copy.Linked_Project_IDs = portfolioAuthority ? allLinks : visibleLinks;
      copy.Linked_Project_Count = portfolioAuthority ? allLinks.length : visibleLinks.length;
      copy.Can_Manage = portfolioAuthority;
      if (!portfolioAuthority) {
        copy.Notes = 'Portfolio escalation affects one or more Projects assigned to you. Full cross-project details are restricted to portfolio governance.';
      }
      return copy;
    }
    var rPid = String(copy.Project_ID || '').trim();
    if (!rPid || !visibleIds.has(rPid)) return null;
    copy.Linked_Project_IDs = [];
    copy.Linked_Project_Count = 0;
    return copy;
  }).filter(Boolean).reverse();

  // Build candidate exceptions from live alerts & schedule risk
  var candidates = [];
  if (typeof apiGetAlertThresholdsData === 'function') {
    var aRes = apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 });
    (aRes.alerts || []).forEach(function(a) {
      if (a.severity === 'HIGH' || a.severity === 'MEDIUM') {
        candidates.push({
          projectId: String(a.projectId || pid || '').trim(),
          projectIds: Array.isArray(a.projectIds) ? a.projectIds.slice() : (String(a.projectId || pid || '').trim() ? [String(a.projectId || pid || '').trim()] : []),
          scopeType: Array.isArray(a.projectIds) && a.projectIds.length > 1 ? 'PORTFOLIO' : 'PROJECT',
          sourceType: a.category.toUpperCase().indexOf('BUDGET') !== -1 ? 'BUDGET' : 'RESOURCE',
          severity: a.severity === 'HIGH' ? 'CRITICAL' : 'MEDIUM',
          title: a.title,
          notes: a.detail
        });
      }
    });
  }
  if (typeof apiGetScheduleRiskData === 'function') {
    var sRes = apiGetScheduleRiskData(pid, { lookaheadDays: 7 });
    (sRes.items || []).forEach(function(it) {
      if (it.riskLevel === 'OVERDUE') {
        var scheduleProjectId = String(it.projectId || '').trim();
        candidates.push({
          projectId: scheduleProjectId,
          projectIds: scheduleProjectId ? [scheduleProjectId] : [],
          scopeType: 'PROJECT',
          sourceType: 'SCHEDULE',
          severity: 'HIGH',
          title: String(it.title || 'Overdue schedule item') + ' (' + Math.abs(Number(it.daysDelta) || 0) + 'd overdue)',
          notes: 'Source: ' + String(it.source || 'Schedule') + ' | Target Date: ' + String(it.dueDate || '') + ' | Status: ' + String(it.status || '')
        });
      }
    });
  }

  var openCount = escalations.filter(function(e) {
    return String(e.Status || '').toUpperCase() !== 'RESOLVED';
  }).length;
  var criticalCount = escalations.filter(function(e) {
    var st = String(e.Status || '').toUpperCase();
    var sev = String(e.Severity || '').toUpperCase();
    return st !== 'RESOLVED' && (sev === 'CRITICAL' || sev === 'HIGH');
  }).length;

  return {
    success: true,
    activeProjectId: pid,
    escalations: escalations,
    candidates: candidates.slice(0, 15),
    counts: {
      total: escalations.length,
      open: openCount,
      criticalOrHigh: criticalCount,
      suggested: candidates.length
    }
  };
}

/**
 * Creates or updates an exception escalation row.
 */

function apiUpsertEscalationItem(payload, activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiUpsertEscalationItemLocked_(payload, activeProjectId);
  });
}

function apiUpsertEscalationItemLocked_(payload, activeProjectId) {
  var p = payload || {};
  var scopeType = String(p.Scope_Type || '').trim().toUpperCase();
  var requestedPid = String(p.Project_ID || '').trim();
  if (!scopeType) scopeType = requestedPid === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT';
  if (scopeType !== 'PROJECT' && scopeType !== 'PORTFOLIO') throw new Error('Unsupported escalation Scope_Type.');
  var targetPid = scopeType === 'PORTFOLIO' ? '' : String(requestedPid || activeProjectId || '').trim();
  if (targetPid === 'PORTFOLIO') {
    scopeType = 'PORTFOLIO';
    targetPid = '';
  }
  var ctx = assertPrivilegedManagementRole_(targetPid || null);
  if (scopeType === 'PORTFOLIO') {
    assertPortfolioEscalationAuthority_(ctx);
  } else {
    if (!targetPid) throw new Error('Project_ID is required for a project escalation.');
    ctx = assertPermission_('Projects', 'edit', targetPid);
  }

  var title = String(p.Title || '').trim();
  if (!title) throw new Error('Escalation title is required.');
  var linkedProjectIds = scopeType === 'PORTFOLIO'
    ? normalizeEscalationProjectIds_(p.Linked_Project_IDs)
    : [];
  if (scopeType === 'PORTFOLIO') validateEscalationProjectLinks_(linkedProjectIds);

  var sheet = ensurePhase18Sheet_();
  ensurePhase18LinksSheet_();
  var tabName = resolvePhase18TabName_();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var colIdx = {};
  headers.forEach(function(h, i) { colIdx[h] = i + 1; });

  var nowIso = new Date().toISOString();
  var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
  var escId = String(p.Escalation_ID || '').trim();
  var lastRow = sheet.getLastRow();
  var existingRowIndex = -1;
  var existingRowValues = null;
  if (escId && lastRow >= 2) {
    var ids = sheet.getRange(2, colIdx.Escalation_ID, lastRow - 1, 1).getValues();
    for (var r = 0; r < ids.length; r++) {
      if (String(ids[r][0]).trim() === escId) {
        existingRowIndex = r + 2;
        existingRowValues = sheet.getRange(existingRowIndex, 1, 1, headers.length).getValues()[0];
        break;
      }
    }
  }
  if (existingRowIndex > 0) {
    var existingScope = String(existingRowValues[colIdx.Scope_Type - 1] || '').trim().toUpperCase();
    if (!existingScope) existingScope = String(existingRowValues[colIdx.Project_ID - 1] || '').trim() === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT';
    if (existingScope !== scopeType) throw new Error('Escalation scope type cannot be changed after creation.');
    var existingProjectId = String(existingRowValues[colIdx.Project_ID - 1] || '').trim();
    if (scopeType === 'PROJECT' && existingProjectId !== targetPid) {
      throw new Error('Escalation does not belong to the selected Project scope.');
    }
    if (scopeType === 'PORTFOLIO') assertPortfolioEscalationAuthority_(ctx);
  }

  var record = {
    Escalation_ID: escId || ('ESC-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900)),
    Project_ID: scopeType === 'PORTFOLIO' ? '' : targetPid,
    Scope_Type: scopeType,
    Source_Type: String(p.Source_Type || 'MANUAL').trim().toUpperCase(),
    Severity: String(p.Severity || 'HIGH').trim().toUpperCase(),
    Title: title,
    Owner_Email: String(p.Owner_Email || actor).trim(),
    Status: String(p.Status || 'OPEN').trim().toUpperCase(),
    Notes: String(p.Notes || '').trim(),
    Created_By: actor,
    Created_At: nowIso,
    Updated_At: nowIso,
    Linked_Project_IDs: linkedProjectIds.slice()
  };
  if (existingRowValues) {
    record.Created_By = existingRowValues[colIdx.Created_By - 1] || actor;
    record.Created_At = existingRowValues[colIdx.Created_At - 1] || nowIso;
  }
  var rowValues = headers.map(function(h) { return record[h] !== undefined ? record[h] : ''; });

  var previousLinks = [];
  var linksReplaced = false;
  try {
    if (existingRowIndex > 0) {
      sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }
    previousLinks = replacePhase18Links_(record.Escalation_ID, linkedProjectIds, actor, nowIso);
    linksReplaced = true;
    writeAuditLog_(
      ctx,
      existingRowIndex > 0 ? 'UPDATE_ESCALATION' : 'CREATE_ESCALATION',
      'Escalations',
      record.Escalation_ID,
      existingRowValues ? existingRowValues : null,
      record,
      (existingRowIndex > 0 ? 'Updated' : 'Created') + ' ' + scopeType.toLowerCase() +
        ' escalation ' + record.Escalation_ID
    );
  } catch (writeError) {
    var rollbackCompleted = !/^UNKNOWN_DO_NOT_RETRY:/.test(String(writeError && writeError.message || writeError));
    try {
      if (existingRowIndex > 0 && existingRowValues) {
        sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([existingRowValues]);
      } else {
        var currentLastRow = sheet.getLastRow();
        if (currentLastRow >= 2) {
          var currentIds = sheet.getRange(2, colIdx.Escalation_ID, currentLastRow - 1, 1).getValues();
          for (var j = currentIds.length - 1; j >= 0; j--) {
            if (String(currentIds[j][0]).trim() === record.Escalation_ID) {
              sheet.deleteRow(j + 2);
              break;
            }
          }
        }
      }
    } catch (parentRollbackError) { rollbackCompleted = false; }
    try {
      if (linksReplaced) restorePhase18Links_(record.Escalation_ID, previousLinks);
      else if (previousLinks.length) restorePhase18Links_(record.Escalation_ID, previousLinks);
    } catch (linkRollbackError) { rollbackCompleted = false; }
    throw new Error((rollbackCompleted ? 'WRITE_ROLLED_BACK' : 'UNKNOWN_DO_NOT_RETRY') +
      ': Escalation save/audit did not complete cleanly. Record ' + record.Escalation_ID +
      '. Inspect the parent record, project links and audit history before retrying. ' + String(writeError && writeError.message || writeError));
  }

  try {
    var refreshed = apiGetEscalationsData(activeProjectId);
    refreshed.mutation = {
      success: true,
      status: existingRowIndex > 0 ? 'UPDATED' : 'CREATED',
      escalationId: record.Escalation_ID,
      scopeType: scopeType,
      projectId: record.Project_ID,
      linkedProjectIds: linkedProjectIds.slice()
    };
    return refreshed;
  } catch (refreshError) {
    throw new Error('SAVED_AUDITED_REFRESH_FAILED: Escalation ' + record.Escalation_ID +
      ' was saved and audited, but the refreshed list could not be loaded. Do not retry. ' + String(refreshError && refreshError.message || refreshError));
  }
}

// ============================================================================
// PHASE 19: SNAPSHOT ARCHIVING & REPORTING TEMPLATES
// ============================================================================

var PHASE19_HEADERS_ = [
  'Snapshot_ID',
  'Project_ID',
  'Label',
  'Captured_By',
  'Captured_At',
  'Total_Budget',
  'Total_Committed',
  'Total_Actual',
  'Budget_Variance',
  'Open_Escalations',
  'Overdue_Items',
  'High_Alerts',
  'Notes',
  'Request_Key'
];


function resolvePhase19TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.PMO_SNAPSHOTS || tabs.SNAPSHOTS || 'PMO_Snapshots';
}


function ensurePhase19Sheet_() {
  var ss = getMasterSpreadsheet_();
  var tabName = resolvePhase19TabName_();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, PHASE19_HEADERS_.length).setValues([PHASE19_HEADERS_]);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, PHASE19_HEADERS_.length).setValues([PHASE19_HEADERS_]);
    return sheet;
  }
  var actual = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var legacy = PHASE19_HEADERS_.slice(0, PHASE19_HEADERS_.length - 1);
  if (JSON.stringify(actual) === JSON.stringify(legacy)) {
    throw new Error('SCHEMA_MIGRATION_REQUIRED: PMO_Snapshots uses the schema-v6 header. An Administrator must run the backup-first schema-v7 migration before this module can read or write it.');
  }
  assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, tabName);
  return sheet;
}


function readPhase19RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('Database spreadsheet is unavailable.');
    var tabName = resolvePhase19TabName_();
    var sheet = ss.getSheetByName(tabName);
    // These lazy ancillary tabs may legitimately not exist before first use.
    if (!sheet) return [];
    // Apply the non-destructive v6-to-v7 trailing-column migration before reading.
    sheet = ensurePhase19Sheet_();
    assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, tabName);
    if (sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    throw new Error('PMO Snapshots source unavailable: ' + String(e && e.message || e));
  }
}


function computePhase19CurrentMetrics_(pid) {
  var execData = (typeof apiGetExecutiveDashboardData === 'function')
    ? apiGetExecutiveDashboardData(pid)
    : { summary: {}, projectRows: [] };

  // A project-scoped snapshot must resolve that exact authorized project row.
  // A legitimate zero budget/actual is not a signal to substitute portfolio totals.
  var projectMatch = null;
  if (pid) {
    projectMatch = (execData.projectRows || []).find(function(p) {
      return String(p.projectId || p.Project_ID || '').trim() === String(pid).trim();
    }) || null;
    if (!projectMatch) {
      throw new Error('Cannot calculate project snapshot metrics: Project_ID "' + String(pid) +
        '" was not found in the authorized Executive Dashboard result. No portfolio fallback was applied.');
    }
  }

  var alertData = (typeof apiGetAlertThresholdsData === 'function')
    ? apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 })
    : { alerts: [], counts: { high: 0 } };

  var schedData = (typeof apiGetScheduleRiskData === 'function')
    ? apiGetScheduleRiskData(pid, { lookaheadDays: 7 })
    : { items: [], counts: { overdue: 0 } };

  var escData = (typeof apiGetEscalationsData === 'function')
    ? apiGetEscalationsData(pid)
    : { escalations: [], counts: { open: 0 } };

  var budget = 0;
  var committed = 0;
  var actual = 0;
  var variance = 0;

  if (pid) {
    budget = Number(projectMatch.budget !== undefined ? projectMatch.budget : (projectMatch.Budget_Amount || 0));
    committed = (projectMatch.Committed_Available === false ||
      projectMatch.Committed_Amount === null || projectMatch.Committed_Amount === undefined)
      ? null
      : Number(projectMatch.committed !== undefined ? projectMatch.committed : projectMatch.Committed_Amount);
    actual = Number(projectMatch.actual !== undefined ? projectMatch.actual : (projectMatch.Actual_Spend || 0));
    variance = Number((budget - actual).toFixed(2));
  } else {
    var s = execData.summary || {};
    budget = Number(s.portfolioBudget || 0);
    committed = (s.committedAvailable === false || s.portfolioCommitted === null || s.portfolioCommitted === undefined)
      ? null
      : Number(s.portfolioCommitted);
    actual = Number(s.portfolioActual || 0);
    variance = Number(s.portfolioVariance !== undefined ? s.portfolioVariance : (budget - actual)).toFixed(2);
    variance = Number(variance);
  }

  var overdueCount = (schedData.counts && schedData.counts.overdue !== undefined)
    ? Number(schedData.counts.overdue)
    : (schedData.items || []).filter(function(i) {
        return i.riskLevel === 'OVERDUE' && (!pid || i.projectId === pid);
      }).length;

  var highAlertsCount = (alertData.counts && alertData.counts.high !== undefined)
    ? Number(alertData.counts.high)
    : (alertData.alerts || []).filter(function(a) {
        return a.severity === 'HIGH' && (!pid || String(a.projectId || '').indexOf(pid) !== -1);
      }).length;

  var openEscCount = (escData.counts && escData.counts.open !== undefined)
    ? Number(escData.counts.open)
    : (escData.escalations || []).filter(function(e) {
        return String(e.Status || '').toUpperCase() !== 'RESOLVED' && (!pid || e.Project_ID === pid);
      }).length;

  return {
    totalBudget: Number(budget.toFixed(2)),
    totalCommitted: committed === null ? null : Number(committed.toFixed(2)),
    totalActual: Number(actual.toFixed(2)),
    budgetVariance: Number(variance.toFixed(2)),
    openEscalations: openEscCount,
    overdueItems: overdueCount,
    highAlerts: highAlertsCount
  };
}

/**
 * Returns saved PMO snapshots visible to the current user along with current
 * baseline metrics for comparison.
 */

function isPhase19SnapshotVisibleToContext_(snapshot, ctx, visibleProjectIds) {
  const projectId = String((snapshot && snapshot.Project_ID) || '').trim();
  if (!projectId || projectId.toUpperCase() === 'PORTFOLIO') {
    return Boolean(ctx && ctx.isGlobalViewer);
  }
  return Boolean(visibleProjectIds && visibleProjectIds.has(projectId));
}


function assertPhase19PortfolioSnapshotScope_(targetProjectId, ctx) {
  if (!String(targetProjectId || '').trim() && !(ctx && ctx.isGlobalViewer)) {
    throw new Error('Portfolio snapshots require global viewer access. Select an assigned Project for a project-scoped snapshot.');
  }
}


function apiGetSnapshotsAndTemplatesData(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);

  // Validate all downstream source permissions before reading saved snapshots.
  var current = computePhase19CurrentMetrics_(pid);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var rows = readPhase19RowsSafe_().filter(function(r) {
    return isPhase19SnapshotVisibleToContext_(r, ctx, visibleIds);
  }).reverse();

  return {
    success: true,
    activeProjectId: pid,
    current: current,
    snapshots: rows.slice(0, 30)
  };
}

/**
 * Captures and persists a point-in-time PMO snapshot in the spreadsheet.
 */

function apiCapturePmoSnapshot(payload, activeProjectId) {
  return withWbsExecutionMutationLock_(function () {
    return apiCapturePmoSnapshotLocked_(payload, activeProjectId);
  });
}

function apiCapturePmoSnapshotLocked_(payload, activeProjectId) {
  var p = payload || {};
  var targetPid = String(p.Project_ID || activeProjectId || '').trim();
  assertPrivilegedManagementRole_(targetPid || null);
  var ctx = assertPermission_('Projects', 'edit', targetPid || null);
  assertPhase19PortfolioSnapshotScope_(targetPid, ctx);

  // Look up the exact key before creating the optional snapshot tab. A retry
  // can resolve an existing record without recalculating or creating anything.
  var requestKey = String(p.Idempotency_Key == null ? '' : p.Idempotency_Key);
  if (requestKey.length > 200) throw new Error('Idempotency_Key must not exceed 200 characters.');
  var snapshotId = '';
  var existingSnapshot = null;
  if (requestKey !== '') {
    var digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, requestKey, Utilities.Charset.UTF_8);
    var digestKey = Utilities.base64EncodeWebSafe(digestBytes).replace(/=+$/g, '');
    snapshotId = 'SNP-REQ-' + digestKey;
    var priorRows = readPhase19RowsSafe_();
    existingSnapshot = priorRows.find(function (row) {
      return String(row.Request_Key == null ? '' : row.Request_Key) === requestKey;
    }) || null;
    // Preserve retry compatibility for records created before Request_Key was introduced.
    if (!existingSnapshot) {
      var legacySafeKey = requestKey.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
      if (legacySafeKey) {
        existingSnapshot = priorRows.find(function (row) {
          return !String(row.Request_Key == null ? '' : row.Request_Key) &&
            String(row.Snapshot_ID || '').trim() === 'SNP-REQ-' + legacySafeKey;
        }) || null;
      }
    }
    if (existingSnapshot) {
      if (String(existingSnapshot.Project_ID || '').trim() !== (targetPid || 'PORTFOLIO')) {
        throw new Error('IDEMPOTENCY_CONFLICT: This snapshot request key was already used for a different Project scope.');
      }
      var replayResult = apiGetSnapshotsAndTemplatesData(activeProjectId);
      replayResult.mutation = {
        success: true,
        status: 'ALREADY_CAPTURED',
        snapshotId: String(existingSnapshot.Snapshot_ID || ''),
        requestKey: requestKey,
        projectId: String(existingSnapshot.Project_ID || '')
      };
      return replayResult;
    }
  }

  // Calculate source metrics only for a genuinely new request. A same-key retry
  // must return the original snapshot even if downstream source data has changed.
  var metrics = computePhase19CurrentMetrics_(targetPid);
  var sheet = ensurePhase19Sheet_();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); });
  assertAncillarySheetHeaders_(sheet, PHASE19_HEADERS_, resolvePhase19TabName_());

  var now = new Date();
  var tz = Session.getScriptTimeZone() || 'UTC';
  var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
  var label = String(p.Label || '').trim() || ('Snapshot ' + Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm'));

  var record = {
    Snapshot_ID: snapshotId || ('SNP-' + Utilities.formatDate(now, tz, 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900)),
    Request_Key: requestKey,
    Project_ID: targetPid || 'PORTFOLIO',
    Label: label,
    Captured_By: actor,
    Captured_At: now.toISOString(),
    Total_Budget: metrics.totalBudget,
    Total_Committed: metrics.totalCommitted,
    Total_Actual: metrics.totalActual,
    Budget_Variance: metrics.budgetVariance,
    Open_Escalations: metrics.openEscalations,
    Overdue_Items: metrics.overdueItems,
    High_Alerts: metrics.highAlerts,
    Notes: String(p.Notes || '').trim()
  };

  var rowValues = headers.map(function(h) {
    var key = String(h).trim();
    return record[key] !== undefined ? record[key] : '';
  });
  var rowIndex = -1;
  try {
    sheet.appendRow(rowValues);
    rowIndex = sheet.getLastRow();
    writeAuditLog_(
      ctx,
      'CAPTURE_SNAPSHOT',
      'PMO_Snapshots',
      record.Snapshot_ID,
      null,
      record,
      'Captured PMO snapshot ' + record.Snapshot_ID + ' (' + record.Label + ')'
    );
  } catch (writeError) {
    var rollbackCompleted = false;
    try {
      var currentLastRow = sheet.getLastRow();
      var idColumn = headers.indexOf('Snapshot_ID') + 1;
      if (idColumn > 0 && currentLastRow >= 2) {
        var currentIds = sheet.getRange(2, idColumn, currentLastRow - 1, 1).getValues();
        for (var rollbackIndex = currentIds.length - 1; rollbackIndex >= 0; rollbackIndex--) {
          if (String(currentIds[rollbackIndex][0] || '').trim() === record.Snapshot_ID) {
            sheet.deleteRow(rollbackIndex + 2);
          }
        }
      }
      var remaining = idColumn > 0 && sheet.getLastRow() >= 2
        ? sheet.getRange(2, idColumn, sheet.getLastRow() - 1, 1).getValues().some(function (row) { return String(row[0] || '').trim() === record.Snapshot_ID; })
        : false;
      rollbackCompleted = !remaining;
    } catch (rollbackError) {}
    throw new Error((rollbackCompleted ? 'WRITE_ROLLED_BACK' : 'UNKNOWN_DO_NOT_RETRY') +
      ': Snapshot save/audit did not complete cleanly. Snapshot ' + record.Snapshot_ID +
      '. Inspect the sheet and audit history before retrying. ' + String(writeError && writeError.message || writeError));
  }

  try {
    var refreshed = apiGetSnapshotsAndTemplatesData(activeProjectId);
    refreshed.mutation = {
      success: true,
      status: 'CAPTURED',
      snapshotId: record.Snapshot_ID,
      requestKey: requestKey,
      projectId: record.Project_ID
    };
    return refreshed;
  } catch (refreshError) {
    throw new Error('SAVED_AUDITED_REFRESH_FAILED: Snapshot ' + record.Snapshot_ID +
      ' was saved and audited, but the refreshed list could not be loaded. Do not retry. ' + String(refreshError && refreshError.message || refreshError));
  }
}

// ============================================================================
// PHASE 20: INTERACTIVE WBS, GANTT & CROSS-MODULE DRILL-DOWNS
// ============================================================================


function parsePhase20DateSafe_(val) {
  if (!val) return null;
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  var s = String(val).trim();
  if (!s) return null;
  var d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}


function formatPhase20DateIso_(d) {
  if (!d || isNaN(d.getTime())) return '';
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}


function isPhase20DoneStatus_(statusVal) {
  var s = String(statusVal || '').trim().toLowerCase();
  return ['completed', 'complete', 'done', 'closed', 'approved', 'issued', 'delivered', 'resolved', 'cancelled'].includes(s);
}

/**
 * Returns normalized WBS tasks, milestones, deliverables, and permits for
 * interactive cross-module filtering and drill-down.
 */

function apiGetCrossModuleWorkData(activeProjectId, options) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var opts = options || {};
  var lookaheadDays = Math.max(1, Math.min(90, Number(opts.lookaheadDays) || 7));

  var ctx = assertPermission_('Projects', 'view', pid || null);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits']);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var projectMap = {};
  var visibleIds = new Set();

  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (!k) return;
    projectMap[k] = p.Project_Name || k;
    if (ctx.isGlobalViewer || ctx.assignedProjectIds.includes(k)) {
      visibleIds.add(k);
    }
  });

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var cutoff = new Date(today.getTime() + lookaheadDays * 86400000);

  var specs = [
    {
      module: 'Activity',
      label: 'WBS Task',
      rows: (typeof safePhase15Rows_ === 'function') ? safePhase15Rows_(resolvePhase15TabName_('sub_wbs')) : [],
      idField: 'Sub_WBS_ID',
      titleField: 'Task_Name',
      // Activity schema-v7 baseline dates are authoritative; legacy aliases and actual dates remain fallbacks.
      startFields: ['Baseline_Start_Date', 'Planned_Start_Date', 'Start_Date', 'Actual_Start_Date'],
      endFields: ['Baseline_Finish_Date', 'Planned_Finish_Date', 'Target_End_Date', 'End_Date', 'Finish_Date', 'Due_Date', 'Actual_Finish_Date'],
      ownerFields: ['Assigned_To', 'Owner', 'Assignee', 'Lead'],
      progressFields: ['Completion_Pct', 'Progress_Pct', 'Percent_Complete'],
      statusField: 'Status'
    },
    {
      module: 'Milestones',
      label: 'Milestone',
      rows: (typeof safePhase15Rows_ === 'function') ? safePhase15Rows_(resolvePhase15TabName_('milestones')) : [],
      idField: 'Milestone_ID',
      titleField: 'Milestone_Name',
      startFields: ['Baseline_Date', 'Start_Date'],
      endFields: ['Target_Date', 'Due_Date', 'Planned_Date', 'Milestone_Date'],
      ownerFields: ['Owner', 'Lead', 'Assigned_To'],
      progressFields: ['Completion_Pct', 'Progress_Pct'],
      statusField: 'Status'
    },
    {
      module: 'Deliverables',
      label: 'Deliverable',
      rows: (typeof safePhase15Rows_ === 'function') ? safePhase15Rows_(resolvePhase15TabName_('deliverables')) : [],
      idField: 'Deliverable_ID',
      titleField: 'Deliverable_Name',
      startFields: ['Start_Date'],
      endFields: ['Due_Date', 'Target_Date', 'Submission_Date', 'End_Date'],
      ownerFields: ['Owner', 'Assignee', 'Lead'],
      progressFields: ['Completion_Pct', 'Progress_Pct'],
      statusField: 'Status'
    },
    {
      module: 'Permits',
      label: 'Permit',
      rows: (typeof safePhase15Rows_ === 'function') ? safePhase15Rows_(resolvePhase15TabName_('permits')) : [],
      idField: 'Permit_ID',
      titleField: 'Permit_Name',
      startFields: ['Submitted_Date', 'Start_Date'],
      endFields: ['Target_Date', 'Expiry_Date', 'Due_Date', 'Application_Deadline'],
      ownerFields: ['Owner', 'Lead', 'Assigned_To'],
      progressFields: ['Completion_Pct'],
      statusField: 'Status'
    }
  ];

  var items = [];

  specs.forEach(function(sp) {
    sp.rows.forEach(function(r) {
      var rPid = String(r.Project_ID || '').trim();
      if (!rPid || !visibleIds.has(rPid)) return;

      var status = String(r[sp.statusField] || r.Approval_Status || 'In Progress').trim();
      var done = isPhase20DoneStatus_(status);

      var startD = null;
      for (var i = 0; i < sp.startFields.length; i++) {
        startD = parsePhase20DateSafe_(r[sp.startFields[i]]);
        if (startD) break;
      }

      var endD = null;
      for (var j = 0; j < sp.endFields.length; j++) {
        endD = parsePhase20DateSafe_(r[sp.endFields[j]]);
        if (endD) break;
      }

      var owner = '';
      for (var k = 0; k < sp.ownerFields.length; k++) {
        if (r[sp.ownerFields[k]]) {
          owner = String(r[sp.ownerFields[k]]).trim();
          break;
        }
      }

      var pct = 0;
      for (var m = 0; m < sp.progressFields.length; m++) {
        if (r[sp.progressFields[m]] !== undefined && r[sp.progressFields[m]] !== '') {
          pct = Number(r[sp.progressFields[m]]) || 0;
          break;
        }
      }
      if (done && pct === 0) pct = 100;

      var riskState = 'ON_TRACK';
      var daysDelta = null;
      if (done) {
        riskState = 'DONE';
      } else if (endD) {
        daysDelta = Math.round((endD.getTime() - today.getTime()) / 86400000);
        if (endD.getTime() < today.getTime()) {
          riskState = 'OVERDUE';
        } else if (endD.getTime() <= cutoff.getTime()) {
          riskState = 'DUE_SOON';
        }
      }

      var recId = String(r[sp.idField] || '').trim();
      var recTitle = String(r[sp.titleField] || r.Title || r.Description || sp.label).trim();

      items.push({
        module: sp.module,
        label: sp.label,
        projectId: rPid,
        projectName: projectMap[rPid] || rPid,
        recordId: recId,
        title: (recId ? recId + ': ' : '') + recTitle,
        startDate: formatPhase20DateIso_(startD),
        endDate: formatPhase20DateIso_(endD),
        daysDelta: daysDelta,
        owner: owner,
        progressPct: pct,
        status: status,
        riskState: riskState
      });
    });
  });

  return {
    success: true,
    activeProjectId: pid,
    lookaheadDays: lookaheadDays,
    items: items,
    counts: {
      total: items.length,
      overdue: items.filter(function(x) { return x.riskState === 'OVERDUE'; }).length,
      dueSoon: items.filter(function(x) { return x.riskState === 'DUE_SOON'; }).length,
      done: items.filter(function(x) { return x.riskState === 'DONE'; }).length
    }
  };
}

// ============================================================================
// PHASE 21: SYSTEM READINESS & PRODUCTION CUTOVER DIAGNOSTICS
// ============================================================================

/**
 * Checks spreadsheet accessibility, core & extended PMO tab availability,
 * and current user governance context for production cutover verification.
 */

function apiGetSystemReadinessStatus(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);

  var ss = getMasterSpreadsheet_();
  var spreadsheetName = ss.getName ? ss.getName() : 'Connected Spreadsheet';
  var spreadsheetId = ss.getId ? ss.getId() : '';
  var schema = getPMSDatabaseSchema_();
  var schemaReport = validatePMSDatabaseSchema_(ss);

  // Build the displayed tab inventory from the canonical application schema,
  // not a short, separately maintained list of selected modules.
  var headerIssueTabs = {};
  (schemaReport.headerMismatches || []).forEach(function(item) { headerIssueTabs[item.tab] = true; });
  (schemaReport.duplicateHeaders || []).forEach(function(item) { headerIssueTabs[item.tab] = true; });
  (schemaReport.blankHeaders || []).forEach(function(item) { headerIssueTabs[item.tab] = true; });

  var headerMismatchDetails = (schemaReport.headerMismatches || []).map(function(item) {
    var expected = item.expected || [];
    var actual = item.actual || [];
    return {
      tab: item.tab,
      expectedHeaderCount: expected.length,
      actualHeaderCount: actual.length,
      missingHeaders: expected.filter(function(name) { return actual.indexOf(name) === -1; }),
      extraHeaders: actual.filter(function(name) { return expected.indexOf(name) === -1; }),
      orderMismatch: expected.length === actual.length && expected.some(function(name, index) { return name !== actual[index]; })
    };
  });
  var blankColumnsByTab = {};
  (schemaReport.blankHeaders || []).forEach(function(item) {
    if (!blankColumnsByTab[item.tab]) blankColumnsByTab[item.tab] = [];
    blankColumnsByTab[item.tab].push(item.column);
  });
  var blankHeaderDetails = Object.keys(blankColumnsByTab).map(function(tab) {
    return { tab: tab, columns: blankColumnsByTab[tab] };
  });
  var duplicateHeaderDetails = (schemaReport.duplicateHeaders || []).map(function(item) {
    return { tab: item.tab, headers: (item.headers || []).slice() };
  });

  var tabChecks = schema.tabs.map(function(tab) {
    var present = Boolean(ss.getSheetByName(tab.name));
    return {
      key: tab.name,
      tabName: tab.name,
      label: tab.name,
      critical: Boolean(tab.required),
      present: present,
      headersMatch: present && !headerIssueTabs[tab.name]
    };
  });

  var triggerCount = null;
  var triggerCheckAvailable = false;
  var projectTriggers = [];
  try {
    var triggerResult = ScriptApp.getProjectTriggers();
    if (!Array.isArray(triggerResult)) throw new Error('Apps Script returned an invalid trigger inventory.');
    projectTriggers = triggerResult;
    triggerCount = projectTriggers.length;
    triggerCheckAvailable = true;
  } catch (e) {
    // Unknown is not zero. Preserve the distinction in the response/UI.
    triggerCount = null;
    projectTriggers = [];
  }

  var digestConfig = readPhase17Config_();
  var digestTriggerRows = projectTriggers.filter(function(trigger) {
    return trigger && trigger.getHandlerFunction &&
      trigger.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
  });
  var digestCountsAvailable = triggerCheckAvailable &&
    (digestConfig.configStatus === 'VALID' || digestConfig.configStatus === 'NOT_CONFIGURED');
  var configuredDigestTriggerCount = digestCountsAvailable && digestConfig.enabled && digestConfig.triggerUid
    ? digestTriggerRows.filter(function(trigger) {
        return trigger.getUniqueId && String(trigger.getUniqueId()) === digestConfig.triggerUid;
      }).length
    : 0;
  var configuredDigestTriggerVisible = digestCountsAvailable && digestConfig.configStatus === 'VALID' && digestConfig.enabled
    ? configuredDigestTriggerCount > 0
    : null;
  var staleDigestTriggerCount = digestCountsAvailable
    ? digestTriggerRows.length - configuredDigestTriggerCount
    : null;
  var digestEnabled = digestConfig.configStatus === 'VALID'
    ? Boolean(digestConfig.enabled)
    : (digestConfig.configStatus === 'NOT_CONFIGURED' ? false : null);
  var operationalStatus = !triggerCheckAvailable
    ? 'TRIGGER_INVENTORY_UNAVAILABLE'
    : (digestConfig.configStatus === 'UNAVAILABLE'
      ? 'CONFIGURATION_UNAVAILABLE'
      : (digestConfig.configStatus === 'INVALID'
        ? 'CONFIGURATION_INVALID'
        : (staleDigestTriggerCount > 0
          ? 'STALE_TRIGGERS_VISIBLE'
          : (digestConfig.configStatus === 'NOT_CONFIGURED'
            ? 'NOT_CONFIGURED'
            : (digestConfig.enabled
              ? (configuredDigestTriggerVisible ? 'ENABLED_TRIGGER_VISIBLE_TO_CURRENT_USER' : 'ENABLED_TRIGGER_NOT_VISIBLE_TO_CURRENT_USER')
              : 'DISABLED')))));

  return {
    success: true,
    spreadsheetName: spreadsheetName,
    spreadsheetId: spreadsheetId,
    userEmail: String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'Unknown'),
    role: String((ctx && (ctx.role || ctx.userRole)) || 'Standard'),
    isGlobalViewer: Boolean(ctx && ctx.isGlobalViewer),
    assignedProjectsCount: (ctx && ctx.assignedProjectIds) ? ctx.assignedProjectIds.length : 0,
    totalSheetsInWorkbook: ss.getSheets ? ss.getSheets().length : 0,
    schemaVersion: schema.version,
    totalSchemaTabs: schema.tabs.length,
    schemaValid: Boolean(schemaReport.valid),
    missingCriticalTabs: (schemaReport.missingTabs || []).length,
    missingOptionalTabs: (schemaReport.missingOptionalTabs || []).length,
    headerIssueTabs: Object.keys(headerIssueTabs).length,
    headerMismatchDetails: headerMismatchDetails,
    duplicateHeaderDetails: duplicateHeaderDetails,
    blankHeaderDetails: blankHeaderDetails,
    missingRequiredTabNames: (schemaReport.missingTabs || []).slice(),
    missingOptionalTabNames: (schemaReport.missingOptionalTabs || []).slice(),
    extraWorkbookTabs: (schemaReport.extraTabs || []).length,
    extraWorkbookTabNames: (schemaReport.extraTabs || []).slice(),
    activeProjectTriggers: triggerCount,
    triggerCheckAvailable: triggerCheckAvailable,
    digestScheduleStatus: {
      configStatus: digestConfig.configStatus,
      enabled: digestEnabled,
      triggerInventoryAvailable: triggerCheckAvailable,
      triggerInventoryScope: 'CURRENT_USER',
      configuredTriggerVisibleToCurrentUser: configuredDigestTriggerVisible,
      staleTriggerCount: staleDigestTriggerCount
    },
    operationalStatus: operationalStatus,
    overallStatus: schemaReport.valid ? 'NOT_VERIFIED_FINAL_ACCEPTANCE' : 'BLOCKED_DATABASE_STRUCTURE',
    manualAcceptanceStatus: 'PENDING',
    cutoverAuthorized: false,
    tabChecks: tabChecks
  };
}
// ============================================================================
// QA SMOKE-TEST RUNNER (BACKEND APIS + SERVER-SIDE INDEX.HTML AUDIT)
// ============================================================================

/**
 * Runs non-destructive checks across core helpers, Phases 16–21 APIs,
 * and expected wiring inside the 'index' (Index.html) HTML file.
 */

function runPmoSystemQaChecks_(testProjectId) {
  var pid = testProjectId ? String(testProjectId).trim() : '';
  var results = [];

  function check(name, fn) {
    try {
      var out = fn();
      results.push({ test: name, status: 'PASS', detail: out || 'OK' });
    } catch (e) {
      results.push({
        test: name,
        status: 'FAIL',
        detail: (e && e.message) ? e.message : String(e)
      });
    }
  }

  // 0. Server-side index.html file & symbol/API wiring audit
  check('HTML file: Index.html loads & contains Phase 13-21 wiring', function() {
    var htmlContent = HtmlService.createHtmlOutputFromFile('index').getContent();
    if (!htmlContent || htmlContent.length < 500) {
      throw new Error('Index.html appears empty or truncated');
    }

    var requiredTokens = [
      'injectPhase13HeaderButtons_',
      'openExecutiveDashboardModal',
      'openGovernanceAdminModal',
      'openAlertsModal',
      'openScheduleRiskModal',
      'openPmoDigestModal',
      'openDigestScheduleModal',
      'openEscalationsModal',
      'openSnapshotsAndTemplatesModal',
      'openCrossWorkModal',
      'openCutoverReadinessModal',
      'apiBuildUnifiedPmoDigest',
      'apiDispatchPmoDigestEmail',
      'apiGetDigestTriggerStatus',
      'apiSaveDigestTriggerConfig',
      'apiGetEscalationsData',
      'apiUpsertEscalationItem',
      'apiGetSnapshotsAndTemplatesData',
      'apiCapturePmoSnapshot',
      'apiGetCrossModuleWorkData',
      'apiGetSystemReadinessStatus',
      'pmo-digest-modal',
      'digest-schedule-modal',
      'pmo-escalations-modal',
      'snapshots-templates-modal',
      'cross-work-modal',
      'cutover-readiness-modal'
    ];

    var missing = requiredTokens.filter(function(tok) {
      return htmlContent.indexOf(tok) === -1;
    });

    if (missing.length) {
      throw new Error('Missing tokens in Index.html: ' + missing.join(', '));
    }

    var launcherCount = (htmlContent.match(/injectPhase13HeaderButtons_/g) || []).length;
    return 'Loaded (' + htmlContent.length + ' chars) | All ' + requiredTokens.length +
      ' UI/API tokens found | injectPhase13HeaderButtons_ refs: ' + launcherCount;
  });

  // 1. Core helpers
  check('Core helper: getMasterSpreadsheet_', function() {
    if (typeof getMasterSpreadsheet_ !== 'function') throw new Error('getMasterSpreadsheet_ is not defined');
    var ss = getMasterSpreadsheet_();
    if (!ss) throw new Error('getMasterSpreadsheet_() returned null/undefined');
    return 'Connected to: ' + (ss.getName ? ss.getName() : 'Spreadsheet');
  });

  check('Core helper: assertPermission_', function() {
    if (typeof assertPermission_ !== 'function') throw new Error('assertPermission_ is not defined');
    var ctx = assertPermission_('Projects', 'view', pid || null);
    var email = (ctx && (ctx.userEmail || ctx.email)) || 'unknown';
    return 'Context OK for ' + email;
  });

  // 2. Phase 16: Unified PMO Digest
  check('Phase 16: apiBuildUnifiedPmoDigest', function() {
    if (typeof apiBuildUnifiedPmoDigest !== 'function') throw new Error('apiBuildUnifiedPmoDigest is not defined');
    var res = apiBuildUnifiedPmoDigest(pid, { maxAllocPct: 100, budgetWarnPct: 85, lookaheadDays: 7 });
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Digest built (chars: ' + (res.digestText ? res.digestText.length : 0) + ')';
  });

  // 3. Phase 17: Digest Trigger Status & History
  check('Phase 17: apiGetDigestTriggerStatus', function() {
    if (typeof apiGetDigestTriggerStatus !== 'function') throw new Error('apiGetDigestTriggerStatus is not defined');
    var res = apiGetDigestTriggerStatus(pid);
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Active triggers: ' + res.activeTriggerCount + ' | History rows: ' + (res.history ? res.history.length : 0);
  });

  // 4. Phase 18: Escalations Read
  check('Phase 18: apiGetEscalationsData', function() {
    if (typeof apiGetEscalationsData !== 'function') throw new Error('apiGetEscalationsData is not defined');
    var res = apiGetEscalationsData(pid);
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Escalations: ' + (res.counts ? res.counts.total : 0) + ' | Suggestions: ' + (res.counts ? res.counts.suggested : 0);
  });

  // 5. Phase 19: Snapshots & Templates Read
  check('Phase 19: apiGetSnapshotsAndTemplatesData', function() {
    if (typeof apiGetSnapshotsAndTemplatesData !== 'function') throw new Error('apiGetSnapshotsAndTemplatesData is not defined');
    var res = apiGetSnapshotsAndTemplatesData(pid);
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Snapshots: ' + (res.snapshots ? res.snapshots.length : 0);
  });

  // 6. Phase 20: Cross-Module Work Inspector
  check('Phase 20: apiGetCrossModuleWorkData', function() {
    if (typeof apiGetCrossModuleWorkData !== 'function') throw new Error('apiGetCrossModuleWorkData is not defined');
    var res = apiGetCrossModuleWorkData(pid, { lookaheadDays: 7 });
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Work items: ' + (res.counts ? res.counts.total : 0);
  });

  // 7. Phase 21: System Readiness Diagnostics
  check('Phase 21: apiGetSystemReadinessStatus', function() {
    if (typeof apiGetSystemReadinessStatus !== 'function') throw new Error('apiGetSystemReadinessStatus is not defined');
    var res = apiGetSystemReadinessStatus(pid);
    if (!res || !res.success) throw new Error('Returned unsuccessful response');
    return 'Missing critical tabs: ' + res.missingCriticalTabs + ' | Sheets: ' + res.totalSheetsInWorkbook;
  });

  var passCount = results.filter(function(r) { return r.status === 'PASS'; }).length;
  var failCount = results.filter(function(r) { return r.status === 'FAIL'; }).length;

  Logger.log('=== PMO QA SUMMARY: ' + passCount + ' PASS, ' + failCount + ' FAIL ===');
  results.forEach(function(r) {
    Logger.log('[' + r.status + '] ' + r.test + ' -> ' + r.detail);
  });

  return {
    passed: passCount,
    failed: failCount,
    results: results
  };
}




function getSafeActiveUserEmail_() {
  try {
    if (typeof Session !== 'undefined' && Session.getActiveUser) {
      var activeEmail = Session.getActiveUser().getEmail();
      if (activeEmail) return String(activeEmail).trim();
    }
  } catch (e) {}

  try {
    if (typeof Session !== 'undefined' && Session.getEffectiveUser) {
      var effectiveEmail = Session.getEffectiveUser().getEmail();
      if (effectiveEmail) return String(effectiveEmail).trim();
    }
  } catch (e2) {}

  return 'unknown';
}

// ========================================================================
// PHASE 22: CLIENT PRESENTATION GENERATOR & EXTERNAL DECK API
// ========================================================================

const CLIENT_DECKS_SHEET_ = 'Client_Presentations';
const CLIENT_DECKS_HEADERS_ = [
  'Deck_ID', 'Project_ID', 'Deck_Title', 'Focus_Scope', 'Selected_WBS_JSON',
  'Audience_Tone', 'Custom_Prompt', 'Deck_JSON', 'Share_Token',
  'Created_By', 'Created_At', 'Updated_At', 'Status'
];


function ensureClientPresentationsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CLIENT_DECKS_SHEET_);
  if (!sh) {
    sh = ss.insertSheet(CLIENT_DECKS_SHEET_);
    sh.getRange(1, 1, 1, CLIENT_DECKS_HEADERS_.length).setValues([CLIENT_DECKS_HEADERS_]);
    sh.setFrozenRows(1);
  }
  assertAncillarySheetHeaders_(sh, CLIENT_DECKS_HEADERS_, CLIENT_DECKS_SHEET_);
  return sh;
}


function readSheetObjectsSafe_(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(sheetName);
  if (!sh || sh.getLastRow() < 2) return [];
  const data = sh.getDataRange().getValues();
  const headers = data[0].map(h => String(h || '').trim());
  return data.slice(1).map((row, idx) => {
    const obj = { _rowIndex: idx + 2 };
    headers.forEach((h, i) => {
      if (!h) return;
      const val = row[i];
      obj[h] = val instanceof Date
        ? Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd')
        : val;
    });
    return obj;
  });
}


function getCurrentActorEmailSafe_() {
  try {
    return Session.getEffectiveUser().getEmail() || 'pmo-user@system';
  } catch (e) {
    return 'pmo-user@system';
  }
}


function buildClientDeckUrl_(shareToken) {
  const props = PropertiesService.getScriptProperties();
  const customBase = String(props.getProperty('PRESENTATION_SITE_URL') || '').trim();
  const baseUrl = customBase || ScriptApp.getService().getUrl();
  const sep = baseUrl.indexOf('?') > -1 ? '&' : '?';
  return `${baseUrl}${sep}page=deck&token=${encodeURIComponent(shareToken)}`;
}

/**
 * Returns WBS options, registry counts, and published decks for a project.
 */

function apiGetPresentationScopeOptions(projectId) {
  if (!projectId) throw new Error('Project ID is required.');
  const pid = String(projectId).trim();
  assertPrivilegedManagementRole_(pid || null);
  const ctx = assertPermission_('Projects', 'view', pid);
  assertPermission_('Client_Presentation_Export', 'view', pid);
  assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Permits', 'Milestones', 'Deliverables', 'Risks']);
  ensureClientPresentationsSheet_();

  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found: ' + pid);
  const mainWbs = readSheetObjectsSafe_('Module').filter(r =>
    String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const subWbs = readSheetObjectsSafe_('Activity').filter(r =>
    String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const activities = readSheetObjectsSafe_('Task').filter(r =>
    String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived));
  const permits = readSheetObjectsSafe_('Permits').filter(r => String(r.Project_ID) === pid);
  const milestones = readSheetObjectsSafe_('Milestones').filter(r => String(r.Project_ID) === pid);
  const risks = readSheetObjectsSafe_('Risks').filter(r => String(r.Project_ID) === pid);

  const progressProjection = buildProjectWbsProgressProjection_(project, mainWbs, subWbs, activities);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(project, mainWbs, subWbs, activities, progressProjection);
  const progressAvailable = Boolean(progressSummary && progressSummary.available);
  const mainOptions = mainWbs.map(function(row) {
    const id = String(row.Main_WBS_ID || '').trim();
    const summary = progressAvailable ? progressSummary.modules[id] : null;
    return {
      id: row.Main_WBS_ID,
      name: row.Module_Name,
      status: row.Status || '',
      progress: summary ? summary.actual : null,
      plannedProgress: summary ? summary.planned : null,
      assignedProjectWeight: Number(progressProjection.mainWeightById[id] || 0)
    };
  });
  const subOptions = subWbs.map(function(row) {
    const id = String(row.Sub_WBS_ID || '').trim();
    const summary = progressAvailable ? progressSummary.activities[id] : null;
    return {
      id: row.Sub_WBS_ID,
      parentId: row.Parent_Main_WBS_ID,
      name: row.Task_Name,
      status: row.Status || '',
      progress: summary ? summary.actual : null,
      plannedProgress: summary ? summary.planned : null,
      assignedProjectWeight: Number(progressProjection.subWeightById[id] || 0)
    };
  });

  const decks = readSheetObjectsSafe_(CLIENT_DECKS_SHEET_)
    .filter(d => String(d.Project_ID) === pid && String(d.Status || '').trim().toUpperCase() === 'PUBLISHED')
    .reverse()
    .map(d => ({
      deckId: d.Deck_ID,
      deckTitle: d.Deck_Title,
      focusScope: d.Focus_Scope,
      audienceTone: d.Audience_Tone,
      shareToken: d.Share_Token,
      shareUrl: buildClientDeckUrl_(d.Share_Token),
      createdAt: d.Created_At,
      createdBy: d.Created_By
    }));

  return {
    success: true,
    projectId: pid,
    mainWbs: mainOptions,
    subWbs: subOptions,
    progressSummary: {
      available: progressAvailable,
      overallActual: progressAvailable ? progressSummary.overallActual : null,
      overallPlanned: progressAvailable ? progressSummary.overallPlanned : null,
      dataQuality: progressAvailable ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
      unavailableReason: progressAvailable ? '' : String(progressSummary && progressSummary.reason || 'Project WBS progress unavailable.')
    },
    counts: {
      permits: permits.length,
      milestones: milestones.length,
      deliverables: deliverables.length,
      risks: risks.length
    },
    decks: decks
  };
}

function apiGenerateClientPresentation(config) {
  const cfg = config || {};
  const pid = String(cfg.projectId || '').trim();
  if (!pid) throw new Error('Please select a project workspace first.');

  const focusScope = String(cfg.focusScope || 'OVERALL').toUpperCase();
  if (['OVERALL', 'WBS', 'PERMITTING', 'MILESTONES_DELIVERABLES', 'CUSTOM'].indexOf(focusScope) === -1) throw new Error('Unsupported presentation scope.');
  const selectedWbsIds = Array.isArray(cfg.wbsIds) ? cfg.wbsIds.map(String) : [];
  if (selectedWbsIds.length > 200) throw new Error('A Client Presentation may include no more than 200 WBS selections. Reduce the selection and try again.');
  const allowedCustomModules = ['WBS', 'PERMITS', 'MILESTONES', 'DELIVERABLES', 'RISKS'];
  const customModules = Array.isArray(cfg.customModules) ? cfg.customModules.map(m => String(m).toUpperCase()).filter(m => allowedCustomModules.indexOf(m) !== -1) : [];
  const audienceTone = String(cfg.audienceTone || 'Executive Steering Committee');
  const customPrompt = String(cfg.customPrompt || '').trim();
  assertPrivilegedManagementRole_(pid);
  const ctx = assertPermission_('Projects', 'edit', pid);
  assertPermission_('Client_Presentation_Export', 'export', pid);
  const requiredPresentationModules = [];
  if (focusScope === 'OVERALL') requiredPresentationModules.push('WBS_Schedule', 'Milestones', 'Deliverables', 'Permits', 'Risks', 'Issues');
  else if (focusScope === 'WBS') requiredPresentationModules.push('WBS_Schedule', 'Deliverables', 'Milestones', 'Risks');
  else if (focusScope === 'PERMITTING') requiredPresentationModules.push('Permits');
  else if (focusScope === 'MILESTONES_DELIVERABLES') requiredPresentationModules.push('Milestones', 'Deliverables');
  else {
    if (customModules.includes('WBS')) requiredPresentationModules.push('WBS_Schedule');
    if (customModules.includes('PERMITS')) requiredPresentationModules.push('Permits');
    if (customModules.includes('MILESTONES')) requiredPresentationModules.push('Milestones');
    if (customModules.includes('DELIVERABLES')) requiredPresentationModules.push('Deliverables');
    if (customModules.includes('RISKS')) requiredPresentationModules.push('Risks', 'Issues');
  }
  if (requiredPresentationModules.indexOf('WBS_Schedule') === -1) requiredPresentationModules.push('WBS_Schedule');
  assertCompositeSourcePermissions_(ctx, requiredPresentationModules);
  if (customPrompt.length > 4000 || String(cfg.deckTitle || '').length > 200) throw new Error('Presentation title or instructions exceed the allowed length.');

  const projects = readSheetObjectsSafe_('Projects');
  const project = projects.find(p => String(p.Project_ID) === pid);
  if (!project) throw new Error('Project not found: ' + pid);

  const mainWbs = readSheetObjectsSafe_('Module').filter(r => String(r.Project_ID) === pid);
  const subWbs = readSheetObjectsSafe_('Activity').filter(r => String(r.Project_ID) === pid);
  const activities = readSheetObjectsSafe_('Task').filter(r => String(r.Project_ID) === pid);
  const permits = readSheetObjectsSafe_('Permits').filter(r => String(r.Project_ID) === pid);
  const milestones = readSheetObjectsSafe_('Milestones').filter(r => String(r.Project_ID) === pid);
  const deliverables = readSheetObjectsSafe_('Deliverables').filter(r => String(r.Project_ID) === pid);
  const risks = readSheetObjectsSafe_('Risks').filter(r => String(r.Project_ID) === pid);
  const issues = readSheetObjectsSafe_('Issues').filter(r => String(r.Project_ID) === pid);
  const activeMainWbs = mainWbs.filter(r => !isTruthySheetFlag_(r.Is_Archived));
  const activeSubWbs = subWbs.filter(r => !isTruthySheetFlag_(r.Is_Archived));
  const activeTasks = activities.filter(r => !isTruthySheetFlag_(r.Is_Archived));
  const progressMethod = normalizeProgressMethod_(project.Progress_Method);
  const progressProjection = buildProjectWbsProgressProjection_(project, activeMainWbs, activeSubWbs, activeTasks);
  const progressSummary = calculateProjectProgressSummaryFromProjection_(project, activeMainWbs, activeSubWbs, activeTasks, progressProjection);
  const effectiveSubWbs = activeSubWbs.map(function(row) {
    const id = String(row.Sub_WBS_ID || '').trim();
    const summary = progressSummary.activities[id];
    return Object.assign({}, row, {
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: summary ? summary.actual : null,
      Effective_Planned_Progress: summary ? summary.planned : null,
      Assigned_Project_Weight: Number(progressProjection.subWeightById[id] || 0)
    });
  });
  const effectiveActivities = activeTasks.map(function(row) {
    const id = String(row.Activity_ID || '').trim();
    return Object.assign({}, row, {
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: progressSummary.available
        ? Number(progressProjection.activityProgressById[id] ?? 0) : null,
      Effective_Planned_Progress: progressSummary.available ? (Number(row.Planned_Progress) || 0) : null,
      Assigned_Project_Weight: Number(progressProjection.activityWeightById[id] || 0)
    });
  });
  const effectiveMainWbs = activeMainWbs.map(function(row) {
    const id = String(row.Main_WBS_ID || '').trim();
    const summary = progressSummary.modules[id];
    return Object.assign({}, row, {
      Actual_Progress: progressSummary.available ? row.Actual_Progress : null,
      Planned_Progress: progressSummary.available ? row.Planned_Progress : null,
      Effective_Actual_Progress: summary ? summary.actual : null,
      Effective_Planned_Progress: summary ? summary.planned : null,
      Assigned_Project_Weight: Number(progressProjection.mainWeightById[id] || 0)
    });
  });

  const validWbsIds = new Set();
  activeMainWbs.forEach(r => validWbsIds.add(String(r.Main_WBS_ID || '')));
  activeSubWbs.forEach(r => validWbsIds.add(String(r.Sub_WBS_ID || '')));
  if (selectedWbsIds.some(id => !validWbsIds.has(String(id)))) throw new Error('One or more selected WBS records do not belong to this project.');
  const matchesWbs = (mainId, subId) => {
    if (!selectedWbsIds.length) return true;
    return selectedWbsIds.includes(String(mainId || '')) || selectedWbsIds.includes(String(subId || ''));
  };

  const factPacket = {
    project: {
      id: project.Project_ID,
      name: project.Project_Name,
      client: project.Client,
      location: project.Project_Location,
      status: project.Project_Status,
      health: project.Project_Health,
      plannedProgressPct: progressSummary.available ? progressSummary.overallPlanned : null,
      actualProgressPct: progressSummary.available ? progressSummary.overallActual : null,
      Progress_Data_Quality: progressSummary.available ? (progressSummary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
      Progress_Unavailable_Reason: progressSummary.available ? '' : String(progressSummary.reason || 'PROJECT_PROGRESS_UNAVAILABLE'),
      Progress_Method: normalizeProgressMethod_(project.Progress_Method),
      Rollup_Weight_Basis: getProjectRollupWeightBasis_(project),
      contractStart: project.Contract_Start_Date || '',
      contractFinish: project.Contract_Completion_Date || '',
      actualStart: project.Actual_Start_Date || '',
      forecastFinish: project.Forecast_Completion_Date || '',
      actualFinish: project.Actual_Completion_Date || ''
    },
    focusScope: focusScope
  };

  if (focusScope === 'OVERALL') {
    factPacket.wbsSummary = activeMainWbs.map(m => ({
      id: m.Main_WBS_ID,
      name: m.Module_Name,
      weight: m.WBS_Weight,
      plannedPct: progressSummary.available && progressSummary.modules[String(m.Main_WBS_ID || '').trim()]
        ? progressSummary.modules[String(m.Main_WBS_ID || '').trim()].planned : null,
      actualPct: progressSummary.available && progressSummary.modules[String(m.Main_WBS_ID || '').trim()]
        ? progressSummary.modules[String(m.Main_WBS_ID || '').trim()].actual : null,
      status: m.Status,
      baselineStart: m.Baseline_Start_Date || '',
      baselineFinish: m.Baseline_Finish_Date || '',
      actualStart: m.Actual_Start_Date || '',
      actualFinish: m.Actual_Finish_Date || ''
    }));
    factPacket.milestones = milestones.slice(0, 12);
    factPacket.deliverablesSummary = {
      total: deliverables.length,
      approved: deliverables.filter(d => String(d.Approval_Status).includes('Approved')).length,
      pending: deliverables.filter(d => !String(d.Approval_Status).includes('Approved')).length
    };
    factPacket.permitsSummary = {
      total: permits.length,
      issuedOrApproved: permits.filter(p => ['Approved', 'Issued'].includes(String(p.Permit_Status))).length,
      inProgress: permits.filter(p => !['Approved', 'Issued'].includes(String(p.Permit_Status))).length
    };
    factPacket.topRisks = risks.filter(r => String(r.Current_Status) !== 'Closed').slice(0, 6);
    factPacket.openIssues = issues.filter(i => !['Resolved', 'Closed'].includes(String(i.Issue_Status))).slice(0, 6);
  } else if (focusScope === 'WBS') {
    factPacket.selectedMainWbs = effectiveMainWbs.filter(m => matchesWbs(m.Main_WBS_ID, ''));
    factPacket.selectedSubWbs = effectiveSubWbs.filter(s => matchesWbs(s.Parent_Main_WBS_ID, s.Sub_WBS_ID));
    factPacket.activities = effectiveActivities.filter(a => matchesWbs(a.Main_WBS_ID, a.Sub_WBS_ID)).slice(0, 30);
    factPacket.deliverables = deliverables.filter(d => matchesWbs(d.Main_WBS_ID, d.Sub_WBS_ID));
    factPacket.milestones = milestones.filter(m => matchesWbs(m.Main_WBS_ID, m.Sub_WBS_ID));
    factPacket.risks = risks.filter(r => matchesWbs(r.Related_Main_WBS_ID, r.Related_Sub_WBS_ID));
  } else if (focusScope === 'PERMITTING') {
    factPacket.permits = permits.map(p => ({
      id: p.Permit_ID,
      name: p.Permit_Name,
      category: p.Permit_Category,
      agency: p.Government_Agency,
      status: p.Permit_Status,
      submissionDate: p.Submission_Date,
      expectedApproval: p.Expected_Approval_Date,
      actualApproval: p.Actual_Approval_Date,
      expirationDate: p.Expiration_Date,
      pendingRequirements: p.Pending_Requirements,
      relatedWbs: p.Related_Main_WBS_ID
    }));
  } else if (focusScope === 'MILESTONES_DELIVERABLES') {
    factPacket.milestones = milestones;
    factPacket.deliverables = deliverables;
  } else {
    if (customModules.includes('WBS')) {
      factPacket.selectedMainWbs = effectiveMainWbs.filter(m => matchesWbs(m.Main_WBS_ID, ''));
      factPacket.selectedSubWbs = effectiveSubWbs.filter(s => matchesWbs(s.Parent_Main_WBS_ID, s.Sub_WBS_ID));
      factPacket.activities = effectiveActivities.filter(a => matchesWbs(a.Main_WBS_ID, a.Sub_WBS_ID)).slice(0, 25);
    }
    if (customModules.includes('PERMITS')) factPacket.permits = permits;
    if (customModules.includes('MILESTONES')) factPacket.milestones = milestones;
    if (customModules.includes('DELIVERABLES')) factPacket.deliverables = deliverables;
    if (customModules.includes('RISKS')) {
      factPacket.risks = risks.filter(r => String(r.Current_Status) !== 'Closed');
      factPacket.issues = issues.filter(i => !['Resolved', 'Closed'].includes(String(i.Issue_Status)));
    }
  }

  // Validate the destination schema before invoking any external AI generation service.
  const sh = ensureClientPresentationsSheet_();
  const aiDeck = generateAiSlideDeckWithGemini_(factPacket, audienceTone, customPrompt);
  const deckTitle = String(cfg.deckTitle || aiDeck.deckTitle || `${project.Project_Name} — Client Status Update`).trim();

  const existingDeckIds = new Set(readSheetObjectsSafe_(CLIENT_DECKS_SHEET_).map(function (row) { return String(row.Deck_ID || '').trim(); }));
  const deckId = 'DECK-' + Utilities.getUuid().replace(/-/g, '');
  if (existingDeckIds.has(deckId)) throw new Error('Deck_ID collision detected. No presentation was published.');
  const shareToken = Utilities.getUuid().replace(/-/g, '');
  const nowIso = new Date().toISOString();
  const actor = ctx.user.email;

  const fullDeckPayload = sanitizeClientPresentationPayload_({
    deckId: deckId,
    deckTitle: deckTitle,
    subtitle: aiDeck.subtitle || `${project.Client || 'Client'} | ${focusScope} Briefing`,
    project: factPacket.project,
    focusScope: focusScope,
    audienceTone: audienceTone,
    generatedAt: nowIso,
    executiveSummary: aiDeck.executiveSummary || '',
    slides: aiDeck.slides || [],
  });

  const deckRecord = {
    Deck_ID: deckId, Project_ID: pid, Deck_Title: deckTitle, Focus_Scope: focusScope,
    Selected_WBS_JSON: JSON.stringify(selectedWbsIds), Audience_Tone: audienceTone,
    Custom_Prompt: customPrompt, Deck_JSON: JSON.stringify(fullDeckPayload),
    Share_Token: shareToken, Created_By: actor, Created_At: nowIso,
    Updated_At: nowIso, Status: 'PUBLISHED'
  };
  const deckRow = CLIENT_DECKS_HEADERS_.map(function (header) { return deckRecord[header] !== undefined ? deckRecord[header] : ''; });
  try {
    sh.appendRow(deckRow);
    writeAuditLog_(ctx, 'GENERATE_CLIENT_PRESENTATION', 'Client_Presentations', deckId, null,
      deckRecord, 'Generated and published client presentation ' + deckId);
  } catch (publishError) {
    let rollbackCompleted = false;
    try {
      const currentLastRow = sh.getLastRow();
      const idColumn = CLIENT_DECKS_HEADERS_.indexOf('Deck_ID') + 1;
      if (currentLastRow >= 2 && idColumn > 0) {
        const ids = sh.getRange(2, idColumn, currentLastRow - 1, 1).getValues();
        for (let i = ids.length - 1; i >= 0; i--) {
          if (String(ids[i][0] || '').trim() === deckId) sh.deleteRow(i + 2);
        }
      }
      const remaining = sh.getLastRow() >= 2
        ? sh.getRange(2, idColumn, sh.getLastRow() - 1, 1).getValues().some(function (row) { return String(row[0] || '').trim() === deckId; })
        : false;
      rollbackCompleted = !remaining;
    } catch (rollbackError) {}
    throw new Error((rollbackCompleted ? 'PUBLISH_ROLLED_BACK' : 'UNKNOWN_DO_NOT_RETRY') +
      ': Client Presentation ' + deckId + ' could not complete its generation audit. Inspect the deck table and audit history before retrying. ' +
      String(publishError && publishError.message || publishError));
  }

  return {
    success: true,
    deckId: deckId,
    shareToken: shareToken,
    shareUrl: buildClientDeckUrl_(shareToken),
    deck: fullDeckPayload
  };
}



function generateAiSlideDeckWithGemini_(factPacket, audienceTone, customPrompt) {
  const apiKey = String(
    PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || ''
  ).trim();

  if (!apiKey) {
    throw new Error(
      'Missing GEMINI_API_KEY in Apps Script Project Settings > Script Properties.'
    );
  }

  const prompt = [
    'You are an executive PMO presentation architect creating a client-facing slide deck.',
    'Use ONLY the verified project metrics provided below. Never invent dates, percentages, or permit statuses.',
    `Target Audience & Tone: ${audienceTone}`,
    customPrompt ? `Special Focus Instructions: ${customPrompt}` : '',
    '',
    'Return ONLY valid JSON (no markdown fences) matching this exact schema:',
    '{',
    '  "deckTitle": "Clear client-facing presentation title",',
    '  "subtitle": "Concise subtitle with project & reporting focus",',
    '  "executiveSummary": "2-3 sentence executive synthesis",',
    '  "slides": [',
    '    {',
    '      "slideNumber": 1,',
    '      "layout": "kpi_summary | wbs_progress | permit_status | milestone_tracker | risk_mitigation | next_steps",',
    '      "title": "Action-oriented slide title",',
    '      "headlineTakeaway": "Single key takeaway sentence for the client",',
    '      "metrics": [{"label": "Metric Name", "value": "Metric Value"}],',
    '      "bullets": ["Concise client-ready bullet point 1", "Concise bullet point 2"],',
    '      "speakerNotes": "Talking points for the presenter"',
    '    }',
    '  ]',
    '}',
    '',
    'Create 4 to 7 well-structured slides tailored to the focusScope in the data.',
    'Verified Project Data JSON:',
    JSON.stringify(factPacket)
  ].filter(Boolean).join('\n');

  const url =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' +
    encodeURIComponent(apiKey);

  const maxAttempts = 5;
  let lastError = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        muteHttpExceptions: true,
        payload: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json'
          }
        })
      });

      const code = resp.getResponseCode();
      const responseText = resp.getContentText() || '{}';

      let body = {};
      try {
        body = JSON.parse(responseText);
      } catch (parseError) {
        body = {};
      }

      if (code >= 300) {
        const msg = body.error && body.error.message
          ? body.error.message
          : responseText || ('HTTP ' + code);

        const lowerMsg = String(msg).toLowerCase();

        const retryable =
          [429, 500, 502, 503, 504].includes(code) ||
          /high demand|overloaded|temporarily unavailable|try again later|resource exhausted/.test(lowerMsg);

        lastError = 'HTTP ' + code + ': ' + msg;

        if (retryable && attempt < maxAttempts) {
          Utilities.sleep(2000 * Math.pow(2, attempt - 1));
          continue;
        }

        throw new Error('Gemini API error: ' + msg);
      }

      const rawText =
        (((body.candidates || [])[0] || {}).content || {}).parts?.[0]?.text;

      if (!rawText) {
        throw new Error('Gemini returned an empty response. Please try again.');
      }

      try {
        return JSON.parse(rawText);
      } catch (jsonError) {
        throw new Error('Gemini returned invalid JSON: ' + jsonError.message);
      }

    } catch (err) {
      lastError = err && err.message ? err.message : String(err);

      const lowerError = lastError.toLowerCase();

      const retryable =
        /high demand|overloaded|temporarily unavailable|try again later|resource exhausted|service unavailable|timed out|timeout|network error/.test(lowerError);

      if (retryable && attempt < maxAttempts) {
        Utilities.sleep(2000 * Math.pow(2, attempt - 1));
        continue;
      }

      throw new Error(lastError);
    }
  }

  throw new Error(
    'Gemini could not generate the presentation after ' +
    maxAttempts + ' attempts. Last error: ' + lastError
  );
}


/**
 * Retrieves a published client presentation snapshot by Share_Token.
 */

function sanitizeClientPresentationPayload_(value) {
  if (Array.isArray(value)) return value.map(sanitizeClientPresentationPayload_);
  if (!value || typeof value !== 'object') return value;

  const safe = {};
  Object.keys(value).forEach(function(key) {
    const normalizedKey = String(key).replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (normalizedKey === 'rawmetrics' || normalizedKey === 'speakernotes' || normalizedKey === 'presenternotes') return;
    safe[key] = sanitizeClientPresentationPayload_(value[key]);
  });
  return safe;
}


/**
 * Retrieves a published client presentation snapshot by Share_Token.
 * Public output is sanitized even for decks created before the sanitizer existed.
 */
function apiGetPublishedClientDeckByToken(token) {
  const cleanToken = String(token || '').trim();
  if (!/^[a-f0-9]{32}$/i.test(cleanToken)) return { success: false, error: 'Invalid presentation token.' };

  const publicSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CLIENT_DECKS_SHEET_);
  if (!publicSheet) return { success: false, error: 'Presentation store is unavailable.' };
  assertAncillarySheetHeaders_(publicSheet, CLIENT_DECKS_HEADERS_, CLIENT_DECKS_SHEET_);
  const decks = readSheetObjectsSafe_(CLIENT_DECKS_SHEET_);
  const found = decks.find(function(d) {
    return String(d.Share_Token || '') === cleanToken && String(d.Status || '').trim().toUpperCase() === 'PUBLISHED';
  });
  if (!found) return { success: false, error: 'Presentation not found or link has been archived.' };

  const storedDeck = JSON.parse(found.Deck_JSON || '{}');
  return {
    success: true,
    deck: sanitizeClientPresentationPayload_(storedDeck)
  };
}


function testAuthorizeExternalRequest_() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '';
  Logger.log('GEMINI_API_KEY present: ' + Boolean(key));
  UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models', {
    muteHttpExceptions: true
  });
}



function apiGetUsersList() {
  const ctx = assertPermission_('Users_Admin', 'view', null);
  ensureHybridAuthTables_();
  const passwordUserIds = new Set((getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(r => isTruthySheetFlag_(r.Is_Active)).map(r => String(r.User_ID)));
  const assignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
  const assignedByUser = {};
  assignmentRows.forEach(function (a) {
    if (!isProjectAssignmentActive_(a) || !a.Project_ID) return;
    const key = String(a.User_ID || '').trim();
    if (!key) return;
    if (!assignedByUser[key]) assignedByUser[key] = [];
    const pid = String(a.Project_ID).trim();
    if (assignedByUser[key].indexOf(pid) === -1) assignedByUser[key].push(pid);
  });
  const users = getTableRecords_(DB_CONFIG.TABS.USERS).map(u => ({
    User_ID: u.User_ID || '', Email: u.Email || '', Full_Name: u.Full_Name || '',
    Role_Name: u.Role_Name || '', Position: u.Position || '',
    Department: u.Department || '', Department_Or_Team: u.Department_Or_Team || '',
    Assigned_Project_IDs: assignedByUser[String(u.User_ID || '').trim()] || [], Has_Password_Login: passwordUserIds.has(String(u.User_ID)),
    Is_Active: u.Is_Active, Created_At: u.Created_At || '', Updated_At: u.Updated_At || ''
  }));
  return { success: true, users: users, actor: ctx.user.email };
}

/**
 * Filters workscope/project rows for non-admin users when no separate
 * assignment table exists.
 *
 * @param {Array<Object>} rows - Workscope/project records.
 * @param {Object} ctx - User context from getCurrentUserContext_().
 * @param {Object} [opts]
 * @param {boolean} [opts.allowAllAuthenticatedRead=false] - True for Option 1; false for Option 2.
 * @param {Array<string>} [opts.matchFields] - Columns to check against user email/name for Option 2.
 */

function resolveWorkscopeRowsForUser_(rows, ctx, opts) {
  const list = Array.isArray(rows) ? rows : [];
  const options = Object.assign({
    allowAllAuthenticatedRead: false,
    matchFields: ['Email', 'Owner_Email', 'Assigned_Email', 'Owner', 'Lead', 'Assigned_To']
  }, opts || {});

  if (!ctx || !ctx.authenticated) return [];

  const roleUpper = String(ctx.role || '').toUpperCase();
  const isAdmin = roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR' || Boolean(ctx.isAdmin);
  if (isAdmin || ctx.isGlobalViewer || options.allowAllAuthenticatedRead) {
    return list;
  }

  const email = String(ctx.email || '').trim().toLowerCase();
  const fullName = String((ctx.user && ctx.user.fullName) || ctx.fullName || '').trim().toLowerCase();

  return list.filter(function (row) {
    if (!row) return false;
    return options.matchFields.some(function (field) {
      const val = String(row[field] || '').trim().toLowerCase();
      if (!val) return false;
      return (email && val.indexOf(email) !== -1) || (fullName && val === fullName);
    });
  });
}

// ============================================================================
// DATABASE TRANSFER + PROJECT REPORT EXPORT SUPPORT
// ============================================================================

function assertDatabaseTransferAdmin_() {
  var ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated || !ctx.isAdmin) throw new Error('Database import/export is restricted to Administrators.');
  return ctx;
}

/**
 * Explicit, Administrator-only schema-v6 to schema-v7 migration.
 * A full spreadsheet copy is verified before any header or tab mutation.
 */
function apiMigrateDatabaseSchemaV7(confirmationText) {
  var ctx = assertDatabaseTransferAdmin_();
  if (String(confirmationText || '').trim() !== 'MIGRATE SCHEMA V7') {
    throw new Error('Confirmation text must be exactly MIGRATE SCHEMA V7. No data was changed.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var backup = null;
  var operationId = 'SCHEMA-V7-' + Utilities.getUuid();
  var journalKey = 'PMS_SCHEMA_V7_MIGRATION';
  var stage = 'PREFLIGHT';
  var ss = null;
  try {
    ss = getMasterSpreadsheet_();
    var plans = [
      { name: resolvePhase18TabName_(), headers: PHASE18_HEADERS_, legacyName: 'Scope_Type', kind: 'ESCALATIONS' },
      { name: resolvePhase19TabName_(), headers: PHASE19_HEADERS_, legacyName: 'Request_Key', kind: 'SNAPSHOTS' },
      { name: resolvePhase18LinksTabName_(), headers: PHASE18_LINK_HEADERS_, kind: 'LINKS' }
    ];
    var needsMigration = [];
    plans.forEach(function(plan) {
      var sheet = ss.getSheetByName(plan.name);
      if (!sheet || sheet.getLastRow() === 0) {
        needsMigration.push({ plan: plan, sheet: sheet, action: 'CREATE' });
        return;
      }
      var lastCol = sheet.getLastColumn();
      var actual = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h || '').trim(); });
      if (JSON.stringify(actual) === JSON.stringify(plan.headers)) {
        return;
      }
      var legacy = plan.legacyName ? plan.headers.slice(0, plan.headers.length - 1) : null;
      if (legacy && JSON.stringify(actual) === JSON.stringify(legacy)) {
        needsMigration.push({ plan: plan, sheet: sheet, action: 'APPEND_HEADER', legacyHeaders: legacy });
        return;
      }
      throw new Error('Schema migration preflight failed for ' + plan.name + ': unexpected ordered headers. No data was changed.');
    });
    if (!needsMigration.length) {
      return { success: true, status: 'ALREADY_CURRENT', schemaVersion: 7, operationId: operationId, migratedTabs: [] };
    }

    stage = 'BACKUP';
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyyMMdd_HHmmss');
    backup = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_SCHEMA_V7_BACKUP_' + stamp);
    var verifiedBackup = DriveApp.getFileById(backup.getId());
    if (!verifiedBackup || String(verifiedBackup.getId()) !== String(backup.getId())) {
      throw new Error('Schema-v7 migration backup could not be verified through Drive. No migration was applied.');
    }
    var journal = {
      operationId: operationId,
      status: 'IN_PROGRESS',
      backupId: backup.getId(),
      backupUrl: backup.getUrl(),
      startedAt: new Date().toISOString(),
      plannedTabs: needsMigration.map(function(item) { return item.plan.name; }),
      completedTabs: []
    };
    PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    writeAuditLog_(ctx, 'DATABASE_SCHEMA_V7_MIGRATION_STARTED', 'Database', operationId, null,
      { Operation_ID: operationId, Backup_ID: backup.getId(), Planned_Tabs: journal.plannedTabs, Schema_Version: 7 },
      'Started explicit backup-first schema-v7 migration.');

    stage = 'SCHEMA_MUTATION';
    needsMigration.forEach(function(item) {
      var plan = item.plan;
      var sheet = item.sheet;
      if (item.action === 'CREATE') {
        if (!sheet) sheet = ss.insertSheet(plan.name);
        sheet.getRange(1, 1, 1, plan.headers.length).setValues([plan.headers]);
      } else {
        var legacyCount = item.legacyHeaders.length;
        sheet.insertColumnAfter(legacyCount);
        sheet.getRange(1, legacyCount + 1).setValue(plan.legacyName);
        if (plan.kind === 'ESCALATIONS' && sheet.getLastRow() >= 2) {
          var projectCol = item.legacyHeaders.indexOf('Project_ID') + 1;
          var projectValues = sheet.getRange(2, projectCol, sheet.getLastRow() - 1, 1).getValues();
          var scopeValues = projectValues.map(function(row) {
            var projectId = String(row[0] || '').trim();
            if (!projectId || projectId === 'PORTFOLIO') {
              row[0] = '';
              return ['PORTFOLIO'];
            }
            return ['PROJECT'];
          });
          sheet.getRange(2, projectCol, projectValues.length, 1).setValues(projectValues);
          sheet.getRange(2, legacyCount + 1, scopeValues.length, 1).setValues(scopeValues);
        }
      }
      assertAncillarySheetHeaders_(sheet, plan.headers, plan.name);
      journal.completedTabs.push(plan.name);
      journal.updatedAt = new Date().toISOString();
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    });

    stage = 'AUDIT_COMPLETION';
    journal.status = 'COMPLETE';
    journal.completedAt = new Date().toISOString();
    PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    writeAuditLog_(ctx, 'DATABASE_SCHEMA_V7_MIGRATION_COMPLETED', 'Database', operationId, null,
      { Operation_ID: operationId, Backup_ID: backup.getId(), Migrated_Tabs: journal.completedTabs, Schema_Version: 7 },
      'Completed explicit backup-first schema-v7 migration.');
    return {
      success: true,
      status: 'MIGRATED',
      schemaVersion: 7,
      operationId: operationId,
      backupId: backup.getId(),
      backupUrl: backup.getUrl(),
      migratedTabs: journal.completedTabs.slice()
    };
  } catch (e) {
    var failure = {
      operationId: operationId,
      status: (stage === 'SCHEMA_MUTATION' || stage === 'AUDIT_COMPLETION') ? 'PARTIAL_UNKNOWN' : 'NOT_APPLIED',
      stage: stage,
      backupId: backup ? backup.getId() : '',
      error: String(e && e.message || e),
      updatedAt: new Date().toISOString()
    };
    try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(failure)); } catch (journalError) {}
    try {
      if (backup) writeAuditLog_(ctx, 'DATABASE_SCHEMA_V7_MIGRATION_PARTIAL_FAILURE', 'Database', operationId, null,
        { Operation_ID: operationId, Backup_ID: backup.getId(), Stage: stage, Outcome: 'PARTIAL_UNKNOWN', Error: failure.error },
        'Schema-v7 migration stopped with an uncertain outcome. Inspect the journal and backup before retrying.');
    } catch (auditError) {}
    throw new Error(((stage === 'SCHEMA_MUTATION' || stage === 'AUDIT_COMPLETION') ? 'SCHEMA_V7_MIGRATION_PARTIAL_UNKNOWN' : 'SCHEMA_V7_MIGRATION_NOT_APPLIED') +
      ': ' + failure.error + (backup ? ' Backup_ID=' + backup.getId() + '. Inspect the operation journal and backup before retrying.' : ' No schema mutation was started.'));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Destructively resets operational project data while preserving identity,
 * authentication, permissions, system configuration, and audit history.
 * A complete spreadsheet copy is created before any row is cleared.
 */

// WP-SI02 approved D01-D16 source remediation pass 01; see WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md.
/**
 * Append a compact lifecycle event without adding a database tab or mixing
 * operational reset events into the retained authentication login audit trail.
 */
function appendDatabaseLifecycleHistory_(event) {
  var props = PropertiesService.getScriptProperties();
  var key = 'PMS_DATABASE_LIFECYCLE_HISTORY';
  var current = [];
  try {
    var raw = props.getProperty(key);
    current = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(current)) current = [];
  } catch (error) {
    throw new Error('Database lifecycle history is unreadable; refusing to overwrite existing history.');
  }
  var allowedKeys = [
    'operationId','operation','outcome','completedAt','backupId','sourceId',
    'backupVerification','tabCount','dataRowCount','restoredTabCount','headerCount','readBackVerifiedTabCount','readBackVerifiedRowCount',
    'persistenceStage','attemptedTab','completedTabCount','rolePermissionRows',
    'retainedLoginAuditRows','revokedSessions','rowsCleared','issueCount','duplicateKeyCount','blankKeyCount','error'
  ];
  var safeEvent = {};
  try {
    var actorEmail = typeof getSafeActiveUserEmail_ === 'function' ? getSafeActiveUserEmail_() : '';
    if (actorEmail) safeEvent.actorEmail = String(actorEmail).slice(0, 240);
  } catch (actorError) {}
  allowedKeys.push('actorEmail');
  allowedKeys.forEach(function(field) {
    if (!Object.prototype.hasOwnProperty.call(event || {}, field)) return;
    var value = event[field];
    if (typeof value === 'string') safeEvent[field] = value.slice(0, 240);
    else if (typeof value === 'number' || typeof value === 'boolean') safeEvent[field] = value;
  });
  current.push(safeEvent);
  current = current.slice(-15);
  props.setProperty(key, JSON.stringify(current));
  return current.length;
}

/** Administrator-only read endpoint for compact lifecycle history stored in Script Properties. */
function apiGetDatabaseLifecycleHistory() {
  assertDatabaseTransferAdmin_();
  var raw = PropertiesService.getScriptProperties().getProperty('PMS_DATABASE_LIFECYCLE_HISTORY');
  var entries = [];
  if (raw) {
    try {
      entries = JSON.parse(raw);
      if (!Array.isArray(entries)) throw new Error('History payload is not an array.');
    } catch (error) {
      return { success:false, entries:[], error:'Database lifecycle history is unreadable. Inspect Script Properties; do not overwrite it.' };
    }
  }
  return { success:true, entries:entries.slice(-15).reverse() };
}

/** Builds the exact approved role/module permission baseline in schema order. */
function buildStartFreshRolePermissionRows_(headers) {
  var requiredHeaders = ['Permission_ID','Role_Name','Module_Name','Can_View','Can_Create','Can_Edit','Can_Delete','Can_Approve','Can_Import','Can_Export'];
  if (!Array.isArray(headers) || JSON.stringify(headers) !== JSON.stringify(requiredHeaders)) {
    throw new Error('Role_Permissions headers do not match the canonical schema-v8 contract.');
  }
  if (typeof REQUIRED_SYSTEM_ROLES === 'undefined' || typeof SYSTEM_MODULES === 'undefined' ||
      typeof getRolePermissionCeiling_ !== 'function') {
    throw new Error('The approved role permission policy is unavailable.');
  }
  var rows = [];
  var seen = {};
  REQUIRED_SYSTEM_ROLES.forEach(function(role) {
    SYSTEM_MODULES.forEach(function(moduleName) {
      var key = String(role) + '|' + String(moduleName);
      if (seen[key]) throw new Error('Duplicate role/module permission baseline entry: ' + key);
      seen[key] = true;
      var permission = moduleName === 'Client_Presentation_Export'
        ? { view:false, create:false, edit:false, delete:false, approve:false, import:false, export:false }
        : getRolePermissionCeiling_(role, moduleName);
      rows.push([
        'PRM-' + String(rows.length + 1).padStart(4, '0'),
        role, moduleName,
        Boolean(permission.view), Boolean(permission.create), Boolean(permission.edit),
        Boolean(permission.delete), Boolean(permission.approve), Boolean(permission.import),
        Boolean(permission.export)
      ]);
    });
  });
  if (rows.length !== REQUIRED_SYSTEM_ROLES.length * SYSTEM_MODULES.length) {
    throw new Error('Role permission baseline row count is inconsistent.');
  }
  return rows;
}

/** Clears data rows while retaining header and existing formula cells. */
function clearDatabaseDataRowsPreservingFormulas_(sheet) {
  var lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return 0;
  var count = lastRow - 1;
  var range = sheet.getRange(2, 1, count, lastCol);
  var formulas = range.getFormulas();
  range.clearContent();
  var hasFormula = formulas.some(function(row) { return row.some(function(formula) { return Boolean(formula); }); });
  if (hasFormula) range.setFormulas(formulas);
  return count;
}

/** Snapshot security identifiers only; never copy credential hashes into journals/history. */
function captureStartFreshSecuritySnapshot_() {
  var users = getTableRecords_('Users') || [];
  var credentials = getTableRecords_('Auth_Credentials') || [];
  var sessions = getTableRecords_('Auth_Sessions') || [];
  var audit = getTableRecords_('Audit_Logs') || [];
  return {
    userIds:users.map(function(row) { return String(row.User_ID || ''); }).sort(),
    credentialIds:credentials.map(function(row) { return String(row.Credential_ID || ''); }).sort(),
    sessionIds:sessions.map(function(row) { return String(row.Session_ID || ''); }).sort(),
    loginAuditCount:audit.filter(function(row) {
      return String(row.Module_Name || '').trim() === 'Authentication' &&
        String(row.Action || '').trim().toUpperCase() === 'LOGIN';
    }).length
  };
}

/** Verify cleared rows in bounded reads; formula cells are retained as structure. */
function verifyDatabaseSheetHasNoDataRows_(sheet) {
  var lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return true;
  for (var startRow = 2; startRow <= lastRow; startRow += 500) {
    var count = Math.min(500, lastRow - startRow + 1);
    var range = sheet.getRange(startRow, 1, count, lastCol);
    var values = range.getValues(), formulas = range.getFormulas();
    for (var r = 0; r < values.length; r++) {
      for (var c = 0; c < values[r].length; c++) {
        if (!formulas[r][c] && values[r][c] !== '' && values[r][c] !== null) {
          throw new Error('Operational data remains after reset in ' + sheet.getName() + ' at row ' + (startRow + r) + ', column ' + (c + 1) + '.');
        }
      }
    }
  }
  return true;
}

/** Post-reset read-back verification for schema, preserved identities and policy matrix. */
function verifyStartFreshPostconditions_(ss, plan, securitySnapshot, expectedPermissionRows) {
  var schemaReport = validatePMSDatabaseSchema_(ss);
  if (!schemaReport || schemaReport.valid !== true) {
    throw new Error('Post-reset schema verification failed: ' + JSON.stringify({
      missingTabs:schemaReport && schemaReport.missingTabs,
      headerMismatches:schemaReport && schemaReport.headerMismatches,
      duplicateHeaders:schemaReport && schemaReport.duplicateHeaders,
      blankHeaders:schemaReport && schemaReport.blankHeaders
    }));
  }
  var currentUsers = (getTableRecords_('Users') || []).map(function(row) { return String(row.User_ID || ''); }).sort();
  var currentCredentials = (getTableRecords_('Auth_Credentials') || []).map(function(row) { return String(row.Credential_ID || ''); }).sort();
  if (JSON.stringify(currentUsers) !== JSON.stringify(securitySnapshot.userIds) ||
      JSON.stringify(currentCredentials) !== JSON.stringify(securitySnapshot.credentialIds)) {
    throw new Error('Preserved user identities or authentication credentials failed read-back verification.');
  }
  var sessions = getTableRecords_('Auth_Sessions') || [];
  var currentSessionIds = sessions.map(function(row) { return String(row.Session_ID || ''); }).sort();
  if (JSON.stringify(currentSessionIds) !== JSON.stringify(securitySnapshot.sessionIds) ||
      sessions.some(function(row) { return !String(row.Revoked_At || '').trim(); })) {
    throw new Error('Authentication session preservation/revocation verification failed.');
  }
  var audit = getTableRecords_('Audit_Logs') || [];
  if (audit.length !== securitySnapshot.loginAuditCount || audit.some(function(row) {
    return String(row.Module_Name || '').trim() !== 'Authentication' ||
      String(row.Action || '').trim().toUpperCase() !== 'LOGIN';
  })) {
    throw new Error('Authentication login audit preservation verification failed.');
  }
  invalidateTableCache_('Role_Permissions');
  var permissions = getTableRecords_('Role_Permissions') || [];
  if (permissions.length !== expectedPermissionRows.length) {
    throw new Error('Role_Permissions read-back row count does not match the approved baseline.');
  }
  var expectedByKey = {};
  expectedPermissionRows.forEach(function(row) { expectedByKey[row[1] + '|' + row[2]] = row; });
  var seen = {};
  var fields = ['Can_View','Can_Create','Can_Edit','Can_Delete','Can_Approve','Can_Import','Can_Export'];
  permissions.forEach(function(record) {
    var key = String(record.Role_Name || '') + '|' + String(record.Module_Name || '');
    var expected = expectedByKey[key];
    if (!expected || seen[key]) throw new Error('Role_Permissions contains an unexpected or duplicate role/module row: ' + key);
    seen[key] = true;
    fields.forEach(function(field, index) {
      if (isTruthySheetFlag_(record[field]) !== Boolean(expected[index + 3])) {
        throw new Error('Role_Permissions policy read-back mismatch for ' + key + ' / ' + field + '.');
      }
    });
  });
  plan.forEach(function(item) {
    if (['Users','Auth_Credentials','Auth_Sessions','Audit_Logs','Role_Permissions'].indexOf(item.name) !== -1) return;
    verifyDatabaseSheetHasNoDataRows_(item.sheet);
  });
  return {
    schemaVersion:schemaReport.schemaVersion, schemaValid:true,
    usersPreserved:currentUsers.length, credentialsPreserved:currentCredentials.length,
    sessionsPreserved:sessions.length, sessionsRevoked:sessions.length,
    loginAuditRowsPreserved:audit.length, rolePermissionRowsVerified:permissions.length,
    operationalTabsVerifiedEmpty:plan.filter(function(item) {
      return ['Users','Auth_Credentials','Auth_Sessions','Audit_Logs','Role_Permissions'].indexOf(item.name) === -1;
    }).length
  };
}

/**
 * Start Fresh preserves account identities and password credentials, retains
 * authentication login history, revokes all existing sessions, and rebuilds
 * the canonical permission matrix. Every other classified database data row
 * is cleared; headers and sheet structures remain intact.
 */
var PMS_DATABASE_START_FRESH_ENABLED_ = true;

function apiStartFreshDatabase(confirmationText) {
  var ctx = assertDatabaseTransferAdmin_();
  if (PMS_DATABASE_START_FRESH_ENABLED_ !== true) {
    var blockedOperationId = 'SF-' + Utilities.getUuid();
    var blockedHistoryWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:blockedOperationId, operation:'START_FRESH', outcome:'BLOCKED',
        completedAt:new Date().toISOString(), persistenceStage:'SAFETY_GATE',
        error:'Start Fresh remains disabled pending final live-database acceptance; no database changes were made.'
      });
    } catch (historyError) { blockedHistoryWarning = ' Lifecycle history could not be updated.'; }
    throw new Error('START_FRESH_DISABLED_PENDING_FINAL_LIVE_ACCEPTANCE. No data was changed.' + blockedHistoryWarning);
  }
  if (String(confirmationText || '').trim() !== 'START FRESH') {
    throw new Error('Confirmation text must be exactly START FRESH. No data was changed.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var operationId = '', backupId = '', journal = null;
  try {
    var ss = getMasterSpreadsheet_();
    var schema = getPMSDatabaseSchema_();
    if (!schema || schema.version !== 8 || !Array.isArray(schema.tabs) || schema.tabs.length !== 30) {
      throw new Error('Canonical schema-v8 manifest is unavailable or incomplete. No reset was applied.');
    }
    var optionalTabs = PMS_DATABASE_SCHEMA_OPTIONAL_TABS_ || [];
    var schemaNames = schema.tabs.map(function(tab) { return tab.name; });
    var workbookOnlyTabs = ['Roles', 'Import_Export_History'];
    var allowedNames = schemaNames.concat(workbookOnlyTabs);
    var actualNames = ss.getSheets().map(function(sheet) { return sheet.getName(); });
    var unknownTabs = actualNames.filter(function(name) { return allowedNames.indexOf(name) === -1; });
    if (unknownTabs.length) {
      throw new Error('Unclassified workbook tabs prevent a safe Start Fresh: ' + unknownTabs.join(', ') + '. Classify them before resetting. No data was changed.');
    }

    var plan = [], missingOptional = [];
    schema.tabs.forEach(function(tab) {
      var sheet = ss.getSheetByName(tab.name);
      if (!sheet) {
        if (optionalTabs.indexOf(tab.name) !== -1) {
          missingOptional.push(tab.name);
          return;
        }
        throw new Error('Required schema-v8 database tab is missing: ' + tab.name + '. Run Cutover audit and approved repair first. No reset was applied.');
      }
      var expected = tab.headers;
      var lastCol = sheet.getLastColumn();
      if (!Array.isArray(expected) || !expected.length || sheet.getLastRow() < 1 || lastCol !== expected.length) {
        throw new Error('Schema-v8 header shape mismatch in ' + tab.name + '. Run Cutover and approved repair first. No reset was applied.');
      }
      var actual = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function(value) { return String(value || '').trim(); });
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error('Schema-v8 ordered headers mismatch in ' + tab.name + '. Run Cutover and approved repair first. No reset was applied.');
      }
      plan.push({ name:tab.name, sheet:sheet, headers:expected.slice() });
    });

    workbookOnlyTabs.forEach(function(name) {
      var sheet = ss.getSheetByName(name);
      if (!sheet) return;
      var lastCol = sheet.getLastColumn();
      if (sheet.getLastRow() < 1 || lastCol < 1) {
        throw new Error('Workbook-only tab ' + name + ' has no usable header row. No reset was applied.');
      }
      var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function(value) { return String(value || '').trim(); });
      if (!headers.some(Boolean) || headers.some(function(value) { return !value; }) ||
          new Set(headers).size !== headers.length) {
        throw new Error('Workbook-only tab ' + name + ' has blank or duplicate headers. No reset was applied.');
      }
      plan.push({ name:name, sheet:sheet, headers:headers });
    });

    var requiredSecurityTabs = ['Users','Auth_Credentials','Auth_Sessions','Role_Permissions','Audit_Logs'];
    requiredSecurityTabs.forEach(function(name) {
      if (!ss.getSheetByName(name)) throw new Error('Required security/login tab is missing: ' + name + '. No reset was applied.');
    });
    var permissionSheet = ss.getSheetByName('Role_Permissions');
    var permissionHeaders = plan.find(function(item) { return item.name === 'Role_Permissions'; }).headers;
    var permissionRows = buildStartFreshRolePermissionRows_(permissionHeaders);
    var securitySnapshot = captureStartFreshSecuritySnapshot_();

    // Backup is created and structurally verified before the first destination mutation.
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var backup = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_START_FRESH_BACKUP_' + stamp);
    backupId = backup.getId();
    try {
      var backupCheck = verifyDatabaseBackupCopy_(ss, backupId);
      if (!backupCheck || backupCheck.verified !== true) throw new Error('Structural backup verifier did not confirm the copy.');
    } catch (backupError) {
      throw new Error('START_FRESH_BACKUP_NOT_VERIFIED_NO_DATA_CHANGED: Backup copy ' + backupId +
        ' was created but not structurally verified. Do not retry without reconciling this copy. ' +
        String(backupError && backupError.message || backupError));
    }

    operationId = 'SF-' + Utilities.getUuid();
    var journalKey = 'PMS_START_FRESH_OPERATION';
    journal = {
      operationId:operationId, status:'IN_PROGRESS', backupId:backupId,
      backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS',
      startedAt:new Date().toISOString(),
      plannedTabs:plan.map(function(item) { return item.name; }),
      clearedTabs:[], retainedLoginAuditRows:0, revokedSessions:0,
      rolePermissionRows:permissionRows.length
    };
    try {
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    } catch (journalStartError) {
      throw new Error('START_FRESH_JOURNAL_NOT_STARTED_NO_CHANGE: Backup ' + backupId + ' is structurally verified, but the operation journal could not be started. No database data was changed. Inspect the backup before retrying.');
    }

    var cleared = [], totalRows = 0;
    try {
      plan.forEach(function(item) {
        var name = item.name, sheet = item.sheet;
        if (name === 'Users' || name === 'Auth_Credentials') {
          cleared.push({ tab:name, rows:0, action:'PRESERVED_SECURITY_IDENTITY_DATA' });
        } else if (name === 'Auth_Sessions') {
          var lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
          var headers = item.headers, revokedIndex = headers.indexOf('Revoked_At');
          if (revokedIndex < 0) throw new Error('Auth_Sessions.Revoked_At header is missing.');
          var sessionCount = Math.max(0, lastRow - 1), revoked = 0;
          if (sessionCount) {
            var values = sheet.getRange(2, 1, sessionCount, lastCol).getValues();
            var now = getNowTimestamp_();
            values.forEach(function(row) {
              if (!row[revokedIndex]) { row[revokedIndex] = now; revoked++; }
            });
            sheet.getRange(2, 1, sessionCount, lastCol).setValues(values);
          }
          journal.revokedSessions = revoked;
          cleared.push({ tab:name, rows:0, action:'PRESERVED_SESSION_HISTORY_AND_REVOKED_ACTIVE_SESSIONS', sessionsRevoked:revoked });
        } else if (name === 'Audit_Logs') {
          var auditLastRow = sheet.getLastRow(), auditLastCol = sheet.getLastColumn();
          var auditHeaders = item.headers;
          var moduleIndex = auditHeaders.indexOf('Module_Name'), actionIndex = auditHeaders.indexOf('Action');
          if (moduleIndex < 0 || actionIndex < 0) throw new Error('Audit_Logs authentication classification headers are missing.');
          var auditData = auditLastRow > 1 ? sheet.getRange(2, 1, auditLastRow - 1, auditLastCol).getValues() : [];
          var loginRows = auditData.filter(function(row) {
            return String(row[moduleIndex] || '').trim() === 'Authentication' &&
              String(row[actionIndex] || '').trim().toUpperCase() === 'LOGIN';
          });
          if (auditLastRow > 1) sheet.getRange(2, 1, auditLastRow - 1, auditLastCol).clearContent();
          if (loginRows.length) sheet.getRange(2, 1, loginRows.length, auditLastCol).setValues(loginRows);
          journal.retainedLoginAuditRows = loginRows.length;
          var removed = auditData.length - loginRows.length;
          totalRows += removed;
          cleared.push({ tab:name, rows:removed, action:'RETAINED_AUTHENTICATION_LOGIN_AUDIT_ONLY', retainedRows:loginRows.length });
        } else if (name === 'Role_Permissions') {
          var oldPermissionRows = Math.max(0, sheet.getLastRow() - 1);
          if (oldPermissionRows) sheet.getRange(2, 1, oldPermissionRows, sheet.getLastColumn()).clearContent();
          if (permissionRows.length) sheet.getRange(2, 1, permissionRows.length, permissionHeaders.length).setValues(permissionRows);
          invalidateTableCache_(name);
          totalRows += oldPermissionRows;
          cleared.push({ tab:name, rows:oldPermissionRows, action:'REBUILT_APPROVED_ROLE_PERMISSION_BASELINE', baselineRows:permissionRows.length });
        } else {
          var removedRows = clearDatabaseDataRowsPreservingFormulas_(sheet);
          totalRows += removedRows;
          cleared.push({ tab:name, rows:removedRows, action:'CLEARED_OPERATIONAL_DATA_PRESERVED_HEADERS' });
        }
        journal.clearedTabs = cleared.slice();
        journal.updatedAt = new Date().toISOString();
        PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
        if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(name);
      });
    } catch (clearError) {
      journal.status = 'PARTIAL_UNKNOWN';
      journal.updatedAt = new Date().toISOString();
      journal.error = String(clearError && clearError.message || clearError);
      journal.clearedTabs = cleared.slice();
      try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal)); } catch (journalError) {}
      throw new Error('START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY: Operation ' + operationId +
        ' may have partially reset the database. Backup ' + backupId + '. Completed steps: ' +
        cleared.map(function(item) { return item.tab + ':' + item.action; }).join(', ') +
        '. Inspect the journal and restore/reconcile from the backup before any retry. ' + journal.error);
    }

    var postconditions;
    try {
      postconditions = verifyStartFreshPostconditions_(ss, plan, securitySnapshot, permissionRows);
      journal.postconditions = postconditions;
      journal.status = 'POSTCONDITIONS_VERIFIED';
      journal.updatedAt = new Date().toISOString();
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    } catch (verificationError) {
      journal.status = 'POSTCONDITION_FAILED';
      journal.error = String(verificationError && verificationError.message || verificationError);
      journal.updatedAt = new Date().toISOString();
      try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal)); } catch (journalError) {}
      throw new Error('START_FRESH_POSTCONDITION_FAILED_DO_NOT_RETRY: Reset writes completed but independent read-back verification failed. Backup ' +
        backupId + '. Inspect the journal and reconcile/restore before any retry. ' + journal.error);
    }

    var historyCount;
    try {
      historyCount = appendDatabaseLifecycleHistory_({
        operationId:operationId, operation:'START_FRESH', outcome:'COMPLETED',
        completedAt:new Date().toISOString(), backupId:backupId,
        backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS',
        rowsCleared:totalRows, retainedLoginAuditRows:journal.retainedLoginAuditRows,
        revokedSessions:journal.revokedSessions, rolePermissionRows:permissionRows.length
      });
    } catch (historyError) {
      journal.status = 'COMPLETED_HISTORY_FAILED';
      journal.error = String(historyError && historyError.message || historyError);
      journal.updatedAt = new Date().toISOString();
      try { PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal)); } catch (journalError2) {}
      throw new Error('START_FRESH_COMPLETED_HISTORY_FAILED_DO_NOT_RETRY: Database reset completed and backup ' +
        backupId + ' exists, but lifecycle history could not be updated. Inspect the operation journal; do not repeat Start Fresh.');
    }

    journal.status = 'COMPLETED';
    journal.completedAt = new Date().toISOString();
    journal.historyEntries = historyCount;
    try {
      PropertiesService.getScriptProperties().setProperty(journalKey, JSON.stringify(journal));
    } catch (journalError) {
      throw new Error('START_FRESH_COMPLETED_JOURNAL_FAILED_DO_NOT_RETRY: Reset and postconditions completed; lifecycle history was saved, but the operation journal finalization failed. Backup ' +
        backupId + '. Inspect lifecycle history; do not repeat Start Fresh.');
    }

    return {
      success:true, operationId:operationId,
      backupName:backup.getName(), backupId:backupId, backupUrl:backup.getUrl(),
      backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS',
      clearedTabs:cleared, optionalTabsNotPresent:missingOptional,
      rowsCleared:totalRows, retainedLoginAuditRows:journal.retainedLoginAuditRows,
      revokedSessions:journal.revokedSessions, rolePermissionRows:permissionRows.length,
      preserved:['Users','Auth_Credentials','Auth_Sessions (session history retained; active sessions revoked)','Audit_Logs (Authentication/LOGIN events only)'],
      rolePermissionsRebuilt:true, postconditions:postconditions, historyEntries:historyCount
    };
  } catch (startFreshError) {
    var startFreshErrorMessage = String(startFreshError && startFreshError.message || startFreshError || 'Unknown Start Fresh failure');
    var startFreshOutcome = /START_FRESH_PARTIAL_FAILURE_DO_NOT_RETRY/.test(startFreshErrorMessage) ? 'UNCERTAIN' :
      (/START_FRESH_POSTCONDITION_FAILED_DO_NOT_RETRY/.test(startFreshErrorMessage) ? 'POSTCONDITION_FAILED' :
      (/START_FRESH_COMPLETED_HISTORY_FAILED_DO_NOT_RETRY/.test(startFreshErrorMessage) ? 'COMPLETED_HISTORY_FAILED' :
      (/START_FRESH_COMPLETED_JOURNAL_FAILED_DO_NOT_RETRY/.test(startFreshErrorMessage) ? 'COMPLETED_JOURNAL_FAILED' : 'FAILED')));
    var startFreshHistoryWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:operationId || ('SF-' + Utilities.getUuid()),
        operation:'START_FRESH', outcome:startFreshOutcome,
        completedAt:new Date().toISOString(), backupId:backupId || '',
        persistenceStage:journal && journal.status || 'PREFLIGHT',
        error:startFreshErrorMessage
      });
    } catch (startFreshHistoryError) {
      startFreshHistoryWarning = ' Lifecycle history could not be updated; inspect the independent Start Fresh journal and backup before any retry.';
    }
    throw new Error(startFreshErrorMessage + startFreshHistoryWarning);
  } finally {
    lock.releaseLock();
  }
}


function verifyDatabaseBackupCopy_(sourceSpreadsheet, backupSpreadsheetId) {
  // Structural verification avoids loading the full workbook's cell values into memory.
  var backupSpreadsheet = SpreadsheetApp.openById(backupSpreadsheetId);
  var sourceSheets = sourceSpreadsheet.getSheets();
  var backupSheets = backupSpreadsheet.getSheets();
  if (sourceSheets.length !== backupSheets.length) throw new Error('Backup verification failed: sheet count differs from source.');
  var manifestTabs = [], totalRows = 0;
  sourceSheets.forEach(function(sourceSheet, index) {
    var backupSheet = backupSheets[index];
    var sourceName = sourceSheet.getName(), backupName = backupSheet.getName();
    if (sourceName !== backupName) throw new Error('Backup verification failed: sheet order/name mismatch at index ' + (index + 1) + '.');
    var sourceRows = sourceSheet.getLastRow(), sourceCols = sourceSheet.getLastColumn();
    if (sourceRows !== backupSheet.getLastRow() || sourceCols !== backupSheet.getLastColumn()) {
      throw new Error('Backup verification failed: row/column dimensions differ for ' + sourceName + '.');
    }
    if (sourceRows > 0 && sourceCols > 0) {
      var sourceHeaders = sourceSheet.getRange(1, 1, 1, sourceCols).getDisplayValues()[0];
      var backupHeaders = backupSheet.getRange(1, 1, 1, sourceCols).getDisplayValues()[0];
      if (JSON.stringify(sourceHeaders) !== JSON.stringify(backupHeaders)) {
        throw new Error('Backup verification failed: header row differs for ' + sourceName + '.');
      }
    }
    totalRows += Math.max(0, sourceRows - 1);
    manifestTabs.push({ name: sourceName, lastRow: sourceRows, lastColumn: sourceCols });
  });
  return {
    verified: true, verification: 'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS',
    schemaVersion: getPMSDatabaseSchema_().version,
    tabCount: manifestTabs.length, dataRowCount: totalRows, tabs: manifestTabs
  };
}

function apiCreateDatabaseBackupCopy() {
  var ctx = assertDatabaseTransferAdmin_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sourceSpreadsheet = getMasterSpreadsheet_();
    var source = DriveApp.getFileById(getMasterSpreadsheetId_());
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var copy = source.makeCopy('PMO_DATABASE_BACKUP_' + stamp);
    var copyId = copy && copy.getId ? copy.getId() : '';
    if (!copyId) throw new Error('Drive did not return a database backup file ID.');
    var manifest;
    try {
      manifest = verifyDatabaseBackupCopy_(sourceSpreadsheet, copyId);
    } catch (verificationError) {
      // The Drive copy already exists. Preserve its identifier and location so
      // an Administrator can inspect/reconcile it instead of blindly retrying.
      var verificationMessage = String(verificationError && verificationError.message || verificationError || 'Unknown verification failure');
      var backupUrl = '';
      var backupName = '';
      try { backupUrl = copy.getUrl ? String(copy.getUrl() || '') : ''; } catch (urlError) {}
      try { backupName = copy.getName ? String(copy.getName() || '') : ''; } catch (nameError) {}
      var auditWarning = '';
      if (typeof writeAuditLog_ === 'function') {
        try {
          writeAuditLog_(ctx, 'DATABASE_BACKUP_VERIFICATION_FAILED', 'Database', copyId, null,
            { backupId: copyId, verificationStatus: 'FAILED', error: verificationMessage },
            'A full database copy was created but structural verification failed; inspect the referenced copy before retrying.');
        } catch (auditError) {
          auditWarning = 'Failure audit could not be confirmed; inspect Audit_Logs manually.';
        }
      } else {
        auditWarning = 'Failure audit logger was unavailable; inspect Audit_Logs manually.';
      }
      var historyWarning = '';
      try {
        appendDatabaseLifecycleHistory_({
          operationId:'BKP-' + Utilities.getUuid(), operation:'BACKUP', outcome:'VERIFICATION_FAILED',
          completedAt:new Date().toISOString(), backupId:copyId, backupVerification:'FAILED',
          error:verificationMessage
        });
      } catch (historyError) {
        historyWarning = 'Lifecycle history write failed; inspect the referenced copy and audit log.';
      }
      return {
        success: false, backupCreated: true, verificationStatus: 'FAILED',
        id: copyId, name: backupName, url: backupUrl, auditWarning: auditWarning, historyWarning:historyWarning,
        message: 'A full database copy was created but its structural verification failed. Do not create another backup until this copy is inspected. ' + verificationMessage
      };
    }
    var auditWarning = '';
    if (typeof writeAuditLog_ === 'function') {
      try {
        writeAuditLog_(ctx, 'DATABASE_EXPORT', 'Database', getMasterSpreadsheetId_(), null,
          { backupId: copyId, manifest: manifest }, 'Created and structurally verified full Google Sheets database backup');
      } catch (auditError) {
        auditWarning = 'The backup was created and structurally verified, but the audit write failed: ' +
          String(auditError && auditError.message || auditError) + '. Inspect Audit_Logs before retrying.';
      }
    } else {
      auditWarning = 'The backup was created and structurally verified, but the audit logger was unavailable. Inspect Audit_Logs.';
    }
    var historyWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:'BKP-' + Utilities.getUuid(), operation:'BACKUP', outcome:'COMPLETED',
        completedAt:new Date().toISOString(), backupId:copyId,
        backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS',
        tabCount:manifest.tabCount, dataRowCount:manifest.dataRowCount
      });
    } catch (historyError) {
      historyWarning = 'Backup is structurally verified, but lifecycle history could not be updated. Inspect Audit_Logs and Drive.';
    }
    return { success: true, id: copyId, name: copy.getName(), url: copy.getUrl(), manifest: manifest, auditWarning: auditWarning, historyWarning:historyWarning };
  } finally {
    lock.releaseLock();
  }
}

function apiCreateDatabaseTemplateCopy() {
  assertDatabaseTransferAdmin_();
  if (PMS_DATABASE_SCHEMA_TEMPLATE_READY_ !== true) {
    throw new Error('Blank template generation is temporarily paused: the WP-SI01 audit found unresolved Procurement and Financial Monitoring field-contract differences between the workbook and application APIs. No spreadsheet was created.');
  }
  return createPMSDatabaseTemplateFromSchema_();
}


/**
 * Read-only import preflight. The import scope is deliberately limited to the
 * 25 configured DB_CONFIG tabs. Lazy ancillary and workbook-only tabs are
 * reported as excluded; no source or destination data is changed.
 */
/**
 * Map the exact schema-v6 Weekly_Reports header layout to v5 by appending
 * blank provenance fields. Historical provenance is intentionally unknown.
 */
function mapSchemaV4WeeklyRowsToV5_(tabName, headers, rows, expectedHeaders) {
  if (tabName !== 'Weekly_Reports' || !Array.isArray(headers) || !Array.isArray(expectedHeaders)) {
    return { valid: false, rows: [], addedFields: [] };
  }
  const additions = ['Snapshot_Source', 'Snapshot_As_Of'];
  if (expectedHeaders.length !== headers.length + additions.length ||
      expectedHeaders.slice(0, headers.length).some(function(header, index) { return header !== headers[index]; }) ||
      additions.some(function(header, index) { return expectedHeaders[headers.length + index] !== header; })) {
    return { valid: false, rows: [], addedFields: [] };
  }
  return {
    valid: true,
    rows: (rows || []).map(function(row) { return row.concat(['', '']); }),
    addedFields: additions
  };
}


function mapSchemaV7ProcurementFinancialRowsToV8_(tabName, headers, rows, expectedHeaders) {
  const oldHeaders = {
    Procurement_Logistics: ['Procurement_ID','Project_ID','Related_Main_WBS_ID','Related_Sub_WBS_ID','Item_Description','Item_Category','Supplier_Or_Vendor','Purchase_Order_Number','Required_Quantity','Ordered_Quantity','Delivered_Quantity','Outstanding_Quantity','Manufacturing_Status','Expected_Delivery_Date','Actual_Delivery_Date','Logistics_Status','Remarks'],
    Financial_Monitoring: ['Financial_Record_ID','Project_ID','Budget_Category','Approved_Budget','Actual_Expenditure','Committed_Cost','Remaining_Budget','Forecast_Cost','Cost_Variance','Payment_Milestone','Payment_Status','Remarks']
  };
  const sourceHeaders = oldHeaders[tabName];
  if (!sourceHeaders || !Array.isArray(headers) || !Array.isArray(expectedHeaders) ||
      JSON.stringify(headers) !== JSON.stringify(sourceHeaders)) return { valid: false, rows: [], addedFields: [] };
  const sourceIndex = Object.create(null);
  headers.forEach((header, index) => { sourceIndex[header] = index; });
  const map = tabName === 'Procurement_Logistics' ? {
    Procurement_ID:'Procurement_ID', Project_ID:'Project_ID', Main_WBS_ID:'Related_Main_WBS_ID',
    PO_Or_Reference:'Purchase_Order_Number', Item_Description:'Item_Description', Item_Category:'Item_Category',
    Vendor_Or_Carrier:'Supplier_Or_Vendor', Required_Quantity:'Required_Quantity', Ordered_Quantity:'Ordered_Quantity',
    Delivered_Quantity:'Delivered_Quantity', Outstanding_Quantity:'Outstanding_Quantity',
    Manufacturing_Status:'Manufacturing_Status', Expected_Delivery_Date:'Expected_Delivery_Date',
    Actual_Delivery_Date:'Actual_Delivery_Date', Logistics_Status:'Logistics_Status', Remarks:'Remarks'
  } : {
    Financial_ID:'Financial_Record_ID', Project_ID:'Project_ID', Cost_Category:'Budget_Category',
    Budget_Amount:'Approved_Budget', Actual_Spend:'Actual_Expenditure', Forecast_Cost:'Forecast_Cost',
    Payment_Milestone:'Payment_Milestone', Payment_Status:'Payment_Status', Remarks:'Remarks'
  };
  const rowsOut = (rows || []).map(row => expectedHeaders.map(header => {
    const sourceField = map[header];
    return sourceField && sourceIndex[sourceField] !== undefined ? row[sourceIndex[sourceField]] : '';
  }));
  return {
    valid: true,
    rows: rowsOut,
    addedFields: expectedHeaders.filter(header => !map[header]),
    withheldFields: tabName === 'Financial_Monitoring'
      ? ['Committed_Amount','Remaining_Budget','Cost_Variance','Financial_Status','Main_WBS_ID','Line_Item_Description','Transaction_Date']
      : ['Unit_Of_Measure','Unit_Cost','Total_Cost','Delivery_Status','Main_WBS_ID']
  };
}


function buildDatabaseImportPreflight_(source, target) {
  var schema = getPMSDatabaseSchema_();
  var schemaByName = {};
  (schema.tabs || []).forEach(function(tab) { schemaByName[tab.name] = tab; });
  // Full restore scope is the complete schema-v7 application manifest (30 tabs).
  // The new v7 link table may be absent in a v6 source/destination and is mapped as empty.
  var requiredTabs = (schema.tabs || []).map(function(tab) { return tab.name; });
  var sourceNames = source.getSheets().map(function(sheet) { return sheet.getName(); });
  var targetNames = target.getSheets().map(function(sheet) { return sheet.getName(); });
  var optionalAppTabs = [];
  var workbookOnlyTabs = ['Roles', 'Import_Export_History'];
  var knownExcluded = workbookOnlyTabs;
  var sourceExtras = sourceNames.filter(function(name) { return requiredTabs.indexOf(name) === -1; });
  var unclassifiedSourceTabs = sourceExtras.filter(function(name) { return knownExcluded.indexOf(name) === -1; });
  var report = {
    valid: false, canImport: false, schemaVersion: schema.version,
    sourceId: source.getId(), sourceName: source.getName ? source.getName() : '',
    destinationId: target.getId(), destinationName: target.getName ? target.getName() : '',
    requiredTabCount: requiredTabs.length, schemaTabCount: requiredTabs.length,
    expectedHeaderCount: (schema.tabs || []).reduce(function(total, tab) { return total + (tab.headers || []).length; }, 0),
    importedTabCount: 0,
    totalSourceRows: 0, totalDestinationRows: 0,
    missingSourceTabs: [], missingDestinationTabs: [],
    excludedApplicationTabs: optionalAppTabs, excludedWorkbookOnlyTabs: workbookOnlyTabs,
    excludedSourceTabs: sourceExtras.filter(function(name) { return knownExcluded.indexOf(name) !== -1; }),
    unclassifiedSourceTabs: unclassifiedSourceTabs,
    destinationExtraTabs: targetNames.filter(function(name) { return requiredTabs.indexOf(name) === -1; }),
    sensitiveTables: ['Users', 'Auth_Credentials', 'Auth_Sessions', 'Role_Permissions', 'Project_Assignments', 'System_Settings', 'Audit_Logs', 'PMO_Digest_Dispatches'],
    tables: [], issues: [], warnings: [], issueCount: 0, warningCount: 0
  };
  var plan = [], recordsByTab = {}, weeklySourceVersion = null, sourceHasV6Ancillary = false, sourceHasV7Phase10 = false;
  var maxExamples = 100;
  function addIssue(code, tab, row, field, message, value) {
    report.issueCount++;
    if (report.issues.length < maxExamples) report.issues.push({
      severity: 'ERROR', code: code, tab: tab || '', row: row || 0,
      field: field || '', message: message || '', value: value == null ? '' : String(value).slice(0, 100)
    });
  }
  function addWarning(code, tab, message, count) {
    report.warningCount++;
    if (report.warnings.length < maxExamples) report.warnings.push({
      severity: 'WARNING', code: code, tab: tab || '', message: message || '', count: Number(count) || 0
    });
  }
  function blank(value) { return value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || value === ''; }
  function validIsoDate(value) {
    if (value instanceof Date) return !isNaN(value.getTime());
    var text = String(value == null ? '' : value).trim();
    if (!text) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    var date = new Date(text + 'T00:00:00Z');
    return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
  }
  function validIsoTimestamp(value) {
    var text = String(value == null ? '' : value).trim();
    var match = text.match(/^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/);
    return Boolean(match && validIsoDate(match[1]) && Number.isFinite(Date.parse(text)));
  }
  function validPct(value) {
    if (blank(value)) return true;
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= 100;
  }
  function blankRow(row) { return (row || []).every(blank); }
  function rowObjects(headers, rows) {
    return (rows || []).map(function(row, index) {
      var obj = { _importRow: index + 2 };
      headers.forEach(function(header, col) { obj[header] = row[col]; });
      return obj;
    }).filter(function(obj, index) { return !blankRow(rows[index]); });
  }
  function mapById(rows, key) {
    var map = Object.create(null);
    (rows || []).forEach(function(row) {
      var id = String(row[key] == null ? '' : row[key]).trim();
      if (id) map[id] = row;
    });
    return map;
  }
  function sameProject(child, parent) {
    return Boolean(child && parent && String(child.Project_ID || '').trim() === String(parent.Project_ID || '').trim());
  }
  if (unclassifiedSourceTabs.length) unclassifiedSourceTabs.forEach(function(name) {
    addIssue('UNCLASSIFIED_SOURCE_TAB', name, 0, '', 'Source contains a tab outside the approved import scope and known exclusions. Classify it before importing.');
  });
  if (report.destinationExtraTabs.length) addWarning('DESTINATION_EXTRA_TABS_PRESERVED', '', 'Destination tabs outside the configured import scope will be left untouched.', report.destinationExtraTabs.length);
  addWarning('WORKBOOK_ONLY_TABS_PRESERVED', '', 'Workbook-only Roles and Import_Export_History are outside the 30-tab application schema and will be preserved unchanged.', workbookOnlyTabs.length);
  addWarning('FULL_APPLICATION_SCHEMA_RESTORE', '', 'All 30 schema-v8 application-owned tabs are included. Exact schema-v2/v3/v4/v6/v7 sources are mapped only through approved additive mappings; the new optional link table may be empty in a v6 source.', requiredTabs.length);
  addWarning('SECURITY_AND_AUDIT_TABLES_INCLUDED', '', 'Import includes Users, credentials, sessions, Role_Permissions, assignments, System_Settings and Audit_Logs. These rows will be replaced from the source.', report.sensitiveTables.length);

  requiredTabs.forEach(function(tabName) {
    var src = source.getSheetByName(tabName), dst = target.getSheetByName(tabName);
    var expected = schemaByName[tabName] && schemaByName[tabName].headers || [];
    var isNewV7LinkTab = tabName === 'Escalation_Project_Links';
    if (!src && !isNewV7LinkTab) { report.missingSourceTabs.push(tabName); addIssue('MISSING_SOURCE_TAB', tabName, 0, '', 'Required configured source tab is missing.'); return; }
    if (!dst && !isNewV7LinkTab) { report.missingDestinationTabs.push(tabName); addIssue('MISSING_DESTINATION_TAB', tabName, 0, '', 'Required configured destination tab is missing. Import will not create tabs.'); return; }
    var srcCols = src ? src.getLastColumn() : expected.length;
    var dstCols = dst ? dst.getLastColumn() : expected.length;
    if ((src && (!srcCols || !src.getLastRow())) || (dst && (!dstCols || !dst.getLastRow()))) { addIssue('MISSING_HEADER_ROW', tabName, 1, '', 'Source and destination must both contain a header row.'); return; }
    var srcHeaders = src ? src.getRange(1, 1, 1, srcCols).getDisplayValues()[0].map(function(v) { return String(v == null ? '' : v).trim(); }) : expected.slice();
    var dstHeaders = dst ? dst.getRange(1, 1, 1, dstCols).getDisplayValues()[0].map(function(v) { return String(v == null ? '' : v).trim(); }) : expected.slice();
    function inspectHeaderQuality(headers, side) {
      var seen = Object.create(null);
      headers.forEach(function(header, index) {
        if (!header) addIssue('BLANK_HEADER', tabName, 1, 'Column_' + (index + 1), side + ' header row contains a blank column name.');
        else if (seen[header]) addIssue('DUPLICATE_HEADER', tabName, 1, header, side + ' header row contains a duplicate column name.');
        seen[header] = true;
      });
    }
    inspectHeaderQuality(srcHeaders, 'Source');
    inspectHeaderQuality(dstHeaders, 'Destination');
    var destinationLegacy = false;
    if (!expected.length || (dst && (dstHeaders.length !== expected.length || dstHeaders.some(function(header, index) { return header !== expected[index]; })))) {
      var expectedLegacy = expected.slice(0, Math.max(0, expected.length - 1));
      destinationLegacy = (tabName === 'Escalations' || tabName === 'PMO_Snapshots') &&
        JSON.stringify(dstHeaders) === JSON.stringify(expectedLegacy);
      if (!destinationLegacy && !(isNewV7LinkTab && !dst)) {
        addIssue('DESTINATION_SCHEMA_HEADER_MISMATCH', tabName, 1, '', 'Destination headers must match schema-v8 or an approved schema-v6 ancillary layout.');
      }
    }
    var srcLast = src ? src.getLastRow() : 1, dstLast = dst ? dst.getLastRow() : 1;
    var srcCount = src ? Math.max(0, srcLast - 1) : 0, dstCount = dst ? Math.max(0, dstLast - 1) : 0;
    var rawRows = srcCount ? src.getRange(2, 1, srcCount, srcCols).getValues() : [];
    var srcFormulas = srcCount ? src.getRange(2, 1, srcCount, srcCols).getFormulas() : [];
    var dstFormulas = dstCount ? dst.getRange(2, 1, dstCount, dstCols).getFormulas() : [];
    var srcFormulaCount = srcFormulas.reduce(function(n, row) { return n + row.filter(Boolean).length; }, 0);
    var dstFormulaCount = dstFormulas.reduce(function(n, row) { return n + row.filter(Boolean).length; }, 0);
    if (srcFormulaCount) addIssue('SOURCE_FORMULAS_NOT_SUPPORTED', tabName, 0, '', 'Source contains formulas; the current import contract transfers values only and will not silently convert formulas.', srcFormulaCount);
    if (dstFormulaCount) addIssue('DESTINATION_FORMULAS_WOULD_BE_CLEARED', tabName, 0, '', 'Destination contains formulas in the data area; import would clear them.', dstFormulaCount);

    var rows = rawRows, effectiveHeaders = srcHeaders, effectiveCols = srcCols, sourceVersion = 8;
    var sourceLegacyHeaders = expected.slice(0, Math.max(0, expected.length - 1));
    var sourceLegacyV6 = src && (tabName === 'Escalations' || tabName === 'PMO_Snapshots') &&
      JSON.stringify(srcHeaders) === JSON.stringify(sourceLegacyHeaders);
    if (isNewV7LinkTab && !src) {
      sourceVersion = 6; rows = []; effectiveHeaders = expected.slice(); effectiveCols = expected.length; sourceHasV6Ancillary = true;
    } else if (sourceLegacyV6) {
      sourceVersion = 6; sourceHasV6Ancillary = true;
      rows = rawRows.map(function(row) {
        if (tabName === 'Escalations') {
          var projectId = String(row[1] || '').trim();
          if (!projectId || projectId === 'PORTFOLIO') row[1] = '';
          return row.concat([projectId && projectId !== 'PORTFOLIO' ? 'PROJECT' : 'PORTFOLIO']);
        }
        return row.concat(['']);
      });
      effectiveHeaders = expected.slice(); effectiveCols = expected.length;
      addWarning('SCHEMA_V6_ANCILLARY_MAPPED_TO_V8', tabName,
        tabName === 'Escalations'
          ? 'Schema-v6 Escalations were mapped by appending Scope_Type; existing PORTFOLIO/blank scopes remain portfolio-scoped and no project links are inferred.'
          : 'Schema-v6 PMO_Snapshots were mapped by appending a blank Request_Key; historical idempotency keys are not inferred.', 1);
    } else if (srcHeaders.length === expected.length && srcHeaders.every(function(header, index) { return header === expected[index]; })) {
      sourceVersion = 8;
    } else {
      var mappedV7 = mapSchemaV7ProcurementFinancialRowsToV8_(tabName, srcHeaders, rawRows, expected);
      if (mappedV7 && mappedV7.valid) {
        sourceVersion = 7; sourceHasV7Phase10 = true; rows = mappedV7.rows; effectiveHeaders = expected.slice(); effectiveCols = expected.length;
        addWarning('SCHEMA_V7_FINANCIAL_PROCUREMENT_MAPPED_TO_V8', tabName,
          'Exact schema-v7 legacy headers were mapped by field name. Ambiguous committed, remaining-budget and cost-variance values were withheld rather than assigned new semantics.',
          mappedV7.addedFields.length + mappedV7.withheldFields.length);
      } else {
        var mappedV4 = mapSchemaV4WeeklyRowsToV5_(tabName, srcHeaders, rawRows, expected);
        if (mappedV4 && mappedV4.valid) {
          sourceVersion = 4; rows = mappedV4.rows; effectiveHeaders = expected.slice(); effectiveCols = expected.length;
          addWarning('SCHEMA_V4_SOURCE_MAPPED_TO_V8', tabName,
            'Exact schema-v4 Weekly Report headers were mapped by appending blank Snapshot_Source and Snapshot_As_Of values. Historical provenance remains unknown.', mappedV4.addedFields.length);
        } else if (typeof mapSchemaV3RowsToV4_ === 'function') {
          var schemaV4Headers = tabName === 'Weekly_Reports' ? expected.slice(0, expected.length - 2) : expected;
          var mappedV3 = mapSchemaV3RowsToV4_(tabName, srcHeaders, rawRows, schemaV4Headers);
          if (mappedV3 && mappedV3.valid) {
            sourceVersion = 3; rows = mappedV3.rows.map(function(row) { return row.concat(['', '']); });
            effectiveHeaders = expected.slice(); effectiveCols = expected.length;
            addWarning('SCHEMA_V3_SOURCE_MAPPED_TO_V8', tabName,
              'Exact schema-v3 Weekly Report headers were mapped by field name; post-v3 fields and snapshot provenance were left blank.', mappedV3.addedFields.length + 2);
          } else if (typeof mapSchemaV2RowsToV3_ === 'function') {
            var mappedV2 = mapSchemaV2RowsToV3_(tabName, srcHeaders, rawRows, schemaV4Headers);
            if (mappedV2 && mappedV2.valid) {
              sourceVersion = 2; rows = mappedV2.rows.map(function(row) { return row.concat(['', '']); });
              effectiveHeaders = expected.slice(); effectiveCols = expected.length;
              addWarning('SCHEMA_V2_SOURCE_MAPPED_TO_V8', tabName,
                'Exact schema-v2 source headers were mapped by field name; post-v2 fields and snapshot provenance were left blank.', mappedV2.addedFields.length + 2);
            } else {
              addIssue('SCHEMA_HEADER_MISMATCH', tabName, 1, '', 'Source headers do not match schema-v8, exact schema-v7 Procurement/Financial layouts, schema-v6 ancillary, or an approved schema-v2/v3/v4 legacy manifest.');
            }
          } else {
            addIssue('SCHEMA_HEADER_MISMATCH', tabName, 1, '', 'Source headers do not match schema-v8 or an approved legacy manifest.');
          }
        } else {
          addIssue('SCHEMA_HEADER_MISMATCH', tabName, 1, '', 'Source headers do not match schema-v8 or an approved legacy manifest.');
        }
      }
    }
    if (tabName === 'Weekly_Reports') weeklySourceVersion = sourceVersion;
    if (sourceVersion === 8 && dst && !destinationLegacy && effectiveCols !== dstCols) {
      addIssue('SOURCE_DESTINATION_HEADER_MISMATCH', tabName, 1, '', 'Normalized schema-v8 source and destination headers differ in count or order.');
    }
    var primaryKey = expected[0] || effectiveHeaders[0] || '', seenIds = Object.create(null), nonBlankRows = 0;
    rows.forEach(function(row, index) {
      if (row.length !== effectiveCols) addIssue('ROW_WIDTH_MISMATCH', tabName, index + 2, '', 'Source row width differs from its normalized header width.');
      if (blankRow(row)) return;
      nonBlankRows++;
      var id = String(row[0] == null ? '' : row[0]).trim();
      if (!id) addIssue('BLANK_PRIMARY_KEY', tabName, index + 2, primaryKey, 'Nonblank source row has no primary identifier.');
      else if (seenIds[id]) addIssue('DUPLICATE_PRIMARY_KEY', tabName, index + 2, primaryKey, 'Duplicate primary identifier in source table.', id);
      else seenIds[id] = true;
    });
    recordsByTab[tabName] = rowObjects(effectiveHeaders, rows);
    plan.push({ tab: tabName, src: src, dst: dst, cols: effectiveCols, rows: rows, primaryKey: primaryKey, sourceSchemaVersion: sourceVersion, destinationLegacy: destinationLegacy });
    report.tables.push({ tab: tabName, primaryKey: primaryKey, columns: effectiveCols, sourceColumns: srcCols, sourceSchemaVersion: sourceVersion, sourceRows: nonBlankRows,
      destinationRows: dstCount, sourceFormulaCount: srcFormulaCount, destinationFormulaCount: dstFormulaCount });
    report.totalSourceRows += nonBlankRows; report.totalDestinationRows += dstCount;
  });

  var versionedProgressTabs = ['Projects', 'Activity', 'Task', 'Progress_Updates'];
  var mappedV2ProgressCount = plan.filter(function (item) {
    return versionedProgressTabs.indexOf(item.tab) !== -1 && item.sourceSchemaVersion === 2;
  }).length;
  var mixedSourceVersions = false;
  if (weeklySourceVersion === 4) {
    mixedSourceVersions = mappedV2ProgressCount > 0;
    report.sourceSchemaVersion = 4;
  } else if (weeklySourceVersion === 3) {
    mixedSourceVersions = mappedV2ProgressCount > 0 && mappedV2ProgressCount < versionedProgressTabs.length;
    report.sourceSchemaVersion = mappedV2ProgressCount === versionedProgressTabs.length ? 2 : 3;
  } else if (weeklySourceVersion === 2) {
    mixedSourceVersions = mappedV2ProgressCount > 0 && mappedV2ProgressCount < versionedProgressTabs.length;
    report.sourceSchemaVersion = 2;
  } else if (weeklySourceVersion === 8) {
    report.sourceSchemaVersion = sourceHasV6Ancillary ? 6 : (sourceHasV7Phase10 ? 7 : 8);
  } else if (weeklySourceVersion === 7) {
    report.sourceSchemaVersion = 7;
  } else {
    report.sourceSchemaVersion = sourceHasV6Ancillary ? 6 : null;
  }
  if (mixedSourceVersions) {
    addIssue('MIXED_SOURCE_SCHEMA_VERSIONS', '', 1, '', 'The versioned progress and Weekly Report schema tabs contain incompatible schema-v2/v3/v4/v5 headers.');
  }
  report.destinationSchemaVersion = schema.version;
  if (report.sourceSchemaVersion === 6) {
    addWarning('SCHEMA_V6_RESTORE_COMPATIBILITY', '', 'The schema-v6 source was mapped additively to schema-v7: Scope_Type was derived only from the legacy Project_ID sentinel, Request_Key was left blank, and missing Escalation_Project_Links was treated as empty. Legacy portfolio escalations remain unlinked pending governance review.', 3);
  } else if (report.sourceSchemaVersion === 2) {
    addWarning('SCHEMA_V2_RESTORE_COMPATIBILITY', '', 'The exact schema-v2 source was mapped to schema-v7 by appending blank values for the twelve post-v2 fields plus two snapshot provenance fields. Historical provenance remains unknown; no existing report was classified as Draft.', 14);
  } else if (report.sourceSchemaVersion === 3) {
    addWarning('SCHEMA_V3_RESTORE_COMPATIBILITY', '', 'The exact schema-v3 source was mapped to schema-v7 by appending blank Weekly Report retention and snapshot provenance fields. Legacy Weekly Reports default to Submitted; historical provenance remains unknown.', 7);
  }

  if (plan.length === requiredTabs.length) {
    var projects = recordsByTab[DB_CONFIG.TABS.PROJECTS] || [];
    var users = recordsByTab[DB_CONFIG.TABS.USERS] || [];
    var modules = recordsByTab[DB_CONFIG.TABS.MAIN_WBS] || [];
    var activities = recordsByTab[DB_CONFIG.TABS.SUB_WBS] || [];
    var tasks = recordsByTab[DB_CONFIG.TABS.ACTIVITIES] || [];
    var projectById = mapById(projects, 'Project_ID'), userById = mapById(users, 'User_ID');
    var userEmails = Object.create(null);
    users.forEach(function(user) { var email = String(user.Email || '').trim().toLowerCase(); if (email) userEmails[email] = true; });
    var moduleById = mapById(modules, 'Main_WBS_ID'), activityById = mapById(activities, 'Sub_WBS_ID'), taskById = mapById(tasks, 'Activity_ID');
    var escalationRowsForValidation = recordsByTab.Escalations || [];
    var escalationLinksForValidation = recordsByTab.Escalation_Project_Links || [];
    var escalationByIdForValidation = mapById(escalationRowsForValidation, 'Escalation_ID');
    var seenEscalationLinks = Object.create(null);
    escalationRowsForValidation.forEach(function(row) {
      var scopeType = String(row.Scope_Type || (String(row.Project_ID || '').trim() === 'PORTFOLIO' ? 'PORTFOLIO' : 'PROJECT')).toUpperCase();
      var projectId = String(row.Project_ID || '').trim();
      if (scopeType === 'PROJECT' && (!projectId || !projectById[projectId])) {
        addIssue('INVALID_PROJECT_ESCALATION_SCOPE', 'Escalations', row._importRow, 'Project_ID', 'Project-scoped escalation must reference an imported Project.', projectId);
      }
      if (scopeType === 'PORTFOLIO' && projectId) {
        addIssue('PORTFOLIO_ESCALATION_HAS_PROJECT_ID', 'Escalations', row._importRow, 'Project_ID', 'Portfolio-scoped escalation must not store a single Project_ID.', projectId);
      }
      if (scopeType !== 'PROJECT' && scopeType !== 'PORTFOLIO') {
        addIssue('INVALID_ESCALATION_SCOPE_TYPE', 'Escalations', row._importRow, 'Scope_Type', 'Escalation Scope_Type must be PROJECT or PORTFOLIO.', scopeType);
      }
      if (scopeType === 'PORTFOLIO' && sourceHasV6Ancillary) {
        addWarning('LEGACY_PORTFOLIO_ESCALATION_UNLINKED', 'Escalations',
          'A legacy portfolio escalation has no recoverable affected-project links. It was preserved without inventing project relationships; assign links through the portfolio governance UI after restore.', 1);
      }
    });
    escalationLinksForValidation.forEach(function(link) {
      var escalationId = String(link.Escalation_ID || '').trim();
      var projectId = String(link.Project_ID || '').trim();
      var parent = escalationByIdForValidation[escalationId];
      var pairKey = escalationId + '|' + projectId + '|' + String(link.Link_Role || '').trim().toUpperCase();
      if (!parent) addIssue('UNKNOWN_ESCALATION_LINK_PARENT', 'Escalation_Project_Links', link._importRow, 'Escalation_ID', 'Project link references an escalation that does not exist.', escalationId);
      else if (String(parent.Scope_Type || '').toUpperCase() !== 'PORTFOLIO') addIssue('PROJECT_ESCALATION_HAS_PORTFOLIO_LINK', 'Escalation_Project_Links', link._importRow, 'Escalation_ID', 'Only portfolio-scoped escalations may have normalized project links.', escalationId);
      if (!projectById[projectId]) addIssue('UNKNOWN_ESCALATION_LINK_PROJECT', 'Escalation_Project_Links', link._importRow, 'Project_ID', 'Escalation link references a Project that does not exist.', projectId);
      if (seenEscalationLinks[pairKey]) addIssue('DUPLICATE_ESCALATION_PROJECT_LINK', 'Escalation_Project_Links', link._importRow, 'Escalation_ID/Project_ID/Link_Role', 'Duplicate normalized escalation-to-project link.', pairKey);
      seenEscalationLinks[pairKey] = true;
    });
    if (!sourceHasV6Ancillary) {
      escalationRowsForValidation.forEach(function(row) {
        if (String(row.Scope_Type || '').toUpperCase() === 'PORTFOLIO' &&
            !escalationLinksForValidation.some(function(link) { return String(link.Escalation_ID || '').trim() === String(row.Escalation_ID || '').trim(); })) {
          addIssue('PORTFOLIO_ESCALATION_WITHOUT_PROJECT_LINKS', 'Escalations', row._importRow, 'Escalation_ID', 'A schema-v7 portfolio escalation must have at least one normalized affected-project link.', row.Escalation_ID);
        }
      });
    }


    Object.keys(recordsByTab).forEach(function(tabName) {
      if (tabName === DB_CONFIG.TABS.PROJECTS) return;
      (recordsByTab[tabName] || []).forEach(function(row) {
        var pid = String(row.Project_ID || '').trim();
        var allowedPortfolioSentinel = tabName === 'PMO_Snapshots' && pid === 'PORTFOLIO';
        if (pid && !allowedPortfolioSentinel && !projectById[pid]) addIssue('UNKNOWN_PROJECT_REFERENCE', tabName, row._importRow, 'Project_ID', 'Project reference does not exist in imported Projects.', pid);
      });
    });
    (recordsByTab[DB_CONFIG.TABS.TEAM_WORKLOAD] || []).forEach(function(row) {
      var pid = String(row.Assigned_Project_ID || '').trim();
      if (pid && !projectById[pid]) addIssue('UNKNOWN_PROJECT_REFERENCE', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Assigned_Project_ID', 'Assigned project does not exist in imported Projects.', pid);
      var allocation = Number(row.Workload_Allocation_Pct);
      if (!Number.isFinite(allocation) || !Number.isInteger(allocation) || allocation < 0 || allocation > 100) {
        addIssue('INVALID_WORKLOAD_ALLOCATION', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Workload_Allocation_Pct', 'Workload allocation must be a whole number from 0 to 100.', row.Workload_Allocation_Pct);
      }
      var workloadStatus = String(row.Assignment_Status || 'Active').trim();
      if (['Active', 'Planned', 'On Hold', 'Completed'].indexOf(workloadStatus) === -1) {
        addIssue('INVALID_WORKLOAD_STATUS', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Assignment_Status', 'Unsupported workload assignment status.', workloadStatus);
      }
      var startDate = String(row.Assignment_Start_Date || '').trim(), endDate = String(row.Assignment_End_Date || '').trim();
      if (!validIsoDate(startDate)) addIssue('INVALID_WORKLOAD_START_DATE', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Assignment_Start_Date', 'Start date must be a valid YYYY-MM-DD calendar date.', startDate);
      if (!validIsoDate(endDate)) addIssue('INVALID_WORKLOAD_END_DATE', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Assignment_End_Date', 'End date must be a valid YYYY-MM-DD calendar date.', endDate);
      if (startDate && endDate && endDate < startDate) addIssue('WORKLOAD_DATE_ORDER', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Assignment_Start_Date/Assignment_End_Date', 'End date cannot precede start date.');
      var mainId = String(row.Main_WBS_ID || '').trim(), subId = String(row.Sub_WBS_ID || '').trim();
      if (subId && !mainId) addIssue('WORKLOAD_ACTIVITY_WITHOUT_MODULE', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Sub_WBS_ID', 'Workload Activity requires a parent Module.', subId);
      if (mainId) {
        var main = moduleById[mainId];
        if (!main || String(main.Project_ID || '').trim() !== pid || isTruthySheetFlag_(main.Is_Archived)) {
          addIssue('INVALID_WORKLOAD_MODULE', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Main_WBS_ID', 'Workload Module must be active and belong to the assigned Project.', mainId);
        }
      }
      if (subId) {
        var sub = activityById[subId];
        if (!sub || String(sub.Project_ID || '').trim() !== pid || isTruthySheetFlag_(sub.Is_Archived) ||
            String(sub.Parent_Main_WBS_ID || '').trim() !== mainId) {
          addIssue('INVALID_WORKLOAD_ACTIVITY', DB_CONFIG.TABS.TEAM_WORKLOAD, row._importRow, 'Sub_WBS_ID', 'Workload Activity must be active and belong to the selected Module and Project.', subId);
        }
      }
    });
    (recordsByTab[DB_CONFIG.TABS.PROJECT_ASSIGNMENTS] || []).forEach(function(row) {
      var userId = String(row.User_ID || '').trim(), email = String(row.User_Email || '').trim().toLowerCase();
      if (!userId && !email) addIssue('MISSING_ASSIGNMENT_USER', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'User_ID', 'Project assignment must identify a user by ID or email.');
      else if (userId && !userById[userId]) addIssue('UNKNOWN_USER_REFERENCE', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'User_ID', 'Assignment User_ID does not exist in imported Users.', userId);
      else if (!userId && email && !userEmails[email]) addIssue('UNKNOWN_USER_REFERENCE', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'User_Email', 'Assignment email does not exist in imported Users.', email);
      if (userId && email && userById[userId] && String(userById[userId].Email || '').trim().toLowerCase() !== email) {
        addIssue('ASSIGNMENT_USER_ID_EMAIL_CONFLICT', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'User_ID/User_Email', 'User_ID and User_Email identify different Users.', userId + ' / ' + email);
      }
      var rolePrimary = String(row.Assigned_Role || '').trim(), roleMirror = String(row.Project_Role || '').trim();
      if (rolePrimary && roleMirror && rolePrimary.toLowerCase() !== roleMirror.toLowerCase()) {
        addIssue('ASSIGNMENT_ROLE_MIRROR_CONFLICT', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'Assigned_Role/Project_Role', 'Canonical and compatibility role values conflict.', rolePrimary + ' / ' + roleMirror);
      }
      var assignedAt = String(row.Assigned_At || '').trim(), assignmentDate = String(row.Assignment_Date || '').trim();
      if (assignedAt && assignmentDate && assignedAt !== assignmentDate) {
        addIssue('ASSIGNMENT_DATE_MIRROR_CONFLICT', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'Assigned_At/Assignment_Date', 'Canonical and compatibility assignment dates conflict.', assignedAt + ' / ' + assignmentDate);
      }
      var assignmentStatus = String(row.Assignment_Status || '').trim().toLowerCase();
      var activeFlag = String(row.Is_Active == null ? '' : row.Is_Active).trim().toUpperCase();
      if (assignmentStatus && !['active', 'inactive', 'suspended', 'revoked', 'completed'].includes(assignmentStatus)) {
        addIssue('INVALID_ASSIGNMENT_STATUS', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'Assignment_Status', 'Unsupported assignment status.', assignmentStatus);
      }
      if (assignmentStatus === 'active' && ['FALSE', '0', 'NO'].includes(activeFlag)) {
        addIssue('ASSIGNMENT_STATUS_FLAG_CONFLICT', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'Assignment_Status/Is_Active', 'Active assignment status conflicts with inactive compatibility flag.');
      }
      if (assignmentStatus && assignmentStatus !== 'active' && ['TRUE', '1', 'YES'].includes(activeFlag)) {
        addIssue('ASSIGNMENT_STATUS_FLAG_CONFLICT', DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, row._importRow, 'Assignment_Status/Is_Active', 'Non-active assignment status conflicts with active compatibility flag.');
      }
    });
    [DB_CONFIG.TABS.AUTH_CREDENTIALS, DB_CONFIG.TABS.AUTH_SESSIONS].forEach(function(tabName) {
      (recordsByTab[tabName] || []).forEach(function(row) {
        var userId = String(row.User_ID || '').trim();
        if (!userId || !userById[userId]) addIssue('UNKNOWN_USER_REFERENCE', tabName, row._importRow, 'User_ID', 'Authentication record must reference an imported Users row.', userId);
      });
    });
    activities.forEach(function(row) {
      var parentId = String(row.Parent_Main_WBS_ID || '').trim(), parent = moduleById[parentId];
      if (!parentId || !parent || !sameProject(row, parent)) addIssue('INVALID_ACTIVITY_PARENT', DB_CONFIG.TABS.SUB_WBS, row._importRow, 'Parent_Main_WBS_ID', 'Activity must reference a Module in the same Project.', parentId);
    });
    tasks.forEach(function(row) {
      var mainId = String(row.Main_WBS_ID || '').trim(), main = moduleById[mainId];
      if (!mainId || !main || !sameProject(row, main)) addIssue('INVALID_TASK_MODULE', DB_CONFIG.TABS.ACTIVITIES, row._importRow, 'Main_WBS_ID', 'Task must reference a Module in the same Project.', mainId);
      var subId = String(row.Sub_WBS_ID || '').trim();
      if (!subId) {
        addIssue('MISSING_TASK_ACTIVITY', DB_CONFIG.TABS.ACTIVITIES, row._importRow, 'Sub_WBS_ID', 'Every Task must reference an Activity; direct Module-to-Task assignment is not permitted.');
      } else {
        var sub = activityById[subId];
        if (!sub || !sameProject(row, sub) || String(sub.Parent_Main_WBS_ID || '').trim() !== mainId) addIssue('INVALID_TASK_ACTIVITY', DB_CONFIG.TABS.ACTIVITIES, row._importRow, 'Sub_WBS_ID', 'Task Activity must exist in the same Project and belong to the Task Module.', subId);
      }
    });
    // Explicit roll-up bases must have comparable, non-negative sibling weights.
    (projects || []).forEach(function(project) {
      var basis = getProjectRollupWeightBasis_(project);
      var manualBasis = basis === PMS_PROGRESS_ROLLUP_BASES_.MANUAL ||
        (basis === PMS_PROGRESS_ROLLUP_BASES_.LEGACY && String(project.Progress_Method || '').trim() === 'Manually Approved WBS Weights');
      var technicalBasis = basis === PMS_PROGRESS_ROLLUP_BASES_.TECHNICAL;
      if (!technicalBasis && !manualBasis) return;
      var pid = String(project.Project_ID || '').trim();
      var projectModules = modules.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      var validateGroup = function(items, field, label, manual) {
        if (!items.length) return;
        var total = 0;
        items.forEach(function(row) {
          var raw = row[field], value = raw === '' || raw == null ? NaN : Number(raw);
          if (!Number.isFinite(value) || value < 0 || (manual && value > 100)) {
            addIssue('INVALID_ROLLUP_WEIGHT', label, row._importRow, field,
              manual ? 'Manual sibling allocation must be numeric from 0 to 100%.' : 'Technical WBS weight must be a finite, non-negative number.', raw);
          } else total += value;
        });
        if (manual && Math.abs(total - 100) > 0.01) {
          addIssue('MANUAL_ROLLUP_WEIGHT_TOTAL', label, 0, field, label + ' manual sibling weights must total exactly 100%.', total);
        } else if (!manual && total <= 0) {
          addIssue('ZERO_TECHNICAL_WEIGHT_DENOMINATOR', label, 0, field, label + ' requires at least one positive sibling weight.', total);
        }
      };
      validateGroup(projectModules, 'WBS_Weight', 'Project ' + pid + ' Modules', manualBasis);
      projectModules.forEach(function(main) {
        var mid = String(main.Main_WBS_ID || '').trim();
        var childActivities = activities.filter(function(row) {
          return String(row.Project_ID || '').trim() === pid && String(row.Parent_Main_WBS_ID || '').trim() === mid && !isTruthySheetFlag_(row.Is_Archived);
        });
        var peers = childActivities.map(function(row) { return { row: row, field: 'WBS_Weight' }; });
        validateGroup(peers.map(function(item) {
          return { Weight: item.row[item.field], _importRow: item.row._importRow };
        }), 'Weight', 'Module ' + mid + ' child WBS/Tasks', manualBasis);
        childActivities.forEach(function(activity) {
          var sid = String(activity.Sub_WBS_ID || '').trim();
          var childTasks = tasks.filter(function(row) {
            return String(row.Project_ID || '').trim() === pid && String(row.Main_WBS_ID || '').trim() === mid &&
              String(row.Sub_WBS_ID || '').trim() === sid && !isTruthySheetFlag_(row.Is_Archived);
          });
          validateGroup(childTasks, 'Activity_Weight', 'Activity ' + sid + ' Tasks', manualBasis);
        });
      });
    });

    // Validate all date/numeric fields for which the schema has an unambiguous
    // machine-checkable representation. Blank optional values remain valid.
    var dateFieldsByTab = {
      Projects: ['Contract_Start_Date','Contract_Completion_Date','Actual_Start_Date','Forecast_Completion_Date','Actual_Completion_Date'],
      Module: ['Baseline_Start_Date','Baseline_Finish_Date','Actual_Start_Date','Actual_Finish_Date'],
      Activity: ['Baseline_Start_Date','Baseline_Finish_Date','Actual_Start_Date','Actual_Finish_Date'],
      Task: ['Baseline_Start_Date','Baseline_Finish_Date','Forecast_Start_Date','Forecast_Finish_Date','Actual_Start_Date','Actual_Finish_Date'],
      
      Project_Baselines: ['Approved_Date'],
      Progress_Updates: ['Log_Date'],
      Milestones: ['Baseline_Date','Forecast_Date','Actual_Date'],
      Deliverables: ['Internal_Submission_Date','Client_Submission_Date','Actual_Submission_Date'],
      Permits: ['Submission_Date','Expected_Approval_Date','Actual_Approval_Date','Validity_Start_Date','Expiration_Date'],
      Risks: ['Target_Resolution_Date'],
      Issues: ['Due_Date','Resolution_Date'],
      
      Team_Workload: ['Assignment_Start_Date','Assignment_End_Date'],
      Approvals: ['Submission_Date','Required_Approval_Date','Actual_Approval_Date'],
      Procurement_Logistics: ['Expected_Delivery_Date','Actual_Delivery_Date'],
      Financial_Monitoring: ['Transaction_Date']
    };
    var numericFieldsByTab = {
      Projects: ['Contract_Value','Approved_Budget','Overall_Planned_Progress','Overall_Actual_Progress'],
      Module: ['WBS_Weight','Baseline_Duration','Actual_Duration','Planned_Progress','Actual_Progress','Sequence'],
      Activity: ['WBS_Weight','Target_Quantity','Actual_Quantity','Baseline_Duration','Actual_Duration','Planned_Progress','Actual_Progress','Sequence'],
      Task: ['Activity_Weight','Target_Quantity','Actual_Quantity','Baseline_Duration','Actual_Duration','Planned_Progress','Actual_Progress','Schedule_Variance_Days','Lag_Or_Lead_Days'],
      Schedule_Dependencies: ['Lag_Or_Lead_Days'],
      Project_Baselines: ['Revision_Number'],
      Progress_Updates: ['Quantity_Accomplished','Reported_Progress_Pct'],
      Deliverables: ['Revision_Number'],
      Risks: ['Probability','Impact_Level'],
      Team_Workload: ['Workload_Allocation_Pct'],
      Procurement_Logistics: ['Required_Quantity','Ordered_Quantity','Delivered_Quantity','Outstanding_Quantity','Unit_Cost','Total_Cost'],
      Financial_Monitoring: ['Budget_Amount','Committed_Amount','Actual_Spend','Forecast_Cost','Remaining_Budget','Cost_Variance'],
      PMO_Snapshots: ['Total_Budget','Total_Committed','Total_Actual','Budget_Variance','Open_Escalations','Overdue_Items','High_Alerts']
    };
    // Validate schema-v3 progress policy fields after any approved v2->v3 mapping.
    (recordsByTab[DB_CONFIG.TABS.PROJECTS] || []).forEach(function(project) {
      var basis = String(project.Rollup_Weight_Basis || '').trim();
      if (basis) {
        try { assertValidRollupWeightBasis_(basis, project.Progress_Method); }
        catch (error) { addIssue('INVALID_ROLLUP_WEIGHT_BASIS', DB_CONFIG.TABS.PROJECTS, project._importRow, 'Rollup_Weight_Basis', error.message, basis); }
      }
    });
    var progressRows = recordsByTab[DB_CONFIG.TABS.PROGRESS_UPDATES] || [];
    var approvedEvidenceByTarget = Object.create(null);
    var approvedMilestoneEvidenceByTarget = Object.create(null);
    progressRows.forEach(function(log) {
      if (String(log.Approval_Status || '').trim() !== 'Approved' || !String(log.Evidence_Reference || log.Notes || '').trim()) return;
      var targetId = String(log.Activity_ID || log.Sub_WBS_ID || '').trim();
      if (!targetId) return;
      var targetKey = (log.Activity_ID ? 'TASK:' : 'ACTIVITY:') + targetId;
      approvedEvidenceByTarget[targetKey] = true;
      if (Number(log.Reported_Progress_Pct) === 100) approvedMilestoneEvidenceByTarget[targetKey] = true;
    });
    (recordsByTab[DB_CONFIG.TABS.SUB_WBS] || []).forEach(function(activity) {
      var method = getProgressMeasurementMethod_(activity);
      if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) return;
      var hasTasks = (recordsByTab[DB_CONFIG.TABS.ACTIVITIES] || []).some(function(task) {
        return String(task.Project_ID || '').trim() === String(activity.Project_ID || '').trim() &&
          String(task.Sub_WBS_ID || '').trim() === String(activity.Sub_WBS_ID || '').trim() &&
          !isTruthySheetFlag_(task.Is_Archived);
      });
      if (hasTasks) {
        addIssue('MEASURED_ACTIVITY_HAS_CHILD_TASKS', DB_CONFIG.TABS.SUB_WBS, activity._importRow, 'Progress_Measurement_Method', 'Only a leaf Activity without active Tasks may own an execution measurement method.', method);
        return;
      }
      var activityEvidence = approvedEvidenceByTarget['ACTIVITY:' + String(activity.Sub_WBS_ID || '').trim()];
      var activityCheck = validateProgressMeasurement_(activity, 'ACTIVITY', {
        requireEvidence: true,
        evidenceApproved: Boolean(activityEvidence),
        evidenceReference: activityEvidence ? 'approved-log' : '',
        notes: activityEvidence ? 'approved-log' : ''
      });
      if (!activityCheck.valid) addIssue('INVALID_ACTIVITY_MEASUREMENT', DB_CONFIG.TABS.SUB_WBS, activity._importRow, 'Progress_Measurement_Method', activityCheck.message, method);
    });
    (recordsByTab[DB_CONFIG.TABS.ACTIVITIES] || []).forEach(function(task) {
      var method = getProgressMeasurementMethod_(task);
      if (method === PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) return;
      var taskEvidence = approvedEvidenceByTarget['TASK:' + String(task.Activity_ID || '').trim()];
      var taskCheck = validateProgressMeasurement_(task, 'TASK', {
        requireEvidence: true,
        evidenceApproved: method === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE ? Boolean(approvedMilestoneEvidenceByTarget['TASK:' + String(task.Activity_ID || '').trim()]) : false,
        evidenceReference: taskEvidence ? 'approved-log' : '',
        notes: taskEvidence ? 'approved-log' : ''
      });
      if (!taskCheck.valid) addIssue('INVALID_TASK_MEASUREMENT', DB_CONFIG.TABS.ACTIVITIES, task._importRow, 'Progress_Measurement_Method', taskCheck.message, method);
    });
    (recordsByTab[DB_CONFIG.TABS.PROGRESS_UPDATES] || []).forEach(function(log) {
      var target = log.Activity_ID
        ? (recordsByTab[DB_CONFIG.TABS.ACTIVITIES] || []).find(function(task) { return String(task.Activity_ID || '').trim() === String(log.Activity_ID || '').trim(); })
        : (recordsByTab[DB_CONFIG.TABS.SUB_WBS] || []).find(function(activity) { return String(activity.Sub_WBS_ID || '').trim() === String(log.Sub_WBS_ID || '').trim(); });
      if (!target || getProgressMeasurementMethod_(target) === PMS_PROGRESS_MEASUREMENT_METHODS_.LEGACY) return;
      var logMethod = getProgressMeasurementMethod_(target);
      var logType = log.Activity_ID ? 'TASK' : 'ACTIVITY';
      var logCheck = null;
      if (logMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY) {
        logCheck = validateProgressMeasurement_(Object.assign({}, target, { Actual_Quantity: log.Quantity_Accomplished }), logType);
      } else if (logMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MANUAL || logMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.MILESTONE) {
        logCheck = validateProgressMeasurement_(Object.assign({}, target, { Actual_Progress: log.Reported_Progress_Pct }), logType, {
          requireEvidence: true, evidenceSubmitted: Boolean(String(log.Evidence_Reference || log.Notes || '').trim()),
          evidenceReference: log.Evidence_Reference, notes: log.Notes
        });
      }
      if (logCheck && !logCheck.valid) {
        addIssue('INVALID_MEASURED_PROGRESS_LOG', DB_CONFIG.TABS.PROGRESS_UPDATES, log._importRow,
          logMethod === PMS_PROGRESS_MEASUREMENT_METHODS_.QUANTITY ? 'Quantity_Accomplished' : 'Reported_Progress_Pct',
          logCheck.message, log.Log_ID);
      }
    });

    Object.keys(recordsByTab).forEach(function(tabName) {
      (recordsByTab[tabName] || []).forEach(function(row) {
        (dateFieldsByTab[tabName] || []).forEach(function(field) {
          if (!validIsoDate(row[field])) addIssue('INVALID_DATE_VALUE', tabName, row._importRow, field, 'Date must be a valid calendar date.', row[field]);
        });
        (numericFieldsByTab[tabName] || []).forEach(function(field) {
          if (blank(row[field])) return;
          var numeric = Number(row[field]);
          if (!Number.isFinite(numeric)) addIssue('INVALID_NUMERIC_VALUE', tabName, row._importRow, field, 'Field must contain a finite numeric value.', row[field]);
          else if (field === 'Lag_Or_Lead_Days' && !Number.isSafeInteger(numeric)) addIssue('INVALID_INTEGER_VALUE', tabName, row._importRow, field, 'Dependency lag/lead must be a finite whole calendar-day value; negative values represent lead.', row[field]);
          else if (/Duration$/.test(field) && numeric < 0) addIssue('NEGATIVE_DURATION', tabName, row._importRow, field, 'Duration must be a non-negative number of calendar days.', row[field]);
          else if (/Progress$|Progress_Pct$|Workload_Allocation_Pct$/.test(field) && (numeric < 0 || numeric > 100)) {
            addIssue('NUMERIC_VALUE_OUT_OF_RANGE', tabName, row._importRow, field, 'Percentage value must be between 0 and 100.', row[field]);
          }
        });
      });
    });

    // Restore must enforce the same Phase 10 business rules as the normal save APIs.
    // Blank legacy derived cells remain import-compatible; any populated derived value must reconcile exactly within rounding tolerance.
    // Historical rows are validated as supplied; derived fields are checked, never silently rewritten.
    (recordsByTab['Procurement_Logistics'] || []).forEach(function(row) {
      var tabName = 'Procurement_Logistics';
      if (blank(row.Item_Description)) addIssue('MISSING_PROCUREMENT_DESCRIPTION', tabName, row._importRow,
        'Item_Description', 'Item Description is required by the Procurement API.');
      var quantityFields = ['Required_Quantity', 'Ordered_Quantity', 'Delivered_Quantity', 'Unit_Cost'];
      var numeric = {};
      quantityFields.forEach(function(field) {
        if (blank(row[field])) { numeric[field] = 0; return; }
        numeric[field] = Number(row[field]);
        if (!Number.isFinite(numeric[field]) || numeric[field] < 0) {
          addIssue('INVALID_PROCUREMENT_NON_NEGATIVE_VALUE', tabName, row._importRow, field,
            field.replace(/_/g, ' ') + ' must be a valid non-negative number.', row[field]);
        }
      });
      if (Number.isFinite(numeric.Ordered_Quantity) && Number.isFinite(numeric.Delivered_Quantity) &&
          numeric.Delivered_Quantity > numeric.Ordered_Quantity) {
        addIssue('PROCUREMENT_DELIVERED_EXCEEDS_ORDERED', tabName, row._importRow, 'Delivered_Quantity',
          'Delivered Quantity cannot exceed Ordered Quantity.', row.Delivered_Quantity);
      }
      if (quantityFields.every(function(field) { return Number.isFinite(numeric[field]); })) {
        var expectedOutstanding = Number((numeric.Ordered_Quantity - numeric.Delivered_Quantity).toFixed(6));
        var expectedTotal = Number((numeric.Ordered_Quantity * numeric.Unit_Cost).toFixed(2));
        if (!blank(row.Outstanding_Quantity) &&
            (!Number.isFinite(Number(row.Outstanding_Quantity)) || Math.abs(Number(row.Outstanding_Quantity) - expectedOutstanding) > 0.000001)) {
          addIssue('PROCUREMENT_OUTSTANDING_QUANTITY_MISMATCH', tabName, row._importRow, 'Outstanding_Quantity',
            'Outstanding Quantity must equal Ordered Quantity minus Delivered Quantity.', row.Outstanding_Quantity);
        }
        if (!blank(row.Total_Cost) &&
            (!Number.isFinite(Number(row.Total_Cost)) || Math.abs(Number(row.Total_Cost) - expectedTotal) > 0.01)) {
          addIssue('PROCUREMENT_TOTAL_COST_MISMATCH', tabName, row._importRow, 'Total_Cost',
            'Total Cost must equal Ordered Quantity multiplied by Unit Cost, rounded to two decimals.', row.Total_Cost);
        }
      }
    });
    (recordsByTab['Financial_Monitoring'] || []).forEach(function(row) {
      var tabName = 'Financial_Monitoring';
      if (blank(row.Cost_Category)) addIssue('MISSING_FINANCIAL_COST_CATEGORY', tabName, row._importRow,
        'Cost_Category', 'Cost Category is required by the Financial Monitoring API.');
      var amountFields = ['Budget_Amount', 'Committed_Amount', 'Actual_Spend', 'Forecast_Cost'];
      var amounts = {};
      amountFields.forEach(function(field) {
        if (blank(row[field])) { amounts[field] = (field === 'Budget_Amount' || field === 'Actual_Spend') ? 0 : null; return; }
        amounts[field] = Number(row[field]);
        if (!Number.isFinite(amounts[field]) || amounts[field] < 0) {
          addIssue('INVALID_FINANCIAL_NON_NEGATIVE_AMOUNT', tabName, row._importRow, field,
            field.replace(/_/g, ' ') + ' must be a valid non-negative amount.', row[field]);
        }
      });
      if (Number.isFinite(amounts.Budget_Amount) && Number.isFinite(amounts.Actual_Spend)) {
        var expectedRemaining = amounts.Committed_Amount === null ? '' :
          Number((amounts.Budget_Amount - amounts.Actual_Spend - amounts.Committed_Amount).toFixed(2));
        if (expectedRemaining === '' && !blank(row.Remaining_Budget)) {
          addIssue('FINANCIAL_REMAINING_BUDGET_UNEXPECTED', tabName, row._importRow, 'Remaining_Budget',
            'Remaining Budget must be blank when Committed Amount is blank.', row.Remaining_Budget);
        } else if (expectedRemaining !== '' && !blank(row.Remaining_Budget) &&
            (!Number.isFinite(Number(row.Remaining_Budget)) || Math.abs(Number(row.Remaining_Budget) - expectedRemaining) > 0.01)) {
          addIssue('FINANCIAL_REMAINING_BUDGET_MISMATCH', tabName, row._importRow, 'Remaining_Budget',
            'Remaining Budget must equal Budget Amount minus Actual Spend minus Committed Amount.', row.Remaining_Budget);
        }
        var expectedVariance = amounts.Forecast_Cost === null ? '' :
          Number((amounts.Budget_Amount - amounts.Forecast_Cost).toFixed(2));
        if (expectedVariance === '' && !blank(row.Cost_Variance)) {
          addIssue('FINANCIAL_COST_VARIANCE_UNEXPECTED', tabName, row._importRow, 'Cost_Variance',
            'Cost Variance must be blank when Forecast Cost is blank.', row.Cost_Variance);
        } else if (expectedVariance !== '' && !blank(row.Cost_Variance) &&
            (!Number.isFinite(Number(row.Cost_Variance)) || Math.abs(Number(row.Cost_Variance) - expectedVariance) > 0.01)) {
          addIssue('FINANCIAL_COST_VARIANCE_MISMATCH', tabName, row._importRow, 'Cost_Variance',
            'Cost Variance must equal Budget Amount minus Forecast Cost.', row.Cost_Variance);
        }
      }
    });

    var scheduleDatePairsByTab = {
      Module: [['Baseline_Start_Date', 'Baseline_Finish_Date'], ['Actual_Start_Date', 'Actual_Finish_Date']],
      Activity: [['Baseline_Start_Date', 'Baseline_Finish_Date'], ['Actual_Start_Date', 'Actual_Finish_Date']],
      Task: [['Baseline_Start_Date', 'Baseline_Finish_Date'], ['Forecast_Start_Date', 'Forecast_Finish_Date'], ['Actual_Start_Date', 'Actual_Finish_Date']]
    };
    function scheduleDateText_(value) {
      if (value instanceof Date && !isNaN(value.getTime())) {
        return Utilities.formatDate(value, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
      }
      return String(value == null ? '' : value).trim();
    }
    function scheduleDateEpoch_(value) {
      var text = scheduleDateText_(value);
      if (!validIsoDate(text) || !text) return null;
      var parts = text.split('-').map(Number);
      return Date.UTC(parts[0], parts[1] - 1, parts[2]);
    }
    Object.keys(scheduleDatePairsByTab).forEach(function(tabName) {
      (recordsByTab[tabName] || []).forEach(function(row) {
        scheduleDatePairsByTab[tabName].forEach(function(pair) {
          var startValue = row[pair[0]], finishValue = row[pair[1]];
          if (blank(startValue) || blank(finishValue)) return;
          var startEpoch = scheduleDateEpoch_(startValue), finishEpoch = scheduleDateEpoch_(finishValue);
          if (startEpoch === null || finishEpoch === null) return;
          if (finishEpoch < startEpoch) addIssue('DATE_RANGE_ORDER_INVALID', tabName, row._importRow, pair[1],
            pair[1] + ' must be on or after ' + pair[0] + '.', finishValue);
        });
      });
    });

    var requiredByTab = {};
    requiredByTab[DB_CONFIG.TABS.MILESTONES] = ['Milestone_Name'];
    requiredByTab[DB_CONFIG.TABS.DELIVERABLES] = ['Deliverable_Description'];
    requiredByTab[DB_CONFIG.TABS.PERMITS] = ['Permit_Name', 'Government_Agency'];
    requiredByTab[DB_CONFIG.TABS.RISKS] = ['Risk_Description', 'Probability', 'Impact_Level'];
    requiredByTab[DB_CONFIG.TABS.ISSUES] = ['Issue_Subject'];
    requiredByTab[DB_CONFIG.TABS.REPOSITORY] = ['Repository_Name', 'Repository_URL'];
    requiredByTab[DB_CONFIG.TABS.APPROVALS] = ['Approval_Description'];
    var enumsByTab = {};
    enumsByTab[DB_CONFIG.TABS.MILESTONES] = { Milestone_Status: ['Pending', 'In Progress', 'Completed', 'Delayed', 'Missed'] };
    enumsByTab[DB_CONFIG.TABS.DELIVERABLES] = {
      Approval_Status: ['Not Submitted', 'Under Internal Review', 'Submitted to Client', 'Approved', 'Approved with Comments', 'Rejected'],
      General_Status: ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Delayed', 'Closed'],
      Priority: ['Low', 'Medium', 'High', 'Critical']
    };
    enumsByTab[DB_CONFIG.TABS.PERMITS] = { Permit_Status: ['Not Started', 'Preparing Docs', 'Submitted', 'Under Review', 'Approved', 'Issued', 'Expired', 'Rejected'] };
    enumsByTab[DB_CONFIG.TABS.RISKS] = { Current_Status: ['Open', 'Mitigating', 'Monitoring', 'Escalated', 'Closed'] };
    enumsByTab[DB_CONFIG.TABS.ISSUES] = { Issue_Status: ['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'], Priority: ['Low', 'Medium', 'High', 'Critical'] };
    enumsByTab[DB_CONFIG.TABS.REPOSITORY] = {
      Cloud_Storage_Provider: ['Google Drive', 'SharePoint', 'OneDrive', 'Dropbox', 'Box', 'Other'],
      Access_Classification: ['Internal Team', 'Client Shared', 'Confidential / Restricted', 'Public / Reference']
    };
    enumsByTab[DB_CONFIG.TABS.APPROVALS] = {
      Approval_Category: ['Design / Technical', 'Budget / Change Order', 'Schedule Baseline', 'Procurement / Award', 'Contractual', 'Other'],
      Approval_Status: ['Pending Submission', 'Submitted', 'Under Review', 'Approved', 'Approved with Conditions', 'Rejected'],
      Priority: ['Low', 'Medium', 'High', 'Critical']
    };
    // Date validation is centralized in dateFieldsByTab above.
    Object.keys(requiredByTab).forEach(function(tabName) {
      (recordsByTab[tabName] || []).forEach(function(row) {
        (requiredByTab[tabName] || []).forEach(function(field) {
          if (blank(row[field])) addIssue('MISSING_REQUIRED_FIELD', tabName, row._importRow, field, 'Required application field is blank.');
        });
        Object.keys(enumsByTab[tabName] || {}).forEach(function(field) {
          var value = String(row[field] == null ? '' : row[field]).trim();
          var allowed = enumsByTab[tabName][field];
          if (value && allowed.indexOf(value) === -1) addIssue('INVALID_ENUM_VALUE', tabName, row._importRow, field, 'Field contains a value outside the supported UI/API enumeration.', value);
        });
        if (tabName === DB_CONFIG.TABS.RISKS) {
          ['Probability', 'Impact_Level'].forEach(function(field) {
            var score = parseInt(row[field], 10);
            if (!Number.isFinite(score) || score < 1 || score > 5) addIssue('INVALID_RISK_SCORE', tabName, row._importRow, field, 'Risk score must be between 1 and 5.', row[field]);
          });
        }
        if (tabName === DB_CONFIG.TABS.REPOSITORY) {
          var url = String(row.Repository_URL || '').trim();
          if (url && !/^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(url)) {
            addIssue('INVALID_REPOSITORY_URL', tabName, row._importRow, 'Repository_URL', 'Repository URL must use HTTP or HTTPS.', url);
          }
        }
      });
    });

    var legacyWeeklyPeriodCount = 0;
    var incompleteSnapshotProvenanceCount = 0;
    (recordsByTab[DB_CONFIG.TABS.WEEKLY_REPORTS] || []).forEach(function(row) {
      if (blank(row.Reporting_Week) || blank(row.Reporting_Period)) {
        addIssue('MISSING_WEEKLY_REPORT_PERIOD', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Reporting_Week/Reporting_Period', 'Both Reporting Week and Reporting Period are required.');
      } else {
        var weekText = String(row.Reporting_Week || '').trim();
        var periodText = String(row.Reporting_Period || '').trim();
        var hasCanonicalIsoShape = /^\d{4}-W\d{2}$/.test(weekText) || /^\d{4}-\d{2}-\d{2}\s+to\s+\d{4}-\d{2}-\d{2}$/.test(periodText);
        if (hasCanonicalIsoShape) {
          try {
            validateWeeklyReportPeriod_(weekText, periodText);
          } catch (periodError) {
            addIssue('INVALID_WEEKLY_REPORT_ISO_PERIOD', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow,
              'Reporting_Week/Reporting_Period', periodError.message, weekText + ' | ' + periodText);
          }
        } else {
          legacyWeeklyPeriodCount++;
        }
      }
      var snapshotSource = String(row.Snapshot_Source || '').trim().toUpperCase();
      var snapshotAsOf = String(row.Snapshot_As_Of || '').trim();
      if (snapshotSource && ['SYSTEM_WBS', 'USER_ATTESTED'].indexOf(snapshotSource) === -1) {
        addIssue('INVALID_WEEKLY_SNAPSHOT_SOURCE', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Snapshot_Source', 'Snapshot Source must be SYSTEM_WBS or USER_ATTESTED.', snapshotSource);
      }
      if (snapshotSource && !snapshotAsOf) {
        addIssue('MISSING_WEEKLY_SNAPSHOT_TIMESTAMP', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Snapshot_As_Of', 'A classified snapshot source requires a server-generated Snapshot_As_Of timestamp.');
      } else if (snapshotAsOf && !validIsoTimestamp(snapshotAsOf)) {
        addIssue('INVALID_WEEKLY_SNAPSHOT_TIMESTAMP', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Snapshot_As_Of', 'Snapshot_As_Of must be a valid ISO 8601 timestamp with an explicit timezone.', snapshotAsOf);
      }
      if (!snapshotSource && snapshotAsOf) incompleteSnapshotProvenanceCount++;
      if (!validPct(row.Overall_Planned_Progress)) addIssue('INVALID_WEEKLY_PLANNED_PROGRESS', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Overall_Planned_Progress', 'Planned progress snapshot must be between 0 and 100.', row.Overall_Planned_Progress);
      if (!validPct(row.Overall_Actual_Progress)) addIssue('INVALID_WEEKLY_ACTUAL_PROGRESS', DB_CONFIG.TABS.WEEKLY_REPORTS, row._importRow, 'Overall_Actual_Progress', 'Actual progress snapshot must be between 0 and 100.', row.Overall_Actual_Progress);
    });
    if (legacyWeeklyPeriodCount) addWarning('LEGACY_WEEKLY_REPORT_PERIOD_FORMAT', DB_CONFIG.TABS.WEEKLY_REPORTS,
      'Legacy Weekly Report period labels were retained without rewriting. Review these rows before relying on ISO-week comparisons.', legacyWeeklyPeriodCount);
    if (incompleteSnapshotProvenanceCount) addWarning('INCOMPLETE_WEEKLY_SNAPSHOT_PROVENANCE', DB_CONFIG.TABS.WEEKLY_REPORTS,
      'Some Weekly Reports have a snapshot timestamp but no classified source. Their provenance remains unknown; no source was inferred.', incompleteSnapshotProvenanceCount);

    Object.keys(recordsByTab).forEach(function(tabName) {
      if ([DB_CONFIG.TABS.PROJECTS, DB_CONFIG.TABS.MAIN_WBS, DB_CONFIG.TABS.SUB_WBS,
          DB_CONFIG.TABS.ACTIVITIES, DB_CONFIG.TABS.DEPENDENCIES, DB_CONFIG.TABS.PROGRESS_UPDATES].indexOf(tabName) !== -1) return;
      (recordsByTab[tabName] || []).forEach(function(row) {
        var pid = String(row.Project_ID || '').trim();
        var mainId = String(row.Main_WBS_ID || row.Related_Main_WBS_ID || '').trim();
        var subId = String(row.Sub_WBS_ID || row.Related_Sub_WBS_ID || '').trim();
        if (subId && !mainId) {
          addIssue('ACTIVITY_REFERENCE_WITHOUT_MODULE', tabName, row._importRow, 'Sub_WBS_ID/Related_Sub_WBS_ID', 'An Activity reference requires its parent Module reference.', subId);
        }
        if (mainId) {
          var main = moduleById[mainId];
          if (!main || (pid && String(main.Project_ID || '').trim() !== pid)) {
            addIssue('INVALID_MODULE_REFERENCE', tabName, row._importRow, 'Main_WBS_ID/Related_Main_WBS_ID', 'Referenced Module must exist in the same Project.', mainId);
          }
        }
        if (subId) {
          var sub = activityById[subId];
          if (!sub || (pid && String(sub.Project_ID || '').trim() !== pid) ||
              (mainId && String(sub.Parent_Main_WBS_ID || '').trim() !== mainId)) {
            addIssue('INVALID_ACTIVITY_REFERENCE', tabName, row._importRow, 'Sub_WBS_ID/Related_Sub_WBS_ID', 'Referenced Activity must exist in the same Project and match the Module when supplied.', subId);
          }
        }
      });
    });
    var edgesBySuccessor = Object.create(null), graph = Object.create(null), indegree = Object.create(null);
    tasks.forEach(function(task) { indegree[String(task.Activity_ID || '').trim()] = 0; });
    (recordsByTab[DB_CONFIG.TABS.DEPENDENCIES] || []).forEach(function(row) {
      var flag = String(row.Is_Active == null ? '' : row.Is_Active).trim().toUpperCase();
      if (flag === 'FALSE' || flag === '0' || flag === 'NO') return;
      var predecessorId = String(row.Predecessor_ID || '').trim(), successorId = String(row.Successor_ID || '').trim();
      var predecessor = taskById[predecessorId], successor = taskById[successorId];
      if (!predecessor || !successor || !sameProject(row, predecessor) || !sameProject(row, successor) || predecessorId === successorId) {
        addIssue('INVALID_DEPENDENCY_REFERENCE', DB_CONFIG.TABS.DEPENDENCIES, row._importRow, 'Predecessor_ID/Successor_ID', 'Active dependency must connect two distinct imported Tasks in the same Project.', predecessorId + ' -> ' + successorId);
        return;
      }
      var type = String(row.Dependency_Type || 'FS').trim().toUpperCase(), lag = Number(row.Lag_Or_Lead_Days || 0);
      if (['FS', 'SS', 'FF', 'SF'].indexOf(type) === -1) addIssue('INVALID_DEPENDENCY_TYPE', DB_CONFIG.TABS.DEPENDENCIES, row._importRow, 'Dependency_Type', 'Active dependency type must be FS, SS, FF or SF.', type);
      if (!Number.isFinite(lag)) addIssue('INVALID_DEPENDENCY_LAG', DB_CONFIG.TABS.DEPENDENCIES, row._importRow, 'Lag_Or_Lead_Days', 'Active dependency lag must be numeric.', row.Lag_Or_Lead_Days);
      if (!edgesBySuccessor[successorId]) edgesBySuccessor[successorId] = [];
      edgesBySuccessor[successorId].push(row);
      if (!graph[predecessorId]) graph[predecessorId] = [];
      graph[predecessorId].push(successorId);
      indegree[successorId] = (indegree[successorId] || 0) + 1;
    });
    Object.keys(edgesBySuccessor).forEach(function(successorId) {
      if (edgesBySuccessor[successorId].length > 1) addIssue('MULTIPLE_ACTIVE_PREDECESSORS', DB_CONFIG.TABS.DEPENDENCIES, 0, 'Successor_ID', 'Task has multiple active predecessor rows; current Task editor supports one relation.', successorId);
    });
    var queue = Object.keys(indegree).filter(function(id) { return indegree[id] === 0; }), visited = 0;
    while (queue.length) {
      var current = queue.shift(); visited++;
      (graph[current] || []).forEach(function(next) { indegree[next]--; if (indegree[next] === 0) queue.push(next); });
    }
    if (visited < Object.keys(indegree).length) addIssue('DEPENDENCY_CYCLE', DB_CONFIG.TABS.DEPENDENCIES, 0, '', 'Active Schedule_Dependencies contains a cycle.');

    (recordsByTab[DB_CONFIG.TABS.PROGRESS_UPDATES] || []).forEach(function(row) {
      var pid = String(row.Project_ID || '').trim(), mainId = String(row.Main_WBS_ID || '').trim();
      var subId = String(row.Sub_WBS_ID || '').trim(), taskId = String(row.Activity_ID || '').trim();
      if (!mainId) addIssue('MISSING_PROGRESS_MODULE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Main_WBS_ID', 'Progress target must identify a Module.');
      if (mainId && (!moduleById[mainId] || String(moduleById[mainId].Project_ID || '').trim() !== pid || isTruthySheetFlag_(moduleById[mainId].Is_Archived))) addIssue('INVALID_PROGRESS_MODULE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Main_WBS_ID', 'Progress log Module must be active and exist in the same Project.', mainId);
      if (subId && (!activityById[subId] || String(activityById[subId].Project_ID || '').trim() !== pid ||
          isTruthySheetFlag_(activityById[subId].Is_Archived) ||
          String(activityById[subId].Parent_Main_WBS_ID || '').trim() !== mainId)) {
        addIssue('INVALID_PROGRESS_ACTIVITY', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Sub_WBS_ID', 'Progress log Activity must be active, exist in the same Project and match the Module.', subId);
      }
      if (taskId && (!taskById[taskId] || String(taskById[taskId].Project_ID || '').trim() !== pid ||
          isTruthySheetFlag_(taskById[taskId].Is_Archived) ||
          String(taskById[taskId].Main_WBS_ID || '').trim() !== mainId)) {
        addIssue('INVALID_PROGRESS_TASK', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Activity_ID', 'Progress log Task must be active, exist in the same Project and match the Module.', taskId);
      }
      if (!subId && !taskId) addIssue('INVALID_PROGRESS_TARGET_MODE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Sub_WBS_ID/Activity_ID', 'Progress target must be an Activity leaf or a Task.');
      if (taskId && !subId) addIssue('INVALID_PROGRESS_TARGET_MODE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Sub_WBS_ID/Activity_ID', 'Every Task progress log must identify its parent Activity.');
      if (subId && taskId && taskById[taskId] && String(taskById[taskId].Sub_WBS_ID || '').trim() !== subId) {
        addIssue('INVALID_PROGRESS_TARGET_MODE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Sub_WBS_ID/Activity_ID', 'Task must belong to the selected Activity.');
      }
      if (!validPct(row.Reported_Progress_Pct)) addIssue('INVALID_PROGRESS_PERCENTAGE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Reported_Progress_Pct', 'Reported progress must be between 0 and 100.', row.Reported_Progress_Pct);
      if (!blank(row.Quantity_Accomplished) && (!Number.isFinite(Number(row.Quantity_Accomplished)) || Number(row.Quantity_Accomplished) < 0)) {
        addIssue('INVALID_PROGRESS_QUANTITY', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Quantity_Accomplished', 'Accomplished quantity must be a nonnegative number.', row.Quantity_Accomplished);
      }
      if (!validIsoDate(row.Log_Date)) addIssue('INVALID_PROGRESS_LOG_DATE', DB_CONFIG.TABS.PROGRESS_UPDATES, row._importRow, 'Log_Date', 'Log date must be a valid YYYY-MM-DD calendar date.', row.Log_Date);
    });
    tasks.forEach(function(row) {
      var legacy = String(row.Predecessor_ID || '').trim();
      if (!legacy) return;
      var edges = edgesBySuccessor[String(row.Activity_ID || '').trim()] || [];
      if (!edges.length) addWarning('LEGACY_DEPENDENCY_MIRROR_ONLY', DB_CONFIG.TABS.ACTIVITIES, 'Task predecessor mirror has no active Schedule_Dependencies edge; no relation will be inferred.', 1);
      else if (edges.length === 1 && String(edges[0].Predecessor_ID || '').trim() !== legacy) addWarning('LEGACY_DEPENDENCY_MIRROR_MISMATCH', DB_CONFIG.TABS.ACTIVITIES, 'Task predecessor mirror differs from authoritative Schedule_Dependencies; no value will be selected during import.', 1);
    });
  }
  report.importedTabCount = plan.length;
  report.valid = report.issueCount === 0 && plan.length === requiredTabs.length;
  report.canImport = report.valid;
  return { report: report, plan: plan };
}

function apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId) {
  assertDatabaseTransferAdmin_();
  var sourceId = String(sourceSpreadsheetId || '').trim().match(/[-\w]{25,}/);
  if (!sourceId) throw new Error('Enter a valid Google Sheets URL or spreadsheet ID.');
  var source = SpreadsheetApp.openById(sourceId[0]);
  var target = getMasterSpreadsheet_();
  if (source.getId() === target.getId()) throw new Error('The source spreadsheet is already the live database.');
  return buildDatabaseImportPreflight_(source, target).report;
}

function persistDatabaseRestoreJournal_(operationId, eventName, details) {
  var key = 'PMS_DATABASE_RESTORE_JOURNAL_' + String(operationId || '').replace(/[^A-Za-z0-9_-]/g, '_');
  var properties = PropertiesService.getScriptProperties();
  var current = properties.getProperty(key);
  var journal = current ? JSON.parse(current) : {
    operationId: String(operationId || ''), createdAt: new Date().toISOString(), events: []
  };
  var detail = details || {};
  journal.updatedAt = new Date().toISOString();
  journal.state = eventName;
  journal.lastStage = String(detail.stage || '');
  journal.lastTab = String(detail.tab || '');
  journal.backupId = String(detail.backupId || journal.backupId || '');
  journal.tableCount = Number(detail.tableCount || journal.tableCount || 0);
  journal.completedTabCount = Number(detail.completedTabCount || journal.completedTabCount || 0);
  journal.error = String(detail.error || '').slice(0, 300);
  // Compact tuple entries keep a full 30-table lifecycle within the property-value quota.
  // A successful restore records 62 events (start + two per table + completion); the 70-event cap leaves bounded failure headroom.
  journal.events.push([eventName, journal.lastTab, Number(detail.tableIndex || 0), journal.updatedAt]);
  if (journal.events.length > 70) journal.events = journal.events.slice(-70);
  var serialized = JSON.stringify(journal);
  if (serialized.length > 8500) throw new Error('Independent restore journal exceeded its safe storage limit.');
  properties.setProperty(key, serialized);
  return { key: key, eventCount: journal.events.length, state: journal.state };
}

function apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId) {
  var ctx = assertDatabaseTransferAdmin_();
  var sourceId = String(sourceSpreadsheetId || '').trim().match(/[-\w]{25,}/);
  if (!sourceId) throw new Error('Enter a valid Google Sheets URL or spreadsheet ID.');
  var source = SpreadsheetApp.openById(sourceId[0]);
  var target = getMasterSpreadsheet_();
  if (source.getId() === target.getId()) throw new Error('The source spreadsheet is already the live database.');
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var backup = null, operationId = 'RST-' + Utilities.getUuid();
  var completedTabs = [], attemptedTab = '', persistenceStage = 'PREFLIGHT', mutationStarted = false;
  var schemaMutationStarted = false, dataMutationStarted = false, backupManifest = null, restoreJournal = null;
  try {
    var preflight = buildDatabaseImportPreflight_(source, target);
    if (!preflight.report.canImport) {
      var blockedHistoryWarning = '';
      try {
        appendDatabaseLifecycleHistory_({
          operationId:operationId, operation:'RESTORE', outcome:'BLOCKED',
          completedAt:new Date().toISOString(), sourceId:sourceId[0],
          persistenceStage:'PREFLIGHT', completedTabCount:0,
          error:'Read-only restore preflight blocked; no destination data was changed.'
        });
      } catch (historyError) {
        blockedHistoryWarning = 'Lifecycle history write failed; no destination data was changed.';
      }
      return {
        success: false, uncertain: false, historyWarning:blockedHistoryWarning,
        message: 'Restore preflight blocked. No destination data was changed.',
        preflight: preflight.report
      };
    }
    persistenceStage = 'BACKUP_CREATION';
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var backupCopy = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_RESTORE_BACKUP_' + stamp);
    var backupCopyId = backupCopy && typeof backupCopy.getId === 'function' ? backupCopy.getId() : '';
    if (!backupCopyId) throw new Error('Full-spreadsheet backup creation did not return a file ID. No destination table mutation began.');
    backup = backupCopy;
    // Re-fetch the copy to confirm Drive can resolve the backup before mutation.
    backup = DriveApp.getFileById(backupCopyId);
    if (!backup || typeof backup.getId !== 'function' || backup.getId() !== backupCopyId ||
        typeof backup.getUrl !== 'function' || !backup.getUrl()) {
      throw new Error('The full-spreadsheet backup could not be verified through Drive. No destination table mutation began.');
    }
    backupManifest = verifyDatabaseBackupCopy_(target, backupCopyId);
    persistenceStage = 'RESTORE_JOURNAL_START';
    restoreJournal = persistDatabaseRestoreJournal_(operationId, 'STARTED', {
      stage: persistenceStage, backupId: backupCopyId, tableCount: preflight.plan.length
    });
    writeAuditLog_(ctx, 'DATABASE_RESTORE_STARTED', 'Database', operationId, null, {
      sourceId: sourceId[0], destinationId: target.getId(), backupId: backup.getId(),
      requiredTabs: preflight.report.requiredTabCount, importedTabs: preflight.report.importedTabCount,
      schemaTabCount: preflight.report.schemaTabCount, expectedHeaderCount: preflight.report.expectedHeaderCount,
      totalSourceRows: preflight.report.totalSourceRows,
      preservedWorkbookOnlyTabs: preflight.report.excludedWorkbookOnlyTabs
    }, 'Full schema application restore journal started after successful read-only preflight and backup');
    preflight.plan.forEach(function(item, index) {
      attemptedTab = item.tab;
      persistenceStage = 'TABLE_JOURNAL_START';
      restoreJournal = persistDatabaseRestoreJournal_(operationId, 'TABLE_STARTED', {
        stage: persistenceStage, tab: item.tab, tableIndex: index + 1, tableCount: preflight.plan.length,
        completedTabCount: completedTabs.length, backupId: backup.getId()
      });
      writeAuditLog_(ctx, 'DATABASE_RESTORE_TABLE_STARTED', 'Database', operationId, null, {
        tab: item.tab, tableIndex: index + 1, tableCount: preflight.plan.length, sourceRows: item.rows.length
      }, 'About to replace destination data rows for this table');
      persistenceStage = 'DESTINATION_SCHEMA_MIGRATION';
      if (!item.dst) {
        mutationStarted = true; schemaMutationStarted = true;
        item.dst = target.insertSheet(item.tab);
        var newHeaders = getPMSDatabaseSchema_().tabs.find(function(tab) { return tab.name === item.tab; }).headers;
        mutationStarted = true; schemaMutationStarted = true;
        item.dst.getRange(1, 1, 1, newHeaders.length).setValues([newHeaders]);
      } else if (item.destinationLegacy) {
        mutationStarted = true; schemaMutationStarted = true;
        item.dst.insertColumnAfter(item.cols - 1);
        var migratedHeader = getPMSDatabaseSchema_().tabs.find(function(tab) { return tab.name === item.tab; }).headers[item.cols - 1];
        mutationStarted = true; schemaMutationStarted = true;
        item.dst.getRange(1, item.cols).setValue(migratedHeader);
      }
      persistenceStage = 'DESTINATION_CLEAR';
      var dstLast = item.dst.getLastRow();
      if (dstLast > 1) { mutationStarted = true; dataMutationStarted = true; item.dst.getRange(2, 1, dstLast - 1, item.cols).clearContent(); }
      persistenceStage = 'DESTINATION_WRITE';
      if (item.rows.length) {
        mutationStarted = true; dataMutationStarted = true;
        var requiredLastRow = item.rows.length + 1;
        if (requiredLastRow > item.dst.getMaxRows()) { schemaMutationStarted = true; item.dst.insertRowsAfter(item.dst.getMaxRows(), requiredLastRow - item.dst.getMaxRows()); }
        item.dst.getRange(2, 1, item.rows.length, item.cols).setValues(item.rows);
      }
      completedTabs.push({ tab: item.tab, rows: item.rows.length });
      if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(item.tab);
      persistenceStage = 'TABLE_JOURNAL_COMPLETE';
      restoreJournal = persistDatabaseRestoreJournal_(operationId, 'TABLE_COMPLETED', {
        stage: persistenceStage, tab: item.tab, tableIndex: index + 1, tableCount: preflight.plan.length,
        completedTabCount: completedTabs.length, backupId: backup.getId()
      });
      writeAuditLog_(ctx, 'DATABASE_RESTORE_TABLE_COMPLETED', 'Database', operationId, null, {
        tab: item.tab, tableIndex: index + 1, tableCount: preflight.plan.length, rows: item.rows.length
      }, 'Destination table replacement completed');
    });
    persistenceStage = 'DESTINATION_READ_BACK_VERIFICATION';
    var readBackVerification = [];
    preflight.plan.forEach(function(item) {
      var destinationSheet = target.getSheetByName(item.tab);
      if (!destinationSheet) throw new Error('Restore read-back verification failed: destination tab is missing: ' + item.tab);
      var expectedSchemaTab = getPMSDatabaseSchema_().tabs.find(function(tab) { return tab.name === item.tab; });
      var expectedHeaders = expectedSchemaTab && expectedSchemaTab.headers || [];
      var actualHeaders = destinationSheet.getRange(1, 1, 1, expectedHeaders.length).getDisplayValues()[0].map(function(value) { return String(value == null ? '' : value).trim(); });
      if (JSON.stringify(actualHeaders) !== JSON.stringify(expectedHeaders)) throw new Error('Restore read-back verification failed: header mismatch in ' + item.tab);
      var actualLastRow = destinationSheet.getLastRow();
      var actualRows = actualLastRow > 1 ? destinationSheet.getRange(2, 1, actualLastRow - 1, item.cols).getValues() : [];
      if (actualRows.length !== item.rows.length || JSON.stringify(actualRows) !== JSON.stringify(item.rows)) throw new Error('Restore read-back verification failed: row count or cell values differ in ' + item.tab);
      readBackVerification.push({tab:item.tab,rowsVerified:actualRows.length,headersVerified:actualHeaders.length});
    });
    persistenceStage = 'FINAL_AUDIT';
    writeAuditLog_(ctx, 'DATABASE_RESTORE_COMPLETED', 'Database', operationId, null, {
      sourceId: sourceId[0], destinationId: target.getId(), backupId: backup.getId(), completedTabs: completedTabs
    }, 'All schema-defined application-owned restore tables completed');
    restoreJournal = persistDatabaseRestoreJournal_(operationId, 'COMPLETED', {
      stage: persistenceStage, tableCount: preflight.plan.length, completedTabCount: completedTabs.length, backupId: backup.getId(),
      readBackVerifiedTabCount:readBackVerification.length, readBackVerifiedRowCount:readBackVerification.reduce(function(total,item){return total+item.rowsVerified;},0)
    });
    var historyWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:operationId, operation:'RESTORE', outcome:'COMPLETED',
        completedAt:new Date().toISOString(), sourceId:sourceId[0], backupId:backup.getId(),
        restoredTabCount:completedTabs.length, headerCount:preflight.report.expectedHeaderCount,
        readBackVerifiedTabCount:readBackVerification.length,
        readBackVerifiedRowCount:readBackVerification.reduce(function(total,item){return total+item.rowsVerified;},0),
        backupVerification:'REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS'
      });
    } catch (historyError) {
      historyWarning = 'Restore completed and journaled, but lifecycle history could not be updated. Inspect the independent restore journal and Audit_Logs.';
    }
    return { success: true, operationId: operationId, historyWarning:historyWarning, restoredTabCount: completedTabs.length,
      schemaTabCount: preflight.report.schemaTabCount, headerCount: preflight.report.expectedHeaderCount,
      updated: completedTabs, readBackVerification:readBackVerification, destinationReadBackVerified:true,
      backupUrl: backup.getUrl(), backupId: backup.getId(), backupManifest: backupManifest,
      restoreJournal: restoreJournal,
      preservedWorkbookOnlyTabs: preflight.report.excludedWorkbookOnlyTabs };
  } catch (error) {
    var partial = {
      operationId: operationId, sourceId: sourceId[0], destinationId: target.getId(),
      backupId: backup && backup.getId ? backup.getId() : '', backupUrl: backup && backup.getUrl ? backup.getUrl() : '',
      completedTabs: completedTabs, attemptedTab: attemptedTab, persistenceStage: persistenceStage,
      mutationStarted: mutationStarted, schemaMutationStarted: schemaMutationStarted,
      dataMutationStarted: dataMutationStarted, uncertain: mutationStarted,
      error: String(error && error.message || error || 'Unknown import failure'),
      recoveryInstruction: mutationStarted
        ? 'DO NOT RETRY. Destination may be partially restored. Verify completed/attempted tabs and use the identified full backup through an authorized recovery procedure.'
        : 'No destination table mutation began. The backup, if created, is retained for inspection.'
    };
    try {
      restoreJournal = persistDatabaseRestoreJournal_(operationId, 'FAILED', {
        stage: persistenceStage, tab: attemptedTab, completedTabCount: completedTabs.length,
        backupId: partial.backupId, error: partial.error
      });
    } catch (restoreJournalError) {
      partial.restoreJournalWritten = false;
      partial.restoreJournalError = String(restoreJournalError && restoreJournalError.message || restoreJournalError);
    }
    try {
      writeAuditLog_(ctx, 'DATABASE_RESTORE_PARTIAL_FAILURE', 'Database', operationId, null, partial,
        'Restore stopped after a failure. Review journal and backup before any retry or recovery.');
    } catch (journalError) {
      partial.partialFailureAuditWritten = false;
      partial.journalError = String(journalError && journalError.message || journalError);
    }
    var historyWarning = '';
    try {
      appendDatabaseLifecycleHistory_({
        operationId:operationId, operation:'RESTORE', outcome:mutationStarted ? 'UNCERTAIN' : 'FAILED',
        completedAt:new Date().toISOString(), sourceId:sourceId[0], backupId:partial.backupId,
        persistenceStage:persistenceStage, attemptedTab:attemptedTab,
        completedTabCount:completedTabs.length, error:partial.error
      });
    } catch (historyError) {
      historyWarning = 'Lifecycle history write failed; use the independent restore journal and Audit_Logs.';
    }
    return { success: false, uncertain: mutationStarted, operationId: operationId, historyWarning:historyWarning, backupId: partial.backupId,
      backupUrl: partial.backupUrl, completedTabs: completedTabs, attemptedTab: attemptedTab,
      persistenceStage: persistenceStage, schemaMutationStarted: schemaMutationStarted,
      dataMutationStarted: dataMutationStarted, message: partial.recoveryInstruction + ' Details: ' + partial.error,
      journalWritten: partial.partialFailureAuditWritten !== false,
      independentJournalWritten: partial.restoreJournalWritten !== false,
      independentJournalError: partial.restoreJournalError || '' };
  } finally {
    lock.releaseLock();
  }
}

// Backward-compatible aliases for integrations that still use the former Import API names.
function apiPreviewDatabaseImportFromGoogleSheet(sourceSpreadsheetId) {
  return apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId);
}
function apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId) {
  return apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId);
}

function apiGetProjectModuleReportData(projectId, moduleKey) {
  var pid = String(projectId || '').trim();
  var key = String(moduleKey || '').trim();
  var map = {
    'Project Progress': ['Progress', DB_CONFIG.TABS.PROGRESS_UPDATES, 'Project_ID'],
    'Milestones': ['Milestones', DB_CONFIG.TABS.MILESTONES, 'Project_ID'],
    'Deliverables': ['Deliverables', DB_CONFIG.TABS.DELIVERABLES, 'Project_ID'],
    'Permits': ['Permits', DB_CONFIG.TABS.PERMITS, 'Project_ID'],
    'Risks': ['Risks', DB_CONFIG.TABS.RISKS, 'Project_ID'],
    'Issues': ['Issues', DB_CONFIG.TABS.ISSUES, 'Project_ID'],
    'Repository': ['Repository', DB_CONFIG.TABS.REPOSITORY, 'Project_ID'],
    'Weekly Reports': ['Weekly_Reports', DB_CONFIG.TABS.WEEKLY_REPORTS, 'Project_ID'],
    'Team Workload': ['Team_Workload', DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assigned_Project_ID'],
    'Approvals': ['Approvals', DB_CONFIG.TABS.APPROVALS, 'Project_ID'],
    'Procurement and Logistics': ['Procurement_Logistics', DB_CONFIG.TABS.PROCUREMENT, 'Project_ID'],
    'Procurement & Logistics': ['Procurement_Logistics', DB_CONFIG.TABS.PROCUREMENT, 'Project_ID'],
    'Financial Monitoring': ['Financial_Monitoring', DB_CONFIG.TABS.FINANCIAL, 'Project_ID']
  };
  var spec = map[key];
  if (!spec) throw new Error('Report export is not available for this module.');
  // Report generation is a distinct export action; view permission alone is not sufficient.
  var reportCtx = assertPermission_(spec[0], 'view', pid);
  assertPermission_(spec[0], 'export', pid);
  if (key === 'Project Progress') assertPermission_('WBS_Schedule', 'view', pid);
  var project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project) throw new Error('Project not found.');
  var phase10Kind = (key === 'Procurement and Logistics' || key === 'Procurement & Logistics') ? 'procurement'
    : (key === 'Financial Monitoring' ? 'financials' : '');
  var rows = phase10Kind
    ? withPhase10MutationLock_(function () {
        var phase10Contract = getPhase10StorageContract_(phase10Kind);
        return getTableRecords_(spec[1]).filter(function(r) { return String(r[spec[2]] || '').trim() === pid; })
          .map(function(r) { return normalizePhase10Record_(phase10Kind, r, phase10Contract); });
      })
    : getTableRecords_(spec[1]).filter(function(r) { return String(r[spec[2]] || '').trim() === pid; });
  if (key === 'Project Progress' && normalizeRoleName_(reportCtx.role) === 'Project Team Member') {
    rows = rows.filter(function(r) {
      var owner = String(r.Submitted_By_Email || '').trim().toLowerCase();
      var legacy = String(r.Submitted_By || '').toLowerCase().indexOf(String(reportCtx.email || '').toLowerCase()) !== -1;
      return owner ? owner === String(reportCtx.email || '').trim().toLowerCase() : legacy;
    });
  }
  if (key === 'Weekly Reports') rows = rows.map(normalizeWeeklyReportRecord_);
  rows = rows.map(function(r) { var o = {}; Object.keys(r).forEach(function(k) { if (k !== '_rowIndex') o[k] = r[k]; }); return o; });
  let currentProgress = null;
  if (key === 'Project Progress') {
    const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
    const activityRows = getTableRecords_(DB_CONFIG.TABS.SUB_WBS).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
    const taskRows = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
    const projection = buildProjectWbsProgressProjection_(project, mainRows, activityRows, taskRows);
    const summary = calculateProjectProgressSummaryFromProjection_(project, mainRows, activityRows, taskRows, projection);
    currentProgress = {
      planned: summary.available ? summary.overallPlanned : null,
      actual: summary.available ? summary.overallActual : null,
      method: normalizeProgressMethod_(project.Progress_Method),
      rollupWeightBasis: summary.rollupWeightBasis,
      dataQuality: summary.available ? (summary.orphanTaskCount ? 'DEGRADED' : 'VALID') : 'UNAVAILABLE',
      unavailableReason: summary.available ? '' : String(summary.reason || 'PROJECT_PROGRESS_UNAVAILABLE'),
      source: 'Effective Project WBS leaf projection'
    };
  }

  return {
    success: true,
    project: { id: project.Project_ID, name: project.Project_Name },
    module: key,
    generatedAt: Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HH:mm'),
    currentProgress: currentProgress,
    records: rows
  };
}

