# WP-CR01 — Existing Diagnostic Engine Assessment & Hardening

**Programme:** Production Cutover & Readiness Diagnostics  
**Status:** Source implementation and exact-head regression verification completed  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope classification:** Read-only diagnostic hardening; no feature expansion, schema mutation, live operation, deployment or merge.

## 1. Objective

Assess and harden the existing Production Cutover & Readiness Diagnostics tool so its reported status is evidence-based, complete against the application's canonical database structure, and does not imply that production acceptance has occurred when it has not.

## 2. Scope and boundaries

### Included
- Audit the existing backend endpoint and frontend readiness modal.
- Reconcile diagnostic coverage against `SOURCE_CODE/DatabaseSchema.gs` and its read-only `validatePMSDatabaseSchema_()` validator.
- Check all application-owned schema tabs and their ordered header contracts.
- Distinguish required tabs from lazy-created optional tabs.
- Distinguish a zero trigger count from an unavailable trigger inventory.
- Align frontend wording with the actual evidence produced by the diagnostic.
- Add isolated regression tests and include them in the existing database-schema CI workflow.

### Excluded
- No Google Sheets writes, schema/header changes, row repairs or data migrations.
- No Apps Script runtime execution, browser acceptance, keyboard/mobile testing or live identity/RBAC verification.
- No validation of deployment version, Google Sites embedding, trigger execution, scheduled delivery, row-level data quality, formula correctness or cross-record referential integrity in this work package.
- No production cutover approval, deployment, merge, paid service or billing change.

## 3. Baseline assessment and findings

The prior diagnostic had a manually maintained list of eight selected tabs. The canonical schema defines 30 application-owned tabs (25 configured database tabs plus five lazy-created ancillary tabs) and 469 ordered headers at schema version 8.

| Finding | Baseline condition | Risk |
|---|---|---|
| CR01-F01 — Incomplete tab inventory | Only eight selected tabs were displayed; the diagnostic omitted the remainder of the canonical schema. | Missing required application tables could go undetected. |
| CR01-F02 — No header contract check | The readiness endpoint checked tab names only, despite an existing read-only schema/header validator. | A tab could exist with missing, reordered, duplicated or blank headers and still appear present. |
| CR01-F03 — False cutover signal | The UI displayed “READY FOR CUTOVER” whenever the selected critical-tab count was zero. | The label overstated the evidence and could be mistaken for production approval. |
| CR01-F04 — Unknown trigger state reported as zero | Trigger inventory errors were caught and converted to a count of zero. | An unavailable check was indistinguishable from a verified empty trigger list. |
| CR01-F05 — Manual acceptance items | Deployment, embed, RBAC, scheduled trigger and baseline checks were presented as notes/checklist items, not automated evidence. | Users could mistake the presence of instructions for verified results. |
| CR01-F06 — Structural versus operational scope | The tool did not clearly delimit what its automated checks establish. | Database structure could be conflated with complete application and production readiness. |
| CR01-F07 — Trigger inventory visibility scope | Apps Script trigger inventory is limited to triggers visible to the current user, not a guaranteed project-wide inventory across all users. | A count could be mistaken for a complete project-wide trigger inventory. |

## 4. Implemented source-level corrections

### Backend — `SOURCE_CODE/Code.gs`
- Uses `getPMSDatabaseSchema_()` and `validatePMSDatabaseSchema_()` as the canonical source of structural requirements.
- Returns a 30-tab inventory, required/optional classification, per-tab presence and header-match status.
- Reports schema version, missing required tabs, missing optional tabs, affected header-issue tabs and extra workbook tabs.
- Retains the existing privileged-management and Projects.view authorization checks.
- Returns an unavailable trigger inventory as `activeProjectTriggers: null` with `triggerCheckAvailable: false`; it no longer silently reports zero.
- Frontend labels the trigger count as current-user-visible and states that execution is not verified.

### Frontend — `SOURCE_CODE/index.html`
- Replaces “READY FOR CUTOVER” with “STRUCTURE CHECK PASSED” or “STRUCTURAL ISSUES FOUND”.
- Displays all application-owned tabs and header status.
- Labels missing lazy-created tabs as optional rather than as missing critical infrastructure.
- Shows unavailable trigger inventory as “Unavailable”.
- Explicitly states that structural diagnostics are not production cutover approval.
- Keeps deployment, runtime, browser/mobile, RBAC, scheduled-job and production-owner checks as separate unchecked final-acceptance items.

### Regression coverage
- Added `tests/production_readiness_diagnostics.test.js`.
- Extended `.github/workflows/database-schema-regression.yml` to execute the new tests and trigger on the readiness UI source.
- Tests cover complete schema coverage, required-tab absence, header mismatch, optional-tab absence, trigger-inventory failure, frontend status semantics and checklist formatting.

## 5. Evidence and verification

Source changes:
- Backend: `1ca763361ab4d95c2aec5389a932f58638a16a91`
- Frontend correction: `6f5bde6f6217862a57dc913387ae55baa9fc6fbc`; trigger-scope clarification: `93e80eb771cc3791fc7ffc8dd6908dd211838f03`
- Regression test refinements: `c8c19830ebf5a9e37689d4b7ceae7052631a8b42`; final trigger-scope assertion: `30b11154e9d593e5133206736d31e225993c6d86`

The initial CI attempts exposed defects in the newly added test harness (not in the diagnostic implementation). Those test-harness defects were corrected. Final exact-head Database Schema Regression passed: run 51217174278, 59/59 tests passed, 0 failed, 0 skipped. The associated Progress Log Lifecycle Governance Regression also passed (run 51217174369).

## 6. Exit criteria

- [x] Existing backend and frontend diagnostic paths inspected.
- [x] Canonical schema source and validator identified.
- [x] False-positive cutover status removed.
- [x] All 30 application-owned tabs and ordered headers covered by the backend diagnostic.
- [x] Required and optional tabs distinguished.
- [x] Trigger inventory failure represented as unknown, not zero.
- [x] Frontend scope limitations made explicit.
- [x] Focused regression tests added.
- [x] Exact-head GitHub Actions regression run passes (Database Schema Regression run 51216894394; 59/59 tests passed, 0 failed, 0 skipped).
- [x] Documentation and tracking records updated with final CI evidence.

## 7. Exit conclusion

**Exit conclusion:** WP-CR01 is closed at source/test level. The diagnostic now reports structural database evidence rather than imply full production readiness, and its exact-head regression suite passed 59/59. This does not close the overall Production Cutover & Readiness Diagnostics programme. Live Apps Script, browser, Google Sheets, deployment and production acceptance remain reserved for the user's final acceptance stage.
