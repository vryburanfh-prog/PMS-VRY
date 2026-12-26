/**
 * PMS-VRY multi-database trusted configuration and typed contexts.
 *
 * MDB07-03: server-only immutable CENTRAL/PROJECT context primitives.
 * This module never resolves from an active spreadsheet. PROJECT contexts can
 * only be constructed from an already authorized server-side resolution
 * descriptor; the actual authorization/registry resolver is a later increment.
 */

var PMS_CENTRAL_SPREADSHEET_ID_PROPERTY_ = 'PMS_CENTRAL_SPREADSHEET_ID';
var PMS_CENTRAL_CONFIGURATION_VERSION_ = 'PMS_CENTRAL_CONFIG_V1';
var PMS_DATABASE_CONTEXT_BRAND_ = {};
var PMS_PROJECT_AUTHORIZATION_BRAND_ = {};

function readConfiguredPmsCentralSpreadsheetId_() {
  var properties;
  try {
    properties = PropertiesService.getScriptProperties();
  } catch (err) {
    throw new Error('CENTRAL_CONFIG_UNAVAILABLE');
  }
  if (!properties || typeof properties.getProperty !== 'function') {
    throw new Error('CENTRAL_CONFIG_UNAVAILABLE');
  }

  var spreadsheetId = String(
    properties.getProperty(PMS_CENTRAL_SPREADSHEET_ID_PROPERTY_) || ''
  ).trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(spreadsheetId)) {
    throw new Error('CENTRAL_CONFIG_INVALID');
  }
  return spreadsheetId;
}

/** Verify a workbook's exact role tab order and ordered header rows (read-only). */
function assertPmsSpreadsheetMatchesRoleManifest_(spreadsheet, databaseRole) {
  if (!spreadsheet || typeof spreadsheet.getSheets !== 'function' ||
      typeof spreadsheet.getSheetByName !== 'function' ||
      typeof spreadsheet.getId !== 'function') {
    throw new Error('DATABASE_SPREADSHEET_HANDLE_INVALID');
  }

  var manifest = getPmsDatabaseRoleManifest_(databaseRole);
  var expectedNames = manifest.tabs.map(function(tab) { return tab.name; });
  var sheets = spreadsheet.getSheets();
  var actualNames = sheets.map(function(sheet) { return sheet.getName(); });

  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
    throw new Error('DATABASE_ROLE_TAB_ORDER_OR_MEMBERSHIP_MISMATCH');
  }

  manifest.tabs.forEach(function(tab) {
    var sheet = spreadsheet.getSheetByName(tab.name);
    if (!sheet || typeof sheet.getLastColumn !== 'function' || typeof sheet.getRange !== 'function') {
      throw new Error('DATABASE_ROLE_TAB_UNAVAILABLE:' + tab.name);
    }
    var lastColumn = sheet.getLastColumn();
    if (lastColumn !== tab.headers.length) {
      throw new Error('DATABASE_ROLE_HEADER_COUNT_MISMATCH:' + tab.name);
    }
    var actualHeaders = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0]
      .map(function(value) { return String(value == null ? '' : value).trim(); });
    if (JSON.stringify(actualHeaders) !== JSON.stringify(tab.headers)) {
      throw new Error('DATABASE_ROLE_HEADER_ORDER_OR_VALUE_MISMATCH:' + tab.name);
    }
  });

  return manifest;
}

/** Create an unforgeable-in-process, frozen context with non-enumerable fields. */
function createPmsDatabaseContext_(kind, fields) {
  var context = {};
  Object.keys(fields).forEach(function(key) {
    Object.defineProperty(context, key, {
      value: fields[key],
      enumerable: false,
      writable: false,
      configurable: false
    });
  });
  Object.defineProperty(context, '__pmsDatabaseContextBrand__', {
    value: PMS_DATABASE_CONTEXT_BRAND_,
    enumerable: false,
    writable: false,
    configurable: false
  });
  Object.freeze(context);
  return context;
}

/** Reject plain objects, serialized contexts and contexts of the wrong role. */
function assertPmsDatabaseContext_(context, expectedKind) {
  if (!context || typeof context !== 'object' ||
      context.__pmsDatabaseContextBrand__ !== PMS_DATABASE_CONTEXT_BRAND_ ||
      !Object.isFrozen(context)) {
    throw new Error('DATABASE_CONTEXT_UNTRUSTED');
  }
  if (expectedKind && context.kind !== String(expectedKind).toUpperCase()) {
    throw new Error('DATABASE_CONTEXT_ROLE_MISMATCH');
  }
  if (!context.spreadsheet || !context.spreadsheetId) {
    throw new Error('DATABASE_CONTEXT_INCOMPLETE');
  }
  return context;
}

/**
 * Resolve and validate the CENTRAL control-plane workbook from trusted Script
 * Properties. This is required before authentication/assignment reads because
 * those records are centrally owned. No active-workbook fallback is allowed.
 */
function resolveCentralDatabaseContext_() {
  var spreadsheetId = readConfiguredPmsCentralSpreadsheetId_();
  var spreadsheet;
  try {
    spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  } catch (err) {
    throw new Error('CENTRAL_DATABASE_UNAVAILABLE');
  }
  if (!spreadsheet || spreadsheet.getId() !== spreadsheetId) {
    throw new Error('CENTRAL_DATABASE_IDENTITY_MISMATCH');
  }

  var manifest = assertPmsSpreadsheetMatchesRoleManifest_(spreadsheet, 'CENTRAL');
  return createPmsDatabaseContext_('CENTRAL', {
    kind: 'CENTRAL',
    spreadsheetId: spreadsheetId,
    databaseId: spreadsheetId,
    spreadsheet: spreadsheet,
    schemaFamily: manifest.schemaFamily,
    contractVersion: manifest.contractVersion,
    manifestHash: manifest.manifestHash,
    configurationVersion: PMS_CENTRAL_CONFIGURATION_VERSION_,
    resolvedAt: Date.now()
  });
}

function isPmsValidTimestamp_(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  return Number.isFinite(new Date(value).getTime());
}

/**
 * Construct a PROJECT context only from evidence already fetched by a
 * server-side resolver. This factory performs defensive consistency checks;
 * it does not replace the mandatory authorize-before-registry/open ordering.
 */
function createPmsProjectAuthorizationEvidence_(evidence) {
  if (!evidence || typeof evidence !== 'object') throw new Error('PROJECT_AUTHORIZATION_EVIDENCE_REQUIRED');
  var projectId = String(evidence.projectId || '').trim();
  var moduleName = String(evidence.moduleName || '').trim();
  var action = String(evidence.action || '').trim().toLowerCase();
  if (!projectId || !moduleName || !action || evidence.authenticated !== true ||
      evidence.permissionGranted !== true) {
    throw new Error('PROJECT_AUTHORIZATION_EVIDENCE_INVALID');
  }
  var result = {};
  Object.keys(evidence).forEach(function(key) {
    Object.defineProperty(result, key, {
      value: evidence[key], enumerable: false, writable: false, configurable: false
    });
  });
  Object.defineProperty(result, '__pmsProjectAuthorizationBrand__', {
    value: PMS_PROJECT_AUTHORIZATION_BRAND_,
    enumerable: false, writable: false, configurable: false
  });
  Object.freeze(result);
  return result;
}

function assertPmsProjectAuthorizationEvidence_(evidence, projectId) {
  if (!evidence || typeof evidence !== 'object' ||
      evidence.__pmsProjectAuthorizationBrand__ !== PMS_PROJECT_AUTHORIZATION_BRAND_ ||
      !Object.isFrozen(evidence)) {
    throw new Error('PROJECT_AUTHORIZATION_EVIDENCE_UNTRUSTED');
  }
  if (evidence.authenticated !== true || evidence.permissionGranted !== true ||
      String(evidence.projectId || '') !== String(projectId || '') ||
      !String(evidence.action || '').trim() || !String(evidence.moduleName || '').trim()) {
    throw new Error('PROJECT_AUTHORIZATION_EVIDENCE_INVALID');
  }
  return evidence;
}

function createPmsProjectDatabaseContext_(descriptor) {
  if (!descriptor || typeof descriptor !== 'object') {
    throw new Error('PROJECT_RESOLUTION_DESCRIPTOR_REQUIRED');
  }
  var centralContext = assertPmsDatabaseContext_(descriptor.centralContext, 'CENTRAL');
  var authorization = assertPmsProjectAuthorizationEvidence_(descriptor.authorizationEvidence, descriptor.projectId);

  var registry = descriptor.registryRecord || {};
  var metadata = descriptor.metadataRecord || {};
  var journal = descriptor.terminalProvisioningJournalEntry || {};
  var projectId = String(descriptor.projectId || '').trim();
  var spreadsheet = descriptor.spreadsheet;
  var expected = getPmsDatabaseRoleManifest_('PROJECT');

  if (!projectId || String(registry.Project_ID || '') !== projectId) {
    throw new Error('PROJECT_REGISTRY_IDENTITY_MISMATCH');
  }
  if (String(registry.Lifecycle_State || '') !== 'ACTIVE' ||
      String(registry.Verification_Status || '') !== 'VERIFIED' ||
      String(registry.Last_Operation_Status || '') !== 'SUCCEEDED') {
    throw new Error('PROJECT_REGISTRY_NOT_EFFECTIVELY_ACTIVE');
  }
  if (!isPmsValidTimestamp_(String(registry.Last_Verified_At || ''))) {
    throw new Error('PROJECT_VERIFICATION_TIMESTAMP_INVALID');
  }

  var projectDatabaseId = String(registry.Project_Database_ID || '').trim();
  var spreadsheetId = String(registry.Spreadsheet_ID || '').trim();
  var operationId = String(registry.Provisioning_Operation_ID || '').trim();
  if (!projectDatabaseId || !spreadsheetId || !operationId ||
      !String(registry.Last_Operation_ID || '').trim()) {
    throw new Error('PROJECT_REGISTRY_BINDING_INCOMPLETE');
  }

  if (!spreadsheet || typeof spreadsheet.getId !== 'function' ||
      spreadsheet.getId() !== spreadsheetId) {
    throw new Error('PROJECT_SPREADSHEET_IDENTITY_MISMATCH');
  }

  if (String(registry.Schema_Family || '') !== expected.schemaFamily ||
      String(registry.Schema_Contract_Version || '') !== expected.contractVersion ||
      String(registry.Schema_Manifest_Hash || '') !== expected.manifestHash) {
    throw new Error('PROJECT_REGISTRY_MANIFEST_MISMATCH');
  }
  if (String(metadata.Project_ID || '') !== projectId ||
      String(metadata.Project_Database_ID || '') !== projectDatabaseId ||
      String(metadata.Schema_Family || '') !== expected.schemaFamily ||
      String(metadata.Schema_Contract_Version || '') !== expected.contractVersion ||
      String(metadata.Schema_Manifest_Hash || '') !== expected.manifestHash) {
    throw new Error('PROJECT_METADATA_BINDING_MISMATCH');
  }

  if (String(journal.Step_Name || '') !== 'PROVISIONING_SUCCEEDED' ||
      String(journal.Operation_ID || '') !== operationId ||
      String(journal.Project_ID || '') !== projectId ||
      String(journal.Project_Database_ID || '') !== projectDatabaseId ||
      String(journal.Spreadsheet_ID || '') !== spreadsheetId) {
    throw new Error('PROJECT_PROVISIONING_JOURNAL_MISMATCH');
  }

  var verifiedManifest = assertPmsSpreadsheetMatchesRoleManifest_(spreadsheet, 'PROJECT');
  if (verifiedManifest.manifestHash !== expected.manifestHash) {
    throw new Error('PROJECT_MANIFEST_VERIFICATION_FAILED');
  }

  return createPmsDatabaseContext_('PROJECT', {
    kind: 'PROJECT',
    projectId: projectId,
    projectDatabaseId: projectDatabaseId,
    spreadsheetId: spreadsheetId,
    spreadsheet: spreadsheet,
    schemaFamily: expected.schemaFamily,
    contractVersion: expected.contractVersion,
    manifestHash: expected.manifestHash,
    registryState: String(registry.Lifecycle_State),
    verificationStatus: String(registry.Verification_Status),
    verifiedAt: String(registry.Last_Verified_At),
    operationId: operationId,
    centralContext: centralContext,
    resolvedAt: Date.now()
  });
}
