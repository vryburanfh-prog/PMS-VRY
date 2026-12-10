/**
 * Server-side mapping for the Project Controls registry endpoints.
 * Keys must match the REGISTRY_SCHEMAS keys in index.html exactly.
 * Sheet names are canonical DB_CONFIG.TABS values; Repository uses Repository_Links.
 */
const CONTROLS_REGISTRY_CONFIG = {
  Milestones: { idCol: 'Milestone_ID', module: 'Milestones', tab: 'Milestones', prefix: 'MIL', pad: 4 },
  Deliverables: { idCol: 'Deliverable_ID', module: 'Deliverables', tab: 'Deliverables', prefix: 'DEL', pad: 4 },
  Permits: { idCol: 'Permit_ID', module: 'Permits', tab: 'Permits', prefix: 'PER', pad: 4 },
  Risks: { idCol: 'Risk_ID', module: 'Risks', tab: 'Risks', prefix: 'RSK', pad: 4 },
  Issues: { idCol: 'Issue_ID', module: 'Issues', tab: 'Issues', prefix: 'ISS', pad: 4 },
  Repository: { idCol: 'Repository_ID', module: 'Repository', tab: 'Repository_Links', prefix: 'REP', pad: 4 },
  Approvals: { idCol: 'Approval_ID', module: 'Approvals', tab: 'Approvals', prefix: 'APR', pad: 4 }
};

function doGet(e) {
  const params = (e && e.parameter) || {};

  if (params.action === 'getDeck' && params.token) {
    const result = apiGetPublishedClientDeckByToken(params.token);
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (params.page === 'deck') {
    const result = apiGetPublishedClientDeckByToken(params.token);
    const tpl = HtmlService.createTemplateFromFile('ClientDeck');
    // HTML-template contextual escaping protects the JSON while it is placed in a textarea.
    // The viewer reads the textarea value and renders all untrusted fields with textContent.
    tpl.deckJson = JSON.stringify(result);
    return tpl.evaluate()
      .setTitle('Client Project Presentation');
  }

  const tpl = HtmlService.createTemplateFromFile('index');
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
  const isAdmin = roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR' || ctx.isAdmin === true;
  const isGlobalViewer = ctx.isGlobalViewer === true || isAdmin;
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
    const assignedByUser = {};
    assignmentRows.forEach(function (a) {
      const assignmentActive = isProjectAssignmentActive_(a);
      if (!assignmentActive || !a.Project_ID) return;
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
        Role_ID: u.Role_ID || '', Assigned_Project_IDs: assignedByUser[String(u.User_ID || '').trim()] || [], Is_Active: u.Is_Active,
        Created_At: u.Created_At || '', Updated_At: u.Updated_At || ''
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

/**
 * Access is granted only for an explicitly Active assignment lifecycle state
 * and an enabled operational flag. Blank status remains compatible with legacy
 * rows; terminal and unknown states fail closed.
 */
function isProjectAssignmentActive_(assignment) {
  if (!assignment || typeof assignment !== 'object') return false;
  const status = String(assignment.Assignment_Status == null ? '' : assignment.Assignment_Status).trim().toLowerCase();
  const statusActive = !status || status === 'active';
  const flagActive = assignment.Is_Active === undefined || assignment.Is_Active === ''
    ? true : isTruthySheetFlag_(assignment.Is_Active);
  return statusActive && flagActive;
}

function getUserAssignedProjectIds_(userId, email) {
  const uid = String(userId || '').trim();
  const mail = String(email || '').trim().toLowerCase();
  return (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (a) {
    const matches = (uid && String(a.User_ID || '').trim() === uid) ||
      (mail && String(a.User_Email || '').trim().toLowerCase() === mail);
    const assignmentActive = isProjectAssignmentActive_(a);
    const active = assignmentActive;
    return matches && active && a.Project_ID;
  }).map(function (a) { return String(a.Project_ID).trim(); })
    .filter(function (id, index, all) { return id && all.indexOf(id) === index; });
}

function syncUserProjectAssignments_(userRecord, requestedProjectIds, actorCtx, transactionTimestamp) {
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
    const assignmentActive = isProjectAssignmentActive_(a);
    const active = assignmentActive;
    return matches && active;
  });
  const activeByProject = {};
  const activeAssignmentCounts = Object.create(null);
  const activeAssignmentIds = Object.create(null);
  activeRows.forEach(function (a) {
    const pid = String(a.Project_ID || '').trim();
    const assignmentId = String(a.Assignment_ID || '').trim();
    if (!pid || !assignmentId) {
      throw new Error('An active Project_Assignments row for this user is missing Project_ID or Assignment_ID; repair the assignment history before changing user assignments.');
    }
    activeAssignmentCounts[pid] = (activeAssignmentCounts[pid] || 0) + 1;
    if (activeAssignmentCounts[pid] > 1) {
      throw new Error('Multiple active Project_Assignments rows exist for this user and project (' + pid + '); resolve the duplicate active assignment before synchronizing user access.');
    }
    if (activeAssignmentIds[assignmentId]) {
      throw new Error('Duplicate active Assignment_ID exists for this user; repair Project_Assignments before synchronizing access: ' + assignmentId);
    }
    activeAssignmentIds[assignmentId] = true;
    activeByProject[pid] = a;
  });
  const now = transactionTimestamp || getNowTimestamp_();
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

function apiCreateUser(userPayload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let createdUserId = '';
  let newUser = null;
  let createdUserAfterImage = null;
  let credentialCreationState = { record: null };
  let credentialCreationAttempted = false;
  let trustedAdminEmailsBefore = null;
  let priorCreateAuditIds = null;
  let createAuditAttempted = false;
  let createdTrustedAdminEmail = '';
  let originalEmailAssignments = [];
  let assignmentAfterImages = null;
  let assignmentSyncAttempted = false;
  try {
    const ctx = assertPermission_('Users_Admin', 'create', null);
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
  if (ctx.isAdmin !== true && /^(admin|administrator)$/i.test(roleName)) throw new Error('Only an Administrator can create an Administrator account.');
  const canonicalRole = normalizeRoleName_(roleName);
  if (REQUIRED_SYSTEM_ROLES.indexOf(canonicalRole) === -1) throw new Error('The selected role is not one of the supported system roles.');

  if ((!email && !wantsPasswordLogin) || !fullName || !roleName) {
    throw new Error('Google email or password-login credentials, Full Name, and Role are required.');
  }

  if (wantsPasswordLogin) ensureHybridAuthTables_();

  // Validate project references before creating the user row so an invalid
  // assignment cannot leave a partially-created account behind.
  const requestedAssignments = Array.isArray(userPayload.assignedProjectIds) ? userPayload.assignedProjectIds : [];
  const knownProjectIds = {};
  (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).forEach(function (p) { knownProjectIds[String(p.Project_ID || '').trim()] = true; });
  requestedAssignments.forEach(function (id) {
    const pid = String(id || '').trim();
    if (pid && !knownProjectIds[pid]) throw new Error('Cannot assign user to unknown Project_ID: ' + pid);
  });

  newUser = {
    User_ID: '',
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

  trustedAdminEmailsBefore = getTrustedAdminEmails_();
  if (email) {
    const assignmentSheet = getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
    if (assignmentSheet) {
      originalEmailAssignments = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [])
        .filter(function (row) { return String(row.User_Email || '').trim().toLowerCase() === email; })
        .map(function (row) { return Object.assign({}, row); });
    }
  }
  assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', originalEmailAssignments);
  insertRecordWithGeneratedId_(DB_CONFIG.TABS.USERS, 'User_ID', 'USR', 3, newUser, function(recordObj, headers, rows) {
    const emailIndex = headers.indexOf('Email');
    if (emailIndex < 0) throw new Error('User Email column is missing.');
    if (email && rows.some(row => String(row[emailIndex] || '').trim().toLowerCase() === email)) throw new Error('A user with email "' + email + '" already exists.');
  });
  createdUserId = newUser.User_ID;
  invalidateTableCache_(DB_CONFIG.TABS.USERS);
  const createdUserMatches = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
    return String(row.User_ID || '').trim() === String(createdUserId).trim();
  });
  if (createdUserMatches.length !== 1) throw new Error('New User_ID is missing or ambiguous after insertion; rollback is unsafe.');
  createdUserAfterImage = Object.assign({}, createdUserMatches[0]);
  if (canonicalRole === 'Administrator') {
    createdTrustedAdminEmail = email;
    addTrustedAdminEmail_(email);
  }
  if (wantsPasswordLogin) {
    credentialCreationAttempted = true;
    createPasswordCredential_(newUser.User_ID, username, initialPassword, credentialCreationState);
  }
  let assignedProjectIds = [];
  assignmentSyncAttempted = true;
  const assignmentUpdateTimestamp = getNowTimestamp_();
  try {
    assignedProjectIds = syncUserProjectAssignments_(newUser, userPayload.assignedProjectIds || [], ctx, assignmentUpdateTimestamp);
  } finally {
    invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
    const allAssignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
    const relatedAfterRows = allAssignmentRows.filter(function (row) {
      return String(row.User_ID || '').trim() === String(newUser.User_ID || '').trim() ||
        (email && String(row.User_Email || '').trim().toLowerCase() === email);
    });
    assertUniqueVisibleRowIds_(relatedAfterRows, 'Assignment_ID', 'New user project assignment after-image');
    assignmentAfterImages = Object.create(null);
    const originalById = Object.create(null);
    originalEmailAssignments.forEach(function (row) {
      originalById[String(row.Assignment_ID || '').trim()] = row;
    });
    const transactionFields = {
      User_ID: true, User_Email: true, Assigned_Role: true, Project_Role: true,
      Assignment_Status: true, Is_Active: true, Last_Updated: true
    };
    const sameValue = function (left, right) {
      return String(left == null ? '' : left) === String(right == null ? '' : right);
    };
    relatedAfterRows.forEach(function (row) {
      const id = String(row.Assignment_ID || '').trim();
      const globalMatches = allAssignmentRows.filter(function (candidate) {
        return String(candidate.Assignment_ID || '').trim() === id;
      });
      if (globalMatches.length !== 1) throw new Error('Assignment_ID is missing or duplicated while capturing new-user rollback after-images: ' + id);
      const original = originalById[id];
      if (original) {
        const originalKeys = Object.keys(original).filter(function (key) {
          return key !== '_rowIndex' && !transactionFields[key];
        }).sort();
        const currentKeys = Object.keys(row).filter(function (key) {
          return key !== '_rowIndex' && !transactionFields[key];
        }).sort();
        if (originalKeys.length !== currentKeys.length || !originalKeys.every(function (key, index) {
          return key === currentKeys[index] && sameValue(row[key], original[key]);
        })) throw new Error('An unrelated assignment field changed during user creation; after-image is unsafe: ' + id);
        const assignmentActive = isProjectAssignmentActive_(original);
        if (assignmentActive) {
          const desired = Array.isArray(userPayload.assignedProjectIds) ? userPayload.assignedProjectIds : [];
          const isDesired = desired.map(function (value) { return String(value || '').trim(); })
            .indexOf(String(original.Project_ID || '').trim()) !== -1;
          const profilePairs = [
            [row.User_ID, original.User_ID, newUser.User_ID],
            [row.User_Email, original.User_Email, email],
            [row.Assigned_Role, original.Assigned_Role, canonicalRole],
            [row.Project_Role, original.Project_Role, canonicalRole],
            [row.Last_Updated, original.Last_Updated, assignmentUpdateTimestamp]
          ];
          const originalActivation = sameValue(row.Assignment_Status, original.Assignment_Status) &&
            sameValue(row.Is_Active, original.Is_Active);
          const expectedActivation = sameValue(row.Assignment_Status, isDesired ? 'Active' : 'Inactive') &&
            sameValue(row.Is_Active, isDesired ? 'TRUE' : 'FALSE');
          if (!profilePairs.every(function (pair) { return sameValue(pair[0], pair[1]) || sameValue(pair[0], pair[2]); }) ||
              (!originalActivation && !expectedActivation)) {
            throw new Error('Existing assignment differs from both before-image and intended new-user sync: ' + id);
          }
        } else if (!sameValue(row.User_ID, original.User_ID) || !sameValue(row.User_Email, original.User_Email) ||
                   !sameValue(row.Assigned_Role, original.Assigned_Role) || !sameValue(row.Project_Role, original.Project_Role) ||
                   !sameValue(row.Assignment_Status, original.Assignment_Status) ||
                   !sameValue(row.Is_Active, original.Is_Active) || !sameValue(row.Last_Updated, original.Last_Updated)) {
          throw new Error('Inactive assignment changed during user creation; after-image is unsafe: ' + id);
        }
      } else {
        const desired = Array.isArray(userPayload.assignedProjectIds) ? userPayload.assignedProjectIds : [];
        const expectedAssignmentFields = {
          User_ID: newUser.User_ID,
          User_Email: email,
          Assigned_Role: canonicalRole,
          Project_Role: canonicalRole,
          Assignment_Status: 'Active',
          Is_Active: 'TRUE',
          Last_Updated: assignmentUpdateTimestamp,
          Assigned_At: assignmentUpdateTimestamp,
          Assignment_Date: assignmentUpdateTimestamp
        };
        const assignmentMismatchFields = Object.keys(expectedAssignmentFields).filter(function (field) {
          // Sheets checkbox cells are read back as booleans even when the
          // inserted value was the text 'TRUE'/'FALSE'. Compare their meaning.
          if (field === 'Is_Active') {
            return isTruthySheetFlag_(row[field]) !== isTruthySheetFlag_(expectedAssignmentFields[field]);
          }
          return !sameValue(row[field], expectedAssignmentFields[field]);
        });
        if (desired.map(function (value) { return String(value || '').trim(); })
            .indexOf(String(row.Project_ID || '').trim()) === -1) {
          assignmentMismatchFields.push('Project_ID');
        }
        if (assignmentMismatchFields.length) {
          throw new Error('New assignment does not match the intended user-creation insert: ' +
            id + ' (mismatched fields: ' + assignmentMismatchFields.join(', ') + ')');
        }
      }
      assignmentAfterImages[id] = Object.assign({}, row);
    });
  }
  priorCreateAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
    return String(row.Action || '') === 'CREATE_USER' &&
      String(row.Module_Name || '') === 'Users_Admin' &&
      String(row.Record_ID || '') === String(newUser.User_ID);
  }).map(function (row) { return String(row.Audit_ID || '').trim(); });
  createAuditAttempted = true;
  writeAuditLog_(ctx, 'CREATE_USER', 'Users_Admin', newUser.User_ID, null, newUser, 'Registered new system user');

  return { success: true, user: newUser, assignedProjectIds: assignedProjectIds };
  } catch (error) {
    // The generated-ID helper mutates newUser before the sheet append. Recover
    // that ID even when the append throws after partially persisting the row.
    if (!createdUserId && newUser && newUser.User_ID) createdUserId = String(newUser.User_ID).trim();
    // User creation spans multiple sheets and Script Properties. If any later
    // step fails, compensate all records created for this new account while
    // the same script lock is still held.
    if (createdUserId) {
      const rollbackErrors = [];
      const attemptRollback = function (label, action) {
        try { action(); }
        catch (rollbackError) {
          rollbackErrors.push(label + ': ' + rollbackError.message);
          Logger.log('User creation rollback step failed (' + label + ') for ' + createdUserId + ': ' + rollbackError.message);
        }
      };

      attemptRollback('project assignments', function () {
        if (!assignmentSyncAttempted) return;
        if (!assignmentAfterImages) throw new Error('Assignment after-images were not captured; cleanup is unsafe.');
        const assignments = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
        const targetEmail = String(userPayload && userPayload.email || '').trim().toLowerCase();
        const originalsById = Object.create(null);
        originalEmailAssignments.forEach(function (row) {
          const id = String(row.Assignment_ID || '').trim();
          if (!id || originalsById[id]) throw new Error('Invalid or duplicate original Assignment_ID; restoration is unsafe.');
          originalsById[id] = row;
        });
        const comparableKeys = function (row) {
          return Object.keys(row || {}).filter(function (key) { return key !== '_rowIndex'; }).sort();
        };
        const sameValue = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const matchesImage = function (left, right) {
          if (!right) return false;
          const leftKeys = comparableKeys(left);
          const rightKeys = comparableKeys(right);
          return leftKeys.length === rightKeys.length && leftKeys.every(function (key, index) {
            return key === rightKeys[index] && sameValue(left[key], right[key]);
          });
        };
        Object.keys(assignmentAfterImages).forEach(function (assignmentId) {
          if (originalsById[assignmentId]) return;
          const matches = assignments.filter(function (row) {
            return String(row.Assignment_ID || '').trim() === assignmentId;
          });
          if (matches.length !== 1 || !matchesImage(matches[0], assignmentAfterImages[assignmentId])) {
            throw new Error('Created assignment is missing, ambiguous, or changed from its transaction after-image: ' + assignmentId);
          }
        });
        const related = assignments.filter(function (row) {
          return String(row.User_ID || '').trim() === createdUserId ||
            (targetEmail && String(row.User_Email || '').trim().toLowerCase() === targetEmail);
        });
        const rowsToDelete = [];
        related.forEach(function (row) {
          const id = String(row.Assignment_ID || '').trim();
          if (!id) throw new Error('New related assignment row has a missing Assignment_ID; cleanup is unsafe.');
          if (!originalsById[id]) {
            if (!matchesImage(row, assignmentAfterImages[id])) {
              throw new Error('Created assignment differs from its transaction after-image; deletion is unsafe: ' + id);
            }
            rowsToDelete.push(id);
          }
        });
        if (rowsToDelete.length) {
          deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', rowsToDelete);
          invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
          const remaining = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (row) {
            return rowsToDelete.indexOf(String(row.Assignment_ID || '').trim()) !== -1;
          });
          if (remaining.length) throw new Error('Created assignment cleanup readback found rows that remain.');
        }
        originalEmailAssignments.forEach(function (original) {
          const id = String(original.Assignment_ID || '').trim();
          const matches = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (row) {
            return String(row.Assignment_ID || '').trim() === id;
          });
          if (matches.length !== 1) throw new Error('Original assignment is missing or ambiguous during rollback: ' + id);
          if (matchesImage(matches[0], original)) return;
          if (!matchesImage(matches[0], assignmentAfterImages[id])) {
            throw new Error('Original assignment differs from its transaction after-image; restoration is unsafe: ' + id);
          }
          const restore = Object.assign({}, original);
          delete restore._rowIndex;
          updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', id, restore);
        });
      });

      attemptRollback('password credentials', function () {
        if (!credentialCreationAttempted) return;
        const expected = credentialCreationState && credentialCreationState.record;
        invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
        const credentials = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
        const related = credentials.filter(function (row) {
          return String(row.User_ID || '').trim() === createdUserId;
        });
        if (!related.length) return;
        if (!expected || !String(expected.Credential_ID || '').trim()) {
          throw new Error('Password credential insert image is unavailable; cleanup is unsafe.');
        }
        const credentialId = String(expected.Credential_ID).trim();
        const matches = credentials.filter(function (row) {
          return String(row.Credential_ID || '').trim() === credentialId;
        });
        if (matches.length !== 1 || related.length !== 1) {
          throw new Error('Created credential identity is missing, duplicated, or accompanied by unexpected rows; cleanup is unsafe.');
        }
        const current = matches[0];
        const currentKeys = Object.keys(current).filter(function (key) { return key !== '_rowIndex'; }).sort();
        const expectedKeys = Object.keys(expected).sort();
        const same = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const credentialMismatchFields = currentKeys.filter(function (key) {
          const expectedValue = Object.prototype.hasOwnProperty.call(expected, key) ? expected[key] : '';
          if (key === 'Is_Active') {
            return isTruthySheetFlag_(current[key]) !== isTruthySheetFlag_(expectedValue);
          }
          return !same(current[key], expectedValue);
        });
        expectedKeys.forEach(function (key) {
          if (currentKeys.indexOf(key) === -1 && credentialMismatchFields.indexOf(key) === -1) {
            credentialMismatchFields.push(key);
          }
        });
        if (credentialMismatchFields.length) {
          // Report field names only. Never expose password salts or hashes in logs/errors.
          throw new Error('Created credential differs from its generated insert image; deletion is unsafe. ' +
            'Mismatched fields: ' + credentialMismatchFields.join(', ') + '.');
        }
        deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', [credentialId]);
        invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
        const remaining = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function (row) {
          return String(row.Credential_ID || '').trim() === credentialId;
        });
        if (remaining.length) throw new Error('Created credential cleanup readback found a row that remains.');
      });

      attemptRollback('failed user creation audit entry', function () {
        if (!createAuditAttempted || !priorCreateAuditIds) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorCreateAuditIds.forEach(function (auditId) { prior[auditId] = true; });
        const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === 'CREATE_USER' &&
            String(row.Module_Name || '') === 'Users_Admin' &&
            String(row.Record_ID || '') === createdUserId &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
      });

      attemptRollback('user profile', function () {
        if (!createdUserAfterImage && !newUser) throw new Error('New user insert image is unavailable; deletion is unsafe.');
        invalidateTableCache_(DB_CONFIG.TABS.USERS);
        const matches = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
          return String(row.User_ID || '').trim() === createdUserId;
        });
        if (matches.length === 0) return;
        if (matches.length !== 1) throw new Error('Created User_ID is ambiguous during rollback; deletion is unsafe.');
        const current = matches[0];
        const same = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        if (createdUserAfterImage) {
          const keys = function (row) {
            return Object.keys(row || {}).filter(function (key) { return key !== '_rowIndex'; }).sort();
          };
          const currentKeys = keys(current);
          const afterKeys = keys(createdUserAfterImage);
          if (currentKeys.length !== afterKeys.length || !currentKeys.every(function (key, index) {
            return key === afterKeys[index] && same(current[key], createdUserAfterImage[key]);
          })) {
            throw new Error('Created user differs from its transaction after-image; deletion is unsafe.');
          }
        } else {
          // insertRecordWithGeneratedId_ may persist the append and then throw
          // before the normal readback. In that case, verify every sheet field
          // against the exact insert payload (all unspecified cells must be blank).
          const currentKeys = Object.keys(current).filter(function (key) { return key !== '_rowIndex'; });
          const matchesInsertPayload = currentKeys.every(function (key) {
            const expected = Object.prototype.hasOwnProperty.call(newUser, key) ? newUser[key] : '';
            return same(current[key], expected);
          });
          if (!matchesInsertPayload) {
            throw new Error('Partially persisted user differs from its generated insert payload; deletion is unsafe.');
          }
        }
        deleteRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', createdUserId);
      });

      if (createdTrustedAdminEmail && trustedAdminEmailsBefore &&
          trustedAdminEmailsBefore.indexOf(createdTrustedAdminEmail) === -1) {
        attemptRollback('trusted Administrator allowlist', function () {
          removeTrustedAdminEmail_(createdTrustedAdminEmail);
        });
      }

      if (rollbackErrors.length) {
        throw new Error('User creation failed and automatic rollback was incomplete. Original error: ' +
          error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
    }
    throw error;
  } finally {
    lock.releaseLock();
  }
}

function apiUpdateUser(userId, payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let rollbackSnapshots = null;
  let priorUpdateAuditIds = null;
  let updateAuditAttempted = false;
  let credentialDisablePatch = null;
  let updatedUserAfterImage = null;
  let assignmentAfterImages = null;
  try {
    // Re-authenticate after acquiring the shared lock so a request authorized
    // before another administrator change cannot continue with stale privileges.
    const ctx = assertAdministrator_();
    ensureHybridAuthTables_();
    if (!userId) throw new Error('User_ID is required.');
    payload = payload || {};

    // Re-read the target while locked; all administrator mutations share this lock.
    invalidateTableCache_(DB_CONFIG.TABS.USERS);
    const existing = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId);
    if (!existing) throw new Error('User not found.');
    const email = String(payload.email !== undefined ? payload.email : existing.Email).trim().toLowerCase();
    const fullName = String(payload.fullName !== undefined ? payload.fullName : existing.Full_Name).trim();
    if (payload.assignedProjectIds !== undefined) {
      const requested = Array.isArray(payload.assignedProjectIds) ? payload.assignedProjectIds : [];
      const known = {};
      (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).forEach(function (p) { known[String(p.Project_ID || '').trim()] = true; });
      requested.forEach(function (id) { const pid = String(id || '').trim(); if (pid && !known[pid]) throw new Error('Cannot assign user to unknown Project_ID: ' + pid); });
    }
    const roleName = normalizeRoleName_(payload.roleName !== undefined ? payload.roleName : existing.Role_Name);
    const department = String(payload.department !== undefined ? payload.department : existing.Department || existing.Department_Or_Team || '').trim();
    const position = String(payload.position !== undefined ? payload.position : existing.Position || '').trim();
    invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
    const credentialMatches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(r => String(r.User_ID || '').trim() === String(userId).trim());
    if (credentialMatches.length > 1) throw new Error('Multiple password credentials are linked to this user; Administrator review is required.');
    const existingCredential = credentialMatches.length === 1 ? credentialMatches[0] : null;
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

    const oldRole = normalizeRoleName_(existing.Role_Name || existing.Role_ID);
    const oldEmail = String(existing.Email || '').trim().toLowerCase();
    if (roleName !== oldRole || email !== oldEmail) assertUserAuthSessionIdentitiesUnique_(userId);
    const targetIsActiveTrustedAdmin = oldRole === 'Administrator' &&
      isTruthySheetFlag_(existing.Is_Active) && isTrustedAdministratorEmail_(oldEmail);
    const removesTrustedAdmin = targetIsActiveTrustedAdmin &&
      (roleName !== 'Administrator' || email !== oldEmail);
    if (removesTrustedAdmin) {
      const activeTrustedAdmins = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (u) {
        return normalizeRoleName_(u.Role_Name || u.Role_ID) === 'Administrator' &&
          isTruthySheetFlag_(u.Is_Active) && isTrustedAdministratorEmail_(u.Email);
      });
      if (activeTrustedAdmins.length <= 1) {
        throw new Error('The last active trusted Administrator cannot be demoted or have their sign-in email changed. Add and verify another trusted Administrator first.');
      }
    }

    // Snapshot every related record that this operation can mutate before the
    // first write. The same ScriptLock remains held through mutation and rollback.
    invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
    const oldAssignments = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (a) {
      const assignmentUserId = String(a.User_ID || '').trim();
      const assignmentEmail = String(a.User_Email || '').trim().toLowerCase();
      return assignmentUserId === String(userId) || assignmentEmail === oldEmail || (email && assignmentEmail === email);
    }).map(function (a) { return Object.assign({}, a); });
    invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
    const oldSessions = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function (r) {
      return String(r.User_ID || '') === String(userId);
    }).map(function (r) { return Object.assign({}, r); });
    const oldCredential = existingCredential ? Object.assign({}, existingCredential) : null;
    let sessionRevocationTimestamp = '';
    let sessionRevocationAttempted = false;
    if (existingCredential && roleName === 'Administrator' && isTruthySheetFlag_(existingCredential.Is_Active)) {
      assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', [existingCredential]);
    }
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', oldAssignments);
    const oldTrustedAdminEmails = getTrustedAdminEmails_().slice();
    rollbackSnapshots = {
      user: Object.assign({}, existing),
      credential: oldCredential,
      sessions: oldSessions,
      assignments: oldAssignments,
      trustedAdminEmails: oldTrustedAdminEmails
    };
    invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
    priorUpdateAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === 'UPDATE_USER' &&
        String(row.Module_Name || '') === 'Users_Admin' &&
        String(row.Record_ID || '') === String(userId);
    }).map(function (row) { return String(row.Audit_ID || '').trim(); });

    try {
      const patch = { Email: email, Full_Name: fullName, Role_Name: roleName, Role_ID: roleName, Department: department, Department_Or_Team: department, Position: position, Updated_At: getNowTimestamp_() };
      const result = updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', userId, patch);
      updatedUserAfterImage = Object.assign({}, result.updated);
      if (roleName === 'Administrator' && existingCredential && isTruthySheetFlag_(existingCredential.Is_Active)) {
        credentialDisablePatch = { Is_Active:'FALSE', Updated_At:getNowTimestamp_() };
        updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', existingCredential.Credential_ID, credentialDisablePatch);
      }
      if (roleName !== oldRole || email !== oldEmail) {
        sessionRevocationTimestamp = getNowTimestamp_();
        sessionRevocationAttempted = true;
        revokeUserAuthSessions_(userId, sessionRevocationTimestamp);
      }
      if (oldRole === 'Administrator' && (roleName !== 'Administrator' || email !== oldEmail)) removeTrustedAdminEmail_(existing.Email);
      if (roleName === 'Administrator') addTrustedAdminEmail_(email);

      // Keep legacy assignment rows in sync when an email address changes.
      let assigned;
      let desiredAssignmentIds = [];
      const assignmentUpdateTimestamp = getNowTimestamp_();
      try {
        (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).forEach(function (a) {
          const belongsToUser = (a.User_ID && String(a.User_ID).trim() === String(userId)) ||
            String(a.User_Email || '').trim().toLowerCase() === oldEmail;
          // Assignment rows are lifecycle records. Profile changes synchronize
          // only currently operational assignments; completed/revoked/removed
          // and unknown lifecycle states remain immutable historical records.
          // Historical assignment snapshots are not rewritten by user-profile edits.
          if (belongsToUser && isProjectAssignmentActive_(a)) {
            updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', a.Assignment_ID, {
              User_ID: userId, User_Email: email, Assigned_Role: roleName,
              Project_Role: roleName, Last_Updated: assignmentUpdateTimestamp
            });
          }
        });
        desiredAssignmentIds = payload.assignedProjectIds !== undefined ? payload.assignedProjectIds : getUserAssignedProjectIds_(userId, email);
        assigned = syncUserProjectAssignments_(result.updated, desiredAssignmentIds, ctx, assignmentUpdateTimestamp);
      } finally {
        // Capture the exact persisted assignment after-images even when a later
        // assignment operation throws after earlier rows have already changed.
        invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
        const allAssignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
        const relatedAfterRows = allAssignmentRows.filter(function (row) {
          const rowUserId = String(row.User_ID || '').trim();
          const rowEmail = String(row.User_Email || '').trim().toLowerCase();
          return rowUserId === String(userId) || rowEmail === oldEmail || (email && rowEmail === email);
        });
        assertUniqueVisibleRowIds_(relatedAfterRows, 'Assignment_ID', 'User project assignment after-image');
        assignmentAfterImages = Object.create(null);
        const originalAssignmentById = Object.create(null);
        rollbackSnapshots.assignments.forEach(function (original) {
          originalAssignmentById[String(original.Assignment_ID || '').trim()] = original;
        });
        const transactionFields = {
          User_ID: true, User_Email: true, Assigned_Role: true, Project_Role: true,
          Assignment_Status: true, Is_Active: true, Last_Updated: true
        };
        const sameValue = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const sameNonTransactionFields = function (current, original) {
          const currentKeys = Object.keys(current || {}).filter(function (key) {
            return key !== '_rowIndex' && !transactionFields[key];
          }).sort();
          const originalKeys = Object.keys(original || {}).filter(function (key) {
            return key !== '_rowIndex' && !transactionFields[key];
          }).sort();
          return currentKeys.length === originalKeys.length && currentKeys.every(function (key, index) {
            return key === originalKeys[index] && sameValue(current[key], original[key]);
          });
        };
        relatedAfterRows.forEach(function (row) {
          const id = String(row.Assignment_ID || '').trim();
          const globalMatches = allAssignmentRows.filter(function (candidate) {
            return String(candidate.Assignment_ID || '').trim() === id;
          });
          if (globalMatches.length !== 1) throw new Error('Assignment_ID is missing or duplicated while capturing rollback after-images: ' + id);
          const original = originalAssignmentById[id];
          if (original) {
            if (!sameNonTransactionFields(row, original)) {
              throw new Error('An unrelated assignment field changed during user update; after-image is unsafe: ' + id);
            }
            const originalUserId = String(original.User_ID || '').trim();
            const originalEmail = String(original.User_Email || '').trim().toLowerCase();
            const directMatch = originalUserId === String(userId) || originalEmail === oldEmail;
            const assignmentActive = isProjectAssignmentActive_(original);
            const helperMatch = directMatch || originalEmail === email;
            const activeHelperMatch = helperMatch && assignmentActive;
            const shouldUpdateProfileFields = directMatch || activeHelperMatch;
            if (shouldUpdateProfileFields) {
              const profilePairs = [
                [row.User_ID, original.User_ID, userId],
                [String(row.User_Email || '').trim().toLowerCase(), String(original.User_Email || '').trim().toLowerCase(), email],
                [row.Assigned_Role, original.Assigned_Role, roleName],
                [row.Project_Role, original.Project_Role, roleName],
                [row.Last_Updated, original.Last_Updated, assignmentUpdateTimestamp]
              ];
              if (!profilePairs.every(function (pair) { return sameValue(pair[0], pair[1]) || sameValue(pair[0], pair[2]); })) {
                throw new Error('Assignment profile fields differ from both before-image and intended patch: ' + id);
              }
            } else if (!sameValue(row.User_ID, original.User_ID) ||
                       !sameValue(row.User_Email, original.User_Email) ||
                       !sameValue(row.Assigned_Role, original.Assigned_Role) ||
                       !sameValue(row.Project_Role, original.Project_Role) ||
                       !sameValue(row.Assignment_Status, original.Assignment_Status) ||
                       !sameValue(row.Is_Active, original.Is_Active) ||
                       !sameValue(row.Last_Updated, original.Last_Updated)) {
              throw new Error('An unmodified assignment row changed during user update; after-image is unsafe: ' + id);
            }
            if (activeHelperMatch) {
              const desiredForProject = (Array.isArray(desiredAssignmentIds) ? desiredAssignmentIds : [])
                .map(function (value) { return String(value || '').trim(); }).indexOf(String(original.Project_ID || '').trim()) !== -1;
              const expectedStatus = desiredForProject ? 'Active' : 'Inactive';
              const expectedFlag = desiredForProject ? 'TRUE' : 'FALSE';
              const originalActivation = sameValue(row.Assignment_Status, original.Assignment_Status) &&
                sameValue(row.Is_Active, original.Is_Active);
              const expectedActivation = sameValue(row.Assignment_Status, expectedStatus) &&
                sameValue(row.Is_Active, expectedFlag);
              if (!originalActivation && !expectedActivation) {
                throw new Error('Assignment activation fields differ from both before-image and intended patch: ' + id);
              }
            } else if (!sameValue(row.Assignment_Status, original.Assignment_Status) ||
                       !sameValue(row.Is_Active, original.Is_Active)) {
              throw new Error('Assignment activation fields changed outside the intended user-update patch: ' + id);
            }
          } else {
            if (!sameValue(row.User_ID, userId) ||
                !sameValue(String(row.User_Email || '').trim().toLowerCase(), email) ||
                !sameValue(row.Assigned_Role, roleName) || !sameValue(row.Project_Role, roleName) ||
                !sameValue(row.Assignment_Status, 'Active') || !sameValue(row.Is_Active, 'TRUE') ||
                !sameValue(row.Last_Updated, assignmentUpdateTimestamp) ||
                !sameValue(row.Assigned_At, assignmentUpdateTimestamp) ||
                !sameValue(row.Assignment_Date, assignmentUpdateTimestamp) ||
                (Array.isArray(desiredAssignmentIds) &&
                 desiredAssignmentIds.map(function (value) { return String(value || '').trim(); })
                   .indexOf(String(row.Project_ID || '').trim()) === -1)) {
              throw new Error('New assignment does not match the intended user-update insert: ' + id);
            }
          }
          assignmentAfterImages[id] = Object.assign({}, row);
        });
      }
      updateAuditAttempted = true;
      writeAuditLog_(ctx, 'UPDATE_USER', 'Users_Admin', userId, result.previous, result.updated, 'Updated user profile and project assignments');
      return { success: true, user: result.updated, assignedProjectIds: assigned };
    } catch (error) {
      const rollbackErrors = [];
      function attemptRollback(label, action) {
        try { action(); } catch (rollbackError) {
          rollbackErrors.push(label + ': ' + rollbackError.message);
        }
      }

      attemptRollback('user profile', function () {
        if (!updatedUserAfterImage) return;
        invalidateTableCache_(DB_CONFIG.TABS.USERS);
        const matches = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
          return String(row.User_ID || '').trim() === String(userId || '').trim();
        });
        if (matches.length !== 1) throw new Error('User_ID is missing or ambiguous during rollback; restoration is unsafe');
        const current = matches[0];
        const comparableKeys = function (row) {
          return Object.keys(row || {}).filter(function (key) { return key !== '_rowIndex'; }).sort();
        };
        const sameValue = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const matchesImage = function (left, right) {
          const leftKeys = comparableKeys(left);
          const rightKeys = comparableKeys(right);
          return leftKeys.length === rightKeys.length && leftKeys.every(function (key, index) {
            return key === rightKeys[index] && sameValue(left[key], right[key]);
          });
        };
        if (matchesImage(current, rollbackSnapshots.user)) return;
        if (!matchesImage(current, updatedUserAfterImage)) {
          throw new Error('User profile differs from the attempted update after-image; restoration is unsafe');
        }
        const restore = Object.assign({}, rollbackSnapshots.user);
        delete restore._rowIndex;
        updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', userId, restore);
      });

      if (rollbackSnapshots.credential) {
        attemptRollback('password credential', function () {
          if (!credentialDisablePatch) return;
          const original = rollbackSnapshots.credential;
          invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
          const matches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function(row) {
            return String(row.Credential_ID || '').trim() === String(original.Credential_ID || '').trim();
          });
          if (matches.length !== 1) throw new Error('Credential_ID is missing or ambiguous during rollback; restoration is unsafe');
          const current = matches[0];
          if (String(current.User_ID || '').trim() !== String(userId || '').trim()) {
            throw new Error('Credential_ID now belongs to another user; restoration is unsafe');
          }
          const changedKeys = Object.keys(credentialDisablePatch);
          const changedMap = Object.create(null);
          changedKeys.forEach(function(key) { changedMap[key] = true; });
          const originalKeys = Object.keys(original).filter(function(key) { return key !== '_rowIndex' && !changedMap[key]; }).sort();
          const currentKeys = Object.keys(current).filter(function(key) { return key !== '_rowIndex' && !changedMap[key]; }).sort();
          const same = function(left, right) {
            return String(left == null ? '' : left) === String(right == null ? '' : right);
          };
          const unchangedFieldsMatch = originalKeys.length === currentKeys.length &&
            originalKeys.every(function(key, index) {
              return key === currentKeys[index] && same(current[key], original[key]);
            });
          if (!unchangedFieldsMatch) throw new Error('Credential record differs from the user-update before-image; restoration is unsafe');
          const restorePatch = {};
          changedKeys.forEach(function(key) {
            if (!same(current[key], original[key]) && !same(current[key], credentialDisablePatch[key])) {
              throw new Error('Credential field ' + key + ' changed after the attempted user update; restoration is unsafe');
            }
            if (!same(current[key], original[key])) restorePatch[key] = original[key];
          });
          if (Object.keys(restorePatch).length) {
            updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', original.Credential_ID, restorePatch);
          }
        });
      }

      attemptRollback('authentication sessions', function () {
        if (!sessionRevocationAttempted) return;
        const rowErrors = [];
        rollbackSnapshots.sessions.forEach(function (session) {
          const sessionId = String(session.Session_ID || '').trim();
          try {
            if (!sessionId) throw new Error('Session_ID is missing from rollback snapshot');
            invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
            const matches = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function (row) {
              return String(row.Session_ID || '').trim() === sessionId;
            });
            if (matches.length > 1) throw new Error('Duplicate Session_ID; restoration is unsafe');
            if (matches.length !== 1) throw new Error('Session disappeared during rollback; restoration is unsafe');
            const currentSession = matches[0];
            assertAuthSessionRollbackMatchesBeforeImage_(currentSession, session, userId);
            const currentRevokedAt = String(currentSession.Revoked_At || '');
            const originalRevokedAt = String(session.Revoked_At || '');
            if (currentRevokedAt !== originalRevokedAt) {
              if (!sessionRevocationTimestamp || currentRevokedAt !== sessionRevocationTimestamp) {
                throw new Error('Session revocation timestamp changed after the attempted write; restoration is unsafe');
              }
              updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionId, {
                Revoked_At: session.Revoked_At || ''
              });
            }
          } catch (rowError) {
            rowErrors.push((sessionId || '[missing Session_ID]') + ': ' +
              String(rowError && rowError.message || rowError));
          }
        });
        if (rowErrors.length) throw new Error('Session restoration errors: ' + rowErrors.join(' | '));
      });

      attemptRollback('project assignments', function () {
        const rowErrors = [];
        const originalById = Object.create(null);
        rollbackSnapshots.assignments.forEach(function (row) {
          const id = String(row.Assignment_ID || '').trim();
          if (!id || originalById[id]) rowErrors.push('Invalid or duplicate Assignment_ID in rollback snapshot: ' + (id || '[missing]'));
          else originalById[id] = row;
        });
        const comparableKeys = function (row) {
          return Object.keys(row || {}).filter(function (key) { return key !== '_rowIndex'; }).sort();
        };
        const sameValue = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const matchesImage = function (left, right) {
          if (!right) return false;
          const leftKeys = comparableKeys(left);
          const rightKeys = comparableKeys(right);
          return leftKeys.length === rightKeys.length && leftKeys.every(function (key, index) {
            return key === rightKeys[index] && sameValue(left[key], right[key]);
          });
        };

        // A failed cleanup must not prevent attempts to restore the original
        // assignment snapshots; only exact transaction after-images are eligible.
        try {
          if (!assignmentAfterImages) throw new Error('Assignment after-images were not captured; cleanup is unsafe.');
          invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
          const currentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
          Object.keys(assignmentAfterImages).forEach(function (assignmentId) {
            if (originalById[assignmentId]) return;
            const matches = currentRows.filter(function (row) {
              return String(row.Assignment_ID || '').trim() === assignmentId;
            });
            if (matches.length !== 1 || !matchesImage(matches[0], assignmentAfterImages[assignmentId])) {
              throw new Error('Created assignment is missing, ambiguous, or changed from its transaction after-image: ' + assignmentId);
            }
          });
          const currentRelated = currentRows.filter(function (row) {
            const rowId = String(row.User_ID || '').trim();
            const rowEmail = String(row.User_Email || '').trim().toLowerCase();
            return rowId === String(userId) || rowEmail === oldEmail || (email && rowEmail === email);
          });
          const createdRows = currentRelated.filter(function (row) {
            return !originalById[String(row.Assignment_ID || '').trim()];
          });
          const createdIds = [];
          createdRows.forEach(function (row) {
            const id = String(row.Assignment_ID || '').trim();
            if (!id) throw new Error('New related assignment row has a missing Assignment_ID; cleanup is unsafe.');
            if (!assignmentAfterImages[id] || !matchesImage(row, assignmentAfterImages[id])) {
              throw new Error('Created assignment differs from its transaction after-image; deletion is unsafe: ' + id);
            }
            createdIds.push(id);
          });
          if (createdIds.length) {
            deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', createdIds);
            invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
            const remainingCreated = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (row) {
              return createdIds.indexOf(String(row.Assignment_ID || '').trim()) !== -1;
            });
            if (remainingCreated.length) {
              throw new Error('Created assignment cleanup readback found ' + remainingCreated.length + ' row(s) that remain after deletion.');
            }
          }
        } catch (cleanupError) {
          rowErrors.push('Created assignment cleanup: ' + String(cleanupError && cleanupError.message || cleanupError));
        }

        rollbackSnapshots.assignments.forEach(function (row) {
          const id = String(row.Assignment_ID || '').trim();
          try {
            if (!id) throw new Error('Assignment_ID is missing from rollback snapshot');
            invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
            const matches = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (candidate) {
              return String(candidate.Assignment_ID || '').trim() === id;
            });
            if (matches.length > 1) throw new Error('Duplicate Assignment_ID; restoration is unsafe');
            if (matches.length === 0) throw new Error('Assignment disappeared during rollback; restoration is unsafe');
            const current = matches[0];
            if (matchesImage(current, row)) return;
            if (!assignmentAfterImages || !matchesImage(current, assignmentAfterImages[id])) {
              throw new Error('Assignment differs from its transaction after-image; restoration is unsafe');
            }
            const restore = Object.assign({}, row);
            delete restore._rowIndex;
            updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', id, restore);
          } catch (rowError) {
            rowErrors.push((id || '[missing Assignment_ID]') + ': ' +
              String(rowError && rowError.message || rowError));
          }
        });
        if (rowErrors.length) throw new Error('Assignment restoration errors: ' + rowErrors.join(' | '));
      });

      attemptRollback('trusted Administrator allowlist', function () {
        setTrustedAdminEmails_(rollbackSnapshots.trustedAdminEmails);
      });
      attemptRollback('failed user update audit entry', function () {
        if (!updateAuditAttempted || !priorUpdateAuditIds) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorUpdateAuditIds.forEach(function (auditId) { prior[auditId] = true; });
        const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === 'UPDATE_USER' &&
            String(row.Module_Name || '') === 'Users_Admin' &&
            String(row.Record_ID || '') === String(userId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
      });

      if (rollbackErrors.length) {
        throw new Error('User update failed and automatic rollback was incomplete. Original error: ' +
          error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
  } finally {
    lock.releaseLock();
  }
}
function assertAuthSessionRollbackMatchesBeforeImage_(currentRow, snapshotRow, userId) {
  if (String(currentRow.User_ID || '').trim() !== String(userId || '').trim()) {
    throw new Error('Session_ID now belongs to a different user; restoration is unsafe');
  }
  const expectedKeys = Object.keys(snapshotRow).filter(function (key) {
    return key !== '_rowIndex' && key !== 'Revoked_At';
  }).sort();
  const currentKeys = Object.keys(currentRow).filter(function (key) {
    return key !== '_rowIndex' && key !== 'Revoked_At';
  }).sort();
  const matchesBeforeImage = expectedKeys.length === currentKeys.length &&
    expectedKeys.every(function (key, index) {
      return key === currentKeys[index] &&
        String(currentRow[key] == null ? '' : currentRow[key]) ===
        String(snapshotRow[key] == null ? '' : snapshotRow[key]);
    });
  if (!matchesBeforeImage) {
    throw new Error('Session record differs from the revocation before-image; restoration is unsafe');
  }
  return true;
}

function apiAdminResetPassword(userId, newPassword) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ctx = assertAdministrator_();
    const user = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', userId);
    if (!user) throw new Error('User not found.');
    if (normalizeRoleName_(user.Role_Name || user.Role_ID) === 'Administrator') throw new Error('Administrator accounts must use Google authentication.');
    if (String(newPassword || '').length < 12) throw new Error('Password must be at least 12 characters.');
    const creds = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
    const credentialMatches = creds.filter(r => String(r.User_ID || '').trim() === String(userId || '').trim());
    if (credentialMatches.length === 0) throw new Error('This user does not have a password login.');
    if (credentialMatches.length !== 1) throw new Error('Multiple password credentials are linked to this user; Administrator review is required.');
    const credential = credentialMatches[0];
    if (!isTruthySheetFlag_(credential.Is_Active) || !String(credential.Username || '').trim()) {
      throw new Error('This account does not have an active, complete username/password login.');
    }
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', [credential]);
    assertUserAuthSessionIdentitiesUnique_(userId);
    const oldCredential = Object.assign({}, credential);
    const oldSessions = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function(row) {
      return String(row.User_ID || '') === String(userId);
    }).map(function(row) { return Object.assign({}, row); });
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === 'RESET_PASSWORD' &&
        String(row.Module_Name || '') === 'Users_Admin' &&
        String(row.Record_ID || '') === String(userId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    let resetAuditAttempted = false;
    let resetCredentialPatch = null;
    let sessionRevocationTimestamp = '';
    let sessionRevocationAttempted = false;
    try {
      const salt = authRandomToken_();
      resetCredentialPatch = {
        Password_Salt: salt,
        Password_Hash: hashPassword_(newPassword, salt),
        Failed_Attempts: 0,
        Locked_Until: '',
        Updated_At: getNowTimestamp_()
      };
      updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', credential.Credential_ID, resetCredentialPatch);
      invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
      const updatedCredentialMatches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function (row) {
        return String(row.Credential_ID || '').trim() === String(oldCredential.Credential_ID || '').trim();
      });
      if (updatedCredentialMatches.length !== 1) throw new Error('Password reset credential read-back is missing or ambiguous.');
      const updatedCredential = updatedCredentialMatches[0];
      const resetFieldMap = Object.create(null);
      Object.keys(resetCredentialPatch).forEach(function (key) { resetFieldMap[key] = true; });
      const originalKeys = Object.keys(oldCredential).filter(function (key) { return key !== '_rowIndex'; }).sort();
      const updatedKeys = Object.keys(updatedCredential).filter(function (key) { return key !== '_rowIndex'; }).sort();
      const credentialMismatches = originalKeys.filter(function (key, index) {
        const expected = Object.prototype.hasOwnProperty.call(resetCredentialPatch, key)
          ? resetCredentialPatch[key] : oldCredential[key];
        return updatedKeys[index] !== key ||
          String(updatedCredential[key] == null ? '' : updatedCredential[key]) !== String(expected == null ? '' : expected);
      });
      if (originalKeys.length !== updatedKeys.length || credentialMismatches.length) {
        throw new Error('Password reset credential read-back did not match the intended after-image: ' + credentialMismatches.join(', '));
      }
      sessionRevocationTimestamp = getNowTimestamp_();
      sessionRevocationAttempted = true;
      revokeUserAuthSessions_(userId, sessionRevocationTimestamp);
      resetAuditAttempted = true;
      writeAuditLog_(ctx, 'RESET_PASSWORD', 'Users_Admin', userId, null, { Password_Reset: true }, 'Administrator reset password');
      return { success: true };
    } catch (error) {
      const rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('password credential', function() {
        if (!resetCredentialPatch) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUTH_CREDENTIALS);
        const currentMatches = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function(row) {
          return String(row.Credential_ID || '').trim() === String(oldCredential.Credential_ID || '').trim();
        });
        if (currentMatches.length !== 1) throw new Error('Credential_ID is missing or ambiguous during rollback; restoration is unsafe');
        const current = currentMatches[0];
        if (String(current.User_ID || '').trim() !== String(userId || '').trim()) {
          throw new Error('Credential_ID now belongs to another user; restoration is unsafe');
        }
        const resetFields = Object.keys(resetCredentialPatch);
        const originalKeys = Object.keys(oldCredential).filter(function(key) { return key !== '_rowIndex'; }).sort();
        const currentKeys = Object.keys(current).filter(function(key) { return key !== '_rowIndex'; }).sort();
        const resetFieldMap = Object.create(null);
        resetFields.forEach(function(key) { resetFieldMap[key] = true; });
        const unchangedFieldsMatch = originalKeys.filter(function(key) { return !resetFieldMap[key]; }).length ===
          currentKeys.filter(function(key) { return !resetFieldMap[key]; }).length &&
          originalKeys.filter(function(key) { return !resetFieldMap[key]; }).every(function(key) {
            return currentKeys.indexOf(key) !== -1 &&
              String(current[key] == null ? '' : current[key]) === String(oldCredential[key] == null ? '' : oldCredential[key]);
          });
        if (!unchangedFieldsMatch) throw new Error('Credential record differs from the password-reset before-image; restoration is unsafe');
        const restorePatch = {};
        resetFields.forEach(function(key) {
          const originalValue = oldCredential[key];
          const currentValue = current[key];
          const expectedValue = resetCredentialPatch[key];
          const same = function(left, right) {
            return String(left == null ? '' : left) === String(right == null ? '' : right);
          };
          if (!same(currentValue, originalValue) && !same(currentValue, expectedValue)) {
            throw new Error('Credential field ' + key + ' changed after the attempted reset; restoration is unsafe');
          }
          if (!same(currentValue, originalValue)) restorePatch[key] = originalValue;
        });
        if (Object.keys(restorePatch).length) {
          updateRecordById_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', oldCredential.Credential_ID, restorePatch);
        }
      });
      attempt('auth sessions', function() {
        if (!sessionRevocationAttempted) return;
        const sessionErrors = [];
        const snapshotIds = Object.create(null);
        oldSessions.forEach(function(row) {
          const id = String(row.Session_ID || '').trim();
          if (!id || snapshotIds[id]) sessionErrors.push('Invalid or duplicate Session_ID in rollback snapshot: ' + (id || '[missing]'));
          else snapshotIds[id] = true;
        });

        // Remove sessions created while the new credential was temporarily active.
        // Isolate each cleanup failure and continue restoring every original session.
        try {
          invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
          const current = getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || [];
          const created = current.filter(function(row) {
            return String(row.User_ID || '') === String(userId) &&
              !snapshotIds[String(row.Session_ID || '').trim()];
          });
          created.forEach(function(row) {
            const id = String(row.Session_ID || '').trim();
            try {
              if (!id) throw new Error('Session_ID is missing');
              deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', [id]);
            } catch (deleteError) {
              sessionErrors.push('New session ' + (id || '[missing]') + ' cleanup: ' +
                String(deleteError && deleteError.message || deleteError));
            }
          });
        } catch (scanError) {
          sessionErrors.push('New session scan: ' + String(scanError && scanError.message || scanError));
        }

        oldSessions.forEach(function(row) {
          const id = String(row.Session_ID || '').trim();
          try {
            if (!id) throw new Error('Session_ID is missing from rollback snapshot');
            invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
            const matches = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function(currentRow) {
              return String(currentRow.Session_ID || '').trim() === id;
            });
            if (matches.length > 1) throw new Error('Duplicate Session_ID; restoration is unsafe');
            if (matches.length !== 1) throw new Error('Session disappeared during rollback; restoration is unsafe');
            const currentSession = matches[0];
            assertAuthSessionRollbackMatchesBeforeImage_(currentSession, row, userId);
            const currentRevokedAt = String(currentSession.Revoked_At || '');
            const originalRevokedAt = String(row.Revoked_At || '');
            if (currentRevokedAt !== originalRevokedAt) {
              if (currentRevokedAt !== sessionRevocationTimestamp) {
                throw new Error('Session revocation timestamp changed after the attempted write; restoration is unsafe');
              }
              updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', id, {
                Revoked_At: row.Revoked_At || ''
              });
            }
          } catch (restoreError) {
            sessionErrors.push('Prior session ' + (id || '[missing]') + ' restoration: ' +
              String(restoreError && restoreError.message || restoreError));
          }
        });
        if (sessionErrors.length) throw new Error('Session rollback errors: ' + sessionErrors.join(' | '));
      });
      attempt('failed reset audit', function() {
        if (!resetAuditAttempted) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === 'RESET_PASSWORD' &&
            String(row.Module_Name || '') === 'Users_Admin' &&
            String(row.Record_ID || '') === String(userId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Password reset failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    lock.releaseLock();
  }
}
function assertUserDeletionHasNoGovernedReferences_(userId, emailValue) {
  const id = String(userId || '').trim();
  const email = String(emailValue || '').trim().toLowerCase();
  if (!id) throw new Error('User_ID is required for account-reference validation.');
  const checks = [
    [DB_CONFIG.TABS.TASKS, ['Assigned_To_User_ID'], ['Assigned_To_Email'], 'Task assignee'],
    [DB_CONFIG.TABS.UNIFIED_ACTIONS, ['Owner_User_ID'], ['Owner_Email'], 'Unified Action owner'],
    [DB_CONFIG.TABS.QUALITY_ACTIONS, ['Owner_User_ID'], ['Owner_Email'], 'Quality Action owner']
  ];
  checks.forEach(function (entry) {
    const tabName = entry[0];
    if (!tabName) return;
    const rows = typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
    const referencesUser = rows.some(function (row) {
      const idMatch = entry[1].some(function (field) { return String(row[field] || '').trim() === id; });
      const emailMatch = email && entry[2].some(function (field) {
        return String(row[field] || '').trim().toLowerCase() === email;
      });
      return idMatch || emailMatch;
    });
    if (referencesUser) {
      throw new Error('Cannot permanently delete this user while a ' + entry[3] +
        ' record references the account; reassign the governed record first or deactivate the user instead.');
    }
  });
  // Project_Assignments is lifecycle history, not disposable login metadata.
  // A user with any assignment history must be deactivated rather than hard-deleted.
  const assignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
  const hasAssignmentHistory = assignmentRows.some(function (row) {
    return String(row.User_ID || '').trim() === id ||
      (email && String(row.User_Email || '').trim().toLowerCase() === email);
  });
  if (hasAssignmentHistory) {
    throw new Error('Cannot permanently delete this user while project assignment history exists; deactivate the user instead so assignment history is preserved.');
  }
  const approvalTab = DB_CONFIG.TABS.CHANGE_APPROVALS;
  if (approvalTab && email) {
    const approvals = typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(approvalTab) || []) : (getTableRecords_(approvalTab) || []);
    const pendingAssignment = approvals.some(function (row) {
      const assignedTo = String(row.Assigned_To || '').trim().toLowerCase();
      const status = String(row.Status || 'Pending').trim().toLowerCase();
      return assignedTo === email && status === 'pending';
    });
    if (pendingAssignment) {
      throw new Error('Cannot permanently delete this user while a pending Change Approval is assigned to the account; delegate or reassign the approval first or deactivate the user instead.');
    }
  }
  return true;
}

function apiAdminDeleteUser(userId, confirmationText) {
  let ctx;
  const id = String(userId || '').trim();
  if (!id) throw new Error('User_ID is required.');
  if (String(confirmationText || '').trim() !== id) throw new Error('Deletion was not confirmed. Enter the exact User ID.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let deletionSnapshots = null;
  try {
    // Refresh caller authorization after acquiring the lock shared by all admin mutations.
    ctx = assertAdministrator_();
    ensureHybridAuthTables_();
    const actorId = String(ctx.user && ctx.user.userId || '').trim();
    if (actorId && actorId === id) throw new Error('You cannot delete your own Administrator account.');

    // Re-read and validate under the same lock as deletion. In particular,
    // checking the last trusted Administrator outside this lock permits two
    // concurrent requests to each remove one of the final two administrators.
    const target = findRecordRowById_(DB_CONFIG.TABS.USERS, 'User_ID', id);
    if (!target) throw new Error('User not found. Refresh the user list and try again.');
    // Preserve cross-module assignee/owner foreign keys before removing the user profile.
    assertUserDeletionHasNoGovernedReferences_(id, target.Email);
    const targetRole = normalizeRoleName_(target.Role_Name || target.Role_ID);
    if (targetRole === 'Administrator' && isTruthySheetFlag_(target.Is_Active) && isTrustedAdministratorEmail_(target.Email)) {
      const activeAdmins = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (u) {
        return normalizeRoleName_(u.Role_Name || u.Role_ID) === 'Administrator' &&
          isTruthySheetFlag_(u.Is_Active) && isTrustedAdministratorEmail_(u.Email);
      });
      if (activeAdmins.length <= 1) {
        throw new Error('The last active Administrator cannot be deleted. Add and verify another trusted Administrator first.');
      }
    }

    const targetEmail = String(target.Email || '').trim().toLowerCase();
    // Capture all records before the first destructive write. If any later
    // delete or allowlist update fails, the original account can be restored.
    const userSnapshot = Object.assign({}, target);
    const credentialSnapshots = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function (r) {
      return String(r.User_ID || '').trim() === id;
    }).map(function (r) { return Object.assign({}, r); });
    if (credentialSnapshots.length > 1) throw new Error('Multiple password credentials are linked to this user; Administrator review is required before deletion.');
    const sessionSnapshots = assertUserAuthSessionIdentitiesUnique_(id).map(function (r) {
      return Object.assign({}, r);
    });
    const assignmentSnapshots = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (r) {
      return String(r.User_ID || '').trim() === id ||
        (targetEmail && String(r.User_Email || '').trim().toLowerCase() === targetEmail);
    }).map(function (r) { return Object.assign({}, r); });
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', credentialSnapshots);
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionSnapshots);
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignmentSnapshots);
    const trustedAdminEmails = getTrustedAdminEmails_().slice();
    const priorDeleteAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (r) {
      return String(r.Action || '') === 'DELETE_USER' &&
        String(r.Module_Name || '') === 'Users_Admin' &&
        String(r.Record_ID || '') === id;
    }).map(function (r) { return String(r.Audit_ID || '').trim(); });
    deletionSnapshots = {
      user: userSnapshot,
      credentials: credentialSnapshots,
      sessions: sessionSnapshots,
      assignments: assignmentSnapshots,
      trustedAdminEmails: trustedAdminEmails,
      priorDeleteAuditIds: priorDeleteAuditIds
    };

    try {
      // Audit before removing the profile; the audit history is retained.
      writeAuditLog_(ctx, 'DELETE_USER', 'Users_Admin', id, userSnapshot, null,
        'Administrator permanently deleted user account and related access records');

      // Revoke active sessions first, then remove credential records.
      deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID',
        sessionSnapshots.map(function (r) { return r.Session_ID; }));

      deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID',
        credentialSnapshots.map(function (r) { return r.Credential_ID; }));

      deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID',
        assignmentSnapshots.map(function (r) { return r.Assignment_ID; }));

      // Verify every related access record is absent before deleting the user
      // profile or reporting success. This also catches records omitted from a
      // snapshot because of malformed/whitespace-padded ownership values.
      const remainingSessions = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function (row) {
        return String(row.User_ID || '').trim() === id;
      });
      if (remainingSessions.length) {
        throw new Error('Authentication session deletion could not be verified; related sessions remain.');
      }
      const remainingCredentials = (getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || []).filter(function (row) {
        return String(row.User_ID || '').trim() === id;
      });
      if (remainingCredentials.length) {
        throw new Error('Password credential deletion could not be verified; related credentials remain.');
      }
      const remainingAssignments = (getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || []).filter(function (row) {
        return String(row.User_ID || '').trim() === id ||
          (targetEmail && String(row.User_Email || '').trim().toLowerCase() === targetEmail);
      });
      if (remainingAssignments.length) {
        throw new Error('Project assignment deletion could not be verified; related assignments remain.');
      }

      deleteRecordsByIds_(DB_CONFIG.TABS.USERS, 'User_ID', [id]);
      // Do not report success unless a fresh read confirms the profile is absent.
      // This catches silent no-op deletions before the transaction can commit.
      const remainingUserRows = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
        return String(row.User_ID || '').trim() === id;
      });
      if (remainingUserRows.length) {
        throw new Error('User profile deletion could not be verified; the account remains in the Users table.');
      }
      if (targetRole === 'Administrator') removeTrustedAdminEmail_(target.Email);
    } catch (error) {
      const rollbackErrors = [];
      function attemptRollback(label, action) {
        try { action(); } catch (rollbackError) {
          rollbackErrors.push(label + ': ' + rollbackError.message);
        }
      }
      function restoreRows(tabName, idColumn, snapshots) {
        const rowErrors = [];
        const restoredIds = Object.create(null);
        snapshots.forEach(function (row) {
          const recordId = String(row[idColumn] || '').trim();
          if (!recordId) {
            rowErrors.push('Cannot restore a record without ' + idColumn + ' in ' + tabName);
            return;
          }
          if (restoredIds[recordId]) {
            rowErrors.push('Duplicate snapshot ' + idColumn + ' "' + recordId + '" in ' + tabName);
            return;
          }
          restoredIds[recordId] = true;
          try {
            // Re-read after each attempted restoration; prior writes may have
            // persisted even if their RPC surfaced an error.
            invalidateTableCache_(tabName);
            const currentRows = (getTableRecords_(tabName) || []).filter(function (candidate) {
              return String(candidate[idColumn] || '').trim() === recordId;
            });
            if (currentRows.length > 1) {
              throw new Error('Duplicate current ' + idColumn + ' "' + recordId + '"; restoration is unsafe');
            }
            if (currentRows.length === 1) {
              const expectedKeys = Object.keys(row).filter(function (key) { return key !== '_rowIndex'; }).sort();
              const currentKeys = Object.keys(currentRows[0]).filter(function (key) { return key !== '_rowIndex'; }).sort();
              const matchesBeforeImage = expectedKeys.length === currentKeys.length &&
                expectedKeys.every(function (key, index) {
                  return key === currentKeys[index] &&
                    String(currentRows[0][key] == null ? '' : currentRows[0][key]) ===
                    String(row[key] == null ? '' : row[key]);
                });
              if (!matchesBeforeImage) {
                throw new Error('Existing ' + idColumn + ' "' + recordId +
                  '" differs from deletion before-image; restoration is unsafe');
              }
              // The original row is already present; do not overwrite a same-ID replacement.
            } else {
              insertRecords_(tabName, [row]);
            }
          } catch (rowError) {
            rowErrors.push(idColumn + ' "' + recordId + '": ' +
              String(rowError && rowError.message || rowError));
          }
        });
        if (rowErrors.length) {
          throw new Error('One or more records could not be restored in ' + tabName + ': ' + rowErrors.join(' | '));
        }
      }

      attemptRollback('user profile', function () {
        restoreRows(DB_CONFIG.TABS.USERS, 'User_ID', [deletionSnapshots.user]);
      });
      attemptRollback('authentication credentials', function () {
        restoreRows(DB_CONFIG.TABS.AUTH_CREDENTIALS, 'Credential_ID', deletionSnapshots.credentials);
      });
      attemptRollback('authentication sessions', function () {
        restoreRows(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', deletionSnapshots.sessions);
      });
      attemptRollback('project assignments', function () {
        restoreRows(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', deletionSnapshots.assignments);
      });
      attemptRollback('trusted Administrator allowlist', function () {
        setTrustedAdminEmails_(deletionSnapshots.trustedAdminEmails);
      });
      attemptRollback('failed deletion audit entry', function () {
        // The audit append may have persisted before its Sheets call threw.
        // Bypass any pre-append cache so compensation sees the actual rows.
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const priorIds = {};
        deletionSnapshots.priorDeleteAuditIds.forEach(function (auditId) { priorIds[auditId] = true; });
        const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (r) {
          return String(r.Action || '') === 'DELETE_USER' &&
            String(r.Module_Name || '') === 'Users_Admin' &&
            String(r.Record_ID || '') === id &&
            !priorIds[String(r.Audit_ID || '').trim()];
        }).map(function (r) { return r.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
      });

      if (rollbackErrors.length) {
        throw new Error('User deletion failed and automatic rollback was incomplete. Original error: ' +
          error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
  } finally {
    lock.releaseLock();
  }

  return { success: true, deletedUserId: id, retainedAuditHistory: true };
}

function apiToggleUserStatus(userId, setActive, reason) {
  if (typeof setActive !== 'boolean') throw new Error('setActive must be a Boolean.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    // Authorization, schema preflight, identity checks, and all related writes
    // are serialized with administrator deletion and updates.
    const ctx = assertPermission_('Users_Admin', 'edit', null);
    if (!userId) throw new Error('User ID is required.');
    const id = String(userId).trim();
    if (id === String(ctx.user.userId).trim() && !setActive) {
      throw new Error('You cannot deactivate your own active Administrator account.');
    }

    const ss = getMasterSpreadsheet_();
    function requireExactHeaders(tabName, requiredHeaders) {
      const sheet = ss.getSheetByName(tabName);
      if (!sheet) throw new Error('Database table not found: ' + tabName);
      const lastColumn = sheet.getLastColumn();
      const headers = lastColumn > 0
        ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (value) { return String(value || '').trim(); })
        : [];
      const missing = requiredHeaders.filter(function (header) { return headers.indexOf(header) === -1; });
      if (missing.length) {
        throw new Error('Database schema mismatch in ' + tabName + ': missing exact required column(s): ' +
          missing.join(', ') + '. Header names are case-sensitive; expected the source-defined schema.');
      }
      return headers;
    }
    requireExactHeaders(DB_CONFIG.TABS.USERS, ['User_ID', 'Is_Active', 'Updated_At']);
    // Capture before-images through the same formatter used by every
    // subsequent read-back. findRecordRowById_ returns raw Date objects,
    // while getTableRecords_ formats sheet timestamps into spreadsheet-local
    // strings; mixing those representations makes safe rollback comparisons fail.
    invalidateTableCache_(DB_CONFIG.TABS.USERS);
    const userRowsBefore = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
      return String(row.User_ID || '').trim() === id;
    });
    if (userRowsBefore.length !== 1) {
      throw new Error(userRowsBefore.length ? 'Duplicate User_ID found.' : 'User not found.');
    }
    const targetUser = Object.assign({}, userRowsBefore[0]);

    const targetRole = normalizeRoleName_(targetUser.Role_Name || targetUser.Role_ID);
    const targetIsActiveTrustedAdmin = targetRole === 'Administrator' &&
      isTruthySheetFlag_(targetUser.Is_Active) && isTrustedAdministratorEmail_(targetUser.Email);
    if (!setActive && targetIsActiveTrustedAdmin) {
      const activeTrustedAdmins = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (u) {
        return normalizeRoleName_(u.Role_Name || u.Role_ID) === 'Administrator' &&
          isTruthySheetFlag_(u.Is_Active) && isTrustedAdministratorEmail_(u.Email);
      });
      if (activeTrustedAdmins.length <= 1) {
        throw new Error('The last active trusted Administrator cannot be deactivated. Add and verify another trusted Administrator first.');
      }
    }

    const assignmentHeaders = requireExactHeaders(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS,
      ['Assignment_ID', 'User_ID', 'User_Email', 'Assignment_Status', 'Is_Active', 'Last_Updated']);
    const allAssignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
    assertUniqueVisibleRowIds_(allAssignmentRows, 'Assignment_ID', 'User status assignment preflight');
    const targetEmail = String(targetUser.Email || '').trim().toLowerCase();
    const relatedAssignments = allAssignmentRows.filter(function (row) {
      return String(row.User_ID || '').trim() === id ||
        (targetEmail && String(row.User_Email || '').trim().toLowerCase() === targetEmail);
    }).map(function (row) { return Object.assign({}, row); });
    const assignmentBeforeImages = !setActive ? relatedAssignments.filter(function (row) {
      const status = String(row.Assignment_Status == null ? '' : row.Assignment_Status).trim().toLowerCase();
      const flagActive = row.Is_Active === undefined || row.Is_Active === ''
        ? true : isTruthySheetFlag_(row.Is_Active);
      // Repair active/inconsistent access flags without rewriting terminal or
      // unknown lifecycle states. Blank status remains legacy-active until normalized.
      return flagActive || !status || status === 'active';
    }) : [];
    assignmentBeforeImages.forEach(function (row) {
      if (!String(row.Assignment_ID || '').trim()) {
        throw new Error('Cannot deactivate user: a related Project_Assignments row has no Assignment_ID.');
      }
    });

    const oldSessions = !setActive
      ? assertUserAuthSessionIdentitiesUnique_(id).map(function (row) { return Object.assign({}, row); })
      : [];
    const oldTrustedAdminEmails = getTrustedAdminEmails_().slice();
    const auditAction = setActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER';
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === auditAction &&
        String(row.Module_Name || '') === 'Users_Admin' &&
        String(row.Record_ID || '') === id;
    }).map(function (row) { return String(row.Audit_ID || '').trim(); });
    let auditAttempted = false;
    let sessionRevocationTimestamp = '';
    let sessionRevocationAttempted = false;
    let assignmentMutationAttempted = false;
    let assignmentTimestamp = '';
    let result = null;
    let userMutationAttempted = false;
    let userUpdateTimestamp = '';
    let verifiedUser = null;
    try {
      if (setActive && targetRole === 'Administrator') addTrustedAdminEmail_(targetUser.Email);
      const activeFlagStr = setActive ? 'TRUE' : 'FALSE';
      userUpdateTimestamp = getNowTimestamp_();
      userMutationAttempted = true;
      result = updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id, {
        Is_Active: activeFlagStr,
        Updated_At: userUpdateTimestamp
      });

      // Deactivation revokes all currently active (or inconsistent) project
      // assignments. Activation does not resurrect historical assignments;
      // an Administrator must explicitly assign projects again.
      if (assignmentBeforeImages.length) {
        assignmentTimestamp = getNowTimestamp_();
        assignmentMutationAttempted = true;
        const assignmentAfterImages = assignmentBeforeImages.map(function (row) {
          const status = String(row.Assignment_Status == null ? '' : row.Assignment_Status).trim().toLowerCase();
          const updates = { Is_Active: false, Last_Updated: assignmentTimestamp };
          // Only an Active or legacy-blank lifecycle state transitions to Inactive.
          // Completed, Revoked, Removed, and unknown states remain historically intact.
          if (!status || status === 'active') updates.Assignment_Status = 'Inactive';
          return { id: row.Assignment_ID, updates: updates };
        });
        batchUpdateRecordsById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignmentAfterImages);
      }

      if (!setActive) {
        sessionRevocationTimestamp = getNowTimestamp_();
        sessionRevocationAttempted = true;
        revokeUserAuthSessions_(id, sessionRevocationTimestamp);
      }

      invalidateTableCache_(DB_CONFIG.TABS.USERS);
      const userMatches = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
        return String(row.User_ID || '').trim() === id;
      });
      if (userMatches.length !== 1 || isTruthySheetFlag_(userMatches[0].Is_Active) !== setActive) {
        throw new Error('User status read-back did not match the requested state in the Users sheet.');
      }
      verifiedUser = Object.assign({}, userMatches[0]);

      if (assignmentMutationAttempted) {
        invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
        const currentAssignments = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
        assignmentBeforeImages.forEach(function (before) {
          const assignmentId = String(before.Assignment_ID || '').trim();
          const matches = currentAssignments.filter(function (row) {
            return String(row.Assignment_ID || '').trim() === assignmentId;
          });
          if (matches.length !== 1) throw new Error('Assignment_ID is missing or ambiguous after deactivation: ' + assignmentId);
          const current = matches[0];
          const transactionFields = { Assignment_Status: true, Is_Active: true, Last_Updated: true };
          const beforeKeys = Object.keys(before).filter(function (key) { return key !== '_rowIndex' && !transactionFields[key]; }).sort();
          const currentKeys = Object.keys(current).filter(function (key) { return key !== '_rowIndex' && !transactionFields[key]; }).sort();
          const same = function (left, right) { return String(left == null ? '' : left) === String(right == null ? '' : right); };
          if (beforeKeys.length !== currentKeys.length || !beforeKeys.every(function (key, index) {
            return key === currentKeys[index] && same(before[key], current[key]);
          })) throw new Error('Unrelated assignment fields changed during deactivation: ' + assignmentId);
          const beforeStatus = String(before.Assignment_Status == null ? '' : before.Assignment_Status).trim().toLowerCase();
          const expectedStatus = (!beforeStatus || beforeStatus === 'active') ? 'Inactive' : before.Assignment_Status;
          // Checkbox cells may be returned by Sheets as Boolean false rather
          // than the text "FALSE". Compare flags semantically, not by type.
          if (!same(current.Assignment_Status, expectedStatus) || !isExplicitFalseSheetFlag_(current.Is_Active) ||
              !same(current.Last_Updated, assignmentTimestamp)) {
            throw new Error('Project assignment read-back did not match the intended inactive access after-image: ' + assignmentId);
          }
        });
      }

      auditAttempted = true;
      writeAuditLog_(
        ctx,
        auditAction,
        'Users_Admin',
        id,
        result.previous,
        verifiedUser,
        reason || (setActive ? 'Reactivated user account' : 'Deactivated user access and project assignments')
      );
      return {
        success: true,
        user: verifiedUser,
        assignments: { deactivated: assignmentBeforeImages.length, reactivationRequiresExplicitReassignment: setActive }
      };
    } catch (error) {
      const rollbackErrors = [];
      function attemptRollback(label, action) {
        try { action(); } catch (rollbackError) {
          rollbackErrors.push(label + ': ' + rollbackError.message);
        }
      }
      attemptRollback('project assignments', function () {
        if (!assignmentMutationAttempted) return;
        invalidateTableCache_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS);
        const currentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
        assignmentBeforeImages.forEach(function (before) {
          const assignmentId = String(before.Assignment_ID || '').trim();
          const matches = currentRows.filter(function (row) {
            return String(row.Assignment_ID || '').trim() === assignmentId;
          });
          if (matches.length !== 1) throw new Error('Assignment_ID is missing or ambiguous during rollback: ' + assignmentId);
          const current = matches[0];
          const transactionFields = { Assignment_Status: true, Is_Active: true, Last_Updated: true };
          const beforeKeys = Object.keys(before).filter(function (key) { return key !== '_rowIndex' && !transactionFields[key]; }).sort();
          const currentKeys = Object.keys(current).filter(function (key) { return key !== '_rowIndex' && !transactionFields[key]; }).sort();
          const same = function (left, right) { return String(left == null ? '' : left) === String(right == null ? '' : right); };
          if (beforeKeys.length !== currentKeys.length || !beforeKeys.every(function (key, index) {
            return key === currentKeys[index] && same(before[key], current[key]);
          })) throw new Error('Assignment differs from its before-image; restoration is unsafe: ' + assignmentId);
          const restore = {};
          const beforeStatus = String(before.Assignment_Status == null ? '' : before.Assignment_Status).trim().toLowerCase();
          const expectedStatus = (!beforeStatus || beforeStatus === 'active') ? 'Inactive' : before.Assignment_Status;
          [['Assignment_Status', expectedStatus], ['Is_Active', false], ['Last_Updated', assignmentTimestamp]].forEach(function (pair) {
            const key = pair[0], expected = pair[1];
            const original = before[key] == null ? '' : before[key];
            const actual = current[key] == null ? '' : current[key];
            const matchesOriginal = key === 'Is_Active'
              ? isTruthySheetFlag_(actual) === isTruthySheetFlag_(original)
              : (key === 'Assignment_Status'
                ? String(actual).trim().toLowerCase() === String(original).trim().toLowerCase()
                : same(actual, original));
            if (matchesOriginal) return;
            const matchesTransactionAfterImage = key === 'Is_Active'
              ? isExplicitFalseSheetFlag_(actual)
              : (key === 'Assignment_Status'
                ? String(actual).trim().toLowerCase() === String(expected == null ? '' : expected).trim().toLowerCase()
                : same(actual, expected));
            if (!matchesTransactionAfterImage) {
              throw new Error('Assignment field ' + key + ' changed after deactivation; restoration is unsafe: ' + assignmentId);
            }
            restore[key] = before[key];
          });
          if (Object.keys(restore).length) {
            updateRecordById_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', assignmentId, restore);
          }
        });
      });
      attemptRollback('user active flag', function () {
        if (!userMutationAttempted) return;
        invalidateTableCache_(DB_CONFIG.TABS.USERS);
        const matches = (getTableRecords_(DB_CONFIG.TABS.USERS) || []).filter(function (row) {
          return String(row.User_ID || '').trim() === id;
        });
        if (matches.length !== 1) throw new Error('User_ID is missing or ambiguous during status rollback; restoration is unsafe');
        const current = matches[0];
        const same = function (left, right) {
          return String(left == null ? '' : left) === String(right == null ? '' : right);
        };
        const originalKeys = Object.keys(targetUser).filter(function (key) {
          return key !== '_rowIndex' && key !== 'Is_Active' && key !== 'Updated_At';
        }).sort();
        const currentKeys = Object.keys(current).filter(function (key) {
          return key !== '_rowIndex' && key !== 'Is_Active' && key !== 'Updated_At';
        }).sort();
        if (originalKeys.length !== currentKeys.length || !originalKeys.every(function (key, index) {
          return key === currentKeys[index] && same(current[key], targetUser[key]);
        })) throw new Error('User profile differs from the status-change before-image; restoration is unsafe');
        const originalActive = isTruthySheetFlag_(targetUser.Is_Active);
        const expectedActive = setActive;
        const currentActive = isTruthySheetFlag_(current.Is_Active);
        const originalUpdatedAt = String(targetUser.Updated_At == null ? '' : targetUser.Updated_At);
        const expectedUpdatedAt = String(userUpdateTimestamp == null ? '' : userUpdateTimestamp);
        const currentUpdatedAt = String(current.Updated_At == null ? '' : current.Updated_At);
        if (currentActive === originalActive && currentUpdatedAt === originalUpdatedAt) return;
        if ((currentActive !== originalActive && currentActive !== expectedActive) ||
            (currentUpdatedAt !== originalUpdatedAt && currentUpdatedAt !== expectedUpdatedAt)) {
          throw new Error('User status fields changed after the attempted status update; restoration is unsafe');
        }
        const restorePatch = {};
        if (currentActive !== originalActive) restorePatch.Is_Active = targetUser.Is_Active;
        if (currentUpdatedAt !== originalUpdatedAt) restorePatch.Updated_At = targetUser.Updated_At;
        if (Object.keys(restorePatch).length) updateRecordById_(DB_CONFIG.TABS.USERS, 'User_ID', id, restorePatch);
      });
      attemptRollback('authentication sessions', function () {
        if (!sessionRevocationAttempted) return;
        const sessionErrors = [];
        const snapshotIds = Object.create(null);
        oldSessions.forEach(function (session) {
          const sessionId = String(session.Session_ID || '').trim();
          if (!sessionId || snapshotIds[sessionId]) sessionErrors.push('Invalid or duplicate Session_ID in rollback snapshot: ' + (sessionId || '[missing]'));
          else snapshotIds[sessionId] = true;
        });
        try {
          invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
          const current = getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || [];
          current.filter(function (session) {
            return String(session.User_ID || '') === id &&
              !snapshotIds[String(session.Session_ID || '').trim()];
          }).forEach(function (session) {
            const sessionId = String(session.Session_ID || '').trim();
            try {
              if (!sessionId) throw new Error('Session_ID is missing');
              deleteRecordsByIds_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', [sessionId]);
            } catch (deleteError) {
              sessionErrors.push('New session ' + (sessionId || '[missing]') + ' cleanup: ' +
                String(deleteError && deleteError.message || deleteError));
            }
          });
        } catch (scanError) {
          sessionErrors.push('New session scan: ' + String(scanError && scanError.message || scanError));
        }
        oldSessions.forEach(function (session) {
          const sessionId = String(session.Session_ID || '').trim();
          try {
            if (!sessionId) throw new Error('Session_ID is missing from rollback snapshot');
            invalidateTableCache_(DB_CONFIG.TABS.AUTH_SESSIONS);
            const matches = (getTableRecords_(DB_CONFIG.TABS.AUTH_SESSIONS) || []).filter(function (row) {
              return String(row.Session_ID || '').trim() === sessionId;
            });
            if (matches.length > 1) throw new Error('Duplicate Session_ID; restoration is unsafe');
            if (matches.length !== 1) throw new Error('Session disappeared during rollback; restoration is unsafe');
            const currentSession = matches[0];
            assertAuthSessionRollbackMatchesBeforeImage_(currentSession, session, id);
            const currentRevokedAt = String(currentSession.Revoked_At || '');
            const originalRevokedAt = String(session.Revoked_At || '');
            if (currentRevokedAt !== originalRevokedAt) {
              if (currentRevokedAt !== sessionRevocationTimestamp) {
                throw new Error('Session revocation timestamp changed after the attempted write; restoration is unsafe');
              }
              updateRecordById_(DB_CONFIG.TABS.AUTH_SESSIONS, 'Session_ID', sessionId, {
                Revoked_At: session.Revoked_At || ''
              });
            }
          } catch (restoreError) {
            sessionErrors.push('Prior session ' + (sessionId || '[missing]') + ' restoration: ' +
              String(restoreError && restoreError.message || restoreError));
          }
        });
        if (sessionErrors.length) throw new Error('Session rollback errors: ' + sessionErrors.join(' | '));
      });
      attemptRollback('trusted Administrator allowlist', function () {
        setTrustedAdminEmails_(oldTrustedAdminEmails);
      });
      attemptRollback('activation audit entry', function () {
        if (!auditAttempted) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const priorIds = {};
        priorAuditIds.forEach(function (auditId) { priorIds[auditId] = true; });
        const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === 'Users_Admin' &&
            String(row.Record_ID || '') === id &&
            !priorIds[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
      });
      if (rollbackErrors.length) {
        throw new Error('User activation/deactivation failed and automatic rollback was incomplete. Original error: ' +
          error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
  } finally {
    lock.releaseLock();
  }
}
function assertPrivilegedManagementRole_(projectId) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  if (projectId) assertProjectAssignment_(ctx, projectId);
  if (!isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: this PMO management function is restricted to Administrator, Project Director, Project Manager, and Assistant Project Manager.');
  return ctx;
}

// Reporting rule: keep missing/invalid numeric inputs unavailable; do not silently coerce them to zero.
// The same nullable contract is covered by the shared legacy reporting regression suite.
function nullableNonNegativeNumber_(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
}

function nullableProgressPercent_(value) {
  const numeric = nullableNonNegativeNumber_(value);
  return numeric !== null && numeric <= 100 ? numeric : null;
}

function assertUniqueNormalizedUserEmails_(userRows, contextName, passwordLoginUserIds) {
  const seen = new Set();
  const passwordUsers = passwordLoginUserIds && typeof passwordLoginUserIds.has === 'function' ? passwordLoginUserIds : new Set();
  (Array.isArray(userRows) ? userRows : []).forEach(function (row, index) {
    const email = String(row && row.Email || '').trim().toLowerCase();
    if (!email) {
      const userId = String(row && row.User_ID || '').trim();
      if (userId && passwordUsers.has(userId)) return;
      throw new Error(String(contextName || 'User administration') +
        ' contains a user row with missing Email and no active password-login credential (row index ' + index + ').');
    }
    if (seen.has(email)) {
      throw new Error(String(contextName || 'User administration') +
        ' contains duplicate normalized Email "' + email + '" (row index ' + index + ').');
    }
    seen.add(email);
  });
  return true;
}

function assertUniqueVisibleRowIds_(rows, idColumn, contextName) {
  const seen = new Set();
  (Array.isArray(rows) ? rows : []).forEach(function (row, index) {
    const id = String(row && row[idColumn] || '').trim();
    if (!id) {
      throw new Error(String(contextName || 'Reference data') +
        ' contains a visible row with missing ' + idColumn + ' (row index ' + index + ').');
    }
    if (seen.has(id)) {
      throw new Error(String(contextName || 'Reference data') +
        ' contains duplicate ' + idColumn + ' "' + id + '" (row index ' + index + ').');
    }
    seen.add(id);
  });
  return true;
}

function assertUniqueWorkloadAssignmentIds_(workloadRows, contextName) {
  const seen = new Set();
  const rows = Array.isArray(workloadRows) ? workloadRows : [];
  rows.forEach(function (row, index) {
    const assignmentId = String(row && row.Assignment_ID || '').trim();
    if (!assignmentId) {
      throw new Error((contextName || 'Workload reporting') +
        ' cannot continue: a visible Team_Workload row is missing Assignment_ID (row index ' + index + ').');
    }
    if (seen.has(assignmentId)) {
      throw new Error((contextName || 'Workload reporting') +
        ' cannot continue: duplicate Assignment_ID "' + assignmentId +
        '" found in visible Team_Workload records (row index ' + index + ').');
    }
    seen.add(assignmentId);
  });
  return true;
}

function assertUniqueFinancialIdsForRollup_(financialRows, contextName) {
  const seen = new Set();
  const rows = Array.isArray(financialRows) ? financialRows : [];
  rows.forEach(function (row, index) {
    const financialId = String(row && row.Financial_ID || '').trim();
    if (!financialId) {
      throw new Error((contextName || 'Financial reporting') +
        ' cannot continue: a visible Financial_Monitoring row is missing Financial_ID (row index ' + index + ').');
    }
    if (seen.has(financialId)) {
      throw new Error((contextName || 'Financial reporting') +
        ' cannot continue: duplicate Financial_ID "' + financialId +
        '" found in visible Financial_Monitoring records (row index ' + index + ').');
    }
    seen.add(financialId);
  });
  return true;
}

function assertUniqueProcurementIdsForRollup_(procurementRows, contextName) {
  const seen = new Set();
  const rows = Array.isArray(procurementRows) ? procurementRows : [];
  rows.forEach(function (row, index) {
    const procurementId = String(row && row.Procurement_ID || '').trim();
    if (!procurementId) {
      throw new Error((contextName || 'Procurement reporting') +
        ' cannot continue: a visible Procurement_Logistics row is missing Procurement_ID (row index ' + index + ').');
    }
    if (seen.has(procurementId)) {
      throw new Error((contextName || 'Procurement reporting') +
        ' cannot continue: duplicate Procurement_ID "' + procurementId +
        '" found in visible Procurement_Logistics records (row index ' + index + ').');
    }
    seen.add(procurementId);
  });
  return true;
}

function assertUniqueProjectIdsForRollup_(projects, contextName) {
  const seen = new Set();
  const rows = Array.isArray(projects) ? projects : [];
  rows.forEach(function (project, index) {
    const projectId = String(project && project.Project_ID || '').trim();
    if (!projectId) return;
    if (seen.has(projectId)) {
      throw new Error((contextName || 'Portfolio reporting') +
        ' cannot continue: duplicate Project_ID "' + projectId +
        '" found in the visible Projects records (row index ' + index + ').');
    }
    seen.add(projectId);
  });
  return true;
}

function getConsistentProjectCurrency_(projects) {
  if (!Array.isArray(projects) || !projects.length) return null;
  const currencies = projects.map(function (project) {
    return String(project && project.Currency || '').trim().toUpperCase();
  });
  if (currencies.some(function (currency) { return !currency; })) return null;
  const unique = Array.from(new Set(currencies));
  return unique.length === 1 ? unique[0] : null;
}

function sumNullableNonNegativeField_(rows, field) {
  if (!Array.isArray(rows) || !rows.length) return null;
  let total = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const amount = nullableNonNegativeNumber_(rows[i] && rows[i][field]);
    if (amount === null) return null;
    total += amount;
    if (!Number.isFinite(total)) return null;
  }
  return total;
}

function apiGetProjectOverviewData(projectId) {
  const ctx = assertPermission_('Projects', 'view', projectId);
  const pid = String(projectId || '').trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || (isTruthySheetFlag_(project.Is_Archived) && !isPrivilegedProjectRole_(ctx.role))) throw new Error('Project not found or archived.');
  const canViewModule = function (moduleName) {
    return ctx.isAdmin === true ||
      Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  };
  const canViewSchedule = canViewModule('WBS_Schedule');
  const canViewMilestones = canViewModule('Milestones');
  const canViewRisks = canViewModule('Risks');
  const canViewIssues = canViewModule('Issues');
  const canViewDeliverables = canViewModule('Deliverables');
  const canViewWeeklyReports = canViewModule('Progress') && canViewModule('Weekly_Reports');
  const mainWbs = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }) : [];
  const deliverables = canViewDeliverables ? getTableRecords_(DB_CONFIG.TABS.DELIVERABLES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }) : [];
  const risks = canViewRisks ? getTableRecords_(DB_CONFIG.TABS.RISKS).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }) : [];
  const issues = canViewIssues ? getTableRecords_(DB_CONFIG.TABS.ISSUES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }) : [];
  const milestoneRecords = canViewMilestones ? getTableRecords_(DB_CONFIG.TABS.MILESTONES).filter(function (r) { return String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived); }) : [];
  const milestoneSummary = canViewMilestones ? { total: milestoneRecords.length, achieved: milestoneRecords.filter(function (m) { return ['completed','achieved'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length, delayed: milestoneRecords.filter(function (m) { return ['delayed','overdue'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length, ongoing: milestoneRecords.filter(function (m) { return ['in progress','ongoing'].includes(String(m.Milestone_Status || '').trim().toLowerCase()); }).length } : null;
  const weekly = canViewWeeklyReports ? getTableRecords_(DB_CONFIG.TABS.WEEKLY_REPORTS).filter(function (r) { return String(r.Project_ID || '').trim() === pid; }) : [];
  // Current reporting week is based on the ISO-8601 calendar week in Philippine time,
  // not on whichever reporting week happens to have the latest submitted report.
  const currentLocalDate = Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd');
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
  const getSubmissionSortValue_ = function (r) {
    const value = r.Submission_Date || r.Created_At || '';
    const parsed = value instanceof Date ? value.getTime() : Date.parse(String(value));
    return isNaN(parsed) ? 0 : parsed;
  };
  const latestReportByMainWbs = {};
  currentWeekReports.forEach(function (r) {
    const mainId = String(r.Main_WBS_ID || '').trim();
    if (!mainId) return; // Project-wide reports are not duplicated under every module.
    const previous = latestReportByMainWbs[mainId];
    if (!previous || getSubmissionSortValue_(r) >= getSubmissionSortValue_(previous)) latestReportByMainWbs[mainId] = r;
  });
  // Completed Main WBS modules are omitted from the narrative panel. Their records
  // remain in the WBS hierarchy and all project progress calculations.
  const activeNarrativeMainWbs = mainWbs.filter(function (w) {
    const progress = nullableProgressPercent_(w.Actual_Progress);
    return progress === null || progress < 100;
  });
  const progressMethod = String(project.Progress_Method || 'Approved Activity Weights').trim();
  const mainBasis = function (w) {
    if (progressMethod === 'Quantity-Based Accomplishment') return nullableNonNegativeNumber_(w.Target_Quantity);
    if (progressMethod === 'Duration-Based Weighting') return nullableNonNegativeNumber_(w.Baseline_Duration);
    return nullableNonNegativeNumber_(w.WBS_Weight);
  };
  const mainBasisValues = mainWbs.map(mainBasis);
  const mainBasisComplete = mainBasisValues.every(function (value) { return value !== null; });
  const mainBasisTotal = mainBasisComplete ? mainBasisValues.reduce(function (sum, value) { return sum + value; }, 0) : null;
  const mainAssignedShare = function (w) {
    const basis = mainBasis(w);
    return mainBasisTotal !== null && mainBasisTotal > 0 && basis !== null ? basis / mainBasisTotal * 100 : null;
  };
  const openDeliverables = deliverables.filter(function (d) { return !['approved', 'closed', 'completed'].includes(String(d.General_Status || d.Status || '').trim().toLowerCase()); });
  const openRisks = risks.filter(function (r) { return !['closed', 'resolved', 'accepted'].includes(String(r.Current_Status || r.Status || '').trim().toLowerCase()); });
  const openIssues = issues.filter(function (r) { return !['closed', 'resolved'].includes(String(r.Issue_Status || r.Status || '').trim().toLowerCase()); });
  const activities = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(function (a) { return String(a.Project_ID || '').trim() === pid && !isTruthySheetFlag_(a.Is_Archived); }) : [];
  const overviewSpreadsheet = typeof getMasterSpreadsheet_ === 'function' ? getMasterSpreadsheet_() : null;
  const subActivities = canViewSchedule && overviewSpreadsheet && overviewSpreadsheet.getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES)
    ? (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).filter(function (row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); })
    : [];
  const tasks = canViewSchedule && overviewSpreadsheet && overviewSpreadsheet.getSheetByName(DB_CONFIG.TABS.TASKS)
    ? (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).filter(function (row) { return String(row.Project_ID || '').trim() === pid && !isTruthySheetFlag_(row.Is_Archived); })
    : [];
  return {
    success: true,
    project: { Project_ID: project.Project_ID, Project_Name: project.Project_Name, Project_Status: project.Project_Status, Project_Health: project.Project_Health, Progress_Method: project.Progress_Method || 'Approved Activity Weights', Overall_Planned_Progress: canViewSchedule ? nullableProgressPercent_(project.Overall_Planned_Progress) : null, Overall_Actual_Progress: canViewSchedule ? nullableProgressPercent_(project.Overall_Actual_Progress) : null, Contract_Start_Date: project.Contract_Start_Date || '', Contract_Completion_Date: project.Contract_Completion_Date || '', Forecast_Completion_Date: project.Forecast_Completion_Date || '', Project_Description: project.Project_Description || '', Remarks: project.Remarks || '' },
    mainWbs: mainWbs.map(function (w) { return { id: w.Main_WBS_ID, name: w.Module_Name, weight: nullableNonNegativeNumber_(w.WBS_Weight), targetQuantity: nullableNonNegativeNumber_(w.Target_Quantity), baselineDuration: nullableNonNegativeNumber_(w.Baseline_Duration), progress: nullableProgressPercent_(w.Actual_Progress), planned: nullableProgressPercent_(w.Planned_Progress), status: w.Status || '' }; }),
    activities: activities.map(function (a) {
      return { id: a.Activity_ID, mainWbsId: a.Main_WBS_ID || '',
        name: a.Activity_Name || '', weight: nullableNonNegativeNumber_(a.Activity_Weight),
        targetQuantity: nullableNonNegativeNumber_(a.Target_Quantity), baselineDuration: nullableNonNegativeNumber_(a.Baseline_Duration),
        progress: nullableProgressPercent_(a.Actual_Progress), status: a.Status || '' };
    }),
    subActivities: subActivities.map(function (row) { return Object.assign({}, row); }),
    tasks: tasks.map(function (row) { return Object.assign({}, row); }),
    deliverables: canViewDeliverables ? { total: deliverables.length, pending: openDeliverables.length, statuses: openDeliverables.reduce(function (acc, d) { const k = String(d.General_Status || d.Status || 'Pending'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) } : null,
    milestoneSummary: milestoneSummary,
    risks: canViewRisks ? { open: openRisks.length, statuses: openRisks.reduce(function (acc, r) { const k = String(r.Current_Status || r.Status || 'Open'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) } : null,
    issues: canViewIssues ? { open: openIssues.length, statuses: openIssues.reduce(function (acc, r) { const k = String(r.Issue_Status || r.Status || 'Open'); acc[k] = (acc[k] || 0) + 1; return acc; }, {}) } : null,
    deliverableRecords: canViewDeliverables ? deliverables : null,
    riskRecords: canViewRisks ? risks : null,
    issueRecords: canViewIssues ? issues : null,
    currentReportingWeek: currentReportingWeek,
    moduleVisibility: { schedule: canViewSchedule, milestones: canViewMilestones, risks: canViewRisks, issues: canViewIssues, deliverables: canViewDeliverables, weeklyReports: canViewWeeklyReports },
    weeklyNarratives: canViewWeeklyReports && canViewSchedule ? activeNarrativeMainWbs.map(function (w) {
      const r = latestReportByMainWbs[String(w.Main_WBS_ID || '').trim()];
      return {
        Main_WBS_ID: w.Main_WBS_ID || '',
        Project_Module: w.Module_Name || '',
        Actual_Progress: nullableProgressPercent_(w.Actual_Progress),
        Assigned_Weight: mainAssignedShare(w),
        Earned_Weight: mainAssignedShare(w) !== null && nullableProgressPercent_(w.Actual_Progress) !== null
          ? mainAssignedShare(w) * nullableProgressPercent_(w.Actual_Progress) / 100 : null,
        Project_Module_Lead: r ? (r.Responsible_Team_Lead || '') : '',
        Reporting_Week: currentReportingWeek,
        Submitted: Boolean(r),
        Key_Accomplishments: r ? (r.Key_Accomplishments || r.Accomplishments || '') : '',
        Ongoing_Activities: r ? (r.Ongoing_Activities || r.Activities_Completed || '') : '',
        Major_Concerns_Risks: r ? ([r.Major_Concerns, r.Risks_and_Issues].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' · ') || '') : '',
        Management_Attention_Required: r ? (r.Management_Attention_Required || r.Management_Support_Needed || '') : '',
        Next_Steps: r ? (r.Next_Steps || r.Planned_Activities || r.Pending_Activities || '') : '',
        Submission_Date: r ? (r.Submission_Date || r.Created_At || '') : ''
      };
    }) : []
  };
}

function isActiveTeamWorkloadAssignment_(record) {
  const status = String((record && record.Assignment_Status) || 'Active').trim().toLowerCase();
  return !['completed', 'cancelled', 'released', 'inactive'].includes(status);
}

function sanitizeClientProjectSummary_(project) {
  const source = project || {};
  // Client landing data is an explicit allowlist; never serialize the complete
  // Projects row because it may contain internal PMO/financial/admin columns.
  return {
    Project_ID: source.Project_ID || '',
    Project_Name: source.Project_Name || '',
    Client: source.Client || '',
    Project_Status: source.Project_Status || '',
    Project_Health: source.Project_Health || '',
    Contract_Start_Date: source.Contract_Start_Date || '',
    Contract_Completion_Date: source.Contract_Completion_Date || '',
    Forecast_Completion_Date: source.Forecast_Completion_Date || '',
    Overall_Planned_Progress: nullableProgressPercent_(source.Overall_Planned_Progress),
    Overall_Actual_Progress: nullableProgressPercent_(source.Overall_Actual_Progress),
    Progress_Method: source.Progress_Method || ''
  };
}

function apiGetPortfolioData(filters) {
  const ctx = assertPermission_('Portfolio', 'view', null);
  filters = filters || {};
  const includeArchived = isTruthySheetFlag_(filters.includeArchived);
  if (includeArchived && !isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: archived Project Register records are restricted to Administrator, Project Director, Project Manager, and Assistant Project Manager.');

  const allProjects = getTableRecords_(DB_CONFIG.TABS.PROJECTS);
  const assignments = ctx.isAdmin === true ? getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) : [];
  const canViewModule = function (moduleName) {
    return ctx.isAdmin === true ||
      Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  };
  const canViewMilestones = canViewModule('Milestones');
  const canViewSchedule = canViewModule('WBS_Schedule');
  const canViewRisks = canViewModule('Risks');
  const canViewIssues = canViewModule('Issues');
  const canViewDeliverables = canViewModule('Deliverables');
  const canViewPermits = canViewModule('Permits');
  const canViewApprovals = canViewModule('Approvals');
  const canViewWorkload = canViewModule('Team_Workload');
  const canViewProcurement = canViewModule('Procurement_Logistics');
  const canViewFinancial = canViewModule('Financial_Monitoring');
  const milestones = canViewMilestones ? getTableRecords_(DB_CONFIG.TABS.MILESTONES) : [];
  const risks = canViewRisks ? getTableRecords_(DB_CONFIG.TABS.RISKS) : [];
  const issues = canViewIssues ? getTableRecords_(DB_CONFIG.TABS.ISSUES) : [];
  const deliverables = canViewDeliverables ? getTableRecords_(DB_CONFIG.TABS.DELIVERABLES) : [];
  const permits = canViewPermits ? getTableRecords_(DB_CONFIG.TABS.PERMITS) : [];
  const approvals = canViewApprovals ? getTableRecords_(DB_CONFIG.TABS.APPROVALS) : [];
  const workload = canViewWorkload ? getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD) : [];
  const procurement = canViewProcurement ? getTableRecords_(DB_CONFIG.TABS.PROCUREMENT) : [];
  const financials = canViewFinancial ? getTableRecords_(DB_CONFIG.TABS.FINANCIAL) : [];

  // Filter projects by user access scope first
  let visibleProjects = allProjects.filter(p => {
    const pid = String(p.Project_ID || '').trim();
    if (!pid) return false;
    if (ctx.isGlobalViewer === true) return true;
    return ctx.assignedProjectIds.includes(pid);
  });
  assertUniqueProjectIdsForRollup_(visibleProjects, 'Portfolio reporting');

  // Optional archive filter (by default hide archived unless includeArchived = true)
  if (!includeArchived) {
    visibleProjects = visibleProjects.filter(p => !isTruthySheetFlag_(p.Is_Archived) &&
      String(p.Project_Status || '').trim().toLowerCase() !== 'archived');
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
  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const validIsoDate = function (value) {
    const raw = String(value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const parsed = new Date(raw + 'T00:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw ? raw : null;
  };

  const totalProjects = visibleProjects.length;
  const activeProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Active').length;
  const completedProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Completed').length;
  const onHoldProjects = visibleProjects.filter(p => String(p.Project_Status) === 'On Hold').length;
  const delayedProjects = visibleProjects.filter(p => String(p.Project_Status) === 'Delayed').length;

  let aheadCount = 0;
  let behindCount = 0;
  let progressSum = 0;
  let progressCount = 0;

  const normalizePortfolioProgress = function (value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (typeof value === 'string' && !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) return null;
    if (value == null || String(value).trim() === '') return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 && numeric <= 100 ? numeric : null;
  };

  if (canViewSchedule) {
    visibleProjects.forEach(p => {
      const planned = normalizePortfolioProgress(p.Overall_Planned_Progress);
      const actual = normalizePortfolioProgress(p.Overall_Actual_Progress);
      if (planned == null || actual == null) return;
      progressSum += actual;
      progressCount++;
      if (actual > planned + 0.01) aheadCount++;
      else if (actual < planned - 0.01) behindCount++;
    });
  }

  const progressCoverageComplete = canViewSchedule && progressCount === totalProjects;
  const avgPortfolioProgress = progressCoverageComplete && totalProjects > 0
    ? Number((progressSum / progressCount).toFixed(2)) : null;

  const delayedMilestones = milestones.filter(m => {
    const status = String(m.Milestone_Status || '').trim().toLowerCase();
    const forecast = validIsoDate(m.Forecast_Date || m.Target_Date || m.Due_Date);
    return visibleIds.has(String(m.Project_ID).trim()) &&
      !['completed', 'complete', 'closed', 'achieved'].includes(status) &&
      Boolean(forecast) && forecast < todayStr;
  }).length;

  const criticalRisks = risks.filter(r =>
    visibleIds.has(String(r.Project_ID).trim()) &&
    String(r.Current_Status) !== 'Closed' &&
    (String(r.Risk_Rating).toUpperCase().includes('CRITICAL') || String(r.Risk_Rating).toUpperCase().includes('HIGH') || Number(r.Risk_Rating) >= 15)
  ).length;

  const openIssues = issues.filter(i =>
    visibleIds.has(String(i.Project_ID).trim()) &&
    !['Closed', 'Resolved'].includes(String(i.Issue_Status))
  ).length;

  const pendingDeliverables = canViewDeliverables ? deliverables.filter(d =>
    visibleIds.has(String(d.Project_ID).trim()) &&
    !['Approved', 'Closed'].includes(String(d.General_Status))
  ).length : null;

  const permitApprovalVisible = canViewPermits || canViewApprovals;
  const pendingPermitsAndApprovals = permitApprovalVisible
    ? (canViewPermits ? permits.filter(pm => visibleIds.has(String(pm.Project_ID).trim()) && !['Approved', 'Issued', 'Closed'].includes(String(pm.Permit_Status))).length : 0) +
      (canViewApprovals ? approvals.filter(ap => visibleIds.has(String(ap.Project_ID).trim()) && !['Approved', 'Closed'].includes(String(ap.Approval_Status))).length : 0)
    : null;

  // Consolidate resource utilization only when the caller can view complete, valid workload data.
  const empAllocMap = {};
  let workloadCoverageComplete = canViewWorkload;
  const visibleWorkloadRows = canViewWorkload ? workload.filter(w => visibleIds.has(String(w.Assigned_Project_ID || '').trim())) : [];
  if (canViewWorkload) assertUniqueWorkloadAssignmentIds_(visibleWorkloadRows, 'Portfolio reporting');
  const activeWorkloadRows = visibleWorkloadRows.filter(isActiveTeamWorkloadAssignment_);
  activeWorkloadRows.forEach(w => {
    const empKey = String(w.Employee_ID || w.Employee_Name || '').trim().toLowerCase();
    const pct = nullableNonNegativeNumber_(w.Workload_Allocation_Pct);
    if (!empKey || pct === null) {
      workloadCoverageComplete = false;
      return;
    }
    empAllocMap[empKey] = (empAllocMap[empKey] || 0) + pct;
  });
  const empKeys = Object.keys(empAllocMap);
  const avgResourceUtilization = workloadCoverageComplete && activeWorkloadRows.length > 0 && empKeys.length > 0
    ? Number((empKeys.reduce((acc, k) => acc + empAllocMap[k], 0) / empKeys.length).toFixed(1))
    : null;

  const totalProcurementItems = canViewProcurement
    ? procurement.filter(pr => visibleIds.has(String(pr.Project_ID).trim())).length
    : null;
  const delayedProcurementItems = canViewProcurement
    ? procurement.filter(pr =>
        visibleIds.has(String(pr.Project_ID).trim()) &&
        String(pr.Logistics_Status || '').toLowerCase().includes('delay')
      ).length
    : null;

  const visibleFinancialRows = financials.filter(f => visibleIds.has(String(f.Project_ID).trim()));
  if (canViewFinancial) assertUniqueFinancialIdsForRollup_(visibleFinancialRows, 'Portfolio reporting');
  const financialCurrency = getConsistentProjectCurrency_(visibleProjects);
  const financialRowsByProject = new Map();
  visibleFinancialRows.forEach(function (row) {
    const projectKey = String(row.Project_ID || '').trim();
    if (!financialRowsByProject.has(projectKey)) financialRowsByProject.set(projectKey, []);
    financialRowsByProject.get(projectKey).push(row);
  });
  // A portfolio total must cover every visible project, not only the projects
  // that happen to have Financial Monitoring rows. This matches the executive
  // dashboard's fail-closed per-project roll-up behavior.
  const financialCoverageComplete = canViewFinancial && Boolean(financialCurrency) && visibleProjects.every(function (project) {
    const rows = financialRowsByProject.get(String(project.Project_ID || '').trim()) || [];
    return sumNullableNonNegativeField_(rows, 'Budget_Amount') !== null &&
      sumNullableNonNegativeField_(rows, 'Actual_Spend') !== null;
  });
  const totalBudget = financialCoverageComplete ? sumNullableNonNegativeField_(visibleFinancialRows, 'Budget_Amount') : null;
  const totalActualSpend = financialCoverageComplete ? sumNullableNonNegativeField_(visibleFinancialRows, 'Actual_Spend') : null;

  // Unique filter option lists from accessible projects
  const managers = [...new Set(visibleProjects.map(p => String(p.Project_Manager || '').trim()).filter(Boolean))];
  const clients = [...new Set(visibleProjects.map(p => String(p.Client || '').trim()).filter(Boolean))];

  return {
    success: true,
    context: { email: ctx.email, role: ctx.role, user: ctx.user, isAdmin: ctx.isAdmin, isGlobalViewer: ctx.isGlobalViewer, assignedProjectIds: ctx.assignedProjectIds, permissions: ctx.permissions, pageAccess: ctx.pageAccess },
    projects: ctx.role === 'Client'
      ? visibleProjects.map(sanitizeClientProjectSummary_)
      : (canViewSchedule ? visibleProjects : visibleProjects.map(function (project) {
      const safeProject = Object.assign({}, project);
      delete safeProject.Overall_Planned_Progress;
      delete safeProject.Overall_Actual_Progress;
      return safeProject;
    })),
    assignments: ctx.isAdmin === true ? assignments.filter(a => visibleIds.has(String(a.Project_ID).trim())) : [],
    filterOptions: { managers: ctx.role === 'Client' ? [] : managers, clients: clients },
    kpis: {
      totalProjects: totalProjects,
      activeProjects: activeProjects,
      completedProjects: completedProjects,
      onHoldProjects: onHoldProjects,
      delayedProjects: delayedProjects,
      projectsAhead: progressCoverageComplete ? aheadCount : null,
      projectsBehind: progressCoverageComplete ? behindCount : null,
      avgPortfolioProgress: avgPortfolioProgress,
      delayedMilestones: canViewMilestones ? delayedMilestones : null,
      criticalRisks: canViewRisks ? criticalRisks : null,
      openIssues: canViewIssues ? openIssues : null,
      pendingDeliverables: pendingDeliverables,
      pendingPermitsAndApprovals: pendingPermitsAndApprovals,
      avgResourceUtilization: avgResourceUtilization,
      totalProcurementItems: totalProcurementItems,
      delayedProcurementItems: delayedProcurementItems,
      financialCurrency: canViewFinancial ? financialCurrency : null,
      totalBudget: totalBudget,
      totalActualSpend: totalActualSpend
    },
    moduleVisibility: {
      procurement: canViewProcurement,
      financials: canViewFinancial,
      workload: canViewWorkload,
      permits: canViewPermits,
      approvals: canViewApprovals,
      deliverables: canViewDeliverables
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
function apiGetProjectRegisterData(filters) {
  const ctx = assertPageAccess_('Project_Register');
  const options = filters || {};
  const includeArchived = isTruthySheetFlag_(options.includeArchived);
  if (includeArchived && !isPrivilegedProjectRole_(ctx.role)) {
    throw new Error('Permission denied: archived Project Register records are restricted to Administrator, Project Director, Project Manager, and Assistant Project Manager.');
  }
  const projects = (getTableRecords_(DB_CONFIG.TABS.PROJECTS) || []).filter(function (p) {
    const pid = String(p.Project_ID || '').trim();
    if (!pid) return false;
    if (ctx.isAdmin !== true && (!Array.isArray(ctx.assignedProjectIds) || ctx.assignedProjectIds.indexOf(pid) === -1)) return false;
    if (!includeArchived && (isTruthySheetFlag_(p.Is_Archived) ||
        String(p.Project_Status || '').trim().toLowerCase() === 'archived')) return false;
    return true;
  });
  // Match portfolio/report/export behavior: ambiguous visible project identities
  // must not be returned as separate register entries.
  assertUniqueProjectIdsForRollup_(projects, 'Project register');
  return { success: true, projects: projects, includeArchived: includeArchived };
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

function normalizeProjectStatus_(value, fallbackValue) {
  const status = String(value == null ? '' : value).trim() || String(fallbackValue || '').trim();
  const allowed = ['Planning', 'Active', 'On Hold', 'Delayed', 'Completed'];
  if (allowed.indexOf(status) === -1) {
    throw new Error('Project_Status must be one of: ' + allowed.join(', ') + '. Archive and restore projects through the dedicated project lifecycle action.');
  }
  return status;
}

function apiCreateProject(payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const ctx = assertPermission_('Projects', 'create', null);
  payload = payload || {};

  const projectName = String(payload.Project_Name || '').trim();
  const client = String(payload.Client || '').trim();
  if (!projectName) {
    throw new Error('Project Name is required.');
  }

  let newId = payload.Project_ID && String(payload.Project_ID).trim() ? String(payload.Project_ID).trim() : '';

  const existing = newId ? findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', newId) : null;
  if (existing) throw new Error('A project with Project_ID "' + newId + '" already exists.');

  const resolveOptionalNonNegative = function (field) {
    const raw = String(payload[field] == null ? '' : payload[field]).trim();
    if (raw === '') return '';
    const parsed = nullableNonNegativeNumber_(raw);
    if (parsed === null) throw new Error(field + ' must be a non-negative number.');
    return parsed;
  };
  const resolveOptionalProgress = function (field) {
    const raw = String(payload[field] == null ? '' : payload[field]).trim();
    if (raw === '') return '';
    const parsed = nullableProgressPercent_(raw);
    if (parsed === null) throw new Error(field + ' must be a number between 0 and 100.');
    return parsed;
  };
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
    Contract_Value: resolveOptionalNonNegative('Contract_Value'),
    Approved_Budget: resolveOptionalNonNegative('Approved_Budget'),
    Currency: String(payload.Currency || 'USD').trim(),
    Contract_Start_Date: String(payload.Contract_Start_Date || '').trim(),
    Contract_Completion_Date: String(payload.Contract_Completion_Date || '').trim(),
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Forecast_Completion_Date: String(payload.Forecast_Completion_Date || payload.Contract_Completion_Date || '').trim(),
    Actual_Completion_Date: String(payload.Actual_Completion_Date || '').trim(),
    Progress_Method: String(payload.Progress_Method || 'Approved Activity Weights').trim(),
    WBS_Hierarchy_Depth: Math.max(1, Math.min(3, Number(payload.WBS_Hierarchy_Depth) || 2)),
    Overall_Planned_Progress: resolveOptionalProgress('Overall_Planned_Progress'),
    Overall_Actual_Progress: resolveOptionalProgress('Overall_Actual_Progress'),
    Project_Status: normalizeProjectStatus_(payload.Project_Status, 'Planning'),
    Project_Health: String(payload.Project_Health || 'On Track').trim(),
    Priority: String(payload.Priority || 'Medium').trim(),
    Is_Archived: 'FALSE',
    Remarks: String(payload.Remarks || '').trim(),
    Created_At: nowDate,
    Updated_At: nowTs
  };

  let assignmentId = '';
  let assignmentRecord = null;
  let priorAuditIds = null;
  let auditAttempted = false;
  try {
    if (newId) {
      insertRecordWithProvidedId_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', newId, record);
    } else {
      newId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', 'PRJ', 3, record);
    }

    // Assign creator automatically if not global admin/management.
    assignmentRecord = {
      Assignment_ID: '',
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
    assignmentId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', 'ASG', 4, assignmentRecord);

    priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === 'CREATE_PROJECT' &&
        String(row.Module_Name || '') === 'Projects' &&
        String(row.Record_ID || '') === String(newId);
    }).map(function (row) { return String(row.Audit_ID || '').trim(); });
    auditAttempted = true;
    writeAuditLog_(ctx, 'CREATE_PROJECT', 'Projects', newId, null, record, 'Created project record');
  } catch (error) {
    const rollbackErrors = [];
    function attempt(label, fn) { try { fn(); } catch (rollbackError) { rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError)); } }
    const attemptedAssignmentId = assignmentId || String(assignmentRecord && assignmentRecord.Assignment_ID || '').trim();
    const attemptedProjectId = newId || String(record.Project_ID || '').trim();
    if (attemptedAssignmentId) attempt('creator project assignment', function () {
      deleteRecordsByIds_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, 'Assignment_ID', [attemptedAssignmentId]);
    });
    if (attemptedProjectId) attempt('project record', function () {
      deleteRecordsByIds_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', [attemptedProjectId]);
    });
    if (auditAttempted && priorAuditIds) attempt('failed project audit entry', function () {
      invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
      const prior = {};
      priorAuditIds.forEach(function (id) { prior[id] = true; });
      const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === 'CREATE_PROJECT' &&
          String(row.Module_Name || '') === 'Projects' &&
          String(row.Record_ID || '') === String(attemptedProjectId) &&
          !prior[String(row.Audit_ID || '').trim()];
      }).map(function (row) { return row.Audit_ID; });
      deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
    });
    if (rollbackErrors.length) {
      throw new Error('Project creation failed and automatic rollback was incomplete. Original error: ' +
        String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  }

  return { success: true, project: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Updates an existing project and logs previous/updated values in Audit_Logs.
 */
function apiUpdateProject(projectId, updates, reason) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const ctx = assertPermission_('Projects', 'edit', projectId);
  updates = updates || {};
  if (!projectId) throw new Error('Project_ID is required.');

  const allowedFields = [
    'Project_Name', 'Client', 'Project_Description', 'Project_Category', 'Project_Manager',
    'Project_Team', 'Project_Location', 'Contract_Value', 'Approved_Budget', 'Currency',
    'Contract_Start_Date', 'Contract_Completion_Date', 'Actual_Start_Date',
    'Forecast_Completion_Date', 'Actual_Completion_Date', 'Progress_Method',
    'Overall_Planned_Progress', 'Overall_Actual_Progress', 'Project_Status',
    'Project_Health', 'Priority', 'Remarks'
  ];
  const cleanUpdates = {};
  Object.keys(updates || {}).forEach(function (key) {
    if (allowedFields.indexOf(key) !== -1) cleanUpdates[key] = updates[key];
  });
  if (Object.prototype.hasOwnProperty.call(cleanUpdates, 'Project_Status')) {
    cleanUpdates.Project_Status = normalizeProjectStatus_(cleanUpdates.Project_Status, '');
  }
  ['Contract_Value', 'Approved_Budget'].forEach(function (field) {
    if (!Object.prototype.hasOwnProperty.call(cleanUpdates, field)) return;
    const raw = String(cleanUpdates[field] == null ? '' : cleanUpdates[field]).trim();
    if (raw === '') cleanUpdates[field] = '';
    else {
      const parsed = nullableNonNegativeNumber_(raw);
      if (parsed === null) throw new Error(field + ' must be a non-negative number.');
      cleanUpdates[field] = parsed;
    }
  });
  ['Overall_Planned_Progress', 'Overall_Actual_Progress'].forEach(function (field) {
    if (!Object.prototype.hasOwnProperty.call(cleanUpdates, field)) return;
    const raw = String(cleanUpdates[field] == null ? '' : cleanUpdates[field]).trim();
    if (raw === '') cleanUpdates[field] = '';
    else {
      const parsed = nullableProgressPercent_(raw);
      if (parsed === null) throw new Error(field + ' must be a number between 0 and 100.');
      cleanUpdates[field] = parsed;
    }
  });
  cleanUpdates.Updated_At = getNowTimestamp_();

  const existing = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  if (!existing) throw new Error('Project not found.');
  saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', cleanUpdates, true, existing,
    '', 0, ctx, '', 'UPDATE_PROJECT', 'Projects', '', reason || 'Updated project details');
  const updatedProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  return { success: true, project: updatedProject };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Recover the operational status captured immediately before project archival.
 * Older projects without a usable archive audit entry retain the historical
 * restore-to-Active behavior for backward compatibility.
 */
function getProjectStatusBeforeArchive_(projectId) {
  const rows = getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || [];
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i];
    if (String(row.Action || '') !== 'ARCHIVE_PROJECT' ||
        String(row.Module_Name || '') !== 'Projects' ||
        String(row.Record_ID || '') !== String(projectId || '')) continue;
    let previous;
    try { previous = JSON.parse(String(row.Previous_Value || '')); } catch (_) { continue; }
    const status = String(previous && previous.Project_Status || '').trim();
    if (!status || status === 'Archived') continue;
    try { return normalizeProjectStatus_(status, ''); } catch (_) {}
  }
  return 'Active';
}

/**
 * Archives or restores a project (soft-delete protection).
 */
function apiArchiveProject(projectId, archiveFlag, reason) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const ctx = assertPermission_('Projects', 'edit', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const existing = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  if (!existing) throw new Error('Project not found.');
  const updates = {
    Is_Archived: archiveFlag ? 'TRUE' : 'FALSE',
    Project_Status: archiveFlag ? 'Archived' : getProjectStatusBeforeArchive_(projectId),
    Updated_At: getNowTimestamp_()
  };
  saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', updates, true, existing,
    '', 0, ctx, '', archiveFlag ? 'ARCHIVE_PROJECT' : 'RESTORE_PROJECT', 'Projects', '',
    reason || (archiveFlag ? 'Archived project' : 'Restored project'));
  return { success: true, project: findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId) };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Fetches the active Main WBS, Activities, and Schedule Dependencies for a project.
 */
function apiGetProjectWbsAndSchedule(projectId) {
  const ctx = assertPermission_('WBS_Schedule', 'view', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || isTruthySheetFlag_(project.Is_Archived) ||
      String(project.Project_Status || '').trim().toLowerCase() === 'archived') throw new Error('Project not found or archived.');
  const progressMethod = String(project.Progress_Method || 'Approved Activity Weights');
  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));

  const activities = getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived));
  const spreadsheet = typeof getMasterSpreadsheet_ === 'function' ? getMasterSpreadsheet_() : null;
  const subActivities = spreadsheet && spreadsheet.getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES)
    ? (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).filter(r => String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];
  const tasks = spreadsheet && spreadsheet.getSheetByName(DB_CONFIG.TABS.TASKS)
    ? (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).filter(r => String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];

  const dependencies = getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES)
    .filter(r => String(r.Project_ID).trim() === pid && isActiveDependencyRecord_(r));
  let cpmSummary = { available: false, reason: 'CPM summary helper is unavailable' };
  if (typeof buildAppsScriptExecutionCpmSummary_ === 'function' || typeof buildAppsScriptCpmSummary_ === 'function') {
    try {
      // Prefer the execution-hierarchy graph. Retain the Activity-only adapter
      // for isolated legacy callers and older test/runtime integrations.
      cpmSummary = typeof buildAppsScriptExecutionCpmSummary_ === 'function'
        ? buildAppsScriptExecutionCpmSummary_(activities, subActivities, tasks, dependencies, pid)
        : buildAppsScriptCpmSummary_(activities, dependencies, pid);
    } catch (cpmError) {
      cpmSummary = { available: false, reason: String(cpmError && cpmError.message || cpmError) };
    }
  }
  let scheduleActivities = activities;
  let qualityAcceptanceStatus = 'not-required';
  let qualityAcceptanceReason = '';
  if (progressMethod === 'Accepted Quantity-Based Accomplishment') {
    try {
      assertPermission_('Quality_Management', 'view', pid);
      const acceptanceTab = DB_CONFIG.TABS.QUALITY_ACCEPTANCE;
      if (!getMasterSpreadsheet_().getSheetByName(acceptanceTab)) {
        throw new Error('Quality acceptance schema is not migrated.');
      }
      const activityIds = new Set(activities.map(row => String(row.Activity_ID || '').trim()));
      const acceptanceIds = new Set();
      const acceptedByActivity = new Map();
      (getTableRecords_(acceptanceTab) || []).filter(row =>
        String(row.Project_ID || '').trim() === pid && String(row.Status || '').trim() === 'Accepted'
      ).forEach(row => {
        const acceptanceId = String(row.Acceptance_ID || '').trim();
        const activityId = String(row.Activity_ID || '').trim();
        const quantity = Number(row.Accepted_Quantity);
        if (!acceptanceId || acceptanceIds.has(acceptanceId)) throw new Error('Accepted quality quantity IDs are missing or duplicated.');
        if (!activityId || !activityIds.has(activityId)) throw new Error('Accepted quality quantity references a missing or cross-project activity.');
        if (row.Accepted_Quantity == null || String(row.Accepted_Quantity).trim() === '' || !Number.isFinite(quantity) || quantity <= 0) {
          throw new Error('Accepted quality quantity must be finite and positive.');
        }
        acceptanceIds.add(acceptanceId);
        acceptedByActivity.set(activityId, (acceptedByActivity.get(activityId) || 0) + quantity);
      });
      scheduleActivities = activities.map(row => Object.assign({}, row, {
        Actual_Quantity: acceptedByActivity.get(String(row.Activity_ID || '').trim()) || 0
      }));
      qualityAcceptanceStatus = 'available';
    } catch (error) {
      scheduleActivities = activities.map(row => Object.assign({}, row, { Actual_Quantity: null }));
      qualityAcceptanceStatus = 'unavailable';
      qualityAcceptanceReason = String(error && error.message || error);
    }
  }

  return {
    success: true,
    meta: {
      contract: 'pms-vry.apps-script-rpc',
      schemaVersion: 1,
      endpoint: 'project-wbs-and-schedule',
      wbsHierarchyDepth: 4,
      activeHierarchy: ['Project', 'Module', 'Activity', 'Task', 'Sub-Task'],
      childHierarchySchemaAvailable: Boolean(spreadsheet.getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES) && spreadsheet.getSheetByName(DB_CONFIG.TABS.TASKS)),
      progressMethod: progressMethod,
      qualityAcceptanceStatus: qualityAcceptanceStatus,
      qualityAcceptanceReason: qualityAcceptanceReason,
      cpmAvailable: Boolean(cpmSummary && cpmSummary.available),
      calendarApplied: false
    },
    cpm: cpmSummary,
    mainWbs: mainWbs,
    activities: scheduleActivities,
    subActivities: subActivities,
    tasks: tasks,
    dependencies: dependencies,
    wbsHierarchyDepth: 4,
    canManageWbs: isPrivilegedProjectRole_(ctx.role),
    canCreateActivities: Boolean(ctx.permissions['Schedule_Activities'] && ctx.permissions['Schedule_Activities'].create),
    canEditActivities: Boolean(ctx.permissions['Schedule_Activities'] && ctx.permissions['Schedule_Activities'].edit),
    canCreate: Boolean(ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].create),
    canEdit: isPrivilegedProjectRole_(ctx.role)
  };
}

/**
 * Creates or updates a Main WBS module.
 */
function assertPrivilegedWbsRole_(projectId, action) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  assertProjectAssignment_(ctx, projectId);
  if (!isPrivilegedProjectRole_(ctx.role)) throw new Error('Permission denied: only Administrator, Project Director, Project Manager, or Assistant Project Manager may manage WBS structures.');
  return assertPermission_('WBS_Structure', action || 'edit', projectId);
}

/** Archive or restore a Main WBS or Activity. */
function assertWbsArchiveReferenceSafe_(recordType, recordId, projectId) {
  const type = String(recordType || '').trim().toLowerCase();
  const id = String(recordId || '').trim();
  const pid = String(projectId || '').trim();
  if (!id || !pid || ['main', 'activity'].indexOf(type) === -1) {
    throw new Error('A valid WBS type, record ID and project ID are required for archive reference validation.');
  }
  const readRows = function (tabName) {
    return typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
  };
  const references = type === 'main' ? [
    [DB_CONFIG.TABS.PROGRESS_UPDATES, ['Main_WBS_ID'], 'Progress update'],
    [DB_CONFIG.TABS.WEEKLY_REPORTS, ['Main_WBS_ID'], 'Weekly Report'],
    [DB_CONFIG.TABS.DELIVERABLES, ['Main_WBS_ID'], 'Deliverable'],
    [DB_CONFIG.TABS.MILESTONES, ['Main_WBS_ID'], 'Milestone'],
    [DB_CONFIG.TABS.FINANCIAL, ['Main_WBS_ID'], 'Financial Monitoring'],
    [DB_CONFIG.TABS.PROCUREMENT, ['Main_WBS_ID'], 'Procurement'],
    [DB_CONFIG.TABS.TEAM_WORKLOAD, ['Main_WBS_ID'], 'Team Workload'],
    [DB_CONFIG.TABS.RISKS, ['Related_Main_WBS_ID'], 'Risk'],
    [DB_CONFIG.TABS.PERMITS, ['Related_Main_WBS_ID'], 'Permit'],
    [DB_CONFIG.TABS.ISSUES, ['Related_Main_WBS_ID'], 'Issue'],
    [DB_CONFIG.TABS.REPOSITORY, ['Related_Main_WBS_ID'], 'Repository Link'],
    [DB_CONFIG.TABS.APPROVALS, ['Related_Main_WBS_ID'], 'Approval'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, ['WBS_ID', 'Main_WBS_ID'], 'Quality inspection'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, ['WBS_ID', 'Main_WBS_ID'], 'Quality Acceptance'],
    [DB_CONFIG.TABS.QUALITY_NCR, ['WBS_ID', 'Main_WBS_ID'], 'Quality NCR'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, ['WBS_ID', 'Main_WBS_ID'], 'Earned Value']
  ] : [
    [DB_CONFIG.TABS.PROGRESS_UPDATES, ['Activity_ID'], 'Progress update'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, ['Activity_ID'], 'Earned Value'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, ['Activity_ID'], 'Quality inspection'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, ['Activity_ID'], 'Quality Acceptance'],
    [DB_CONFIG.TABS.QUALITY_NCR, ['Activity_ID'], 'Quality NCR']
  ];
  references.forEach(function (entry) {
    const matches = readRows(entry[0]).filter(function (row) {
      return entry[1].some(function (field) { return String(row[field] || '').trim() === id; });
    });
    matches.forEach(function (row) {
      if (String(row.Project_ID || '').trim() !== pid) {
        throw new Error('Cannot archive this WBS record: ' + entry[2] +
          ' reference has missing or inconsistent project ownership.');
      }
    });
    if (matches.length) {
      throw new Error('Cannot archive this WBS record while a ' + entry[2] +
        ' record references it; retain the WBS node or reassign the governed record first.');
    }
  });
  if (type === 'activity') {
    const dependencies = readRows(DB_CONFIG.TABS.DEPENDENCIES).filter(function (row) {
      return String(row.Predecessor_ID || '').trim() === id ||
        String(row.Successor_ID || '').trim() === id;
    });
    dependencies.forEach(function (row) {
      if (String(row.Project_ID || '').trim() !== pid) {
        throw new Error('Cannot archive this Activity: schedule dependency has missing or inconsistent project ownership.');
      }
      if (isActiveDependencyRecord_(row)) {
        throw new Error('Remove or reassign active schedule dependencies before archiving this Activity.');
      }
    });
  }
  if (type === 'activity' && changeSetHasUnifiedActionReference_('WBS_Schedule', id, pid)) {
    throw new Error('Cannot archive this Activity while a Unified Action references it; close or reassign the action through the governance workflow first.');
  }
  return true;
}

function apiSetWbsRecordArchived(recordType, recordId, projectId, archiveFlag, reason) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    const ctx = assertPrivilegedWbsRole_(projectId, 'edit');
    assertExecutionProjectActive_(projectId);
    const types = { main: [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'], activity: [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'] };
    const type = String(recordType || '').toLowerCase();
    if (!types[type]) throw new Error('Invalid WBS record type.');
    const cfg = types[type];
    const existing = findRecordRowById_(cfg[0], cfg[1], recordId);
    assertRecordProjectOwnership_(existing, projectId, type + ' record');
    const pid = String(projectId || '').trim();
    if (archiveFlag && type === 'main') {
      const hasActiveChildren = (getTableRecords_(DB_CONFIG.TABS.ACTIVITIES) || []).some(row =>
        String(row.Main_WBS_ID || '').trim() === String(recordId) && !isTruthySheetFlag_(row.Is_Archived)) ||
        (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).some(row =>
          String(row.Project_ID || '').trim() === pid && String(row.Main_WBS_ID || '').trim() === String(recordId) && !isTruthySheetFlag_(row.Is_Archived)) ||
        (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).some(row =>
          String(row.Project_ID || '').trim() === pid && String(row.Main_WBS_ID || '').trim() === String(recordId) && !isTruthySheetFlag_(row.Is_Archived));
      if (hasActiveChildren) throw new Error('Archive or reassign active Activities, Sub-Activities and Tasks before archiving this Main WBS.');
    }
    if (archiveFlag && type === 'activity') {
      const hasActiveChildren = (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).some(row =>
        String(row.Activity_ID || '').trim() === String(recordId) && !isTruthySheetFlag_(row.Is_Archived)) ||
        (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).some(row =>
          String(row.Project_ID || '').trim() === pid && String(row.Activity_ID || '').trim() === String(recordId) && !isTruthySheetFlag_(row.Is_Archived));
      if (hasActiveChildren) throw new Error('Archive or reassign active Sub-Activities and Tasks before archiving this Activity.');
    }
    if (archiveFlag) {
      assertWbsArchiveReferenceSafe_(type, recordId, pid);
      if (type === 'main' &&
          changeSetHasUnifiedActionReference_('WBS_Structure', recordId, pid)) {
        throw new Error('Cannot archive this WBS record while a Unified Action references it; close or reassign the action through the governance workflow first.');
      }
    }
    if (!archiveFlag) {
      // Re-resolve ancestry under the mutation lock so restored nodes cannot
      // become active beneath an archived or missing parent.
      if (type === 'main') {
        const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
        assertRecordProjectOwnership_(project, pid, 'Main WBS project');
        if (isTruthySheetFlag_(project.Is_Archived)) {
          throw new Error('Restore the project before restoring its Main WBS records.');
        }
      } else if (type === 'activity') {
        resolveExecutionParent_('MAIN_WBS', existing.Main_WBS_ID, pid);
      }
    }
    const updates = { Is_Archived: archiveFlag ? 'TRUE' : 'FALSE' };
    const action = archiveFlag ? 'ARCHIVE_WBS_RECORD' : 'RESTORE_WBS_RECORD';
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      String(row.Action || '') === action && String(row.Module_Name || '') === 'WBS_Structure' &&
      String(row.Record_ID || '') === String(recordId)
    ).map(row => String(row.Audit_ID || '').trim());
    saveRecordAndAuditUnderLock_(cfg[0], cfg[1], updates, true, existing, '', 0, ctx, '', action, 'WBS_Structure', '',
      reason || (archiveFlag ? 'Archived WBS record' : 'Restored WBS record'));
    let rollSummary = null;
    if (type === 'main' || type === 'activity') {
      try { rollSummary = recalculateProjectProgressEngine_(pid); }
      catch (error) {
        rollbackExecutionMutationAndRecalculate_(cfg[0], cfg[1], String(recordId), pid,
          existing, action, priorAuditIds, error, 'WBS_Structure', Object.assign({}, existing, updates));
        throw error;
      }
    }
    return { success: true, recordType: type, recordId: String(recordId), isArchived: Boolean(archiveFlag), rollSummary };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function saveRecordAndAuditUnderLock_(tabName, idColumn, record, isUpdate, existing, prefix, padLength,
    ctx, createAction, updateAction, moduleName, createDescription, updateDescription,
    auditRecordIdOverride, auditPreviousValue, auditNewValue, transactionMetadata, afterIdGeneratedFn) {
  const lock = LockService.getScriptLock();
  if (!lock.hasLock()) throw new Error('Save/audit transaction requires the ScriptLock.');
  let recordId = isUpdate ? String(existing[idColumn] || '').trim() : '';
  const action = isUpdate ? updateAction : createAction;
  const snapshot = isUpdate ? Object.assign({}, existing) : null;
  if (snapshot) delete snapshot._rowIndex;
  let priorAuditIds = null;
  let auditAttempted = false;
  let auditRecordId = auditRecordIdOverride !== undefined && auditRecordIdOverride !== null
    ? String(auditRecordIdOverride) : '';
  const sameCell = function (left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const normalizedLeft = normalize(left);
    const normalizedRight = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(normalizedLeft) === flag(normalizedRight);
    }
    return String(normalizedLeft == null ? '' : normalizedLeft) ===
      String(normalizedRight == null ? '' : normalizedRight);
  };
  try {
    if (isUpdate) {
      if (!auditRecordId) auditRecordId = recordId;
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === String(action) &&
          String(row.Module_Name || '') === String(moduleName) &&
          String(row.Record_ID || '') === String(auditRecordId);
      }).map(function (row) { return String(row.Audit_ID || '').trim(); });
      updateRecordById_(tabName, idColumn, recordId, record);
      invalidateTableCache_(tabName);
      const updatedAfterImage = findRecordRowById_(tabName, idColumn, recordId);
      if (!updatedAfterImage || String(updatedAfterImage[idColumn] || '').trim() !== recordId) {
        throw new Error('Updated record read-back is missing or has an unexpected identity.');
      }
      const updateMismatches = Object.keys(record || {}).filter(function (field) {
        return field !== '_rowIndex' && !sameCell(updatedAfterImage[field], record[field], field);
      });
      if (updateMismatches.length) {
        throw new Error('Updated record read-back did not match the intended after-image: ' + updateMismatches.join(', '));
      }
    } else {
      recordId = insertRecordWithGeneratedId_(tabName, idColumn, prefix, padLength, record, null, afterIdGeneratedFn);
      if (!auditRecordId) auditRecordId = recordId;
      const createdAfterImage = findRecordRowById_(tabName, idColumn, recordId);
      if (!createdAfterImage || String(createdAfterImage[idColumn] || '').trim() !== recordId) {
        throw new Error('Created record read-back is missing or has an unexpected identity.');
      }
      const createMismatches = Object.keys(record || {}).filter(function (field) {
        return field !== '_rowIndex' && !sameCell(createdAfterImage[field], record[field], field);
      });
      if (createMismatches.length) {
        throw new Error('Created record read-back did not match the intended after-image: ' + createMismatches.join(', '));
      }
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === String(action) &&
          String(row.Module_Name || '') === String(moduleName) &&
          String(row.Record_ID || '') === String(auditRecordId);
      }).map(function (row) { return String(row.Audit_ID || '').trim(); });
    }
    if (transactionMetadata && typeof transactionMetadata === 'object') {
      transactionMetadata.priorAuditIds = (priorAuditIds || []).slice();
    }
    auditAttempted = true;
    writeAuditLog_(ctx, action, moduleName, auditRecordId,
      auditPreviousValue !== undefined ? auditPreviousValue : snapshot,
      auditNewValue !== undefined ? auditNewValue : record,
      isUpdate ? updateDescription : createDescription);
    return recordId;
  } catch (error) {
    const rollbackErrors = [];
    function attempt(label, fn) { try { fn(); } catch (e) {
      rollbackErrors.push(label + ': ' + String(e && e.message || e));
    } }
    const attemptedRecordId = recordId || String(record && record[idColumn] || '').trim();
    if (attemptedRecordId) {
      attempt('saved record', function () {
        const current = findRecordRowById_(tabName, idColumn, attemptedRecordId);
        if (!current) throw new Error('Target record is missing; automatic compensation was refused.');
        if (String(current[idColumn] || '').trim() !== attemptedRecordId) {
          throw new Error('Target record identity changed; automatic compensation was refused.');
        }
        if (isUpdate) {
          const restorePatch = {};
          Object.keys(record || {}).forEach(function (field) {
            const beforeValue = snapshot[field];
            const expectedValue = record[field];
            const currentValue = current[field];
            if (sameCell(currentValue, beforeValue, field)) return;
            if (!sameCell(currentValue, expectedValue, field)) {
              throw new Error('Field "' + field + '" changed outside the expected transaction after-image; automatic compensation was refused.');
            }
            restorePatch[field] = beforeValue;
          });
          if (Object.keys(restorePatch).length) {
            updateRecordById_(tabName, idColumn, attemptedRecordId, restorePatch);
          }
          invalidateTableCache_(tabName);
          const restoredAfterImage = findRecordRowById_(tabName, idColumn, attemptedRecordId);
          if (!restoredAfterImage || Object.keys(snapshot || {}).some(function (field) {
            return field !== '_rowIndex' && !sameCell(restoredAfterImage[field], snapshot[field], field);
          })) {
            throw new Error('Restored record read-back did not match the captured before-image.');
          }
        } else {
          Object.keys(record || {}).forEach(function (field) {
            if (!sameCell(current[field], record[field], field)) {
              throw new Error('Created record field "' + field + '" no longer matches the transaction insert image; automatic deletion was refused.');
            }
          });
          deleteRecordsByIds_(tabName, idColumn, [attemptedRecordId]);
          invalidateTableCache_(tabName);
          if (findRecordRowById_(tabName, idColumn, attemptedRecordId)) {
            throw new Error('Created record remains after compensating delete.');
          }
        }
      });
      if (auditAttempted && priorAuditIds) attempt('failed audit entry', function () {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(function (id) { prior[id] = true; });
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === String(action) &&
            String(row.Module_Name || '') === String(moduleName) &&
            String(row.Record_ID || '') === String(auditRecordId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
    }
    if (rollbackErrors.length) throw new Error('Record save failed and automatic rollback was incomplete. Original error: ' +
      String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
    throw error;
  }
}

function deleteRecordWithAuditRollbackUnderLock_(tabName, idColumn, recordId, action, moduleName, ctx, existing, description) {
  const lock = LockService.getScriptLock();
  if (!lock.hasLock()) throw new Error('Delete/audit transaction requires the ScriptLock.');
  const beforeAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
    return String(row.Action || '') === String(action) &&
      String(row.Module_Name || '') === String(moduleName) &&
      String(row.Record_ID || '') === String(recordId);
  }).map(function (row) { return String(row.Audit_ID || '').trim(); });
  const snapshot = Object.assign({}, existing);
  delete snapshot._rowIndex;
  const sameStoredCell = function (left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const a = normalize(left), b = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    return String(a == null ? '' : a) === String(b == null ? '' : b);
  };
  try {
    deleteRecordsByIds_(tabName, idColumn, [recordId]);
    const remaining = findRecordRowById_(tabName, idColumn, recordId);
    if (remaining) throw new Error('Deleted record read-back still found the target row.');
    writeAuditLog_(ctx, action, moduleName, recordId, snapshot, null, description);
    return { success: true };
  } catch (error) {
    const rollbackErrors = [];
    function attempt(label, fn) { try { fn(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
    attempt('deleted record', function () {
      const current = findRecordRowById_(tabName, idColumn, recordId);
      if (current) {
        const mismatches = Object.keys(snapshot).filter(function (field) {
          return !sameStoredCell(current[field], snapshot[field], field);
        });
        if (mismatches.length) {
          throw new Error('A same-ID replacement row differs from the captured before-image; restoration is unsafe: ' + mismatches.join(', '));
        }
        return;
      }
      insertRecords_(tabName, [snapshot]);
      const restored = findRecordRowById_(tabName, idColumn, recordId);
      if (!restored) throw new Error('Restored record read-back is missing.');
      const restoreMismatches = Object.keys(snapshot).filter(function (field) {
        return !sameStoredCell(restored[field], snapshot[field], field);
      });
      if (restoreMismatches.length) {
        throw new Error('Restored record read-back did not match the captured before-image: ' + restoreMismatches.join(', '));
      }
    });
    attempt('failed delete audit entry', function () {
      invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
      const prior = {};
      beforeAuditIds.forEach(function (id) { prior[id] = true; });
      const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === String(action) &&
          String(row.Module_Name || '') === String(moduleName) &&
          String(row.Record_ID || '') === String(recordId) &&
          !prior[String(row.Audit_ID || '').trim()];
      }).map(function (row) { return row.Audit_ID; });
      deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
    });
    if (rollbackErrors.length) throw new Error('Record deletion failed and automatic rollback was incomplete. Original error: ' +
      error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
    throw error;
  }
}

function rollbackDeletedWbsRecordAndRecalculate_(tabName, idField, recordId, projectId, existing, priorAuditIds, originalError) {
  const rollbackErrors = [];
  function attempt(label, action) {
    try { action(); } catch (error) { rollbackErrors.push(label + ': ' + error.message); }
  }
  const snapshot = Object.assign({}, existing || {});
  delete snapshot._rowIndex;
  function sameCell(left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const a = normalize(left), b = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    return String(a == null ? '' : a) === String(b == null ? '' : b);
  }
  function matchesSnapshot(row) {
    if (!row) return false;
    return Object.keys(snapshot).every(function (field) {
      return sameCell(row[field], snapshot[field], field);
    });
  }
  attempt('deleted WBS record', function () {
    invalidateTableCache_(tabName);
    const current = findRecordRowById_(tabName, idField, recordId);
    if (!current) {
      let insertError = null;
      try { insertRecords_(tabName, [snapshot]); }
      catch (error) { insertError = error; }
      const restored = findRecordRowById_(tabName, idField, recordId);
      if (!matchesSnapshot(restored)) {
        throw insertError || new Error('Restored WBS record read-back did not match the captured before-image.');
      }
      return;
    }
    // A same-ID row is considered restored only when the complete captured
    // before-image matches; never overwrite an externally replaced record.
    if (!matchesSnapshot(current)) {
      throw new Error('A replacement row with the deleted ' + idField +
        ' no longer matches the captured before-image; restoration requires Administrator reconciliation.');
    }
  });
  attempt('failed WBS delete audit entry', function () {
    invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
    const prior = {};
    (priorAuditIds || []).forEach(function (id) { prior[String(id)] = true; });
    const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === 'DELETE_WBS_RECORD' &&
        String(row.Module_Name || '') === 'WBS_Structure' &&
        String(row.Record_ID || '') === String(recordId) &&
        !prior[String(row.Audit_ID || '').trim()];
    }).map(function (row) { return row.Audit_ID; });
    deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
  });
  attempt('restored WBS progress roll-up', function () {
    recalculateProjectProgressEngine_(String(projectId || (existing && existing.Project_ID) || ''));
  });
  if (rollbackErrors.length) {
    throw new Error('WBS deletion progress recalculation failed and automatic rollback was incomplete. Original error: ' +
      String(originalError && originalError.message || originalError) + '. Rollback errors: ' + rollbackErrors.join(' | '));
  }
}
function apiDeleteWbsRecord(recordType, recordId, projectId, reason) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    const ctx = assertPrivilegedWbsRole_(projectId, 'delete');
    assertExecutionProjectActive_(projectId);
    const types = { main: [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'], activity: [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'] };
    const type = String(recordType || '').toLowerCase();
    if (!types[type]) throw new Error('Invalid WBS record type.');
    const cfg = types[type];
    const existing = findRecordRowById_(cfg[0], cfg[1], recordId);
    assertRecordProjectOwnership_(existing, projectId, type + ' record');
    const pid = String(projectId).trim();
    if (type === 'main') {
      // Reuse the cross-module preflight so WBS deletion also respects
      // financial, workload, risk, quality and EVM references—not only children.
      changeSetValidateDeleteSafety_('scope', recordId, pid, existing, null);
    } else {
      // The dedicated WBS endpoint must enforce the same cross-module
      // protections as approved change-set deletion.
      changeSetValidateDeleteSafety_('schedule', recordId, pid, existing, null);
    }
    const priorDeleteAuditIds = (type === 'activity' || type === 'main') ?
      (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === 'DELETE_WBS_RECORD' &&
          String(row.Module_Name || '') === 'WBS_Structure' &&
          String(row.Record_ID || '') === String(recordId);
      }).map(function (row) { return String(row.Audit_ID || '').trim(); }) : [];
    const deletion = deleteRecordWithAuditRollbackUnderLock_(cfg[0], cfg[1], recordId, 'DELETE_WBS_RECORD', 'WBS_Structure', ctx, existing,
      reason || 'Deleted WBS record');
    if (type === 'activity' || type === 'main') {
      try {
        // Removing either an Activity or Main WBS changes a weighted-progress
        // denominator and can change the owning Main WBS/project roll-up.
        deletion.rollSummary = recalculateProjectProgressEngine_(pid);
      } catch (progressError) {
        rollbackDeletedWbsRecordAndRecalculate_(cfg[0], cfg[1], String(recordId), pid,
          existing, priorDeleteAuditIds, progressError);
        throw progressError;
      }
    }
    return Object.assign(deletion, { recordType: type, recordId: String(recordId) });
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function assertScheduleActivityPermission_(projectId, action, existingActivity) {
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error((ctx && ctx.error) || 'Authentication required.');
  assertProjectAssignment_(ctx, projectId);
  if (['create', 'edit'].indexOf(action) === -1) throw new Error('Permission denied for schedule activity operation.');
  if (!isPrivilegedProjectRole_(ctx.role) && normalizeRoleName_(ctx.role) !== 'Project Team Member') throw new Error('Permission denied for schedule activity operation.');
  if (normalizeRoleName_(ctx.role) === 'Project Team Member' && action === 'edit') {
    const owner = String((existingActivity && (existingActivity.Created_By_Email || existingActivity.Owner_Email || existingActivity.Assigned_To_Email || existingActivity.Created_By)) || '').trim().toLowerCase();
    if (!owner || owner !== String(ctx.email || '').trim().toLowerCase()) {
      throw new Error('Project Team Members may edit only activities assigned to or created by their own account.');
    }
  }
  return assertPermission_('Schedule_Activities', action, projectId);
}

function apiSaveMainWbs(payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const requestedMainWbsId = String(payload.Main_WBS_ID || '').trim();
  const ctx = assertPrivilegedWbsRole_(payload.Project_ID, requestedMainWbsId ? 'edit' : 'create');
  const existing = requestedMainWbsId
    ? findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', requestedMainWbsId) : null;
  if (requestedMainWbsId && !existing) throw new Error('Main WBS record not found.');
  const isUpdate = Boolean(existing);
  if (isUpdate) assertRecordProjectOwnership_(existing, payload.Project_ID, 'Main WBS record');
  // Preserve fields not exposed by the current edit form.
  if (isUpdate) payload = Object.assign({}, existing, payload);

  const depthProject = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', payload.Project_ID);
  if (!depthProject) throw new Error('Project not found.');
  if (isTruthySheetFlag_(depthProject.Is_Archived) || String(depthProject.Project_Status || '').trim().toLowerCase() === 'archived') {
    throw new Error('Archived projects cannot receive new or updated Main WBS records; restore the project first.');
  }
  if (isUpdate && isTruthySheetFlag_(existing.Is_Archived)) {
    throw new Error('Archived Main WBS records cannot be edited through the ordinary save endpoint; restore the record through the WBS archive workflow first.');
  }
  if (Number(depthProject.WBS_Hierarchy_Depth || 2) < 1) throw new Error('Invalid WBS hierarchy configuration.');
  if (!payload.Project_ID || !String(payload.Module_Name || '').trim()) {
    throw new Error('Project ID and Module Name are required for Main WBS.');
  }

  const resolveNonNegativeInput = function (field) {
    const raw = String(payload[field] == null ? '' : payload[field]).trim();
    if (raw === '') return '';
    const parsed = nullableNonNegativeNumber_(raw);
    if (parsed === null) throw new Error(field + ' must be a non-negative number.');
    return parsed;
  };
  const resolveProgressInput = function (field) {
    const raw = String(payload[field] == null ? '' : payload[field]).trim();
    if (raw === '') return '';
    const parsed = nullableProgressPercent_(raw);
    if (parsed === null) throw new Error(field + ' must be a number between 0 and 100.');
    return parsed;
  };
  const resolveDurationInput = function (field, startField, finishField) {
    const raw = String(payload[field] == null ? '' : payload[field]).trim();
    if (raw !== '') {
      const parsed = nullableNonNegativeNumber_(raw);
      if (parsed === null) throw new Error(field + ' must be a non-negative number.');
      return parsed;
    }
    const startDate = String(payload[startField] || '').trim();
    const finishDate = String(payload[finishField] || '').trim();
    if (!startDate || !finishDate) return '';
    const calculated = calculateDurationDays_(startDate, finishDate, false);
    const parsedCalculated = nullableNonNegativeNumber_(calculated);
    return parsedCalculated === null ? '' : parsedCalculated;
  };
  const baseDur = resolveDurationInput('Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date');
  const actDur = resolveDurationInput('Actual_Duration', 'Actual_Start_Date', 'Actual_Finish_Date');

  let mainWbsId = isUpdate ? String(payload.Main_WBS_ID).trim() : '';
  const mainWbsCode = String(payload.WBS_Code || mainWbsId).trim();
  const assertUniqueMainWbsCode = function (code, excludedId) {
    if (!code) throw new Error('Main WBS Code is required.');
    if ((getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).some(function (x) {
      return String(x.Project_ID) === String(payload.Project_ID) &&
        String(x.WBS_Code || x.Main_WBS_ID || '').trim().toLowerCase() === code.toLowerCase() &&
        String(x.Main_WBS_ID) !== String(excludedId || '') && !isTruthySheetFlag_(x.Is_Archived);
    })) throw new Error('Duplicate Main WBS Code in this project.');
  };
  if (isUpdate) assertUniqueMainWbsCode(mainWbsCode, mainWbsId);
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
    WBS_Weight: resolveNonNegativeInput('WBS_Weight'),
    Baseline_Start_Date: String(payload.Baseline_Start_Date || '').trim(),
    Baseline_Finish_Date: String(payload.Baseline_Finish_Date || '').trim(),
    Baseline_Duration: baseDur,
    Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
    Actual_Finish_Date: String(payload.Actual_Finish_Date || '').trim(),
    Actual_Duration: actDur,
    Planned_Progress: resolveProgressInput('Planned_Progress'),
    Actual_Progress: resolveProgressInput('Actual_Progress'),
    Status: String(payload.Status || 'Not Started').trim(),
    Is_Archived: 'FALSE',
    Remarks: String(payload.Remarks || '').trim()
  };

  mainWbsId = saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record, isUpdate, existing,
    'MWBS', 3, ctx, 'CREATE_MAIN_WBS', 'UPDATE_MAIN_WBS', 'WBS_Schedule',
    'Created Main WBS', 'Updated Main WBS', undefined, undefined, undefined, undefined,
    function (createdRecord, generatedId) {
      const resolvedCode = String(createdRecord.WBS_Code || generatedId).trim();
      assertUniqueMainWbsCode(resolvedCode, generatedId);
      createdRecord.WBS_Code = resolvedCode;
    });

  return { success: true, mainWbs: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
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

function normalizeScheduleDependencyInput_(typeValue, lagValue) {
  const type = String(typeValue == null || typeValue === '' ? 'FS' : typeValue).trim().toUpperCase();
  if (!['FS', 'SS', 'FF', 'SF'].includes(type)) {
    throw new Error('Dependency type must be FS, SS, FF, or SF.');
  }
  const rawLag = String(lagValue == null || lagValue === '' ? '0' : lagValue).trim();
  const lag = Number(rawLag);
  if (!Number.isFinite(lag) || !Number.isInteger(lag)) {
    throw new Error('Dependency lag/lead must be a whole number of working days.');
  }
  return { type: type, lag: lag };
}

function apiSaveActivity(payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  
    const submittedPayload = Object.assign({}, payload || {});
    const requestedActivityId = String(payload.Activity_ID || '').trim();
    // Authenticate and verify project-scoped edit permission before resolving a
    // caller-supplied record ID; owner-specific Team Member checks follow below.
    if (requestedActivityId) assertPermission_('Schedule_Activities', 'edit', payload.Project_ID);
    const existing = requestedActivityId
      ? findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', requestedActivityId) : null;
    if (requestedActivityId && !existing) throw new Error('Activity record not found.');
    const isUpdate = Boolean(existing);
    if (isUpdate) assertRecordProjectOwnership_(existing, payload.Project_ID, 'Activity record');
    if (isUpdate && isTruthySheetFlag_(existing.Is_Archived)) {
      throw new Error('Archived Activities cannot be edited through the ordinary Activity save endpoint; restore the Activity first.');
    }
    const ctx = assertScheduleActivityPermission_(payload.Project_ID, isUpdate ? 'edit' : 'create', existing);
    // Preserve fields not exposed by the current edit form.
    if (isUpdate) payload = Object.assign({}, existing, payload);
  
    if (!payload.Project_ID || !String(payload.Activity_Name || '').trim()) {
      throw new Error('Project ID and Activity Name are required.');
    }
    assertExecutionProjectActive_(payload.Project_ID);
    let activityMain = null;
    if (payload.Main_WBS_ID) {
      activityMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID);
      assertRecordProjectOwnership_(activityMain, payload.Project_ID, 'Activity Main WBS');
      if (isTruthySheetFlag_(activityMain.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated Activities.');
    }
    // Activities belong directly to a Main WBS; Sub-WBS is not a valid parent tier.
    if (!payload.Main_WBS_ID) throw new Error('Select a Main WBS for this Schedule Activity.');
    if (isUpdate && String(existing.Main_WBS_ID || '').trim() !== String(payload.Main_WBS_ID || '').trim()) {
      assertExecutionReparentSafe_('ACTIVITY', requestedActivityId, String(payload.Project_ID));
    }
    const currentActivityDependencies = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (d) {
      return String(d.Project_ID || '').trim() === String(payload.Project_ID).trim() && String(d.Successor_ID || '').trim() === String(isUpdate ? existing.Activity_ID : '').trim() && isActiveDependencyRecord_(d);
    });
    if (payload.Predecessor_ID || currentActivityDependencies.length || (isUpdate && existing.Predecessor_ID)) {
      assertPermission_('Dependencies', isUpdate ? 'edit' : 'create', payload.Project_ID);
    }
    if (payload.Predecessor_ID) {
      const predecessorId = String(payload.Predecessor_ID).trim();
      const predecessorActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', predecessorId);
      assertRecordProjectOwnership_(predecessorActivity, payload.Project_ID, 'Predecessor activity');
      if (isTruthySheetFlag_(predecessorActivity.Is_Archived)) {
        throw new Error('Archived predecessor Activities cannot be selected for a new or updated schedule dependency.');
      }
      const successorIdForCycle = isUpdate ? String(existing.Activity_ID) : 'PENDING_NEW_ACTIVITY';
      if (isUpdate && wouldCreateDependencyCycle_(payload.Project_ID, predecessorId, successorIdForCycle)) throw new Error('This dependency would create a circular schedule relationship.');
      if (isUpdate && predecessorId === String(existing.Activity_ID)) throw new Error('An activity cannot be its own predecessor.');
    }
  
    const resolveNonNegativeInput = function (field) {
      const raw = String(payload[field] == null ? '' : payload[field]).trim();
      if (raw === '') return '';
      const parsed = nullableNonNegativeNumber_(raw);
      if (parsed === null) throw new Error(field + ' must be a non-negative number.');
      return parsed;
    };
    const resolveProgressInput = function (field) {
      const inputValue = Object.prototype.hasOwnProperty.call(submittedPayload, field)
        ? submittedPayload[field]
        : (isUpdate && (existing.Progress_Input_Initialized === true || String(existing.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
          ? existing['Reported_' + field] : payload[field]);
      const raw = String(inputValue == null ? '' : inputValue).trim();
      if (raw === '') return '';
      const parsed = nullableProgressPercent_(raw);
      if (parsed === null) throw new Error(field + ' must be a number between 0 and 100.');
      return parsed;
    };
    const resolveDurationInput = function (field, startField, finishField) {
      const raw = String(payload[field] == null ? '' : payload[field]).trim();
      if (raw !== '') {
        const parsed = nullableNonNegativeNumber_(raw);
        if (parsed === null) throw new Error(field + ' must be a non-negative number.');
        return parsed;
      }
      const startDate = String(payload[startField] || '').trim();
      const finishDate = String(payload[finishField] || '').trim();
      if (!startDate || !finishDate) return '';
      const calculated = calculateDurationDays_(startDate, finishDate, false);
      const parsedCalculated = nullableNonNegativeNumber_(calculated);
      return parsedCalculated === null ? '' : parsedCalculated;
    };
    const baseDur = resolveDurationInput('Baseline_Duration', 'Baseline_Start_Date', 'Baseline_Finish_Date');
    const dependencyInput = normalizeScheduleDependencyInput_(payload.Dependency_Type, payload.Lag_Or_Lead_Days);
  
    const refFinish = payload.Actual_Finish_Date || payload.Forecast_Finish_Date || '';
    const varianceDays = calculateScheduleVarianceDays_(payload.Baseline_Finish_Date, refFinish);
  
    let actId = isUpdate ? String(payload.Activity_ID).trim() : '';
  
    const record = {
      Activity_ID: actId,
      Project_ID: String(payload.Project_ID).trim(),
      Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
      Predecessor_ID: String(payload.Predecessor_ID || '').trim(),
      Dependency_Type: dependencyInput.type,
      Lag_Or_Lead_Days: dependencyInput.lag,
      Created_By_Email: isUpdate ? String(existing.Created_By_Email || ctx.email).trim().toLowerCase() : String(ctx.email || '').trim().toLowerCase(),
      Updated_By_Email: String(ctx.email || '').trim().toLowerCase(),
      Activity_Name: String(payload.Activity_Name).trim(),
      Responsible_Person: String(payload.Responsible_Person || '').trim(),
      Activity_Weight: resolveNonNegativeInput('Activity_Weight'),
      Target_Quantity: resolveNonNegativeInput('Target_Quantity'),
      Actual_Quantity: resolveNonNegativeInput('Actual_Quantity'),
      Unit_Of_Measure: String(payload.Unit_Of_Measure || '').trim(),
      Baseline_Start_Date: String(payload.Baseline_Start_Date || '').trim(),
      Baseline_Finish_Date: String(payload.Baseline_Finish_Date || '').trim(),
      Baseline_Duration: baseDur,
      Forecast_Start_Date: String(payload.Forecast_Start_Date || payload.Baseline_Start_Date || '').trim(),
      Forecast_Finish_Date: String(payload.Forecast_Finish_Date || payload.Baseline_Finish_Date || '').trim(),
      Actual_Start_Date: String(payload.Actual_Start_Date || '').trim(),
      Actual_Finish_Date: String(payload.Actual_Finish_Date || '').trim(),
      Planned_Progress: resolveProgressInput('Planned_Progress'),
      Actual_Progress: resolveProgressInput('Actual_Progress'),
      Reported_Planned_Progress: resolveProgressInput('Planned_Progress'),
      Reported_Actual_Progress: resolveProgressInput('Actual_Progress'),
      Progress_Input_Initialized: true,
      Schedule_Variance_Days: varianceDays,
      Is_Critical: payload.Is_Critical ? 'TRUE' : 'FALSE',
      Status: String(payload.Status || 'Not Started').trim(),
      Remarks: String(payload.Remarks || '').trim()
    };
  
    const auditAction = isUpdate ? 'UPDATE_ACTIVITY' : 'CREATE_ACTIVITY';
    // Read the pre-existing audit identity set before the first record or
    // dependency write. A read failure must not strand a partially saved
    // Activity with changed dependencies and a recalculated project roll-up.
    let priorAuditIds = [];
    let activityAuditSnapshotCaptured = false;
    if (isUpdate) {
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === auditAction &&
          String(row.Module_Name || '') === 'WBS_Schedule' &&
          String(row.Record_ID || '') === String(actId);
      }).map(function (row) { return String(row.Audit_ID || '').trim(); });
      activityAuditSnapshotCaptured = true;
    }
    if (isUpdate && currentActivityDependencies.length) {
      assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', currentActivityDependencies);
      const activePredecessorCounts = Object.create(null);
      currentActivityDependencies.forEach(function (dependency) {
        const predecessorId = String(dependency.Predecessor_ID || '').trim();
        if (!predecessorId) throw new Error('An active dependency is missing Predecessor_ID; Administrator review is required.');
        activePredecessorCounts[predecessorId] = (activePredecessorCounts[predecessorId] || 0) + 1;
        if (activePredecessorCounts[predecessorId] > 1) {
          throw new Error('Multiple active dependency records exist for the same Activity predecessor; Administrator review is required.');
        }
      });
    }
    let activityAuditPrevious = null;
    let activityAuditUpdated = record;
    let dependencyRows = [];
    let createdDependencyId = '';
    let activityProgressRollup = null;
    let activityWriteStarted = false;
    try {
      // Keep the Activity write inside the same compensation boundary as its
      // dependency synchronization and derived project-progress recalculation.
      // A Sheets write may partially persist and then throw.
      activityWriteStarted = true;
      if (isUpdate) {
        const res = updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, record);
        activityAuditPrevious = res.previous;
        activityAuditUpdated = res.updated;
      } else {
        insertRecordWithGeneratedId_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', 'ACT', 4, record);
        actId = record.Activity_ID;
      }

      // Synchronize the activity's single predecessor relationship; keep removed links as inactive history.
      dependencyRows = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(function (d) {
        return String(d.Project_ID || '').trim() === record.Project_ID && String(d.Successor_ID || '').trim() === actId && isActiveDependencyRecord_(d);
      });
      const selectedPredecessor = String(payload.Predecessor_ID || '').trim();
      const dependencyType = dependencyInput.type;
      const lagDays = dependencyInput.lag;
      const legacyPredecessorId = String(existing && existing.Predecessor_ID || '').trim();
      // The activity form owns only its legacy single-predecessor link. Preserve
      // additional CPM relationships managed by other workflows/imports.
      const managedDependencyRows = dependencyRows.filter(function (d) {
        return String(d.Remarks || '').trim() === 'Linked via WBS & Schedule' ||
          (legacyPredecessorId && String(d.Predecessor_ID || '').trim() === legacyPredecessorId);
      });
      const sameDependency = selectedPredecessor ? managedDependencyRows.find(function (d) {
        return String(d.Predecessor_ID || '').trim() === selectedPredecessor;
      }) : null;
      const existingUnmanagedSelection = selectedPredecessor ? dependencyRows.find(function (d) {
        return String(d.Predecessor_ID || '').trim() === selectedPredecessor &&
          managedDependencyRows.indexOf(d) === -1;
      }) : null;
      if (existingUnmanagedSelection &&
          (String(existingUnmanagedSelection.Dependency_Type || 'FS').trim().toUpperCase() !== dependencyType ||
           Number(existingUnmanagedSelection.Lag_Or_Lead_Days || 0) !== lagDays)) {
        throw new Error('The selected predecessor is already part of a separately managed CPM relationship; edit that relationship through its owning workflow instead of the legacy Activity form.');
      }
      managedDependencyRows.forEach(function (d) {
        if (!selectedPredecessor || String(d.Predecessor_ID || '').trim() !== selectedPredecessor) {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', d.Dependency_ID, { Is_Active: 'FALSE', Updated_By: ctx.email, Updated_At: getNowTimestamp_() });
        }
      });
      if (selectedPredecessor) {
        if (sameDependency) {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', sameDependency.Dependency_ID, { Dependency_Type: dependencyType, Lag_Or_Lead_Days: lagDays, Is_Active: 'TRUE', Updated_By: ctx.email, Updated_At: getNowTimestamp_() });
        } else if (!existingUnmanagedSelection) {
          const dependencyRecord = {
            Dependency_ID: '', Project_ID: record.Project_ID,
            Predecessor_ID: selectedPredecessor, Successor_ID: actId,
            Dependency_Type: dependencyType, Lag_Or_Lead_Days: lagDays,
            Is_Active: 'TRUE', Created_By: ctx.email, Created_At: getNowTimestamp_(),
            Updated_By: ctx.email, Updated_At: getNowTimestamp_(), Remarks: 'Linked via WBS & Schedule'
          };
          insertRecordWithGeneratedId_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', 'DEP', 4, dependencyRecord);
          createdDependencyId = dependencyRecord.Dependency_ID;
        }
      }

      // Activity weights, quantities, progress and WBS assignment are inputs to
      // the project roll-up; keep derived WBS/project progress in sync atomically.
      activityProgressRollup = recalculateProjectProgressEngine_(record.Project_ID);
    
    } catch (dependencyError) {
      // Compensation must be best-effort across every affected table. A failure
      // while removing a newly-created dependency must not prevent restoration
      // of the Activity, prior dependency state, or derived progress.
      const dependencyRollbackErrors = [];
      function attemptDependencyRollback(label, action) {
        try { action(); } catch (rollbackError) {
          dependencyRollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError));
        }
      }
      if (createdDependencyId) attemptDependencyRollback('new dependency row', function () {
        deleteRecordsByIds_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', [createdDependencyId]);
      });
      if (activityWriteStarted && isUpdate) {
        attemptDependencyRollback('Activity record', function () {
          updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, existing);
        });
      } else if (activityWriteStarted) {
        // insertRecordWithGeneratedId_ assigns the ID to record before the
        // Sheets write, so recover it even when setValues throws after a
        // partial persist and the helper never returns.
        actId = actId || String(record.Activity_ID || '').trim();
        if (actId) attemptDependencyRollback('new Activity record', function () {
          deleteRecordsByIds_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', [actId]);
        });
      }
      dependencyRows.forEach(function(previousDependency) {
        attemptDependencyRollback('prior dependency ' + String(previousDependency.Dependency_ID || ''), function () {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', previousDependency.Dependency_ID, previousDependency);
        });
      });
      attemptDependencyRollback('project progress roll-up', function () {
        recalculateProjectProgressEngine_(record.Project_ID);
      });
      if (dependencyRollbackErrors.length) {
        throw new Error('Activity save failed and automatic rollback was incomplete. Original error: ' +
          String(dependencyError && dependencyError.message || dependencyError) +
          '. Rollback errors: ' + dependencyRollbackErrors.join(' | '));
      }
      throw dependencyError;
    }
    try {
      if (!isUpdate) {
        priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === 'WBS_Schedule' &&
            String(row.Record_ID || '') === String(actId);
        }).map(function (row) { return String(row.Audit_ID || '').trim(); });
        activityAuditSnapshotCaptured = true;
      }
      writeAuditLog_(ctx, auditAction, 'WBS_Schedule', actId, activityAuditPrevious, activityAuditUpdated,
        (isUpdate ? 'Updated' : 'Created') + ' schedule activity');
    } catch (auditError) {
      const rollbackErrors = [];
      function attemptActivityRollback(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attemptActivityRollback('activity record', function () {
        if (isUpdate) updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, existing);
        else deleteRecordsByIds_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', [actId]);
      });
      attemptActivityRollback('project progress roll-up', function () {
        recalculateProjectProgressEngine_(record.Project_ID);
      });
      if (createdDependencyId) attemptActivityRollback('new dependency row', function () {
        deleteRecordsByIds_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', [createdDependencyId]);
      });
      dependencyRows.forEach(function (previousDependency) {
        attemptActivityRollback('prior dependency ' + String(previousDependency.Dependency_ID || ''), function () {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', previousDependency.Dependency_ID, previousDependency);
        });
      });
      attemptActivityRollback('failed activity audit', function () {
        if (!activityAuditSnapshotCaptured) return;
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(function (id) { prior[id] = true; });
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === 'WBS_Schedule' &&
            String(row.Record_ID || '') === String(actId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Activity save failed and automatic rollback was incomplete. Original error: ' +
        auditError.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw auditError;
    }
    return { success: true, activity: record, rollSummary: activityProgressRollup };
  
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}


/**
 * Resolve an active hierarchy parent and return its immutable project ancestry.
 * Parent resolution is repeated while ScriptLock is held by the caller.
 */
function assertExecutionReparentSafe_(recordTypeValue, recordIdValue, projectIdValue) {
  const type = String(recordTypeValue || '').trim().toUpperCase();
  const recordId = String(recordIdValue || '').trim();
  const projectId = String(projectIdValue || '').trim();
  if (!recordId || !projectId || ['ACTIVITY', 'SUB_ACTIVITY', 'TASK'].indexOf(type) === -1) {
    throw new Error('A valid execution record type, ID and project are required for re-parent validation.');
  }
  const referenceSpecs = type === 'ACTIVITY' ? [
    [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Activity_ID', 'Sub-Activity'],
    [DB_CONFIG.TABS.TASKS, 'Activity_ID', 'Task'],
    [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Activity_ID', 'Progress update'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Activity_ID', 'Quality inspection'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Activity_ID', 'Quality Acceptance'],
    [DB_CONFIG.TABS.QUALITY_NCR, 'Activity_ID', 'Quality NCR'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'Activity_ID', 'Earned Value evidence']
  ] : type === 'SUB_ACTIVITY' ? [
    [DB_CONFIG.TABS.TASKS, 'Sub_Activity_ID', 'Task'],
    [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Sub_Activity_ID', 'Progress update'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Sub_Activity_ID', 'Quality inspection'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Sub_Activity_ID', 'Quality Acceptance'],
    [DB_CONFIG.TABS.QUALITY_NCR, 'Sub_Activity_ID', 'Quality NCR'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'Sub_Activity_ID', 'Earned Value evidence']
  ] : [
    [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Task_ID', 'Progress update'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Task_ID', 'Quality inspection'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, 'Task_ID', 'Quality Acceptance'],
    [DB_CONFIG.TABS.QUALITY_NCR, 'Task_ID', 'Quality NCR'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, 'Task_ID', 'Earned Value evidence']
  ];
  const readOptional = function (tabName) {
    return typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
  };
  for (let i = 0; i < referenceSpecs.length; i++) {
    const spec = referenceSpecs[i];
    const matches = readOptional(spec[0]).filter(function (row) {
      return String(row[spec[1]] || '').trim() === recordId;
    });
    matches.forEach(function (row) {
      if (String(row.Project_ID || '').trim() !== projectId) {
        throw new Error('Cannot re-parent this ' + type + ': ' + spec[2] +
          ' reference has missing or inconsistent project ownership.');
      }
    });
    if (matches.length) {
      throw new Error('Cannot re-parent this ' + type + ' while ' + spec[2] +
        ' records reference it; retain the existing parent or reassign the governed records first.');
    }
  }
  if (typeof changeSetHasUnifiedActionReference_ === 'function' &&
      changeSetHasUnifiedActionReference_('WBS_Schedule', recordId, projectId)) {
    throw new Error('Cannot re-parent this ' + type + ' while a Unified Action references it; reassign the action through the governance workflow first.');
  }
  return true;
}


function assertExecutionProjectActive_(projectIdValue) {
  const projectId = String(projectIdValue || '').trim();
  if (!projectId) throw new Error('Project_ID is required.');
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', projectId);
  if (!project) throw new Error('Project not found: ' + projectId);
  if (isTruthySheetFlag_(project.Is_Archived) ||
      String(project.Project_Status || '').trim().toLowerCase() === 'archived') {
    throw new Error('Archived projects cannot receive new or updated execution records; restore the project first.');
  }
  return project;
}

function resolveExecutionParent_(parentTypeValue, parentIdValue, projectIdValue) {
  const parentType = String(parentTypeValue || '').trim().toUpperCase();
  const parentId = String(parentIdValue || '').trim();
  const projectId = String(projectIdValue || '').trim();
  if (!projectId || !parentId) throw new Error('Project_ID and Parent_ID are required.');
  const config = {
    MAIN_WBS: [DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID'],
    ACTIVITY: [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID'],
    SUB_ACTIVITY: [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID']
  };
  if (!config[parentType]) throw new Error('Parent_Type must be MAIN_WBS, ACTIVITY, or SUB_ACTIVITY.');
  const parent = findRecordRowById_(config[parentType][0], config[parentType][1], parentId);
  assertRecordProjectOwnership_(parent, projectId, parentType + ' parent');
  if (isTruthySheetFlag_(parent.Is_Archived)) throw new Error('Archived hierarchy records cannot receive new or updated children.');
  if (parentType === 'MAIN_WBS') {
    return { Parent_Type: parentType, Parent_ID: parentId, Main_WBS_ID: parentId, Activity_ID: '', Sub_Activity_ID: '' };
  }
  if (parentType === 'ACTIVITY') {
    const mainId = String(parent.Main_WBS_ID || '').trim();
    if (!mainId) throw new Error('Activity parent has no Main_WBS_ID.');
    const mainWbs = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
    assertRecordProjectOwnership_(mainWbs, projectId, 'Activity Main WBS');
    if (isTruthySheetFlag_(mainWbs.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated descendants.');
    return { Parent_Type: parentType, Parent_ID: parentId, Main_WBS_ID: mainId, Activity_ID: parentId, Sub_Activity_ID: '' };
  }
  const activityId = String(parent.Activity_ID || '').trim();
  const mainId = String(parent.Main_WBS_ID || '').trim();
  if (!activityId || !mainId) throw new Error('Sub-Activity parent is missing its Activity or Main WBS ancestry.');
  const activity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId);
  assertRecordProjectOwnership_(activity, projectId, 'Sub-Activity Activity');
  if (isTruthySheetFlag_(activity.Is_Archived)) throw new Error('Archived Activity records cannot receive new or updated descendants.');
  if (String(activity.Main_WBS_ID || '').trim() !== mainId) throw new Error('Sub-Activity ancestry does not match its Activity parent.');
  const mainWbs = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', mainId);
  assertRecordProjectOwnership_(mainWbs, projectId, 'Sub-Activity Main WBS');
  if (isTruthySheetFlag_(mainWbs.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated descendants.');
  return { Parent_Type: parentType, Parent_ID: parentId, Main_WBS_ID: mainId, Activity_ID: activityId, Sub_Activity_ID: parentId };
}

function normalizeExecutionChildPayload_(payload, recordName) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error(recordName + ' payload must be an object.');
  const result = {};
  const fields = ['Code', 'Name', 'Description', 'Sequence', 'Responsible_Person', 'Assigned_To_User_ID',
    'Assigned_To_Email', 'Unit', 'Target_Quantity', 'Actual_Quantity', 'Weight',
    'Baseline_Start_Date', 'Baseline_Finish_Date', 'Baseline_Duration',
    'Actual_Start_Date', 'Actual_Finish_Date', 'Actual_Duration',
    'Planned_Progress', 'Actual_Progress', 'Status'];
  fields.forEach(function (field) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) result[field] = payload[field];
  });
  const name = String(result.Name || '').trim();
  if (!name) throw new Error(recordName + ' name is required.');
  ['Target_Quantity', 'Actual_Quantity', 'Weight', 'Baseline_Duration', 'Actual_Duration', 'Sequence'].forEach(function (field) {
    if (result[field] === undefined || result[field] === '') return;
    const value = Number(result[field]);
    if (!Number.isFinite(value) || value < 0) throw new Error(field + ' must be a non-negative number.');
    result[field] = value;
  });
  ['Planned_Progress', 'Actual_Progress'].forEach(function (field) {
    if (result[field] === undefined || result[field] === '') return;
    const value = Number(result[field]);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(field + ' must be between 0 and 100.');
    result[field] = value;
  });
  return result;
}


function preserveExecutionFields_(record, normalized, existing, fieldPairs) {
  if (!existing) return record;
  fieldPairs.forEach(function (pair) {
    const source = pair[0], target = pair[1];
    if (!Object.prototype.hasOwnProperty.call(normalized, source)) {
      const initialized = existing.Progress_Input_Initialized === true ||
        String(existing.Progress_Input_Initialized || '').toUpperCase() === 'TRUE';
      record[target] = target.indexOf('Reported_') === 0 && !initialized
        ? existing[source] : existing[target];
    }
  });
  return record;
}

function rollbackExecutionMutationAndRecalculate_(tabName, idField, recordId, projectId, existing, auditAction, priorAuditIds, originalError, moduleName, expectedAfterImage) {
  const rollbackErrors = [];
  function attempt(label, action) {
    try { action(); } catch (error) { rollbackErrors.push(label + ': ' + error.message); }
  }
  function sameCell(left, right, field) {
    const normalize = function (value) {
      return value instanceof Date
        ? formatDatabaseCellValue_(value, field, getMasterSpreadsheet_().getSpreadsheetTimeZone())
        : value;
    };
    const a = normalize(left), b = normalize(right);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    return String(a == null ? '' : a) === String(b == null ? '' : b);
  }
  function isBlankExtra(value, field) {
    if (value == null || value === '') return true;
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_)/i.test(String(field || ''))) {
      return !sameCell(value, false, field);
    }
    return false;
  }
  function matchesImage(row, image) {
    if (!row || !image) return false;
    const imageKeys = Object.keys(image).filter(key => key !== '_rowIndex');
    const imageKeySet = Object.create(null);
    imageKeys.forEach(key => { imageKeySet[key] = true; });
    const mismatchedFields = imageKeys.filter(key => !sameCell(row[key], image[key], key));
    const unexpectedNonblankFields = Object.keys(row).filter(key =>
      key !== '_rowIndex' && !imageKeySet[key] && !isBlankExtra(row[key], key));
    return mismatchedFields.length === 0 && unexpectedNonblankFields.length === 0;
  }
  attempt('execution record', function () {
    // Refresh before inspecting the target. Restore/delete only when the current
    // row is either the captured before-image or the exact after-image produced
    // by this transaction; never overwrite an unrelated same-ID row.
    invalidateTableCache_(tabName);
    const current = findRecordRowById_(tabName, idField, recordId);
    if (!existing) {
      if (!current) return;
      if (!matchesImage(current, expectedAfterImage)) {
        throw new Error('A same-ID execution row does not match the created transaction record; cleanup requires Administrator reconciliation.');
      }
      let deleteError = null;
      try { deleteRecordsByIds_(tabName, idField, [recordId]); }
      catch (error) { deleteError = error; }
      if (findRecordRowById_(tabName, idField, recordId)) {
        throw deleteError || new Error('Created execution row remains after compensating delete.');
      }
      return;
    }
    const snapshot = Object.assign({}, existing);
    delete snapshot._rowIndex;
    if (!current) {
      let insertError = null;
      try { insertRecords_(tabName, [snapshot]); }
      catch (error) { insertError = error; }
      const restored = findRecordRowById_(tabName, idField, recordId);
      if (!matchesImage(restored, snapshot)) {
        throw insertError || new Error('Restored execution record read-back did not match the captured before-image.');
      }
      return;
    }
    if (matchesImage(current, snapshot)) return;
    if (!matchesImage(current, expectedAfterImage)) {
      throw new Error('A same-ID execution row matches neither the captured before-image nor this transaction after-image; restoration requires Administrator reconciliation.');
    }
    let updateError = null;
    try { updateRecordById_(tabName, idField, recordId, snapshot); }
    catch (error) { updateError = error; }
    const restored = findRecordRowById_(tabName, idField, recordId);
    if (!matchesImage(restored, snapshot)) {
      throw updateError || new Error('Restored execution record read-back did not match the captured before-image.');
    }
  });
  attempt('execution audit entry', function () {
    invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
    const prior = {};
    (priorAuditIds || []).forEach(id => { prior[String(id)] = true; });
    const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      String(row.Action || '') === String(auditAction) &&
      String(row.Module_Name || '') === String(moduleName || 'WBS_Schedule') &&
      String(row.Record_ID || '') === String(recordId) &&
      !prior[String(row.Audit_ID || '').trim()]
    ).map(row => row.Audit_ID);
    deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
  });
  attempt('restored hierarchy progress', function () {
    recalculateProjectProgressEngine_(String(projectId || (existing && existing.Project_ID) || ''));
  });
  if (rollbackErrors.length) {
    throw new Error('Execution record save/archive failed and automatic rollback was incomplete. Original error: ' +
      String(originalError && originalError.message || originalError) + '. Rollback errors: ' + rollbackErrors.join(' | '));
  }
}
function findExecutionScheduleNode_(projectId, nodeId) {
  const pid = String(projectId || '').trim();
  const id = String(nodeId || '').trim();
  if (!pid || !id) throw new Error('Project_ID and schedule node ID are required.');
  assertExecutionProjectActive_(pid);
  const configs = [
    [DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', 'ACTIVITY'],
    [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', 'SUB_ACTIVITY'],
    [DB_CONFIG.TABS.TASKS, 'Task_ID', 'TASK']
  ];
  const matches = [];
  configs.forEach(config => {
    const row = (getTableRecords_(config[0]) || []).find(item => String(item[config[1]] || '').trim() === id);
    if (row) matches.push({ row: row, type: config[2], tab: config[0], idField: config[1] });
  });
  if (matches.length !== 1) throw new Error(matches.length ? 'Schedule node ID is ambiguous across hierarchy tables.' : 'Schedule node was not found.');
  const match = matches[0];
  assertRecordProjectOwnership_(match.row, pid, 'Schedule dependency node');
  if (isTruthySheetFlag_(match.row.Is_Archived)) throw new Error('Archived schedule nodes cannot participate in dependencies.');
  return match;
}

function apiSaveExecutionDependency(projectId, payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!payload || typeof payload !== 'object') throw new Error('Dependency payload is required.');
    const pid = String(projectId || '').trim();
    const predecessorId = String(payload.Predecessor_ID || '').trim();
    const successorId = String(payload.Successor_ID || '').trim();
    if (!pid || !successorId) throw new Error('Project_ID and Successor_ID are required.');
    if (predecessorId && predecessorId === successorId) throw new Error('A schedule node cannot depend on itself.');
    // Authorize project-scoped dependency write access before looking up node
    // IDs or reading existing links, preventing authenticated but unassigned
    // users from probing another project's schedule identifiers.
    let dependencyCreateContext = null;
    let dependencyEditContext = null;
    try { dependencyCreateContext = assertPermission_('Dependencies', 'create', pid); } catch (ignoreCreatePermission) {}
    try { dependencyEditContext = assertPermission_('Dependencies', 'edit', pid); } catch (ignoreEditPermission) {}
    if (!dependencyCreateContext && !dependencyEditContext) {
      throw new Error('Permission denied: dependency create or edit access is required for this project.');
    }
    const successor = findExecutionScheduleNode_(pid, successorId);
    if (successor.type === 'ACTIVITY') throw new Error('Activity dependencies remain managed by the Activity schedule editor.');
    const managed = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(row =>
      String(row.Project_ID || '').trim() === pid &&
      String(row.Successor_ID || '').trim() === successorId &&
      String(row.Remarks || '') === 'Linked via Execution Hierarchy' &&
      isActiveDependencyRecord_(row));
    assertUniqueRecordIdsForMutation_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', managed);
    const relation = predecessorId ? normalizeScheduleDependencyInput_(payload.Dependency_Type, payload.Lag_Or_Lead_Days) : null;
    const predecessor = predecessorId ? findExecutionScheduleNode_(pid, predecessorId) : null;
    if (predecessorId && wouldCreateDependencyCycle_(pid, predecessorId, successorId)) {
      throw new Error('This dependency would create a circular schedule relationship.');
    }
    const samePair = predecessorId ? managed.find(row => String(row.Predecessor_ID || '').trim() === predecessorId) : null;
    if (!predecessorId && !managed.length) return { success: true, dependency: null, cleared: 0 };
    const allRows = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(row =>
      String(row.Project_ID || '').trim() === pid &&
      String(row.Predecessor_ID || '').trim() === predecessorId &&
      String(row.Successor_ID || '').trim() === successorId);
    const activePairRows = predecessorId ? allRows.filter(isActiveDependencyRecord_) : [];
    if (activePairRows.length > 1) {
      throw new Error('Multiple active dependency records exist for this predecessor/successor pair; Administrator review is required.');
    }
    const activePair = activePairRows[0] || null;
    if (activePair && !samePair) {
      throw new Error('This relationship is managed by another schedule workflow and cannot be overwritten here.');
    }
    const requiresEdit = Boolean(managed.length || activePair);
    const ctx = requiresEdit ? dependencyEditContext : dependencyCreateContext;
    if (!ctx) throw new Error('Permission denied: ' + (requiresEdit ? 'dependency edit' : 'dependency create') + ' access is required.');
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      ['ARCHIVE_EXECUTION_DEPENDENCY', 'UPDATE_EXECUTION_DEPENDENCY', 'CREATE_EXECUTION_DEPENDENCY'].includes(String(row.Action || '')) &&
      String(row.Module_Name || '') === 'WBS_Schedule'
    ).map(row => String(row.Audit_ID || '').trim());
    const now = getNowTimestamp_();
    const changed = [];
    let createdId = '';
    let createdRecord = null;
    try {
      // This form manages one primary predecessor for each child node. Other
      // separately managed relationships are retained.
      managed.forEach(row => {
        if (predecessorId && String(row.Predecessor_ID || '').trim() === predecessorId) return;
        // Register the before-image before attempting the write: Sheets may
        // partially persist and then throw before updateRecordById_ returns.
        changed.push({ id: row.Dependency_ID, previous: JSON.parse(JSON.stringify(row)) });
        const result = updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', row.Dependency_ID, {
          Is_Active: 'FALSE', Updated_By: ctx.email, Updated_At: now
        });
        writeAuditLog_(ctx, 'ARCHIVE_EXECUTION_DEPENDENCY', 'WBS_Schedule', row.Dependency_ID,
          result.previous, result.updated, 'Removed execution hierarchy predecessor link');
      });
      if (!predecessorId) return { success: true, dependency: null, cleared: changed.length };
      if (samePair) {
        changed.push({ id: samePair.Dependency_ID, previous: JSON.parse(JSON.stringify(samePair)) });
        const result = updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', samePair.Dependency_ID, {
          Dependency_Type: relation.type, Lag_Or_Lead_Days: relation.lag,
          Is_Active: 'TRUE', Updated_By: ctx.email, Updated_At: now
        });
        writeAuditLog_(ctx, 'UPDATE_EXECUTION_DEPENDENCY', 'WBS_Schedule', samePair.Dependency_ID,
          result.previous, result.updated, 'Updated execution hierarchy dependency');
        return { success: true, dependency: result.updated };
      }
      const record = {
        Dependency_ID: '', Project_ID: pid, Predecessor_ID: predecessorId, Successor_ID: successorId,
        Dependency_Type: relation.type, Lag_Or_Lead_Days: relation.lag, Is_Active: 'TRUE',
        Created_By: ctx.email, Created_At: now, Updated_By: ctx.email, Updated_At: now,
        Remarks: 'Linked via Execution Hierarchy'
      };
      createdRecord = record;
      createdId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', 'DEP', 4, record);
      writeAuditLog_(ctx, 'CREATE_EXECUTION_DEPENDENCY', 'WBS_Schedule', createdId, null, record,
        'Created execution hierarchy dependency');
      return { success: true, dependency: Object.assign({}, record, { Dependency_ID: createdId }) };
    } catch (error) {
      const rollbackErrors = [];
      function attemptRollback(label, action) {
        try { action(); } catch (rollbackError) {
          rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError));
        }
      }
      createdId = createdId || String(createdRecord && createdRecord.Dependency_ID || '').trim();
      if (createdId) {
        attemptRollback('created dependency', function () {
          deleteRecordsByIds_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', [createdId]);
        });
      }
      changed.slice().reverse().forEach(item => {
        attemptRollback('dependency ' + item.id, function () {
          updateRecordById_(DB_CONFIG.TABS.DEPENDENCIES, 'Dependency_ID', item.id, item.previous);
        });
      });
      attemptRollback('dependency audit entries', function () {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(id => { prior[String(id)] = true; });
        const touchedIds = new Set(changed.map(item => String(item.id || '').trim()).concat(createdId ? [String(createdId)] : []));
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
          ['ARCHIVE_EXECUTION_DEPENDENCY', 'UPDATE_EXECUTION_DEPENDENCY', 'CREATE_EXECUTION_DEPENDENCY'].includes(String(row.Action || '')) &&
          String(row.Module_Name || '') === 'WBS_Schedule' &&
          touchedIds.has(String(row.Record_ID || '').trim()) &&
          !prior[String(row.Audit_ID || '').trim()]
        ).map(row => row.Audit_ID);
        if (newIds.length) deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) {
        throw new Error('Execution dependency update failed and rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
  } finally { if (ownsLock) lock.releaseLock(); }
}

function resolveExecutionBaselineDuration_(normalized) {
  if (normalized.Baseline_Duration !== undefined && normalized.Baseline_Duration !== '') return normalized.Baseline_Duration;
  const start = String(normalized.Baseline_Start_Date || '').trim();
  const finish = String(normalized.Baseline_Finish_Date || '').trim();
  if (!start || !finish) return undefined;
  const duration = nullableNonNegativeNumber_(calculateDurationDays_(start, finish, false));
  return duration === null ? undefined : duration;
}

function apiSaveSubActivity(payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!payload || typeof payload !== 'object') throw new Error('Sub-Activity payload is required.');
    const projectId = String(payload.Project_ID || '').trim();
    const requestedId = String(payload.Sub_Activity_ID || '').trim();
    const ctx = assertPrivilegedWbsRole_(projectId, requestedId ? 'edit' : 'create');
    const project = assertExecutionProjectActive_(projectId);
    const existing = requestedId ? findRecordRowById_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', requestedId) : null;
    if (requestedId && !existing) throw new Error('Sub-Activity record not found.');
    if (existing) assertRecordProjectOwnership_(existing, projectId, 'Sub-Activity record');
    if (existing && isTruthySheetFlag_(existing.Is_Archived)) {
      throw new Error('Archived Sub-Activities cannot be edited through the ordinary save endpoint; restore the Sub-Activity first.');
    }
    const activityId = String(payload.Activity_ID || (existing && existing.Activity_ID) || '').trim();
    const ancestry = resolveExecutionParent_('ACTIVITY', activityId, projectId);
    if (existing && (String(existing.Activity_ID || '').trim() !== ancestry.Activity_ID ||
        String(existing.Main_WBS_ID || '').trim() !== ancestry.Main_WBS_ID)) {
      assertExecutionReparentSafe_('SUB_ACTIVITY', requestedId, projectId);
    }
    const normalized = normalizeExecutionChildPayload_({
      Name: payload.Sub_Activity_Name,
      Code: payload.Sub_Activity_Code,
      Description: payload.Description, Sequence: payload.Sequence,
      Responsible_Person: payload.Responsible_Person, Unit: payload.Unit,
      Target_Quantity: payload.Target_Quantity, Actual_Quantity: payload.Actual_Quantity,
      Weight: payload.Activity_Weight, Baseline_Start_Date: payload.Baseline_Start_Date,
      Baseline_Finish_Date: payload.Baseline_Finish_Date, Baseline_Duration: payload.Baseline_Duration,
      Actual_Start_Date: payload.Actual_Start_Date, Actual_Finish_Date: payload.Actual_Finish_Date,
      Actual_Duration: payload.Actual_Duration, Planned_Progress: payload.Planned_Progress,
      Actual_Progress: payload.Actual_Progress, Status: payload.Status
    }, 'Sub-Activity');
    normalized.Baseline_Duration = resolveExecutionBaselineDuration_(normalized);
    const now = getNowTimestamp_();
    const record = Object.assign({}, ancestry, {
      Project_ID: projectId, Sub_Activity_Code: String(normalized.Code || '').trim(),
      Sub_Activity_Name: normalized.Name, Description: normalized.Description || '',
      Sequence: normalized.Sequence === undefined ? '' : normalized.Sequence,
      Responsible_Person: normalized.Responsible_Person || '', Unit: normalized.Unit || '',
      Target_Quantity: normalized.Target_Quantity === undefined ? '' : normalized.Target_Quantity,
      Actual_Quantity: normalized.Actual_Quantity === undefined ? '' : normalized.Actual_Quantity,
      Activity_Weight: normalized.Weight === undefined ? '' : normalized.Weight,
      Baseline_Start_Date: normalized.Baseline_Start_Date || '', Baseline_Finish_Date: normalized.Baseline_Finish_Date || '',
      Baseline_Duration: normalized.Baseline_Duration === undefined ? '' : normalized.Baseline_Duration,
      Actual_Start_Date: normalized.Actual_Start_Date || '', Actual_Finish_Date: normalized.Actual_Finish_Date || '',
      Actual_Duration: normalized.Actual_Duration === undefined ? '' : normalized.Actual_Duration,
      Planned_Progress: normalized.Planned_Progress === undefined ? '' : normalized.Planned_Progress,
      Actual_Progress: normalized.Actual_Progress === undefined ? '' : normalized.Actual_Progress,
      Reported_Planned_Progress: normalized.Planned_Progress === undefined ? '' : normalized.Planned_Progress,
      Reported_Actual_Progress: normalized.Actual_Progress === undefined ? '' : normalized.Actual_Progress,
      Progress_Input_Initialized: true,
      Status: normalized.Status || (existing && existing.Status) || 'Not Started',
      Is_Archived: 'FALSE', Updated_By: ctx.email, Updated_At: now
    });
    preserveExecutionFields_(record, normalized, existing, [
      ['Code', 'Sub_Activity_Code'], ['Description', 'Description'], ['Sequence', 'Sequence'],
      ['Responsible_Person', 'Responsible_Person'], ['Unit', 'Unit'], ['Target_Quantity', 'Target_Quantity'],
      ['Actual_Quantity', 'Actual_Quantity'], ['Weight', 'Activity_Weight'],
      ['Baseline_Start_Date', 'Baseline_Start_Date'], ['Baseline_Finish_Date', 'Baseline_Finish_Date'],
      ['Baseline_Duration', 'Baseline_Duration'], ['Actual_Start_Date', 'Actual_Start_Date'],
      ['Actual_Finish_Date', 'Actual_Finish_Date'], ['Actual_Duration', 'Actual_Duration'],
      ['Planned_Progress', 'Planned_Progress'], ['Actual_Progress', 'Actual_Progress'],
      ['Planned_Progress', 'Reported_Planned_Progress'], ['Actual_Progress', 'Reported_Actual_Progress'],
      ['Status', 'Status']
    ]);
    if (!existing) { record.Created_By = ctx.email; record.Created_At = now; }
    const auditAction = existing ? 'UPDATE_SUB_ACTIVITY' : 'CREATE_SUB_ACTIVITY';
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      String(row.Action || '') === auditAction && String(row.Module_Name || '') === 'WBS_Schedule' &&
      String(row.Record_ID || '') === String(requestedId || '')
    ).map(row => String(row.Audit_ID || '').trim());
    const id = saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', record,
      Boolean(existing), existing, 'SAC', 4, ctx, 'CREATE_SUB_ACTIVITY', 'UPDATE_SUB_ACTIVITY',
      'WBS_Schedule', 'Created Sub-Activity', 'Updated Sub-Activity');
    let rollSummary;
    try { rollSummary = recalculateProjectProgressEngine_(projectId); }
    catch (error) {
      rollbackExecutionMutationAndRecalculate_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID', id,
        projectId, existing, auditAction, priorAuditIds, error, 'WBS_Schedule', Object.assign({}, existing || {}, record, { Sub_Activity_ID: id }));
      throw error;
    }
    return { success: true, subActivity: Object.assign({}, record, { Sub_Activity_ID: id }), rollSummary };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSaveTask(payload) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!payload || typeof payload !== 'object') throw new Error('Task payload is required.');
    const projectId = String(payload.Project_ID || '').trim();
    const requestedId = String(payload.Task_ID || '').trim();
    const ctx = assertPrivilegedWbsRole_(projectId, requestedId ? 'edit' : 'create');
    const project = assertExecutionProjectActive_(projectId);
    const existing = requestedId ? findRecordRowById_(DB_CONFIG.TABS.TASKS, 'Task_ID', requestedId) : null;
    if (requestedId && !existing) throw new Error('Task record not found.');
    if (existing) assertRecordProjectOwnership_(existing, projectId, 'Task record');
    if (existing && isTruthySheetFlag_(existing.Is_Archived)) {
      throw new Error('Archived Tasks cannot be edited through the ordinary save endpoint; restore the Task first.');
    }
    const inferredLegacyParentType = existing ?
      (String(existing.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
       String(existing.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS') : '';
    const parentType = String(payload.Parent_Type || (existing && existing.Parent_Type) || inferredLegacyParentType).trim().toUpperCase();
    const inferredLegacyParentId = existing ? (parentType === 'SUB_ACTIVITY' ? existing.Sub_Activity_ID :
      parentType === 'ACTIVITY' ? existing.Activity_ID : existing.Main_WBS_ID) : '';
    const parentId = String(payload.Parent_ID || (existing && existing.Parent_ID) || inferredLegacyParentId || '').trim();
    if (parentType !== 'SUB_ACTIVITY') {
      throw new Error('Sub-Tasks must be assigned to an immediate Task parent. Direct Module or Activity parent relationships are not permitted.');
    }
    const ancestry = resolveExecutionParent_(parentType, parentId, projectId);
    const existingParentType = existing ? String(existing.Parent_Type || '').trim().toUpperCase() || inferredLegacyParentType : '';
    const existingParentId = existing ? String(existing.Parent_ID || '').trim() || inferredLegacyParentId : '';
    const parentChanged = Boolean(existing) && (
      existingParentType !== parentType || existingParentId !== parentId ||
      String(existing.Main_WBS_ID || '').trim() !== ancestry.Main_WBS_ID ||
      String(existing.Activity_ID || '').trim() !== ancestry.Activity_ID ||
      String(existing.Sub_Activity_ID || '').trim() !== ancestry.Sub_Activity_ID
    );
    if (parentChanged) assertExecutionReparentSafe_('TASK', requestedId, projectId);
    const normalized = normalizeExecutionChildPayload_({
      Name: payload.Task_Name, Code: payload.Task_Code, Description: payload.Description,
      Sequence: payload.Sequence, Assigned_To_User_ID: payload.Assigned_To_User_ID,
      Assigned_To_Email: payload.Assigned_To_Email, Unit: payload.Unit,
      Target_Quantity: payload.Target_Quantity, Actual_Quantity: payload.Actual_Quantity,
      Weight: payload.Task_Weight, Baseline_Start_Date: payload.Baseline_Start_Date,
      Baseline_Finish_Date: payload.Baseline_Finish_Date, Baseline_Duration: payload.Baseline_Duration,
      Actual_Start_Date: payload.Actual_Start_Date, Actual_Finish_Date: payload.Actual_Finish_Date,
      Actual_Duration: payload.Actual_Duration, Planned_Progress: payload.Planned_Progress,
      Actual_Progress: payload.Actual_Progress, Status: payload.Status
    }, 'Task');
    normalized.Baseline_Duration = resolveExecutionBaselineDuration_(normalized);
    const now = getNowTimestamp_();
    const record = Object.assign({}, ancestry, {
      Project_ID: projectId, Task_Code: String(normalized.Code || '').trim(), Task_Name: normalized.Name,
      Description: normalized.Description || '', Sequence: normalized.Sequence === undefined ? '' : normalized.Sequence,
      Assigned_To_User_ID: normalized.Assigned_To_User_ID || '', Assigned_To_Email: normalized.Assigned_To_Email || '',
      Unit: normalized.Unit || '', Target_Quantity: normalized.Target_Quantity === undefined ? '' : normalized.Target_Quantity,
      Actual_Quantity: normalized.Actual_Quantity === undefined ? '' : normalized.Actual_Quantity,
      Task_Weight: normalized.Weight === undefined ? '' : normalized.Weight,
      Baseline_Start_Date: normalized.Baseline_Start_Date || '', Baseline_Finish_Date: normalized.Baseline_Finish_Date || '',
      Baseline_Duration: normalized.Baseline_Duration === undefined ? '' : normalized.Baseline_Duration,
      Actual_Start_Date: normalized.Actual_Start_Date || '', Actual_Finish_Date: normalized.Actual_Finish_Date || '',
      Actual_Duration: normalized.Actual_Duration === undefined ? '' : normalized.Actual_Duration,
      Planned_Progress: normalized.Planned_Progress === undefined ? '' : normalized.Planned_Progress,
      Actual_Progress: normalized.Actual_Progress === undefined ? '' : normalized.Actual_Progress,
      Reported_Planned_Progress: normalized.Planned_Progress === undefined ? '' : normalized.Planned_Progress,
      Reported_Actual_Progress: normalized.Actual_Progress === undefined ? '' : normalized.Actual_Progress,
      Progress_Input_Initialized: true,
      Status: normalized.Status || (existing && existing.Status) || 'Not Started',
      Is_Archived: 'FALSE', Updated_By: ctx.email, Updated_At: now
    });
    preserveExecutionFields_(record, normalized, existing, [
      ['Code', 'Task_Code'], ['Description', 'Description'], ['Sequence', 'Sequence'],
      ['Assigned_To_User_ID', 'Assigned_To_User_ID'], ['Assigned_To_Email', 'Assigned_To_Email'],
      ['Unit', 'Unit'], ['Target_Quantity', 'Target_Quantity'], ['Actual_Quantity', 'Actual_Quantity'],
      ['Weight', 'Task_Weight'], ['Baseline_Start_Date', 'Baseline_Start_Date'],
      ['Baseline_Finish_Date', 'Baseline_Finish_Date'], ['Baseline_Duration', 'Baseline_Duration'],
      ['Actual_Start_Date', 'Actual_Start_Date'], ['Actual_Finish_Date', 'Actual_Finish_Date'],
      ['Actual_Duration', 'Actual_Duration'], ['Planned_Progress', 'Planned_Progress'],
      ['Actual_Progress', 'Actual_Progress'],
      ['Planned_Progress', 'Reported_Planned_Progress'], ['Actual_Progress', 'Reported_Actual_Progress'],
      ['Status', 'Status']
    ]);
    if (!existing) { record.Created_By = ctx.email; record.Created_At = now; }
    const auditAction = existing ? 'UPDATE_TASK' : 'CREATE_TASK';
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      String(row.Action || '') === auditAction && String(row.Module_Name || '') === 'WBS_Schedule' &&
      String(row.Record_ID || '') === String(requestedId || '')
    ).map(row => String(row.Audit_ID || '').trim());
    const id = saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.TASKS, 'Task_ID', record,
      Boolean(existing), existing, 'TSK', 4, ctx, 'CREATE_TASK', 'UPDATE_TASK',
      'WBS_Schedule', 'Created Task', 'Updated Task');
    let rollSummary;
    try { rollSummary = recalculateProjectProgressEngine_(projectId); }
    catch (error) {
      rollbackExecutionMutationAndRecalculate_(DB_CONFIG.TABS.TASKS, 'Task_ID', id,
        projectId, existing, auditAction, priorAuditIds, error, 'WBS_Schedule', Object.assign({}, existing || {}, record, { Task_ID: id }));
      throw error;
    }
    return { success: true, task: Object.assign({}, record, { Task_ID: id }), rollSummary };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiArchiveExecutionRecord(recordTypeValue, recordIdValue, projectIdValue, archiveFlag, reason) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const type = String(recordTypeValue || '').trim().toUpperCase();
    const config = type === 'SUB_ACTIVITY' ? [DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID'] :
      type === 'TASK' ? [DB_CONFIG.TABS.TASKS, 'Task_ID'] : null;
    if (!config) throw new Error('Execution record type must be SUB_ACTIVITY or TASK.');
    const ctx = assertPrivilegedWbsRole_(projectIdValue, 'edit');
    // Both archive and restore are project mutations; archived projects are read-only.
    assertExecutionProjectActive_(projectIdValue);
    const existing = findRecordRowById_(config[0], config[1], recordIdValue);
    assertRecordProjectOwnership_(existing, projectIdValue, type + ' record');
    if (archiveFlag && type === 'SUB_ACTIVITY') {
      const activeTasks = (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).filter(row =>
        (String(row.Sub_Activity_ID || '').trim() === String(recordIdValue).trim() ||
         (String(row.Parent_Type || '').trim().toUpperCase() === 'SUB_ACTIVITY' &&
          String(row.Parent_ID || '').trim() === String(recordIdValue).trim())) &&
        !isTruthySheetFlag_(row.Is_Archived));
      if (activeTasks.length) throw new Error('Archive or reassign active Tasks before archiving this Sub-Activity.');
    }
    if (archiveFlag) {
      const readOptionalReferences = function (tabName) {
        return typeof getOptionalTableRecords_ === 'function'
          ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
      };
      const childField = type === 'SUB_ACTIVITY' ? 'Sub_Activity_ID' : 'Task_ID';
      const findExecutionReferences = function (tabName) {
        return readOptionalReferences(tabName).filter(row =>
          String(row[childField] || '').trim() === String(recordIdValue).trim());
      };
      const assertExecutionReferenceOwnership = function (rows, label) {
        rows.forEach(row => {
          // A matching reference with missing or foreign project ownership is
          // ambiguous data, not evidence that the reference can be ignored.
          if (String(row.Project_ID || '').trim() !== String(projectIdValue || '').trim()) {
            throw new Error('Cannot archive this execution record: ' + label +
              ' reference has missing or inconsistent project ownership.');
          }
        });
      };
      // Historical progress and quality records retain execution-node identity.
      // Do not archive a node while any such cross-module row still points to it.
      const historicalReferenceTabs = [
        [DB_CONFIG.TABS.PROGRESS_UPDATES, 'Progress update'],
        [DB_CONFIG.TABS.QUALITY_INSPECTIONS, 'Quality inspection'],
        [DB_CONFIG.TABS.QUALITY_NCR, 'Quality NCR']
      ];
      historicalReferenceTabs.forEach(entry => {
        const references = findExecutionReferences(entry[0]);
        assertExecutionReferenceOwnership(references, entry[1]);
        if (references.length) {
          throw new Error('Cannot archive this execution record while a ' + entry[1] + ' record references it; retain the execution node or reassign the governed record first.');
        }
      });
      const acceptanceReferences = findExecutionReferences(DB_CONFIG.TABS.QUALITY_ACCEPTANCE);
      assertExecutionReferenceOwnership(acceptanceReferences, 'Quality Acceptance');
      const blockingAcceptanceReferences = acceptanceReferences.filter(row =>
        ['REJECTED', 'CANCELLED', 'CANCELED', 'WITHDRAWN', 'SUPERSEDED'].indexOf(
          String(row.Status || '').trim().toUpperCase()) === -1);
      if (blockingAcceptanceReferences.length) {
        throw new Error('Cannot archive this execution record while an active or accepted Quality Acceptance record references it. Complete, reject, withdraw or reassign the acceptance through a governed workflow first.');
      }
      if (changeSetHasUnifiedActionReference_('WBS_Schedule', recordIdValue, projectIdValue)) {
        throw new Error('Cannot archive this execution record while a Unified Action references it; close or reassign the action through the governance workflow first.');
      }
      const allEarnedValueReferences = findExecutionReferences(DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE);
      assertExecutionReferenceOwnership(allEarnedValueReferences, 'Earned Value');
      const earnedValueReferences = allEarnedValueReferences.filter(row =>
        String(row.Approval_Status || '').trim() !== 'Rejected');
      if (earnedValueReferences.length) {
        throw new Error('Cannot archive this execution record while submitted or approved Earned Value evidence references it.');
      }
      // A child execution node may participate in CPM even when it has no
      // quality/EVM child-level links yet. Never archive a node while an
      // active dependency still points to it; otherwise the schedule graph
      // would retain a dangling predecessor/successor.
      const dependencyReferences = (getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES) || []).filter(row =>
        String(row.Predecessor_ID || '').trim() === String(recordIdValue).trim() ||
        String(row.Successor_ID || '').trim() === String(recordIdValue).trim());
      dependencyReferences.forEach(row => {
        if (String(row.Project_ID || '').trim() !== String(projectIdValue || '').trim()) {
          throw new Error('Cannot archive this execution record: a dependency reference has missing or inconsistent project ownership.');
        }
        if (isActiveDependencyRecord_(row)) {
          throw new Error('Remove or reassign active schedule dependencies before archiving this execution record.');
        }
      });
    }
    let restoreAncestry = null;
    if (!archiveFlag) {
      assertExecutionProjectActive_(projectIdValue);
      if (type === 'SUB_ACTIVITY') {
        restoreAncestry = resolveExecutionParent_('ACTIVITY', existing.Activity_ID, projectIdValue);
        const storedMainId = String(existing.Main_WBS_ID || '').trim();
        if (storedMainId && storedMainId !== restoreAncestry.Main_WBS_ID) {
          throw new Error('Cannot restore this Sub-Activity: stored Main WBS ancestry does not match its Activity parent.');
        }
        restoreAncestry = {
          Main_WBS_ID: restoreAncestry.Main_WBS_ID,
          Activity_ID: restoreAncestry.Activity_ID
        };
      } else {
        const legacyType = String(existing.Parent_Type || '').trim().toUpperCase() ||
          (String(existing.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
           String(existing.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
        const legacyId = existing.Parent_ID || (legacyType === 'SUB_ACTIVITY' ? existing.Sub_Activity_ID :
          legacyType === 'ACTIVITY' ? existing.Activity_ID : existing.Main_WBS_ID);
        const resolvedParent = resolveExecutionParent_(legacyType, legacyId, projectIdValue);
        ['Main_WBS_ID', 'Activity_ID', 'Sub_Activity_ID'].forEach(function (field) {
          const stored = String(existing[field] || '').trim();
          const expected = String(resolvedParent[field] || '').trim();
          if (stored && stored !== expected) {
            throw new Error('Cannot restore this Task: stored ' + field + ' ancestry does not match its resolved parent.');
          }
        });
        restoreAncestry = {
          Parent_Type: resolvedParent.Parent_Type,
          Parent_ID: resolvedParent.Parent_ID,
          Main_WBS_ID: resolvedParent.Main_WBS_ID,
          Activity_ID: resolvedParent.Activity_ID,
          Sub_Activity_ID: resolvedParent.Sub_Activity_ID
        };
      }
    }
    const updates = Object.assign({
      Is_Archived: archiveFlag ? 'TRUE' : 'FALSE',
      Updated_By: ctx.email,
      Updated_At: getNowTimestamp_()
    }, restoreAncestry || {});
    const auditAction = (archiveFlag ? 'ARCHIVE_' : 'RESTORE_') + type;
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(row =>
      String(row.Action || '') === auditAction && String(row.Module_Name || '') === 'WBS_Schedule' &&
      String(row.Record_ID || '') === String(recordIdValue)
    ).map(row => String(row.Audit_ID || '').trim());
    saveRecordAndAuditUnderLock_(config[0], config[1], updates, true, existing, '', 0, ctx,
      '', auditAction, 'WBS_Schedule', '', (archiveFlag ? 'Archived ' : 'Restored ') + type);
    try { recalculateProjectProgressEngine_(String(projectIdValue)); }
    catch (error) {
      rollbackExecutionMutationAndRecalculate_(config[0], config[1], String(recordIdValue),
        String(projectIdValue), existing, auditAction, priorAuditIds, error, 'WBS_Schedule', Object.assign({}, existing, updates));
      throw error;
    }
    return { success: true, recordType: type, recordId: String(recordIdValue), isArchived: Boolean(archiveFlag) };
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiGetGanttAndBaselines(projectId) {
  const ctx = assertPermission_('Gantt_Chart', 'view', projectId);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const canViewSchedule = ctx.isAdmin === true ||
    Boolean(ctx.permissions && ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].view === true);
  const canViewProjects = ctx.isAdmin === true ||
    Boolean(ctx.permissions && ctx.permissions['Projects'] && ctx.permissions['Projects'].view === true);
  const project = canViewProjects
    ? findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid)
    : null;
  if (canViewProjects && !project) throw new Error('Project not found: ' + pid);

  const mainWbs = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived)) : [];

  const activities = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(r => String(r.Project_ID).trim() === pid && !isTruthySheetFlag_(r.Is_Archived)) : [];
  const ganttSpreadsheet = canViewSchedule && typeof getMasterSpreadsheet_ === 'function' ? getMasterSpreadsheet_() : null;
  const subActivities = canViewSchedule && ganttSpreadsheet && ganttSpreadsheet.getSheetByName(DB_CONFIG.TABS.SUB_ACTIVITIES)
    ? (getTableRecords_(DB_CONFIG.TABS.SUB_ACTIVITIES) || []).filter(r => String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];
  const tasks = canViewSchedule && ganttSpreadsheet && ganttSpreadsheet.getSheetByName(DB_CONFIG.TABS.TASKS)
    ? (getTableRecords_(DB_CONFIG.TABS.TASKS) || []).filter(r => String(r.Project_ID || '').trim() === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];

  const dependencies = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.DEPENDENCIES)
    .filter(r => String(r.Project_ID).trim() === pid && isActiveDependencyRecord_(r)) : [];

  const baselines = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.BASELINES)
    .filter(r => String(r.Project_ID).trim() === pid)
    .sort((a, b) => Number(b.Revision_Number || 0) - Number(a.Revision_Number || 0)) : [];

  // Keep the Gantt and project-controls views on the same server-calculated
  // CPM result. Calendar-date conversion remains outside this working-day engine.
  let cpm = { available: false, reason: 'WBS Schedule view permission is required' };
  if (canViewSchedule && (typeof buildAppsScriptExecutionCpmSummary_ === 'function' || typeof buildAppsScriptCpmSummary_ === 'function')) {
    try {
      // Prefer the execution-hierarchy graph while preserving the Activity-only
      // CPM adapter for legacy integrations that have not loaded the new helper.
      cpm = typeof buildAppsScriptExecutionCpmSummary_ === 'function'
        ? buildAppsScriptExecutionCpmSummary_(activities, subActivities, tasks, dependencies, pid)
        : buildAppsScriptCpmSummary_(activities, dependencies, pid);
    } catch (error) {
      cpm = { available: false, reason: String(error && error.message || error) };
    }
  }
  let scheduleCalendar = {
    assigned: false, assignment: null, calendar: null,
    reason: 'WBS Schedule view permission is required'
  };
  if (canViewSchedule && typeof getProjectCalendarForProject_ === 'function') {
    try { scheduleCalendar = getProjectCalendarForProject_(pid); }
    catch (error) {
      scheduleCalendar = { assigned: false, assignment: null, calendar: null,
        reason: String(error && error.message || error) };
    }
  }
  let calendarApplied = false;
  if (canViewSchedule && cpm.available && scheduleCalendar.assigned &&
      scheduleCalendar.calendar && typeof mapAppsScriptCpmActivityDates_ === 'function') {
    try {
      const anchorDates = activities.concat(subActivities, tasks).map(row => String(row.Baseline_Start_Date || '').trim())
        .filter(value => /^\d{4}-\d{2}-\d{2}$/.test(value))
        .sort();
      if (!anchorDates.length) throw new Error('No valid baseline activity start date is available as the schedule calendar anchor.');
      const projectStartDate = anchorDates[0];
      const dateRows = mapAppsScriptCpmActivityDates_(cpm.activities, projectStartDate, scheduleCalendar.calendar);
      const dateById = {};
      dateRows.forEach(row => { dateById[row.activityId] = row; });
      cpm.activities = cpm.activities.map(row => Object.assign({}, row, dateById[row.activityId] || {}));
      cpm.calendar = {
        available: true, calendarId: scheduleCalendar.calendar.calendarId,
        version: scheduleCalendar.calendar.version, timeZone: scheduleCalendar.calendar.timeZone,
        projectStartDate: projectStartDate
      };
      calendarApplied = true;
    } catch (error) {
      cpm.calendar = { available: false, reason: String(error && error.message || error) };
    }
  } else {
    cpm.calendar = {
      available: false,
      reason: scheduleCalendar.assigned
        ? 'A project calendar is assigned but CPM date mapping is unavailable.'
        : (scheduleCalendar.reason || 'No explicit project calendar is assigned.')
    };
  }

  return {
    success: true,
    meta: {
      contract: 'pms-vry.apps-script-rpc',
      schemaVersion: 1,
      endpoint: 'gantt-and-baselines',
      cpmDurationUnit: 'working-days',
      executionHierarchyDepth: 4,
      calendarAssigned: Boolean(scheduleCalendar && scheduleCalendar.assigned),
      calendarApplied: calendarApplied
    },
    project: project || { Project_ID: pid, Project_Name: '', Progress_Method: '', Overall_Planned_Progress: null, Overall_Actual_Progress: null },
    mainWbs: mainWbs,
    activities: activities,
    subActivities: subActivities,
    tasks: tasks,
    dependencies: dependencies,
    baselines: baselines,
    cpm: cpm,
    scheduleCalendar: scheduleCalendar,
    canEdit: Boolean(ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].edit),
    canManageControls: isPrivilegedProjectRole_(ctx.role),
    canApprove: Boolean(ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].approve)
  };
}

function apiGetProjectCalendar(projectId) {
  const ctx = assertPermission_('WBS_Schedule', 'view', projectId);
  assertProjectAssignment_(ctx, projectId);
  return {
    success: true,
    meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'project-calendar' },
    scheduleCalendar: getProjectCalendarForProject_(projectId)
  };
}

function apiCreateProjectCalendarVersion(definition, changeReason) {
  const ctx = assertAdministrator_();
  return {
    success: true,
    result: createProjectCalendarVersion_(definition, changeReason, ctx)
  };
}

function apiAssignProjectCalendar(projectId, calendarId, calendarVersion, expectedAssignmentVersion) {
  return {
    success: true,
    result: assignProjectCalendarToProject_(projectId, calendarId, calendarVersion, expectedAssignmentVersion)
  };
}


/**
 * Captures an immutable schedule baseline snapshot in Project_Baselines.
 */
/**
 * Captures the baseline source tables directly from the spreadsheet.
 * Caller must hold ScriptLock; this avoids cache staleness and cross-table drift
 * during the baseline snapshot capture.
 */
function buildProjectBaselineSnapshotUnderLock_(projectId) {
  const pid = String(projectId || '').trim();
  const ss = getMasterSpreadsheet_();
  const readRecords = function(tabName) {
    const sheet = ss.getSheetByName(tabName);
    if (!sheet) throw new Error('Baseline source table not found: ' + tabName);
    const lastCol = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();
    if (lastCol < 1 || lastRow < 2) return [];
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
    const rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    return rows.map(row => {
      const record = {};
      headers.forEach((header, index) => { if (header) record[header] = row[index]; });
      return record;
    });
  };
  const readOptionalRecords = function(tabName) { return ss.getSheetByName(tabName) ? readRecords(tabName) : []; };
  const calendarState = typeof getProjectCalendarForProject_ === 'function'
    ? getProjectCalendarForProject_(pid)
    : { assigned: false, reason: 'Project calendar service is unavailable.' };
  const assignedCalendar = Boolean(calendarState && calendarState.assigned && calendarState.calendar);
  if (calendarState && calendarState.assigned && !calendarState.calendar) {
    throw new Error('Assigned project calendar is unavailable; baseline capture cannot preserve its schedule basis.');
  }
  return {
    schemaVersion: 3,
    capturedAt: getNowTimestamp_(),
    // Preserve the exact immutable calendar version used by the schedule.
    // An unassigned calendar remains explicit and never implies calendar dates.
    scheduleCalendar: {
      status: assignedCalendar ? 'assigned' : 'unassigned',
      calendarId: assignedCalendar ? calendarState.calendar.calendarId : null,
      version: assignedCalendar ? calendarState.calendar.version : null,
      assignmentVersion: assignedCalendar && calendarState.assignment
        ? calendarState.assignment.assignmentVersion : null,
      definitionHash: assignedCalendar ? calendarState.definitionHash : null,
      applied: assignedCalendar
    },
    mainWbs: readRecords(DB_CONFIG.TABS.MAIN_WBS).filter(r => String(r.Project_ID || '').trim() === pid),
    // Retain only this project's legacy rows for traceability; never place
    // another project's records into a project-scoped immutable baseline.
    activities: readRecords(DB_CONFIG.TABS.ACTIVITIES).filter(r => String(r.Project_ID || '').trim() === pid),
    subActivities: readOptionalRecords(DB_CONFIG.TABS.SUB_ACTIVITIES).filter(r => String(r.Project_ID || '').trim() === pid),
    tasks: readOptionalRecords(DB_CONFIG.TABS.TASKS).filter(r => String(r.Project_ID || '').trim() === pid),
    dependencies: readRecords(DB_CONFIG.TABS.DEPENDENCIES).filter(r => String(r.Project_ID || '').trim() === pid && isActiveDependencyRecord_(r))
  };
}

function apiCreateProjectBaseline(projectId, baselineName, remarks) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const ctx = assertPermission_('WBS_Schedule', 'approve', projectId);
    if (!projectId) throw new Error('Project_ID is required.');
    const pid = String(projectId).trim();
    // Baselines are new project-scoped records; do not create them for an archived or missing project.
    assertExecutionProjectActive_(pid);
    if (typeof assertNoUnappliedApprovedChangeRequest_ === 'function') {
      assertNoUnappliedApprovedChangeRequest_(pid, '');
    }
    let nextRev = 0;
    const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const record = {
      Baseline_ID: '',
      Project_ID: pid,
      Revision_Number: nextRev,
      Baseline_Name: String(baselineName || '').trim(),
      Approved_By: ctx.user.fullName + ' (' + ctx.user.email + ')',
      Approved_Date: todayStr,
      Snapshot_JSON: '',
      Remarks: String(remarks || '').trim()
    };
    const auditAction = 'CREATE_BASELINE';
    const auditModule = 'WBS_Schedule';
    let baselineId = '';
    let baselineAfterImage = null;
    let priorAuditIds = null;
    let auditSnapshotCaptured = false;
    let auditAttempted = false;
    try {
      baselineId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', 'BL', 3, record, function(recordObj, headers, rows) {
        const projectIndex = headers.indexOf('Project_ID');
        const revisionIndex = headers.indexOf('Revision_Number');
        if (projectIndex < 0 || revisionIndex < 0) throw new Error('Baseline project/revision columns are missing.');
        nextRev = rows.reduce((max, row) => String(row[projectIndex] || '').trim() === pid ? Math.max(max, Number(row[revisionIndex]) || 0) : max, 0) + 1;
        recordObj.Revision_Number = nextRev;
        recordObj.Baseline_Name = String(baselineName || ('Baseline Rev ' + nextRev)).trim();
        recordObj.Snapshot_JSON = JSON.stringify(buildProjectBaselineSnapshotUnderLock_(pid));
      });
      baselineId = baselineId || String(record.Baseline_ID || '').trim();
      baselineAfterImage = findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', baselineId);
      if (!baselineAfterImage || String(baselineAfterImage.Baseline_ID || '').trim() !== baselineId) {
        throw new Error('Created baseline could not be verified by its unique generated ID.');
      }
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === auditAction &&
          String(row.Module_Name || '') === auditModule &&
          String(row.Record_ID || '') === String(baselineId);
      }).map(function (row) { return String(row.Audit_ID || '').trim(); });
      auditSnapshotCaptured = true;
      auditAttempted = true;
      writeAuditLog_(ctx, auditAction, auditModule, baselineId, null,
        { Baseline_ID: baselineId, Project_ID: pid, Revision_Number: nextRev }, record.Baseline_Name);
    } catch (error) {
      baselineId = baselineId || String(record.Baseline_ID || '').trim();
      const rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      if (baselineId) {
        attempt('baseline row', function () {
          invalidateTableCache_(DB_CONFIG.TABS.BASELINES);
          const currentBaseline = findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', baselineId);
          if (!currentBaseline) return;
          if (!baselineAfterImage) {
            throw new Error('Persisted baseline has no captured after-image; automatic deletion was refused.');
          }
          const expectedFields = Object.keys(baselineAfterImage).filter(function (key) { return key !== '_rowIndex'; });
          const changedFields = expectedFields.filter(function (key) {
            return currentBaseline[key] !== baselineAfterImage[key];
          });
          if (changedFields.length) {
            throw new Error('Baseline changed after creation; automatic deletion was refused for fields: ' + changedFields.join(', '));
          }
          deleteRecordsByIds_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', [baselineId]);
          invalidateTableCache_(DB_CONFIG.TABS.BASELINES);
          if (findRecordRowById_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', baselineId)) {
            throw new Error('Created baseline remained after rollback deletion.');
          }
        });
      }
      if (auditAttempted && auditSnapshotCaptured) {
        attempt('failed baseline audit', function () {
          invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
          const prior = {};
          (priorAuditIds || []).forEach(function (id) { prior[id] = true; });
          const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
            return String(row.Action || '') === auditAction &&
              String(row.Module_Name || '') === auditModule &&
              String(row.Record_ID || '') === String(baselineId) &&
              !prior[String(row.Audit_ID || '').trim()];
          }).map(function (row) { return row.Audit_ID; });
          deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
        });
      }
      if (rollbackErrors.length) throw new Error('Baseline creation failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
    const responseBaseline = Object.assign({}, record);
    delete responseBaseline.Snapshot_JSON;
    return { success: true, baseline: responseBaseline, snapshotCaptured: true };
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}
function apiRecalculateWeightedProgress(projectId, newProgressMethod) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    const ctx = assertPermission_('WBS_Schedule', 'edit', projectId);
    if (!projectId) throw new Error('Project_ID is required.');
    const pid = String(projectId).trim();
    if (String(newProgressMethod || '').trim() === 'Accepted Quantity-Based Accomplishment') {
      assertPermission_('Quality_Management', 'view', pid);
    }
    const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (!project) throw new Error('Project not found.');
    const mainWbs = (getTableRecords_(DB_CONFIG.TABS.MAIN_WBS) || []).filter(function(row) { return String(row.Project_ID || '').trim() === pid; });
    const snapshotExecutionRows = function (tabName, optional) {
      const rows = optional && typeof getOptionalTableRecords_ === 'function'
        ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
      return rows.filter(function (row) { return String(row.Project_ID || '').trim() === pid; }).map(function (row) {
        const snapshot = Object.assign({}, row);
        delete snapshot._rowIndex;
        return snapshot;
      });
    };
    const snapshots = {
      project: { Project_ID: project.Project_ID, Progress_Method: project.Progress_Method, Updated_At: project.Updated_At,
        Overall_Planned_Progress: project.Overall_Planned_Progress, Overall_Actual_Progress: project.Overall_Actual_Progress },
      main: mainWbs.map(function(row) { return { Main_WBS_ID: row.Main_WBS_ID, Planned_Progress: row.Planned_Progress, Actual_Progress: row.Actual_Progress }; }),
      activities: snapshotExecutionRows(DB_CONFIG.TABS.ACTIVITIES, false),
      subActivities: snapshotExecutionRows(DB_CONFIG.TABS.SUB_ACTIVITIES, true),
      tasks: snapshotExecutionRows(DB_CONFIG.TABS.TASKS, true)
    };
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === 'RECALCULATE_PROGRESS' &&
        String(row.Module_Name || '') === 'WBS_Schedule' && String(row.Record_ID || '') === pid;
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    let summary = null;
    try {
      if (newProgressMethod) updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, {
        Progress_Method: String(newProgressMethod).trim(), Updated_At: getNowTimestamp_()
      });
      summary = recalculateProjectProgressEngine_(pid);
      writeAuditLog_(ctx, 'RECALCULATE_PROGRESS', 'WBS_Schedule', pid, null, summary, 'Weighted progress roll-up executed');
      return { success: true, summary: summary };
    } catch (error) {
      const rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('Project progress fields', function() {
        updateRecordById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid, snapshots.project);
      });
      attempt('Main WBS progress fields', function() {
        if (snapshots.main.length) batchUpdateRecordsById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID',
          snapshots.main.map(function(row) { return { id: row.Main_WBS_ID, updates: row }; }));
      });
      attempt('Activity progress and preserved inputs', function() {
        if (snapshots.activities.length) batchUpdateRecordsById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID',
          snapshots.activities.map(function(row) { return { id: row.Activity_ID, updates: row }; }));
      });
      attempt('Sub-Activity progress and preserved inputs', function() {
        if (snapshots.subActivities.length) batchUpdateRecordsById_(DB_CONFIG.TABS.SUB_ACTIVITIES, 'Sub_Activity_ID',
          snapshots.subActivities.map(function(row) { return { id: row.Sub_Activity_ID, updates: row }; }));
      });
      attempt('Task progress and preserved inputs', function() {
        if (snapshots.tasks.length) batchUpdateRecordsById_(DB_CONFIG.TABS.TASKS, 'Task_ID',
          snapshots.tasks.map(function(row) { return { id: row.Task_ID, updates: row }; }));
      });
      attempt('failed recalculation audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === 'RECALCULATE_PROGRESS' &&
            String(row.Module_Name || '') === 'WBS_Schedule' &&
            String(row.Record_ID || '') === pid && !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Weighted progress recalculation failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function apiQuickUpdateGanttActivity(activityId, updates) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    updates = updates || {};
    const pid = String(updates.Project_ID || '').trim();
    const ctx = assertPermission_('WBS_Schedule', 'edit', pid);
    const existing = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId);
    if (!existing) throw new Error('Activity not found: ' + activityId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Activity does not belong to the active project.');
    if (isTruthySheetFlag_(existing.Is_Archived)) throw new Error('Archived Activities cannot be edited through the Interactive Gantt update endpoint; restore the Activity first.');
    const bStart = updates.Baseline_Start_Date !== undefined ? updates.Baseline_Start_Date : existing.Baseline_Start_Date;
    const bEnd = updates.Baseline_Finish_Date !== undefined ? updates.Baseline_Finish_Date : existing.Baseline_Finish_Date;
    const fStart = updates.Forecast_Start_Date !== undefined ? updates.Forecast_Start_Date : existing.Forecast_Start_Date;
    const fEnd = updates.Forecast_Finish_Date !== undefined ? updates.Forecast_Finish_Date : existing.Forecast_Finish_Date;
    const aStart = updates.Actual_Start_Date !== undefined ? updates.Actual_Start_Date : existing.Actual_Start_Date;
    const aEnd = updates.Actual_Finish_Date !== undefined ? updates.Actual_Finish_Date : existing.Actual_Finish_Date;
    const baseDur = calculateDurationDays_(bStart, bEnd, false);
    const refFinish = aEnd || fEnd || '';
    const varianceDays = calculateScheduleVarianceDays_(bEnd, refFinish);
    const patch = {
      Baseline_Start_Date: bStart, Baseline_Finish_Date: bEnd, Baseline_Duration: baseDur,
      Forecast_Start_Date: fStart, Forecast_Finish_Date: fEnd,
      Actual_Start_Date: aStart, Actual_Finish_Date: aEnd, Schedule_Variance_Days: varianceDays
    };
    if (updates.Planned_Progress !== undefined) {
      const rawPlanned = String(updates.Planned_Progress == null ? '' : updates.Planned_Progress).trim();
      const planned = rawPlanned === '' ? null : nullableProgressPercent_(rawPlanned);
      if (rawPlanned !== '' && planned === null) throw new Error('Planned progress must be a number between 0 and 100.');
      patch.Planned_Progress = rawPlanned === '' ? '' : planned;
      patch.Reported_Planned_Progress = patch.Planned_Progress;
      patch.Reported_Actual_Progress = (existing.Progress_Input_Initialized === true ||
        String(existing.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
        ? existing.Reported_Actual_Progress : existing.Actual_Progress;
      patch.Progress_Input_Initialized = true;
    }
    if (updates.Actual_Progress !== undefined) {
      const rawActual = String(updates.Actual_Progress == null ? '' : updates.Actual_Progress).trim();
      const actual = rawActual === '' ? null : nullableProgressPercent_(rawActual);
      if (rawActual !== '' && actual === null) throw new Error('Actual progress must be a number between 0 and 100.');
      patch.Actual_Progress = rawActual === '' ? '' : actual;
      patch.Reported_Actual_Progress = patch.Actual_Progress;
      patch.Reported_Planned_Progress = (existing.Progress_Input_Initialized === true ||
        String(existing.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
        ? existing.Reported_Planned_Progress : existing.Planned_Progress;
      patch.Progress_Input_Initialized = true;
    }
    if (updates.Status !== undefined) patch.Status = String(updates.Status).trim();
    if (updates.Is_Critical !== undefined) patch.Is_Critical = updates.Is_Critical ? 'TRUE' : 'FALSE';
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === 'GANTT_UPDATE_ACTIVITY' &&
        String(row.Module_Name || '') === 'WBS_Schedule' &&
        String(row.Record_ID || '') === String(activityId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    let res = null;
    let rollSummary = null;
    try {
      res = updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId, patch);
      rollSummary = recalculateProjectProgressEngine_(existing.Project_ID);
      writeAuditLog_(ctx, 'GANTT_UPDATE_ACTIVITY', 'WBS_Schedule', activityId, res.previous, res.updated, 'Updated via Interactive Gantt Chart');
      return { success: true, activity: res.updated, rollSummary: rollSummary };
    } catch (error) {
      const rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('activity record', function() {
        updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', activityId, existing);
      });
      attempt('project progress roll-up', function() {
        recalculateProjectProgressEngine_(existing.Project_ID);
      });
      attempt('failed Gantt audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === 'GANTT_UPDATE_ACTIVITY' &&
            String(row.Module_Name || '') === 'WBS_Schedule' &&
            String(row.Record_ID || '') === String(activityId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Gantt update failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}
function apiGetProjectControlRegistry(projectId, registryKey) {
  const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');

  const ctx = assertPermission_(cfg.module, 'view', projectId);
  const pid = String(projectId).trim();

  const records = getTableRecords_(cfg.tab)
    .filter(r => String(r.Project_ID || '').trim() === pid);
  assertUniqueVisibleRowIds_(records, cfg.idCol, 'Project Controls registry');

  const canViewSchedule = ctx.isAdmin === true ||
    Boolean(ctx.permissions && ctx.permissions['WBS_Schedule'] && ctx.permissions['WBS_Schedule'].view === true);
  const mainWbsRows = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived)) : [];
  if (canViewSchedule) assertUniqueVisibleRowIds_(mainWbsRows, 'Main_WBS_ID', 'Project Controls registry WBS references');
  const mainWbs = mainWbsRows.map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  const modPerms = ctx.permissions[cfg.module] || {};

  return {
    success: true,
    registryKey: registryKey,
    idCol: cfg.idCol,
    records: records,
    mainWbs: mainWbs,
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

/**
 * Creates or updates a record in any Phase 7 Project Controls registry tab.
 */
function apiSaveProjectControlRecord(projectId, registryKey, payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
  if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
  if (!projectId) throw new Error('Project_ID is required.');

  const pid = String(projectId).trim();
  const rawId = String(payload[cfg.idCol] || '').trim();
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_(cfg.module, isUpdate ? 'edit' : 'create', pid);
  assertExecutionProjectActive_(pid);

  const existing = rawId ? findRecordRowById_(cfg.tab, cfg.idCol, rawId) : null;
  if (rawId && !existing) throw new Error(registryKey + ' record not found: ' + rawId + '. Refresh the project data before retrying.');
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, registryKey + ' record');

  let recordId = isUpdate ? rawId : '';

  const cleanRecord = Object.assign({}, payload);
  delete cleanRecord._rowIndex;
  cleanRecord[cfg.idCol] = recordId;
  cleanRecord.Project_ID = pid;

  // Automatic Risk Matrix score calculation remains Risk-specific.
  if (registryKey === 'Risks') {
    const ratingInfo = computeRiskRatingLabel_(cleanRecord.Probability, cleanRecord.Impact_Level);
    cleanRecord.Risk_Rating = ratingInfo.label;
  }

  // The shared registry form exposes WBS links on several modules, not only
  // Risks. Validate every supplied WBS pair server-side before any record write.
  const hasWbsReferences = ['Main_WBS_ID', 'Related_Main_WBS_ID']
    .some(function (field) { return String(cleanRecord[field] || '').trim() !== ''; });
  if (hasWbsReferences) changeSetValidateProjectReferences_('risk', pid, cleanRecord);

  // Basic Repository URL validation
  if (registryKey === 'Repository' && cleanRecord.Repository_URL) {
    const url = String(cleanRecord.Repository_URL).trim();
    if (!/^https?:\/\//i.test(url)) {
      cleanRecord.Repository_URL = 'https://' + url;
    }
  }

  recordId = saveRecordAndAuditUnderLock_(cfg.tab, cfg.idCol, cleanRecord, isUpdate, existing,
    cfg.prefix, cfg.pad, ctx, 'CREATE_' + cfg.module.toUpperCase(), 'UPDATE_' + cfg.module.toUpperCase(), cfg.module,
    'Created ' + registryKey + ' record', 'Updated ' + registryKey + ' record');
  if (isUpdate) {
    return { success: true, record: findRecordRowById_(cfg.tab, cfg.idCol, recordId) };
  }
  return { success: true, record: cleanRecord };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Deletes a record from a Phase 7 Project Controls registry (requires Can_Delete permission)
 * and records the deleted snapshot in Audit_Logs.
 */
function unifiedActionSourceModuleForRecord_(tabName, idColumn) {
  const sources = [
    { module: 'Risks', tab: DB_CONFIG.TABS.RISKS, id: 'Risk_ID' },
    { module: 'Issues', tab: DB_CONFIG.TABS.ISSUES, id: 'Issue_ID' },
    { module: 'Change_Management', tab: DB_CONFIG.TABS.CHANGE_REQUESTS, id: 'Change_Request_ID' },
    { module: 'Approvals', tab: DB_CONFIG.TABS.CHANGE_APPROVALS, id: 'Change_Approval_ID' },
    { module: 'Document_Control', tab: DB_CONFIG.TABS.DOCUMENT_REGISTER, id: 'Document_Record_ID' },
    { module: 'Quality_Management', tab: DB_CONFIG.TABS.QUALITY_INSPECTIONS, id: 'Inspection_ID' },
    { module: 'Quality_Management', tab: DB_CONFIG.TABS.QUALITY_NCR, id: 'NCR_ID' },
    { module: 'Quality_Management', tab: DB_CONFIG.TABS.QUALITY_ACTIONS, id: 'Quality_Action_ID' },
    { module: 'Quality_Management', tab: DB_CONFIG.TABS.QUALITY_ACCEPTANCE, id: 'Acceptance_ID' },
    { module: 'WBS_Schedule', tab: DB_CONFIG.TABS.ACTIVITIES, id: 'Activity_ID' },
    { module: 'Weekly_Reports', tab: DB_CONFIG.TABS.WEEKLY_REPORTS, id: 'Report_ID' },
    { module: 'Meetings', tab: DB_CONFIG.TABS.MEETINGS, id: 'Meeting_ID' }
  ];
  const match = sources.find(function (entry) {
    return String(entry.tab || '') === String(tabName || '') &&
      String(entry.id || '') === String(idColumn || '');
  });
  return match ? match.module : '';
}

function assertDocumentRecordDeleteSafe_(documentRecordId, projectId) {
  const id = String(documentRecordId || '').trim();
  const pid = String(projectId || '').trim();
  if (!id || !pid) throw new Error('Document_Record_ID and Project_ID are required for document reference validation.');
  const references = [
    [DB_CONFIG.TABS.CHANGE_REQUESTS, ['Supporting_Document_IDs_JSON'], 'Change Request'],
    [DB_CONFIG.TABS.UNIFIED_ACTIONS, ['Evidence_Document_IDs_JSON'], 'Unified Action'],
    [DB_CONFIG.TABS.QUALITY_INSPECTIONS, ['Evidence_Document_IDs_JSON'], 'Quality Inspection'],
    [DB_CONFIG.TABS.QUALITY_NCR, ['Closure_Evidence_JSON'], 'Quality NCR'],
    [DB_CONFIG.TABS.QUALITY_ACTIONS, ['Evidence_Document_IDs_JSON'], 'Quality Action'],
    [DB_CONFIG.TABS.QUALITY_ACCEPTANCE, ['Evidence_Document_IDs_JSON'], 'Quality Acceptance'],
    [DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, ['Evidence_Document_IDs_JSON'], 'Earned Value evidence'],
    [DB_CONFIG.TABS.EVM_ACTUAL_COSTS, ['Evidence_Document_IDs_JSON'], 'Actual Cost evidence'],
    [DB_CONFIG.TABS.EVM_PERIOD_CONTROLS, ['Evidence_Document_IDs_JSON'], 'EVM period control'],
    [DB_CONFIG.TABS.DOCUMENT_REGISTER, ['Supersedes_Document_Record_ID'], 'Document revision']
  ];
  const containsId = function (value) {
    if (Array.isArray(value)) return value.some(containsId);
    if (value && typeof value === 'object') {
      return Object.keys(value).some(function (key) { return containsId(value[key]); });
    }
    return String(value == null ? '' : value).trim() === id;
  };
  references.forEach(function (entry) {
    const tabName = entry[0];
    if (!tabName) return;
    const rows = typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
    rows.forEach(function (row) {
      entry[1].forEach(function (field) {
        const raw = String(row[field] == null ? '' : row[field]).trim();
        if (!raw) return;
        let parsed;
        if (field.slice(-5) === '_JSON') {
          try { parsed = JSON.parse(raw); }
          catch (error) {
            throw new Error('Cannot safely delete this document: ' + entry[2] +
              ' evidence metadata is malformed and must be reconciled first.');
          }
        } else {
          parsed = raw;
        }
        if (!containsId(parsed)) return;
        const owner = String(row.Project_ID || '').trim();
        if (!owner || owner !== pid) {
          throw new Error('Cannot delete this document: ' + entry[2] +
            ' reference has missing or inconsistent project ownership.');
        }
        throw new Error('Cannot delete this document while a ' + entry[2] +
          ' record references its Document_Record_ID; replace or remove the evidence reference through its governed workflow first.');
      });
    });
  });
  return true;
}

function assertGovernedRegistryRecordDeleteSafe_(tabName, recordId, projectId, record) {
  const tab = String(tabName || '');
  const id = String(recordId || '').trim();
  const pid = String(projectId || '').trim();
  if (!tab || !id || !pid) throw new Error('Registry table, record ID and project ID are required for delete validation.');
  const hierarchyTabs = [
    DB_CONFIG.TABS.MAIN_WBS, DB_CONFIG.TABS.ACTIVITIES,
    DB_CONFIG.TABS.SUB_ACTIVITIES, DB_CONFIG.TABS.TASKS
  ].filter(Boolean);
  if (hierarchyTabs.indexOf(tab) !== -1) {
    throw new Error('WBS and execution hierarchy records must use their dedicated archive/delete workflows; generic registry deletion is disabled.');
  }
  if (tab === DB_CONFIG.TABS.CHANGE_APPROVALS) {
    throw new Error('Change Approval stages are controlled governance history and cannot be permanently deleted; use the approval workflow.');
  }
  if (tab === DB_CONFIG.TABS.QUALITY_ACCEPTANCE) {
    throw new Error('Quality Acceptance records are progress evidence and cannot be permanently deleted; use the controlled quality acceptance workflow to resolve the record.');
  }
  if (tab === DB_CONFIG.TABS.DOCUMENT_REGISTER &&
      String(record && record.Status || '').trim().toUpperCase() === 'APPROVED') {
    throw new Error('Approved document revisions are immutable and cannot be permanently deleted; create a superseding revision instead.');
  }
  const changeRequestStatus = String(record && record.Status || 'Draft').trim().toUpperCase();
  if (tab === DB_CONFIG.TABS.CHANGE_REQUESTS &&
      ['SUBMITTED', 'IN REVIEW', 'INREVIEW', 'APPROVED', 'REJECTED'].indexOf(changeRequestStatus) !== -1) {
    throw new Error('Submitted or decided Change Requests are controlled governance history and cannot be permanently deleted; use the change workflow.');
  }
  if (tab === DB_CONFIG.TABS.QUALITY_INSPECTIONS &&
      (String(record && record.Status || '').trim().toUpperCase() === 'ACCEPTED' ||
       String(record && record.Result || '').trim().toUpperCase() === 'ACCEPTED')) {
    throw new Error('Accepted Quality Inspection records are immutable and cannot be permanently deleted; use the controlled quality workflow.');
  }
  const references = tab === DB_CONFIG.TABS.CHANGE_REQUESTS ? [
    [DB_CONFIG.TABS.CHANGE_APPROVALS, 'Change_Request_ID', 'Change Approval'],
    [DB_CONFIG.TABS.EVM_COST_BASELINES, 'Source_Change_Request_ID', 'EVM cost baseline'],
    [DB_CONFIG.TABS.CHANGE_SET_JOURNAL, 'Change_Request_ID', 'Change-set journal']
  ] : tab === DB_CONFIG.TABS.QUALITY_INSPECTIONS ? [
    [DB_CONFIG.TABS.QUALITY_NCR, 'Inspection_ID', 'Quality NCR']
  ] : tab === DB_CONFIG.TABS.QUALITY_NCR ? [
    [DB_CONFIG.TABS.QUALITY_ACTIONS, 'NCR_ID', 'Quality Action']
  ] : [];
  references.forEach(function (entry) {
    if (changeSetHasProjectReference_(entry[0], entry[1], id, pid)) {
      throw new Error('Cannot delete this record while a ' + entry[2] +
        ' record references it; complete or reassign the governed record first.');
    }
  });
  return true;
}

function apiDeleteProjectControlRecord(projectId, registryKey, recordId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    const cfg = CONTROLS_REGISTRY_CONFIG[registryKey];
    if (!cfg) throw new Error('Unknown registry module: ' + registryKey);
    if (!projectId || !recordId) throw new Error('Project_ID and Record ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_(cfg.module, 'delete', pid);
    assertExecutionProjectActive_(pid);
    const existing = findRecordRowById_(cfg.tab, cfg.idCol, recordId);
    if (!existing) throw new Error('Record not found: ' + recordId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Record does not belong to the active project.');
    if (String(cfg.tab || '') === String(DB_CONFIG.TABS.DOCUMENT_REGISTER || '')) {
      assertDocumentRecordDeleteSafe_(recordId, pid);
    }
    assertGovernedRegistryRecordDeleteSafe_(cfg.tab, recordId, pid, existing);
    if (registryKey === 'Risks') {
      // Preserve Risk-to-Unified-Action links across both generic and legacy deletes.
      changeSetValidateDeleteSafety_('risk', recordId, pid, existing, null);
    }
    if (registryKey === 'Issues') {
      // Preserve Issue-to-Unified-Action links before deleting a source record.
      changeSetValidateDeleteSafety_('issue', recordId, pid, existing, null);
    }
    const actionSourceModule = unifiedActionSourceModuleForRecord_(cfg.tab, cfg.idCol);
    if (actionSourceModule && ['Risks', 'Issues'].indexOf(actionSourceModule) === -1 &&
        changeSetHasUnifiedActionReference_(actionSourceModule, recordId, pid)) {
      throw new Error('Cannot delete this ' + registryKey + ' record while a Unified Action references it; close or reassign the action through governance first.');
    }
    return deleteRecordWithAuditRollbackUnderLock_(cfg.tab, cfg.idCol, recordId,
      'DELETE_' + cfg.module.toUpperCase(), cfg.module, ctx, existing, 'Deleted ' + registryKey + ' record');
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiGetProgressAndWeeklyReports(projectId) {
  const progressPercent = nullableProgressPercent_;
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const progCtx = assertPermission_('Progress', 'view', pid);
  const canViewModule = function (moduleName) {
    return progCtx.isAdmin === true ||
      Boolean(progCtx.permissions && progCtx.permissions[moduleName] && progCtx.permissions[moduleName].view === true);
  };
  const canViewWeekly = canViewModule('Weekly_Reports');
  const canViewSchedule = canViewModule('WBS_Schedule');
  const canViewProjects = canViewModule('Projects');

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
      .map(r => {
        const copy = Object.assign({}, r);
        delete copy._rowIndex;
        return copy;
      })
      .sort((a, b) => String(b.Reporting_Week || '').localeCompare(String(a.Reporting_Week || '')) || String(b.Report_ID || '').localeCompare(String(a.Report_ID || '')));
  }

  const mainWbs = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name })) : [];

  const activities = canViewSchedule ? getTableRecords_(DB_CONFIG.TABS.ACTIVITIES)
    .filter(a => String(a.Project_ID || '').trim() === pid && !isTruthySheetFlag_(a.Is_Archived))
    .filter(a => ['Not Started', 'In Progress'].indexOf(String(a.Status || '').trim()) !== -1 &&
      (progressPercent(a.Actual_Progress) === null || progressPercent(a.Actual_Progress) < 100))
    .map(a => ({
      id: a.Activity_ID,
      name: a.Activity_Name,
      mainWbsId: a.Main_WBS_ID || '',
      targetQty: nullableNonNegativeNumber_(a.Target_Quantity),
      actualQty: nullableNonNegativeNumber_(a.Actual_Quantity),
      uom: a.Unit_Of_Measure || '',
      actualPct: progressPercent(a.Actual_Progress),
      status: a.Status || 'Not Started'
    })) : [];

  const proj = canViewProjects ? findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid) : null;

  const progPerms = progCtx.permissions['Progress'] || {};
  const wkPerms = progCtx.permissions['Weekly_Reports'] || {};

  return {
    success: true,
    project: proj ? {
      Project_ID: proj.Project_ID,
      Project_Name: proj.Project_Name,
      Client: proj.Client,
      Project_Manager: proj.Project_Manager,
      Overall_Planned_Progress: progressPercent(proj.Overall_Planned_Progress),
      Overall_Actual_Progress: progressPercent(proj.Overall_Actual_Progress),
      Project_Status: proj.Project_Status,
      Project_Health: proj.Project_Health
    } : null,
    logs: logs,
    weeklyReports: weeklyReports,
    mainWbs: mainWbs,
    activities: activities,
    wbsHierarchyDepth: 4,
    activeHierarchy: ['Project', 'Module', 'Activity', 'Task', 'Sub-Task'],
    permissions: {
      progressCreate: Boolean(progPerms.create),
      progressEdit: Boolean(progPerms.edit),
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
function assertProgressLogScopeImmutable_(existing, payload) {
  const supplied = payload && typeof payload === 'object' ? payload : {};
  ['Main_WBS_ID', 'Activity_ID'].forEach(function (field) {
    if (!Object.prototype.hasOwnProperty.call(supplied, field)) return;
    const currentValue = String(existing && existing[field] || '').trim();
    const nextValue = String(supplied[field] || '').trim();
    if (currentValue !== nextValue) {
      throw new Error(field + ' cannot be changed after a Progress Log is created. Create a new log for a different WBS/activity scope.');
    }
  });
  // Older callers may omit linkage fields; preserve the original source identity.
  return Object.assign({}, existing || {}, supplied);
}

function shouldApplyProgressLogToSchedule_(isPrivileged, approvalStatus, applyRequested) {
  const approved = String(approvalStatus || 'Submitted').trim() === 'Approved';
  const requested = applyRequested === undefined ? approved : applyRequested === true;
  return Boolean(isPrivileged) && approved && requested;
}

function assertProgressLogDecisionTransition_(currentStatus, nextStatus) {
  const current = String(currentStatus || 'Submitted').trim();
  const next = String(nextStatus || 'Submitted').trim();
  if (['Approved', 'Rejected'].includes(current) && current !== next) {
    throw new Error('A reviewed Progress Log decision cannot be changed from ' + current +
      ' to ' + next + '. Use a controlled correction process.');
  }
}

function assertProgressLogActivityLeaf_(projectIdValue, activityIdValue) {
  const projectId = String(projectIdValue || '').trim();
  const activityId = String(activityIdValue || '').trim();
  if (!projectId || !activityId) throw new Error('Project_ID and Activity_ID are required for progress-log schedule synchronization.');
  const readRows = function (tabName) {
    return typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
  };
  const subActivities = readRows(DB_CONFIG.TABS.SUB_ACTIVITIES).filter(row =>
    String(row.Project_ID || '').trim() === projectId &&
    String(row.Activity_ID || '').trim() === activityId &&
    !isTruthySheetFlag_(row.Is_Archived));
  if (subActivities.length) {
    throw new Error('Daily Progress Logs can synchronize only to leaf Activities. This Activity has active Sub-Activities; update progress on the child execution records instead.');
  }
  const directTasks = readRows(DB_CONFIG.TABS.TASKS).filter(row => {
    if (String(row.Project_ID || '').trim() !== projectId || isTruthySheetFlag_(row.Is_Archived)) return false;
    const parentType = String(row.Parent_Type || '').trim().toUpperCase() ||
      (String(row.Sub_Activity_ID || '').trim() ? 'SUB_ACTIVITY' :
       String(row.Activity_ID || '').trim() ? 'ACTIVITY' : 'MAIN_WBS');
    const parentId = String(row.Parent_ID || '').trim() ||
      (parentType === 'ACTIVITY' ? String(row.Activity_ID || '').trim() : '');
    return parentType === 'ACTIVITY' && parentId === activityId;
  });
  if (directTasks.length) {
    throw new Error('Daily Progress Logs can synchronize only to leaf Activities. This Activity has direct Tasks; update progress on the Task records instead.');
  }
  return true;
}

function restoreProgressLogIfUnchanged_(logId, projectId, beforeImage, expectedAfterImage) {
  const id = String(logId || '').trim();
  const pid = String(projectId || '').trim();
  if (!id || !pid || !beforeImage || !expectedAfterImage) {
    throw new Error('Progress Log rollback identity and before/after images are required.');
  }
  if (String(beforeImage.Log_ID || '').trim() !== id ||
      String(beforeImage.Project_ID || '').trim() !== pid) {
    throw new Error('Progress Log rollback before-image identity or project ownership is inconsistent.');
  }
  invalidateTableCache_(DB_CONFIG.TABS.PROGRESS_UPDATES);
  const current = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', id);
  if (!current || String(current.Log_ID || '').trim() !== id ||
      String(current.Project_ID || '').trim() !== pid) {
    throw new Error('Progress Log is missing or changed project ownership during rollback.');
  }
  const same = function (left, right) {
    if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
    return left === right || (left == null && right == null);
  };
  const restore = {};
  Object.keys(expectedAfterImage).forEach(function (field) {
    if (field === '_rowIndex') return;
    const beforeValue = beforeImage[field];
    const currentValue = current[field];
    const expectedValue = expectedAfterImage[field];
    if (same(currentValue, beforeValue)) return;
    if (!same(currentValue, expectedValue)) {
      throw new Error('Progress Log ' + id + ' field ' + field +
        ' changed outside this transaction; automatic restoration was refused.');
    }
    restore[field] = beforeValue == null ? '' : beforeValue;
  });
  if (Object.keys(restore).length) {
    updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', id, restore);
  }
  return Object.keys(restore).length;
}

function restoreProgressLogActivityIfUnchanged_(activityId, projectId, beforeImage, expectedAfterImage) {
  const id = String(activityId || '').trim();
  const pid = String(projectId || '').trim();
  if (!id || !pid || !beforeImage || !expectedAfterImage ||
      String(beforeImage.Activity_ID || '').trim() !== id ||
      String(beforeImage.Project_ID || '').trim() !== pid) {
    throw new Error('Linked Activity rollback identity and project ownership are inconsistent.');
  }
  invalidateTableCache_(DB_CONFIG.TABS.ACTIVITIES);
  const current = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', id);
  if (!current || String(current.Activity_ID || '').trim() !== id ||
      String(current.Project_ID || '').trim() !== pid) {
    throw new Error('Linked Activity is missing or changed project ownership during Progress Log rollback.');
  }
  const same = function (left, right) {
    if (left instanceof Date && right instanceof Date) return left.getTime() === right.getTime();
    return left === right || (left == null && right == null);
  };
  const restore = {};
  Object.keys(expectedAfterImage).forEach(function (field) {
    if (field === '_rowIndex') return;
    const beforeValue = beforeImage[field];
    const currentValue = current[field];
    const expectedValue = expectedAfterImage[field];
    if (same(currentValue, beforeValue)) return;
    if (!same(currentValue, expectedValue)) {
      throw new Error('Linked Activity ' + id + ' field ' + field +
        ' changed outside the Progress Log transaction; automatic restoration was refused.');
    }
    restore[field] = beforeValue == null ? '' : beforeValue;
  });
  if (Object.keys(restore).length) {
    updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', id, restore);
  }
  return Object.keys(restore).length;
}

function progressPersistedFieldsMatch_(current, expected, fields) {
  if (!current || !expected || !Array.isArray(fields)) return false;
  const timezone = getMasterSpreadsheet_().getSpreadsheetTimeZone();
  function normalize(value, field) {
    return value instanceof Date ? formatDatabaseCellValue_(value, field, timezone) : value;
  }
  function equal(left, right, field) {
    const a = normalize(left, field), b = normalize(right, field);
    if (/^(?:Is_|Can_|Has_|Allow_|Requires_|Progress_Input_Initialized)/i.test(String(field || ''))) {
      const flag = function (value) {
        return value === true || ['TRUE', 'YES', '1'].indexOf(String(value == null ? '' : value).trim().toUpperCase()) !== -1;
      };
      return flag(a) === flag(b);
    }
    if (a == null || a === '') return b == null || b === '';
    if (b == null || b === '') return false;
    const an = Number(a), bn = Number(b);
    if (String(a).trim() !== '' && String(b).trim() !== '' &&
        Number.isFinite(an) && Number.isFinite(bn)) return an === bn;
    return String(a) === String(b);
  }
  return fields.every(function (field) { return equal(current[field], expected[field], field); });
}

function apiSaveProgressLog(projectId, payload, applyToSchedule) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const rawId = String(payload.Log_ID || '').trim();
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_('Progress', isUpdate ? 'edit' : 'create', pid);
  assertExecutionProjectActive_(pid);

  const existing = rawId ? findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', rawId) : null;
  if (rawId && !existing) {
    throw new Error('Progress log not found: ' + rawId + '. Refresh the project data before retrying.');
  }
  if (isUpdate) {
    assertRecordProjectOwnership_(existing, pid, 'Progress log');
    payload = assertProgressLogScopeImmutable_(existing, payload);
  }
  const isTeamMember = normalizeRoleName_(ctx.role) === 'Project Team Member';
  if (isUpdate && ['Approved', 'Rejected'].includes(String(existing.Approval_Status || 'Submitted').trim())) {
    throw new Error('Reviewed Daily Progress Logs cannot be edited through the ordinary save endpoint. Use a controlled correction process.');
  }
  if (isTeamMember && isUpdate) {
    const submittedByMatch = String(existing.Submitted_By || '').match(/\(([^)]+@[^)]+)\)/);
    const ownerEmail = String(existing.Submitted_By_Email || '').trim().toLowerCase() || (submittedByMatch ? submittedByMatch[1].toLowerCase() : '');
    if (!ownerEmail || ownerEmail.toLowerCase() !== String(ctx.email).toLowerCase()) throw new Error('You may edit only your own Daily Progress Logs.');
    if (['Approved', 'Rejected'].indexOf(String(existing.Approval_Status || 'Submitted')) !== -1) throw new Error('Reviewed Daily Progress Logs cannot be edited by Project Team Members.');
  }

  const logDate = String(payload.Log_Date || '').trim() || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const rawQuantity = String(payload.Quantity_Accomplished == null ? '' : payload.Quantity_Accomplished).trim();
  const parsedQuantity = rawQuantity === '' ? null : nullableNonNegativeNumber_(rawQuantity);
  if (rawQuantity !== '' && parsedQuantity === null) {
    throw new Error('Quantity accomplished must be a non-negative number.');
  }
  const qtyDone = rawQuantity === '' ? '' : parsedQuantity;
  const rawProgressPct = String(payload.Reported_Progress_Pct == null ? '' : payload.Reported_Progress_Pct).trim();
  const parsedProgressPct = rawProgressPct === '' ? null : nullableProgressPercent_(rawProgressPct);
  if (rawProgressPct !== '' && parsedProgressPct === null) {
    throw new Error('Reported progress must be a number between 0 and 100.');
  }
  const pctVal = rawProgressPct === '' ? '' : parsedProgressPct;

  let progressActivity = null;
  if (payload.Main_WBS_ID) {
    const progressMain = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID);
    assertRecordProjectOwnership_(progressMain, pid, 'Progress Main WBS');
    if (isTruthySheetFlag_(progressMain.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated Progress Logs.');
  }
  if (payload.Activity_ID) {
    progressActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', payload.Activity_ID);
    assertRecordProjectOwnership_(progressActivity, pid, 'Progress activity');
    if (isTruthySheetFlag_(progressActivity.Is_Archived)) throw new Error('Archived Activities cannot receive new or updated Progress Logs.');
    const activityMainWbsId = String(progressActivity.Main_WBS_ID || '').trim();
    const selectedMainWbsId = String(payload.Main_WBS_ID || '').trim();
    if (!selectedMainWbsId || activityMainWbsId !== selectedMainWbsId) {
      throw new Error('Selected activity does not belong to the selected Main WBS.');
    }
    if (['Completed', 'Closed'].indexOf(String(progressActivity.Status || '').trim()) !== -1 || Number(progressActivity.Actual_Progress || 0) >= 100) throw new Error('Completed activities cannot be selected for a new Daily Progress Log.');
    if (!['Not Started', 'In Progress'].includes(String(progressActivity.Status || '').trim())) throw new Error('Only Not Started or In Progress activities can be selected.');
  }
  const statusVal = isTeamMember ? (existing ? String(existing.Approval_Status || 'Submitted') : 'Submitted') : String(payload.Approval_Status || (existing ? existing.Approval_Status : 'Submitted')).trim();
  if (isUpdate) assertProgressLogDecisionTransition_(existing.Approval_Status, statusVal);
  if (statusVal === 'Approved' || statusVal === 'Rejected') {
    assertPermission_('Progress', 'approve', pid);
  }

  let logId = isUpdate ? rawId : '';

  const record = {
    Log_ID: logId,
    Project_ID: pid,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Activity_ID: String(payload.Activity_ID || '').trim(),
    Log_Date: logDate,
    Quantity_Accomplished: qtyDone,
    Reported_Progress_Pct: pctVal,
    Submitted_By: isTeamMember ? (ctx.user.fullName + ' (' + ctx.user.email + ')') : String(payload.Submitted_By || (existing ? existing.Submitted_By : (ctx.user.fullName + ' (' + ctx.user.email + ')'))).trim(),
    Submitted_By_Email: isTeamMember ? ctx.email : String((existing && existing.Submitted_By_Email) || payload.Submitted_By_Email || '').trim().toLowerCase(),
    Approval_Status: statusVal,
    Approved_By: statusVal === 'Approved' ? (ctx.user.fullName + ' (' + ctx.user.email + ')') : String(payload.Approved_By || '').trim(),
    Notes: String(payload.Notes || '').trim()
  };

  let prevClean = null;
  if (existing) {
    prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
  }

  // Snapshot the progress log and optional linked activity before any write.
  const mayApplyToSchedule = shouldApplyProgressLogToSchedule_(isPrivilegedProjectRole_(ctx.role), statusVal, applyToSchedule);
  if (mayApplyToSchedule && progressActivity) assertProgressLogActivityLeaf_(pid, progressActivity.Activity_ID);
  const activitySnapshot = mayApplyToSchedule && progressActivity
    ? Object.assign({}, progressActivity) : null;
  const auditAction = isUpdate ? 'UPDATE_PROGRESS_LOG' : 'CREATE_PROGRESS_LOG';
  let priorAuditIds = [];
  let progressAuditSnapshotCaptured = false;
  if (isUpdate) {
    priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === auditAction &&
        String(row.Module_Name || '') === 'Progress' &&
        String(row.Record_ID || '') === String(logId || '');
    }).map(function (row) { return String(row.Audit_ID || '').trim(); });
    progressAuditSnapshotCaptured = true;
  }

  let rollupSummary = null;
  let progressLogAfterImage = null;
  let activityExpectedAfterImage = null;
  try {
    if (isUpdate) {
      updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, record);
      invalidateTableCache_(DB_CONFIG.TABS.PROGRESS_UPDATES);
      const persistedProgressLog = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
      if (!progressPersistedFieldsMatch_(persistedProgressLog, record, Object.keys(record))) {
        throw new Error('Updated Progress Log read-back did not match the intended after-image.');
      }
      writeAuditLog_(ctx, 'UPDATE_PROGRESS_LOG', 'Progress', logId, prevClean, persistedProgressLog, 'Updated daily progress log');
    } else {
      logId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', 'LOG', 4, record);
      progressLogAfterImage = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
      if (!progressLogAfterImage || String(progressLogAfterImage.Log_ID || '').trim() !== String(logId)) {
        throw new Error('Created Progress Log could not be verified by its unique generated ID.');
      }
      if (!progressPersistedFieldsMatch_(progressLogAfterImage, record, Object.keys(record))) {
        throw new Error('Created Progress Log read-back did not match the intended after-image.');
      }
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Action || '') === auditAction &&
          String(row.Module_Name || '') === 'Progress' &&
          String(row.Record_ID || '') === String(logId || '');
      }).map(function (row) { return String(row.Audit_ID || '').trim(); });
      progressAuditSnapshotCaptured = true;
      writeAuditLog_(ctx, 'CREATE_PROGRESS_LOG', 'Progress', logId, null, record, 'Submitted daily progress log');
    }

    // Team Members may submit/edit their own logs, but must never apply them
    // directly to the live schedule before an authorized reviewer approves.
    if (mayApplyToSchedule && record.Activity_ID && activitySnapshot && pctVal !== '') {
      const actPatch = {
        Actual_Progress: pctVal,
        Reported_Planned_Progress: (activitySnapshot.Progress_Input_Initialized === true ||
          String(activitySnapshot.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
          ? activitySnapshot.Reported_Planned_Progress : activitySnapshot.Planned_Progress,
        Reported_Actual_Progress: pctVal,
        Progress_Input_Initialized: true,
        Actual_Quantity: qtyDone !== '' ? qtyDone : (nullableNonNegativeNumber_(activitySnapshot.Actual_Quantity) === null ? '' : nullableNonNegativeNumber_(activitySnapshot.Actual_Quantity)),
        Status: pctVal >= 100 ? 'Completed' : (pctVal > 0 ? 'In Progress' : activitySnapshot.Status)
      };
      if (!activitySnapshot.Actual_Start_Date && pctVal > 0) actPatch.Actual_Start_Date = logDate;
      if (pctVal >= 100 && !activitySnapshot.Actual_Finish_Date) actPatch.Actual_Finish_Date = logDate;
      activityExpectedAfterImage = Object.assign({}, actPatch);
      updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', record.Activity_ID, actPatch);
      invalidateTableCache_(DB_CONFIG.TABS.ACTIVITIES);
      const persistedActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', record.Activity_ID);
      if (!progressPersistedFieldsMatch_(persistedActivity, activityExpectedAfterImage, Object.keys(actPatch))) {
        throw new Error('Linked Activity progress read-back did not match the intended after-image.');
      }
      rollupSummary = recalculateProjectProgressEngine_(pid);
    }
  } catch (error) {
    const rollbackErrors = [];
    function attemptRollback(label, action) {
      try { action(); } catch (rollbackError) {
        rollbackErrors.push(label + ': ' + rollbackError.message);
      }
    }
    if (!isUpdate) logId = logId || String(record.Log_ID || '').trim();
    if (isUpdate) {
      attemptRollback('progress log', function () {
        restoreProgressLogIfUnchanged_(logId, pid, prevClean, record);
      });
    } else if (logId) {
      attemptRollback('new progress log', function () {
        invalidateTableCache_(DB_CONFIG.TABS.PROGRESS_UPDATES);
        const currentProgressLog = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
        if (!currentProgressLog) return;
        if (!progressLogAfterImage) {
          throw new Error('Persisted Progress Log has no captured after-image; automatic deletion was refused.');
        }
        const expectedFields = Object.keys(progressLogAfterImage).filter(function (key) { return key !== '_rowIndex'; });
        const changedFields = expectedFields.filter(function (key) {
          return currentProgressLog[key] !== progressLogAfterImage[key];
        });
        if (changedFields.length) {
          throw new Error('Progress Log changed after creation; automatic deletion was refused for fields: ' + changedFields.join(', '));
        }
        deleteRecordsByIds_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', [logId]);
        invalidateTableCache_(DB_CONFIG.TABS.PROGRESS_UPDATES);
        if (findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId)) {
          throw new Error('Created Progress Log remained after rollback deletion.');
        }
      });
    }
    if (activitySnapshot && record.Activity_ID && activityExpectedAfterImage) {
      attemptRollback('linked activity', function () {
        restoreProgressLogActivityIfUnchanged_(record.Activity_ID, pid, activitySnapshot, activityExpectedAfterImage);
      });
    }
    attemptRollback('progress audit entry', function () {
      if (!progressAuditSnapshotCaptured) return;
      invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
      const priorIds = {};
      priorAuditIds.forEach(function (auditId) { priorIds[auditId] = true; });
      const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
        return String(row.Module_Name || '') === 'Progress' &&
          String(row.Record_ID || '') === String(logId || '') &&
          String(row.Action || '') === auditAction &&
          !priorIds[String(row.Audit_ID || '').trim()];
      }).map(function (row) { return row.Audit_ID; });
      deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
    });
    if (rollbackErrors.length) {
      throw new Error('Progress log save failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  }

  return { success: true, log: record, rollupSummary: rollupSummary };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Approves or rejects a Daily Progress Log (requires Progress approve permission).
 * Optionally applies approved progress to the linked Activity and recalculates project roll-up.
 */
function apiReviewProgressLog(projectId, logId, decision, applyToSchedule) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
    if (!projectId || !logId) throw new Error('Project_ID and Log_ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_('Progress', 'approve', pid);
    assertExecutionProjectActive_(pid);
    const normalized = String(decision || '').trim();
    if (!['Approved', 'Rejected'].includes(normalized)) throw new Error('Decision must be Approved or Rejected.');
    const existing = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
    if (!existing) throw new Error('Progress log not found: ' + logId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Progress log does not belong to the active project.');
    assertProgressLogDecisionTransition_(existing.Approval_Status, normalized);
    if (String(existing.Approval_Status || 'Submitted').trim() === normalized) {
      const unchanged = Object.assign({}, existing);
      delete unchanged._rowIndex;
      return { success: true, log: unchanged, rollupSummary: null, idempotent: true };
    }
    const prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
    const linkedActivity = existing.Activity_ID
      ? findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', existing.Activity_ID) : null;
    if (existing.Activity_ID) {
      assertRecordProjectOwnership_(linkedActivity, pid, 'Progress activity');
      if (isTruthySheetFlag_(linkedActivity.Is_Archived)) throw new Error('Archived Activities cannot receive new or updated Progress Logs.');
      const savedMainWbsId = String(existing.Main_WBS_ID || '').trim();
      const activityMainWbsId = String(linkedActivity.Main_WBS_ID || '').trim();
      if (!savedMainWbsId || savedMainWbsId !== activityMainWbsId) {
        throw new Error('Progress log Main WBS no longer matches the linked activity. Correct the log through the controlled correction process.');
      }
      const mainWbs = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', savedMainWbsId);
      assertRecordProjectOwnership_(mainWbs, pid, 'Progress Main WBS');
      if (isTruthySheetFlag_(mainWbs.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated Progress Logs.');
    }
    const reviewActivity = normalized === 'Approved' && applyToSchedule ? linkedActivity : null;
    if (reviewActivity) assertProgressLogActivityLeaf_(pid, existing.Activity_ID);
    const activitySnapshot = reviewActivity ? Object.assign({}, reviewActivity) : null;
    const priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
      return String(row.Action || '') === 'REVIEW_PROGRESS_LOG' &&
        String(row.Module_Name || '') === 'Progress' &&
        String(row.Record_ID || '') === String(logId || '');
    }).map(function (row) { return String(row.Audit_ID || '').trim(); });
    const patch = {
      Approval_Status: normalized,
      Approved_By: ctx.user.fullName + ' (' + ctx.user.email + ')'
    };
    const expectedLogAfterImage = Object.assign({}, prevClean, patch);
    let expectedActivityAfterImage = null;
    let rollupSummary = null;
    try {
      updateRecordById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId, patch);
      invalidateTableCache_(DB_CONFIG.TABS.PROGRESS_UPDATES);
      const persistedLog = findRecordRowById_(DB_CONFIG.TABS.PROGRESS_UPDATES, 'Log_ID', logId);
      if (!progressPersistedFieldsMatch_(persistedLog, expectedLogAfterImage, Object.keys(patch))) {
        throw new Error('Progress review decision read-back did not match the intended after-image.');
      }
      const updatedClean = Object.assign({}, persistedLog);
      delete updatedClean._rowIndex;
      writeAuditLog_(ctx, 'REVIEW_PROGRESS_LOG', 'Progress', logId, prevClean, updatedClean, 'Progress log ' + normalized);
      if (activitySnapshot) {
        const pctVal = nullableProgressPercent_(existing.Reported_Progress_Pct);
        if (pctVal !== null) {
          const qtyDone = nullableNonNegativeNumber_(existing.Quantity_Accomplished);
          const existingActualQuantity = nullableNonNegativeNumber_(activitySnapshot.Actual_Quantity);
          const actPatch = {
            Actual_Progress: pctVal,
            Reported_Planned_Progress: (activitySnapshot.Progress_Input_Initialized === true ||
              String(activitySnapshot.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
              ? activitySnapshot.Reported_Planned_Progress : activitySnapshot.Planned_Progress,
            Reported_Actual_Progress: pctVal,
            Progress_Input_Initialized: true,
            Actual_Quantity: qtyDone !== null ? qtyDone : (existingActualQuantity === null ? '' : existingActualQuantity),
            Status: pctVal >= 100 ? 'Completed' : (pctVal > 0 ? 'In Progress' : activitySnapshot.Status)
          };
          if (!activitySnapshot.Actual_Start_Date && pctVal > 0) {
            actPatch.Actual_Start_Date = existing.Log_Date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
          }
          if (pctVal >= 100 && !activitySnapshot.Actual_Finish_Date) {
            actPatch.Actual_Finish_Date = existing.Log_Date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
          }
          expectedActivityAfterImage = Object.assign({}, actPatch);
          updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', existing.Activity_ID, actPatch);
          invalidateTableCache_(DB_CONFIG.TABS.ACTIVITIES);
          const persistedActivity = findRecordRowById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', existing.Activity_ID);
          if (!progressPersistedFieldsMatch_(persistedActivity, expectedActivityAfterImage, Object.keys(actPatch))) {
            throw new Error('Linked Activity progress read-back did not match the intended after-image.');
          }
          rollupSummary = recalculateProjectProgressEngine_(pid);
        } else {
          rollupSummary = { status: 'not_applied', message: 'Reported progress is unavailable; the linked activity was not changed.' };
        }
      }
      return { success: true, log: updatedClean, rollupSummary: rollupSummary };
    } catch (error) {
      const rollbackErrors = [];
      function attemptRollback(label, action) {
        try { action(); } catch (rollbackError) {
          rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError));
        }
      }
      attemptRollback('progress review decision', function () {
        restoreProgressLogIfUnchanged_(logId, pid, prevClean, patch);
      });
      if (activitySnapshot && expectedActivityAfterImage) {
        attemptRollback('linked activity', function () {
          restoreProgressLogActivityIfUnchanged_(existing.Activity_ID, pid, activitySnapshot, expectedActivityAfterImage);
        });
        attemptRollback('restored hierarchy progress', function () {
          recalculateProjectProgressEngine_(pid);
        });
      }
      attemptRollback('progress review audit entry', function () {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        const priorIds = {};
        priorAuditIds.forEach(function (auditId) { priorIds[auditId] = true; });
        const newAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function (row) {
          return String(row.Action || '') === 'REVIEW_PROGRESS_LOG' &&
            String(row.Module_Name || '') === 'Progress' &&
            String(row.Record_ID || '') === String(logId) &&
            !priorIds[String(row.Audit_ID || '').trim()];
        }).map(function (row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newAuditIds);
      });
      if (rollbackErrors.length) {
        throw new Error('Progress review failed and automatic rollback was incomplete. Original error: ' +
          String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
      }
      throw error;
    }
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Creates or updates a Weekly Project Report in Weekly_Reports.
 */
function apiSaveWeeklyReport(projectId, payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();
  payload = payload || {};

  const rawId = String(payload.Report_ID || '').trim();
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_('Weekly_Reports', isUpdate ? 'edit' : 'create', pid);

  const existing = rawId ? findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', rawId) : null;
  if (rawId && !existing) throw new Error('Weekly report not found: ' + rawId + '. Refresh the project data before retrying.');
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, 'Weekly report');

  const proj = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!proj || isTruthySheetFlag_(proj.Is_Archived) || String(proj.Project_Status || '').trim().toLowerCase() === 'archived') {
    throw new Error('Project not found or archived; archived projects cannot receive new or updated Weekly Reports.');
  }

  if (payload.Main_WBS_ID) {
    const weeklyMainWbs = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID);
    assertRecordProjectOwnership_(weeklyMainWbs, pid, 'Weekly report Main WBS');
    if (isTruthySheetFlag_(weeklyMainWbs.Is_Archived)) throw new Error('Archived Main WBS records cannot receive new or updated Weekly Reports.');
  }
  const reportingWeek = String(payload.Reporting_Week || '').trim();
  const reportingPeriod = String(payload.Reporting_Period || '').trim();
  if (!reportingWeek && !reportingPeriod) {
    throw new Error('Reporting Week or Reporting Period is required.');
  }

  const resolveWeeklyProgress = function (field, projectField) {
    if (payload[field] !== undefined) {
      const raw = String(payload[field] == null ? '' : payload[field]).trim();
      if (raw === '') return '';
      const parsed = nullableProgressPercent_(raw);
      if (parsed === null) throw new Error(field + ' must be a number between 0 and 100.');
      return parsed;
    }
    if (existing) {
      const existingRaw = String(existing[field] == null ? '' : existing[field]).trim();
      if (existingRaw === '') return '';
      const existingValue = nullableProgressPercent_(existingRaw);
      return existingValue === null ? '' : existingValue;
    }
    const defaultValue = nullableProgressPercent_(proj ? proj[projectField] : null);
    return defaultValue === null ? '' : defaultValue;
  };
  const plannedPct = resolveWeeklyProgress('Overall_Planned_Progress', 'Overall_Planned_Progress');
  const actualPct = resolveWeeklyProgress('Overall_Actual_Progress', 'Overall_Actual_Progress');

  let reportId = isUpdate ? rawId : '';

  const record = {
    Report_ID: reportId,
    Project_ID: pid,
    Reporting_Week: reportingWeek,
    Reporting_Period: reportingPeriod,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Ongoing_Activities: String(payload.Ongoing_Activities || '').trim(),
    Accomplishments: String(payload.Accomplishments || '').trim(),
    Pending_Activities: String(payload.Pending_Activities || '').trim(),
    Issues_Encountered: String(payload.Issues_Encountered || '').trim(),
    Mitigation_Measures: String(payload.Mitigation_Measures || '').trim(),
    Next_Steps: String(payload.Next_Steps || '').trim(),
    Responsible_Team_Lead: String(payload.Responsible_Team_Lead || (proj ? proj.Project_Manager : ctx.user.fullName)).trim(),
    Overall_Planned_Progress: plannedPct,
    Overall_Actual_Progress: actualPct,
    Management_Support_Needed: String(payload.Management_Support_Needed || '').trim(),
    Project_Status: String((proj && proj.Project_Status) || payload.Project_Status || '').trim(),
    Key_Accomplishments: String(payload.Key_Accomplishments || payload.Accomplishments || '').trim(),
    Activities_Completed: String(payload.Activities_Completed || payload.Ongoing_Activities || '').trim(),
    Planned_Activities: String(payload.Planned_Activities || payload.Next_Steps || payload.Pending_Activities || '').trim(),
    Major_Concerns: String(payload.Major_Concerns || payload.Issues_Encountered || '').trim(),
    Risks_and_Issues: String(payload.Risks_and_Issues || payload.Issues_Encountered || '').trim(),
    Management_Attention_Required: String(payload.Management_Attention_Required || payload.Management_Support_Needed || '').trim(),
    Submitted_By: ctx.user.fullName + ' (' + ctx.user.email + ')',
    Submission_Date: getNowTimestamp_(),
    Remarks: String(payload.Remarks || '').trim()
  };

  let prevClean = null;
  if (existing) {
    prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
  }

  reportId = saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', record, isUpdate, existing,
    'WKR', 4, ctx, 'CREATE_WEEKLY_REPORT', 'UPDATE_WEEKLY_REPORT', 'Weekly_Reports',
    'Created weekly project report', 'Updated weekly project report');

  return { success: true, report: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Deletes a Weekly Project Report (requires Weekly_Reports delete permission) and logs to Audit_Logs.
 */
function apiDeleteWeeklyReport(projectId, reportId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!projectId || !reportId) throw new Error('Project_ID and Report_ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_('Weekly_Reports', 'delete', pid);
    const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
    if (!project || isTruthySheetFlag_(project.Is_Archived) || String(project.Project_Status || '').trim().toLowerCase() === 'archived') {
      throw new Error('Project not found or archived; archived projects are read-only.');
    }
    const existing = findRecordRowById_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId);
    if (!existing) throw new Error('Weekly report not found: ' + reportId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Weekly report does not belong to the active project.');
    if (changeSetHasUnifiedActionReference_('Weekly_Reports', reportId, pid)) {
      throw new Error('Cannot delete this Weekly Report while a Unified Action references it; close or reassign the action first.');
    }
    return deleteRecordWithAuditRollbackUnderLock_(DB_CONFIG.TABS.WEEKLY_REPORTS, 'Report_ID', reportId,
      'DELETE_WEEKLY_REPORT', 'Weekly_Reports', ctx, existing, 'Deleted weekly project report');
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiGetProjectReferenceNames(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const ctx = getCurrentUserContext_();
  if (!ctx || !ctx.authenticated) throw new Error('Authentication required.');
  assertProjectAssignment_(ctx, pid);

  // Assignment to a project does not grant access to every module's reference data.
  // Avoid reading restricted sheets and return empty maps for modules the caller cannot view.
  const canViewModule = function (moduleName) {
    return ctx.isAdmin === true ||
      Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  };
  const canViewProjects = canViewModule('Projects');
  const canViewSchedule = canViewModule('WBS_Schedule');
  const canViewWorkload = canViewModule('Team_Workload');

  const projects = canViewProjects
    ? getTableRecords_(DB_CONFIG.TABS.PROJECTS).filter(r => String(r.Project_ID) === pid)
    : [];
  const main = canViewSchedule
    ? getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(r => String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];
  const acts = canViewSchedule
    ? getTableRecords_(DB_CONFIG.TABS.ACTIVITIES).filter(r => String(r.Project_ID) === pid && !isTruthySheetFlag_(r.Is_Archived))
    : [];
  const employees = canViewWorkload
    ? getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD).filter(r => String(r.Assigned_Project_ID) === pid)
    : [];
  if (canViewProjects) assertUniqueVisibleRowIds_(projects, 'Project_ID', 'Project reference data');
  if (canViewSchedule) {
    assertUniqueVisibleRowIds_(main, 'Main_WBS_ID', 'Project reference data');
    assertUniqueVisibleRowIds_(acts, 'Activity_ID', 'Project reference data');
  }
  const employeeMap = {};
  employees.forEach(function (row) {
    const employeeId = String(row.Employee_ID || '').trim();
    const employeeName = String(row.Employee_Name || '').trim();
    if (!employeeId || !employeeName) return;
    if (Object.prototype.hasOwnProperty.call(employeeMap, employeeId) && employeeMap[employeeId] !== employeeName) {
      throw new Error('Project reference data contains conflicting Employee_Name values for Employee_ID "' + employeeId + '".');
    }
    employeeMap[employeeId] = employeeName;
  });

  return {
    project: Object.fromEntries(projects.map(r => [String(r.Project_ID), String(r.Project_Name || r.Project_ID)])),
    mainWbs: Object.fromEntries(main.map(r => [String(r.Main_WBS_ID), String(r.Module_Name || r.Main_WBS_ID)])),
    activities: Object.fromEntries(acts.map(r => [String(r.Activity_ID), String(r.Activity_Name || r.Activity_ID)])),
    employees: employeeMap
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
    if (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(pKey)) {
      visibleProjectIds.add(pKey);
    }
  });

  const allWorkload = getTableRecords_(DB_CONFIG.TABS.TEAM_WORKLOAD).map(r => {
    const copy = Object.assign({}, r);
    delete copy._rowIndex;
    return copy;
  });
  const visibleWorkloadRows = allWorkload.filter(w => visibleProjectIds.has(String(w.Assigned_Project_ID || '').trim()));
  assertUniqueWorkloadAssignmentIds_(visibleWorkloadRows, 'Team Workload');

  // 1. Assignments scoped to the active project
  const projectAssignments = allWorkload.filter(
    w => String(w.Assigned_Project_ID || '').trim() === pid
  );

  // 2. Deduplicated cross-project utilization across accessible projects
  const empMap = {};
  let unavailableAllocationRows = 0;
  visibleWorkloadRows.forEach(w => {
      const empId = String(w.Employee_ID || '').trim();
      const empName = String(w.Employee_Name || '').trim();
      const empKey = (empId || empName).toLowerCase();
      const status = String(w.Assignment_Status || 'Active').trim();
      const isActiveAlloc = !['Completed', 'Cancelled', 'Released', 'Inactive'].includes(status);
      const allocPct = nullableNonNegativeNumber_(w.Workload_Allocation_Pct);
      const wProjId = String(w.Assigned_Project_ID || '').trim();
      if (!empKey) {
        if (isActiveAlloc) unavailableAllocationRows += 1;
        return;
      }
      if (isActiveAlloc && allocPct === null) unavailableAllocationRows += 1;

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
          activeAllocationComplete: true,
          projectIdsSet: {},
          assignments: []
        };
      }

      const entry = empMap[empKey];
      if (!entry.position && w.Position) entry.position = String(w.Position).trim();
      if (!entry.department && w.Department_Or_Team) entry.department = String(w.Department_Or_Team).trim();

      if (allocPct !== null) entry.totalAllAllocationPct = Number((entry.totalAllAllocationPct + allocPct).toFixed(1));
      if (isActiveAlloc) {
        entry.activeAssignmentsCount++;
        if (allocPct === null) entry.activeAllocationComplete = false;
        else entry.totalActiveAllocationPct = Number((entry.totalActiveAllocationPct + allocPct).toFixed(1));
        if (wProjId) entry.projectIdsSet[wProjId] = projectMap[wProjId] || wProjId;
      }

      entry.assignments.push({
        Assignment_ID: w.Assignment_ID,
        Project_ID: wProjId,
        Project_Name: projectMap[wProjId] || wProjId,
        Main_WBS_ID: w.Main_WBS_ID || '',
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
        totalActiveAllocationPct: e.activeAllocationComplete ? e.totalActiveAllocationPct : null,
        isOverallocated: e.activeAllocationComplete ? e.totalActiveAllocationPct > 100 : null,
        assignments: e.assignments
      };
    })
    .sort((a, b) => b.totalActiveAllocationPct - a.totalActiveAllocationPct || a.employeeName.localeCompare(b.employeeName));

  const mainWbs = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS)
    .filter(m => String(m.Project_ID || '').trim() === pid && !isTruthySheetFlag_(m.Is_Archived))
    .map(m => ({ id: m.Main_WBS_ID, name: m.Module_Name }));

  return {
    success: true,
    projectId: pid,
    assignments: projectAssignments,
    resourceRollup: resourceRollup,
    allocationCoverage: {
      status: unavailableAllocationRows > 0 || resourceRollup.some(r => r.totalActiveAllocationPct === null) ? 'incomplete' : 'available',
      unavailableRows: unavailableAllocationRows
    },
    mainWbs: mainWbs,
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
function apiSaveTeamWorkloadAssignment(projectId, payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const rawId = String(payload.Assignment_ID || '').trim();
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_('Team_Workload', isUpdate ? 'edit' : 'create', pid);

    assertExecutionProjectActive_(pid);
  const existing = rawId ? findRecordRowById_(DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID', rawId) : null;
  if (rawId && !existing) throw new Error('Workload assignment not found: ' + rawId + '. Refresh the project data before retrying.');
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, 'Workload assignment');

  const empName = String(payload.Employee_Name || '').trim();
  if (!empName) {
    throw new Error('Employee Name is required for a workload assignment.');
  }

  const rawAllocation = payload.Workload_Allocation_Pct === undefined && existing
    ? existing.Workload_Allocation_Pct
    : payload.Workload_Allocation_Pct;
  const allocationText = String(rawAllocation == null ? '' : rawAllocation).trim();
  const parsedAllocation = allocationText === '' ? null : nullableNonNegativeNumber_(allocationText);
  if (allocationText !== '' && parsedAllocation === null) {
    throw new Error('Workload allocation must be a non-negative number.');
  }
  const allocPct = allocationText === '' ? '' : parsedAllocation;

  let assignmentId = isUpdate ? rawId : '';

  const record = {
    Assignment_ID: assignmentId,
    Employee_ID: String(payload.Employee_ID || (existing ? existing.Employee_ID : '')).trim(),
    Employee_Name: empName,
    Position: String(payload.Position || '').trim(),
    Department_Or_Team: String(payload.Department_Or_Team || '').trim(),
    Main_Scope_Of_Responsibility: String(payload.Main_Scope_Of_Responsibility || '').trim(),
    Supporting_Scope: String(payload.Supporting_Scope || '').trim(),
    Assigned_Project_ID: pid,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Assignment_Start_Date: String(payload.Assignment_Start_Date || '').trim(),
    Assignment_End_Date: String(payload.Assignment_End_Date || '').trim(),
    Workload_Allocation_Pct: allocPct,
    Assignment_Status: String(payload.Assignment_Status || 'Active').trim(),
    Project_Manager_Remarks: String(payload.Project_Manager_Remarks || '').trim()
  };

  if (record.Main_WBS_ID) {
    const main = findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', record.Main_WBS_ID);
    assertRecordProjectOwnership_(main, pid, 'Workload Main WBS');
    if (isTruthySheetFlag_(main.Is_Archived)) throw new Error('Archived Main WBS records cannot receive workload assignments.');
  }

  let prevClean = null;
  if (existing) {
    prevClean = Object.assign({}, existing);
    delete prevClean._rowIndex;
  }

  assignmentId = saveRecordAndAuditUnderLock_(DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID', record, isUpdate, existing,
    'WASG', 4, ctx, 'CREATE_TEAM_WORKLOAD', 'UPDATE_TEAM_WORKLOAD', 'Team_Workload',
    'Created team workload assignment', 'Updated team workload assignment');

  return { success: true, assignment: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Deletes a Team_Workload assignment row (requires Team_Workload delete permission)
 * and writes an Audit_Logs entry.
 */
function apiDeleteTeamWorkloadAssignment(projectId, assignmentId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!projectId || !assignmentId) throw new Error('Project_ID and Assignment_ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_('Team_Workload', 'delete', pid);
    assertExecutionProjectActive_(pid);
    const existing = findRecordRowById_(DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID', assignmentId);
    if (!existing) throw new Error('Workload assignment not found: ' + assignmentId);
    if (String(existing.Assigned_Project_ID || '').trim() !== pid) throw new Error('Assignment does not belong to the active project.');
    return deleteRecordWithAuditRollbackUnderLock_(DB_CONFIG.TABS.TEAM_WORKLOAD, 'Assignment_ID', assignmentId,
      'DELETE_TEAM_WORKLOAD', 'Team_Workload', ctx, existing, 'Deleted team workload assignment');
  } finally { if (ownsLock) lock.releaseLock(); }
}

function resolvePhase10TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'procurement') {
    return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  }
  return tabs.FINANCIAL || 'Financial_Monitoring';
}

function safeGetRecordsBySheetName_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

/**
 * Fetches project-scoped Procurement & Logistics records and Financial Monitoring
 * records, plus variance and budget burn summaries.
 */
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
    if (roleStr === 'administrator' || roleStr === 'admin' || fallbackCtx.isGlobalViewer === true) {
      return fallbackCtx;
    }
  } catch (ignore) {}

  throw lastErr || new Error('Permission Denied');
}

/**
 * Fetches project-scoped Procurement & Logistics records and Financial Monitoring
 * records, plus variance and budget burn summaries.
 */
function apiGetProcurementFinancialData(projectId) {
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

  assertUniqueProcurementIdsForRollup_(procurementItems, 'Procurement and financial project view');
  assertUniqueFinancialIdsForRollup_(financialItems, 'Procurement and financial project view');

  const enrichedFinancials = financialItems.map(f => {
    const budget = nullableNonNegativeNumber_(f.Budget_Amount);
    const committed = nullableNonNegativeNumber_(f.Committed_Amount);
    const actual = nullableNonNegativeNumber_(f.Actual_Spend);
    const variance = budget !== null && actual !== null ? Number((budget - actual).toFixed(2)) : null;
    const burnPct = budget !== null && actual !== null && budget > 0
      ? Number(((actual / budget) * 100).toFixed(1)) : null;

    return Object.assign({}, f, {
      Budget_Amount: budget,
      Committed_Amount: committed,
      Actual_Spend: actual,
      Variance_Amount: variance,
      Burn_Pct: burnPct
    });
  });

  const procurementLineValues = procurementItems.map(p => {
    if (p.Total_Cost !== null && p.Total_Cost !== undefined && String(p.Total_Cost).trim() !== '') {
      return nullableNonNegativeNumber_(p.Total_Cost);
    }
    const quantity = nullableNonNegativeNumber_(p.Quantity);
    const unitCost = nullableNonNegativeNumber_(p.Unit_Cost);
    if (quantity === null || unitCost === null) return null;
    const lineValue = quantity * unitCost;
    return Number.isFinite(lineValue) ? lineValue : null;
  });
  const totalProcurementValue = procurementLineValues.length && procurementLineValues.every(value => value !== null)
    ? procurementLineValues.reduce((sum, value) => sum + value, 0) : null;

  const openShipmentsCount = procurementItems.filter(p => {
    const st = String(p.Delivery_Status || p.Status || '').trim().toLowerCase();
    return !['delivered', 'received', 'completed', 'closed', 'cancelled'].includes(st);
  }).length;

  const totalBudget = sumNullableNonNegativeField_(financialItems, 'Budget_Amount');
  const totalCommitted = sumNullableNonNegativeField_(financialItems, 'Committed_Amount');
  const totalActual = sumNullableNonNegativeField_(financialItems, 'Actual_Spend');
  const totalVariance = totalBudget !== null && totalActual !== null
    ? Number((totalBudget - totalActual).toFixed(2)) : null;
  const overallBurnPct = totalBudget !== null && totalActual !== null && totalBudget > 0
    ? Number(((totalActual / totalBudget) * 100).toFixed(1)) : null;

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
      openShipmentsCount: openShipmentsCount,
      totalProcurementValue: totalProcurementValue === null ? null : Number(totalProcurementValue.toFixed(2)),
      totalBudget: totalBudget === null ? null : Number(totalBudget.toFixed(2)),
      totalCommitted: totalCommitted === null ? null : Number(totalCommitted.toFixed(2)),
      totalActual: totalActual === null ? null : Number(totalActual.toFixed(2)),
      totalVariance: totalVariance,
      overallBurnPct: overallBurnPct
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
}

/**
 * Creates or updates a Procurement & Logistics record and writes an Audit_Logs entry.
 */
function apiSaveProcurementItem(projectId, payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const rawId = String(payload.Procurement_ID || '').trim();
  const procTab = resolvePhase10TabName_('procurement');
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_('Procurement', isUpdate ? 'edit' : 'create', pid);

    assertExecutionProjectActive_(pid);
  const existing = rawId ? findRecordRowById_(procTab, 'Procurement_ID', rawId) : null;
  if (rawId && !existing) throw new Error('Procurement item not found: ' + rawId + '. Refresh the project data before retrying.');
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, 'Procurement item');

  const itemName = String(payload.Item_Description || '').trim();
  if (!itemName) throw new Error('Item Description is required.');

  const resolveProcurementInput = function (field) {
    const rawValue = payload[field] === undefined && existing ? existing[field] : payload[field];
    const raw = String(rawValue == null ? '' : rawValue).trim();
    if (raw === '') return '';
    const parsed = nullableNonNegativeNumber_(raw);
    if (parsed === null) throw new Error(field + ' must be a non-negative number.');
    return parsed;
  };
  const qty = resolveProcurementInput('Quantity');
  const unitCost = resolveProcurementInput('Unit_Cost');
  const rawTotalValue = payload.Total_Cost === undefined && existing ? existing.Total_Cost : payload.Total_Cost;
  const rawTotal = String(rawTotalValue == null ? '' : rawTotalValue).trim();
  const parsedTotal = rawTotal === '' ? null : nullableNonNegativeNumber_(rawTotal);
  if (rawTotal !== '' && parsedTotal === null) throw new Error('Total_Cost must be a non-negative number.');
  const explicitTotal = rawTotal !== ''
    ? parsedTotal
    : (qty !== '' && unitCost !== '' ? Number((qty * unitCost).toFixed(2)) : '');

  let procId = isUpdate ? rawId : '';

  const record = {
    Procurement_ID: procId,
    Project_ID: pid,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    PO_Or_Reference: String(payload.PO_Or_Reference || '').trim(),
    Item_Description: itemName,
    Vendor_Or_Carrier: String(payload.Vendor_Or_Carrier || '').trim(),
    Quantity: qty,
    Unit_Cost: unitCost,
    Total_Cost: explicitTotal,
    Expected_Delivery_Date: String(payload.Expected_Delivery_Date || '').trim(),
    Delivery_Status: String(payload.Delivery_Status || 'Pending').trim(),
    Remarks: String(payload.Remarks || '').trim()
  };

  // Procurement records carry Main WBS references and must remain project-scoped.
  changeSetValidateProjectReferences_('cost', pid, record);

  let prevClean = null;
  procId = saveRecordAndAuditUnderLock_(procTab, 'Procurement_ID', record, isUpdate, existing,
    'PRC', 4, ctx, 'CREATE_PROCUREMENT', 'UPDATE_PROCUREMENT', procTab,
    'Created procurement/logistics item', 'Updated procurement/logistics item');

  return { success: true, item: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Deletes a Procurement & Logistics record and writes an Audit_Logs entry.
 */
function apiDeleteProcurementItem(projectId, procurementId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!projectId || !procurementId) throw new Error('Project_ID and Procurement_ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_('Procurement', 'delete', pid);
    const procTab = resolvePhase10TabName_('procurement');
    assertExecutionProjectActive_(pid);
    const existing = findRecordRowById_(procTab, 'Procurement_ID', procurementId);
    if (!existing) throw new Error('Procurement item not found: ' + procurementId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Procurement item does not belong to the active project.');
    return deleteRecordWithAuditRollbackUnderLock_(procTab, 'Procurement_ID', procurementId,
      'DELETE_PROCUREMENT', procTab, ctx, existing, 'Deleted procurement/logistics item');
  } finally { if (ownsLock) lock.releaseLock(); }
}

function apiSaveFinancialItem(projectId, payload) {
  const mutationLock = LockService.getScriptLock();
  const ownsMutationLock = !mutationLock.hasLock();
  if (ownsMutationLock) mutationLock.waitLock(15000);
  try {
  if (!projectId) throw new Error('Project_ID is required.');
  const pid = String(projectId).trim();

  const rawId = String(payload.Financial_ID || '').trim();
  const finTab = resolvePhase10TabName_('financials');
  const isUpdate = Boolean(rawId);
  const ctx = assertPermission_('Financials', isUpdate ? 'edit' : 'create', pid);

    assertExecutionProjectActive_(pid);
  const existing = rawId ? findRecordRowById_(finTab, 'Financial_ID', rawId) : null;
  if (rawId && !existing) throw new Error('Financial item not found: ' + rawId + '. Refresh the project data before retrying.');
  if (isUpdate) assertRecordProjectOwnership_(existing, pid, 'Financial item');

  const category = String(payload.Cost_Category || '').trim();
  if (!category) throw new Error('Cost Category is required.');

  const resolveFinancialInput = function (field) {
    const rawValue = payload[field] === undefined && existing ? existing[field] : payload[field];
    const raw = String(rawValue == null ? '' : rawValue).trim();
    if (raw === '') return '';
    const parsed = nullableNonNegativeNumber_(raw);
    if (parsed === null) throw new Error(field + ' must be a non-negative number.');
    return parsed;
  };
  const budget = resolveFinancialInput('Budget_Amount');
  const committed = resolveFinancialInput('Committed_Amount');
  const actual = resolveFinancialInput('Actual_Spend');
  let finId = isUpdate ? rawId : '';

  const record = {
    Financial_ID: finId,
    Project_ID: pid,
    Main_WBS_ID: String(payload.Main_WBS_ID || '').trim(),
    Cost_Category: category,
    Line_Item_Description: String(payload.Line_Item_Description || '').trim(),
    Budget_Amount: budget,
    Committed_Amount: committed,
    Actual_Spend: actual,
    Financial_Status: String(payload.Financial_Status || 'On Track').trim(),
    Remarks: String(payload.Remarks || '').trim()
  };

  // Reject dangling or cross-project WBS links before persisting financial data.
  changeSetValidateProjectReferences_('cost', pid, record);

  // Cost category is part of the EVM Actual Cost source contract. Once an
  // active EVM transaction references this Financial Monitoring item, changing
  // its category would silently invalidate the cross-module provenance.
  if (isUpdate && String(existing.Cost_Category || '').trim() !== category) {
    const linkedEvmCosts = getTableRecords_(DB_CONFIG.TABS.EVM_ACTUAL_COSTS).filter(function (row) {
      return String(row.Source_Financial_ID || '').trim() === rawId &&
        String(row.Approval_Status || '') !== 'Rejected';
    });
    linkedEvmCosts.forEach(function (row) {
      const owner = String(row.Project_ID || '').trim();
      if (!owner || owner !== pid) {
        throw new Error('Cannot change this Financial Monitoring category: matching EVM Actual Cost evidence has missing or inconsistent project ownership.');
      }
    });
    if (linkedEvmCosts.length) {
      throw new Error('Cost Category cannot be changed while non-rejected EVM Actual Cost transactions reference this Financial Monitoring item.');
    }
  }

  let prevClean = null;
  finId = saveRecordAndAuditUnderLock_(finTab, 'Financial_ID', record, isUpdate, existing,
    'FIN', 4, ctx, 'CREATE_FINANCIAL', 'UPDATE_FINANCIAL', finTab,
    'Created financial monitoring item', 'Updated financial monitoring item');

  return { success: true, item: record };
  } finally {
    if (ownsMutationLock) mutationLock.releaseLock();
  }
}

/**
 * Deletes a Financial Monitoring record and writes an Audit_Logs entry.
 */
function apiDeleteFinancialItem(projectId, financialId) {
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(15000);
  try {
    if (!projectId || !financialId) throw new Error('Project_ID and Financial_ID are required.');
    const pid = String(projectId).trim();
    const ctx = assertPermission_('Financials', 'delete', pid);
    const finTab = resolvePhase10TabName_('financials');
    assertExecutionProjectActive_(pid);
    const existing = findRecordRowById_(finTab, 'Financial_ID', financialId);
    if (!existing) throw new Error('Financial item not found: ' + financialId);
    if (String(existing.Project_ID || '').trim() !== pid) throw new Error('Financial item does not belong to the active project.');
    // Keep the dedicated legacy delete endpoint aligned with change-set preflight.
    changeSetValidateDeleteSafety_('cost', financialId, pid, existing, null);
    return deleteRecordWithAuditRollbackUnderLock_(finTab, 'Financial_ID', financialId,
      'DELETE_FINANCIAL', finTab, ctx, existing, 'Deleted financial monitoring item');
  } finally { if (ownsLock) lock.releaseLock(); }
}

function resolvePhase11TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'audit') return tabs.AUDIT_LOGS || tabs.AUDIT || 'Audit_Logs';
  if (kind === 'weekly') return tabs.WEEKLY_REPORTS || 'Weekly_Reports';
  if (kind === 'progress') return tabs.PROGRESS_UPDATES || 'Progress_Updates';
  if (kind === 'workload') return tabs.TEAM_WORKLOAD || 'Team_Workload';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  if (kind === 'financials') return tabs.FINANCIAL || 'Financial_Monitoring';
  return tabs.PROJECTS || 'Projects';
}

function safePhase11Records_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

/**
 * Builds the Executive Portfolio Dashboard roll-up, active project executive report
 * payload, and permission-scoped Audit_Logs entries.
 */
function apiGetExecutiveDashboardData(activeProjectId) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  const ctx = assertPermission_('Projects', 'view', pid || null);

  const projectsAll = safePhase11Records_(resolvePhase11TabName_('projects'));
  const visibleProjects = projectsAll.filter(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey || isTruthySheetFlag_(p.Is_Archived) ||
        String(p.Project_Status || '').trim().toLowerCase() === 'archived') return false;
    return ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(pKey);
  });
  assertUniqueProjectIdsForRollup_(visibleProjects, 'Executive dashboard');

  const visibleIdSet = new Set(visibleProjects.map(p => String(p.Project_ID || '').trim()));

  const canViewWorkload = ctx.isAdmin === true || Boolean(ctx.permissions['Team_Workload'] && ctx.permissions['Team_Workload'].view === true);
  const canViewFinancial = ctx.isAdmin === true || Boolean(ctx.permissions['Financial_Monitoring'] && ctx.permissions['Financial_Monitoring'].view === true);
  const canViewProcurement = ctx.isAdmin === true || Boolean(ctx.permissions['Procurement_Logistics'] && ctx.permissions['Procurement_Logistics'].view === true);
  const canViewProgress = ctx.isAdmin === true || Boolean(ctx.permissions['Progress'] && ctx.permissions['Progress'].view === true);
  const canViewWeeklyReports = canViewProgress && (ctx.isAdmin === true || Boolean(ctx.permissions['Weekly_Reports'] && ctx.permissions['Weekly_Reports'].view === true));
  const workloadAll = canViewWorkload
    ? safePhase11Records_(resolvePhase11TabName_('workload')).filter(w => visibleIdSet.has(String(w.Assigned_Project_ID || '').trim()))
    : [];
  if (canViewWorkload) assertUniqueWorkloadAssignmentIds_(workloadAll, 'Executive dashboard');
  const finAll = canViewFinancial ? safePhase11Records_(resolvePhase11TabName_('financials')).filter(f => visibleIdSet.has(String(f.Project_ID || '').trim())) : [];
  if (canViewFinancial) assertUniqueFinancialIdsForRollup_(finAll, 'Executive dashboard');
  const procAll = canViewProcurement ? safePhase11Records_(resolvePhase11TabName_('procurement')).filter(pr => visibleIdSet.has(String(pr.Project_ID || '').trim())) : [];
  const progressAll = canViewProgress
    ? safePhase11Records_(resolvePhase11TabName_('progress')).filter(pl => visibleIdSet.has(String(pl.Project_ID || '').trim()))
    : [];
  const weeklyAll = canViewWeeklyReports
    ? safePhase11Records_(resolvePhase11TabName_('weekly')).filter(wr => visibleIdSet.has(String(wr.Project_ID || '').trim()))
    : [];

  // Deduplicated active workload across visible projects; incomplete allocations
  // suppress over-allocation conclusions instead of silently contributing zero.
  const empAllocMap = {};
  const projOverloadCount = {};
  const workloadHasRecords = workloadAll.length > 0;
  let workloadCoverageComplete = canViewWorkload;
  let unavailableWorkloadRows = 0;

  workloadAll.forEach(w => {
    const empId = String(w.Employee_ID || '').trim();
    const empName = String(w.Employee_Name || '').trim();
    const empKey = (empId || empName).toLowerCase();
    const isActive = isActiveTeamWorkloadAssignment_(w);
    if (!isActive) return;
    const pct = nullableNonNegativeNumber_(w.Workload_Allocation_Pct);
    const wPid = String(w.Assigned_Project_ID || '').trim();
    if (!empKey || pct === null) {
      workloadCoverageComplete = false;
      unavailableWorkloadRows += 1;
      return;
    }

    if (!empAllocMap[empKey]) {
      empAllocMap[empKey] = {
        employeeName: empName || empId,
        totalPct: 0,
        projects: new Set()
      };
    }
    empAllocMap[empKey].totalPct = Number((empAllocMap[empKey].totalPct + pct).toFixed(1));
    if (wPid) empAllocMap[empKey].projects.add(wPid);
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

  // Per-project roll-up rows. Missing or invalid financial source values remain unavailable.
  const projectRows = visibleProjects.map(p => {
    const pId = String(p.Project_ID || '').trim();
    const pFin = finAll.filter(f => String(f.Project_ID || '').trim() === pId);
    const pProc = procAll.filter(pr => String(pr.Project_ID || '').trim() === pId);
    const pProg = progressAll.filter(pl => String(pl.Project_ID || '').trim() === pId);
    const pWeek = weeklyAll.filter(wr => String(wr.Project_ID || '').trim() === pId);

    const budget = sumNullableNonNegativeField_(pFin, 'Budget_Amount');
    const committed = sumNullableNonNegativeField_(pFin, 'Committed_Amount');
    const actual = sumNullableNonNegativeField_(pFin, 'Actual_Spend');
    const variance = budget !== null && actual !== null ? Number((budget - actual).toFixed(2)) : null;
    const burnPct = budget !== null && actual !== null && budget > 0
      ? Number(((actual / budget) * 100).toFixed(1)) : null;

    // Progress logs are not guaranteed to be physically ordered by date. Use
    // their business Log_Date (then Log_ID for deterministic same-day ordering),
    // and prefer the field actually written by the Daily Progress Log API.
    const latestProgressRecord = pProg.length
      ? pProg.slice().sort((a, b) =>
          String(b.Log_Date || '').localeCompare(String(a.Log_Date || '')) ||
          String(b.Log_ID || '').localeCompare(String(a.Log_ID || ''))
        )[0]
      : null;

    return {
      Project_ID: pId,
      Project_Name: p.Project_Name || pId,
      Currency: String(p.Currency || '').trim().toUpperCase(),
      Status: p.Status || p.Project_Status || 'Active',
      Budget_Amount: budget === null ? null : Number(budget.toFixed(2)),
      Committed_Amount: committed === null ? null : Number(committed.toFixed(2)),
      Actual_Spend: actual === null ? null : Number(actual.toFixed(2)),
      Variance_Amount: variance,
      Burn_Pct: burnPct,
      Procurement_Count: canViewProcurement ? pProc.length : null,
      Progress_Logs_Count: canViewProgress ? pProg.length : null,
      Weekly_Reports_Count: canViewWeeklyReports ? pWeek.length : null,
      Latest_Progress: canViewProgress && latestProgressRecord
        ? nullableProgressPercent_(latestProgressRecord.Reported_Progress_Pct ??
            latestProgressRecord.Completion_Pct ?? latestProgressRecord.Progress_Pct)
        : null,
      Overallocated_Resources: workloadCoverageComplete ? (projOverloadCount[pId] || 0) : null
    };
  });

  // Audit logs (respecting global vs user scope)
  const rawAudit = safePhase11Records_(resolvePhase11TabName_('audit'));
  const currentUserEmail = String(ctx.userEmail || ctx.email || '').trim().toLowerCase();

  const filteredAudit = ctx.isAdmin === true ? rawAudit
    .filter(a => {
      if (ctx.isGlobalViewer === true) return true;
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
  const reportText = buildExecutiveReportText_(projectRows, reportTargetRow, workloadCoverageComplete && workloadHasRecords ? overallocatedPeople : null);
  const portfolioCurrency = getConsistentProjectCurrency_(projectRows);
  // A portfolio roll-up is meaningful only when every visible project has the
  // same declared currency; never add unlike currencies without conversion.
  const portfolioBudget = portfolioCurrency ? sumNullableNonNegativeField_(projectRows, 'Budget_Amount') : null;
  const portfolioCommitted = portfolioCurrency ? sumNullableNonNegativeField_(projectRows, 'Committed_Amount') : null;
  const portfolioActual = portfolioCurrency ? sumNullableNonNegativeField_(projectRows, 'Actual_Spend') : null;
  const portfolioVariance = portfolioBudget !== null && portfolioActual !== null
    ? Number((portfolioBudget - portfolioActual).toFixed(2)) : null;

  return {
    success: true,
    activeProjectId: reportTargetId,
    projectRows: projectRows,
    overallocatedPeople: workloadCoverageComplete && workloadHasRecords ? overallocatedPeople : null,
    workloadData: {
      status: !canViewWorkload ? 'restricted' : (!workloadHasRecords ? 'no_records' : (workloadCoverageComplete ? 'available' : 'incomplete')),
      unavailableRows: canViewWorkload ? unavailableWorkloadRows : null
    },
    auditLogs: filteredAudit,
    reportText: reportText,
    summary: {
      visibleProjectsCount: projectRows.length,
      portfolioCurrency: portfolioCurrency,
      portfolioBudget: portfolioBudget === null ? null : Number(portfolioBudget.toFixed(2)),
      portfolioCommitted: portfolioCommitted === null ? null : Number(portfolioCommitted.toFixed(2)),
      portfolioActual: portfolioActual === null ? null : Number(portfolioActual.toFixed(2)),
      portfolioVariance: portfolioVariance,
      overallocatedCount: workloadCoverageComplete && workloadHasRecords ? overallocatedPeople.length : null,
      auditEventsCount: filteredAudit.length
    }
  };
}

function buildExecutiveReportText_(projectRows, focusProject, overallocatedPeople) {
  const lines = [];
  lines.push('EXECUTIVE PORTFOLIO & PROJECT STATUS BRIEF');
  lines.push('==========================================');
  lines.push('Visible Projects: ' + projectRows.length);

  const portfolioCurrency = getConsistentProjectCurrency_(projectRows);
  lines.push('Portfolio Currency: ' + (portfolioCurrency || 'Not available (mixed or missing project currencies)'));
  const totBudget = portfolioCurrency ? sumNullableNonNegativeField_(projectRows, 'Budget_Amount') : null;
  const totActual = portfolioCurrency ? sumNullableNonNegativeField_(projectRows, 'Actual_Spend') : null;
  if (totBudget === null || totActual === null) {
    lines.push('Portfolio Budget vs. Actual: Not available (financial source data is missing, incomplete, or currencies are mixed)');
  } else {
    const totVar = (totBudget - totActual).toFixed(2);
    lines.push('Portfolio Budget vs. Actual: ' + totBudget.toFixed(2) + ' / ' + totActual.toFixed(2) + ' (Variance: ' + totVar + ')');
  }
  lines.push('Over-Allocated Team Members (>100%): ' + (Array.isArray(overallocatedPeople) ? overallocatedPeople.length : 'Not available (Team_Workload view permission or complete allocation data required)'));
  lines.push('');

  if (focusProject) {
    lines.push('ACTIVE PROJECT FOCUS: ' + focusProject.Project_ID + ' — ' + focusProject.Project_Name);
    lines.push('- Status: ' + focusProject.Status);
    if (focusProject.Budget_Amount === null || focusProject.Actual_Spend === null || focusProject.Variance_Amount === null) {
      lines.push('- Budget / Actual / Variance: Not available (financial source data is missing or incomplete)');
    } else {
      const burn = focusProject.Burn_Pct === null ? 'Not available' : focusProject.Burn_Pct + '% burn';
      lines.push('- Budget / Actual / Variance: ' + focusProject.Budget_Amount.toFixed(2) + ' / ' + focusProject.Actual_Spend.toFixed(2) + ' / ' + focusProject.Variance_Amount.toFixed(2) + ' (' + burn + ')');
    }
    lines.push('- Procurement Items: ' + (focusProject.Procurement_Count == null ? 'Not available' : focusProject.Procurement_Count) + ' | Progress Logs: ' + (focusProject.Progress_Logs_Count == null ? 'Not available' : focusProject.Progress_Logs_Count) + ' | Weekly Reports: ' + (focusProject.Weekly_Reports_Count == null ? 'Not available' : focusProject.Weekly_Reports_Count));
    lines.push('- Over-Allocated Resources on Project: ' + (focusProject.Overallocated_Resources == null ? 'Not available' : focusProject.Overallocated_Resources));
    lines.push('');
  }

  lines.push('PORTFOLIO BREAKDOWN:');
  projectRows.forEach(r => {
    const spend = r.Actual_Spend === null || r.Budget_Amount === null
      ? 'Not available' : r.Actual_Spend.toFixed(2) + '/' + r.Budget_Amount.toFixed(2);
    lines.push('* [' + r.Project_ID + '] ' + r.Project_Name + ' | Status: ' + r.Status + ' | Spend: ' + spend + ' | Over-Alloc: ' + (r.Overallocated_Resources == null ? 'Not available' : r.Overallocated_Resources));
  });

  if (Array.isArray(overallocatedPeople) && overallocatedPeople.length) {
    lines.push('');
    lines.push('RESOURCE CAPACITY ALERTS (>100%):');
    overallocatedPeople.forEach(o => {
      lines.push('* ' + o.employeeName + ' — ' + o.totalPct + '% across [' + o.projects.join(', ') + ']');
    });
  }
  return lines.join('\n');
}
function resolvePhase12TabName_(kind) {
  const tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  if (kind === 'roles') return tabs.ROLE_PERMISSIONS || tabs.PERMISSIONS || 'Role_Permissions';
  if (kind === 'users') return tabs.USERS || tabs.USER_ACCESS || 'Users';
  if (kind === 'workload') return tabs.TEAM_WORKLOAD || 'Team_Workload';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  if (kind === 'financials') return tabs.FINANCIAL || 'Financial_Monitoring';
  if (kind === 'projects') return tabs.PROJECTS || 'Projects';
  return kind;
}

function safePhase12Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

function isPhase12AdminCtx_(ctx) {
  if (!ctx) return false;
  if (ctx.isGlobalViewer === true) return true;
  const roleVal = String(ctx.role || ctx.userRole || '').trim().toLowerCase();
  return roleVal === 'administrator' || roleVal === 'admin' || roleVal === 'super admin';
}

/**
 * Returns role permission entries and user access mappings for administrators.
 */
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
  const key = String(datasetKey || '').trim().toLowerCase();
  const pid = projectId ? String(projectId).trim() : '';
  let moduleName = 'Projects', rows = [], filename = 'export.csv', auditCtx = null, auditModule = '', auditRecordId = '', auditDescription = '', missingTabs = [];
  const readExportRows = function (tabName, spreadsheet) {
    const ss = spreadsheet || getMasterSpreadsheet_();
    if (!ss) throw new Error('The master spreadsheet is unavailable while exporting ' + tabName + '.');
    if (!ss.getSheetByName(tabName)) {
      if (missingTabs.indexOf(tabName) === -1) missingTabs.push(tabName);
      return [];
    }
    let records;
    try { records = getTableRecords_(tabName); }
    catch (error) {
      throw new Error('Unable to read export source table "' + tabName + '": ' + error.message);
    }
    if (!Array.isArray(records)) throw new Error('Export source table "' + tabName + '" did not return a record array.');
    return records.map(function (record) {
      const copy = Object.assign({}, record);
      delete copy._rowIndex;
      return copy;
    });
  };
  if (key === 'workload') {
    if (!pid) throw new Error('Project_ID is required to export Team Workload.');
    moduleName = 'Team_Workload'; auditCtx = assertPermission_('Team_Workload', 'export', pid);
    rows = readExportRows(resolvePhase12TabName_('workload')).filter(r => String(r.Assigned_Project_ID || '').trim() === pid);
    assertUniqueWorkloadAssignmentIds_(rows, 'Team Workload CSV export');
    filename = 'team_workload_' + pid + '.csv'; auditModule = 'Team_Workload'; auditRecordId = pid; auditDescription = 'Exported team workload CSV';
  } else if (key === 'procurement') {
    if (!pid) throw new Error('Project_ID is required to export Procurement.');
    moduleName = 'Procurement'; auditCtx = resolvePhase10PermCtx_('export', pid, ['Procurement_Logistics', 'Procurement', 'Procurement & Logistics']);
    rows = readExportRows(resolvePhase12TabName_('procurement')).filter(r => String(r.Project_ID || '').trim() === pid);
    assertUniqueProcurementIdsForRollup_(rows, 'Procurement CSV export');
    filename = 'procurement_' + pid + '.csv'; auditModule = 'Procurement'; auditRecordId = pid; auditDescription = 'Exported procurement CSV';
  } else if (key === 'financials') {
    if (!pid) throw new Error('Project_ID is required to export Financials.');
    moduleName = 'Financials'; auditCtx = resolvePhase10PermCtx_('export', pid, ['Financial_Monitoring', 'Financials', 'Financial Monitoring']);
    rows = readExportRows(resolvePhase12TabName_('financials')).filter(r => String(r.Project_ID || '').trim() === pid);
    assertUniqueFinancialIdsForRollup_(rows, 'Financial CSV export');
    filename = 'financials_' + pid + '.csv'; auditModule = 'Financials'; auditRecordId = pid; auditDescription = 'Exported financials CSV';
  } else if (['schedule', 'progress', 'weekly_reports', 'quality', 'evm'].indexOf(key) !== -1) {
    if (!pid) throw new Error('Project_ID is required to export ' + key + '.');
    const exportConfig = {
      schedule: {
        module: 'WBS_Schedule', tabs: [
          ['MAIN_WBS', 'Main_WBS'], ['ACTIVITIES', 'Activity'],
          ['SUB_ACTIVITIES', 'Sub_Activity'], ['TASKS', 'Task'],
          ['DEPENDENCIES', 'Dependency'], ['BASELINES', 'Schedule_Baseline'],
          ['PROJECT_CALENDAR_ASSIGNMENTS', 'Project_Calendar_Assignment'],
          ['MILESTONES', 'Milestone'], ['DELIVERABLES', 'Deliverable']
        ]
      },
      progress: { module: 'Progress', tabs: [['PROGRESS_UPDATES', 'Progress_Log']] },
      weekly_reports: { module: 'Weekly_Reports', tabs: [['WEEKLY_REPORTS', 'Weekly_Report']] },
      quality: { module: 'Quality_Management', tabs: [
        ['QUALITY_INSPECTIONS', 'Quality_Inspection'], ['QUALITY_NCR', 'Quality_NCR'],
        ['QUALITY_ACTIONS', 'Quality_Action'], ['QUALITY_ACCEPTANCE', 'Quality_Acceptance']
      ] },
      evm: { module: 'Financials', tabs: [
        ['EVM_COST_BASELINES', 'EVM_Cost_Baseline'], ['EVM_EARNED_VALUE_EVIDENCE', 'EVM_Earned_Value_Evidence'],
        ['EVM_ACTUAL_COSTS', 'EVM_Actual_Cost'], ['EVM_PERIOD_CONTROLS', 'EVM_Period_Control'],
        ['EVM_PERIOD_SNAPSHOTS', 'EVM_Period_Snapshot']
      ] }
    };
    const config = exportConfig[key];
    moduleName = config.module;
    auditCtx = assertPermission_(config.module, 'export', pid);
    const spreadsheet = getMasterSpreadsheet_();
    config.tabs.forEach(entry => {
      const tabName = DB_CONFIG.TABS[entry[0]];
      if (!tabName) { missingTabs.push(entry[0]); return; }
      if (!spreadsheet.getSheetByName(tabName)) { missingTabs.push(tabName); return; }
      readExportRows(tabName, spreadsheet).filter(row => String(row.Project_ID || '').trim() === pid)
        .forEach(row => rows.push(Object.assign({}, row, { Export_Record_Type: entry[1] })));
    });
    filename = key + '_' + pid + '.csv'; auditModule = config.module;
    auditRecordId = pid; auditDescription = 'Exported scoped ' + key + ' CSV';
  } else {
    moduleName = 'Projects'; auditCtx = assertPermission_('Projects', 'view', pid || null);
    const perms = auditCtx.permissions['Projects'] || {};
    if (!isPhase12AdminCtx_(auditCtx) && perms.export === false) throw new Error('Permission Denied: Export is not enabled for Portfolio Projects.');
    const allProjs = readExportRows(resolvePhase12TabName_('projects'));
    rows = allProjs.filter(r => { const pKey = String(r.Project_ID || '').trim(); if (!pKey) return false; return auditCtx.isGlobalViewer === true || auditCtx.assignedProjectIds.includes(pKey); });
    assertUniqueProjectIdsForRollup_(rows, 'Portfolio CSV export');
    filename = 'portfolio_projects_summary.csv'; auditModule = 'Projects'; auditRecordId = pid || 'PORTFOLIO'; auditDescription = 'Exported portfolio projects CSV';
  }
  const csvText = convertRecordsToCsv_(rows);
  if (auditCtx) writeAuditLog_(auditCtx, 'EXPORT_CSV', auditModule, auditRecordId, null, { count: rows.length }, auditDescription);
  return { success: true, dataset: key, module: moduleName, rowCount: rows.length, filename: filename, csvContent: csvText, missingTabs: missingTabs };
}
function convertRecordsToCsv_(rows) {
  if (!rows || !rows.length) {
    return 'No_Records\n';
  }
  const headers = [];
  const seen = {};
  rows.forEach(r => {
    Object.keys(r || {}).forEach(k => {
      if (!seen[k]) {
        seen[k] = true;
        headers.push(k);
      }
    });
  });

  const escapeCell = val => {
    if (val === null || val === undefined) return '';
    let str = String(val);
    // Spreadsheet formula injection defense for values beginning with =, +, -, or @.
    if (typeof val === 'string' && /^[\s\u0000-\u001F]*[=+\-@]/.test(str)) str = "'" + str;
    if (/[",\n\r]/.test(str)) return '"' + str.replace(/"/g, '""') + '"';
    return str;
  };

  const lines = [headers.map(escapeCell).join(',')];
  rows.forEach(r => {
    lines.push(headers.map(h => escapeCell(r[h])).join(','));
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
  if (kind === 'financials') return tabs.FINANCIAL || 'Financial_Monitoring';
  if (kind === 'procurement') return tabs.PROCUREMENT || tabs.PROCUREMENT_LOGISTICS || 'Procurement_Logistics';
  return kind;
}

function safePhase14Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

/**
 * Evaluates resource allocation caps, budget burn/overrun thresholds, and open
 * procurement items across accessible projects (optionally focused on activeProjectId).
 */
function apiGetAlertThresholdsData(activeProjectId, options) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const opts = options || {};
  const maxAllocPct = Math.max(1, Number(opts.maxAllocPct) || 100);
  const budgetWarnPct = Math.max(1, Number(opts.budgetWarnPct) || 85);

  const ctx = assertPermission_('Projects', 'view', pid || null);

  const projectsAll = safePhase14Rows_(resolvePhase14TabName_('projects'));
  const projectMap = {};
  const visibleIds = new Set();
  const visibleProjects = projectsAll.filter(function (project) {
    const projectId = String(project.Project_ID || '').trim();
    return projectId && (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(projectId));
  });
  assertUniqueProjectIdsForRollup_(visibleProjects, 'PMO threshold digest');

  visibleProjects.forEach(p => {
    const pKey = String(p.Project_ID || '').trim();
    projectMap[pKey] = p.Project_Name || pKey;
    visibleIds.add(pKey);
  });

  const canViewWorkload = ctx.isAdmin === true || Boolean(ctx.permissions['Team_Workload'] && ctx.permissions['Team_Workload'].view === true);
  const canViewFinancial = ctx.isAdmin === true || Boolean(ctx.permissions['Financial_Monitoring'] && ctx.permissions['Financial_Monitoring'].view === true);
  const canViewProcurement = ctx.isAdmin === true || Boolean(ctx.permissions['Procurement_Logistics'] && ctx.permissions['Procurement_Logistics'].view === true);
  const workloadRows = canViewWorkload
    ? safePhase14Rows_(resolvePhase14TabName_('workload')).filter(w => visibleIds.has(String(w.Assigned_Project_ID || '').trim()))
    : [];
  const financialRows = canViewFinancial
    ? safePhase14Rows_(resolvePhase14TabName_('financials')).filter(f => visibleIds.has(String(f.Project_ID || '').trim()))
    : [];
  if (canViewFinancial) assertUniqueFinancialIdsForRollup_(financialRows, 'PMO threshold digest');
  const procurementRows = canViewProcurement
    ? safePhase14Rows_(resolvePhase14TabName_('procurement')).filter(pr => visibleIds.has(String(pr.Project_ID || '').trim()))
    : [];
  let unavailableFinancialRows = 0;
  let unavailableWorkloadRows = 0;
  const financialProjectIds = new Set(financialRows.map(row => String(row.Project_ID || '').trim()).filter(Boolean));
  const projectsWithoutFinancialRows = Array.from(visibleIds).filter(projectId => !financialProjectIds.has(projectId));
  const workloadHasRecords = workloadRows.length > 0;
  let workloadCoverageComplete = canViewWorkload;

  const alerts = [];

  // 1. Deduplicated resource over-allocation check
  const empMap = {};
  workloadRows.forEach(w => {
    const isActive = isActiveTeamWorkloadAssignment_(w);
    if (!isActive) return;

    const empId = String(w.Employee_ID || '').trim();
    const empName = String(w.Employee_Name || '').trim();
    const key = (empId || empName).toLowerCase();
    const pct = nullableNonNegativeNumber_(w.Workload_Allocation_Pct);
    const wPid = String(w.Assigned_Project_ID || '').trim();
    if (!key || pct === null) {
      workloadCoverageComplete = false;
      unavailableWorkloadRows += 1;
      return;
    }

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

  if (workloadCoverageComplete) {
    Object.keys(empMap).forEach(k => {
      const emp = empMap[k];
      if (emp.totalPct > maxAllocPct) {
        const projList = Array.from(emp.projects);
        const isFocus = pid && projList.includes(pid);
        alerts.push({
          severity: 'HIGH',
          category: 'Resource Capacity',
          projectId: projList.join(', '),
          isFocus: Boolean(isFocus),
          title: emp.name + ' at ' + emp.totalPct + '% active allocation (cap: ' + maxAllocPct + '%)',
          detail: 'Assigned across: ' + projList.map(id => id + (projectMap[id] ? ' (' + projectMap[id] + ')' : '')).join(', ')
        });
      }
    });
  }

  // 2. Financial overrun & high burn threshold check
  financialRows.forEach(f => {
    const fPid = String(f.Project_ID || '').trim();
    const budget = nullableNonNegativeNumber_(f.Budget_Amount);
    const actual = nullableNonNegativeNumber_(f.Actual_Spend);
    if (budget === null || actual === null) {
      unavailableFinancialRows += 1;
      return;
    }
    if (budget <= 0 && actual <= 0) return;

    const variance = Number((budget - actual).toFixed(2));
    const rawBurnPct = budget > 0 ? (actual / budget) * 100 : 999;
    if (!Number.isFinite(variance) || !Number.isFinite(rawBurnPct)) {
      unavailableFinancialRows += 1;
      return;
    }
    const burnPct = Number(rawBurnPct.toFixed(1));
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

  // 3. Open procurement / shipment items check
  procurementRows.forEach(pr => {
    const prPid = String(pr.Project_ID || '').trim();
    const st = String(pr.Delivery_Status || pr.Status || 'Pending').trim();
    const isClosed = ['delivered', 'received', 'completed', 'closed', 'cancelled'].includes(st.toLowerCase());
    if (!isClosed) {
      const desc = (pr.Procurement_ID ? pr.Procurement_ID + ': ' : '') + (pr.Item_Description || pr.PO_Or_Reference || 'Procurement Item');
      alerts.push({
        severity: 'LOW',
        category: 'Open Procurement',
        projectId: prPid,
        isFocus: Boolean(pid && prPid === pid),
        title: desc + ' [' + st + ']',
        detail: 'Project ' + prPid + (pr.Expected_Delivery_Date ? ' | ETA: ' + pr.Expected_Delivery_Date : '') + (pr.Vendor_Or_Carrier ? ' | Vendor: ' + pr.Vendor_Or_Carrier : '')
      });
    }
  });

  const financialCoverageComplete = canViewFinancial && visibleIds.size > 0 &&
    financialRows.length > 0 && projectsWithoutFinancialRows.length === 0 && unavailableFinancialRows === 0;
  const financialCoverageText = !canViewFinancial
    ? 'Financial coverage: restricted (Financial_Monitoring.view permission required).'
    : (!financialRows.length
      ? 'Financial coverage: no Financial_Monitoring records available.'
      : (!financialCoverageComplete
        ? 'Financial coverage: incomplete (' + projectsWithoutFinancialRows.length +
          ' accessible project(s) without Financial_Monitoring records; ' + unavailableFinancialRows +
          ' row(s) with missing, invalid, or out-of-range amounts).'
        : 'Financial coverage: complete for all accessible projects.'));
  const digestLines = [
    'PMO ALERTS & THRESHOLD DIGEST',
    '==============================',
    'Thresholds: Max Allocation ' + maxAllocPct + '% | Budget Burn Warning ' + budgetWarnPct + '%',
    canViewWorkload
      ? (!workloadHasRecords ? 'Workload coverage: no Team_Workload records available.' : 'Workload coverage: ' + (workloadCoverageComplete ? 'complete' : unavailableWorkloadRows + ' active row(s) unavailable due to missing, invalid, or out-of-range allocations.'))
      : 'Workload coverage: restricted (Team_Workload.view permission required).',
    financialCoverageText,
    canViewProcurement ? 'Procurement coverage: available.' : 'Procurement coverage: restricted (Procurement_Logistics.view permission required).',
    'Total Alerts: ' + alerts.length + ' (High: ' + alerts.filter(a => a.severity === 'HIGH').length +
      ', Medium: ' + alerts.filter(a => a.severity === 'MEDIUM').length +
      ', Open Procurement: ' + (canViewProcurement ? alerts.filter(a => a.severity === 'LOW').length : 'Not available') + ')',
    ''
  ];

  if (!alerts.length) {
    const incompleteSources = !canViewWorkload || !workloadHasRecords || !workloadCoverageComplete || !canViewFinancial || financialRows.length === 0 || unavailableFinancialRows > 0 || !financialCoverageComplete || !canViewProcurement;
    digestLines.push(incompleteSources
      ? 'No alert was produced for restricted or incomplete sources; review the data-coverage notes above.'
      : 'No threshold exceptions or open procurement items detected.');
  } else {
    alerts.forEach(a => {
      digestLines.push('[' + a.severity + '] [' + a.category + '] ' + a.title + ' — ' + a.detail);
    });
  }

  return {
    success: true,
    activeProjectId: pid,
    thresholds: { maxAllocPct: maxAllocPct, budgetWarnPct: budgetWarnPct },
    workloadData: {
      status: !canViewWorkload ? 'restricted' : (!workloadHasRecords ? 'no_records' : (workloadCoverageComplete ? 'available' : 'incomplete')),
      unavailableRows: canViewWorkload ? unavailableWorkloadRows : null
    },
    financialData: {
      status: !canViewFinancial ? 'restricted' : (!financialRows.length ? 'no_records' : (financialCoverageComplete ? 'available' : 'incomplete')),
      unavailableRows: canViewFinancial ? unavailableFinancialRows : null,
      projectsWithoutRecords: canViewFinancial ? projectsWithoutFinancialRows.length : null
    },
    procurementData: { status: canViewProcurement ? 'available' : 'restricted' },
    alerts: alerts,
    counts: {
      total: alerts.length,
      high: alerts.filter(a => a.severity === 'HIGH').length,
      medium: alerts.filter(a => a.severity === 'MEDIUM').length,
      openProcurement: canViewProcurement ? alerts.filter(a => a.severity === 'LOW').length : null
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
  if (kind === 'milestones') return tabs.MILESTONES || 'Milestones';
  if (kind === 'deliverables') return tabs.DELIVERABLES || 'Deliverables';
  if (kind === 'permits') return tabs.PERMITS || 'Permits';
  return kind;
}

function safePhase15Rows_(sheetName) {
  try {
    const ss = getMasterSpreadsheet_();
    if (!ss || !ss.getSheetByName(sheetName)) return [];
    return getTableRecords_(sheetName).map(r => {
      const copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

function parsePhase15Date_(val) {
  if (!val) return null;
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  const str = String(val).trim();
  if (!str) return null;
  const d = new Date(str);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isPhase15CompletedStatus_(statusVal) {
  const s = String(statusVal || '').trim().toLowerCase();
  return ['completed', 'complete', 'done', 'closed', 'approved', 'issued', 'delivered', 'resolved', 'cancelled'].includes(s);
}

/**
 * Scans Milestones, Deliverables, and Permits across accessible
 * projects for overdue and upcoming deadlines.
 */
function apiGetScheduleRiskData(activeProjectId, options) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const opts = options || {};
  const lookaheadDays = Math.max(1, Math.min(90, Number(opts.lookaheadDays) || 7));

  const ctx = assertPermission_('Projects', 'view', pid || null);
  const canViewModule = function (moduleName) {
    return ctx.isAdmin === true ||
      Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  };

  const projectsAll = safePhase15Rows_(resolvePhase15TabName_('projects'));
  const projectMap = {};
  const visibleIds = new Set();

  projectsAll.forEach(p => {
    const pKey = String(p.Project_ID || '').trim();
    if (!pKey) return;
    projectMap[pKey] = p.Project_Name || pKey;
    if (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(pKey)) {
      visibleIds.add(pKey);
    }
  });

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cutoff = new Date(today.getTime() + lookaheadDays * 86400000);

  const sources = [
    {
      kind: 'Milestones',
      label: 'Milestone',
      permission: 'Milestones',
      rows: canViewModule('Milestones') ? safePhase15Rows_(resolvePhase15TabName_('milestones')) : [],
      idField: 'Milestone_ID',
      titleField: 'Milestone_Name',
      dateFields: ['Target_Date', 'Due_Date', 'Planned_Date', 'Milestone_Date'],
      statusField: 'Status'
    },
    {
      kind: 'Deliverables',
      label: 'Deliverable',
      permission: 'Deliverables',
      rows: canViewModule('Deliverables') ? safePhase15Rows_(resolvePhase15TabName_('deliverables')) : [],
      idField: 'Deliverable_ID',
      titleField: 'Deliverable_Name',
      dateFields: ['Due_Date', 'Target_Date', 'Submission_Date', 'End_Date'],
      statusField: 'Status'
    },
    {
      kind: 'Permits',
      label: 'Permit',
      permission: 'Permits',
      rows: canViewModule('Permits') ? safePhase15Rows_(resolvePhase15TabName_('permits')) : [],
      idField: 'Permit_ID',
      titleField: 'Permit_Name',
      dateFields: ['Target_Date', 'Expiry_Date', 'Due_Date', 'Application_Deadline'],
      statusField: 'Status'
    }
  ];

  const items = [];
  const restrictedModules = sources.filter(src => src.permission && !canViewModule(src.permission)).map(src => src.kind);
  let dataUnavailableCount = 0;

  sources.forEach(src => {
    src.rows.forEach(r => {
      const rPid = String(r.Project_ID || '').trim();
      if (!rPid || !visibleIds.has(rPid)) return;

      const status = String(r[src.statusField] || r.Approval_Status || 'In Progress').trim();
      if (isPhase15CompletedStatus_(status)) return;

      let targetDate = null;
      let rawDateStr = '';
      for (let i = 0; i < src.dateFields.length; i++) {
        const df = src.dateFields[i];
        if (r[df]) {
          rawDateStr = String(r[df]).trim();
          targetDate = parsePhase15Date_(r[df]);
          if (targetDate) break;
        }
      }
      if (!targetDate) {
        dataUnavailableCount += 1;
        return;
      }

      const diffDays = Math.round((targetDate.getTime() - today.getTime()) / 86400000);
      let riskLevel = '';
      if (targetDate.getTime() < today.getTime()) {
        riskLevel = 'OVERDUE';
      } else if (targetDate.getTime() <= cutoff.getTime()) {
        riskLevel = 'DUE_SOON';
      } else {
        return;
      }

      const recId = String(r[src.idField] || '').trim();
      const recTitle = String(r[src.titleField] || r.Title || r.Description || src.label).trim();

      items.push({
        riskLevel: riskLevel,
        source: src.kind,
        label: src.label,
        projectId: rPid,
        projectName: projectMap[rPid] || rPid,
        isFocus: Boolean(pid && rPid === pid),
        recordId: recId,
        title: (recId ? recId + ': ' : '') + recTitle,
        dueDate: rawDateStr,
        daysDelta: diffDays,
        status: status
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
    restrictedModules.length ? 'Restricted modules not included: ' + restrictedModules.join(', ') : 'Module coverage: all permitted schedule modules included.',
    'Records with missing or invalid target dates: ' + dataUnavailableCount,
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
    restrictedModules: restrictedModules,
    counts: {
      total: items.length,
      overdue: overdueCount,
      dueSoon: dueSoonCount,
      dataUnavailable: dataUnavailableCount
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
  const opts = options || {};
  const maxAllocPct = Math.max(1, Number(opts.maxAllocPct) || 100);
  const budgetWarnPct = Math.max(1, Number(opts.budgetWarnPct) || 85);
  const lookaheadDays = Math.max(1, Math.min(90, Number(opts.lookaheadDays) || 7));

  const ctx = assertPermission_('Projects', 'view', pid || null);

  const execData = (typeof apiGetExecutiveDashboardData === 'function')
    ? apiGetExecutiveDashboardData(pid)
    : { summary: {}, projectRows: [] };

  const alertData = (typeof apiGetAlertThresholdsData === 'function')
    ? apiGetAlertThresholdsData(pid, { maxAllocPct: maxAllocPct, budgetWarnPct: budgetWarnPct })
    : { alerts: [], counts: { total: 0, high: 0, medium: 0, openProcurement: 0 } };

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
    '- Portfolio Currency: ' + (eSum.portfolioCurrency || 'Not available (mixed or missing project currencies)'),
    '- Budget / Actual / Variance: ' +
      (eSum.portfolioBudget == null || eSum.portfolioActual == null || eSum.portfolioVariance == null
        ? 'Not available (financial source data is missing, incomplete, or restricted)'
        : Number(eSum.portfolioBudget).toFixed(2) + ' / ' +
          Number(eSum.portfolioActual).toFixed(2) + ' / ' +
          Number(eSum.portfolioVariance).toFixed(2)),
    '- Over-Allocated Team Members (> ' + maxAllocPct + '%): ' + (eSum.overallocatedCount == null ? 'Not available' : eSum.overallocatedCount),
    '- Executive workload coverage: ' + ((execData.workloadData || {}).status || 'unknown'),
    '',
    '2. THRESHOLD & OPERATIONAL ALERTS (' + (aCounts.total || 0) + ')',
    '- High Severity: ' + (aCounts.high || 0) +
      ' | Budget Burn Warnings (>= ' + budgetWarnPct + '%): ' + (aCounts.medium || 0) +
      ' | Open Procurement: ' + (aCounts.openProcurement == null ? 'Not available' : aCounts.openProcurement),
    '- Workload coverage: ' + ((alertData.workloadData || {}).status || 'unknown') +
      ' | Financial coverage: ' + ((alertData.financialData || {}).status || 'unknown') +
      ' | Procurement coverage: ' + ((alertData.procurementData || {}).status || 'unknown'),
    '',
    '3. SCHEDULE & DEADLINE RISKS (Next ' + lookaheadDays + 'd: ' + (sCounts.total || 0) + ')',
    '- Overdue Items: ' + (sCounts.overdue || 0) + ' | Due Soon: ' + (sCounts.dueSoon || 0) +
      ' | Missing/Invalid Target Dates: ' + (sCounts.dataUnavailable || 0),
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
    digestText: lines.join('\n'),
    counts: {
      projects: eSum.visibleProjectsCount || 0,
      alerts: aCounts.total || 0,
      highAlerts: aCounts.high || 0,
      overdue: sCounts.overdue || 0,
      dueSoon: sCounts.dueSoon || 0,
      dataUnavailable: sCounts.dataUnavailable || 0,
      overallocated: eSum.overallocatedCount == null ? null : eSum.overallocatedCount,
      openProcurement: aCounts.openProcurement == null ? null : aCounts.openProcurement,
      workloadCoverage: (alertData.workloadData || {}).status || 'unknown',
      financialCoverage: (alertData.financialData || {}).status || 'unknown',
      procurementCoverage: (alertData.procurementData || {}).status || 'unknown'
    }
  };
}

/**
 * Sends the unified PMO digest via email to the specified recipient(s)
 * and logs a governance audit event.
 */
function apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId) {
  const pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  const ctx = assertPermission_('Projects', 'view', pid || null);
  const toList = String(recipientEmail || '').split(/[,;\\s]+/).map(s => s.trim()).filter(Boolean);
  if (!toList.length) throw new Error('Please enter at least one valid recipient email address.');
  const bodyText = String(digestBody || '').trim();
  if (!bodyText) throw new Error('Digest content is empty.');
  const subj = String(subjectLine || '').trim() || ('PMO Health & Escalation Digest' + (pid ? ' — ' + pid : ''));
  try {
    if (typeof MailApp !== 'undefined' && typeof MailApp.sendEmail === 'function') MailApp.sendEmail(toList.join(','), subj, bodyText);
    else if (typeof GmailApp !== 'undefined' && typeof GmailApp.sendEmail === 'function') GmailApp.sendEmail(toList.join(','), subj, bodyText);
    else throw new Error('Mail service is not available in this Apps Script environment.');
  } catch (err) { throw new Error('Unable to send email: ' + (err && err.message ? err.message : err)); }
  var auditWarning = '';
  if (typeof writeAuditLog_ === 'function') {
    try {
      writeAuditLog_(ctx, 'SEND_PMO_DIGEST', 'PMO_Digest', pid || 'PORTFOLIO', null,
        { recipients: toList, subject: subj }, 'Dispatched PMO health & escalation digest');
    } catch (auditError) {
      auditWarning = 'Email was sent successfully, but audit logging failed: ' + auditError.message;
      if (typeof Logger !== 'undefined' && Logger.log) Logger.log(auditWarning);
    }
  }
  return { success: true, recipients: toList, subject: subj, auditWarning: auditWarning };
}
function isPhase17Admin_(ctx) {
  if (!ctx) return false;
  if (ctx.isGlobalViewer === true) return true;
  var r = String(ctx.role || ctx.userRole || '').trim().toLowerCase();
  return r === 'administrator' || r === 'admin' || r === 'super admin';
}

function readPhase17Config_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(PHASE17_PROP_KEY_);
    if (!raw) {
      return {
        enabled: false,
        frequency: 'WEEKLY',
        hourOfDay: 8,
        recipients: '',
        projectId: ''
      };
    }
    var parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      frequency: parsed.frequency === 'DAILY' ? 'DAILY' : 'WEEKLY',
      hourOfDay: Math.max(0, Math.min(23, Number(parsed.hourOfDay) || 8)),
      recipients: String(parsed.recipients || ''),
      projectId: String(parsed.projectId || '')
    };
  } catch (e) {
    return {
      enabled: false,
      frequency: 'WEEKLY',
      hourOfDay: 8,
      recipients: '',
      projectId: ''
    };
  }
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
      if (ctx && ctx.isGlobalViewer === true) return true;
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
    if (k && (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var triggers = getSafeProjectTriggers_();
  var matching = triggers.filter(function(t) {
    return t.getHandlerFunction && t.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
  });

  var cfg = readPhase17Config_();

  return {
    success: true,
    isAdmin: isAdmin,
    config: isAdmin ? cfg : {
      enabled: cfg.enabled,
      frequency: cfg.frequency,
      hourOfDay: cfg.hourOfDay,
      recipients: '',
      projectId: cfg.projectId
    },
    activeTriggerCount: matching.length,
    history: getPhase17History_(ctx, visibleIds)
  };
}

/**
 * Creates, updates, or removes the time-driven trigger for scheduled PMO digests.
 */
function apiSaveDigestTriggerConfig(payload, activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  var p = payload || {};
  var enabled = Boolean(p.enabled);
  var frequency = p.frequency === 'DAILY' ? 'DAILY' : 'WEEKLY';
  var hourOfDay = Math.max(0, Math.min(23, Number(p.hourOfDay) || 8));
  var recipients = String(p.recipients || '').trim();
  var targetPid = String(p.projectId || '').trim();
  if (enabled && !recipients) throw new Error('Please enter at least one recipient email before enabling the scheduled trigger.');
  var nextCfg = { enabled: enabled, frequency: frequency, hourOfDay: hourOfDay, recipients: recipients, projectId: targetPid };
  var configLock = LockService.getScriptLock();
  var ownsConfigLock = !configLock.hasLock();
  if (ownsConfigLock) configLock.waitLock(10000);
  try {
    var ctx = assertPermission_('Projects', 'view', pid || null);
    if (!isPhase17Admin_(ctx)) throw new Error('Permission Denied: Only Administrators can configure scheduled digest triggers.');
    var properties = PropertiesService.getScriptProperties();
    var oldRaw = properties.getProperty(PHASE17_PROP_KEY_);
    var oldConfig = null;
    if (oldRaw) { try { oldConfig = JSON.parse(oldRaw); } catch (parseError) { oldConfig = null; } }
    var existingTriggers = ScriptApp.getProjectTriggers().filter(function(t) {
      return t.getHandlerFunction && t.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
    });
    var oldTriggerCount = existingTriggers.length;
    // Existing installable triggers cannot be reconstructed safely from the
    // Trigger objects alone. If their persisted schedule is absent or invalid,
    // refuse to replace them rather than deleting the only recoverable state.
    if (oldTriggerCount > 0) {
      var oldHour = oldConfig && oldConfig.hourOfDay;
      var oldScheduleIsValid = Boolean(oldConfig && oldConfig.enabled === true &&
        (oldConfig.frequency === 'DAILY' || oldConfig.frequency === 'WEEKLY') &&
        typeof oldHour === 'number' && Number.isInteger(oldHour) && oldHour >= 0 && oldHour <= 23);
      if (!oldScheduleIsValid) {
        throw new Error('Existing digest triggers are present but their saved schedule is missing or invalid. No trigger or property was changed; Administrator reconciliation is required.');
      }
    }
    var auditAction = enabled ? 'ENABLE_DIGEST_TRIGGER' : 'DISABLE_DIGEST_TRIGGER';
    // Capture a fresh audit before-image before the trigger transaction starts;
    // stale cached IDs could otherwise cause rollback to delete older history.
    invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === auditAction &&
        String(row.Module_Name || '') === 'PMO_Digest_Trigger' &&
        String(row.Record_ID || '') === String(targetPid || 'PORTFOLIO');
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    try {
      properties.setProperty(PHASE17_PROP_KEY_, JSON.stringify(nextCfg));
      existingTriggers.forEach(function(t) { ScriptApp.deleteTrigger(t); });
      if (enabled) {
        var builder = ScriptApp.newTrigger(PHASE17_TRIGGER_HANDLER_).timeBased();
        if (frequency === 'DAILY') builder.everyDays(1).atHour(hourOfDay);
        else builder.everyWeeks(1).onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(hourOfDay);
        builder.create();
      }
      writeAuditLog_(ctx, auditAction, 'PMO_Digest_Trigger', targetPid || 'PORTFOLIO', null,
        { enabled: enabled, frequency: frequency, hourOfDay: hourOfDay, recipients: recipients },
        enabled ? 'Configured automated PMO digest trigger' : 'Disabled automated PMO digest trigger');
      return apiGetDigestTriggerStatus(pid);
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('digest Script Property', function() {
        if (oldRaw === null || oldRaw === undefined) properties.deleteProperty(PHASE17_PROP_KEY_);
        else properties.setProperty(PHASE17_PROP_KEY_, oldRaw);
      });
      attempt('digest triggers', function() {
        ScriptApp.getProjectTriggers().filter(function(t) {
          return t.getHandlerFunction && t.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_;
        }).forEach(function(t) { ScriptApp.deleteTrigger(t); });
        if (oldConfig && oldConfig.enabled && oldTriggerCount > 0) {
          for (var i = 0; i < oldTriggerCount; i++) {
            var builder = ScriptApp.newTrigger(PHASE17_TRIGGER_HANDLER_).timeBased();
            if (oldConfig.frequency === 'DAILY') builder.everyDays(1).atHour(Number(oldConfig.hourOfDay) || 8);
            else builder.everyWeeks(1).onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(Number(oldConfig.hourOfDay) || 8);
            builder.create();
          }
        }
      });
      attempt('failed digest audit entry', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === 'PMO_Digest_Trigger' &&
            String(row.Record_ID || '') === String(targetPid || 'PORTFOLIO') &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Digest trigger configuration failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsConfigLock) configLock.releaseLock();
  }
}
function runScheduledPmoDigestTrigger(e) {
  // This public trigger handler is callable by Apps Script time-driven
  // triggers, but must not become an unauthenticated browser/API endpoint.
  var triggerUid = String(e && e.triggerUid || '');
  if (!triggerUid) throw new Error('This function can only be executed by its installed time-driven trigger.');
  var validTrigger = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction && trigger.getHandlerFunction() === PHASE17_TRIGGER_HANDLER_ &&
      trigger.getUniqueId && String(trigger.getUniqueId()) === triggerUid;
  });
  if (!validTrigger) throw new Error('Invalid or unrecognized scheduled trigger event.');
  return runScheduledPmoDigestTrigger_();
}

function runScheduledPmoDigestTrigger_() {
  var cfg = readPhase17Config_();
  if (!cfg.enabled || !cfg.recipients) return;

  var digestRes = (typeof apiBuildUnifiedPmoDigest === 'function')
    ? apiBuildUnifiedPmoDigest(cfg.projectId || '', {})
    : { digestText: 'Scheduled PMO Digest' };

  var toList = cfg.recipients
    .split(/[,;\s]+/)
    .map(function(s) { return s.trim(); })
    .filter(Boolean);

  if (!toList.length) return;

  var subj = 'Scheduled PMO Health Digest (' + cfg.frequency + ')' + (cfg.projectId ? ' — ' + cfg.projectId : '');

  if (typeof MailApp !== 'undefined' && typeof MailApp.sendEmail === 'function') {
    MailApp.sendEmail(toList.join(','), subj, digestRes.digestText || '');
  }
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
  'Updated_At'
];

function resolvePhase18TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.ESCALATIONS || tabs.EXCEPTION_ESCALATIONS || 'Escalations';
}

function ensurePhase18Sheet_() {
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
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
    }
    return sheet;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function readPhase18RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    var tabName = resolvePhase18TabName_();
    var sheet = ss.getSheetByName(tabName);
    if (!sheet || sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

/**
 * Returns logged escalations visible to the current user plus suggested live
 * exceptions from threshold alerts and overdue items.
 */
function apiGetEscalationsData(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var escalations = readPhase18RowsSafe_().filter(function(row) {
    var rPid = String(row.Project_ID || '').trim();
    if (!rPid) return ctx.isGlobalViewer === true;
    return visibleIds.has(rPid);
  }).reverse();

  // Build candidate exceptions from live alerts & schedule risk
  var candidates = [];
  if (typeof apiGetAlertThresholdsData === 'function') {
    var aRes = apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 });
    (aRes.alerts || []).forEach(function(a) {
      if (a.severity === 'HIGH' || a.severity === 'MEDIUM') {
        candidates.push({
          projectId: String(a.projectId || pid || '').split(',')[0].trim(),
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
        candidates.push({
          projectId: it.projectId,
          sourceType: 'SCHEDULE',
          severity: 'HIGH',
          title: it.title + ' (' + Math.abs(it.daysDelta) + 'd overdue)',
          notes: 'Source: ' + it.source + ' | Target Date: ' + it.dueDate + ' | Status: ' + it.status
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
  var p = payload || {};
  var targetPid = String(p.Project_ID || activeProjectId || '').trim();
  var title = String(p.Title || '').trim();
  if (!title) throw new Error('Escalation title is required.');
  var tabName = resolvePhase18TabName_();
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    assertPrivilegedManagementRole_(targetPid || null);
    var ctx = assertPermission_('Projects', 'edit', targetPid || null);
    var sheet = ensurePhase18Sheet_();
    var lastCol = sheet.getLastColumn();
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h).trim(); });
    var idIndex = headers.indexOf('Escalation_ID');
    if (idIndex < 0) throw new Error('Escalation_ID header is missing.');
    var lastRow = sheet.getLastRow();
    var rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];
    var requestedId = String(p.Escalation_ID || '').trim();
    var existing = null;
    var existingMatches = 0;
    rows.forEach(function(row) {
      if (requestedId && String(row[idIndex] || '').trim() === requestedId) {
        existingMatches++;
        existing = {};
        headers.forEach(function(h, col) { existing[h] = row[col]; });
      }
    });
    if (existingMatches > 1) throw new Error('Duplicate Escalation_ID rows detected; refusing ambiguous update.');
    var isUpdate = Boolean(existing);
    var previousRecord = existing ? Object.assign({}, existing) : null;
    if (existing && String(existing.Project_ID || '').trim() !== (targetPid || 'PORTFOLIO')) {
      throw new Error('Escalation does not belong to the target project; project ownership cannot be changed.');
    }
    var nowIso = new Date().toISOString();
    var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
    var escId = requestedId;
    if (!escId) {
      var existingIds = rows.map(function(row) { return String(row[idIndex] || '').trim(); });
      var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyyMMdd-HHmmss');
      do { escId = 'ESC-' + stamp + '-' + Math.floor(100 + Math.random() * 900); }
      while (existingIds.indexOf(escId) !== -1);
    }
    var record = {
      Escalation_ID: escId, Project_ID: targetPid || 'PORTFOLIO',
      Source_Type: String(p.Source_Type || 'MANUAL').trim().toUpperCase(),
      Severity: String(p.Severity || 'HIGH').trim().toUpperCase(), Title: title,
      Owner_Email: String(p.Owner_Email || actor).trim(), Status: String(p.Status || 'OPEN').trim().toUpperCase(),
      Notes: String(p.Notes || '').trim(), Created_By: existing ? (existing.Created_By || actor) : actor,
      Created_At: existing ? (existing.Created_At || nowIso) : nowIso, Updated_At: nowIso
    };
    var action = isUpdate ? 'UPDATE_ESCALATION' : 'CREATE_ESCALATION';
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === action &&
        String(row.Module_Name || '') === 'Escalations' &&
        String(row.Record_ID || '') === String(escId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    try {
      if (existing) updateRecordById_(tabName, 'Escalation_ID', escId, record);
      else insertRecordWithProvidedId_(tabName, 'Escalation_ID', escId, record);
      writeAuditLog_(ctx, action, 'Escalations', escId, previousRecord, record,
        (isUpdate ? 'Updated' : 'Created') + ' escalation ' + escId);
      // Include response construction in the transaction boundary so a readback
      // failure cannot be mistaken by callers for an uncommitted save.
      return apiGetEscalationsData(activeProjectId);
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, fn) { try { fn(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('escalation record', function() {
        if (isUpdate) updateRecordById_(tabName, 'Escalation_ID', escId, previousRecord);
        else deleteRecordsByIds_(tabName, 'Escalation_ID', [escId]);
      });
      attempt('failed escalation audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === action &&
            String(row.Module_Name || '') === 'Escalations' &&
            String(row.Record_ID || '') === String(escId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Escalation save failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}
// Canonical ordered headers for the Phase 19 PMO snapshot ledger.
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
  'Notes'
];

function resolvePhase19TabName_() {
  var tabs = (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) ? DB_CONFIG.TABS : {};
  return tabs.PMO_SNAPSHOTS || tabs.SNAPSHOTS || 'PMO_Snapshots';
}

function ensurePhase19Sheet_() {
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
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
    }
    return sheet;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}

function readPhase19RowsSafe_() {
  try {
    var ss = getMasterSpreadsheet_();
    var tabName = resolvePhase19TabName_();
    var sheet = ss.getSheetByName(tabName);
    if (!sheet || sheet.getLastRow() < 2) return [];
    return getTableRecords_(tabName).map(function(r) {
      var copy = Object.assign({}, r);
      delete copy._rowIndex;
      return copy;
    });
  } catch (e) {
    return [];
  }
}

function computePhase19CurrentMetrics_(pid) {
  var execData = (typeof apiGetExecutiveDashboardData === 'function')
    ? apiGetExecutiveDashboardData(pid)
    : { summary: {}, projectRows: [] };

  var alertData = (typeof apiGetAlertThresholdsData === 'function')
    ? apiGetAlertThresholdsData(pid, { maxAllocPct: 100, budgetWarnPct: 85 })
    : { alerts: [], counts: { high: 0 } };

  var schedData = (typeof apiGetScheduleRiskData === 'function')
    ? apiGetScheduleRiskData(pid, { lookaheadDays: 7 })
    : { items: [], counts: { overdue: 0 } };

  var escData = (typeof apiGetEscalationsData === 'function')
    ? apiGetEscalationsData(pid)
    : { escalations: [], counts: { open: 0 } };

  var budget = null;
  var committed = null;
  var actual = null;
  var variance = null;

  if (pid) {
    var match = (execData.projectRows || []).find(function(p) {
      return String(p.projectId || p.Project_ID || '').trim() === pid;
    });
    if (match) {
      budget = match.Budget_Amount == null ? null : Number(match.Budget_Amount);
      committed = match.Committed_Amount == null ? null : Number(match.Committed_Amount);
      actual = match.Actual_Spend == null ? null : Number(match.Actual_Spend);
      variance = match.Variance_Amount == null ? null : Number(match.Variance_Amount);
    }
  } else {
    var s = execData.summary || {};
    budget = s.portfolioBudget == null ? null : Number(s.portfolioBudget);
    committed = s.portfolioCommitted == null ? null : Number(s.portfolioCommitted);
    actual = s.portfolioActual == null ? null : Number(s.portfolioActual);
    variance = s.portfolioVariance == null ? null : Number(s.portfolioVariance);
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
    totalBudget: budget === null || !Number.isFinite(budget) ? null : Number(budget.toFixed(2)),
    totalCommitted: committed === null || !Number.isFinite(committed) ? null : Number(committed.toFixed(2)),
    totalActual: actual === null || !Number.isFinite(actual) ? null : Number(actual.toFixed(2)),
    budgetVariance: variance === null || !Number.isFinite(variance) ? null : Number(variance.toFixed(2)),
    openEscalations: openEscCount,
    overdueItems: overdueCount,
    highAlerts: highAlertsCount
  };
}

/**
 * Returns saved PMO snapshots visible to the current user along with current
 * baseline metrics for comparison.
 */
function apiGetSnapshotsAndTemplatesData(activeProjectId) {
  var pid = activeProjectId ? String(activeProjectId).trim() : '';
  assertPrivilegedManagementRole_(pid || null);
  var ctx = assertPermission_('Projects', 'view', pid || null);

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var visibleIds = new Set();
  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (k && (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(k))) {
      visibleIds.add(k);
    }
  });

  var rows = readPhase19RowsSafe_().filter(function(r) {
    var rPid = String(r.Project_ID || '').trim();
    if (!rPid || rPid === 'PORTFOLIO') return true;
    return visibleIds.has(rPid);
  }).reverse();

  var current = computePhase19CurrentMetrics_(pid);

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
  var p = payload || {};
  var targetPid = String(p.Project_ID || activeProjectId || '').trim();
  var snapshotLock = LockService.getScriptLock();
  var ownsSnapshotLock = !snapshotLock.hasLock();
  if (ownsSnapshotLock) snapshotLock.waitLock(30000);
  try {
    assertPrivilegedManagementRole_(targetPid || null);
    var ctx = assertPermission_('Projects', 'edit', targetPid || null);
    var sheet = ensurePhase19Sheet_();
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var metrics = computePhase19CurrentMetrics_(targetPid);
    var now = new Date();
    var tz = Session.getScriptTimeZone() || 'UTC';
    var actor = String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'system');
    var label = String(p.Label || '').trim() || ('Snapshot ' + Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm'));
    var record = {
      Snapshot_ID: '', Project_ID: targetPid || 'PORTFOLIO', Label: label,
      Captured_By: actor, Captured_At: now.toISOString(), Total_Budget: metrics.totalBudget,
      Total_Committed: metrics.totalCommitted, Total_Actual: metrics.totalActual,
      Budget_Variance: metrics.budgetVariance, Open_Escalations: metrics.openEscalations,
      Overdue_Items: metrics.overdueItems, High_Alerts: metrics.highAlerts, Notes: String(p.Notes || '').trim()
    };
    var idPrefix = 'SNP-' + Utilities.formatDate(now, tz, 'yyyyMMdd-HHmmss') + '-';
    var idColumn = headers.map(function(h) { return String(h).trim(); }).indexOf('Snapshot_ID') + 1;
    if (idColumn < 1) throw new Error('PMO snapshot sheet is missing Snapshot_ID header.');
    var existingIds = [];
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) existingIds = sheet.getRange(2, idColumn, lastRow - 1, 1).getValues().map(function(r) { return String(r[0] || '').trim(); });
    var snapshotId;
    do { snapshotId = idPrefix + Math.floor(100000 + Math.random() * 900000); } while (existingIds.indexOf(snapshotId) !== -1);
    record.Snapshot_ID = snapshotId;
    var action = 'CAPTURE_SNAPSHOT', moduleName = 'PMO_Snapshots', recordId = record.Project_ID;
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName && String(row.Record_ID || '') === recordId;
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    try {
      sheet.appendRow(headers.map(function(h) { var key = String(h).trim(); return record[key] !== undefined ? record[key] : ''; }));
      writeAuditLog_(ctx, action, moduleName, recordId, null, record,
        'Captured PMO snapshot ' + record.Snapshot_ID + ' (' + record.Label + ')');
      // Treat the response read as part of the transaction. If it fails after
      // persistence, compensate the snapshot and its audit rather than returning
      // an error while leaving a committed snapshot that a caller may duplicate.
      return apiGetSnapshotsAndTemplatesData(activeProjectId);
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, actionFn) { try { actionFn(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      attempt('snapshot row', function() { deleteRecordsByIds_(sheet.getName(), 'Snapshot_ID', [snapshotId]); });
      attempt('failed snapshot audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName &&
            String(row.Record_ID || '') === recordId && !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('PMO snapshot capture failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsSnapshotLock) snapshotLock.releaseLock();
  }
}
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
  var canViewModule = function(moduleName) {
    return ctx.isAdmin === true ||
      Boolean(ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true);
  };

  var allProjs = (typeof safePhase11Records_ === 'function')
    ? safePhase11Records_(resolvePhase11TabName_('projects'))
    : [];
  var projectMap = {};
  var visibleIds = new Set();

  allProjs.forEach(function(p) {
    var k = String(p.Project_ID || '').trim();
    if (!k) return;
    projectMap[k] = p.Project_Name || k;
    if (ctx.isGlobalViewer === true || ctx.assignedProjectIds.includes(k)) {
      visibleIds.add(k);
    }
  });

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var cutoff = new Date(today.getTime() + lookaheadDays * 86400000);

  var specs = [
    {
      module: 'Milestones',
      label: 'Milestone',
      permission: 'Milestones',
      rows: canViewModule('Milestones') ? safePhase15Rows_(resolvePhase15TabName_('milestones')) : [],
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
      permission: 'Deliverables',
      rows: canViewModule('Deliverables') ? safePhase15Rows_(resolvePhase15TabName_('deliverables')) : [],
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
      permission: 'Permits',
      rows: canViewModule('Permits') ? safePhase15Rows_(resolvePhase15TabName_('permits')) : [],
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
  var restrictedModules = specs.filter(function(sp) { return sp.permission && !canViewModule(sp.permission); }).map(function(sp) { return sp.module; });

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

      var pct = null;
      for (var m = 0; m < sp.progressFields.length; m++) {
        if (r[sp.progressFields[m]] !== undefined && r[sp.progressFields[m]] !== '') {
          pct = nullableProgressPercent_(r[sp.progressFields[m]]);
          break;
        }
      }
      var riskState = 'DATA_UNAVAILABLE';
      var daysDelta = null;
      if (done) {
        riskState = 'DONE';
      } else if (endD) {
        riskState = 'ON_TRACK';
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
    restrictedModules: restrictedModules,
    counts: {
      total: items.length,
      overdue: items.filter(function(x) { return x.riskState === 'OVERDUE'; }).length,
      dueSoon: items.filter(function(x) { return x.riskState === 'DUE_SOON'; }).length,
      done: items.filter(function(x) { return x.riskState === 'DONE'; }).length,
      dataUnavailable: items.filter(function(x) { return x.riskState === 'DATA_UNAVAILABLE'; }).length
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
  var spreadsheetName = '';
  var spreadsheetId = '';
  var existingSheetSet = new Set();

  if (ss) {
    spreadsheetName = ss.getName ? ss.getName() : 'Connected Spreadsheet';
    spreadsheetId = ss.getId ? ss.getId() : '';
    var sheets = ss.getSheets ? ss.getSheets() : [];
    sheets.forEach(function(sh) {
      if (sh && sh.getName) {
        existingSheetSet.add(String(sh.getName()).trim());
      }
    });
  }

  var requiredOrRecommendedTabs = [
    { key: 'Projects', label: 'Projects Register', critical: true },
    { key: 'Team_Workload', label: 'Team Workload', critical: true },
    { key: 'Procurement_Logistics', label: 'Procurement & Logistics', critical: false },
    { key: 'Financial_Monitoring', label: 'Financial Monitoring', critical: false },
    { key: 'Audit_Logs', label: 'Audit Trail Logs', critical: true },
    { key: 'Escalations', label: 'Exception Escalations (Phase 18)', critical: false },
    { key: 'PMO_Snapshots', label: 'Snapshot Archive (Phase 19)', critical: false }
  ];

  var tabChecks = requiredOrRecommendedTabs.map(function(item) {
    var resolved = item.key;
    if (typeof DB_CONFIG !== 'undefined' && DB_CONFIG.TABS) {
      if (item.key === 'Projects' && DB_CONFIG.TABS.PROJECTS) resolved = DB_CONFIG.TABS.PROJECTS;
      if (item.key === 'Team_Workload' && DB_CONFIG.TABS.TEAM_WORKLOAD) resolved = DB_CONFIG.TABS.TEAM_WORKLOAD;
      if (item.key === 'Procurement_Logistics' && (DB_CONFIG.TABS.PROCUREMENT || DB_CONFIG.TABS.PROCUREMENT_LOGISTICS)) {
        resolved = DB_CONFIG.TABS.PROCUREMENT || DB_CONFIG.TABS.PROCUREMENT_LOGISTICS;
      }
      if (item.key === 'Financial_Monitoring' && DB_CONFIG.TABS.FINANCIAL) {
        resolved = DB_CONFIG.TABS.FINANCIAL;
      }
      if (item.key === 'Audit_Logs' && DB_CONFIG.TABS.AUDIT_LOGS) resolved = DB_CONFIG.TABS.AUDIT_LOGS;
      if (item.key === 'Escalations' && (DB_CONFIG.TABS.ESCALATIONS || DB_CONFIG.TABS.EXCEPTION_ESCALATIONS)) {
        resolved = DB_CONFIG.TABS.ESCALATIONS || DB_CONFIG.TABS.EXCEPTION_ESCALATIONS;
      }
      if (item.key === 'PMO_Snapshots' && (DB_CONFIG.TABS.PMO_SNAPSHOTS || DB_CONFIG.TABS.SNAPSHOTS)) {
        resolved = DB_CONFIG.TABS.PMO_SNAPSHOTS || DB_CONFIG.TABS.SNAPSHOTS;
      }
    }

    var present = existingSheetSet.has(resolved);
    return {
      key: item.key,
      tabName: resolved,
      label: item.label,
      critical: item.critical,
      present: present
    };
  });

  var missingCritical = tabChecks.filter(function(t) {
    return t.critical && !t.present;
  }).length;

  var triggerCount = 0;
  try {
    triggerCount = ScriptApp.getProjectTriggers().length;
  } catch (e) {
    triggerCount = 0;
  }

  return {
    success: true,
    spreadsheetName: spreadsheetName,
    spreadsheetId: spreadsheetId,
    userEmail: String((ctx && (ctx.userEmail || ctx.email)) || getSafeActiveUserEmail_() || 'Unknown'),
    role: String((ctx && (ctx.role || ctx.userRole)) || 'Standard'),
    isGlobalViewer: Boolean(ctx && ctx.isGlobalViewer),
    assignedProjectsCount: (ctx && ctx.assignedProjectIds) ? ctx.assignedProjectIds.length : 0,
    totalSheetsInWorkbook: existingSheetSet.size,
    activeProjectTriggers: triggerCount,
    missingCriticalTabs: missingCritical,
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

function getSafeProjectTriggers_() {
  try {
    if (typeof ScriptApp !== 'undefined' && ScriptApp.getProjectTriggers) {
      return ScriptApp.getProjectTriggers() || [];
    }
  } catch (e) {
    Logger.log('getSafeProjectTriggers_ warning: ' + (e && e.message ? e.message : e));
  }
  return [];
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
  const lock = LockService.getScriptLock();
  const ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(10000);
  try {
    const ss = getMasterSpreadsheet_();
    let sh = ss.getSheetByName(CLIENT_DECKS_SHEET_);
    if (!sh) {
      sh = ss.insertSheet(CLIENT_DECKS_SHEET_);
      sh.getRange(1, 1, 1, CLIENT_DECKS_HEADERS_.length).setValues([CLIENT_DECKS_HEADERS_]);
      sh.setFrozenRows(1);
    } else if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, CLIENT_DECKS_HEADERS_.length).setValues([CLIENT_DECKS_HEADERS_]);
      sh.setFrozenRows(1);
    }
    return sh;
  } finally {
    if (ownsLock) lock.releaseLock();
  }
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
  assertPermission_('Projects', 'view', pid);
  ensureClientPresentationsSheet_();
  const mainWbs = readSheetObjectsSafe_('Main_WBS').filter(r => String(r.Project_ID) === pid);
  const permits = readSheetObjectsSafe_('Permits').filter(r => String(r.Project_ID) === pid);
  const milestones = readSheetObjectsSafe_('Milestones').filter(r => String(r.Project_ID) === pid);
  const deliverables = readSheetObjectsSafe_('Deliverables').filter(r => String(r.Project_ID) === pid);
  const risks = readSheetObjectsSafe_('Risks').filter(r => String(r.Project_ID) === pid);

  const decks = readSheetObjectsSafe_(CLIENT_DECKS_SHEET_)
    .filter(d => String(d.Project_ID) === pid && String(d.Status || 'PUBLISHED') !== 'ARCHIVED')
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
    mainWbs: mainWbs.map(m => ({
      id: m.Main_WBS_ID,
      name: m.Module_Name,
      status: m.Status || '',
      progress: nullableProgressPercent_(m.Actual_Progress)
    })),
    counts: {
      permits: permits.length,
      milestones: milestones.length,
      deliverables: deliverables.length,
      risks: risks.length
    },
    decks: decks
  };
}

/**
 * Gathers scoped project data, calls Gemini to structure slides, and stores a token snapshot.
 */
function apiGenerateClientPresentation(config) {
  const cfg = config || {};
  const pid = String(cfg.projectId || '').trim();
  if (!pid) throw new Error('Please select a project workspace first.');

  const focusScope = String(cfg.focusScope || 'OVERALL').toUpperCase();
  if (['OVERALL', 'WBS', 'PERMITTING', 'MILESTONES_DELIVERABLES', 'CUSTOM'].indexOf(focusScope) === -1) throw new Error('Unsupported presentation scope.');
  const selectedWbsIds = Array.isArray(cfg.wbsIds) ? cfg.wbsIds.map(String).slice(0, 200) : [];
  const allowedCustomModules = ['WBS', 'PERMITS', 'MILESTONES', 'DELIVERABLES', 'RISKS'];
  const customModules = Array.isArray(cfg.customModules) ? cfg.customModules.filter(m => allowedCustomModules.indexOf(String(m).toUpperCase()) !== -1) : [];
  const audienceTone = String(cfg.audienceTone || 'Executive Steering Committee');
  const customPrompt = String(cfg.customPrompt || '').trim();
  assertPrivilegedManagementRole_(pid);
  let ctx = assertPermission_('Projects', 'edit', pid);
  if (customPrompt.length > 4000 || String(cfg.deckTitle || '').length > 200) throw new Error('Presentation title or instructions exceed the allowed length.');

  const projects = readSheetObjectsSafe_('Projects');
  const project = projects.find(p => String(p.Project_ID) === pid);
  if (!project) throw new Error('Project not found: ' + pid);

  const mainWbs = readSheetObjectsSafe_('Main_WBS').filter(r => String(r.Project_ID) === pid);
  const activities = readSheetObjectsSafe_('Activities_Schedule').filter(r => String(r.Project_ID) === pid);
  const permits = readSheetObjectsSafe_('Permits').filter(r => String(r.Project_ID) === pid);
  const milestones = readSheetObjectsSafe_('Milestones').filter(r => String(r.Project_ID) === pid);
  const deliverables = readSheetObjectsSafe_('Deliverables').filter(r => String(r.Project_ID) === pid);
  const risks = readSheetObjectsSafe_('Risks').filter(r => String(r.Project_ID) === pid);
  const issues = readSheetObjectsSafe_('Issues').filter(r => String(r.Project_ID) === pid);

  const validWbsIds = new Set();
  mainWbs.forEach(r => validWbsIds.add(String(r.Main_WBS_ID || '')));
  if (selectedWbsIds.some(id => !validWbsIds.has(String(id)))) throw new Error('One or more selected WBS records do not belong to this project.');
  const matchesWbs = mainId => !selectedWbsIds.length || selectedWbsIds.includes(String(mainId || ''));

  const factPacket = {
    project: {
      id: project.Project_ID,
      name: project.Project_Name,
      client: project.Client,
      location: project.Project_Location,
      status: project.Project_Status,
      health: project.Project_Health,
      plannedProgressPct: nullableProgressPercent_(project.Overall_Planned_Progress),
      actualProgressPct: nullableProgressPercent_(project.Overall_Actual_Progress),
      contractStart: project.Contract_Start_Date || '',
      contractFinish: project.Contract_Completion_Date || '',
      forecastFinish: project.Forecast_Completion_Date || ''
    },
    focusScope: focusScope
  };

  if (focusScope === 'OVERALL') {
    factPacket.wbsSummary = mainWbs.map(m => ({
      id: m.Main_WBS_ID,
      name: m.Module_Name,
      weight: m.WBS_Weight,
      plannedPct: nullableProgressPercent_(m.Planned_Progress),
      actualPct: nullableProgressPercent_(m.Actual_Progress),
      status: m.Status,
      baselineFinish: m.Baseline_Finish_Date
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
    factPacket.selectedMainWbs = mainWbs.filter(m => matchesWbs(m.Main_WBS_ID, ''));
    factPacket.activities = activities.filter(a => matchesWbs(a.Main_WBS_ID)).slice(0, 30);
    factPacket.deliverables = deliverables.filter(d => matchesWbs(d.Main_WBS_ID));
    factPacket.milestones = milestones.filter(m => matchesWbs(m.Main_WBS_ID));
    factPacket.risks = risks.filter(r => matchesWbs(r.Related_Main_WBS_ID));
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
      factPacket.selectedMainWbs = mainWbs.filter(m => matchesWbs(m.Main_WBS_ID, ''));
        factPacket.activities = activities.filter(a => matchesWbs(a.Main_WBS_ID)).slice(0, 25);
    }
    if (customModules.includes('PERMITS')) factPacket.permits = permits;
    if (customModules.includes('MILESTONES')) factPacket.milestones = milestones;
    if (customModules.includes('DELIVERABLES')) factPacket.deliverables = deliverables;
    if (customModules.includes('RISKS')) {
      factPacket.risks = risks.filter(r => String(r.Current_Status) !== 'Closed');
      factPacket.issues = issues.filter(i => !['Resolved', 'Closed'].includes(String(i.Issue_Status)));
    }
  }

  ctx = assertPermission_('Projects', 'edit', pid);
  assertPrivilegedManagementRole_(pid);
  assertProjectAssignment_(ctx, pid);
  const aiDeck = generateAiSlideDeckWithGemini_(factPacket, audienceTone, customPrompt);
  const deckTitle = String(cfg.deckTitle || aiDeck.deckTitle || `${project.Project_Name} — Client Status Update`).trim();

  let deckId = '';
  const shareToken = Utilities.getUuid().replace(/-/g, '');
  const nowIso = new Date().toISOString();
  let actor = '';
  let priorAuditIds = null;
  let deckWriteAttempted = false;
  let auditAttempted = false;

  const fullDeckPayload = {
    deckId: deckId,
    deckTitle: deckTitle,
    subtitle: aiDeck.subtitle || `${project.Client || 'Client'} | ${focusScope} Briefing`,
    project: factPacket.project,
    focusScope: focusScope,
    audienceTone: audienceTone,
    generatedAt: nowIso,
    executiveSummary: aiDeck.executiveSummary || '',
    slides: aiDeck.slides || [],
    rawMetrics: factPacket
  };

  const deckLock = LockService.getScriptLock();
  const ownsDeckLock = !deckLock.hasLock();
  if (ownsDeckLock) deckLock.waitLock(10000);
  try {
    ctx = assertPermission_('Projects', 'edit', pid);
    assertPrivilegedManagementRole_(pid);
    assertProjectAssignment_(ctx, pid);
    actor = ctx.user.email;
    const sh = ensureClientPresentationsSheet_();
    const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
    const idIndex = headers.indexOf('Deck_ID');
    if (idIndex < 0) throw new Error('Client presentations sheet is missing Deck_ID header.');
    const lastRow = sh.getLastRow();
    const existingIds = lastRow > 1
      ? sh.getRange(2, idIndex + 1, lastRow - 1, 1).getValues().map(row => String(row[0] || '').trim())
      : [];
    const baseId = 'DECK-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
    deckId = baseId;
    let suffix = 0;
    while (existingIds.indexOf(deckId) !== -1) {
      suffix++;
      deckId = baseId + '-' + String(suffix).padStart(3, '0');
    }
    fullDeckPayload.deckId = deckId;
    priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === 'CREATE_CLIENT_PRESENTATION' &&
        String(row.Module_Name || '') === 'Client_Presentations' &&
        String(row.Record_ID || '') === String(deckId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    deckWriteAttempted = true;
    insertRecordWithProvidedId_(CLIENT_DECKS_SHEET_, 'Deck_ID', deckId, {
      Deck_ID: deckId,
      Project_ID: pid,
      Deck_Title: deckTitle,
      Focus_Scope: focusScope,
      Selected_WBS_JSON: JSON.stringify(selectedWbsIds),
      Audience_Tone: audienceTone,
      Custom_Prompt: customPrompt,
      Deck_JSON: JSON.stringify(fullDeckPayload),
      Share_Token: shareToken,
      Created_By: actor,
      Created_At: nowIso,
      Updated_At: nowIso,
      Status: 'PUBLISHED'
    });
    auditAttempted = true;
    writeAuditLog_(ctx, 'CREATE_CLIENT_PRESENTATION', 'Client_Presentations', deckId, null,
      { Deck_ID: deckId, Project_ID: pid, Deck_Title: deckTitle, Focus_Scope: focusScope, Share_Token: shareToken },
      'Generated client presentation deck');
  } catch (error) {
    const rollbackErrors = [];
    function attempt(label, fn) { try { fn(); } catch (rollbackError) { rollbackErrors.push(label + ': ' + String(rollbackError && rollbackError.message || rollbackError)); } }
    if (deckWriteAttempted && deckId) attempt('client presentation record', function() {
      deleteRecordsByIds_(CLIENT_DECKS_SHEET_, 'Deck_ID', [deckId]);
    });
    if (auditAttempted && priorAuditIds) attempt('failed client presentation audit', function() {
      invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
      const prior = {};
      priorAuditIds.forEach(function(id) { prior[id] = true; });
      const newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
        return String(row.Action || '') === 'CREATE_CLIENT_PRESENTATION' &&
          String(row.Module_Name || '') === 'Client_Presentations' &&
          String(row.Record_ID || '') === String(deckId) &&
          !prior[String(row.Audit_ID || '').trim()];
      }).map(function(row) { return row.Audit_ID; });
      deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
    });
    if (rollbackErrors.length) {
      throw new Error('Client presentation publication failed and automatic rollback was incomplete. Original error: ' +
        String(error && error.message || error) + '. Rollback errors: ' + rollbackErrors.join(' | '));
    }
    throw error;
  } finally {
    if (ownsDeckLock) deckLock.releaseLock();
  }

  return {
    success: true,
    deckId: deckId,
    shareToken: shareToken,
    shareUrl: buildClientDeckUrl_(shareToken),
    deck: fullDeckPayload
  };
}

function buildDeterministicClientSlideDeck_(factPacket, audienceTone, customPrompt) {
  const packet = factPacket || {};
  const project = packet.project || {};
  const scope = String(packet.focusScope || 'OVERALL');
  const formatPercent = function (value) {
    if (value === null || value === undefined || String(value).trim() === '') return 'Unavailable';
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= 100 ? number.toFixed(1) + '%' : 'Unavailable';
  };
  const firstValue = function (row, keys) {
    for (let i = 0; i < keys.length; i++) {
      const value = row && row[keys[i]];
      if (value !== null && value !== undefined && String(value).trim() !== '') return String(value).trim();
    }
    return '';
  };
  const rowLabel = function (row) {
    return firstValue(row, ['name', 'Module_Name', 'Activity_Name', 'Milestone_Name',
      'Deliverable_Name', 'Permit_Name', 'Risk_Title', 'Issue_Title', 'title', 'id', 'Activity_ID', 'Milestone_ID']);
  };
  const rowStatus = function (row) {
    return firstValue(row, ['status', 'Status', 'Permit_Status', 'Approval_Status', 'Current_Status', 'Issue_Status']);
  };
  const progressBullets = (packet.wbsSummary || packet.selectedMainWbs || packet.activities || [])
    .slice(0, 8).map(function (row) {
      const label = rowLabel(row) || 'Unlabelled work item';
      const actual = formatPercent(row.actualPct !== undefined ? row.actualPct : row.Actual_Progress);
      const planned = formatPercent(row.plannedPct !== undefined ? row.plannedPct : row.Planned_Progress);
      return label + ' — actual ' + actual + '; planned ' + planned;
    });
  const milestoneRows = (packet.milestones || []).slice(0, 8);
  const deliverableRows = (packet.deliverables || []).slice(0, 8);
  const milestoneBullets = milestoneRows.map(function (row) {
    return (rowLabel(row) || 'Milestone') + (rowStatus(row) ? ' — ' + rowStatus(row) : '') +
      (firstValue(row, ['Forecast_Date', 'Baseline_Date', 'Milestone_Date', 'Target_Date']) ?
        ' — ' + firstValue(row, ['Forecast_Date', 'Baseline_Date', 'Milestone_Date', 'Target_Date']) : '');
  });
  deliverableRows.forEach(function (row) {
    milestoneBullets.push((rowLabel(row) || 'Deliverable') + (rowStatus(row) ? ' — ' + rowStatus(row) : ''));
  });
  const risks = (packet.topRisks || packet.risks || []).slice(0, 6);
  const issues = (packet.openIssues || packet.issues || []).slice(0, 6);
  const riskBullets = risks.map(row => (rowLabel(row) || 'Risk') + (rowStatus(row) ? ' — ' + rowStatus(row) : ''));
  const issueBullets = issues.map(row => (rowLabel(row) || 'Issue') + (rowStatus(row) ? ' — ' + rowStatus(row) : ''));
  const hasRiskData = Object.prototype.hasOwnProperty.call(packet, 'topRisks') ||
    Object.prototype.hasOwnProperty.call(packet, 'risks') ||
    Object.prototype.hasOwnProperty.call(packet, 'openIssues') ||
    Object.prototype.hasOwnProperty.call(packet, 'issues');
  const overviewMetrics = [
    { label: 'Project status', value: String(project.status || 'Unavailable') },
    { label: 'Project health', value: String(project.health || 'Unavailable') },
    { label: 'Planned progress', value: formatPercent(project.plannedProgressPct) },
    { label: 'Actual progress', value: formatPercent(project.actualProgressPct) }
  ];
  const overviewBullets = [];
  if (project.client) overviewBullets.push('Client: ' + String(project.client));
  if (project.location) overviewBullets.push('Location: ' + String(project.location));
  if (project.contractStart || project.contractFinish) {
    overviewBullets.push('Contract period: ' + String(project.contractStart || 'Unavailable') +
      ' to ' + String(project.contractFinish || 'Unavailable'));
  }
  return {
    deckTitle: String(project.name || 'Project') + ' — Client Status Update',
    subtitle: [String(project.client || 'Project'), String(audienceTone || 'Executive Briefing'), scope, 'Deterministic local mode'].join(' | '),
    executiveSummary: 'This briefing summarizes the available project snapshot for ' +
      String(project.name || 'the selected project') +
      '. Missing or invalid progress values are shown as Unavailable; dates and statuses are not inferred.' +
      (String(customPrompt || '').trim() ? ' Custom AI instructions are not applied in deterministic local mode.' : ''),
    slides: [
      {
        slideNumber: 1, layout: 'kpi_summary', title: 'Project Snapshot',
        headlineTakeaway: 'Current project status and progress are shown using the available project records.',
        metrics: overviewMetrics, bullets: overviewBullets,
        speakerNotes: 'Use only the displayed values; unavailable values must not be estimated.'
      },
      {
        slideNumber: 2, layout: 'wbs_progress', title: 'Work Package Progress',
        headlineTakeaway: 'Work-package progress is presented from the selected scope records.',
        metrics: [], bullets: progressBullets.length ? progressBullets : ['No WBS or activity records were included in the selected scope.'],
        speakerNotes: 'Progress values are shown only when the source values are valid.'
      },
      {
        slideNumber: 3, layout: 'milestone_tracker', title: 'Milestones and Deliverables',
        headlineTakeaway: 'Milestone and deliverable records included in this snapshot are listed below.',
        metrics: [], bullets: milestoneBullets.length ? milestoneBullets : ['No milestone or deliverable records were included in the selected scope.'],
        speakerNotes: 'Dates and statuses are copied from the source records without inference.'
      },
      {
        slideNumber: 4, layout: 'risk_mitigation', title: 'Risks and Open Issues',
        headlineTakeaway: 'Risk and issue information is limited to records included in this snapshot.',
        metrics: [], bullets: riskBullets.concat(issueBullets).length
          ? riskBullets.concat(issueBullets)
          : [hasRiskData ? 'No open risks or issues were included in the current project snapshot.' : 'Risk and issue data was not included in the selected scope.'],
        speakerNotes: 'Confirm owners, responses and due dates in the source registers.'
      },
      {
        slideNumber: 5, layout: 'next_steps', title: 'Management Follow-Through',
        headlineTakeaway: 'Use the current registers and approved calendar to confirm the next actions.',
        metrics: [], bullets: [
          'Confirm accountable owners and due dates for any open items listed in the source registers.',
          'Review upcoming milestone dates against the project calendar assigned to the schedule, if configured.',
          'Resolve unavailable or incomplete source values before using them in external reporting.'
        ],
        speakerNotes: 'These are recommended review actions, not claims that work has already been completed.'
      }
    ]
  };
}

function generateAiSlideDeckWithGemini_(factPacket, audienceTone, customPrompt) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const externalAiEnabled = scriptProperties.getProperty('PMS_ENABLE_GEMINI_PRESENTATION_GENERATION') === 'true';
  const billableUsageAllowed = scriptProperties.getProperty('PMS_ALLOW_BILLABLE_GEMINI_USAGE') === 'true';
  if (!externalAiEnabled || !billableUsageAllowed) {
    return buildDeterministicClientSlideDeck_(factPacket, audienceTone, customPrompt);
  }
  const apiKey = String(scriptProperties.getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY in Apps Script Project Settings > Script Properties.');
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

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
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
  const body = JSON.parse(resp.getContentText() || '{}');
  if (code >= 300) {
    const msg = (body.error && body.error.message) ? body.error.message : ('HTTP ' + code);
    throw new Error('Gemini API error: ' + msg);
  }

  const rawText = (((body.candidates || [])[0] || {}).content || {}).parts?.[0]?.text || '{}';
  return JSON.parse(rawText);
}

/**
 * Retrieves a published client presentation snapshot by Share_Token.
 */
function apiGetPublishedClientDeckByToken(token) {
  const cleanToken = String(token || '').trim();
  if (!/^[a-f0-9]{32}$/i.test(cleanToken)) return { success: false, error: 'Invalid presentation token.' };

  const decks = readSheetObjectsSafe_(CLIENT_DECKS_SHEET_) || [];
  const tokenMatches = decks.filter(d =>
    String(d && d.Share_Token || '').trim().toLowerCase() === cleanToken.toLowerCase()
  );
  // A bearer token must resolve to exactly one row. Never select the first of
  // multiple matching records, including a published/archived collision.
  if (tokenMatches.length !== 1) {
    return { success: false, error: 'Presentation not found or link has been archived.' };
  }
  const found = tokenMatches[0];
  if (String(found.Status || 'PUBLISHED') !== 'PUBLISHED') {
    return { success: false, error: 'Presentation not found or link has been archived.' };
  }

  const storedDeck = JSON.parse(found.Deck_JSON || '{}');
  const publicSlides = Array.isArray(storedDeck.slides) ? storedDeck.slides.map(function (slide) {
    slide = slide && typeof slide === 'object' ? slide : {};
    return {
      slideNumber: slide.slideNumber,
      layout: slide.layout,
      title: slide.title,
      headlineTakeaway: slide.headlineTakeaway,
      metrics: Array.isArray(slide.metrics) ? slide.metrics.map(function (metric) {
        metric = metric && typeof metric === 'object' ? metric : {};
        return { label: metric.label, value: metric.value };
      }) : [],
      bullets: Array.isArray(slide.bullets) ? slide.bullets.map(function (bullet) { return String(bullet == null ? '' : bullet); }) : []
    };
  }) : [];

  // Public bearer links expose only presentation-ready content. Internal rawMetrics
  // and presenter-only speaker notes stay in the protected spreadsheet snapshot.
  return {
    success: true,
    deck: {
      deckTitle: storedDeck.deckTitle || found.Deck_Title || 'Client Project Update',
      subtitle: storedDeck.subtitle || '',
      focusScope: storedDeck.focusScope || found.Focus_Scope || '',
      generatedAt: storedDeck.generatedAt || found.Created_At || '',
      executiveSummary: storedDeck.executiveSummary || '',
      slides: publicSlides
    }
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
  const credentialRows = getTableRecords_(DB_CONFIG.TABS.AUTH_CREDENTIALS) || [];
  assertUniqueVisibleRowIds_(credentialRows, 'Credential_ID', 'User authentication credentials');
  assertUniqueVisibleRowIds_(credentialRows, 'User_ID', 'User authentication credentials');
  const passwordUserIds = new Set(credentialRows.filter(r => isTruthySheetFlag_(r.Is_Active) && String(r.Username || '').trim()).map(r => String(r.User_ID || '').trim()).filter(Boolean));
  const assignmentRows = getTableRecords_(DB_CONFIG.TABS.PROJECT_ASSIGNMENTS) || [];
  assertUniqueVisibleRowIds_(assignmentRows, 'Assignment_ID', 'User project assignments');
  const assignedByUser = {};
  assignmentRows.forEach(function (a) {
    const assignmentActive = isProjectAssignmentActive_(a);
    if (!assignmentActive || !a.Project_ID) return;
    const key = String(a.User_ID || '').trim();
    if (!key) return;
    if (!assignedByUser[key]) assignedByUser[key] = [];
    const pid = String(a.Project_ID).trim();
    if (assignedByUser[key].indexOf(pid) === -1) assignedByUser[key].push(pid);
  });
  const userRows = getTableRecords_(DB_CONFIG.TABS.USERS) || [];
  assertUniqueVisibleRowIds_(userRows, 'User_ID', 'User administration');
  assertUniqueNormalizedUserEmails_(userRows, 'User administration', passwordUserIds);
  const users = userRows.map(u => ({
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
  const isAdmin = roleUpper === 'ADMIN' || roleUpper === 'ADMINISTRATOR' || ctx.isAdmin === true;
  if (isAdmin || ctx.isGlobalViewer === true || options.allowAllAuthenticatedRead) {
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
  if (!ctx || !ctx.authenticated || ctx.isAdmin !== true) throw new Error('Database import/export is restricted to Administrators.');
  return ctx;
}

/**
 * Destructively resets operational project data while preserving identity,
 * authentication, permissions, system configuration, and audit history.
 * A complete spreadsheet copy is created before any row is cleared.
 */
/**
 * Restore a sheet's captured data values and formulas after a failed multi-tab import/reset.
 * The caller is expected to hold ScriptLock and to have a pre-operation backup.
 */
function restoreDatabaseSheetSnapshot_(snapshot) {
  var sheet = snapshot.sheet;
  try {
    var currentLast = sheet.getLastRow();
    var lastCol = snapshot.lastCol;
    var currentLastCol = typeof sheet.getLastColumn === 'function' ? sheet.getLastColumn() : lastCol;
    if (currentLast > 1) sheet.getRange(2, 1, currentLast - 1, lastCol).clearContent();
    var rowCount = snapshot.values.length;
    if (rowCount) {
      var requiredLast = rowCount + 1;
      if (requiredLast > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), requiredLast - sheet.getMaxRows());
      sheet.getRange(2, 1, rowCount, lastCol).setValues(snapshot.values);
      snapshot.formulas.forEach(function(row, rowIndex) {
        row.forEach(function(formula, colIndex) {
          if (formula) sheet.getRange(rowIndex + 2, colIndex + 1).setFormula(formula);
        });
      });
    }
    if (currentLastCol > lastCol) {
      throw new Error('Database sheet "' + snapshot.name + '" contains data beyond the captured snapshot columns; captured columns were restored, but additional columns were preserved for manual review.');
    }
  } finally {
    // A failed restore may still have partially changed a cacheable sheet.
    // Always attempt invalidation, even when a Sheets write or formula restore throws.
    if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(snapshot.name);
  }
}
function apiStartFreshDatabase(confirmationText) {
  if (String(confirmationText || '').trim() !== 'START FRESH') {
    throw new Error('Confirmation text must be exactly START FRESH. No data was changed.');
  }
  var resetTabs = [
    DB_CONFIG.TABS.PROJECT_ASSIGNMENTS, DB_CONFIG.TABS.PROJECTS, DB_CONFIG.TABS.MAIN_WBS,
    DB_CONFIG.TABS.ACTIVITIES, DB_CONFIG.TABS.DEPENDENCIES,
    DB_CONFIG.TABS.BASELINES, DB_CONFIG.TABS.PROGRESS_UPDATES, DB_CONFIG.TABS.MILESTONES,
    DB_CONFIG.TABS.DELIVERABLES, DB_CONFIG.TABS.PERMITS, DB_CONFIG.TABS.RISKS,
    DB_CONFIG.TABS.ISSUES, DB_CONFIG.TABS.REPOSITORY, DB_CONFIG.TABS.WEEKLY_REPORTS,
    DB_CONFIG.TABS.TEAM_WORKLOAD, DB_CONFIG.TABS.APPROVALS, DB_CONFIG.TABS.PROCUREMENT,
    DB_CONFIG.TABS.FINANCIAL
  ];
  // Phase 3 sheets are additive and may not exist in older databases. Clear
  // migrated project-scoped tables when present, without blocking legacy resets.
  var phase3ResetTabs = [
    DB_CONFIG.TABS.SUB_ACTIVITIES, DB_CONFIG.TABS.TASKS,
    DB_CONFIG.TABS.PROJECT_CALENDAR_ASSIGNMENTS, DB_CONFIG.TABS.CHANGE_REQUESTS,
    DB_CONFIG.TABS.CHANGE_APPROVALS, DB_CONFIG.TABS.UNIFIED_ACTIONS,
    DB_CONFIG.TABS.MEETINGS, DB_CONFIG.TABS.DOCUMENT_REGISTER, DB_CONFIG.TABS.QUALITY_INSPECTIONS,
    DB_CONFIG.TABS.QUALITY_NCR, DB_CONFIG.TABS.QUALITY_ACTIONS,
    DB_CONFIG.TABS.QUALITY_ACCEPTANCE, DB_CONFIG.TABS.EVM_COST_BASELINES,
    DB_CONFIG.TABS.EVM_EARNED_VALUE_EVIDENCE, DB_CONFIG.TABS.EVM_ACTUAL_COSTS,
    DB_CONFIG.TABS.EVM_PERIOD_SNAPSHOTS, DB_CONFIG.TABS.EVM_PERIOD_CONTROLS,
    DB_CONFIG.TABS.CHANGE_SET_JOURNAL,
    resolvePhase18TabName_(), resolvePhase19TabName_(), CLIENT_DECKS_SHEET_
  ];
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ctx = assertDatabaseTransferAdmin_();
    var ss = getMasterSpreadsheet_();
    var ledgerSnapshot = null;
    var ledgerSheet = ss.getSheetByName(DB_CONFIG.TABS.API_REQUEST_LEDGER);
    if (ledgerSheet) {
      var ledgerLastCol = ledgerSheet.getLastColumn();
      var ledgerHeaders = ledgerLastCol > 0
        ? ledgerSheet.getRange(1, 1, 1, ledgerLastCol).getValues()[0].map(function (value) { return String(value || '').trim(); })
        : [];
      var requiredLedgerHeaders = ['Request_ID','Scope_Key','Endpoint','Actor_ID','Project_ID','Idempotency_Key',
        'Payload_Fingerprint','Status','Response_JSON','Created_At','Updated_At','Expires_At','Failure_Message'];
      if (ledgerHeaders.length !== requiredLedgerHeaders.length ||
          requiredLedgerHeaders.some(function (header, index) { return ledgerHeaders[index] !== header; })) {
        throw new Error('API_Request_Ledger schema mismatch. No reset was applied.');
      }
      var ledgerLastRow = ledgerSheet.getLastRow();
      ledgerSnapshot = {
        name: DB_CONFIG.TABS.API_REQUEST_LEDGER, sheet: ledgerSheet, lastCol: ledgerLastCol,
        lastRow: ledgerLastRow,
        values: ledgerLastRow > 1 ? ledgerSheet.getRange(2, 1, ledgerLastRow - 1, ledgerLastCol).getValues() : [],
        formulas: ledgerLastRow > 1 ? ledgerSheet.getRange(2, 1, ledgerLastRow - 1, ledgerLastCol).getFormulas() : []
      };
    }
    var allResetTabs = resetTabs.concat(phase3ResetTabs.filter(function(name) {
      return Boolean(ss.getSheetByName(name));
    }));
    var plan = allResetTabs.map(function(name) {
      var sheet = ss.getSheetByName(name);
      if (!sheet) throw new Error('Required database tab is missing: ' + name + '. No reset was applied.');
      var lastCol = sheet.getLastColumn();
      if (lastCol < 1) throw new Error('Database tab has no header row: ' + name + '. No reset was applied.');
      var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
      if (!headers.some(function(h) { return String(h).trim() !== ''; })) throw new Error('Database tab has an empty header row: ' + name + '. No reset was applied.');
      var lastRow = sheet.getLastRow();
      var values = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];
      var formulas = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, lastCol).getFormulas() : [];
      return { name: name, sheet: sheet, lastRow: lastRow, lastCol: lastCol, values: values, formulas: formulas };
    });
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var action = 'DATABASE_START_FRESH', moduleName = 'Database', recordId = getMasterSpreadsheetId_();
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName && String(row.Record_ID || '') === String(recordId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    var backup = null, cleared = [], totalRows = 0, invalidatedIdempotencyRows = 0;
    try {
      backup = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_START_FRESH_BACKUP_' + stamp);
      plan.forEach(function(item) {
        var rowCount = Math.max(0, item.lastRow - 1);
        if (rowCount > 0) {
          var dataRange = item.sheet.getRange(2, 1, rowCount, item.lastCol);
          dataRange.clearContent();
          item.formulas.forEach(function(row, rowIndex) {
            row.forEach(function(formula, colIndex) {
              if (formula) item.sheet.getRange(rowIndex + 2, colIndex + 1).setFormula(formula);
            });
          });
          totalRows += rowCount;
        }
        cleared.push({ tab: item.name, rows: rowCount });
        if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(item.name);
      });
      if (ledgerSnapshot) {
        invalidatedIdempotencyRows = invalidateCompletedIdempotencyReplays_(
          'Completed response invalidated by START FRESH; submit a new intent after reset.', stamp);
      }
      writeAuditLog_(ctx, action, moduleName, recordId, null,
        { backupId: backup.getId(), clearedTabs: cleared, rowsCleared: totalRows },
        'Started fresh database: operational project records and project assignments cleared; user accounts, authentication, permissions, settings, and audit history preserved');
      return { success: true, backupName: backup.getName(), backupUrl: backup.getUrl(), clearedTabs: cleared, rowsCleared: totalRows,
        idempotencyReplayResponsesInvalidated: invalidatedIdempotencyRows,
        preserved: ['Users', 'Auth_Credentials', 'Auth_Sessions', 'Role_Permissions', 'System_Settings', 'Audit_Logs', DB_CONFIG.TABS.API_REQUEST_LEDGER] };
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, actionFn) { try { actionFn(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      plan.forEach(function(item) { attempt('restore ' + item.name, function() { restoreDatabaseSheetSnapshot_(item); }); });
      if (ledgerSnapshot) attempt('restore API request ledger', function() { restoreDatabaseSheetSnapshot_(ledgerSnapshot); });
      attempt('failed start-fresh audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName &&
            String(row.Record_ID || '') === String(recordId) && !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Start-fresh failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Backup retained if created. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally { lock.releaseLock(); }
}
function apiCreateDatabaseBackupCopy() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ctx = assertDatabaseTransferAdmin_();
    var source = DriveApp.getFileById(getMasterSpreadsheetId_());
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var backupName = 'PMO_DATABASE_BACKUP_' + stamp;
    var copy = null;
    var auditAction = 'DATABASE_EXPORT';
    var auditModule = 'Database';
    var auditRecordId = getMasterSpreadsheetId_();
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === auditAction &&
        String(row.Module_Name || '') === auditModule &&
        String(row.Record_ID || '') === String(auditRecordId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    try {
      copy = source.makeCopy(backupName);
      writeAuditLog_(ctx, auditAction, auditModule, auditRecordId, null,
        { backupId: copy.getId(), name: copy.getName() }, 'Created full Google Sheets database backup');
      return { success: true, id: copy.getId(), name: copy.getName(), url: copy.getUrl() };
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      if (copy) attempt('backup file', function() { copy.setTrashed(true); });
      attempt('failed backup audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === auditModule &&
            String(row.Record_ID || '') === String(auditRecordId) &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Database backup failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    lock.releaseLock();
  }
}
function apiCreateDatabaseTemplateCopy() {
  var lock = LockService.getScriptLock();
  var ownsLock = !lock.hasLock();
  if (ownsLock) lock.waitLock(30000);
  try {
    var ctx = assertDatabaseTransferAdmin_();
    var source = getMasterSpreadsheet_();
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    var template = null;
    var auditAction = 'DATABASE_TEMPLATE_EXPORT';
    var auditModule = 'Database';
    var priorAuditIds = null;
    var auditAttempted = false;
    try {
      template = SpreadsheetApp.create('PMO_DATABASE_TEMPLATE_' + stamp);
      var templateId = template.getId();
      priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
        return String(row.Action || '') === auditAction &&
          String(row.Module_Name || '') === auditModule &&
          String(row.Record_ID || '') === String(templateId);
      }).map(function(row) { return String(row.Audit_ID || '').trim(); });

      var first = template.getSheets()[0];
      var usedFirst = false;
      function copyHeaderSheet_(name, fallbackHeaders) {
        var sourceSheet = source.getSheetByName(name);
        var headers = sourceSheet
          ? sourceSheet.getRange(1, 1, 1, Math.max(1, sourceSheet.getLastColumn())).getValues()[0]
          : fallbackHeaders;
        if ((!headers || !headers.length || !headers.some(function (value) { return String(value || '').trim(); })) && fallbackHeaders) {
          headers = fallbackHeaders;
        }
        if (!headers || !headers.length || !headers.some(function (value) { return String(value || '').trim(); })) return;
        var target;
        if (!usedFirst) { target = first; target.setName(name); usedFirst = true; }
        else target = template.insertSheet(name);
        target.getRange(1, 1, 1, headers.length).setValues([headers]);
        target.setFrozenRows(1);
      }
      Object.keys(DB_CONFIG.TABS).forEach(function(key) {
        copyHeaderSheet_(DB_CONFIG.TABS[key], null);
      });
      [
        { name: 'Escalations', headers: PHASE18_HEADERS_ },
        { name: 'PMO_Snapshots', headers: PHASE19_HEADERS_ },
        { name: 'Client_Presentations', headers: CLIENT_DECKS_HEADERS_ }
      ].forEach(function(item) {
        copyHeaderSheet_(item.name, item.headers);
      });
      if (!usedFirst) first.setName('Template');

      auditAttempted = true;
      writeAuditLog_(ctx, auditAction, auditModule, templateId, null,
        { templateId: templateId, name: template.getName() }, 'Created header-only PMO database template');
      return { success: true, id: templateId, name: template.getName(), url: template.getUrl() };
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, action) { try { action(); } catch (rollbackError) { rollbackErrors.push(label + ': ' + rollbackError.message); } }
      if (template) attempt('database template file', function() {
        DriveApp.getFileById(template.getId()).setTrashed(true);
      });
      if (auditAttempted && priorAuditIds) attempt('failed template audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === auditAction &&
            String(row.Module_Name || '') === auditModule &&
            String(row.Record_ID || '') === String(template && template.getId() || '') &&
            !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Database template creation failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally {
    if (ownsLock) lock.releaseLock();
  }
}
function assertDatabaseImportCoverage_(sourceSpreadsheet, targetSpreadsheet) {
  const requiredTabs = Object.keys(DB_CONFIG.TABS).filter(function(key) {
    return key !== 'API_REQUEST_LEDGER';
  }).map(function(key) {
    return DB_CONFIG.TABS[key];
  }).concat([
    resolvePhase18TabName_(), resolvePhase19TabName_(), CLIENT_DECKS_SHEET_
  ]).filter(Boolean).filter(function(tabName, index, all) {
    return all.indexOf(tabName) === index;
  });
  const missingSource = [];
  const missingTarget = [];
  requiredTabs.forEach(function (tabName) {
    const sourceSheet = sourceSpreadsheet.getSheetByName(tabName);
    const targetSheet = targetSpreadsheet.getSheetByName(tabName);
    if (sourceSheet && !targetSheet && sourceSheet.getLastRow() > 1) {
      missingTarget.push(tabName);
    }
    if (!sourceSheet && targetSheet && targetSheet.getLastRow() > 1) {
      missingSource.push(tabName);
    }
  });
  if (missingSource.length || missingTarget.length) {
    const details = [];
    if (missingSource.length) details.push('source is missing populated database tabs: ' + missingSource.join(', '));
    if (missingTarget.length) details.push('target is missing populated database tabs: ' + missingTarget.join(', '));
    throw new Error('Database import would create an incomplete database dataset; ' + details.join('; ') +
      '. Align the database sheet schema on both spreadsheets before importing. No data was changed.');
  }
  return true;
}

function sanitizeImportedSheetRows_(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Imported sheet rows must be an array.');
  return rows.map(function(row) {
    if (!Array.isArray(row)) throw new TypeError('Each imported sheet row must be an array.');
    return row.map(function(value) {
      // Keep untrusted imported text literal when Sheets interprets values beginning
      // with formula/control characters. Typed numbers, booleans, dates and nulls remain unchanged.
      if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(value)) return "'" + value;
      return value;
    });
  });
}

function apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId) {
  var ctx;
  // Reject authenticated non-administrators before attempting to open an arbitrary Drive file.
  // Re-authorize again inside the mutation lock before reading/importing spreadsheet data.
  assertDatabaseTransferAdmin_();
  var sourceId = String(sourceSpreadsheetId || '').trim().match(/[-\w]{25,}/);
  if (!sourceId) throw new Error('Enter a valid Google Sheets URL or spreadsheet ID.');
  var source = SpreadsheetApp.openById(sourceId[0]);
  var target = getMasterSpreadsheet_();
  if (source.getId() === target.getId()) throw new Error('The source spreadsheet is already the live database.');
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    ctx = assertDatabaseTransferAdmin_();
    assertDatabaseImportCoverage_(source, target);
    // The script lock cannot lock an independently edited source spreadsheet.
    // Reject a mixed-version plan if the source changes while its tabs are read.
    var sourceFile = DriveApp.getFileById(source.getId());
    var sourceLastUpdatedBeforePlan = sourceFile.getLastUpdated().getTime();
    var ledgerSnapshot = null;
    var ledgerSheet = target.getSheetByName(DB_CONFIG.TABS.API_REQUEST_LEDGER);
    if (ledgerSheet) {
      var ledgerLastCol = ledgerSheet.getLastColumn();
      var ledgerHeaders = ledgerLastCol > 0
        ? ledgerSheet.getRange(1, 1, 1, ledgerLastCol).getValues()[0].map(function (value) { return String(value || '').trim(); })
        : [];
      var requiredLedgerHeaders = ['Request_ID','Scope_Key','Endpoint','Actor_ID','Project_ID','Idempotency_Key',
        'Payload_Fingerprint','Status','Response_JSON','Created_At','Updated_At','Expires_At','Failure_Message'];
      if (ledgerHeaders.length !== requiredLedgerHeaders.length ||
          requiredLedgerHeaders.some(function (header, index) { return ledgerHeaders[index] !== header; })) {
        throw new Error('Target API_Request_Ledger schema mismatch. No import was applied.');
      }
      var ledgerLastRow = ledgerSheet.getLastRow();
      ledgerSnapshot = {
        name: DB_CONFIG.TABS.API_REQUEST_LEDGER, sheet: ledgerSheet, lastCol: ledgerLastCol,
        lastRow: ledgerLastRow,
        values: ledgerLastRow > 1 ? ledgerSheet.getRange(2, 1, ledgerLastRow - 1, ledgerLastCol).getValues() : [],
        formulas: ledgerLastRow > 1 ? ledgerSheet.getRange(2, 1, ledgerLastRow - 1, ledgerLastCol).getFormulas() : []
      };
    }
    var plan = [];
    function addImportPlanForTab_(tabName) {
      var src = source.getSheetByName(tabName), dst = target.getSheetByName(tabName);
      if (!src || !dst) return;
      var srcCols = src.getLastColumn(), dstCols = dst.getLastColumn();
      if (!srcCols || !dstCols) throw new Error('Missing header row in tab: ' + tabName);
      var srcHeaders = src.getRange(1, 1, 1, srcCols).getDisplayValues()[0].map(String);
      var dstHeaders = dst.getRange(1, 1, 1, dstCols).getDisplayValues()[0].map(String);
      if (srcHeaders.length !== dstHeaders.length || srcHeaders.some(function(h, i) { return h !== dstHeaders[i]; })) {
        throw new Error('Header mismatch in tab "' + tabName + '". No import was applied.');
      }
      var srcLast = src.getLastRow();
      var rows = srcLast > 1 ? src.getRange(2, 1, srcLast - 1, srcCols).getValues() : [];
      rows = sanitizeImportedSheetRows_(rows);
      var dstLast = dst.getLastRow();
      var snapshotValues = dstLast > 1 ? dst.getRange(2, 1, dstLast - 1, dstCols).getValues() : [];
      var snapshotFormulas = dstLast > 1 ? dst.getRange(2, 1, dstLast - 1, dstCols).getFormulas() : [];
      plan.push({ tab: tabName, src: src, dst: dst, cols: srcCols, rows: rows,
        lastRow: dstLast, lastCol: dstCols, values: snapshotValues, formulas: snapshotFormulas });
    }
    Object.keys(DB_CONFIG.TABS).filter(function(key) {
      return key !== 'API_REQUEST_LEDGER';
    }).forEach(function(key) {
      addImportPlanForTab_(DB_CONFIG.TABS[key]);
    });
    [resolvePhase18TabName_(), resolvePhase19TabName_(), CLIENT_DECKS_SHEET_].forEach(function(tabName) {
      addImportPlanForTab_(tabName);
    });
    if (!plan.length) throw new Error('No matching database tabs were found in the source spreadsheet.');
    var sourceLastUpdatedAfterPlan = sourceFile.getLastUpdated().getTime();
    if (sourceLastUpdatedAfterPlan !== sourceLastUpdatedBeforePlan) {
      throw new Error('Source spreadsheet changed while the import plan was being captured. No target data was changed; retry using a stable source copy.');
    }
    var action = 'DATABASE_IMPORT', moduleName = 'Database', recordId = sourceId[0];
    var priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
      return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName && String(row.Record_ID || '') === String(recordId);
    }).map(function(row) { return String(row.Audit_ID || '').trim(); });
    var backup = null, updated = [], invalidatedIdempotencyRows = 0;
    try {
      backup = DriveApp.getFileById(getMasterSpreadsheetId_()).makeCopy('PMO_PRE_IMPORT_BACKUP_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss'));
      plan.forEach(function(item) {
        var dstLast = item.dst.getLastRow();
        if (dstLast > 1) item.dst.getRange(2, 1, dstLast - 1, item.cols).clearContent();
        if (item.rows.length) {
          var requiredLast = item.rows.length + 1;
          if (requiredLast > item.dst.getMaxRows()) item.dst.insertRowsAfter(item.dst.getMaxRows(), requiredLast - item.dst.getMaxRows());
          item.dst.getRange(2, 1, item.rows.length, item.cols).setValues(item.rows);
        }
        updated.push({ tab: item.tab, rows: item.rows.length });
        if (typeof invalidateTableCache_ === 'function') invalidateTableCache_(item.tab);
      });
      if (ledgerSnapshot) {
        invalidatedIdempotencyRows = invalidateCompletedIdempotencyReplays_(
          'Completed response invalidated by database import; submit a new intent against the imported data.', new Date().toISOString());
      }
      writeAuditLog_(ctx, action, moduleName, recordId, null, { tabs: updated, backupId: backup.getId(), idempotencyReplayResponsesInvalidated: invalidatedIdempotencyRows }, 'Imported matching tabs from Google Sheets source');
      return { success: true, updated: updated, backupUrl: backup.getUrl(), backupId: backup.getId(),
        idempotencyReplayResponsesInvalidated: invalidatedIdempotencyRows };
    } catch (error) {
      var rollbackErrors = [];
      function attempt(label, actionFn) { try { actionFn(); } catch (e) { rollbackErrors.push(label + ': ' + e.message); } }
      plan.forEach(function(item) { attempt('restore ' + item.tab, function() { restoreDatabaseSheetSnapshot_(item); }); });
      if (ledgerSnapshot) attempt('restore API request ledger', function() { restoreDatabaseSheetSnapshot_(ledgerSnapshot); });
      attempt('failed import audit', function() {
        invalidateTableCache_(DB_CONFIG.TABS.AUDIT_LOGS);
        var prior = {};
        priorAuditIds.forEach(function(id) { prior[id] = true; });
        var newIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS) || []).filter(function(row) {
          return String(row.Action || '') === action && String(row.Module_Name || '') === moduleName &&
            String(row.Record_ID || '') === String(recordId) && !prior[String(row.Audit_ID || '').trim()];
        }).map(function(row) { return row.Audit_ID; });
        deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID', newIds);
      });
      if (rollbackErrors.length) throw new Error('Database import failed and automatic rollback was incomplete. Original error: ' +
        error.message + '. Backup retained if created. Rollback errors: ' + rollbackErrors.join(' | '));
      throw error;
    }
  } finally { lock.releaseLock(); }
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
  // This endpoint produces downloadable report rows, so require Export rather than View.
  var reportCtx = assertPermission_(spec[0], 'export', pid);
  var canViewProject = Boolean(reportCtx.isAdmin ||
    (reportCtx.permissions && reportCtx.permissions['Projects'] && reportCtx.permissions['Projects'].view));
  var project = canViewProject
    ? findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid)
    : null;
  if (canViewProject && !project) throw new Error('Project not found.');
  var rows = getTableRecords_(spec[1]).filter(function(r) { return String(r[spec[2]] || '').trim() === pid; });
  if (spec[0] === 'Procurement_Logistics') {
    assertUniqueProcurementIdsForRollup_(rows, 'Project module report export');
  }
  if (spec[0] === 'Financial_Monitoring') {
    assertUniqueFinancialIdsForRollup_(rows, 'Project module report export');
  }
  if (spec[0] === 'Team_Workload') {
    assertUniqueWorkloadAssignmentIds_(rows, 'Project module report export');
  }
  if (key === 'Project Progress' && normalizeRoleName_(reportCtx.role) === 'Project Team Member') {
    rows = rows.filter(function(r) {
      var owner = String(r.Submitted_By_Email || '').trim().toLowerCase();
      var legacy = String(r.Submitted_By || '').toLowerCase().indexOf(String(reportCtx.email || '').toLowerCase()) !== -1;
      return owner ? owner === String(reportCtx.email || '').trim().toLowerCase() : legacy;
    });
  }
  rows = rows.map(function(r) { var o = {}; Object.keys(r).forEach(function(k) { if (k !== '_rowIndex') o[k] = r[k]; }); return o; });
  return { success: true, project: project ? { id: project.Project_ID, name: project.Project_Name } : { id: pid, name: '' }, module: key, generatedAt: Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HH:mm'), records: rows };
}

/* Phase 2 read-only project controls endpoints and calculation summaries. */

function buildAppsScriptCpmSummary_(activities, dependencies, projectId) {
  const rows = (activities || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === String(projectId) &&
      !isTruthySheetFlag_(row.Is_Archived);
  });
  if (!rows.length) return { available: false, reason: 'No active schedule activities are available' };
  const byId = {};
  const indegree = {};
  const successors = {};
  const predecessors = {};
  rows.forEach(function (row) {
    const id = String(row.Activity_ID || '').trim();
    const duration = Number(row.Baseline_Duration);
    if (!id || byId[id]) throw new Error('CPM unavailable: missing or duplicate Activity_ID');
    if (String(row.Baseline_Duration == null ? '' : row.Baseline_Duration).trim() === '' || !Number.isFinite(duration) || duration < 0 || !Number.isInteger(duration)) throw new Error('CPM unavailable: invalid Baseline_Duration for ' + id);
    byId[id] = { id: id, duration: duration, row: row };
    indegree[id] = 0;
    successors[id] = [];
    predecessors[id] = [];
  });
  const addLink = function (from, to, type, lagValue) {
    if (!byId[from] || !byId[to]) throw new Error('CPM unavailable: dependency references an activity outside this project schedule');
    const relationType = String(type || 'FS').trim().toUpperCase();
    if (['FS', 'SS', 'FF', 'SF'].indexOf(relationType) === -1) {
      throw new Error('CPM unavailable: dependency type must be FS, SS, FF, or SF');
    }
    const rawLag = lagValue == null || String(lagValue).trim() === '' ? 0 : Number(lagValue);
    if (!Number.isFinite(rawLag) || !Number.isInteger(rawLag)) {
      throw new Error('CPM unavailable: lag/lead must be a whole working-day value');
    }
    if (from === to || predecessors[to].some(function (item) { return item.id === from; })) {
      throw new Error('CPM unavailable: self or duplicate dependency');
    }
    const relation = { id: from, type: relationType, lag: rawLag };
    predecessors[to].push(relation);
    successors[from].push({ id: to, relation: relation });
    indegree[to] += 1;
  };
  const projectLinks = (dependencies || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === String(projectId);
  });
  // Once a successor has any normalized dependency record, that table is
  // authoritative for the successor. An inactive normalized link must not
  // be resurrected from the legacy Activity.Predecessor_ID field.
  const normalizedSuccessors = {};
  projectLinks.forEach(function (row) {
    const successorId = String(row.Successor_ID || '').trim();
    if (successorId) normalizedSuccessors[successorId] = true;
  });
  const activeLinks = projectLinks.filter(function (row) {
    return !['false', '0', 'no', 'inactive'].includes(String(row.Is_Active == null ? 'true' : row.Is_Active).trim().toLowerCase());
  });
  activeLinks.forEach(function (row) {
    addLink(String(row.Predecessor_ID || '').trim(), String(row.Successor_ID || '').trim(),
      row.Dependency_Type, row.Lag_Or_Lead_Days);
  });
  rows.forEach(function (row) {
    const id = String(row.Activity_ID).trim();
    const legacy = String(row.Predecessor_ID || '').trim();
    if (legacy && !normalizedSuccessors[id]) addLink(legacy, id, row.Dependency_Type, row.Lag_Or_Lead_Days);
  });
  const queue = Object.keys(byId).filter(function (id) { return indegree[id] === 0; }).sort();
  const order = [];
  while (queue.length) {
    const id = queue.shift();
    order.push(id);
    successors[id].forEach(function (edge) {
      indegree[edge.id] -= 1;
      if (indegree[edge.id] === 0) { queue.push(edge.id); queue.sort(); }
    });
  }
  if (order.length !== rows.length) throw new Error('CPM unavailable: dependency cycle detected');
  const es = {}, ef = {}, ls = {}, lf = {};
  order.forEach(function (id) {
    const activity = byId[id];
    es[id] = predecessors[id].reduce(function (max, relation) {
      const predecessor = byId[relation.id];
      const predecessorEvent = relation.type.charAt(0) === 'S' ? es[relation.id] : ef[relation.id];
      const successorEventOffset = relation.type.charAt(1) === 'S' ? 0 : activity.duration;
      return Math.max(max, predecessorEvent + relation.lag - successorEventOffset);
    }, 0);
    es[id] = Math.max(0, es[id]);
    ef[id] = es[id] + activity.duration;
  });
  const projectDuration = order.reduce(function (max, id) { return Math.max(max, ef[id]); }, 0);
  order.slice().reverse().forEach(function (id) {
    const activity = byId[id];
    ls[id] = successors[id].reduce(function (min, edge) {
      const relation = edge.relation;
      const successorLatestEvent = relation.type.charAt(1) === 'S' ? ls[edge.id] : lf[edge.id];
      const predecessorEventOffset = relation.type.charAt(0) === 'S' ? 0 : activity.duration;
      return Math.min(min, successorLatestEvent - relation.lag - predecessorEventOffset);
    }, projectDuration - activity.duration);
    lf[id] = ls[id] + activity.duration;
  });
  const critical = order.filter(function (id) { return Math.abs(ls[id] - es[id]) < 1e-9; });
  return {
    available: true,
    durationWorkingDays: projectDuration,
    activityCount: rows.length,
    criticalActivityCount: critical.length,
    criticalActivityIds: critical,
    activities: order.map(function (id) {
      return {
        activityId: id, earlyStart: es[id], earlyFinish: ef[id],
        lateStart: ls[id], lateFinish: lf[id], totalFloat: ls[id] - es[id],
        isCritical: critical.indexOf(id) !== -1
      };
    }),
    relationshipTypes: ['FS', 'SS', 'FF', 'SF'],
    lagLeadUnit: 'working-days',
    calendarNote: 'Durations and relationship lag/lead use working-day offsets; weekends, holidays, and resource calendars are not applied.'
  };
}

/**
 * Extend CPM from legacy Activity-only records to all active execution schedule nodes.
 * Node IDs remain their native Activity_ID, Sub_Activity_ID, or Task_ID values.
 */
function buildAppsScriptExecutionCpmSummary_(activities, subActivities, tasks, dependencies, projectId) {
  const nodes = [];
  const metadata = {};
  if (typeof assertExecutionChildOwnership_ === 'function') {
    const mainRows = getTableRecords_(DB_CONFIG.TABS.MAIN_WBS).filter(row =>
      String(row.Project_ID || '').trim() === String(projectId) && !isTruthySheetFlag_(row.Is_Archived));
    assertExecutionChildOwnership_(projectId, mainRows, activities || []);
  }
  (subActivities || []).forEach(row => {
    const ancestry = resolveExecutionParent_('ACTIVITY', row.Activity_ID, projectId);
    if (String(row.Main_WBS_ID || '').trim() !== ancestry.Main_WBS_ID) {
      throw new Error('CPM unavailable: Sub-Activity has inconsistent Activity/Main WBS ancestry.');
    }
  });
  const resolvedTaskParents = {};
  (tasks || []).forEach(row => {
    let type = String(row.Parent_Type || '').trim().toUpperCase();
    let id = String(row.Parent_ID || '').trim();
    if (!type) {
      type = row.Sub_Activity_ID ? 'SUB_ACTIVITY' : row.Activity_ID ? 'ACTIVITY' : 'MAIN_WBS';
      id = type === 'SUB_ACTIVITY' ? row.Sub_Activity_ID : type === 'ACTIVITY' ? row.Activity_ID : row.Main_WBS_ID;
    } else if (!id) {
      throw new Error('CPM unavailable: Task Parent_Type is set but Parent_ID is missing.');
    }
    const ancestry = resolveExecutionParent_(type, id, projectId);
    if (String(row.Main_WBS_ID || '').trim() !== ancestry.Main_WBS_ID ||
        String(row.Activity_ID || '').trim() !== ancestry.Activity_ID ||
        String(row.Sub_Activity_ID || '').trim() !== ancestry.Sub_Activity_ID) {
      throw new Error('CPM unavailable: Task has inconsistent immediate parent ancestry.');
    }
    resolvedTaskParents[String(row.Task_ID || '').trim()] = { type: type, id: id };
  });
  function addNode(row, type, idField, nameField, parentType, parentId) {
    const id = String(row && row[idField] || '').trim();
    if (!id) throw new Error('CPM unavailable: ' + type + ' is missing its ID.');
    let duration = row.Baseline_Duration;
    if ((duration == null || String(duration).trim() === '') &&
        String(row.Baseline_Start_Date || '').trim() && String(row.Baseline_Finish_Date || '').trim()) {
      duration = calculateDurationDays_(row.Baseline_Start_Date, row.Baseline_Finish_Date, false);
    }
    const node = Object.assign({}, row, {
      Activity_ID: id,
      Baseline_Duration: duration,
      Node_Type: type,
      Node_Name: String(row[nameField] || id),
      Node_Parent_Type: parentType || '',
      Node_Parent_ID: parentId || ''
    });
    nodes.push(node);
    metadata[id] = {
      nodeType: type, nodeName: node.Node_Name,
      parentType: node.Node_Parent_Type, parentId: node.Node_Parent_ID
    };
  }
  (activities || []).forEach(row => addNode(row, 'ACTIVITY', 'Activity_ID', 'Activity_Name', 'MAIN_WBS', row.Main_WBS_ID));
  (subActivities || []).forEach(row => addNode(row, 'SUB_ACTIVITY', 'Sub_Activity_ID', 'Sub_Activity_Name', 'ACTIVITY', row.Activity_ID));
  (tasks || []).forEach(row => {
    const parent = resolvedTaskParents[String(row.Task_ID || '').trim()] || {};
    addNode(row, 'TASK', 'Task_ID', 'Task_Name', parent.type || '', parent.id || '');
  });
  const summary = buildAppsScriptCpmSummary_(nodes, dependencies, projectId);
  if (!summary || summary.available !== true) return summary;
  summary.activities = summary.activities.map(row => Object.assign({}, row, metadata[row.activityId] || {}));
  summary.nodes = summary.activities;
  summary.criticalNodeIds = summary.criticalActivityIds.slice();
  summary.nodeCount = nodes.length;
  summary.countsByNodeType = {
    ACTIVITY: (activities || []).length,
    SUB_ACTIVITY: (subActivities || []).length,
    TASK: (tasks || []).length
  };
  return summary;
}

/**
 * Compare the active schedule against the latest stored baseline snapshot.
 * This is diagnostic only; it does not approve, revise, or write a baseline.
 */

function buildAppsScriptBaselineSummary_(activities, baselines, projectId, subActivities, tasks) {
  const candidates = (baselines || []).filter(function (row) {
    return String(row.Project_ID || '').trim() === String(projectId);
  }).sort(function (a, b) {
    const revision = Number(b.Revision_Number || 0) - Number(a.Revision_Number || 0);
    if (revision) return revision;
    return String(b.Approved_Date || '').localeCompare(String(a.Approved_Date || ''));
  });
  if (!candidates.length) return { available: false, reason: 'No baseline snapshot is recorded' };
  const latest = candidates[0];
  if (!latest.Snapshot_JSON) return { available: false, reason: 'Latest baseline has no Snapshot_JSON' };
  let snapshot;
  try { snapshot = JSON.parse(latest.Snapshot_JSON); }
  catch (error) { return { available: false, reason: 'Latest baseline Snapshot_JSON is invalid' }; }
  if (!snapshot || !Array.isArray(snapshot.activities)) {
    return { available: false, reason: 'Latest baseline snapshot has no activities array' };
  }

  function summarizeNodeType(snapshotRows, currentRows, idField, label) {
    const saved = {};
    const sourceRows = Array.isArray(snapshotRows) ? snapshotRows : [];
    for (let i = 0; i < sourceRows.length; i += 1) {
      const row = sourceRows[i] || {};
      const id = String(row[idField] || '').trim();
      if (!id) return { available: false, reason: 'Latest baseline snapshot contains a ' + label + ' without ' + idField };
      if (saved[id]) return { available: false, reason: 'Latest baseline snapshot contains duplicate ' + idField + ' values' };
      saved[id] = row;
    }
    const active = (currentRows || []).filter(function (row) {
      return String(row.Project_ID || '').trim() === String(projectId) &&
        !isTruthySheetFlag_(row.Is_Archived);
    });
    const activeIds = {};
    let matched = 0, missing = 0, changedStart = 0, changedFinish = 0, changed = 0;
    active.forEach(function (row) {
      const id = String(row[idField] || '').trim();
      if (!id || activeIds[id]) throw new Error('Active ' + label + ' IDs are missing or duplicated.');
      activeIds[id] = true;
      const baseline = saved[id];
      if (!baseline) { missing += 1; return; }
      matched += 1;
      const startChanged = String(row.Baseline_Start_Date || '') !== String(baseline.Baseline_Start_Date || '');
      const finishChanged = String(row.Baseline_Finish_Date || '') !== String(baseline.Baseline_Finish_Date || '');
      if (startChanged) changedStart += 1;
      if (finishChanged) changedFinish += 1;
      if (startChanged || finishChanged) changed += 1;
    });
    const snapshotOnly = Object.keys(saved).filter(function (id) { return !activeIds[id]; }).length;
    return {
      available: true, snapshotCount: sourceRows.length, activeCount: active.length,
      matchedCount: matched, missingCount: missing, snapshotOnlyCount: snapshotOnly,
      changedStartCount: changedStart, changedFinishCount: changedFinish, changedCount: changed
    };
  }

  let activitySummary, subActivitySummary, taskSummary;
  try {
    activitySummary = summarizeNodeType(snapshot.activities, activities, 'Activity_ID', 'Activity');
    if (!activitySummary.available) return { available: false, reason: activitySummary.reason };
    subActivitySummary = summarizeNodeType(snapshot.subActivities, subActivities, 'Sub_Activity_ID', 'Sub-Activity');
    if (!subActivitySummary.available) return { available: false, reason: subActivitySummary.reason };
    taskSummary = summarizeNodeType(snapshot.tasks, tasks, 'Task_ID', 'Task');
    if (!taskSummary.available) return { available: false, reason: taskSummary.reason };
  } catch (error) {
    return { available: false, reason: String(error && error.message || error) };
  }

  const summaries = [activitySummary, subActivitySummary, taskSummary];
  const sum = function (field) {
    return summaries.reduce(function (total, item) { return total + Number(item[field] || 0); }, 0);
  };
  return {
    available: true,
    baselineId: String(latest.Baseline_ID || ''),
    revision: Number(latest.Revision_Number) || null,
    name: String(latest.Baseline_Name || ''),
    approvedDate: String(latest.Approved_Date || ''),
    snapshotActivityCount: activitySummary.snapshotCount,
    activeActivityCount: activitySummary.activeCount,
    matchedActivityCount: activitySummary.matchedCount,
    missingActivityCount: activitySummary.missingCount,
    snapshotOnlyActivityCount: activitySummary.snapshotOnlyCount,
    changedBaselineStartCount: activitySummary.changedStartCount,
    changedBaselineFinishCount: activitySummary.changedFinishCount,
    changedActivityCount: activitySummary.changedCount,
    executionNodes: {
      activities: activitySummary,
      subActivities: subActivitySummary,
      tasks: taskSummary
    },
    snapshotExecutionNodeCount: sum('snapshotCount'),
    activeExecutionNodeCount: sum('activeCount'),
    matchedExecutionNodeCount: sum('matchedCount'),
    missingExecutionNodeCount: sum('missingCount'),
    snapshotOnlyExecutionNodeCount: sum('snapshotOnlyCount'),
    changedBaselineStartExecutionNodeCount: sum('changedStartCount'),
    changedBaselineFinishExecutionNodeCount: sum('changedFinishCount'),
    changedExecutionNodeCount: sum('changedCount')
  };
}

function apiGetProjectControlsInputs(projectId) {
  const pid = String(projectId || '').trim();
  if (!pid) throw new Error('Project_ID is required.');
  const ctx = assertPermission_('Projects', 'view', pid);
  const project = findRecordRowById_(DB_CONFIG.TABS.PROJECTS, 'Project_ID', pid);
  if (!project || isTruthySheetFlag_(project.Is_Archived)) throw new Error('Project not found or archived.');

  const canView = function (moduleName) {
    if (ctx.isAdmin === true) return true;
    const permissions = ctx.permissions || {};
    return Boolean(permissions[moduleName] && permissions[moduleName].view === true);
  };
  const readRows = function (tabName, permitted, excludeArchived) {
    if (!permitted) return null;
    return (getTableRecords_(tabName) || []).filter(function (row) {
      return String(row.Project_ID || '').trim() === pid &&
        (!excludeArchived || !isTruthySheetFlag_(row.Is_Archived));
    }).map(function (row) {
      const clean = {};
      Object.keys(row).forEach(function (key) {
        if (key !== '_rowIndex') clean[key] = row[key];
      });
      return clean;
    });
  };
  const readOptionalRows = function (tabName, permitted, excludeArchived) {
    if (!permitted) return null;
    const rows = typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || [])
      : (getTableRecords_(tabName) || []);
    return rows.filter(function (row) {
      return String(row.Project_ID || '').trim() === pid &&
        (!excludeArchived || !isTruthySheetFlag_(row.Is_Archived));
    }).map(function (row) {
      const clean = {};
      Object.keys(row).forEach(function (key) {
        if (key !== '_rowIndex') clean[key] = row[key];
      });
      return clean;
    });
  };


  const scheduleAllowed = canView('WBS_Schedule');
  const milestonesAllowed = canView('Milestones');
  const risksAllowed = canView('Risks');
  const issuesAllowed = canView('Issues');
  const financeAllowed = canView('Financial_Monitoring');
  const qualityAllowed = canView('Quality_Management');

  const mainWbs = readRows(DB_CONFIG.TABS.MAIN_WBS, scheduleAllowed, true);
  const activities = readRows(DB_CONFIG.TABS.ACTIVITIES, scheduleAllowed, true);
  const subActivities = readOptionalRows(DB_CONFIG.TABS.SUB_ACTIVITIES, scheduleAllowed, true);
  const tasks = readOptionalRows(DB_CONFIG.TABS.TASKS, scheduleAllowed, true);
  const dependencies = readRows(DB_CONFIG.TABS.DEPENDENCIES, scheduleAllowed, false);
  const baselines = readRows(DB_CONFIG.TABS.BASELINES, scheduleAllowed, false);
  const milestones = readRows(DB_CONFIG.TABS.MILESTONES, milestonesAllowed, true);
  const risks = readRows(DB_CONFIG.TABS.RISKS, risksAllowed, true);
  const issues = readRows(DB_CONFIG.TABS.ISSUES, issuesAllowed, true);
  const financialItems = readRows(DB_CONFIG.TABS.FINANCIAL, financeAllowed, false);
  let evmPeriod = null;
  if (scheduleAllowed && financeAllowed && typeof buildLatestApprovedEvmPeriodForProject_ === 'function') {
    try { evmPeriod = buildLatestApprovedEvmPeriodForProject_(pid); }
    catch (error) { evmPeriod = null; }
  }
  const qualityAcceptanceSheetExists = Boolean(qualityAllowed && getMasterSpreadsheet_().getSheetByName(DB_CONFIG.TABS.QUALITY_ACCEPTANCE));
  const qualityAcceptances = qualityAcceptanceSheetExists
    ? readRows(DB_CONFIG.TABS.QUALITY_ACCEPTANCE, true, false) : null;
  let cpm = null;
  let baselineSummary = null;
  if (scheduleAllowed) {
    try {
      cpm = typeof buildAppsScriptExecutionCpmSummary_ === 'function'
        ? buildAppsScriptExecutionCpmSummary_(activities, subActivities || [], tasks || [], dependencies, pid)
        : buildAppsScriptCpmSummary_(activities, dependencies, pid);
    }
    catch (error) { cpm = { available: false, reason: String(error && error.message || error) }; }
    baselineSummary = buildAppsScriptBaselineSummary_(activities, baselines, pid, subActivities || [], tasks || []);
  }

  const statusDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return {
    success: true,
    meta: {
      contract: 'pms-vry.apps-script-rpc',
      schemaVersion: 1,
      endpoint: 'project-controls-inputs',
      asOfDate: statusDate,
      progressMethod: project.Progress_Method || 'Approved Activity Weights',
      progressUnit: 'percent-0-100',
      cpmDurationUnit: 'working-days',
      calendarApplied: false
    },
    project: {
      Project_ID: project.Project_ID,
      Project_Name: project.Project_Name || '',
      Project_Status: project.Project_Status || '',
      Project_Health: project.Project_Health || '',
      Progress_Method: project.Progress_Method || 'Approved Activity Weights'
    },
    statusDate: statusDate,
    access: {
      schedule: scheduleAllowed,
      milestones: milestonesAllowed,
      risks: risksAllowed,
      issues: issuesAllowed,
      financialMonitoring: financeAllowed,
      qualityManagement: qualityAllowed
    },
    mainWbs: mainWbs,
    activities: activities,
    subActivities: subActivities,
    tasks: tasks,
    dependencies: dependencies,
    baselines: baselines,
    milestones: milestones,
    risks: risks,
    issues: issues,
    financialItems: financialItems,
    evmPeriod: evmPeriod,
    qualityAcceptances: qualityAcceptances,
    cpm: cpm,
    baselineSummary: baselineSummary
  };
}

function apiGetPortfolioControlsSummary(filters) {
  const portfolio = apiGetPortfolioData(filters || {});
  const ctx = portfolio.context;
  const projects = portfolio.projects || [];
  const ids = new Set(projects.map(function (project) { return String(project.Project_ID || '').trim(); }));
  const canView = function (moduleName) {
    return Boolean(ctx && (ctx.isAdmin === true || (ctx.permissions && ctx.permissions[moduleName] && ctx.permissions[moduleName].view === true)));
  };
  const readScoped = function (tabName, moduleName, projectField, excludeArchived) {
    if (!canView(moduleName)) return null;
    return (getTableRecords_(tabName) || []).filter(function (row) {
      const id = String(row[projectField || 'Project_ID'] || '').trim();
      return ids.has(id) && (!excludeArchived || !isTruthySheetFlag_(row.Is_Archived));
    });
  };
  const readScopedOptional = function (tabName, moduleName, excludeArchived) {
    if (!canView(moduleName)) return null;
    const records = typeof getOptionalTableRecords_ === 'function'
      ? (getOptionalTableRecords_(tabName) || []) : (getTableRecords_(tabName) || []);
    return records.filter(function (row) {
      const id = String(row.Project_ID || '').trim();
      return ids.has(id) && (!excludeArchived || !isTruthySheetFlag_(row.Is_Archived));
    });
  };
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const validIsoDate = function (value) {
    const raw = String(value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const parsed = new Date(raw + 'T00:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw ? raw : null;
  };
  if (!ids.size) return {
    success: true,
    meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'portfolio-controls-summary', asOfDate: today },
    statusDate: today, projectCount: 0,
    criticalRisks: 0, openIssues: 0, overdueMilestones: 0, delayedActivities: 0,
    baselineDriftActivities: 0, unbaselinedActivities: 0, snapshotOnlyActivities: 0,
    baselineDriftExecutionNodes: 0, unbaselinedExecutionNodes: 0, snapshotOnlyExecutionNodes: 0, projectsWithBaselineDrift: 0,
    projectsOverBudget: 0, projectsOverCommitted: 0, totalAlerts: 0, totalActionableAlerts: 0,
    warningCounts: { critical: 0, high: 0, medium: 0, low: 0, info: 0 }, projects: []
  };
  const risks = readScoped(DB_CONFIG.TABS.RISKS, 'Risks', 'Project_ID', true);
  const issues = readScoped(DB_CONFIG.TABS.ISSUES, 'Issues', 'Project_ID', true);
  const milestones = readScoped(DB_CONFIG.TABS.MILESTONES, 'Milestones', 'Project_ID', true);
  const activities = readScoped(DB_CONFIG.TABS.ACTIVITIES, 'WBS_Schedule', 'Project_ID', true);
  const subActivities = readScopedOptional(DB_CONFIG.TABS.SUB_ACTIVITIES, 'WBS_Schedule', true);
  const tasks = readScopedOptional(DB_CONFIG.TABS.TASKS, 'WBS_Schedule', true);
  const baselines = readScoped(DB_CONFIG.TABS.BASELINES, 'WBS_Schedule', 'Project_ID', false);
  const financial = readScoped(DB_CONFIG.TABS.FINANCIAL, 'Financial_Monitoring', 'Project_ID', false);
  const byProject = function (rows, pid) {
    return rows ? rows.filter(function (row) { return String(row.Project_ID || '').trim() === pid; }) : null;
  };
  const rows = projects.map(function (project) {
    const pid = String(project.Project_ID || '').trim();
    const pRisks = byProject(risks, pid);
    const pIssues = byProject(issues, pid);
    const pMilestones = byProject(milestones, pid);
    const pActivities = byProject(activities, pid);
    const pSubActivities = byProject(subActivities, pid);
    const pTasks = byProject(tasks, pid);
    const pBaselines = byProject(baselines, pid);
    const pFinancial = byProject(financial, pid);
    const baselineQuality = pActivities !== null && pSubActivities !== null && pTasks !== null && pBaselines !== null
      ? buildAppsScriptBaselineSummary_(pActivities, pBaselines, pid, pSubActivities, pTasks) : null;
    const criticalRisks = pRisks ? pRisks.filter(function (row) {
      const status = String(row.Current_Status || row.Status || '').trim().toLowerCase();
      const rating = String(row.Risk_Rating || '').trim().toUpperCase();
      const scoreMatch = rating.match(/^\s*(\d+(?:\.\d+)?)/);
      const score = scoreMatch ? Number(scoreMatch[1]) : null;
      return !['closed', 'resolved', 'accepted'].includes(status) &&
        (rating.indexOf('CRITICAL') !== -1 || rating.indexOf('HIGH') !== -1 || (score !== null && score >= 10));
    }).length : null;
    const openIssues = pIssues ? pIssues.filter(function (row) {
      return !['closed', 'resolved'].includes(String(row.Issue_Status || row.Status || '').trim().toLowerCase());
    }).length : null;
    const overdueMilestones = pMilestones ? pMilestones.filter(function (row) {
      const status = String(row.Milestone_Status || '').trim().toLowerCase();
      const forecast = validIsoDate(row.Forecast_Date || row.Target_Date || row.Due_Date);
      return !['completed', 'complete', 'closed', 'achieved'].includes(status) && Boolean(forecast) && forecast < today;
    }).length : null;
    const delayedActivities = pActivities ? pActivities.filter(function (row) {
      const status = String(row.Status || '').trim().toLowerCase();
      const forecast = validIsoDate(row.Forecast_Finish_Date);
      return !['completed', 'complete', 'closed', 'achieved'].includes(status) && Boolean(forecast) && forecast < today;
    }).length : null;
    const sumFinancialAmount = function (rows, field) {
      if (!rows || !rows.length) return null;
      let total = 0;
      for (let i = 0; i < rows.length; i += 1) {
        const raw = rows[i][field];
        if (raw === null || raw === undefined || String(raw).trim() === '') return null;
        const amount = Number(raw);
        if (!Number.isFinite(amount) || amount < 0) return null;
        total += amount;
        if (!Number.isFinite(total)) return null;
      }
      return total;
    };
    const budget = sumFinancialAmount(pFinancial, 'Budget_Amount');
    const committed = sumFinancialAmount(pFinancial, 'Committed_Amount');
    const actual = sumFinancialAmount(pFinancial, 'Actual_Spend');
    const alerts = [];
    const addAlert = function (code, severity, metric, value, message) {
      alerts.push({ id: pid + ':' + code, code: code, severity: severity, metric: metric, value: value, message: message });
    };
    if (pRisks === null) addAlert('RISKS_UNAVAILABLE', 'info', 'risks', null, 'Risk module data is unavailable to this account');
    else if (criticalRisks > 0) addAlert('HIGH_CRITICAL_RISK', 'high', 'criticalRisks', criticalRisks, criticalRisks + ' open high/critical risk(s)');
    if (pIssues === null) addAlert('ISSUES_UNAVAILABLE', 'info', 'issues', null, 'Issue module data is unavailable to this account');
    else if (openIssues > 0) addAlert('OPEN_ISSUES', 'medium', 'openIssues', openIssues, openIssues + ' open issue(s)');
    if (pMilestones === null) addAlert('MILESTONES_UNAVAILABLE', 'info', 'milestones', null, 'Milestone module data is unavailable to this account');
    else if (overdueMilestones > 0) addAlert('OVERDUE_MILESTONE', 'high', 'overdueMilestones', overdueMilestones, overdueMilestones + ' overdue milestone(s)');
    if (pActivities === null) addAlert('SCHEDULE_UNAVAILABLE', 'info', 'schedule', null, 'Schedule module data is unavailable to this account');
    else if (delayedActivities > 0) addAlert('DELAYED_ACTIVITY', 'medium', 'delayedActivities', delayedActivities, delayedActivities + ' forecast-late activity(ies)');
    if (pActivities !== null && pBaselines !== null) {
      if (!baselineQuality || !baselineQuality.available) {
        addAlert('BASELINE_UNAVAILABLE', 'info', 'baseline', null, (baselineQuality && baselineQuality.reason) || 'Approved baseline snapshot is unavailable');
      } else if (baselineQuality.changedExecutionNodeCount > 0 || baselineQuality.missingExecutionNodeCount > 0 || baselineQuality.snapshotOnlyExecutionNodeCount > 0) {
        const driftCount = baselineQuality.changedExecutionNodeCount + baselineQuality.missingExecutionNodeCount + baselineQuality.snapshotOnlyExecutionNodeCount;
        addAlert('BASELINE_DRIFT', 'medium', 'baselineDriftExecutionNodes', driftCount, 'Baseline snapshot comparison found ' + driftCount + ' execution-node drift or coverage exception(s)');
      }
    }
    if (pFinancial === null) addAlert('FINANCIAL_UNAVAILABLE', 'info', 'financialMonitoring', null, 'Financial Monitoring data is unavailable to this account');
    else if (!pFinancial.length) addAlert('FINANCIAL_DATA_MISSING', 'info', 'financialMonitoring', null, 'No Financial Monitoring records are available');
    else {
      if (actual !== null && budget !== null && actual > budget) addAlert('BUDGET_OVERRUN', 'high', 'actualSpend', actual, 'Actual spending exceeds the recorded budget');
      if (committed !== null && budget !== null && committed > budget) addAlert('OVER_COMMITMENT', 'high', 'committed', committed, 'Committed amounts exceed the recorded budget');
      if (budget === null || committed === null || actual === null) {
        addAlert('FINANCIAL_DATA_INCOMPLETE', 'info', 'financialMonitoring', null,
          'One or more budget, commitment, or actual-spend amounts are missing or invalid');
      }
    }
    return {
      projectId: pid,
      projectName: String(project.Project_Name || ''),
      criticalRisks: criticalRisks,
      openIssues: openIssues,
      overdueMilestones: overdueMilestones,
      delayedActivities: delayedActivities,
      baselineDriftActivities: baselineQuality && baselineQuality.available
        ? baselineQuality.changedActivityCount : null,
      unbaselinedActivities: baselineQuality && baselineQuality.available
        ? baselineQuality.missingActivityCount : null,
      snapshotOnlyActivities: baselineQuality && baselineQuality.available
        ? baselineQuality.snapshotOnlyActivityCount : null,
      baselineDriftExecutionNodes: baselineQuality && baselineQuality.available ? baselineQuality.changedExecutionNodeCount : null,
      unbaselinedExecutionNodes: baselineQuality && baselineQuality.available ? baselineQuality.missingExecutionNodeCount : null,
      snapshotOnlyExecutionNodes: baselineQuality && baselineQuality.available ? baselineQuality.snapshotOnlyExecutionNodeCount : null,
      baselineQualityAvailable: baselineQuality ? baselineQuality.available : null,
      baselineQualityReason: baselineQuality && !baselineQuality.available ? baselineQuality.reason : null,
      overBudget: budget === null || actual === null ? null : actual > budget,
      overCommitment: budget === null || committed === null ? null : committed > budget,
      alerts: alerts,
      availability: {
        risks: pRisks !== null,
        issues: pIssues !== null,
        milestones: pMilestones !== null,
        schedule: pActivities !== null && pSubActivities !== null && pTasks !== null,
        financialMonitoring: pFinancial !== null
      }
    };
  });
  const warningCounts = rows.reduce(function (counts, row) {
    (row.alerts || []).forEach(function (alert) {
      const severity = String(alert.severity || 'info');
      if (Object.prototype.hasOwnProperty.call(counts, severity)) counts[severity] += 1;
    });
    return counts;
  }, { critical: 0, high: 0, medium: 0, low: 0, info: 0 });
  const totalAlerts = Object.keys(warningCounts).reduce(function (sum, key) { return sum + warningCounts[key]; }, 0);
  const totalActionableAlerts = totalAlerts - warningCounts.info;
  const total = function (key) {
    // A portfolio total is only reliable when every included project has this module's data.
    // Never present a partial sum as if it covered the full authorized portfolio.
    if (rows.some(function (row) { return row[key] === null; })) return null;
    return rows.reduce(function (sum, row) { return sum + row[key]; }, 0);
  };
  return {
    success: true,
    meta: { contract: 'pms-vry.apps-script-rpc', schemaVersion: 1, endpoint: 'portfolio-controls-summary', asOfDate: today },
    statusDate: today,
    projectCount: rows.length,
    criticalRisks: total('criticalRisks'),
    openIssues: total('openIssues'),
    overdueMilestones: total('overdueMilestones'),
    delayedActivities: total('delayedActivities'),
    baselineDriftActivities: rows.some(function (row) { return row.baselineDriftActivities === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.baselineDriftActivities; }, 0),
    unbaselinedActivities: rows.some(function (row) { return row.unbaselinedActivities === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.unbaselinedActivities; }, 0),
    snapshotOnlyActivities: rows.some(function (row) { return row.snapshotOnlyActivities === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.snapshotOnlyActivities; }, 0),
    baselineDriftExecutionNodes: rows.some(function (row) { return row.baselineDriftExecutionNodes === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.baselineDriftExecutionNodes; }, 0),
    unbaselinedExecutionNodes: rows.some(function (row) { return row.unbaselinedExecutionNodes === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.unbaselinedExecutionNodes; }, 0),
    snapshotOnlyExecutionNodes: rows.some(function (row) { return row.snapshotOnlyExecutionNodes === null; })
      ? null : rows.reduce(function (sum, row) { return sum + row.snapshotOnlyExecutionNodes; }, 0),
    projectsWithBaselineDrift: rows.some(function (row) { return row.baselineQualityAvailable === null; })
      ? null : rows.filter(function (row) { return row.baselineDriftExecutionNodes > 0 || row.unbaselinedExecutionNodes > 0 || row.snapshotOnlyExecutionNodes > 0; }).length,
    projectsOverBudget: rows.some(function (row) { return row.overBudget === null; }) ? null
      : rows.filter(function (row) { return row.overBudget === true; }).length,
    projectsOverCommitted: rows.some(function (row) { return row.overCommitment === null; }) ? null
      : rows.filter(function (row) { return row.overCommitment === true; }).length,
    totalAlerts: totalAlerts,
    totalActionableAlerts: totalActionableAlerts,
    warningCounts: warningCounts,
    projects: rows
  };
}


/**
 * Read-only CPM summary for the project controls view.
 * Supports Finish-to-Start links with zero lag and baseline durations in working-day units.
 * Invalid/incomplete networks are reported as unavailable; no guessed calendar is applied.
 */
