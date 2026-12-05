'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

test('Activity dependency failure attempts every compensation even if one rollback step fails', () => {
  const start = source.indexOf('function apiSaveActivity(');
  const end = source.indexOf('\\nfunction ', start + 10);
  assert.ok(start >= 0 && end > start, 'apiSaveActivity source must be extractable');
  const body = source.slice(start, end);
  const catchStart = body.indexOf('} catch (dependencyError) {');
  const catchEnd = body.indexOf('\\n    try {\\n      writeAuditLog_', catchStart);
  assert.ok(catchStart >= 0 && catchEnd > catchStart, 'dependency compensation block must be present');
  const compensation = body.slice(catchStart, catchEnd);

  assert.match(compensation, /function attemptDependencyRollback\\(label, action\\)/);
  assert.match(compensation, /dependencyRollbackErrors\\.push/);
  assert.match(compensation, /attemptDependencyRollback\\('new dependency row'/);
  assert.match(compensation, /attemptDependencyRollback\\('Activity record'/);
  assert.match(compensation, /attemptDependencyRollback\\('new Activity record'/);
  assert.match(compensation, /dependencyRows\\.forEach\\(function\\(previousDependency\\)/);
  assert.match(compensation, /attemptDependencyRollback\\('project progress roll-up'/);
  assert.match(compensation, /if \\(dependencyRollbackErrors\\.length\\)/);
  assert.match(compensation, /Rollback errors: ' \\+ dependencyRollbackErrors\\.join/);

  // No compensation operation may execute unguarded at the catch's top level.
  assert.doesNotMatch(compensation, /\\n\\s+deleteRecordById_\\(/);
  assert.doesNotMatch(compensation, /\\n\\s+updateRecordById_\\(/);
  assert.doesNotMatch(compensation, /\\n\\s+recalculateProjectProgressEngine_\\(/);
});
