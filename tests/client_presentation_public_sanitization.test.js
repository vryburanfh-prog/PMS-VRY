'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'SOURCE_CODE');
const code = [fs.readFileSync(path.join(root, 'Code.gs'), 'utf8'), fs.readFileSync(path.join(root, 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(root, 'ClientPresentation.gs'), 'utf8')].join('\n');
const presentation = fs.readFileSync(path.join(root, 'Presentation.html'), 'utf8');

function functionSource(source, name, nextName) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'function ' + name + ' must exist');
  const end = source.indexOf('\nfunction ' + nextName + '(', start + 1);
  assert.notEqual(end, -1, 'next function ' + nextName + ' must exist');
  return source.slice(start, end);
}

function loadPublicDeckFunctions(rows) {
  const sandbox = {
    CLIENT_DECKS_SHEET_: 'Client_Presentations',
    CLIENT_DECKS_HEADERS_: ['Deck_ID', 'Project_ID', 'Deck_Title', 'Focus_Scope', 'Selected_WBS_JSON', 'Audience_Tone', 'Custom_Prompt', 'Deck_JSON', 'Share_Token', 'Created_By', 'Created_At', 'Updated_At', 'Status'],
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => ({ getLastColumn: () => 13, getLastRow: () => 1, getRange: () => ({ getValues: () => [[]] }) }) }) },
    assertAncillarySheetHeaders_: () => true,
    readSheetObjectsSafe_: () => rows
  };
  vm.createContext(sandbox);
  const source = [
    functionSource(code, 'sanitizeClientPresentationPayload_', 'apiGetPublishedClientDeckByToken'),
    functionSource(code, 'apiGetPublishedClientDeckByToken', 'testAuthorizeExternalRequest_')
  ].join('\n');
  vm.runInContext(source, sandbox);
  return sandbox;
}

test('client deck sanitizer recursively removes raw metrics and presenter-note fields', () => {
  const sandbox = loadPublicDeckFunctions([]);
  const result = sandbox.sanitizeClientPresentationPayload_({
    deckTitle: 'Public briefing',
    rawMetrics: { project: { confidential: true } },
    slides: [{
      title: 'Schedule',
      speakerNotes: 'Private presenter narrative',
      metrics: [{ label: 'Progress', value: '50%' }],
      nested: { Presenter_Notes: 'Private nested note', raw_metrics: { secret: true }, safe: 'keep' }
    }]
  });
  const json = JSON.stringify(result);
  assert.equal(json.includes('rawMetrics'), false);
  assert.equal(json.includes('raw_metrics'), false);
  assert.equal(json.includes('speakerNotes'), false);
  assert.equal(json.includes('Presenter_Notes'), false);
  assert.equal(result.deckTitle, 'Public briefing');
  assert.equal(result.slides[0].title, 'Schedule');
  assert.equal(result.slides[0].nested.safe, 'keep');
});

test('public deck endpoint rejects a blank publication status', () => {
  const token = 'a'.repeat(32);
  const sandbox = loadPublicDeckFunctions([{
    Share_Token: token,
    Status: '',
    Deck_JSON: JSON.stringify({ deckTitle: 'Legacy blank status', slides: [] })
  }]);
  const result = sandbox.apiGetPublishedClientDeckByToken(token);
  assert.equal(result.success, false);
  assert.match(result.error, /not found|archived/i);
});

test('public deck endpoint rejects archived and non-published states', () => {
  const token = 'b'.repeat(32);
  for (const status of ['ARCHIVED', 'DRAFT', 'PENDING', '']) {
    const sandbox = loadPublicDeckFunctions([{
      Share_Token: token,
      Status: status,
      Deck_JSON: JSON.stringify({ deckTitle: 'Not public', slides: [] })
    }]);
    assert.equal(sandbox.apiGetPublishedClientDeckByToken(token).success, false);
  }
});

test('published legacy deck is sanitized before public response', () => {
  const token = 'c'.repeat(32);
  const sandbox = loadPublicDeckFunctions([{
    Share_Token: token,
    Status: 'published',
    Deck_JSON: JSON.stringify({
      deckTitle: 'Published briefing',
      rawMetrics: { confidential: true },
      slides: [{
        title: 'Progress',
        speakerNotes: 'Private notes',
        bullets: ['Public update'],
        nested: { presenterNotes: 'Private nested notes' }
      }]
    })
  }]);
  const result = sandbox.apiGetPublishedClientDeckByToken(token);
  assert.equal(result.success, true);
  const json = JSON.stringify(result.deck);
  assert.equal(json.includes('rawMetrics'), false);
  assert.equal(json.includes('speakerNotes'), false);
  assert.equal(json.includes('presenterNotes'), false);
  assert.equal(result.deck.deckTitle, 'Published briefing');
  assert.equal(result.deck.slides[0].bullets[0], 'Public update');
});

test('generation sanitizes the deck before persistence and return', () => {
  const generation = functionSource(code, 'apiGenerateClientPresentation', 'generateAiSlideDeckWithGemini_');
  assert.match(generation, /sanitizeClientPresentationPayload_\s*\(/);
  assert.doesNotMatch(generation, /rawMetrics\s*:/);
});

test('public Presentation.html has no presenter-notes control or renderer', () => {
  assert.doesNotMatch(presentation, /speakerNotes|presenterNotes|Presenter notes|notes-toggle|slide-notes/);
});

test('presentation scope options do not label blank-status legacy rows as published', () => {
  const scopeOptions = functionSource(code, 'apiGetPresentationScopeOptions', 'apiGenerateClientPresentation');
  assert.ok(scopeOptions.includes("String(d.Status || '').trim().toUpperCase() === 'PUBLISHED'"));
  assert.equal(scopeOptions.includes("Status || 'PUBLISHED'"), false);
});
