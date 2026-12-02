const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const viewer = fs.readFileSync(path.join(__dirname, '..', 'ClientDeck.html'), 'utf8');

test('published deck route loads a dedicated viewer with the token-validated result', () => {
  const start = code.indexOf("if (params.page === 'deck')");
  const end = code.indexOf("\n  const tpl = HtmlService.createTemplateFromFile('index')", start);
  assert.ok(start >= 0 && end > start, 'public deck route must exist before the authenticated app route');
  const route = code.slice(start, end);
  assert.ok(route.includes('apiGetPublishedClientDeckByToken(params.token)'), 'route must validate the bearer token through the published-deck lookup');
  assert.ok(route.includes("createTemplateFromFile('ClientDeck')"), 'route must load the dedicated public deck viewer');
  assert.ok(route.includes('tpl.deckJson = JSON.stringify(result)'), 'only the validated deck response is passed to the viewer');
  assert.ok(!route.includes("createTemplateFromFile('Presentation')"), 'public deck route must not load the general PMO workspace');
});

test('published deck lookup requires a well-formed token and published status', () => {
  const start = code.indexOf('function apiGetPublishedClientDeckByToken(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'published-deck lookup must exist');
  const fn = code.slice(start, end);
  assert.ok(fn.includes('/^[a-f0-9]{32}$/i.test(cleanToken)'), 'token format must be validated');
  assert.ok(fn.includes("String(d.Status || 'PUBLISHED') === 'PUBLISHED'"), 'only published decks may be returned');
  assert.ok(fn.includes("JSON.parse(found.Deck_JSON || '{}')"), 'stored snapshot must be returned as structured deck data');
});

test('public deck response projects client-facing fields and excludes internal raw metrics and presenter notes', () => {
  const start = code.indexOf('function apiGetPublishedClientDeckByToken(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end);
  assert.ok(fn.includes('const storedDeck = JSON.parse(found.Deck_JSON || \'{}\')'));
  assert.ok(fn.includes('const publicSlides = Array.isArray(storedDeck.slides)'));
  assert.ok(fn.includes('headlineTakeaway: slide.headlineTakeaway'));
  assert.ok(fn.includes('metrics: Array.isArray(slide.metrics)'));
  assert.ok(fn.includes('bullets: Array.isArray(slide.bullets)'));
  assert.ok(!fn.includes('rawMetrics:'), 'public projection must not include raw project data');
  assert.ok(!fn.includes('speakerNotes:'), 'public projection must not include presenter notes');
  assert.ok(!fn.includes('deck: JSON.parse(found.Deck_JSON'), 'stored object must not be returned wholesale');
  assert.ok(!viewer.includes('slide.speakerNotes'), 'public viewer must not render presenter notes');
});

test('public deck viewer transports JSON in an escaped textarea, not executable markup', () => {
  assert.ok(viewer.includes('<textarea id="deck-json" hidden><?= deckJson ?></textarea>'));
  assert.ok(!viewer.includes('innerHTML'), 'untrusted deck content must not be assigned through innerHTML');
  assert.ok(viewer.includes("JSON.parse(document.getElementById('deck-json').value || '{}')"));
});

test('public deck viewer renders all deck-provided text with textContent', () => {
  for (const expression of [
    'node.textContent = value == null ? \'\' : String(value)',
    'li.textContent = bullet == null ? \'\' : String(bullet)',
    "top.textContent = 'Slide ' + number",
    "deck.executiveSummary",
    'slide.speakerNotes',
    'slide.metrics',
    'slide.bullets'
  ]) assert.ok(viewer.includes(expression), 'missing safe rendering behavior: ' + expression);
  assert.ok(viewer.includes("root.replaceChildren()"));
});
