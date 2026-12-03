'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index++) {
    if (source[index] === '{') depth++;
    if (source[index] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

test('Start Fresh includes Phase 3 project-scoped records when their additive sheets exist', () => {
  const fn = extractFunction('apiStartFreshDatabase');
  for (const tab of [
    'PROJECT_CALENDAR_ASSIGNMENTS', 'CHANGE_REQUESTS', 'CHANGE_APPROVALS',
    'UNIFIED_ACTIONS', 'DOCUMENT_REGISTER', 'QUALITY_INSPECTIONS',
    'QUALITY_NCR', 'QUALITY_ACTIONS', 'QUALITY_ACCEPTANCE'
  ]) {
    assert.match(fn, new RegExp('DB_CONFIG\\.TABS\\.' + tab));
  }
  assert.match(fn, /phase3ResetTabs\.filter\(function\(name\) \{/);
  // Calendar definitions are organization-level immutable reference data and survive project resets.
  assert.doesNotMatch(fn, /DB_CONFIG\\.TABS\\.PROJECT_CALENDARS/);
});

test('Start Fresh validates all selected tabs and creates a backup before clearing records', () => {
  const fn = extractFunction('apiStartFreshDatabase');
  assert.ok(fn.indexOf('var plan = allResetTabs.map') < fn.indexOf('makeCopy('));
  assert.ok(fn.indexOf('makeCopy(') < fn.indexOf('dataRange.clearContent()'));
  assert.match(fn, /assertDatabaseTransferAdmin_\(\)/);
  assert.match(fn, /Confirmation text must be exactly START FRESH/);
});
