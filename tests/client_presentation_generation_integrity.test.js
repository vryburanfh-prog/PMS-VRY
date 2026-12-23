'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const code = [fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'Code.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(path.join(__dirname, '..', 'SOURCE_CODE'), 'ClientPresentation.gs'), 'utf8')].join('\n');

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

test('Client Presentation storage validates the exact ordered header contract', () => {
  assert.match(extractFunction(code, 'ensureClientPresentationsSheet_'), /assertAncillarySheetHeaders_\(sh, CLIENT_DECKS_HEADERS_, CLIENT_DECKS_SHEET_\)/);
});

test('Client Presentation validates destination before AI generation and uses collision-resistant Deck_ID', () => {
  const body = extractFunction(code, 'apiGenerateClientPresentation');
  assert.ok(body.indexOf('ensureClientPresentationsSheet_()') < body.indexOf('generateAiSlideDeckWithGemini_('));
  assert.match(body, /Utilities\.getUuid\(\)\.replace\(\/-\/g, ''\)/);
  assert.match(body, /existingDeckIds\.has\(deckId\)/);
});

test('Client Presentation uses effective WBS progress for OVERALL, WBS and CUSTOM scopes', () => {
  const body = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(body, /const effectiveMainWbs = activeMainWbs\.map/);
  assert.match(body, /const effectiveSubWbs = activeSubWbs\.map/);
  assert.match(body, /const effectiveActivities = activeTasks\.map/);
  assert.match(body, /actualPct: progressSummary\.available && progressSummary\.modules\[String\(m\.Main_WBS_ID \|\| ''\)\.trim\(\)\][\s\S]*?: null/);
  assert.match(body, /factPacket\.selectedMainWbs = effectiveMainWbs\.filter/);
  assert.match(body, /factPacket\.selectedSubWbs = effectiveSubWbs\.filter/);
  assert.match(body, /factPacket\.activities = effectiveActivities\.filter/);
  assert.doesNotMatch(body, /factPacket\.selectedMainWbs = mainWbs\.filter/);
});

test('Client Presentation generation is audited and compensates append/audit failure', () => {
  const body = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(body, /GENERATE_CLIENT_PRESENTATION/);
  assert.match(body, /PUBLISH_ROLLED_BACK/);
  assert.match(body, /UNKNOWN_DO_NOT_RETRY/);
  assert.match(body, /sh\.deleteRow/);
});

test('Public deck reader validates headers and still requires explicit PUBLISHED status plus sanitizer', () => {
  const body = extractFunction(code, 'apiGetPublishedClientDeckByToken');
  assert.match(body, /assertAncillarySheetHeaders_\(publicSheet, CLIENT_DECKS_HEADERS_/);
  assert.match(body, /Status \|\| ''\)\.trim\(\)\.toUpperCase\(\) === 'PUBLISHED'/);
  assert.match(body, /sanitizeClientPresentationPayload_\(storedDeck\)/);
});


test('Client Presentation preserves unavailable progress instead of substituting stored WBS percentages', () => {
  const body = extractFunction(code, 'apiGenerateClientPresentation');
  assert.match(body, /Progress_Data_Quality: progressSummary\.available/);
  assert.match(body, /Progress_Unavailable_Reason: progressSummary\.available/);
  assert.match(body, /actualPct: progressSummary\.available && progressSummary\.modules/);
  assert.match(body, /plannedPct: progressSummary\.available && progressSummary\.modules/);
  assert.match(body, /Effective_Actual_Progress: summary \? summary\.actual : null/);
  assert.doesNotMatch(body, /actualPct: progressSummary\.modules\[[^\n]+\?[^\n]+\|\|/);
});
