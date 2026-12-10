'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json'), 'utf8'));
const databaseSource = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
const runtimeSchemaSource = fs.readFileSync(path.join(root, 'DatabaseSchemaManifest.gs'), 'utf8');

function sourceTabInventory() {
  const match = databaseSource.match(/TABS:\s*\{([\s\S]*?)\n\s*\}\s*\n\s*\};/);
  assert.ok(match, 'DB_CONFIG.TABS must be declared');
  return [...match[1].matchAll(/([A-Z0-9_]+):\s*'([^']+)'/g)]
    .map(item => ({ tableKey: item[1], sheetName: item[2] }));
}

test('Phase 1–5 schema inventory covers every current DB_CONFIG tab exactly once', () => {
  const source = sourceTabInventory();
  assert.equal(source.length, 44);
  const dbConfigTables = manifest.tables.filter(item => !item.auxiliary)
    .concat(manifest.optionalCompatibilityTabs || [])
    .map(item => ({ tableKey: item.tableKey, sheetName: item.sheetName }))
    .sort((a, b) => a.tableKey.localeCompare(b.tableKey));
  assert.deepEqual(dbConfigTables, source.slice().sort((a, b) => a.tableKey.localeCompare(b.tableKey)));
  assert.equal(manifest.summary.dbConfigTabs, source.length);
  assert.equal(manifest.summary.auxiliaryTabs, 3);
  assert.deepEqual(manifest.tables.filter(item => item.auxiliary).map(item => item.sheetName).sort(),
    ['Client_Presentations', 'Escalations', 'PMO_Snapshots'].sort());
  assert.equal(new Set(manifest.tables.map(item => item.tableKey)).size, manifest.tables.length);
});

function createMasterSpreadsheetResolver(properties, spreadsheetApi, effectiveEmail) {
  const match = databaseSource.match(/^function getMasterSpreadsheet_\(\) \{[\s\S]*?^\}/m);
  assert.ok(match, 'getMasterSpreadsheet_ must exist');
  return vm.runInNewContext('(' + match[0] + ')', {
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: key => properties[key] || '' })
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => effectiveEmail || '' }) },
    SpreadsheetApp: spreadsheetApi
  });
}

test('explicit database binding uses the exact spreadsheet under the accessing user identity', () => {
  const id = '1A2B3C4D5E6F7G8H9I0J1234567890abcdef';
  const database = { getId: () => id };
  let activeCalls = 0;
  const resolver = createMasterSpreadsheetResolver({
    PM_DATABASE_SPREADSHEET_ID: id,
    PM_DATABASE_BINDING_OWNER_EMAIL: 'owner@example.test'
  }, {
    openById: supplied => { assert.equal(supplied, id); return database; },
    getActiveSpreadsheet: () => { activeCalls++; return null; }
  }, 'OWNER@example.test');
  assert.equal(resolver(), database);
  assert.equal(activeCalls, 0, 'configured database binding must not fall back to the container spreadsheet');
});

test('configured database binding is not restricted by the deploying-owner property', () => {
  const id = '1A2B3C4D5E6F7G8H9I0J1234567890abcdef';
  let openCalls = 0;
  let activeCalls = 0;
  const resolver = createMasterSpreadsheetResolver({
    PM_DATABASE_SPREADSHEET_ID: id,
    PM_DATABASE_BINDING_OWNER_EMAIL: 'owner@example.test'
  }, {
    openById: () => { openCalls++; return { getId: () => id }; },
    getActiveSpreadsheet: () => { activeCalls++; return { getId: () => 'other' }; }
  }, 'another-user@example.test');
  assert.equal(resolver().getId(), id);
  assert.equal(openCalls, 1, 'the accessing user attempts to open the configured spreadsheet');
  assert.equal(activeCalls, 0, 'a configured target must not fall back to the active container');
});

test('configured database binding never falls back when openById fails or returns a different spreadsheet', () => {
  const id = '1A2B3C4D5E6F7G8H9I0J1234567890abcdef';
  const properties = {
    PM_DATABASE_SPREADSHEET_ID: id,
    PM_DATABASE_BINDING_OWNER_EMAIL: 'owner@example.test'
  };
  let activeCalls = 0;
  const unavailable = createMasterSpreadsheetResolver(properties, {
    openById: () => { throw new Error('not found'); },
    getActiveSpreadsheet: () => { activeCalls++; return { getId: () => id }; }
  }, 'owner@example.test');
  assert.throws(() => unavailable(), /could not be opened by the current Apps Script user/i);
  const wrongIdentity = createMasterSpreadsheetResolver(properties, {
    openById: () => ({ getId: () => 'another-spreadsheet-id-123456' }),
    getActiveSpreadsheet: () => { activeCalls++; return { getId: () => id }; }
  }, 'owner@example.test');
  assert.throws(() => wrongIdentity(), /identity mismatch.*No fallback/i);
  assert.equal(activeCalls, 0);
});

test('active container fallback is used only when no explicit database binding is configured', () => {
  const container = { getId: () => 'container-spreadsheet' };
  let openCalls = 0;
  const resolver = createMasterSpreadsheetResolver({}, {
    openById: () => { openCalls++; return null; },
    getActiveSpreadsheet: () => container
  }, '');
  assert.equal(resolver(), container);
  assert.equal(openCalls, 0);
});

test('missing active container and missing explicit binding fail with a WebApp binding instruction', () => {
  const resolver = createMasterSpreadsheetResolver({}, {
    openById: () => null,
    getActiveSpreadsheet: () => null
  }, '');
  assert.throws(() => resolver(), /Configure the explicit TEST database spreadsheet ID/i);
});

test('Apps Script runtime schema projection matches the canonical JSON manifest exactly', () => {
  const match = runtimeSchemaSource.match(/const PMS_DATABASE_SCHEMA_MANIFEST_ = ([\s\S]*);\s*$/);
  assert.ok(match, 'runtime database schema projection must be declared');
  const runtime = vm.runInNewContext('(' + match[1] + ')');
  const expectedTables = manifest.tables
    .filter(item => item.freshInitializationRequired !== false)
    .map(item => ({ tableKey: item.tableKey, sheetName: item.sheetName, headers: item.headers }));
  const expectedOptional = manifest.optionalCompatibilityTabs
    .map(item => ({ tableKey: item.tableKey, sheetName: item.sheetName, reason: item.reason }));
  assert.equal(runtime.manifestVersion, manifest.manifestVersion);
  assert.equal(runtime.authoritativeForFreshInitialization, manifest.authoritativeForFreshInitialization);
  assert.deepEqual(JSON.parse(JSON.stringify(runtime.architecture)), manifest.architecture);
  assert.deepEqual(JSON.parse(JSON.stringify(runtime.tables)), expectedTables);
  assert.deepEqual(JSON.parse(JSON.stringify(runtime.optionalCompatibilityTabs)), expectedOptional);
  assert.deepEqual(JSON.parse(JSON.stringify(runtime.seedPolicy)), {
    rolePermissions: 'seed-default-role-permission-matrix',
    users: 'empty-until-owner-only-first-administrator-bootstrap',
    systemSettings: 'headers-only-no-seed',
    projectCalendars: 'headers-only-no-default-calendar-record',
    businessAndOperationalTables: 'empty',
    historyAndAuditTables: 'empty-at-initialization'
  });
});

test('fresh initialization remains blocked until the logical hierarchy has canonical physical storage', () => {
  assert.equal(manifest.status, 'HIERARCHY_STORAGE_ALIGNMENT_PENDING');
  assert.equal(manifest.authoritativeForFreshInitialization, false);
  assert.equal(manifest.architecture.executionHierarchyRules.storageAlignmentStatus, 'PENDING');
  assert.deepEqual(manifest.architecture.executionHierarchyRules.requiredStorageMapping, {
    Project: 'Projects / Project_ID', Module: 'Modules / Module_ID', Activity: 'Activities / Activity_ID',
    Task: 'Tasks / Task_ID', 'Sub-Task': 'Sub_Tasks / Sub_Task_ID'
  });
  assert.equal(manifest.liveDatabaseMutationAuthorized, false);
  assert.equal(manifest.summary.requiredFreshInitializationHeaderGaps, 0);
  assert.deepEqual(manifest.unresolvedRequiredHeaderTables, []);
  assert.equal(manifest.summary.legacyOrPartialHeaderDefinitions, 0);
  assert.equal(manifest.summary.sourceFirstReconciledTables, 18);
  const requiredTables = manifest.tables.filter(item => item.freshInitializationRequired !== false);
  assert.equal(requiredTables.length, 47);
  assert.ok(requiredTables.every(item => Array.isArray(item.headers) && item.headers.length > 0),
    'every required fresh-initialization table must have an ordered header array');
  const optionalCompatibility = manifest.optionalCompatibilityTabs;
  assert.deepEqual(optionalCompatibility, []);
  assert.equal(manifest.summary.optionalCompatibilityTablesWithoutFreshHeader, 0);
  assert.equal(manifest.summary.databaseTabs, 47);
  assert.equal(manifest.summary.dbConfigTabs, 44);
  assert.match(manifest.statusReason, /persisted table names.*legacy storage mappings/i);
  assert.match(manifest.sourceOfTruthPolicy, /current Apps Script source and its persisted-data contracts define the authoritative schema/i);
  assert.match(manifest.sourceOfTruthPolicy, /Google Sheets must adapt to this canonical schema/i);
  assert.match(manifest.sourceOfTruthPolicy, /does not authorize binding, repointing, migrating, or modifying/i);
});

function sourceObjectFields(source, functionName, variableName, assignmentOnly) {
  const marker = 'function ' + functionName + '(';
  const functionStart = source.indexOf(marker);
  assert.notEqual(functionStart, -1, 'missing source function ' + functionName);
  const afterStart = source.slice(functionStart);
  const nextFunction = afterStart.slice(marker.length).search(/^function\s+[A-Za-z0-9_$]+\s*\(/m);
  const body = afterStart.slice(0, nextFunction < 0 ? afterStart.length : marker.length + nextFunction);
  const assignment = assignmentOnly
    ? new RegExp('\\b' + variableName + '\\s*=\\s*\\{')
    : new RegExp('(?:const|let|var)\\s+' + variableName + '\\s*=\\s*\\{');
  const match = assignment.exec(body);
  assert.ok(match, 'missing ' + variableName + ' object in ' + functionName);
  const open = body.indexOf('{', match.index);
  let depth = 0;
  let quote = null;
  let escaped = false;
  const fields = [];
  for (let i = open; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (depth === 1 && /[A-Za-z_$]/.test(ch) &&
        (i === open + 1 || !/[A-Za-z0-9_$.]/.test(body[i - 1]))) {
      const key = body.slice(i).match(/^([A-Za-z_$][A-Za-z0-9_$]*)\s*:/);
      if (key) fields.push(key[1]);
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  return [...new Set(fields)];
}

function sourceRegistryFields(html, registryName) {
  const start = html.indexOf('const REGISTRY_SCHEMAS = {');
  assert.notEqual(start, -1, 'REGISTRY_SCHEMAS must exist');
  const end = html.indexOf('function openControlsRegistryModule', start);
  assert.ok(end > start, 'REGISTRY_SCHEMAS must terminate before its renderer');
  const block = html.slice(start, end);
  const entryStart = block.indexOf("'" + registryName + "': {");
  assert.notEqual(entryStart, -1, 'missing UI registry ' + registryName);
  const rest = block.slice(entryStart);
  const nextEntry = rest.slice(1).search(/^\s*'[A-Za-z ]+':\s*\{/m);
  const entry = nextEntry < 0 ? rest : rest.slice(0, nextEntry + 1);
  return [...entry.matchAll(/\{\s*name:\s*'([^']+)'/g)].map(match => match[1]);
}

test('all 18 required legacy-gap tables now match source-derived field contracts and ordered headers', () => {
  const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const metadata = key => manifest.tables.find(item => item.tableKey === key).changeSetMetadataHeaders || [];
  const appendMetadata = (fields, key) => fields.concat(metadata(key).filter(field => !fields.includes(field)));
  const registry = {
    Milestones: ['MILESTONES', 'Milestone_ID'],
    Deliverables: ['DELIVERABLES', 'Deliverable_ID'],
    Permits: ['PERMITS', 'Permit_ID'],
    Risks: ['RISKS', 'Risk_ID'],
    Issues: ['ISSUES', 'Issue_ID'],
    Repository: ['REPOSITORY', 'Repository_ID'],
    Approvals: ['APPROVALS', 'Approval_ID']
  };
  const expected = {
    USERS: sourceObjectFields(code, 'apiCreateUser', 'newUser', true),
    SYSTEM_SETTINGS: ['Setting_Key', 'Setting_Value'],
    PROJECTS: sourceObjectFields(code, 'apiCreateProject', 'record'),
    MAIN_WBS: appendMetadata(sourceObjectFields(code, 'apiSaveMainWbs', 'record'), 'MAIN_WBS'),
    ACTIVITIES: appendMetadata(sourceObjectFields(code, 'apiSaveActivity', 'record'), 'ACTIVITIES'),
    DEPENDENCIES: sourceObjectFields(code, 'apiSaveExecutionDependency', 'record'),
    PROGRESS_UPDATES: sourceObjectFields(code, 'apiSaveProgressLog', 'record'),
    WEEKLY_REPORTS: sourceObjectFields(code, 'apiSaveWeeklyReport', 'record'),
    TEAM_WORKLOAD: appendMetadata(sourceObjectFields(code, 'apiSaveTeamWorkloadAssignment', 'record'), 'TEAM_WORKLOAD'),
    PROCUREMENT: sourceObjectFields(code, 'apiSaveProcurementItem', 'record'),
    FINANCIAL: appendMetadata(sourceObjectFields(code, 'apiSaveFinancialItem', 'record'), 'FINANCIAL')
  };
  for (const [uiKey, [tableKey, idField]] of Object.entries(registry)) {
    let fields = [idField, 'Project_ID', ...sourceRegistryFields(html, uiKey)];
    if (uiKey === 'Risks') {
      const impactIndex = fields.indexOf('Impact_Level');
      fields.splice(impactIndex + 1, 0, 'Risk_Rating');
      fields = appendMetadata(fields, tableKey);
    }
    expected[tableKey] = fields;
  }

  for (const [tableKey, headers] of Object.entries(expected)) {
    const table = manifest.tables.find(item => item.tableKey === tableKey);
    assert.ok(table, 'missing manifest table ' + tableKey);
    assert.deepEqual(table.headers, headers, tableKey + ' headers differ from current source contract');
    assert.equal(new Set(table.headers).size, table.headers.length, tableKey + ' has duplicate canonical headers');
  }

  const users = manifest.tables.find(item => item.tableKey === 'USERS');
  assert.ok(users.additiveHeaders.includes('Role_ID'));
  assert.ok(users.additiveHeaders.includes('Department_Or_Team'));
  assert.ok(users.additiveHeaders.includes('Assigned_Project_IDs'));
  assert.ok(!users.headers.includes('Assigned_Project_IDs'),
    'legacy Assigned_Project_IDs is a migration input, not a fresh-database field');
  const settings = manifest.tables.find(item => item.tableKey === 'SYSTEM_SETTINGS');
  assert.equal(settings.operationalDataPolicy, 'headers-only-no-seed');

  const configMatch = code.match(/const CONTROLS_REGISTRY_CONFIG = \{([\s\S]*?)\n\};/);
  assert.ok(configMatch, 'server-side CONTROLS_REGISTRY_CONFIG must exist');
  const configKeys = [...configMatch[1].matchAll(/^\s*([A-Za-z]+):\s*\{\s*idCol:\s*'([^']+)'/gm)]
    .map(match => [match[1], match[2]]);
  assert.deepEqual(configKeys.map(entry => entry[0]).sort(), Object.keys(registry).sort());
  for (const [name, [tableKey, idField]] of Object.entries(registry)) {
    assert.ok(configKeys.some(entry => entry[0] === name && entry[1] === idField),
      'server registry ID mapping differs for ' + name);
    const table = manifest.tables.find(item => item.tableKey === tableKey);
    assert.ok(table.headers.includes(idField));
  }
});

test('newer architecture tables are represented, including EVM, governance, change sets and idempotency', () => {
  const keys = new Set(manifest.tables.map(item => item.tableKey));
  [
    'PROJECTS','BASELINES','MAIN_WBS','ACTIVITIES','SUB_ACTIVITIES','TASKS','PROJECT_CALENDARS',
    'CHANGE_REQUESTS','CHANGE_APPROVALS','UNIFIED_ACTIONS','MEETINGS',
    'DOCUMENT_REGISTER','QUALITY_INSPECTIONS','QUALITY_NCR','QUALITY_ACTIONS',
    'QUALITY_ACCEPTANCE','EVM_COST_BASELINES','EVM_EARNED_VALUE_EVIDENCE',
    'EVM_ACTUAL_COSTS','EVM_PERIOD_SNAPSHOTS','EVM_PERIOD_CONTROLS',
    'CHANGE_SET_JOURNAL','API_REQUEST_LEDGER'
  ].forEach(key => assert.ok(keys.has(key), 'missing schema table ' + key));
});

test('all declared header arrays and additive extensions have unique non-empty field names', () => {
  for (const table of manifest.tables) {
    for (const headers of [table.headers || [], table.additiveHeaders || [], table.changeSetMetadataHeaders || []]) {
      assert.equal(headers.every(header => typeof header === 'string' && header.trim()), true,
        table.tableKey + ' contains an empty/non-string header');
      assert.equal(new Set(headers).size, headers.length, table.tableKey + ' contains duplicate headers');
    }
    assert.ok(table.status, table.tableKey + ' must declare schema completeness status');
  }
});


test('source-defined authentication, escalation, PMO snapshot and client-deck headers match the manifest', () => {
  const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
  const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
  const readArray = (source, name) => {
    const index = source.indexOf(name);
    assert.ok(index >= 0, 'missing header constant ' + name);
    const start = source.indexOf('[', index);
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (quote) { if (escaped) escaped = false; else if (ch === '\\\\') escaped = true; else if (ch === quote) quote = null; continue; }
      if (ch === "'" || ch === '"') quote = ch;
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (!depth) { end = i; break; } }
    }
    return [...source.slice(start, end + 1).matchAll(/['"]([^'"]+)['"]/g)].map(match => match[1]);
  };
  const expectations = [
    ['AUTH_CREDENTIALS', readArray(security, 'AUTH_CREDENTIAL_HEADERS_')],
    ['AUTH_SESSIONS', readArray(security, 'AUTH_SESSION_HEADERS_')],
    ['ESCALATIONS', readArray(code, 'PHASE18_HEADERS_')],
    ['PMO_SNAPSHOTS', readArray(code, 'PHASE19_HEADERS_')],
    ['CLIENT_PRESENTATIONS', readArray(code, 'CLIENT_DECKS_HEADERS_')]
  ];
  for (const [key, headers] of expectations) {
    assert.deepEqual(manifest.tables.find(item => item.tableKey === key).headers, headers, key);
  }
});


test('manifest full and additive headers match every declared Database.gs migration definition', () => {
  const calls = [];
  let offset = 0;
  while ((offset = databaseSource.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.', offset)) >= 0) {
    const match = databaseSource.slice(offset).match(/^ensureSheetAndHeaders\(DB_CONFIG\.TABS\.([A-Z0-9_]+),\s*\[/);
    if (!match) { offset += 10; continue; }
    const tableKey = match[1];
    const start = offset + match[0].length - 1;
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < databaseSource.length; i++) {
      const ch = databaseSource[i];
      if (quote) { if (escaped) escaped = false; else if (ch === '\\\\') escaped = true; else if (ch === quote) quote = null; continue; }
      if (ch === "'" || ch === '"' || ch === '\`') quote = ch;
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (!depth) { end = i; break; } }
    }
    assert.ok(end > start, 'unterminated header array for ' + tableKey);
    const headers = [...databaseSource.slice(start, end + 1).matchAll(/['"]([^'"]+)['"]/g)].map(item => item[1]);
    const tail = databaseSource.slice(end + 1, end + 80);
    const createIfMissing = (tail.match(/,\s*(true|false)\s*\)/) || [])[1] === 'true';
    calls.push({ tableKey, headers, createIfMissing });
    offset = end + 1;
  }
  for (const call of calls) {
    const table = manifest.tables.find(item => item.tableKey === call.tableKey);
    assert.ok(table, 'missing manifest entry for migration table ' + call.tableKey);
    assert.deepEqual(call.createIfMissing ? table.headers : table.additiveHeaders, call.headers,
      call.tableKey + ' migration headers differ from manifest');
  }
});


test('database template copies include auxiliary PMO sheets with source-defined header fallbacks', () => {
  const codeSource = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
  const start = codeSource.indexOf('function apiCreateDatabaseTemplateCopy(');
  assert.ok(start >= 0);
  const body = codeSource.slice(start, start + 10000);
  for (const name of ['Escalations', 'PMO_Snapshots', 'Client_Presentations']) {
    assert.ok(body.includes("name: '" + name + "'"), 'template must include ' + name);
  }
  assert.match(body, /PHASE18_HEADERS_/);
  assert.match(body, /PHASE19_HEADERS_/);
  assert.match(body, /CLIENT_DECKS_HEADERS_/);
  assert.match(body, /var ownsLock = !lock\.hasLock\(\)/);
  assert.match(body, /DATABASE_TEMPLATE_EXPORT/);
  assert.match(body, /writeAuditLog_\(ctx, auditAction/);
  assert.match(body, /DriveApp\.getFileById\(template\.getId\(\)\)\.setTrashed\(true\)/);
  assert.match(body, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS/);
});


test('retired Sub-WBS table and foreign-key fields are absent from the canonical fresh schema', () => {
  assert.deepEqual(manifest.optionalCompatibilityTabs, []);
  assert.equal(manifest.tables.some(item => item.tableKey === 'SUB_WBS'), false);
  assert.equal(manifest.summary.optionalCompatibilityTablesWithoutFreshHeader, 0);
  const headers = manifest.tables.flatMap(item => item.headers || []);
  assert.ok(!headers.includes('Sub_WBS_ID'));
  assert.ok(!headers.includes('Related_Sub_WBS_ID'));
});

test('retired Sub-WBS contract is absent from every active runtime source entry point', () => {
  const runtimeFiles = [
    'Code.gs',
    'Database.gs',
    'DatabaseSchemaManifest.gs',
    'ExecutionHierarchyProgress.gs',
    'WbsDiagnostic.gs',
    'ChangeSet.gs',
    'EVM.gs',
    'Governance.gs',
    'Security.gs',
    'index.html',
    'Presentation.html'
  ];
  for (const file of runtimeFiles) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, /Sub_WBS|Sub WBS|subWbs|legacySubWbs|SUB_WBS|sub_wbs|Related_Sub_WBS_ID/i,
      file + ' must not retain the retired Sub-WBS contract');
  }
  const databaseSource = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');
  assert.doesNotMatch(databaseSource, /SUB_WBS\s*:/);
});

const presentationSource = fs.readFileSync(path.join(root, 'Presentation.html'), 'utf8');
const indexHtmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('canonical hierarchy terminology and physical storage mapping remain aligned', () => {
  assert.deepEqual(manifest.architecture.executionHierarchy,
    ['Project', 'Module', 'Activity', 'Task', 'Sub-Task']);
  assert.deepEqual(manifest.architecture.executionHierarchyRules.internalStorageMapping, {
    Project: 'Projects / Project_ID',
    Module: 'Main_WBS / Main_WBS_ID',
    Activity: 'Activities_Schedule / Activity_ID',
    Task: 'Sub_Activities / Sub_Activity_ID',
    'Sub-Task': 'Tasks / Task_ID'
  });
  for (const html of [presentationSource, indexHtmlSource]) {
    assert.match(html, /Active hierarchy: Project → Module → Activity → Task → Sub-Task/);
    assert.doesNotMatch(html, /Main WBS|Sub-Activity|Sub WBS|Activities Schedule|Sub Activities/);
  }
});
