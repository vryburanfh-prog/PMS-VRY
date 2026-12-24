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
