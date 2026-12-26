/**
 * PMS-VRY project event integrity — canonical immutable event envelope.
 *
 * MDB07-02: PMS_EVENT_SHA256_V1.
 * Pure canonicalization/hash helpers only; no Sheets, Drive, cache, lock,
 * trigger, email, or network I/O occurs in this module.
 *
 * Mutation/delivery lifecycle columns are deliberately excluded from the
 * immutable event hash. Their state is validated by their owning services.
 */

var PMS_PROJECT_EVENT_HASH_ALGORITHM_ = 'PMS_EVENT_SHA256_V1';

/** Normalize a string field without converting arbitrary values to text. */
function normalizePmsProjectEventText_(value, fieldName, required, lowerCase) {
  if (value === undefined || value === null) {
    if (required) throw new Error('EVENT_FIELD_REQUIRED:' + fieldName);
    return null;
  }
  if (typeof value !== 'string') throw new Error('EVENT_FIELD_TYPE_INVALID:' + fieldName);
  var normalized = value.normalize('NFC');
  if (required) {
    normalized = normalized.trim();
    if (!normalized) throw new Error('EVENT_FIELD_REQUIRED:' + fieldName);
  }
  if (lowerCase) normalized = normalized.trim().toLowerCase();
  return normalized;
}

/**
 * Recursively normalize JSON values. Object keys are sorted by JavaScript's
 * deterministic UTF-16 code-unit ordering; array order is significant.
 */
function normalizePmsProjectEventJsonValue_(value, path) {
  var label = String(path || 'value');
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.normalize('NFC');
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('EVENT_JSON_NUMBER_NOT_FINITE:' + label);
    return value === 0 ? 0 : value;
  }
  if (Array.isArray(value)) {
    var normalizedArray = [];
    for (var i = 0; i < value.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(value, i)) {
        throw new Error('EVENT_JSON_ARRAY_HOLE:' + label);
      }
      normalizedArray.push(normalizePmsProjectEventJsonValue_(value[i], label + '[' + i + ']'));
    }
    return normalizedArray;
  }
  if (typeof value === 'object') {
    var prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error('EVENT_JSON_OBJECT_TYPE_INVALID:' + label);
    }
    var normalizedObject = Object.create(null);
    var normalizedKeys = Object.create(null);
    Object.keys(value).sort().forEach(function(key) {
      var normalizedKey = key.normalize('NFC');
      if (normalizedKeys[normalizedKey]) {
        throw new Error('EVENT_JSON_OBJECT_KEY_COLLISION:' + label + '.' + normalizedKey);
      }
      normalizedKeys[normalizedKey] = true;
      var child = value[key];
      if (child === undefined) throw new Error('EVENT_JSON_UNDEFINED_VALUE:' + label + '.' + key);
      normalizedObject[normalizedKey] =
        normalizePmsProjectEventJsonValue_(child, label + '.' + normalizedKey);
    });
    return normalizedObject;
  }
  throw new Error('EVENT_JSON_TYPE_INVALID:' + label);
}

/** Parse a stored JSON snapshot or accept an already parsed JSON value. */
function normalizePmsProjectEventSnapshot_(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  var parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (err) {
      throw new Error('EVENT_SNAPSHOT_JSON_INVALID:' + fieldName);
    }
  }
  return normalizePmsProjectEventJsonValue_(parsed, fieldName);
}

/** Require one strict UTC ISO-8601 timestamp with millisecond precision. */
function normalizePmsProjectEventTimestamp_(value) {
  var timestamp = normalizePmsProjectEventText_(value, 'Occurred_At', true, false);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(timestamp)) {
    throw new Error('EVENT_TIMESTAMP_NOT_CANONICAL_UTC');
  }
  var parsed = new Date(timestamp);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== timestamp) {
    throw new Error('EVENT_TIMESTAMP_INVALID');
  }
  return timestamp;
}

/**
 * Serialize normalized JSON without relying on object enumeration order for
 * integer-like keys. Nested object keys sort explicitly; arrays retain order.
 */
function serializePmsProjectEventCanonicalJsonValue_(value) {
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(serializePmsProjectEventCanonicalJsonValue_).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    var keys = Object.keys(value).sort();
    return '{' + keys.map(function(key) {
      return JSON.stringify(key) + ':' + serializePmsProjectEventCanonicalJsonValue_(value[key]);
    }).join(',') + '}';
  }
  throw new Error('EVENT_CANONICAL_JSON_TYPE_INVALID');
}

/**
 * Return the one canonical, ordered immutable event envelope JSON string.
 * No lifecycle/delivery fields are read or serialized.
 */
function canonicalizePmsProjectEventEnvelope_(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    throw new Error('EVENT_ENVELOPE_REQUIRED');
  }

  var sequence = event.Event_Sequence;
  if (typeof sequence !== 'number' || !Number.isSafeInteger(sequence) || sequence < 1) {
    throw new Error('EVENT_SEQUENCE_INVALID');
  }

  var canonical = {
    Event_ID: normalizePmsProjectEventText_(event.Event_ID, 'Event_ID', true, false),
    Operation_ID: normalizePmsProjectEventText_(event.Operation_ID, 'Operation_ID', true, false),
    Event_Sequence: sequence,
    Project_ID: normalizePmsProjectEventText_(event.Project_ID, 'Project_ID', true, false),
    Project_Database_ID: normalizePmsProjectEventText_(event.Project_Database_ID, 'Project_Database_ID', true, false),
    Entity_Type: normalizePmsProjectEventText_(event.Entity_Type, 'Entity_Type', true, false),
    Record_ID: normalizePmsProjectEventText_(event.Record_ID, 'Record_ID', true, false),
    Event_Type: normalizePmsProjectEventText_(event.Event_Type, 'Event_Type', true, false),
    Event_Version: normalizePmsProjectEventText_(event.Event_Version, 'Event_Version', true, false),
    Actor_User_ID: normalizePmsProjectEventText_(event.Actor_User_ID, 'Actor_User_ID', false, false),
    Actor_Email: normalizePmsProjectEventText_(event.Actor_Email, 'Actor_Email', false, true),
    Occurred_At: normalizePmsProjectEventTimestamp_(event.Occurred_At),
    Previous_Value_JSON: normalizePmsProjectEventSnapshot_(event.Previous_Value_JSON, 'Previous_Value_JSON'),
    Updated_Value_JSON: normalizePmsProjectEventSnapshot_(event.Updated_Value_JSON, 'Updated_Value_JSON'),
    Reason: normalizePmsProjectEventText_(event.Reason, 'Reason', false, false)
  };

  return '{' + Object.keys(canonical).map(function(key) {
    return JSON.stringify(key) + ':' + serializePmsProjectEventCanonicalJsonValue_(canonical[key]);
  }).join(',') + '}';
}

/** Compute the version-pinned SHA-256 hash as lowercase hexadecimal UTF-8. */
function computePmsProjectEventHash_(event) {
  var canonicalJson = canonicalizePmsProjectEventEnvelope_(event);
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    canonicalJson,
    Utilities.Charset.UTF_8
  );
  return digest.map(function(byte) {
    return ('0' + (byte & 255).toString(16)).slice(-2);
  }).join('');
}

/** Verify a stored Event_Hash without changing the event or lifecycle state. */
function verifyPmsProjectEventHash_(event) {
  var stored = event && event.Event_Hash;
  if (typeof stored !== 'string' || !/^[0-9a-f]{64}$/.test(stored)) {
    return { valid: false, reason: 'EVENT_HASH_FORMAT_INVALID' };
  }
  try {
    var computed = computePmsProjectEventHash_(event);
    return {
      valid: computed === stored,
      reason: computed === stored ? '' : 'EVENT_HASH_MISMATCH',
      computedHash: computed
    };
  } catch (err) {
    return { valid: false, reason: String(err && err.message || 'EVENT_CANONICALIZATION_FAILED') };
  }
}

/**
 * Validate event-set uniqueness and each event hash before watermark use.
 * This function does not sort, rewrite, or repair the caller's event rows.
 */
function validatePmsProjectEventSet_(events) {
  var errors = [];
  if (!Array.isArray(events)) {
    return { valid: false, eventCount: 0, errors: [{ index: -1, code: 'EVENT_SET_REQUIRED' }] };
  }

  var seenEventIds = Object.create(null);
  var seenSequences = Object.create(null);
  events.forEach(function(event, index) {
    var rawId = event && event.Event_ID;
    var id = typeof rawId === 'string' ? rawId.normalize('NFC').trim() : '';
    var sequence = event && event.Event_Sequence;
    if (!id) {
      errors.push({ index: index, code: 'EVENT_ID_REQUIRED' });
    } else if (seenEventIds[id]) {
      errors.push({ index: index, code: 'EVENT_ID_DUPLICATE' });
    } else {
      seenEventIds[id] = true;
    }
    if (typeof sequence !== 'number' || !Number.isSafeInteger(sequence) || sequence < 1) {
      errors.push({ index: index, code: 'EVENT_SEQUENCE_INVALID' });
    } else if (seenSequences[String(sequence)]) {
      errors.push({ index: index, code: 'EVENT_SEQUENCE_DUPLICATE' });
    } else {
      seenSequences[String(sequence)] = true;
    }
    var verification = verifyPmsProjectEventHash_(event);
    if (!verification.valid) errors.push({ index: index, code: verification.reason });
  });

  return { valid: errors.length === 0, eventCount: events.length, errors: errors };
}
