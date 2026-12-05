'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

test('Activity dependency failure attempts every compensation even if one rollback step fails', () => {
  const start = source.indexOf('function apiSaveActivity(');
  const end = source.indexOf('function resolveExecutionParent_', start + 10);
  assert.ok(start >= 0 && end > start, 'apiSaveActivity source must be extractable');
  const body = source.slice(start, end);
  const catchStart = body.indexOf('} catch (dependencyError) {');
  const catchEnd = body.indexOf('catch (auditError)', catchStart);
  assert.ok(catchStart >= 0 && catchEnd > catchStart, 'dependency compensation block must be present');
  const compensation = body.slice(catchStart, catchEnd);

  assert.match(compensation, /function attemptDependencyRollback\(label, action\)/);
  assert.match(compensation, /dependencyRollbackErrors\.push/);
  assert.match(compensation, /attemptDependencyRollback\('new dependency row', function \(\) \{\s*deleteRecordsByIds_/);
  assert.match(compensation, /attemptDependencyRollback\('Activity record', function \(\) \{\s*updateRecordById_/);
  assert.match(compensation, /attemptDependencyRollback\('new Activity record', function \(\) \{\s*deleteRecordsByIds_/);
  assert.match(compensation, /dependencyRows\.forEach\(function\(previousDependency\)\s*\{\s*attemptDependencyRollback/);
  assert.match(compensation, /attemptDependencyRollback\('project progress roll-up', function \(\) \{\s*recalculateProjectProgressEngine_/);
  assert.match(compensation, /if \(dependencyRollbackErrors\.length\)/);
  assert.match(compensation, /Rollback errors: ' \+ dependencyRollbackErrors\.join/);
});


test('Activity row write is inside the dependency/progress compensation boundary', () => {
  const start = source.indexOf('function apiSaveActivity(');
  const end = source.indexOf('function resolveExecutionParent_', start + 10);
  const body = source.slice(start, end);
  const marker = body.indexOf('let activityWriteStarted = false;');
  const tryStart = body.indexOf('    try {', marker);
  const activityWrite = body.indexOf("updateRecordById_(DB_CONFIG.TABS.ACTIVITIES, 'Activity_ID', actId, record)", tryStart);
  const dependencyRead = body.indexOf('dependencyRows = (getTableRecords_', tryStart);
  const catchStart = body.indexOf('} catch (dependencyError) {', tryStart);
  assert.ok(marker >= 0 && tryStart > marker && activityWrite > tryStart && dependencyRead > activityWrite && catchStart > dependencyRead,
    'Activity write, dependency synchronization and progress recalculation must share one try/catch boundary');
  assert.match(body.slice(catchStart), /activityWriteStarted && isUpdate/);
  assert.match(body.slice(catchStart), /record\\.Activity_ID/);
});


test('Activity audit failure attempts dependency compensation one row at a time', () => {
  const start = source.indexOf('function apiSaveActivity(');
  const end = source.indexOf('function resolveExecutionParent_', start + 10);
  const body = source.slice(start, end);
  const catchStart = body.indexOf('catch (auditError)');
  const catchEnd = body.indexOf('return { success: true, activity:', catchStart);
  const compensation = body.slice(catchStart, catchEnd);
  assert.match(compensation, /if \(createdDependencyId\) attemptActivityRollback\('new dependency row'/);
  assert.match(compensation, /dependencyRows\.forEach\(function \(previousDependency\) \{\s*attemptActivityRollback\('prior dependency '/);
  assert.doesNotMatch(compensation, /attemptActivityRollback\('dependency rows', function/);
});
