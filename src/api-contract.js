'use strict';

const API_CONTRACT = 'pms-vry.apps-script-rpc';
const API_SCHEMA_VERSION = 1;
const ERROR_CODES = Object.freeze([
  'AUTHENTICATION_REQUIRED', 'PERMISSION_DENIED', 'PROJECT_NOT_FOUND',
  'RECORD_NOT_FOUND', 'VALIDATION_ERROR', 'CONFLICT', 'SCHEMA_UNAVAILABLE',
  'DEPENDENCY_UNAVAILABLE', 'TRANSACTION_FAILED', 'INTERNAL_ERROR'
]);

function endpointName(value) {
  const endpoint = String(value || '').trim();
  if (!/^[a-z][a-zA-Z0-9]{1,79}$/.test(endpoint)) throw new TypeError('A valid endpoint name is required');
  return endpoint;
}
function successEnvelope(endpoint, data, meta) {
  const name = endpointName(endpoint);
  return {
    success: true,
    data: data === undefined ? null : data,
    error: null,
    meta: Object.assign({}, meta || {}, {
      contract: API_CONTRACT, schemaVersion: API_SCHEMA_VERSION, endpoint: name
    })
  };
}
function errorEnvelope(endpoint, code, message, options) {
  const name = endpointName(endpoint);
  const errorCode = String(code || '').trim();
  if (!ERROR_CODES.includes(errorCode)) throw new TypeError('Unsupported API error code');
  const detail = String(message || '').trim();
  if (!detail) throw new TypeError('A safe error message is required');
  const opts = options || {};
  return {
    success: false,
    data: null,
    error: {
      code: errorCode, message: detail,
      retryable: opts.retryable === true
    },
    meta: Object.assign({}, opts.meta || {}, {
      contract: API_CONTRACT, schemaVersion: API_SCHEMA_VERSION, endpoint: name
    })
  };
}
function assertEnvelope(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      typeof value.success !== 'boolean' || !value.meta || typeof value.meta !== 'object' || Array.isArray(value.meta) ||
      value.meta.contract !== API_CONTRACT || value.meta.schemaVersion !== API_SCHEMA_VERSION) {
    throw new TypeError('Invalid PMS-VRY API response envelope');
  }
  endpointName(value.meta.endpoint);
  if (!Object.prototype.hasOwnProperty.call(value, 'data') || !Object.prototype.hasOwnProperty.call(value, 'error')) {
    throw new TypeError('Response envelope must include data and error fields');
  }
  if (value.success && value.error !== null) throw new TypeError('Successful response must have error: null');
  if (!value.success && (!value.error || !ERROR_CODES.includes(value.error.code) ||
      typeof value.error.message !== 'string' || !value.error.message.trim() ||
      typeof value.error.retryable !== 'boolean' || value.data !== null)) {
    throw new TypeError('Failed response must use a stable error object and null data');
  }
  return true;
}
module.exports = { API_CONTRACT, API_SCHEMA_VERSION, ERROR_CODES, successEnvelope, errorEnvelope, assertEnvelope };
