'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unterminated function ' + name);
}

function lockContext() {
  return {
    LockService: { getScriptLock: () => ({ hasLock: () => true }) },
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'AuditLogs' } }
  };
}

test('shared save/audit helper removes a record when create partially writes then throws', () => {
  const rows = [];
  const audits = [];
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-1';
      rows.push(Object.assign({}, record));
      throw new Error('injected post-write adapter failure');
    },
    findRecordRowById_: (_tab, _field, id) => rows.find(item => item.Record_ID === id) || null,
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'AuditLogs' ? audits : rows;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    },
    getTableRecords_: () => audits,
    writeAuditLog_: () => { throw new Error('audit must not run after failed insert'); },
    invalidateTableCache_: () => {}
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  const record = { Record_ID: '' };
  assert.throws(() => save('Records', 'Record_ID', record, false, null, 'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /injected post-write adapter failure/);
  assert.equal(rows.length, 0);
  assert.equal(audits.length, 0);
});

test('shared save/audit helper restores an update when the adapter mutates then throws', () => {
  const before = { Record_ID: 'R-1', Project_ID: 'P-1', Name: 'Before', Status: 'Draft' };
  const row = Object.assign({}, before);
  const audits = [{ Audit_ID: 'AUD-OLD', Action: 'UPDATE', Module_Name: 'Records', Record_ID: 'R-1' }];
  let writes = 0;
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, updates) => {
      Object.assign(row, updates);
      writes++;
      if (writes === 1) throw new Error('injected partial update adapter failure');
    },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: (_tab, field, ids) => {
      for (let i = audits.length - 1; i >= 0; i--) if (ids.map(String).includes(String(audits[i][field]))) audits.splice(i, 1);
    },
    writeAuditLog_: () => { throw new Error('audit must not run after failed update'); }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After', Status: 'Approved' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /injected partial update adapter failure/);
  assert.deepEqual(row, before);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
  assert.equal(writes, 2);
});


test('shared save/audit helper verifies create after-image before writing audit success', () => {
  const rows = [];
  const audits = [];
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-VERIFY';
      rows.push(Object.assign({}, record));
      return 'R-VERIFY';
    },
    findRecordRowById_: (_tab, _field, id) => rows.find(item => item.Record_ID === id) || null,
    getMasterSpreadsheet_: () => ({ getSpreadsheetTimeZone: () => 'Asia/Shanghai' }),
    formatDatabaseCellValue_: value => value,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    invalidateTableCache_: () => {},
    getTableRecords_: () => audits,
    writeAuditLog_: () => { audits.push({ Audit_ID: 'AUD-NEW' }); },
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'AuditLogs' ? audits : rows;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  const record = { Record_ID: '', Name: 'Verified', Is_Active: 'TRUE' };
  assert.equal(save('Records', 'Record_ID', record, false, null, 'REC', 3, {},
    'CREATE', 'UPDATE', 'Records', 'created', 'updated'), 'R-VERIFY');
  assert.equal(audits.length, 1);
});

test('shared save/audit helper refuses to overwrite a mismatched create after-image', () => {
  const rows = [];
  let auditCalls = 0;
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-MISMATCH';
      rows.push(Object.assign({}, record, { Name: 'Externally changed' }));
      return 'R-MISMATCH';
    },
    findRecordRowById_: (_tab, _field, id) => rows.find(item => item.Record_ID === id) || null,
    getMasterSpreadsheet_: () => ({ getSpreadsheetTimeZone: () => 'Asia/Shanghai' }),
    formatDatabaseCellValue_: value => value,
    isTruthySheetFlag_: value => value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase()),
    invalidateTableCache_: () => {},
    getTableRecords_: () => [],
    writeAuditLog_: () => { auditCalls++; },
    deleteRecordsByIds_: () => {}
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Record_ID: '', Name: 'Expected' }, false, null,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /Record save failed and automatic rollback was incomplete/);
  assert.equal(rows.length, 1, 'mismatched row is retained for safe Administrator review');
  assert.equal(auditCalls, 0, 'audit is not written when record persistence is not verified');
});

test('shared save/audit helper removes only the newly written audit row after create audit failure', () => {
  const rows = [];
  const audits = [{ Audit_ID: 'AUD-OLD', Action: 'CREATE', Module_Name: 'Records', Record_ID: 'R-1' }];
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-1';
      rows.push(Object.assign({}, record));
      return 'R-1';
    },
    findRecordRowById_: (_tab, _field, id) => rows.find(item => item.Record_ID === id) || null,
    getTableRecords_: () => audits,
    writeAuditLog_: (_ctx, action, module, id) => {
      audits.push({ Audit_ID: 'AUD-NEW', Action: action, Module_Name: module, Record_ID: id });
      throw new Error('injected audit flush failure');
    },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'AuditLogs' ? audits : rows;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'New' }, false, null, 'REC', 3, {},
    'CREATE', 'UPDATE', 'Records', 'created', 'updated'), /injected audit flush failure/);
  assert.equal(rows.length, 0);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
});

test('shared save/audit helper restores updates and preserves prior audit history after audit failure', () => {
  const before = { Record_ID: 'R-1', Project_ID: 'P-1', Name: 'Before', Status: 'Draft' };
  const row = Object.assign({}, before);
  const audits = [{ Audit_ID: 'AUD-OLD', Action: 'UPDATE', Module_Name: 'Records', Record_ID: 'R-1' }];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    updateRecordById_: (_tab, _field, _id, updates) => Object.assign(row, updates),
    writeAuditLog_: (_ctx, action, module, id) => {
      audits.push({ Audit_ID: 'AUD-NEW', Action: action, Module_Name: module, Record_ID: id });
      throw new Error('injected update audit failure');
    },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: (_tab, field, ids) => {
      for (let i = audits.length - 1; i >= 0; i--) if (ids.map(String).includes(String(audits[i][field]))) audits.splice(i, 1);
    }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After', Status: 'Approved' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'), /injected update audit failure/);
  assert.deepEqual(row, before);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
});



test('shared save/audit rollback verifies the restored update before-image', () => {
  const before = { Record_ID: 'R-VERIFY-RESTORE', Project_ID: 'P-1', Name: 'Before', Status: 'Draft' };
  const row = Object.assign({}, before);
  let writes = 0, freshReads = 0;
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => [],
    findRecordRowById_: () => { freshReads++; return Object.assign({}, row); },
    invalidateTableCache_: () => {},
    updateRecordById_: (_tab, _field, _id, patch) => {
      writes++;
      if (writes === 2) return; // Simulate a restoration helper that returns without persisting.
      Object.assign(row, patch);
    },
    writeAuditLog_: () => { throw new Error('injected audit failure'); },
    deleteRecordsByIds_: () => {}
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After', Status: 'Approved' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /automatic rollback was incomplete.*Restored record read-back did not match/);
  assert.equal(row.Name, 'After');
  assert.ok(freshReads >= 3, 'transaction must freshly read the initial after-image and restored before-image');
});

test('shared create/audit rollback verifies durable absence after compensating delete', () => {
  const rows = [];
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-DELETE-VERIFY';
      rows.push(Object.assign({}, record));
      return 'R-DELETE-VERIFY';
    },
    findRecordRowById_: (_tab, field, id) => rows.find(row => String(row[field]) === String(id)) || null,
    invalidateTableCache_: () => {},
    getTableRecords_: () => [],
    writeAuditLog_: () => { throw new Error('injected audit failure'); },
    deleteRecordsByIds_: () => {} // No-op deletion must not be accepted as successful compensation.
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'New' }, false, null, 'REC', 3, {},
    'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /automatic rollback was incomplete.*remains after compensating delete/);
  assert.equal(rows.length, 1, 'the unremoved row is left intact for Administrator review');
});

test('shared delete/audit helper restores a record when deletion partially succeeds then throws', () => {
  const before = { Record_ID: 'R-1', Project_ID: 'P-1', Name: 'Keep me' };
  const rows = [Object.assign({}, before)];
  const audits = [{ Audit_ID: 'AUD-OLD', Action: 'DELETE', Module_Name: 'Records', Record_ID: 'R-1' }];
  let deleteCalls = 0;
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    deleteRecordsByIds_: (tab, field, ids) => {
      deleteCalls++;
      if (tab === 'Records') { rows.splice(0, rows.length); throw new Error('injected partial delete failure'); }
      for (let i = audits.length - 1; i >= 0; i--) if (ids.map(String).includes(String(audits[i][field]))) audits.splice(i, 1);
    },
    findRecordRowById_: () => rows.find(item => item.Record_ID === 'R-1') || null,
    insertRecords_: (_tab, records) => rows.push(...records.map(item => Object.assign({}, item))),
    updateRecordById_: () => {},
    invalidateTableCache_: () => {},
    writeAuditLog_: () => { throw new Error('audit must not run after failed delete'); }
  });
  const remove = vm.runInNewContext('(' + extract('deleteRecordWithAuditRollbackUnderLock_') + ')', context);
  assert.throws(() => remove('Records', 'Record_ID', 'R-1', 'DELETE', 'Records', {}, before, 'deleted'),
    /injected partial delete failure/);
  assert.deepEqual(rows, [before]);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
  assert.equal(deleteCalls, 1);
});


test('shared delete/audit helper refuses success when the target row remains after delete', () => {
  const before = { Record_ID: 'R-KEEP', Project_ID: 'P-1', Name: 'Keep me' };
  const rows = [Object.assign({}, before)];
  let auditCalls = 0;
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => [],
    deleteRecordsByIds_: () => {},
    findRecordRowById_: () => rows.find(item => item.Record_ID === 'R-KEEP') || null,
    insertRecords_: () => {},
    updateRecordById_: () => {},
    invalidateTableCache_: () => {},
    writeAuditLog_: () => { auditCalls++; }
  });
  const remove = vm.runInNewContext('(' + extract('deleteRecordWithAuditRollbackUnderLock_') + ')', context);
  assert.throws(() => remove('Records', 'Record_ID', 'R-KEEP', 'DELETE', 'Records', {}, before, 'deleted'),
    /Deleted record read-back still found the target row/);
  assert.deepEqual(rows, [before]);
  assert.equal(auditCalls, 0, 'delete audit must not be written when the target still exists');
});

test('shared delete/audit rollback refuses to overwrite a same-ID replacement row', () => {
  const before = { Record_ID: 'R-REPLACED', Project_ID: 'P-1', Name: 'Original' };
  const replacement = { Record_ID: 'R-REPLACED', Project_ID: 'P-2', Name: 'Replacement' };
  const rows = [Object.assign({}, before)];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => [],
    deleteRecordsByIds_: () => {
      rows.splice(0, rows.length, Object.assign({}, replacement));
      throw new Error('injected delete failure after replacement');
    },
    findRecordRowById_: () => rows.find(item => item.Record_ID === 'R-REPLACED') || null,
    insertRecords_: () => { throw new Error('must not insert over a same-ID replacement'); },
    updateRecordById_: () => { throw new Error('must not overwrite a same-ID replacement'); },
    invalidateTableCache_: () => {}
  });
  const remove = vm.runInNewContext('(' + extract('deleteRecordWithAuditRollbackUnderLock_') + ')', context);
  assert.throws(() => remove('Records', 'Record_ID', 'R-REPLACED', 'DELETE', 'Records', {}, before, 'deleted'),
    /automatic rollback was incomplete/);
  assert.deepEqual(rows, [replacement]);
});

test('shared delete/audit helper restores the record and removes only a partially written audit row', () => {
  const before = { Record_ID: 'R-1', Project_ID: 'P-1', Name: 'Keep me' };
  const rows = [Object.assign({}, before)];
  const audits = [{ Audit_ID: 'AUD-OLD', Action: 'DELETE', Module_Name: 'Records', Record_ID: 'R-1' }];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'Records' ? rows : audits;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    },
    findRecordRowById_: () => rows.find(item => item.Record_ID === 'R-1') || null,
    insertRecords_: (_tab, records) => rows.push(...records.map(item => Object.assign({}, item))),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(rows[0], patch),
    invalidateTableCache_: () => {},
    writeAuditLog_: (_ctx, action, module, id) => {
      audits.push({ Audit_ID: 'AUD-NEW', Action: action, Module_Name: module, Record_ID: id });
      throw new Error('injected delete audit flush failure');
    }
  });
  const remove = vm.runInNewContext('(' + extract('deleteRecordWithAuditRollbackUnderLock_') + ')', context);
  assert.throws(() => remove('Records', 'Record_ID', 'R-1', 'DELETE', 'Records', {}, before, 'deleted'),
    /injected delete audit flush failure/);
  assert.deepEqual(rows, [before]);
  assert.deepEqual(audits.map(item => item.Audit_ID), ['AUD-OLD']);
});


test('shared save/audit helper reports incomplete rollback when the before-image cannot be restored', () => {
  const before = { Record_ID: 'R-2', Project_ID: 'P-1', Name: 'Before', Status: 'Draft' };
  const row = Object.assign({}, before);
  let writes = 0;
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => [],
    updateRecordById_: (_tab, _field, _id, updates) => {
      writes++;
      if (writes === 1) {
        Object.assign(row, updates);
        throw new Error('injected primary write failure');
      }
      throw new Error('injected compensation failure');
    },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: () => {},
    writeAuditLog_: () => { throw new Error('audit must not run'); }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /automatic rollback was incomplete.*injected compensation failure/);
  assert.equal(row.Name, 'After');
  assert.equal(writes, 2);
});

test('shared delete/audit helper reports incomplete rollback when a partially deleted row cannot be reinserted', () => {
  const before = { Record_ID: 'R-3', Project_ID: 'P-1', Name: 'Preserve me' };
  const rows = [Object.assign({}, before)];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => [],
    deleteRecordsByIds_: (tab) => {
      if (tab === 'Records') {
        rows.splice(0, rows.length);
        throw new Error('injected partial delete failure');
      }
    },
    findRecordRowById_: () => rows.find(row => row.Record_ID === 'R-3') || null,
    insertRecords_: () => { throw new Error('injected restore insert failure'); },
    updateRecordById_: () => {},
    invalidateTableCache_: () => {},
    writeAuditLog_: () => { throw new Error('audit must not run'); }
  });
  const remove = vm.runInNewContext('(' + extract('deleteRecordWithAuditRollbackUnderLock_') + ')', context);
  assert.throws(() => remove('Records', 'Record_ID', 'R-3', 'DELETE', 'Records', {}, before, 'deleted'),
    /automatic rollback was incomplete.*injected restore insert failure/);
  assert.equal(rows.length, 0);
});


test('shared save/audit helper exposes its exact prior audit IDs to compound transaction callers', () => {
  const rows = [];
  const audits = [
    { Audit_ID: 'AUD-OLD', Action: 'CREATE', Module_Name: 'Quality_Management', Record_ID: 'QACC-1' }
  ];
  const metadata = {};
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'QACC-1';
      rows.push(Object.assign({}, record));
      return 'QACC-1';
    },
    getTableRecords_: () => audits,
    writeAuditLog_: (_ctx, action, module, id) => {
      audits.push({ Audit_ID: 'AUD-NEW', Action: action, Module_Name: module, Record_ID: id });
    },
    invalidateTableCache_: () => {}
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  const id = save('QualityAcceptance', 'Acceptance_ID', { Acceptance_ID: '' }, false, null,
    'QACC', 6, {}, 'CREATE', 'UPDATE', 'Quality_Management', 'created', 'updated',
    undefined, undefined, undefined, metadata);
  assert.equal(id, 'QACC-1');
  assert.deepEqual(Array.from(metadata.priorAuditIds), ['AUD-OLD']);
  assert.deepEqual(audits.map(row => row.Audit_ID), ['AUD-OLD', 'AUD-NEW']);
});


test('shared save/audit rollback preserves unrelated concurrent edits', () => {
  const before = { Record_ID: 'R-4', Project_ID: 'P-1', Name: 'Before', Status: 'Draft', Notes: 'original' };
  const row = Object.assign({}, before);
  const audits = [];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(row, patch),
    writeAuditLog_: () => { row.Notes = 'concurrent edit'; throw new Error('injected audit failure'); },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: (_tab, field, ids) => {
      for (let i = audits.length - 1; i >= 0; i--) if (ids.map(String).includes(String(audits[i][field]))) audits.splice(i, 1);
    }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After', Status: 'Approved' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'), /injected audit failure/);
  assert.equal(row.Name, 'Before');
  assert.equal(row.Status, 'Draft');
  assert.equal(row.Notes, 'concurrent edit');
});

test('shared save/audit rollback refuses to overwrite an unexpected transaction-field edit', () => {
  const before = { Record_ID: 'R-5', Project_ID: 'P-1', Name: 'Before', Status: 'Draft' };
  const row = Object.assign({}, before);
  const audits = [];
  const context = Object.assign(lockContext(), {
    getTableRecords_: () => audits,
    findRecordRowById_: () => Object.assign({}, row),
    updateRecordById_: (_tab, _field, _id, patch) => Object.assign(row, patch),
    writeAuditLog_: () => { row.Status = 'Suspended'; throw new Error('injected audit failure'); },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: () => {}
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'After', Status: 'Approved' }, true, before,
    'REC', 3, {}, 'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /automatic rollback was incomplete.*changed outside the expected transaction after-image/);
  assert.equal(row.Status, 'Suspended');
  assert.equal(row.Name, 'After');
});

test('shared create/audit rollback refuses to delete a row changed after insertion', () => {
  const rows = [];
  const audits = [];
  const context = Object.assign(lockContext(), {
    insertRecordWithGeneratedId_: (_tab, idField, _prefix, _pad, record) => {
      record[idField] = 'R-6';
      rows.push(Object.assign({}, record));
      return 'R-6';
    },
    findRecordRowById_: (_tab, _field, id) => rows.find(item => item.Record_ID === id) || null,
    getTableRecords_: () => audits,
    writeAuditLog_: () => { rows[0].Name = 'concurrent replacement'; throw new Error('injected audit failure'); },
    invalidateTableCache_: () => {},
    deleteRecordsByIds_: (tab, field, ids) => {
      const target = tab === 'AuditLogs' ? audits : rows;
      for (let i = target.length - 1; i >= 0; i--) if (ids.map(String).includes(String(target[i][field]))) target.splice(i, 1);
    }
  });
  const save = vm.runInNewContext('(' + extract('saveRecordAndAuditUnderLock_') + ')', context);
  assert.throws(() => save('Records', 'Record_ID', { Name: 'New' }, false, null, 'REC', 3, {},
    'CREATE', 'UPDATE', 'Records', 'created', 'updated'),
    /automatic rollback was incomplete.*no longer matches the transaction insert image/);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Name, 'concurrent replacement');
});
