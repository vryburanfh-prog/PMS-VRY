# WP-MDB07-02 — Project Event Hash Canonicalization Decision

**Status:** Implemented as a pure helper and mock-regression verified  
**Decision date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Authority:** MDB02 ADR §19.6 and MDB06 aggregation matrix §16  
**Implementation:** `SOURCE_CODE/ProjectEventIntegrity.gs`  
**Regression:** `tests/project_event_integrity.test.js`

## 1. Decision

Adopt the version-pinned algorithm identifier **`PMS_EVENT_SHA256_V1`**.

For each event, compute:

`lowercase_hex(SHA-256(UTF-8(canonical_json(immutable_event_envelope))))`

The canonical JSON is produced by `canonicalizePmsProjectEventEnvelope_(event)`. The hash is computed by `computePmsProjectEventHash_(event)`; stored hashes are checked by `verifyPmsProjectEventHash_(event)`. Event-set integrity (unique Event_ID, unique Event_Sequence and valid hashes) is checked by `validatePmsProjectEventSet_(events)`.

Both future writer and reader paths must call these same functions. No second serializer or hash implementation may be introduced for the same contract.

## 2. Exact immutable envelope and property order

The serialized object contains these fields in this exact order:

1. `Event_ID`
2. `Operation_ID`
3. `Event_Sequence`
4. `Project_ID`
5. `Project_Database_ID`
6. `Entity_Type`
7. `Record_ID`
8. `Event_Type`
9. `Event_Version`
10. `Actor_User_ID`
11. `Actor_Email`
12. `Occurred_At`
13. `Previous_Value_JSON`
14. `Updated_Value_JSON`
15. `Reason`

`Event_Hash` is the digest result and is not included in its own input.

## 3. Canonical value rules

| Field/value | Canonical rule |
|---|---|
| Required text identifiers/type/version fields | Must be strings, Unicode NFC normalized, trimmed, and nonblank. Non-string values reject. |
| `Actor_User_ID` | Optional NFC string; null/undefined becomes JSON null. |
| `Actor_Email` | Optional NFC string; trimmed and lowercased; null/undefined becomes JSON null. |
| `Reason` | Optional NFC string; whitespace is preserved; null/undefined becomes JSON null. |
| `Event_Sequence` | Positive JavaScript safe integer only. Numeric strings, decimals, zero, negatives and unsafe integers reject. |
| `Occurred_At` | Strict UTC ISO-8601 with exactly millisecond precision: `YYYY-MM-DDTHH:mm:ss.sssZ`. Parse and round-trip must reproduce the exact string. |
| Previous/updated snapshots | Null, undefined or empty string becomes JSON null. JSON text must parse; object/value input is also accepted. |
| Nested JSON objects | Keys sorted by JavaScript UTF-16 code-unit ordering; keys and string values normalized to NFC. NFC-colliding object keys reject. |
| Nested arrays | Original order is preserved; sparse arrays reject. |
| JSON numbers | Must be finite; negative zero canonicalizes to zero. |
| Unsupported JSON values | Dates, functions, undefined object members, BigInt-like/non-JSON values, non-finite numbers and unsupported object prototypes reject. |
| Encoding | `JSON.stringify` over the canonical ordered payload, encoded as UTF-8 before SHA-256. |
| Output | Exactly 64 lowercase hexadecimal characters. |

An absent optional value is distinct from an empty string where the rules above preserve the empty string. For snapshot fields, blank/null is deliberately represented as JSON null.

## 4. Lifecycle and delivery fields excluded from Event_Hash

The following fields are mutable lifecycle/delivery state and must not be included in the immutable event hash:

- `Mutation_Status`, `Prepared_At`, `Committed_At`, `Aborted_At`
- `Delivery_Status`, `Delivery_Attempts`, `Last_Attempt_At`, `Delivered_At`
- `Central_Audit_ID`, `Last_Error_Code`, `Last_Error_At`

This does **not** mean mutation state is ignored by the portfolio watermark. MDB06 `OUTBOX_WM_V1` includes `Mutation_Status` in its outer event-set digest; a PREPARED→COMMITTED/ABORTED/UNKNOWN transition therefore changes that watermark. Delivery-only changes do not.

## 5. Redaction and trust boundary

The caller must construct the immutable Previous/Updated snapshots using the MDB02-approved redaction rules before hashing. This helper canonicalizes the provided payload; it does not decide which business fields are sensitive and does not redact data itself. A matching hash proves byte-consistent serialization under this algorithm, not that a caller supplied an appropriately minimized/redacted payload.

The helper is pure and has no SpreadsheetApp, DriveApp, PropertiesService, CacheService, LockService, trigger, email or network side effects.

## 6. Versioning and schema impact

- No tab, header, status enum, identifier, counter or persisted algorithm-version column is added.
- `PMS_EVENT_SHA256_V1` is a source-level algorithm contract associated with the accepted PROJECT V2 contract.
- Do not silently alter V1 canonicalization. A future incompatible algorithm must be separately versioned, with a retained verifier for historical V1 events; its use must be reflected in the applicable PROJECT contract/version decision.
- `Event_Version` remains the event-envelope version field; it is not silently repurposed as a hash-algorithm marker.
- The helper does not yet wire every project mutation to the outbox. Writer/reader integration remains a later MDB07 increment and must use these shared helpers.

## 7. Pinned known vectors

| Vector | Canonical payload characteristic | SHA-256 |
|---|---|---|
| Base event | Ordered 15 fields; nested snapshot keys sorted; email lowercased | `b573ada6a601b30663a84e7d928c03b38665844dde8f3724e9e99c522e29542c` |
| Unicode event | NFC normalization for combining accents, Unicode text preserved, optional actor and prior snapshot null | `5f8ceb7ca4b8f6e43d678762f91701d29fa536a746af3bea3734c9730eb74b19` |
| SHA-256 primitive | Standard `abc` primitive check | `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` |

The checked-in test file also covers lifecycle-field exclusion, tamper detection, malformed hash/timestamp/sequence/JSON rejection, duplicate event ID/sequence, empty set handling, NFC key collisions and safe preservation of `__proto__` as ordinary JSON data.

## 8. Verification and limitations

Eight checked-in test cases were executed against the actual helper and test source in an isolated V8 compatibility harness with mocked Node and Apps Script Utilities APIs. All eight passed. A separate standard SHA-256 `abc` vector passed. This is mock/compatibility evidence only, not a native Node test-runner result or Apps Script runtime verification.

A native Node run was not possible in this session: the container could not resolve github.com to clone the repository, and no local checkout of the exact branch was present. GitHub Actions were not triggered. No live project database, outbox row, Google Drive file, trigger, email or deployment was accessed or changed.

**Current disposition:** canonicalization algorithm and regression vectors frozen at helper level. Actual project mutation writer, outbox persistence, central event ingestion and watermark reader integration remain open and must call these shared V1 functions.


## 9. Canonical serializer ordering hardening — 2026-12-26

A further deterministic edge case was addressed: JavaScript object enumeration gives integer-like property names special ordering rules, even when they were inserted in lexical order. Nested canonical JSON is therefore now serialized explicitly by sorting keys and recursively writing key/value pairs; the top-level event properties retain their fixed MDB02 field order. A ninth regression case pins lexical ordering for keys such as `"10"` and `"2"`. NFC-normalized key collisions continue to reject. Base and Unicode vectors remain unchanged.
