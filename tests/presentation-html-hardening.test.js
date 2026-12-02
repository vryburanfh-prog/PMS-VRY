const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const presentation = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('portfolio filters escape manager/client values', () => {
  assert.ok(presentation.includes('filterOptions.managers'));
  assert.ok(presentation.includes('escapeHtmlSafe_(m)'));
  assert.ok(presentation.includes('filterOptions.clients'));
  assert.ok(presentation.includes('escapeHtmlSafe_(c)'));
});

test('registry loading and error strings escape keys', () => {
  assert.ok(presentation.includes('Loading ${escapeHtmlSafe_(registryKey)} registry'));
  assert.ok(presentation.includes('Error loading ${escapeHtmlSafe_(registryKey)}:'));
});

test('registry links use protocol validation and escape URL attributes', () => {
  assert.ok(presentation.includes('const safeLinkUrl ='));
  assert.ok(presentation.includes('test(rawUrl)'));
  assert.ok(presentation.includes('escapeHtmlSafe_(rawUrl)'));
  assert.ok(!presentation.includes('href="${val}"'));
});

test('registry cells and WBS options escape dynamic values', () => {
  assert.ok(presentation.includes('const safeVal = escapeHtmlSafe_(val);'));
  assert.ok(presentation.includes('value="${escapeHtmlSafe_(it.id)}"'));
  assert.ok(presentation.includes('${escapeHtmlSafe_(it.label)}'));
});

test('workspace placeholder project/tab values are escaped', () => {
  assert.ok(presentation.includes('escapeHtmlSafe_(tabName)'));
  assert.ok(presentation.includes('escapeHtmlSafe_(proj.Project_ID)'));
  assert.ok(presentation.includes('escapeHtmlSafe_(proj.Project_Name)'));
});

test('permission, portfolio, deck, and print report fields are escaped', () => {
  for (const expression of [
    'escapeHtmlSafe_(mod)',
    "escapeHtmlSafe_(p.Client || '-')",
    "escapeHtmlSafe_(p.Project_Manager || '-')",
    "escapeHtmlSafe_(p.Project_Status || '-')",
    'escapeHtmlSafe_(d.deckTitle || d.deckId)',
    'escapeHtmlSafe_(d.focusScope)',
    "escapeHtmlSafe_(s.title || '')",
    'escapeHtmlSafe_(s.headlineTakeaway)',
    "escapeHtmlSafe_(r.Accomplishments || '-')",
    "escapeHtmlSafe_(l.Notes || '')"
  ]) assert.ok(presentation.includes(expression), 'missing escaping expression: ' + expression);
  assert.ok(!presentation.includes('<td class="py-2 px-3 font-medium">${mod}</td>'));
});

test('WBS, baseline, project-register, and workload display values are escaped', () => {
  for (const expression of [
    'escapeHtmlSafe_(m.Main_WBS_ID)',
    "escapeHtmlSafe_(b.Approved_By || '-')",
    "escapeHtmlSafe_(b.Approved_Date || '-')",
    "escapeHtmlSafe_(b.Remarks || '-')",
    "escapeHtmlSafe_(p.Project_Health || '-')",
    "escapeHtmlSafe_(p.Project_Location || '-')",
    'escapeHtmlSafe_(w.Employee_Name)',
    "escapeHtmlSafe_(w.Employee_ID)",
    "escapeHtmlSafe_(w.Main_Scope_Of_Responsibility || '-')",
    'escapeHtmlSafe_(dateStr)',
    "escapeHtmlSafe_(w.Assignment_Status || 'Active')",
    "escapeHtmlSafe_(r.activeProjectsSummary || 'None active')"
  ]) assert.ok(presentation.includes(expression), 'missing escaping expression: ' + expression);
});

test('project register edit payload and print-view fields use safe encoding', () => {
  for (const expression of [
    "escapeHtmlSafe_(p.Client || '-')",
    "escapeHtmlSafe_(p.Project_Status || '-')",
    "escapeHtmlSafe_(p.Project_Health || '-')",
    'safeJsArg_(JSON.stringify(p))',
    'JSON.parse(p)',
    "escapeHtmlSafe_(r.Ongoing_Activities || '-')",
    "escapeHtmlSafe_(r.Pending_Activities || '-')",
    "escapeHtmlSafe_(r.Issues_Encountered || '-')",
    "escapeHtmlSafe_(r.Mitigation_Measures || '-')",
    "escapeHtmlSafe_(r.Next_Steps || '-')",
    "escapeHtmlSafe_(r.Management_Support_Needed || '-')",
    "escapeHtmlSafe_(r.Responsible_Team_Lead || '-')",
    "escapeHtmlSafe_(proj.Project_ID || '')",
    "escapeHtmlSafe_(proj.Project_Name || '')",
    "escapeHtmlSafe_(proj.Client || '-')",
    "escapeHtmlSafe_(proj.Project_Manager || '-')"
  ]) assert.ok(presentation.includes(expression), 'missing safe expression: ' + expression);
});


test('daily progress log list output escapes every dynamic text field', () => {
  for (const expression of [
    "escapeHtmlSafe_(l.Log_Date || '-')",
    "escapeHtmlSafe_(scopeLabel)",
    "escapeHtmlSafe_(l.Quantity_Accomplished == null || l.Quantity_Accomplished === '' ? '—' : l.Quantity_Accomplished)",
    "presentationFormatProgress_(l.Reported_Progress_Pct, 1)",
    "escapeHtmlSafe_(l.Submitted_By || '-')",
    "escapeHtmlSafe_(status)",
    "escapeHtmlSafe_(l.Notes || '-')"
  ]) assert.ok(presentation.includes(expression), 'missing daily-log escaping: ' + expression);
});


test('weekly report and workload sub-WBS renderer dynamic values are escaped', () => {
  for (const expression of [
    'escapeHtmlSafe_(s.id)',
    'escapeHtmlSafe_(s.name)',
    "escapeHtmlSafe_(proj.Project_Manager || '')",
    "escapeHtmlSafe_(r.Reporting_Week || 'Weekly Report')",
    "escapeHtmlSafe_(r.Reporting_Period || '-')",
    "presentationFormatProgress_(r.Overall_Planned_Progress, 1)",
    "presentationFormatProgress_(r.Overall_Actual_Progress, 1)",
    "escapeHtmlSafe_(r.Remarks)"
  ]) assert.ok(presentation.includes(expression), 'missing weekly/workload escaping: ' + expression);
});


test('executive portfolio financial roll-up preserves unavailable values', () => {
  assert.ok(presentation.includes("if (val == null || String(val).trim() === '') return '—';"));
  assert.ok(presentation.includes("const pVar = sum.portfolioVariance == null || !Number.isFinite(Number(sum.portfolioVariance)) ? null : Number(sum.portfolioVariance);"));
  assert.ok(presentation.includes("formatCurrencyNum(sum.portfolioBudget)"));
  assert.ok(presentation.includes("formatCurrencyNum(sum.portfolioActual)"));
  assert.ok(presentation.includes("const v = r.Variance_Amount == null || !Number.isFinite(Number(r.Variance_Amount)) ? null : Number(r.Variance_Amount);"));
  assert.ok(presentation.includes("formatCurrencyNum(r.Budget_Amount)"));
  assert.ok(presentation.includes("formatCurrencyNum(r.Actual_Spend)"));
  assert.ok(presentation.includes("f.Burn_Pct == null || !Number.isFinite(Number(f.Burn_Pct)) ? '—'"));
  assert.ok(presentation.includes("document.getElementById('fin-budget').value = f.Budget_Amount == null ? '' : f.Budget_Amount;"));
  assert.doesNotMatch(presentation, /(?:portfolioBudget|portfolioActual|Budget_Amount|Actual_Spend|Variance_Amount)\s*\|\|\s*0/);
});

test('currency formatting keeps valid negative variances visible while rejecting missing values', () => {
  const match = presentation.match(/function formatCurrencyNum\(val\) \{[\s\S]*?\n    \}/);
  assert.ok(match, 'presentation currency formatter must exist');
  const formatter = new Function(match[0] + '; return formatCurrencyNum;')();
  assert.equal(formatter(null), '—');
  assert.equal(formatter(''), '—');
  assert.equal(formatter('not-a-number'), '—');
  assert.equal(formatter(0), '0.00');
  assert.equal(formatter(-12.5), '-12.50');
});

test('weekly report progress inputs preserve missing values instead of defaulting to zero', () => {
  assert.ok(presentation.includes("proj.Overall_Planned_Progress == null ? '' : escapeHtmlSafe_(proj.Overall_Planned_Progress)"));
  assert.ok(presentation.includes("proj.Overall_Actual_Progress == null ? '' : escapeHtmlSafe_(proj.Overall_Actual_Progress)"));
  assert.doesNotMatch(presentation, /Overall_(?:Planned|Actual)_Progress\s*\|\|\s*0/);
});

test('admin user actions serialize identifiers with safe inline-argument helper', () => {
  assert.ok(presentation.includes('handleToggleUserActive(\u0024{safeJsArg_(userId)}'), 'legacy user action must use safe argument serialization');
  assert.ok(presentation.includes('handleToggleUserStatus(\u0024{safeJsArg_(uid)}, false)'), 'deactivate action uses safe argument serialization');
  assert.ok(presentation.includes('handleToggleUserStatus(\u0024{safeJsArg_(uid)}, true)'), 'activate action uses safe argument serialization');
  assert.ok(presentation.includes('openEditUserModal_(\u0024{safeJsArg_(uid)})'), 'edit action uses safe argument serialization');
  assert.ok(!presentation.includes("const safeUid = uid.replace(/'/g"), 'manual quote escaping is removed');
});


test('registry status filters and column labels are escaped', () => {
  assert.ok(presentation.includes('escapeHtmlSafe_(s)') && presentation.includes('option value="\u0024{escapeHtmlSafe_(s)}"'), 'status option values and labels must be escaped');
  assert.ok(presentation.includes('escapeHtmlSafe_(c.label)'), 'registry column labels must be escaped');
});


test('executive audit log and cross-work item inline payload are safely encoded', () => {
  for (const expression of [
    "escapeHtmlSafe_(data.activeProjectId || 'Portfolio')",
    'escapeHtmlSafe_(ts)', 'escapeHtmlSafe_(actor)', 'escapeHtmlSafe_(action)',
    'escapeHtmlSafe_(entity)', 'escapeHtmlSafe_(note)',
    'safeJsArg_(JSON.stringify(it))',
    "if (typeof it === 'string') { try { it = JSON.parse(it); } catch (e) { return; } }"
  ]) assert.ok(presentation.includes(expression), 'missing executive/cross-work escaping: ' + expression);
});


test('controls registry schema labels and module key are escaped or safely serialized', () => {
  assert.ok(presentation.includes('escapeHtmlSafe_(f.label)'), 'registry field labels are escaped');
  assert.ok(presentation.includes('escapeHtmlSafe_(st.key)'), 'registry key text is escaped');
  assert.ok(presentation.includes('escapeHtmlSafe_(st.key.toLowerCase())'), 'registry search placeholder is escaped');
  assert.ok(presentation.includes('openControlsRegistryModule(\u0024{safeJsArg_(st.key)})'), 'module key argument uses safe serialization');
  assert.ok(presentation.includes('escapeHtmlSafe_(schema.singular)'), 'registry schema singular labels are escaped');
});


test('remaining WBS, schedule, baseline, progress, workload, procurement and financial outputs are escaped', () => {
  for (const expression of [
    "escapeHtmlSafe_(m.WBS_Weight == null || m.WBS_Weight === '' ? '—' : m.WBS_Weight)",
    "escapeHtmlSafe_(s.WBS_Weight == null || s.WBS_Weight === '' ? '—' : s.WBS_Weight)",
    "escapeHtmlSafe_(a.Activity_Weight == null || a.Activity_Weight === '' ? '—' : a.Activity_Weight)",
    "a.Schedule_Variance_Days == null || a.Schedule_Variance_Days === '' ? '—' : escapeHtmlSafe_(a.Schedule_Variance_Days) + 'd'",
    'escapeHtmlSafe_(d.Lag_Or_Lead_Days || 0)',
    'escapeHtmlSafe_(b.Revision_Number)',
    'escapeHtmlSafe_(l.Notes || \'\')',
    'escapeHtmlSafe_(r.Accomplishments || \'-\')',
    "w.Workload_Allocation_Pct == null || w.Workload_Allocation_Pct === '' ? '—' : escapeHtmlSafe_(w.Workload_Allocation_Pct) + '%'",
    'escapeHtmlSafe_(p.Item_Description)',
    'escapeHtmlSafe_(p.Vendor_Or_Carrier || \'-\')',
    'escapeHtmlSafe_(f.Cost_Category)',
    'escapeHtmlSafe_(f.Line_Item_Description || \'-\')',
    'escapeHtmlSafe_(r.Project_Name)'
  ]) assert.ok(presentation.includes(expression), 'missing Presentation output escaping: ' + expression);
});

test('escalation action objects use safe JS argument serialization and JSON parsing', () => {
  for (const source of [presentation, indexHtml]) {
    assert.ok(source.includes('promoteCandidateToEscalation_(\u0024{safeJsArg_(JSON.stringify(cand))})'));
    assert.ok(source.includes('editEscalationRow_(\u0024{safeJsArg_(JSON.stringify(row))})'));
    assert.ok(source.includes('resolveEscalationRow_(\u0024{safeJsArg_(JSON.stringify(row))})'));
    assert.ok(source.includes('if (typeof cand === \'string\') { try { cand = JSON.parse(cand); } catch (_) { return; } }'));
    assert.ok(source.includes('if (typeof row === \'string\') { try { row = JSON.parse(row); } catch (_) { return; } }'));
    assert.ok(!source.includes("onclick='promoteCandidateToEscalation_(\u0024{JSON.stringify(cand)})'"));
    assert.ok(!source.includes("onclick='editEscalationRow_(\u0024{JSON.stringify(row)})'"));
    assert.ok(!source.includes("onclick='resolveEscalationRow_(\u0024{JSON.stringify(row)})'"));
  }
});

test('weekly report print header escapes client and project manager values at the output sink', () => {
  const printStart = presentation.indexOf('printWin.document.write(');
  assert.notEqual(printStart, -1, 'weekly report print output must exist');
  const printBlock = presentation.slice(printStart, printStart + 4000);
  assert.ok(printBlock.includes("Client: ${escapeHtmlSafe_(proj.Client || '-')}"), 'client field must be escaped in the print output');
  assert.ok(printBlock.includes("PM: ${escapeHtmlSafe_(proj.Project_Manager || '-')}"), 'project manager field must be escaped in the print output');
  assert.ok(!printBlock.includes("Client: ${proj.Client || '-'}"), 'raw client interpolation must not remain');
  assert.ok(!printBlock.includes("PM: ${proj.Project_Manager || '-'}"), 'raw project manager interpolation must not remain');
});

test('both served HTML templates escape print output and active project labels', () => {
  for (const source of [presentation, indexHtml]) {
    assert.ok(source.includes('escapeHtmlSafe_(proj.Client || \'-\')'));
    assert.ok(source.includes('escapeHtmlSafe_(proj.Project_Manager || \'-\')'));
    assert.ok(source.includes('escapeHtmlSafe_(l.Notes || \'\')'));
    assert.ok(source.includes('escapeHtmlSafe_(r.Accomplishments || \'-\')'));
  }
});


test('index template uses safe serialization for cross-work and administrator actions', () => {
  assert.ok(indexHtml.includes('escalateWorkItem_(\u0024{safeJsArg_(JSON.stringify(it))})'));
  assert.ok(indexHtml.includes('if (typeof it === \'string\') { try { it = JSON.parse(it); } catch (_) { return; } }'));
  assert.ok(indexHtml.includes('handleToggleUserActive(\u0024{safeJsArg_(String(userId))}, \u0024{nextActive})'));
  assert.ok(indexHtml.includes('const safeUid = safeJsArg_(uid);'));
  for (const fn of ['handleToggleUserStatus', 'openEditUserModal_', 'resetPasswordForUser_', 'deleteUserAccount_']) {
    assert.ok(indexHtml.includes(fn + '(\u0024{safeUid}'), 'admin action must use safe serialized User_ID: ' + fn);
  }
  assert.ok(!indexHtml.includes('onclick="handleToggleUserActive(\u0024{JSON.stringify(String(userId))}'));
  assert.ok(!indexHtml.includes('onclick=\'escalateWorkItem_(\u0024{JSON.stringify(it)})\''));
});

test('dashboard summary and client deck renderers escape server-provided values', () => {
  for (const source of [presentation, indexHtml]) {
    for (const expression of [
      'escapeHtmlSafe_(data.deliverables.pending || 0)',
      'escapeHtmlSafe_(data.deliverables.total || 0)',
      'escapeHtmlSafe_(data.risks.open || 0)',
      'escapeHtmlSafe_(data.issues.open || 0)'
    ]) assert.ok(source.includes(expression), 'missing dashboard output escaping: ' + expression);
  }
  for (const expression of [
    'escapeHtmlSafe_(it.id)',
    'escapeHtmlSafe_(it.label)',
    'escapeHtmlSafe_(d.deckTitle || d.deckId)',
    'escapeHtmlSafe_(d.focusScope)',
    "escapeHtmlSafe_(d.createdAt || '')",
    "escapeHtmlSafe_(s.title || '')",
    'escapeHtmlSafe_(s.headlineTakeaway)'
  ]) assert.ok(indexHtml.includes(expression), 'missing client-deck output escaping: ' + expression);
  assert.ok(indexHtml.includes('escapeHtmlSafe_(/^https?:'), 'client-deck URL must be protocol checked and escaped');
  assert.ok(!indexHtml.includes('href="\u0024{d.shareUrl}"'), 'client-deck links must not interpolate raw URLs');
  assert.ok(!indexHtml.includes('<span class="truncate">\u0024{it.label}</span>'));
});


test('both templates escape dynamic status, count, and numeric form values', () => {
  for (const source of [presentation, indexHtml]) {
    for (const expression of [
      'escapeHtmlSafe_(sum.procurementCount || 0)',
      'escapeHtmlSafe_(sum.openShipmentsCount || 0)',
      'escapeHtmlSafe_(sum.visibleProjectsCount || 0)',
      "sum.overallocatedCount == null || !Number.isFinite(Number(sum.overallocatedCount)) ? '—' : escapeHtmlSafe_(sum.overallocatedCount)",
      'escapeHtmlSafe_(st.maxAllocPct)',
      'escapeHtmlSafe_(st.budgetWarnPct)',
      'escapeHtmlSafe_(st.lookaheadDays)',
      'escapeHtmlSafe_(counts.high || 0)',
      'escapeHtmlSafe_(counts.medium || 0)',
      'escapeHtmlSafe_(counts.openProcurement || 0)',
      'escapeHtmlSafe_(overdueFiltered)',
      'escapeHtmlSafe_(dueSoonFiltered)',
      'escapeHtmlSafe_(filtered.length)',
      'escapeHtmlSafe_(res.totalSheetsInWorkbook || 0)',
      'escapeHtmlSafe_(res.missingCriticalTabs || 0)',
      'escapeHtmlSafe_(res.activeProjectTriggers || 0)'
    ]) assert.ok(source.includes(expression), 'missing numeric/status escaping: ' + expression);
  }
  assert.ok(presentation.includes("sum.overallBurnPct == null || !Number.isFinite(Number(sum.overallBurnPct)) ? '—'"));
  assert.ok(indexHtml.includes("sum.overallBurnPct == null ? '—' : escapeHtmlSafe_(sum.overallBurnPct)"));
});

test('schedule and trigger status labels escape dynamic numeric values in both templates', () => {
  for (const source of [presentation, indexHtml]) {
    assert.ok(source.includes('Due Within ${escapeHtmlSafe_(st.lookaheadDays)}d'));
    assert.ok(source.includes("escapeHtmlSafe_(res.activeTriggerCount) + ')'") );
  }
});

test('presentation progress KPI values preserve unavailable states before HTML interpolation', () => {
  assert.ok(presentation.includes('const projPlanned = st.project ? presentationProgressValue_(st.project.Overall_Planned_Progress) : null;'));
  assert.ok(presentation.includes('const projActual = st.project ? presentationProgressValue_(st.project.Overall_Actual_Progress) : null;'));
  assert.ok(presentation.includes('${presentationFormatProgress_(projPlanned, 1)}'));
  assert.ok(presentation.includes('${presentationFormatProgress_(projActual, 1)}'));
});

test('project dashboard progress KPI values preserve unavailable states', () => {
  assert.ok(indexHtml.includes('const projPlanned = st.project ? overviewProgressValue_(st.project.Overall_Planned_Progress) : null;'));
  assert.ok(indexHtml.includes('const projActual = st.project ? overviewProgressValue_(st.project.Overall_Actual_Progress) : null;'));
  assert.ok(indexHtml.includes('${formatOverviewProgress_(projPlanned, 1)}'));
  assert.ok(indexHtml.includes('${formatOverviewProgress_(projActual, 1)}'));
});
