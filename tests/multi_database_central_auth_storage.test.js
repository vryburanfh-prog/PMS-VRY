'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const authorizationSource = fs.readFileSync(
  path.join(__dirname, '..', 'SOURCE_CODE', 'MultiDatabaseAuthorization.gs'),
  'utf8'
);

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = authorizationSource.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = authorizationSource.indexOf('\nfunction ', start + 10);
  return authorizationSource.slice(start, next < 0 ? authorizationSource.length : next);
}

const helperNames = [
  'getPmsCentralAuthWritableTable_',
  'withPmsCentralAuthWriteLock_',
  'insertPmsCentralAuthRecord_',
  'updatePmsCentralAuthRecordById_',
  'deletePmsCentralAuthRecordsByIds_',
  'writePmsCentralAuthenticationAudit_'
];
const helperSource = helperNames.map(extractFunction).join('\n');

const CREDENTIAL_HEADERS = [
  'Credential_ID', 'User_ID', 'Username', 'Password_Salt', 'Password_Hash',
  'Is_Active', 'Failed_Attempts', 'Locked_Until', 'Created_At', 'Updated_At'
];
const SESSION_HEADERS = [
  'Session_ID', 'Token_Hash', 'User_ID', 'Username', 'Identity_Email',
  'Auth_Method', 'Created_At', 'Expires_At', 'Revoked_At'
];
const AUDIT_HEADERS = [
  'Audit_ID', 'Timestamp', 'User_Email', 'User_Name', 'Action', 'Module_Name',
  'Record_ID', 'Previous_Value', 'Updated_Value', 'Reason_For_Change',
  'Project_ID', 'Project_Database_ID', 'Entity_Type', 'Operation_ID',
  'Event_ID', 'Outcome', 'Correlation_ID'
];

function createSheet(name, headers, records) {
  const grid = [headers.slice()];
  (records || []).forEach(record => grid.push(headers.map(header => record[header] === undefined ? '' : record[header])));
  return {
    name,
    grid,
    getLastColumn() { return this.grid[0].length; },
    getLastRow() { return this.grid.length; },
    getRange(row, column, numRows, numColumns) {
      const sheet = this;
      return {
        getDisplayValues() {
          return Array.from({ length: numRows }, (_, r) =>
            Array.from({ length: numColumns }, (_, c) => {
              const value = sheet.grid[row - 1 + r] && sheet.grid[row - 1 + r][column - 1 + c];
              return value === undefined || value === null ? '' : String(value);
            })
          );
        },
        getValues() {
          return Array.from({ length: numRows }, (_, r) =>
            Array.from({ length: numColumns }, (_, c) =>
              sheet.grid[row - 1 + r] ? sheet.grid[row - 1 + r][column - 1 + c] : ''
            )
          );
        },
        setValues(values) {
          values.forEach((sourceRow, r) => {
            const targetRow = row - 1 + r;
            while (sheet.grid.length <= targetRow) sheet.grid.push(Array(sheet.grid[0].length).fill(''));
            sourceRow.forEach((value, c) => { sheet.grid[targetRow][column - 1 + c] = value; });
          });
        }
      };
    },
    deleteRow(rowNumber) { this.grid.splice(rowNumber - 1, 1); }
  };
}

function createHarness(options) {
  const opts = options || {};
  const sheets = {
    Auth_Credentials: createSheet('Auth_Credentials', opts.credentialHeaders || CREDENTIAL_HEADERS, opts.credentials || []),
    Auth_Sessions: createSheet('Auth_Sessions', SESSION_HEADERS, opts.sessions || []),
    Audit_Logs: createSheet('Audit_Logs', AUDIT_HEADERS, opts.audit || [])
  };
  if (opts.missingTable) delete sheets[opts.missingTable];

  const spreadsheet = {
    getSheetByName(name) { return sheets[name] || null; }
  };
  const centralContext = { kind: 'CENTRAL', spreadsheetId: 'CENTRAL-DB', spreadsheet };
  let lockHeld = false;
  let lockAcquires = 0;
  const lock = {
    hasLock() { return lockHeld; },
    waitLock(timeout) {
      assert.equal(timeout, 10000);
      if (lockHeld) throw new Error('UNEXPECTED_NESTED_SCRIPT_LOCK');
      lockHeld = true;
      lockAcquires++;
    },
    releaseLock() { lockHeld = false; }
  };

  const globalThis = {
    redactAuditValue_(value) {
      if (Array.isArray(value)) return value.map(item => this.redactAuditValue_(item));
      if (value && typeof value === 'object') {
        const output = {};
        Object.keys(value).forEach(key => {
          output[key] = /password|salt|hash|token|secret|credential/i.test(key)
            ? '[REDACTED]' : this.redactAuditValue_(value[key]);
        });
        return output;
      }
      return value;
    },
    getNowTimestamp_() { return '2026-12-26 23:00:00'; }
  };

  const manifest = {
    tabs: [
      { name: 'Auth_Credentials', headers: CREDENTIAL_HEADERS },
      { name: 'Auth_Sessions', headers: SESSION_HEADERS },
      { name: 'Audit_Logs', headers: AUDIT_HEADERS }
    ]
  };
  const getRecords = (context, tableName) => {
    assert.equal(context, centralContext);
    const sheet = sheets[tableName];
    if (!sheet) throw new Error('DATABASE_TABLE_UNAVAILABLE:' + tableName);
    const headers = sheet.grid[0];
    return sheet.grid.slice(1).map((row, index) => {
      if (row.every(value => value === '' || value === null)) return null;
      const record = { _rowIndex: index + 2 };
      headers.forEach((header, column) => { record[header] = row[column]; });
      return record;
    }).filter(Boolean);
  };

  const api = new Function(
    'assertPmsDatabaseContext_',
    'getPmsDatabaseRoleManifest_',
    'LockService',
    'getPmsContextTableRecords_',
    'globalThis',
    helperSource + '\nreturn {' + helperNames.map(name => name + ':' + name).join(',') + '};'
  )(
    (context, role) => {
      assert.equal(context, centralContext);
      assert.equal(context.kind, role);
      return context;
    },
    role => {
      assert.equal(role, 'CENTRAL');
      return manifest;
    },
    { getScriptLock() { return lock; } },
    getRecords,
    globalThis
  );
  Object.assign(globalThis, api);
  return { api, globalThis, centralContext, sheets, getLockState: () => lockHeld, getLockAcquires: () => lockAcquires };
}

test('CENTRAL writable-table boundary allows only auth-owned tables and validates exact headers', () => {
  const harness = createHarness();
  assert.equal(harness.api.getPmsCentralAuthWritableTable_(harness.centralContext, 'Auth_Credentials').sheet,
    harness.sheets.Auth_Credentials);
  assert.throws(
    () => harness.api.getPmsCentralAuthWritableTable_(harness.centralContext, 'Users'),
    /CENTRAL_AUTH_TABLE_NOT_ALLOWED/
  );

  const broken = createHarness({ credentialHeaders: CREDENTIAL_HEADERS.slice(0, -1) });
  assert.throws(
    () => broken.api.getPmsCentralAuthWritableTable_(broken.centralContext, 'Auth_Credentials'),
    /CENTRAL_AUTH_HEADER_COUNT_MISMATCH/
  );
});

test('missing CENTRAL auth table fails without creating or repairing it', () => {
  const harness = createHarness({ missingTable: 'Auth_Sessions' });
  assert.throws(
    () => harness.api.getPmsCentralAuthWritableTable_(harness.centralContext, 'Auth_Sessions'),
    /CENTRAL_AUTH_TABLE_UNAVAILABLE/
  );
  assert.equal(harness.sheets.Auth_Sessions, undefined);
});

test('CENTRAL append allocates the next ID and serializes ID allocation with the append', () => {
  const harness = createHarness({
    credentials: [
      { Credential_ID: 'CRD-00002', User_ID: 'USR-002', Username: 'existing', Is_Active: 'TRUE' }
    ]
  });
  const inserted = harness.api.insertPmsCentralAuthRecord_(
    harness.centralContext,
    'Auth_Credentials',
    { User_ID: 'USR-003', Username: 'new.user', Is_Active: 'TRUE' },
    { idColumn: 'Credential_ID', prefix: 'CRD', padLength: 5 }
  );
  assert.equal(inserted.Credential_ID, 'CRD-00003');
  assert.equal(harness.sheets.Auth_Credentials.grid.length, 3);
  assert.equal(harness.getLockAcquires(), 1);
  assert.equal(harness.getLockState(), false);
});

test('CENTRAL append rejects duplicate IDs and fields outside the V2 manifest', () => {
  const harness = createHarness({
    sessions: [{ Session_ID: 'SES-000001', Token_Hash: 'hash-1', User_ID: 'USR-001' }]
  });
  assert.throws(
    () => harness.api.insertPmsCentralAuthRecord_(
      harness.centralContext, 'Auth_Sessions',
      { Session_ID: 'SES-000001', Token_Hash: 'hash-2' },
      { idColumn: 'Session_ID', prefix: 'SES', padLength: 6 }
    ),
    /CENTRAL_AUTH_RECORD_ID_DUPLICATE/
  );
  assert.throws(
    () => harness.api.insertPmsCentralAuthRecord_(
      harness.centralContext, 'Auth_Sessions',
      { Session_ID: 'SES-000002', Unsupported_Field: 'x' }
    ),
    /CENTRAL_AUTH_FIELD_NOT_IN_SCHEMA/
  );
  assert.equal(harness.sheets.Auth_Sessions.grid.length, 2);
});

test('CENTRAL update changes one exact row and rejects missing or duplicate record IDs', () => {
  const harness = createHarness({
    credentials: [
      { Credential_ID: 'CRD-00001', User_ID: 'USR-001', Failed_Attempts: 2, Locked_Until: '' },
      { Credential_ID: 'CRD-00002', User_ID: 'USR-002', Failed_Attempts: 0, Locked_Until: '' }
    ]
  });
  const result = harness.api.updatePmsCentralAuthRecordById_(
    harness.centralContext, 'Auth_Credentials', 'Credential_ID', 'CRD-00001',
    { Failed_Attempts: 3, Locked_Until: '2026-12-26T23:15:00.000Z' }
  );
  assert.equal(result.previous.Failed_Attempts, 2);
  assert.equal(result.updated.Failed_Attempts, 3);
  assert.equal(harness.sheets.Auth_Credentials.grid[1][6], 3);
  assert.equal(harness.sheets.Auth_Credentials.grid[2][6], 0);
  assert.throws(
    () => harness.api.updatePmsCentralAuthRecordById_(harness.centralContext, 'Auth_Credentials', 'Credential_ID', 'MISSING', { Is_Active: 'FALSE' }),
    /CENTRAL_AUTH_RECORD_MISSING_OR_DUPLICATE/
  );
});

test('CENTRAL delete removes only the selected auth IDs and preserves unrelated rows', () => {
  const harness = createHarness({
    sessions: [
      { Session_ID: 'SES-1', User_ID: 'USR-1' },
      { Session_ID: 'SES-2', User_ID: 'USR-2' },
      { Session_ID: 'SES-3', User_ID: 'USR-1' }
    ]
  });
  const result = harness.api.deletePmsCentralAuthRecordsByIds_(
    harness.centralContext, 'Auth_Sessions', 'Session_ID', ['SES-1', 'SES-3']
  );
  assert.equal(result.deletedCount, 2);
  assert.deepEqual(result.deletedIds.sort(), ['SES-1', 'SES-3']);
  assert.deepEqual(harness.sheets.Auth_Sessions.grid.slice(1).map(row => row[0]), ['SES-2']);
});

test('CENTRAL authentication audit uses the central ID sequence and recursively redacts sensitive values', () => {
  const harness = createHarness();
  const audit = harness.api.writePmsCentralAuthenticationAudit_(
    harness.centralContext,
    { user: { email: 'user@example.com', fullName: 'User One' } },
    'LOGIN',
    'USR-001',
    null,
    { Auth_Method: 'PASSWORD', Password_Hash: 'secret-hash', Token: 'raw-token' },
    'Password login'
  );
  assert.equal(audit.Audit_ID, 'AUD-00001');
  const row = harness.sheets.Audit_Logs.grid[1];
  assert.equal(row[AUDIT_HEADERS.indexOf('User_Email')], 'user@example.com');
  const updated = JSON.parse(row[AUDIT_HEADERS.indexOf('Updated_Value')]);
  assert.equal(updated.Password_Hash, '[REDACTED]');
  assert.equal(updated.Token, '[REDACTED]');
  assert.equal(row[AUDIT_HEADERS.indexOf('Module_Name')], 'Authentication');
  assert.equal(row[AUDIT_HEADERS.indexOf('Operation_ID')], '');
});


test('CENTRAL append enforces case-insensitive username and exact bearer-token-hash uniqueness inside the write operation', () => {
  const harness = createHarness({
    credentials: [{ Credential_ID: 'CRD-00001', User_ID: 'USR-001', Username: 'Existing.User' }],
    sessions: [{ Session_ID: 'SES-000001', User_ID: 'USR-001', Token_Hash: 'TOKEN-HASH-1' }]
  });
  assert.throws(
    () => harness.api.insertPmsCentralAuthRecord_(
      harness.centralContext, 'Auth_Credentials',
      { User_ID: 'USR-002', Username: ' existing.user ' },
      { idColumn: 'Credential_ID', prefix: 'CRD', padLength: 5 }
    ),
    /CENTRAL_AUTH_USERNAME_DUPLICATE/
  );
  assert.throws(
    () => harness.api.insertPmsCentralAuthRecord_(
      harness.centralContext, 'Auth_Sessions',
      { User_ID: 'USR-002', Token_Hash: 'TOKEN-HASH-1' },
      { idColumn: 'Session_ID', prefix: 'SES', padLength: 6 }
    ),
    /CENTRAL_AUTH_TOKEN_HASH_DUPLICATE/
  );
  assert.equal(harness.sheets.Auth_Credentials.grid.length, 2);
  assert.equal(harness.sheets.Auth_Sessions.grid.length, 2);
});
