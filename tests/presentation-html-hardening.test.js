const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const presentation = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');

test('portfolio filters escape manager/client values', () => {
  assert.match(presentation, /filterOptions\\.managers[\\s\\S]*?escapeHtmlSafe_\\(m\\)/);
  assert.match(presentation, /filterOptions\\.clients[\\s\\S]*?escapeHtmlSafe_\\(c\\)/);
});

test('registry loading and error strings escape keys', () => {
  assert.ok(presentation.includes('Loading ${escapeHtmlSafe_(registryKey)} registry'));
  assert.ok(presentation.includes('Error loading ${escapeHtmlSafe_(registryKey)}:'));
});

test('registry links restrict schemes and escape URL attributes', () => {
  assert.ok(presentation.includes(String.raw`const safeLinkUrl = /^https?:\\/\\//i.test(rawUrl) ? escapeHtmlSafe_(rawUrl) : ''`));
  assert.doesNotMatch(presentation, /href="\\$\\{val\\}"/);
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
    'escapeHtmlSafe_(s.title || \'\')',
    'escapeHtmlSafe_(s.headlineTakeaway)',
    "escapeHtmlSafe_(r.Accomplishments || '-')",
    "escapeHtmlSafe_(l.Notes || '')"
  ]) assert.ok(presentation.includes(expression), 'missing escaping expression: ' + expression);
  assert.doesNotMatch(presentation, /<td class="py-2 px-3 font-medium">\\$\\{mod\\}<\\/td>/);
});
