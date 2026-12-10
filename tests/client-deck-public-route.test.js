const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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
  assert.ok(fn.includes('const tokenMatches = decks.filter('), 'share tokens must be resolved across all matching rows');
  assert.ok(fn.includes('if (tokenMatches.length !== 1)'), 'ambiguous share tokens must fail closed');
  assert.ok(fn.includes("String(found.Status || 'PUBLISHED') !== 'PUBLISHED'"), 'only the single matching published deck may be returned');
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
    'slide.metrics',
    'slide.bullets'
  ]) assert.ok(viewer.includes(expression), 'missing safe rendering behavior: ' + expression);
  assert.ok(viewer.includes("root.replaceChildren()"));
});

test('client deck generation defaults to deterministic local output without any external AI call', () => {
 const start = code.indexOf('function buildDeterministicClientSlideDeck_(');
 const end = code.indexOf('\nfunction generateAiSlideDeckWithGemini_(', start);
 assert.ok(start >= 0 && end > start);
 const aiStart = end + 1;
 const aiEnd = code.indexOf('\nfunction apiGetPublishedClientDeckByToken(', aiStart);
 assert.ok(aiEnd > aiStart);
 const context = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
  fetchCalls: 0,
  UrlFetchApp: { fetch: () => { context.fetchCalls++; throw new Error('External AI must not be called by default.'); } }
 };
 vm.createContext(context);
 vm.runInContext(code.slice(start, aiEnd), context);
 const deck = context.generateAiSlideDeckWithGemini_({
  focusScope: 'OVERALL',
  project: { name: 'Test Project', status: 'Active', health: 'Green', plannedProgressPct: null, actualProgressPct: 0 },
  wbsSummary: [], milestones: [], topRisks: [], openIssues: []
 }, 'Executive', '');
 assert.equal(context.fetchCalls, 0);
 assert.equal(deck.slides.length, 5);
 assert.ok(deck.executiveSummary.includes('Missing or invalid progress values'));
 assert.ok(deck.slides[0].metrics.some(metric => metric.label === 'Planned progress' && metric.value === 'Unavailable'));
 assert.ok(deck.slides[0].metrics.some(metric => metric.label === 'Actual progress' && metric.value === '0.0%'));
});

test('Gemini presentation API calls require two explicit opt-in script properties', () => {
 const start = code.indexOf('function generateAiSlideDeckWithGemini_(');
 const end = code.indexOf('\nfunction apiGetPublishedClientDeckByToken(', start);
 const fn = code.slice(start, end);
 assert.ok(fn.includes("PMS_ENABLE_GEMINI_PRESENTATION_GENERATION"));
 assert.ok(fn.includes("PMS_ALLOW_BILLABLE_GEMINI_USAGE"));
 assert.ok(fn.indexOf('if (!externalAiEnabled || !billableUsageAllowed)') < fn.indexOf('UrlFetchApp.fetch'));
});

test('client presentation mutation rechecks project permission and assignment under ScriptLock', () => {
 const start = code.indexOf('function apiGenerateClientPresentation(');
 const end = code.indexOf('\nfunction ', start + 1);
 const body = code.slice(start, end);
 const aiCall = body.indexOf('generateAiSlideDeckWithGemini_(factPacket');
 const preAiAuth = body.lastIndexOf("ctx = assertPermission_('Projects', 'edit', pid)", aiCall);
 const preAiRole = body.lastIndexOf('assertPrivilegedManagementRole_(pid)', aiCall);
 const preAiAssignment = body.lastIndexOf('assertProjectAssignment_(ctx, pid)', aiCall);
 const lock = body.indexOf('deckLock.waitLock(10000)');
 const postLockAuth = body.indexOf("ctx = assertPermission_('Projects', 'edit', pid)", lock);
 const postLockRole = body.indexOf('assertPrivilegedManagementRole_(pid)', postLockAuth);
 const postLockAssignment = body.indexOf('assertProjectAssignment_(ctx, pid)', postLockRole);
 assert.ok(aiCall > preAiAuth && preAiRole > preAiAuth && preAiAssignment > preAiRole,
   'permission, role and assignment must be refreshed before any opted-in external AI call');
 assert.ok(lock >= 0 && postLockAuth > lock && postLockRole > postLockAuth && postLockAssignment > postLockRole,
   'permission, role and assignment must be refreshed again under the deck-write lock');
});


test('published deck lookup returns only the projected public slide fields at runtime', () => {
  const start = code.indexOf('function apiGetPublishedClientDeckByToken(');
  const end = code.indexOf('\nfunction ', start + 1);
  const fn = code.slice(start, end);
  const stored = {
    deckTitle: 'Client Update',
    executiveSummary: 'Summary',
    rawMetrics: { confidential: 123 },
    speakerNotes: 'Presenter-only notes',
    slides: [{
      slideNumber: 1, layout: 'title', title: 'Progress', headlineTakeaway: 'On track',
      metrics: [{ label: 'Actual', value: '50%' }],
      bullets: ['Completed'],
      rawMetrics: { confidential: 456 },
      speakerNotes: 'Do not expose'
    }]
  };
  const context = {
    CLIENT_DECKS_SHEET_: 'Client_Decks',
    readSheetObjectsSafe_: () => [{
      Share_Token: 'a'.repeat(32), Status: 'PUBLISHED',
      Deck_JSON: JSON.stringify(stored), Deck_Title: 'Fallback title'
    }]
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  const result = context.apiGetPublishedClientDeckByToken('a'.repeat(32));
  assert.equal(result.success, true);
  assert.equal(result.deck.deckTitle, 'Client Update');
  assert.equal(result.deck.slides.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(result.deck.slides[0])), {
    slideNumber: 1, layout: 'title', title: 'Progress', headlineTakeaway: 'On track',
    metrics: [{ label: 'Actual', value: '50%' }], bullets: ['Completed']
  });
  assert.equal(Object.prototype.hasOwnProperty.call(result.deck, 'rawMetrics'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(result.deck, 'speakerNotes'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(result.deck.slides[0], 'rawMetrics'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(result.deck.slides[0], 'speakerNotes'), false);
});


test('client deck IDs resolve same-second collisions under the write lock before insertion', () => {
  const start = code.indexOf('function apiGenerateClientPresentation(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'client presentation generator must exist');
  const api = code.slice(start, end);
  const lock = api.indexOf('const deckLock = LockService.getScriptLock();');
  const lockWait = api.indexOf('if (ownsDeckLock) deckLock.waitLock(10000);', lock);
  const existing = api.indexOf('const existingIds =', lockWait);
  const base = api.indexOf("const baseId = 'DECK-'", existing);
  const collision = api.indexOf('while (existingIds.indexOf(deckId) !== -1)', base);
  const update = api.indexOf("deckId = baseId + '-' + String(suffix).padStart(3, '0');", collision);
  const payload = api.indexOf('fullDeckPayload.deckId = deckId;', update);
  const insert = api.indexOf("insertRecordWithProvidedId_(CLIENT_DECKS_SHEET_, 'Deck_ID', deckId", payload);
  assert.ok(lock >= 0 && lockWait > lock && existing > lockWait && base > existing &&
    collision > base && update > collision && payload > update && insert > payload,
    'deck ID read/check/suffix allocation and insertion must remain in one locked sequence');
});


test('published deck lookup fails closed when a share token matches multiple rows', () => {
  const start = code.indexOf('function apiGetPublishedClientDeckByToken(');
  const end = code.indexOf('\\nfunction ', start + 1);
  const fn = code.slice(start, end);
  const token = 'a'.repeat(32);
  const rows = [
    { Share_Token: token, Status: 'PUBLISHED', Deck_JSON: JSON.stringify({ deckTitle: 'First' }) },
    { Share_Token: token, Status: 'PUBLISHED', Deck_JSON: JSON.stringify({ deckTitle: 'Second' }) }
  ];
  const context = {
    CLIENT_DECKS_SHEET_: 'Client_Decks',
    readSheetObjectsSafe_: () => rows
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  const result = context.apiGetPublishedClientDeckByToken(token.toUpperCase());
  assert.equal(result.success, false);
  assert.equal(result.error, 'Presentation not found or link has been archived.');
  rows[1].Status = 'ARCHIVED';
  const mixedStatus = context.apiGetPublishedClientDeckByToken(token);
  assert.equal(mixedStatus.success, false,
    'a published row must not be selected when another row carries the same bearer token');
});
