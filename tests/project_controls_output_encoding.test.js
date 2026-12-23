'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

test('Project Controls registry table escapes every database-derived cell and badge', () => {
  const body = extractFunction(html, 'renderControlsRegistryTable');
  assert.match(body, /escapeHtmlSafe_\(val\)/);
  assert.match(body, /safeHttpUrl_\(val\)/);
  assert.match(body, /escapeHtmlSafe_\(safeUrl\)/);
  assert.doesNotMatch(body, /href="\$\{val\}"/);
});

test('Project Controls Module and filtered Activity options escape both values and labels', () => {
  const body = extractFunction(html, 'renderControlsRegistryShell');
  const change = extractFunction(html, 'onRegistryModuleChange_');
  assert.match(body, /escapeHtmlSafe_\(m\.id\)/);
  assert.match(body, /escapeHtmlSafe_\(m\.name\)/);
  assert.match(change, /escapeHtmlSafe_\(item\.id\)/);
  assert.match(change, /escapeHtmlSafe_\(item\.name\)/);
  assert.match(change, /item\.parentId/);
});

test('Team Workload assignment and rollup renderers escape all database-derived text', () => {
  const workloadView = extractFunction(html, 'renderTeamWorkloadView');
  const workloadChange = extractFunction(html, 'onWorkloadModuleChange_');
  assert.match(workloadView, /escapeHtmlSafe_\(m\.id\)/);
  assert.match(workloadView, /escapeHtmlSafe_\(m\.name\)/);
  assert.match(workloadChange, /escapeHtmlSafe_\(item\.id\)/);
  assert.match(workloadChange, /escapeHtmlSafe_\(item\.name\)/);
  const projectRows = extractFunction(html, 'renderProjectWorkloadTable');
  const rollup = extractFunction(html, 'renderResourceRollupTable');
  for (const token of [
    'escapeHtmlSafe_(w.Employee_Name)', 'escapeHtmlSafe_(w.Employee_ID)',
    'escapeHtmlSafe_(wbsStr)', 'escapeHtmlSafe_(w.Main_Scope_Of_Responsibility ||',
    'escapeHtmlSafe_(w.Assignment_Status ||', 'escapeHtmlSafe_(dateStr)'
  ]) assert.ok(projectRows.includes(token), 'Missing workload escape: ' + token);
  for (const token of [
    'escapeHtmlSafe_(r.employeeName)', 'escapeHtmlSafe_(r.activeProjectsSummary ||',
    'escapeHtmlSafe_([r.position, r.department]'
  ]) assert.ok(rollup.includes(token), 'Missing rollup escape: ' + token);
});

test('Repository link helper accepts only absolute HTTP(S) URLs', () => {
  const body = extractFunction(html, 'safeHttpUrl_');
  assert.match(body, /https?/);
  assert.match(body, /new URL\(raw\)/);
  assert.match(body, /parsed\.protocol === 'http:' \|\| parsed\.protocol === 'https:'/);
});
