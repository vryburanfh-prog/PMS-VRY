'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function sourceBetween(source, name, nextMarker) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const end = source.indexOf(nextMarker, start);
  assert.notEqual(end, -1, 'Missing end marker for function: ' + name);
  return source.slice(start, end);
}

const escapeHtml = vm.runInNewContext(sourceBetween(html, 'escapeHtmlSafe_', 'function encodeCsvCellSafe_') + '; escapeHtmlSafe_;');
const encodeCsv = vm.runInNewContext(sourceBetween(html, 'encodeCsvCellSafe_', 'function safeHttpUrl_') + '; encodeCsvCellSafe_;');

test('HTML encoder escapes all markup-sensitive characters', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)> & "x" \'y\''), '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;x&quot; &#39;y&#39;');
});

test('CSV encoder neutralizes formula-leading untrusted text after whitespace/control prefixes', () => {
  assert.equal(encodeCsv('=1+1'), '"\'=1+1"');
  assert.equal(encodeCsv('  =HYPERLINK("https://bad","click")'), '"\'  =HYPERLINK(""https://bad"",""click"")"');
  assert.equal(encodeCsv('\n@SUM(A1:A2)'), '"\'\n@SUM(A1:A2)"');
  assert.equal(encodeCsv('+cmd'), '"\'+cmd"');
  assert.equal(encodeCsv('-cmd'), '"\'-cmd"');
  assert.equal(encodeCsv('@cmd'), '"\'@cmd"');
});

test('CSV encoder preserves ordinary strings, embedded quotes, and numeric values', () => {
  assert.equal(encodeCsv('plain, text'), '"plain, text"');
  assert.equal(encodeCsv('say "hello"'), '"say ""hello"""');
  assert.equal(encodeCsv(-12.5), '"-12.5"');
  assert.equal(encodeCsv(null), '""');
});

test('Progress Log table escapes user-controlled text and tooltip attributes', () => {
  const render = sourceBetween(html, 'renderDailyLogsTable', 'function viewDailyLog');
  assert.match(render, /escapeHtmlSafe_\(l\.Submitted_By/);
  assert.match(render, /escapeHtmlSafe_\(l\.Notes/);
  assert.match(render, /title="\$\{escapeHtmlSafe_\(l\.Notes/);
  assert.match(render, /map\(escapeHtmlSafe_\)/);
  assert.doesNotMatch(render, /\$\{l\.Notes \|\|/);
  assert.doesNotMatch(render, /\$\{l\.Submitted_By \|\|/);
});

test('Phase 8 print output escapes Progress Log and Weekly Report content', () => {
  const print = sourceBetween(html, 'printPhase8View', '// ========================================================================\n    // PHASE 9: TEAM WORKLOAD');
  for (const field of [
    'l.Log_ID', 'l.Log_Date', 'l.Activity_ID', 'l.Submitted_By', 'l.Approval_Status', 'l.Notes',
    'r.Reporting_Week', 'r.Reporting_Period', 'r.Accomplishments', 'r.Ongoing_Activities',
    'r.Pending_Activities', 'r.Issues_Encountered', 'r.Mitigation_Measures', 'r.Next_Steps',
    'r.Management_Attention_Required', 'r.Responsible_Team_Lead', 'r.Remarks'
  ]) {
    assert.ok(print.includes('escapeHtmlSafe_(' + field), 'Expected escaped print field: ' + field);
  }
});

test('Progress Log CSV uses stable canonical columns and formula-safe cell encoding', () => {
  const exportFn = sourceBetween(html, 'exportPhase8Csv', 'function printPhase8View');
  assert.match(exportFn, /const progressExportColumns = \[/);
  assert.match(exportFn, /headers\.map\(encodeCsvCellSafe_\)/);
  assert.match(exportFn, /headers\.map\(h => encodeCsvCellSafe_\(r\[h\]\)\)/);
  assert.doesNotMatch(exportFn, /Object\.keys\(rows\[0\]\)/);
});

test('Progress Log submission is evidence-only; application is a separate review action', () => {
  assert.doesNotMatch(html, /id="p8-log-apply"/);
  const submit = sourceBetween(html, 'submitDailyLogForm', 'function reviewDailyLog');
  assert.match(submit, /\.apiSaveProgressLog\(APP_STATE\.selectedProjectId, payload\)/);
  assert.doesNotMatch(submit, /applyToSchedule/);
  const review = sourceBetween(html, 'reviewDailyLog', 'function renderWeeklyReportsSection');
  assert.match(review, /if \(!applyToSchedule\) return;/);
  assert.match(review, /\.apiReviewProgressLog\(APP_STATE\.selectedProjectId, logId, decision, decision === 'Approved'\)/);
});
