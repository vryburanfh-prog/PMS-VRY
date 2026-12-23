'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const security = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Security.gs'), 'utf8');
const database = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Database.gs'), 'utf8');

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

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Assignment_Status is canonical; Is_Active is only a legacy fallback', () => {
  const isActive = loadFunction(code, 'isProjectAssignmentActive_', {
    isTruthySheetFlag_: value => ['TRUE', '1', 'YES', 'true'].includes(String(value))
  });
  assert.equal(isActive({ Assignment_Status: 'Active', Is_Active: 'FALSE' }), true);
  assert.equal(isActive({ Assignment_Status: 'Inactive', Is_Active: 'TRUE' }), false);
  assert.equal(isActive({ Assignment_Status: 'Revoked', Is_Active: 'TRUE' }), false);
  assert.equal(isActive({ Assignment_Status: 'Unknown', Is_Active: 'TRUE' }), false);
  assert.equal(isActive({ Assignment_Status: '', Is_Active: 'FALSE' }), false);
  assert.equal(isActive({ Assignment_Status: '' }), true);
});

test('Authentication context and assignment writers use canonical-first status helper', () => {
  assert.ok(extractFunction(security, 'buildAuthenticatedUserContext_').includes('isProjectAssignmentActive_(a)'));
  assert.ok(extractFunction(code, 'syncUserProjectAssignments_').includes('isProjectAssignmentActive_(a)'));
  assert.ok(extractFunction(code, 'apiGetUsersList').includes('isProjectAssignmentActive_(a)'));
  const writer = extractFunction(code, 'syncUserProjectAssignments_');
  assert.match(writer, /Assigned_Role:role/);
  assert.match(writer, /Project_Role:role/);
  assert.match(writer, /Assignment_Status:'Active'/);
  assert.match(writer, /Is_Active:'TRUE'/);
  assert.match(writer, /Assigned_At:now/);
  assert.match(writer, /Assignment_Date:now/);
});

test('Schema migration uses canonical Assignment_Status and fills only missing compatibility mirrors', () => {
  assert.match(extractFunction(database, 'runPMSecurityMigration_'), /isProjectAssignmentActive_\(a\)/);
  const migration = extractFunction(database, 'runPMSecurityMigration_');
  assert.match(migration, /Assigned_Role: a\.Project_Role \|\| u\.Role_Name/);
  assert.match(migration, /Assignment_Date: a\.Assigned_At/);
});

test('Import preflight rejects conflicting canonical and compatibility assignment pairs', () => {
  const body = extractFunction(code, 'buildDatabaseImportPreflight_');
  for (const codeName of [
    'ASSIGNMENT_ROLE_MIRROR_CONFLICT',
    'ASSIGNMENT_DATE_MIRROR_CONFLICT',
    'ASSIGNMENT_STATUS_FLAG_CONFLICT',
    'ASSIGNMENT_USER_ID_EMAIL_CONFLICT'
  ]) assert.ok(body.includes(codeName));
});
