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
  const existing = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId);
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
  const duplicate = email && (getTableRecords_(DB_CONFIG.TABS.USERS) || []).some(function (u) {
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
  const milestoneRecords = getTableRecords_(DB_CONFIG.TABS.MILESTONES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); });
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
  const approvalSummary = canViewApprovals
    ? summarizeProjectApprovals_(getTableRecords_(DB_CONFIG.TABS.APPROVALS), pid)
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
  const portfolioMainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS);
  const portfolioActivities = getTableRecords_(DB_CONFIG.TABS.SUB_WBS);
  const portfolioTasks = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES);
  let progressUnavailableCount = 0;
  visibleProjects = visibleProjects.map(function(project) {
    const pid = String(project.Project_ID || '').trim();
    try {
      const mains = portfolioMainWbs.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      const activities = portfolioActivities.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
      const tasks = portfolioTasks.filter(function(row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); });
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
  if (type === 'main') {
    const hasSubs = (getTableRecords_(DB_CONFIG.TABS.SUB_WBS) || []).some(r =>
      String(r.Project_ID) === pid && String(r.Parent_Main_WBS_ID) === String(recordId));
    const hasTasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).some(r =>
      String(r.Project_ID) === pid && String(r.Main_WBS_ID) === String(recordId));
    const hasLogs = progressLogs.some(log => String(log.Project_ID) === pid && String(log.Main_WBS_ID || '') === String(recordId));
    if (hasSubs || hasTasks || hasLogs) {
      throw new Error('Cannot permanently delete this Module while child records or Progress Log history reference it. Archive it instead.');
    }
  } else if (type === 'sub') {
    const hasTasks = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).some(r =>
      String(r.Project_ID) === pid && String(r.Sub_WBS_ID) === String(recordId));
    const hasLogs = progressLogs.some(log => String(log.Project_ID) === pid && String(log.Sub_WBS_ID || '') === String(recordId));
    if (hasTasks || hasLogs) {
      throw new Error('Cannot permanently delete this Activity while child Tasks or Progress Log history reference it. Archive it instead.');
    }
  } else {
    const hasLogs = progressLogs.some(log =>
      String(log.Project_ID) === pid && String(log.Activity_ID || '') === String(recordId));
    const hasDependencies = dependencies.some(dep =>
      String(dep.Project_ID) === pid &&
      (String(dep.Predecessor_ID || '') === String(recordId) || String(dep.Successor_ID || '') === String(recordId)));
    if (hasLogs || hasDependencies) {
      throw new Error('Cannot permanently delete this Task while Progress Log or schedule dependency history references it. Archive it instead.');
    }
  }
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
    canCreateActivities: Boolean(ctx.permissions && ctx.permissions.WBS_Schedule && ctx.permissions.WBS_Schedule.create),
    canEditActivities: Boolean(ctx.permissions && ctx.permissions.WBS_Schedule && ctx.permissions.WBS_Schedule.edit),
    canCreate: Boolean(ctx.permissions && ctx.permissions.WBS_Schedule && ctx.permissions.WBS_Schedule.create),
    canEdit: Boolean(ctx.permissions && ctx.permissions.WBS_Schedule && ctx.permissions.WBS_Schedule.edit)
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

const CONTROLS_REGISTRY_CONFIG = {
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

/**
 * Fetches all records for a given Project Controls registry tab, scoped to projectId,
 * along with WBS lookup lists and the user's module permissions.
 */

function apiGetProjectControlRegistry(projectId, registryKey) {
  const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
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
  const recordId=payload && payload[CONTROLS_REGISTRY_CONFIG[registryKey] && CONTROLS_REGISTRY_CONFIG[registryKey].idCol] || '';
  const mutation=createProjectControlMutationContext_(
    String(recordId || '').trim() ? 'UPDATE_PROJECT_CONTROL_REGISTRY' : 'CREATE_PROJECT_CONTROL_REGISTRY',
    projectId,registryKey,recordId);
  return withWbsExecutionMutationLock_(function () {
    try { return apiSaveProjectControlRecordLocked_(projectId,registryKey,payload,mutation); }
    catch (error) { return projectControlMutationFailureResult_(mutation,error); }
  });
}

function apiSaveProjectControlRecordLocked_(projectId, registryKey, payload, mutation) {
  const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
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
  const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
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

/** Add the retention metadata columns without reordering or rewriting existing Weekly_Reports data. */
function ensureWeeklyReportRetentionHeaders_() {
  const required = ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of'];
  const sheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.WEEKLY_REPORTS);
  if (!sheet) throw new Error('Database table not found: ' + DB_CONFIG.TABS.WEEKLY_REPORTS);
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) throw new Error('Weekly_Reports has no header row.');
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); });
  const missing = required.filter(function (name) { return headers.indexOf(name) === -1; });
  if (!missing.length) return { added: [], headers: headers };
  sheet.insertColumnsAfter(lastCol, missing.length);
  sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
  invalidateTableCache_(DB_CONFIG.TABS.WEEKLY_REPORTS);
  return { added: missing, headers: headers.concat(missing) };
}


/**
 * Normalize the two allowed sources for a Weekly Report progress snapshot.
 * This value is never inferred for historical records.
 */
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
  ensureWeeklyReportRetentionHeaders_();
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
  ensureWeeklyReportRetentionHeaders_();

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
  ensureWeeklyReportRetentionHeaders_();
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
    .filter(w => visibleProjectIds.has(String(w.Assigned_Project_ID || '').trim()))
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
  if (kind === 'progress') return tabs.PROGRESS_LOGS || 'Progress_Logs';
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
    assertPermission_('WBS_Schedule', 'view', pid || null);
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
    if (!typedNumber && /^[\\s\\u0000-\\u001F]*[=+\\-@]/.test(text)) text = "'" + text;
    if (/[",\\n\\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  };
  if (!headers.length) return 'No_Records\\n';
  var lines = [headers.map(escapeCell).join(',')];
  (rows || []).forEach(function(row) {
    lines.push(headers.map(function(header) { return escapeCell(row[header]); }).join(','));
  });
  return lines.join('\\r\\n');
}