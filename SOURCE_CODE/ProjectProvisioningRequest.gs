/**
 * PMS-VRY Project Register provisioning request contract.
 *
 * MDB07-06E1: pure normalization and deterministic request fingerprinting.
 * No SpreadsheetApp, DriveApp, PropertiesService, LockService, CacheService,
 * Session, or network access is permitted in this module.
 */

var PMS_PROJECT_PROVISIONING_REQUEST_VERSION_ = 'PMS_PROJECT_PROVISIONING_REQUEST_V1';

var PMS_PROJECT_PROVISIONING_REQUEST_FIELDS_ = [
  'Project_Name', 'Client', 'Project_Description', 'Project_Category',
  'Project_Manager', 'Project_Team', 'Project_Location', 'Contract_Value',
  'Approved_Budget', 'Currency', 'Contract_Start_Date', 'Contract_Completion_Date',
  'Actual_Start_Date', 'Forecast_Completion_Date', 'Actual_Completion_Date',
  'Progress_Method', 'Rollup_Weight_Basis', 'WBS_Hierarchy_Depth',
  'Project_Status', 'Project_Health', 'Priority', 'Remarks'
];

var PMS_PROJECT_PROVISIONING_REQUEST_DEFAULTS_ = {
  Project_Description: '', Project_Category: 'General', Project_Manager: '',
  Project_Team: '', Project_Location: '', Contract_Value: 0, Approved_Budget: 0,
  Currency: 'USD', Contract_Start_Date: '', Contract_Completion_Date: '',
  Actual_Start_Date: '', Forecast_Completion_Date: '', Actual_Completion_Date: '',
  Progress_Method: 'Approved Activity Weights',
  Rollup_Weight_Basis: 'TECHNICAL_WBS_WEIGHT', WBS_Hierarchy_Depth: 2,
  Project_Status: 'Planning', Project_Health: 'On Track', Priority: 'Medium', Remarks: ''
};

function normalizePmsProjectProvisioningText_(value, field, defaultValue) {
  var source = value === undefined || value === null ? defaultValue : value;
  if (source === undefined || source === null) source = '';
  if (typeof source !== 'string') {
    throw new Error('PROJECT_REQUEST_FIELD_TYPE_INVALID:' + field);
  }
  return String(source).normalize('NFC').trim();
}

function normalizePmsProjectProvisioningNumber_(value, field, defaultValue) {
  var isBlankString = typeof value === 'string' && value.trim() === '';
  var source = value === undefined || value === null || value === '' || isBlankString ? defaultValue : value;
  if (typeof source !== 'number' && typeof source !== 'string') {
    throw new Error('PROJECT_REQUEST_FIELD_TYPE_INVALID:' + field);
  }
  var number = typeof source === 'number' ? source : Number(source);
  if (!Number.isFinite(number) || number < 0) {
    throw new Error('PROJECT_REQUEST_NUMBER_INVALID:' + field);
  }
  return number === 0 ? 0 : number;
}

function normalizePmsProjectProvisioningDate_(value, field, defaultValue) {
  var normalized = normalizePmsProjectProvisioningText_(value, field, defaultValue);
  if (!normalized) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    throw new Error('PROJECT_REQUEST_DATE_INVALID:' + field);
  }
  var parsed = new Date(normalized + 'T00:00:00.000Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== normalized) {
    throw new Error('PROJECT_REQUEST_DATE_INVALID:' + field);
  }
  return normalized;
}

/**
 * Normalize only approved Project Register business inputs.
 * Request_Key is transport/idempotency metadata and is deliberately excluded.
 * Generated identity, actor, timestamps, derived progress and UI-only values
 * are never accepted as business input.
 */
function normalizePmsProjectProvisioningRequest_(payload) {
  var input = payload || {};
  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('PROJECT_REQUEST_OBJECT_REQUIRED');
  }
  // Accept ordinary objects across JavaScript realms (Node vm tests and Apps Script),
  // while still rejecting arrays, dates and other non-record objects.
  if (Object.prototype.toString.call(input) !== '[object Object]') {
    throw new Error('PROJECT_REQUEST_OBJECT_TYPE_INVALID');
  }

  var allowed = Object.create(null);
  PMS_PROJECT_PROVISIONING_REQUEST_FIELDS_.forEach(function(field) { allowed[field] = true; });
  allowed.Request_Key = true;
  Object.keys(input).forEach(function(field) {
    if (!allowed[field]) {
      if (field === 'Project_ID' || field === 'Project_Database_ID' || field === 'Spreadsheet_ID') {
        throw new Error('PROJECT_REQUEST_CLIENT_ID_FORBIDDEN:' + field);
      }
      throw new Error('PROJECT_REQUEST_FIELD_NOT_ALLOWED:' + field);
    }
  });

  var normalized = {};
  PMS_PROJECT_PROVISIONING_REQUEST_FIELDS_.forEach(function(field) {
    var value = input[field];
    var fallback = Object.prototype.hasOwnProperty.call(PMS_PROJECT_PROVISIONING_REQUEST_DEFAULTS_, field)
      ? PMS_PROJECT_PROVISIONING_REQUEST_DEFAULTS_[field] : '';
    if (field === 'Project_Name' || field === 'Client') {
      normalized[field] = normalizePmsProjectProvisioningText_(value, field, '');
      if (!normalized[field]) throw new Error('PROJECT_REQUEST_FIELD_REQUIRED:' + field);
    } else if (field === 'Contract_Value' || field === 'Approved_Budget') {
      normalized[field] = normalizePmsProjectProvisioningNumber_(value, field, fallback);
    } else if (field === 'WBS_Hierarchy_Depth') {
      var depth = normalizePmsProjectProvisioningNumber_(value, field, fallback);
      if (!Number.isInteger(depth) || depth < 1 || depth > 3) {
        throw new Error('PROJECT_REQUEST_WBS_DEPTH_INVALID');
      }
      normalized[field] = depth;
    } else if (field.indexOf('_Date') !== -1) {
      normalized[field] = normalizePmsProjectProvisioningDate_(value, field, fallback);
    } else {
      normalized[field] = normalizePmsProjectProvisioningText_(value, field, fallback);
    }
  });

  if (['Approved Activity Weights', 'Quantity-Based Accomplishment',
       'Duration-Based Weighting', 'Manually Approved WBS Weights'].indexOf(normalized.Progress_Method) === -1) {
    throw new Error('PROJECT_REQUEST_PROGRESS_METHOD_INVALID');
  }
  if (['TECHNICAL_WBS_WEIGHT', 'MANUAL_WBS_WEIGHT', 'LEGACY_COMPATIBILITY'].indexOf(normalized.Rollup_Weight_Basis) === -1) {
    throw new Error('PROJECT_REQUEST_ROLLUP_BASIS_INVALID');
  }
  if (['Planning', 'Active', 'On Hold', 'Delayed', 'Completed'].indexOf(normalized.Project_Status) === -1) {
    throw new Error('PROJECT_REQUEST_STATUS_INVALID');
  }
  if (['On Track', 'At Risk', 'Critical'].indexOf(normalized.Project_Health) === -1) {
    throw new Error('PROJECT_REQUEST_HEALTH_INVALID');
  }
  if (['Low', 'Medium', 'High', 'Critical'].indexOf(normalized.Priority) === -1) {
    throw new Error('PROJECT_REQUEST_PRIORITY_INVALID');
  }
  return normalized;
}

/** Canonical JSON includes a version marker and frozen business-field order. */
function canonicalizePmsProjectProvisioningRequest_(payload) {
  var normalized = normalizePmsProjectProvisioningRequest_(payload);
  var businessJson = '{' + PMS_PROJECT_PROVISIONING_REQUEST_FIELDS_.map(function(field) {
    return JSON.stringify(field) + ':' + JSON.stringify(normalized[field]);
  }).join(',') + '}';
  return '{"contract":' + JSON.stringify(PMS_PROJECT_PROVISIONING_REQUEST_VERSION_) +
    ',"request":' + businessJson + '}';
}

/** Lowercase SHA-256 of the canonical normalized business request. */
function fingerprintPmsProjectProvisioningRequest_(payload) {
  var canonicalJson = canonicalizePmsProjectProvisioningRequest_(payload);
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, canonicalJson, Utilities.Charset.UTF_8
  );
  return digest.map(function(byte) {
    return ('0' + (byte & 255).toString(16)).slice(-2);
  }).join('');
}
