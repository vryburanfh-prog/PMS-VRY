'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

const implementation = [
  extractFunction('normalizeProjectStatus_'),
  extractFunction('getProjectStatusBeforeArchive_'),
  extractFunction('apiArchiveProject')
].join('\n');

function createHarness(project) {
  const tables = {
    Projects: [Object.assign({ Project_ID: 'P-1', Project_Status: 'Active', Is_Archived: 'FALSE' }, project)],
    Audit_Logs: []
  };
  let locked = false;
  const context = {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects', AUDIT_LOGS: 'Audit_Logs' } },
    LockService: { getScriptLock: () => ({
      hasLock: () => locked,
      waitLock: () => { if (locked) throw new Error('unexpected nested lock'); locked = true; },
      releaseLock: () => { locked = false; }
    }) },
    assertPermission_: () => ({ email: 'pm@example.test' }),
    getNowTimestamp_: () => '2026-12-07T00:00:00.000Z',
    getTableRecords_: tab => (tables[tab] || []).map(row => Object.assign({}, row)),
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    saveRecordAndAuditUnderLock_: (tab, field, updates, isUpdate, existing, prefix, pad, actor, createAction, updateAction, moduleName) => {
      const before = Object.assign({}, existing);
      Object.assign(existing, updates);
      tables.Audit_Logs.push({
        Audit_ID: 'AUD-' + String(tables.Audit_Logs.length + 1),
        Action: updateAction,
        Module_Name: moduleName,
        Record_ID: String(existing[field]),
        Previous_Value: JSON.stringify(before),
        Updated_Value: JSON.stringify(existing)
      });
      return existing[field];
    }
  };
  vm.createContext(context);
  vm.runInContext(implementation, context);
  return { context, tables, isLocked: () => locked };
}

for (const status of ['Planning', 'On Hold', 'Delayed', 'Completed']) {
  test('restoring an archived project preserves its pre-archive ' + status + ' status', () => {
    const h = createHarness({ Project_Status: status, Is_Archived: 'FALSE' });
    h.context.apiArchiveProject('P-1', true, 'Lifecycle regression test');
    assert.equal(h.tables.Projects[0].Project_Status, 'Archived');
    assert.equal(h.tables.Projects[0].Is_Archived, 'TRUE');
    h.context.apiArchiveProject('P-1', false, 'Restore regression test');
    assert.equal(h.tables.Projects[0].Project_Status, status);
    assert.equal(h.tables.Projects[0].Is_Archived, 'FALSE');
    assert.equal(h.isLocked(), false);
  });
}

test('legacy archived project without a usable archive audit entry retains Active fallback', () => {
  const h = createHarness({ Project_Status: 'Archived', Is_Archived: 'TRUE' });
  h.context.apiArchiveProject('P-1', false, 'Legacy restore');
  assert.equal(h.tables.Projects[0].Project_Status, 'Active');
  assert.equal(h.tables.Projects[0].Is_Archived, 'FALSE');
  assert.equal(h.isLocked(), false);
});

test('restore ignores malformed or non-operational archive snapshots and finds the latest usable status', () => {
  const h = createHarness({ Project_Status: 'Archived', Is_Archived: 'TRUE' });
  h.tables.Audit_Logs.push(
    { Action: 'ARCHIVE_PROJECT', Module_Name: 'Projects', Record_ID: 'P-1', Previous_Value: JSON.stringify({ Project_Status: 'On Hold' }) },
    { Action: 'ARCHIVE_PROJECT', Module_Name: 'Projects', Record_ID: 'P-1', Previous_Value: '{bad json' },
    { Action: 'ARCHIVE_PROJECT', Module_Name: 'Projects', Record_ID: 'P-1', Previous_Value: JSON.stringify({ Project_Status: 'Archived' }) }
  );
  h.context.apiArchiveProject('P-1', false, 'Restore with historical audit');
  assert.equal(h.tables.Projects[0].Project_Status, 'On Hold');
  assert.equal(h.isLocked(), false);
});
