const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const presentation = fs.readFileSync(path.join(__dirname, '..', 'Presentation.html'), 'utf8');

test('Presentation filter option values and labels are HTML escaped', () => {
  assert.match(presentation, /filterOptions\.managers[\s\S]*?escapeHtmlSafe_\(m\)/);
  assert.match(presentation, /filterOptions\.clients[\s\S]*?escapeHtmlSafe_\(c\)/);
});

test('Presentation registry keys and failure messages are escaped', () => {
  assert.match(presentation, /Loading \$\{escapeHtmlSafe_\(registryKey\)\}/);
  assert.match(presentation, /Error loading \$\{escapeHtmlSafe_\(registryKey\)\}/);
});

test('registry URL rendering rejects non-HTTP(S) schemes and escapes allowed hrefs', () => {
  assert.match(presentation, /const safeLinkUrl = \/\^https\?:\\\/\\\/\/i\.test\(rawUrl\) \? escapeHtmlSafe_\(rawUrl\) : ''/);
  assert.doesNotMatch(presentation, /href="\$\{val\}"/);
});

test('registry table values and WBS values/labels are escaped', () => {
  assert.match(presentation, /const safeVal = escapeHtmlSafe_\(val\)/);
  assert.match(presentation, /value="\$\{escapeHtmlSafe_\(it\.id\)\}"/);
  assert.match(presentation, /\$\{escapeHtmlSafe_\(it\.label\)\}/);
});

test('workspace placeholder project/tab values are escaped', () => {
  assert.match(presentation, /escapeHtmlSafe_\(tabName\)/);
  assert.match(presentation, /escapeHtmlSafe_\(proj\.Project_ID\)/);
  assert.match(presentation, /escapeHtmlSafe_\(proj\.Project_Name\)/);
});

test('remaining Presentation permission, portfolio, deck, and print report fields are escaped', () => {
  assert.match(presentation, /escapeHtmlSafe_\(mod\)/);
  assert.match(presentation, /escapeHtmlSafe_\(p\.Client \|\| '- '\)/);
  assert.match(presentation, /escapeHtmlSafe_\(p\.Project_Manager \|\| '- '\)/);
  assert.match(presentation, /escapeHtmlSafe_\(d\.deckTitle \|\| d\.deckId\)/);
  assert.match(presentation, /escapeHtmlSafe_\(d\.focusScope\)/);
  assert.match(presentation, /escapeHtmlSafe_\(s\.headlineTakeaway\)/);
  assert.match(presentation, /escapeHtmlSafe_\(r\.Accomplishments \|\| '- '\)/);
  assert.match(presentation, /escapeHtmlSafe_\(l\.Notes \|\| ''\)/);
  assert.match(presentation, /https\?:\\\\\/\\\\\//);
});
