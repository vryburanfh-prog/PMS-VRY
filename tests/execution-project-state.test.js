'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const governanceSource = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unable to extract ' + name);
}

test('execution project guard rejects missing and archived projects', () => {
  const projects = {
    ACTIVE: { Project_ID: 'ACTIVE', Project_Status: 'Active', Is_Archived: 'FALSE' },
    FLAGGED: { Project_ID: 'FLAGGED', Project_Status: 'Active', Is_Archived: 'TRUE' },
    STATUS: { Project_ID: 'STATUS', Project_Status: 'Archived', Is_Archived: 'FALSE' }
  };
  const guard = vm.runInNewContext('(' + extractFunction('assertExecutionProjectActive_') + ')', {
    DB_CONFIG: { TABS: { PROJECTS: 'Projects' } },
    findRecordRowById_: (tab, field, id) => tab === 'Projects' ? projects[id] || null : null,
    isTruthySheetFlag_: value => value === true || String(value || '').toUpperCase() === 'TRUE'
  });
  assert.equal(guard('ACTIVE').Project_ID, 'ACTIVE');
  assert.throws(() => guard('MISSING'), /Project not found/);
  assert.throws(() => guard('FLAGGED'), /Archived projects cannot receive/);
  assert.throws(() => guard('STATUS'), /Archived projects cannot receive/);
});

test('Activity, Sub-Activity, Task and execution-dependency writes share the active-project guard', () => {
  const activity = extractFunction('apiSaveActivity');
  const scheduleNode = extractFunction('findExecutionScheduleNode_');
  assert.match(activity, /assertExecutionProjectActive_\(payload\.Project_ID\)/);
  assert.match(scheduleNode, /assertExecutionProjectActive_\(pid\)/);
  assert.match(extractFunction('apiSaveSubActivity'), /assertExecutionProjectActive_\(projectId\)/);
  assert.match(extractFunction('apiSaveSubActivity'), /resolveExecutionParent_\('ACTIVITY'/);
  assert.match(extractFunction('apiSaveTask'), /assertExecutionProjectActive_\(projectId\)/);
  assert.match(extractFunction('apiSaveTask'), /resolveExecutionParent_\(parentType, parentId, projectId\)/);
  assert.match(extractFunction('apiArchiveExecutionRecord'), /assertExecutionProjectActive_\(projectIdValue\)/);
  assert.match(extractFunction('apiSetWbsRecordArchived'), /if \(!archiveFlag\) \{[\s\S]*?assertExecutionProjectActive_\(pid\)/);
  assert.match(extractFunction('apiSaveExecutionDependency'), /findExecutionScheduleNode_\(pid, successorId\)/);
  assert.match(extractFunction('apiSaveProgressLog'), /assertExecutionProjectActive_\(pid\)/);
  const acceptanceStart = governanceSource.indexOf('function apiRecordQualityAcceptance(');
  const acceptanceEnd = governanceSource.indexOf('\nfunction ', acceptanceStart + 10);
  const acceptance = governanceSource.slice(acceptanceStart, acceptanceEnd < 0 ? undefined : acceptanceEnd);
  assert.match(acceptance, /assertExecutionProjectActive_\(projectId\)/);
});
