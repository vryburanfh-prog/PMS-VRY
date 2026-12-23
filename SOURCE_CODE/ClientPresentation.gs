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
