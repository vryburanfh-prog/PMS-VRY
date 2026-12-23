# WP-CR04 — Application Integrity & Operational Diagnostics

**Programme:** Production Cutover & Readiness Diagnostics  
**Status:** Source hardening and exact-head regression verification completed  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope classification:** Read-only operational diagnostic hardening and scheduled-digest fail-closed protection. No live trigger operations or email dispatch.

## 1. Objective

Ensure existing operational diagnostics distinguish verified zero/disabled states from unavailable or invalid state, and ensure scheduled digest dispatch does not proceed when its stored configuration cannot be trusted.

This work package reuses the existing Digest Schedule UI and APIs; it does not create a second scheduling tool.

## 2. Baseline findings

| Finding | Existing condition | Risk |
|---|---|---|
| CR04-F01 — Trigger inventory false zero | `getSafeProjectTriggers_()` swallowed `ScriptApp.getProjectTriggers()` errors and returned an empty array. Digest status could report zero active and zero stale triggers when inventory was unavailable. | Operators could mistake an unavailable check for a verified empty inventory. |
| CR04-F02 — Configuration errors hidden as disabled | `readPhase17Config_()` caught Script Properties and JSON errors and returned default `enabled:false` values. | Malformed or inaccessible schedule configuration could appear intentionally disabled. |
| CR04-F03 — Missing trigger identity not rejected | The scheduled runner only compared trigger UID when a configured UID was present. An enabled legacy/incomplete configuration with no UID could continue toward dispatch. | An unintended installed trigger could invoke a configured digest, risking duplicate dispatch. |
| CR04-F04 — UI could not represent unknown state | Digest Schedule response validation required numeric trigger counts and did not model configuration validity or trigger inventory availability. | The UI could not distinguish unknown from zero or show an invalid stored configuration. |

## 3. Implemented source corrections

### 3.1 Stored configuration status

`readPhase17Config_()` now distinguishes:
- `NOT_CONFIGURED`: no stored schedule configuration; treated as disabled.
- `VALID`: stored JSON and required fields are valid.
- `INVALID`: malformed JSON, wrong field types/ranges, or enabled configuration without recipients/trigger identity.
- `UNAVAILABLE`: Script Properties could not be read.

No raw property values or exception details are exposed.

### 3.2 Trigger inventory status

- `apiGetDigestTriggerStatus()` now reads `ScriptApp.getProjectTriggers()` directly and verifies that it returned an array.
- Inventory failure returns `triggerInventoryAvailable:false` and null active/stale counts.
- Invalid/unavailable configuration also produces null counts because trigger identities cannot be reliably classified.
- Response declares `triggerInventoryScope:'CURRENT_USER'`; the count is not represented as a project-wide inventory across all users.
- The old `getSafeProjectTriggers_()` helper that silently converted failures to an empty array was removed.

### 3.3 Scheduled dispatch safety

- The scheduled runner stops with an explicit configuration error when stored configuration is invalid or unavailable.
- An enabled schedule must contain both a recipient list and configured trigger UID.
- A stale trigger UID is ignored; it cannot dispatch using a different configured trigger identity.
- No email is sent and no trigger is created/deleted during this source audit or test work.

### 3.4 Frontend alignment

- The response validator accepts numeric counts only when inventory and configuration are verifiable.
- Unknown counts must be null, not zero.
- UI distinguishes **Not Configured**, **Trigger inventory unavailable**, **Configuration unverified**, **Active Trigger**, and **No Active Trigger**.
- Stale-trigger and configuration warnings remain visible.
- A save response with unavailable trigger verification is not reported as fully confirmed; the frontend asks the user to reconcile/reload rather than claim verified success.

## 4. Tests and regression

- Extended `tests/pmo_digest_dispatch_integrity.test.js` for missing, malformed and unreadable configuration; enabled configuration without trigger UID; scheduled fail-closed behavior; trigger inventory failure; invalid configuration with unknown counts; and frontend status/save validation.
- Updated the F14 trigger-status fixture to use the direct ScriptApp inventory contract.
- Updated F79/F82 frontend contract fixtures for explicit inventory availability, current-user scope and nullable counts.
- Existing API Dispatcher Contract Regression and Progress Log Lifecycle Governance Regression are reused; no new workflow was added.

## 5. Operational boundary and known limitations

- Apps Script installable triggers are visible to the current user only. A trigger not visible to this account is not proof that no other user owns a trigger.
- Trigger presence does not prove successful execution, recipient delivery or schedule timing.
- Script Properties availability is checked only when the diagnostic/status or scheduled handler executes; this source-level work does not test the live service.
- Restore journal outcomes are not automatically classified as safe/unsafe by this work package. A failed restore journal does not consistently record whether destination mutation began; it remains a manual reconciliation item.
- OAuth scope authorization, deployment version, Google Sites embedding, browser acceptance, end-to-end RBAC and production operations remain unverified.
- No live Apps Script, Sheets, Drive, trigger, email, deployment, merge or production action was performed.

## 6. Exit criteria

- [x] Trigger inventory failure is represented as unavailable, not zero.
- [x] Stored configuration read/parse/validation states are explicit.
- [x] Enabled digest configuration without a trigger UID is invalid.
- [x] Scheduled handler fails closed for invalid/unavailable configuration.
- [x] Frontend validates trigger-count nullability and configuration status.
- [x] Save confirmation fails closed when trigger verification is unavailable.
- [x] Current-user trigger visibility scope is disclosed.
- [x] Exact-head API Dispatcher Contract Regression passes (213/213; run 51219611447).
- [x] Exact-head Progress Log Lifecycle Governance Regression passes (22/22; run 51219611426).
- [x] WP-SI02 Source Integrity Regression passes (201/201; run 51219611445).
- [x] Tracking and API contract matrix updated with final evidence.

## 7. Provisional conclusion

The existing Digest Schedule operational diagnostic now distinguishes unavailable/invalid states from verified disabled/zero states, and scheduled dispatch fails closed when configuration is not trustworthy. WP-CR04 is closed at source/operational-diagnostic and regression level. API Dispatcher passed 213/213 (run 51219611447), Progress Log Lifecycle Governance passed 22/22 (run 51219611426), and WP-SI02 Source Integrity passed 201/201 (run 51219611445). No live operational readiness is claimed.


Source/test checkpoint details:
- Backend operational hardening: `2807a27fa3a61c70dc2d0f6c57f687f98eb98e53`
- Frontend status alignment: `67b747ffc56d603b8147b80b085f56ff0df454fd`
- F14/F79/F82 fixture alignment: `d0cf7fb3037b81c1fe9ab29c79bf2f65e21652b9`
- Focused operational diagnostic tests: `d3f1a96d505b5c9d8bc07b701e46a1e632c2c073`
- API Dispatcher Contract Regression: run `51219611447`, 213/213.
- Progress Log Lifecycle Governance Regression: run `51219611426`, 22/22.
- WP-SI02 Source Integrity Regression: run `51219611445`, 201/201.
