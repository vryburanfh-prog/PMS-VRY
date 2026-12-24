## Gantt Chart — owner confirmation and regression-test follow-up (2026-12-23)

The owner confirmed the corrected view-only Gantt layout with **“okay now”**. This is recorded as owner acceptance of the visible layout: view-only users see Baseline Comparison without the Weighted Progress panel. The first API Dispatcher CI attempt (run `51355384006`) reported one failure in the new F118 test only: its assertion searched the extracted loader function for a static HTML element ID, although that ID belongs to the workspace skeleton markup. The other 250 tests passed (250/251); Progress Log Lifecycle Governance passed (run `51355383814`). Corrected the test assertion to inspect the full HTML source for the static ID. Exact-head reruns are queued/in progress at the time of this note (API Dispatcher `51356318741`; Progress Log Lifecycle `51356318351`). This was a test assertion scope correction; no application source change was needed after the initial Gantt fix.

No TEST Apps Script push, deployment, merge, production action, or live Sheets mutation was performed. PR #109 remains Draft/open/unmerged. Automated verification must not be marked complete until both exact-head reruns pass.


## Gantt Chart — view-only panel visibility correction (2026-12-23)

**Owner-confirmed visibility rule:** Roles with view permission must see **Baseline Comparison only**. The **Weighted Progress** panel is a management/approval control panel and must not appear for view-only roles.

**Root cause:** The Gantt skeleton initially rendered both panels and their action buttons before the asynchronous permission response. After loading, the code retained the Weighted Progress panel for all viewers, disabled its controls, and hid only the baseline-capture button for users without approval permission. This contradicted the intended view-only layout and caused a visible state change after load.

**Source correction:** Weighted Progress now starts hidden in the Gantt skeleton and is revealed only after the Gantt/baseline API confirms canApprove. View-only users therefore never see a transient Weighted Progress panel; Baseline Comparison remains visible and its baseline-selection/comparison capability is unchanged. Users with approval permission retain both panels and their existing controls. No server authorization, permission grants, baseline data, progress calculations, API contract, schema, or database data changed.

**Regression coverage:** F118 now asserts the initial hidden state, persistent Baseline Comparison entry point, and permission-driven reveal of Weighted Progress. Exact-head automated CI is pending.

**Verification boundary:** Source/test change only. No TEST Apps Script push, deployment, merge, production operation, or live Google Sheets mutation was performed. Browser acceptance remains pending; PR #109 remains Draft/open/unmerged on the existing development branch.


## WP-CR11 — Comprehensive database audit/repair and persistent working-database reference (2026-12-23)

**User-confirmed direction — supersedes the earlier selective 14-header-only repair description below.**

### Purpose and operating rule
Database Repair must first audit the **entire current database** against the complete approved schema manifest, then correct all safe, unambiguous structural discrepancies it finds. It is not a utility limited to a hardcoded subset of tabs or headers. The schema manifest is the single source of truth for expected application tabs, required/optional status, canonical header names, and header order. The 14 previously approved headers are examples of known schema fields, not an exhaustive repair allowlist.

### Required end-to-end behavior
1. Audit every schema-defined tab: existence, required/optional status, exact header names/order, blank or duplicate headers, unexpected/extra columns, and other supported structural conditions.
2. Produce a complete pre-repair discrepancy report with tab, row/column/header, expected versus actual state, severity, and proposed action.
3. Classify discrepancies as safe automatic corrections, optional/non-blocking observations, or blocked items requiring explicit recovery/decision.
4. Back up and verify before any authorized mutation; apply all safe corrections derived from the manifest, including missing required tabs and missing headers in canonical positions.
5. Preserve existing records and values. Never silently delete or rename unknown columns, discard records, or guess at ambiguous mappings.
6. Fail closed for missing security-critical structures or any repair whose effect cannot be proven safe; do not create empty authentication/authorization/audit tables as a shortcut.
7. Re-audit after correction and report detected, corrected, unchanged, skipped, blocked, and unresolved items. Keep an operation journal and lifecycle-history evidence.
8. Keep destructive or live operations gated until the user's final Apps Script/runtime and live-database acceptance stage.

### Implementation gap to carry forward
The current source-level `DatabaseSchemaRepair.gs` implementation still contains the earlier 14-header allowlist and associated selective behavior. It must be reviewed and redesigned so repair candidates are derived from the complete schema manifest, with safe-correction classification and comprehensive pre/post audit reporting. Do not describe the current implementation as already satisfying the comprehensive rule. Keep the server gate and disabled UI state in place until the redesign is tested and accepted. This decision changes the intended repair scope; it does not authorize a live repair.

### Persistent working-database reference — avoid repeated uploads
The working reference workbook is committed in this same approved branch at repository root:

- File: `CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx`
- Branch: `pms-modernization/workspace-actions-and-compact-forms`
- Repository path: `CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx`
- Git blob at this checkpoint: `6e7513f8376233437924a7e53b32c3a32b45dec0`
- Snapshot date in filename: 2026-12-23.

**Continuation rule:** Future sessions must retrieve and inspect this committed workbook directly from the approved branch when database sample content is needed. Do not ask the user to upload it again merely to continue this work. First verify the branch, file path, and current blob/commit; treat the repository copy as the retained working snapshot and record any newer committed version when it changes.

**Freshness boundary:** This workbook is a dated working snapshot, not proof of the current live Google Sheets state. Ask for a newer export only when the user indicates the live database has materially changed since this snapshot, a new audit requires a more recent state, or the repository copy is missing/unreadable. Never imply that a repository snapshot automatically refreshes from Google Sheets.

### Snapshot audit observations (read-only)
- 32 workbook tabs: 30 schema-defined application tabs plus workbook-only `Roles` and `Import_Export_History`.
- All 30 schema-defined application tabs were present; the expected headers were present and no blank/duplicate header names were observed in the reviewed workbook.
- All 14 headers in the former selective repair scope were already present; no header repair was needed for this snapshot.
- Two repeated `Audit_ID` values were observed: `AUD-00008` (rows 9 and 10) and `AUD-00032` (rows 34 and 35). Investigate as record-integrity anomalies; do not auto-delete or treat as schema defects.
- These are workbook-only/read-only observations, not live Sheets verification or a full declaration of data integrity.

### Next actions
1. Redesign schema repair from the full manifest, not the old 14-header allowlist.
2. Continue read-only record and cross-tab integrity review using the committed workbook; investigate the two Audit_ID collisions without modifying evidence.
3. Update tests and tracking documents to reflect the comprehensive repair contract and the exact snapshot reference.
4. Do not request another upload unless the freshness boundary above is met.
5. No live Sheets/Drive mutation, deployment, merge, paid service, or billing change is authorized by this documentation update.

---

## WP-CR11 — Controlled schema-v8 repair implementation checkpoint (2026-12-23)

**Status:** Source-level repair planning/execution, Start Fresh hardening, and lifecycle-history retrieval are implemented. Automated regression suites passed. Repair and Start Fresh remain server-gated and disabled in the UI pending final Apps Script runtime and live-database acceptance.

### Controlled Database Structure Repair
New source file: `SOURCE_CODE/DatabaseSchemaRepair.gs`.

- Uses schema-v8's complete 30-tab manifest and the exact previously approved 14-header scope:
  - `Projects`: `Rollup_Weight_Basis`
  - `Activity`: `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure`
  - `Task`: `Progress_Measurement_Method`
  - `Progress_Updates`: `Evidence_Reference`
  - `Weekly_Reports`: `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`, `Snapshot_Source`, `Snapshot_As_Of`
- Creates missing required application tabs and initializes genuinely empty schema tabs with canonical headers. Missing optional tabs remain optional and are reported, not automatically created.
- Inserts only the approved missing headers at canonical positions. Existing columns and row values shift with the inserted columns; no existing cell values are rewritten.
- Blocks missing security-critical tabs (`Users`, `Auth_Credentials`, `Auth_Sessions`, `Role_Permissions`, `Audit_Logs`) for separate controlled recovery; it will not silently create empty login/security tables.
- Blocks unapproved header mismatches, duplicate/blank/unexpected/out-of-order headers, data-bearing sheets without a usable header row, and any non-v8 manifest. Extra/unclassified tabs are reported and left untouched by repair.
- Requires Administrator authorization and exact confirmation. Creates and structurally verifies a full pre-repair Drive copy before writes, journals each operation, rechecks each tab's precondition, reads every inserted header back, and runs schema-v8 post-write validation.
- Partial/uncertain writes produce a no-blind-retry result with backup and journal references. No automatic rollback is attempted.
- `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = false`; the endpoint is hard-gated even if invoked directly. UI control reads **Repair — Pending Live Acceptance**.

### Start Fresh and lifecycle history
- Start Fresh is hard-gated by `PMS_DATABASE_START_FRESH_ENABLED_ = false`, in addition to its disabled UI control.
- Its policy remains: preserve Users/password credentials; retain Auth_Sessions history but revoke active sessions; retain only Authentication/LOGIN audit rows; clear other classified data rows; rebuild Role_Permissions from the seven-role × module policy baseline; structurally verify backup before mutation; journal; verify postconditions; write lifecycle history.
- Lifecycle history is Administrator-only and bounded to the last 15 compact events in Script Properties. Backup, Restore (completed/blocked/failed/uncertain), Start Fresh, and Schema Repair outcomes are recorded; no new database tab is added.
- Database Management provides a history viewer. Restore remains sequential and is not independently destination-read-back verified.

### Automated regression evidence
- Database Schema Regression: **104/104** (run 51251516331).
- WP-SI01 Consolidated: **359/359** (run 51251516352).
- WP-SI02 Source Integrity: **203/203** (run 51251516326; rerun 51251534294).
- API Dispatcher Contract: **217/217** (run 51251516302; rerun 51251540377).
- Additional exact source-head suites: WP-SI01 **359/359**, WP-SI02 **203/203**, Database Schema **104/104**, API Dispatcher **217/217** on run group at commit `c2b788029678c76af46dd2fc085a1ed6d83d4fc7`; Start Fresh recovery tests passed in WP-SI02 on commit `abcbf07afd4e13d51331646091c271bf964dad44`; latest API dispatch test passed at `9290c36afd1bc86183a99a8dcd562f51b1c09497`.
- All cited runs completed with zero failures/skips. Counts overlap and are not additive. No live Apps Script runtime, browser acceptance, or Sheets mutation was performed.

### Repository and authorization state
- Approved branch: `pms-modernization/workspace-actions-and-compact-forms`.
- Exact latest source/test head: `9290c36afd1bc86183a99a8dcd562f51b1c09497`.
- PR #109 remains Draft/open/unmerged against `main`.
- Repository safety correction: a file-creation connector call briefly placed `DatabaseSchemaRepair.gs` on `main` (commit `fbd84f753a864f563e89a7f38f6f9008dbaf8cb8`). It was immediately deleted (commit `93293291de6517c275b8369e25a403e7899f62c8`); the main tree was verified not to contain the file. The file was recreated only on the approved modernization branch using an explicit tree/commit/ref update. No other main files were changed.
- No live Google Sheets/Drive operation, backup, restore, reset, repair, migration, staging copy, deployment, merge, new branch, paid service or billing change was performed.

### Next
1. Complete exact-head regression after the final workflow-trigger updates.
2. Keep Repair and Start Fresh disabled until final Apps Script runtime and live-database acceptance.
3. Complete live acceptance only at the user's planned final verification stage; no current source/mock result authorizes live execution.

---

## WP-CR11 — Start Fresh and lifecycle history implementation checkpoint (2026-12-23)

**Status:** Start Fresh backend hardening and shared lifecycle-history retrieval are implemented at source level. Exact-head automated regression passed. Destructive Start Fresh remains disabled pending final Apps Script runtime and live-database acceptance. Controlled schema repair remains pending.

### Start Fresh contract now implemented
- Preflight uses the complete schema-v8 manifest (30 application-owned tabs), checks exact ordered headers, requires all mandatory tabs, permits absent schema-optional tabs, and blocks unclassified workbook tabs. No legacy header auto-append is performed.
- A full Drive copy is created and reopened through the structural backup verifier before the first destination mutation. Verification proves tab order/names, used dimensions and headers; it does not prove cell-by-cell or workbook-feature equality.
- Preserve `Users` and `Auth_Credentials` records; preserve `Auth_Sessions` history while revoking all active sessions; retain only `Audit_Logs` rows where `Module_Name = Authentication` and `Action = LOGIN`.
- Clear all other data rows in classified schema-v8 application tabs and known workbook-only tabs `Roles` and `Import_Export_History`, retaining tab headers and formulas. Unknown extra tabs block reset pending classification.
- Replace all `Role_Permissions` data rows with the canonical seven-role × system-module baseline generated from `REQUIRED_SYSTEM_ROLES`, `SYSTEM_MODULES`, and `getRolePermissionCeiling_()`. Existing custom/obsolete rows are intentionally not retained; Client Presentation Export remains denied as in the existing seed policy.
- A bounded Script Properties operation journal and last-15 compact lifecycle history are written without creating a new database tab. Failure states are explicit and prohibit blind retries.
- Post-reset read-back checks verify schema-v8 structure, preserved user and credential identifiers, session-history retention and revocation, login-audit retention, exact role/module permission policy values, and absence of operational data rows (formula cells are retained).
- UI Start Fresh remains disabled and is labeled **Pending Live Acceptance**. Source/mock CI is not authorization to execute a live reset.

### Lifecycle history
- Added Administrator-only `apiGetDatabaseLifecycleHistory`, registered in the private API allowlist.
- Backup records success and structural-verification failure; Restore records completed, blocked, failed and uncertain outcomes; Start Fresh records completion.
- History is stored in Script Properties (last 15 compact events; bounded field whitelist and string lengths), not a new spreadsheet tab.
- Database Management now provides **View Lifecycle History** and shows operation, outcome, time, backup reference, restore counts, reset row counts, permission rows and session/login-audit preservation counts when present.
- Restore continues to disclose that it is sequential and has no independent full destination read-back verification.

### Exact-head regression evidence
Branch/source/test head: `35a9ee3dbccbb1b84eb72dd807699140be85d3dc`. All 18 triggered GitHub Actions runs on this exact head completed successfully (15 distinct workflow names; repeated runs are not additive):
- WP-SI01 Consolidated: **356/356**
- WP-SI02 Source Integrity: **203/203**
- Database Schema: **101/101**
- API Dispatcher Contract: **216/216**
- Database Import Preflight: **31/31**
- WBS Consumer Parity: **166/166**
- WBS Leaf: **121/121**
- Project Progress Integrity: **38/38**
- Progress Reporting Output Security: **7/7**
- Composite Permission: **21/21**
- Dependency & Archive Reconciliation: **9/9**
- Progress Log Lifecycle: **22/22**
- Project Controls Registry Recovery: **11/11**
- Weekly Report Contract: **21/21**
- Weekly Report Mutation Recovery: **12/12**
All reported runs: zero failures and zero skips. Suite totals overlap and must not be summed as unique tests.

### Remaining WP-CR11 work and boundaries
1. Implement controlled schema repair only from the approved schema-v8 migration scope; reject unapproved defects and preserve all existing records.
2. Complete integrity/history coverage for repair and other lifecycle operations; current history covers backup, restore and Start Fresh.
3. Keep Start Fresh disabled until owner-run Apps Script runtime and live database acceptance are completed.
4. No live Google Sheets/Drive mutation, backup, restore, reset, repair, migration, staging copy, deployment, merge, new branch, paid service or billing change was performed. PR #109 remains Draft/open/unmerged against `main`.


---

## WP-CR11 — Start Fresh backend hardening (2026-12-23)

**Implementation checkpoint:** Start Fresh source logic has been revised to match the owner's definition. The operation is source-level only; it has not been executed against Google Sheets or Drive.

- Preflight requires the complete schema-v8 manifest (30 schema tabs), exact ordered headers on every present schema tab, all required tabs, and no unclassified workbook tabs. Missing optional schema tabs are reported; reset does not create them. The former special-case legacy header append for Escalations / PMO_Snapshots has been removed from Start Fresh; run Cutover and approved repair first.
- A full workbook copy is created and reopened through `verifyDatabaseBackupCopy_()` before the first mutation. Its assurance remains structural (tab order/names, dimensions and headers), not cell-by-cell content equality.
- Preserve `Users` and `Auth_Credentials` rows. Preserve `Auth_Sessions` history but revoke every active session so old bearer tokens cannot continue. Preserve only `Audit_Logs` rows where `Module_Name = Authentication` and `Action = LOGIN`.
- Clear data rows from every other classified schema-v8 application tab and the known workbook-only tabs `Roles` and `Import_Export_History`; retain headers and formula cells. Unknown extra tabs block the reset until classified.
- Replace the complete `Role_Permissions` data area with the canonical matrix derived from `REQUIRED_SYSTEM_ROLES`, `SYSTEM_MODULES` and `getRolePermissionCeiling_()`. The matrix is generated as deterministic unique role/module pairs with stable new Permission_ID values; the Client Presentation Export module remains fully denied as in the existing safe seeder policy. This deliberately removes custom/obsolete permission rows and restores the approved baseline.
- Add bounded Script Properties lifecycle history (no new spreadsheet tab), operation journal checkpoints, no-blind-retry failure states, and post-reset read-back verification for schema, preserved account/credential identifiers, revoked sessions, retained login audit rows, role-permission policy values and empty operational data areas.
- UI Start Fresh remains disabled pending final Apps Script runtime and live-database acceptance. Source/mock CI does not authorize a live reset.
- Automated test additions cover permission matrix uniqueness/count/denial behavior, schema and backup preflight ordering, identity preservation, session revocation, authentication-only audit retention, postcondition verification, lifecycle journaling and the UI acceptance gate.
- Exact-head CI status is pending for the latest source/test/UI checkpoint; update this record with completed workflow IDs and pass counts after all runs finish.
- No live backup, restore, reset, migration, schema repair, Drive/Sheets mutation, deployment, merge, paid service or new branch was performed.

**Next:** finish exact-head CI; implement a read-only lifecycle history retrieval/view and connect the history to backup/restore as well as Start Fresh; then implement controlled schema repair from the approved schema-v8 migration scope. Keep destructive UI disabled until final live acceptance.

---

## WP-CR11 — Database Management UI lifecycle alignment (2026-12-23)

**Status:** Six-responsibility interface alignment implemented and exact-head source/mock regression verified. Backend repair, Start Fresh policy alignment and unified operation history remain pending; destructive Start Fresh is disabled in the UI until corrected.

- Replaced the previous mixed “Database Backup / Full Restore / Export” transfer modal with a “Database Management” panel organized around the six owner-approved responsibilities.
- **Audit** opens the existing Cutover Readiness diagnostic, which remains read-only.
- **Repair Database Structure** is visibly unavailable until a deterministic schema-v8 repair planner/executor is implemented and tested. No broad or blind header appender is exposed.
- **Backup** remains available and accurately describes its current assurance boundary: tab order/names, used dimensions and headers only, not cell-by-cell or workbook-feature equality.
- **Restore** remains available with explicit disclosure that it is sequential and has no independent full destination read-back verification.
- **Start Fresh** is disabled pending backend alignment. The current endpoint preserves existing Role_Permissions rather than rebuilding the approved baseline and preserves a broader set of settings/audit/dispatch/workbook data than the owner's reset definition.
- The legacy schema-v7 migration and blank-template controls were removed from the ordinary Database Management panel. Their backend code/gates were not used or invoked; blank template generation remains gated by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`.
- Scoped CSV export remains a distinct four-dataset Governance/Data Exports capability; the new panel provides navigation without misrepresenting it as a full-workbook export.
- Added a focused UI contract regression. An initial run exposed one obsolete assertion tied to the removed blank-template panel; the assertion was updated to test the new intended UI. Final exact tested source/test head: `3c49e172191d25b650f1ca50322489114b82ab37`.
- Exact-head CI: WP-SI01 Consolidated **353/353** (run 51247696711); Database Schema Regression **98/98** (run 51247696622); Progress Log Lifecycle **22/22** (runs 51247696674 and 51247707270); Project Controls Registry Recovery **11/11** (run 51247707212); Weekly Report Contract **21/21** (run 51247707279); Weekly Report Mutation Recovery **12/12** (run 51247707281). All seven distinct workflow runs succeeded with zero failures/skips. Suite counts overlap and are not additive.
- No backend reset/repair executor was changed; no spreadsheet, Drive, restore, reset, migration, staging copy, deployment or merge was performed. PR #109 remains Draft/open/unmerged.

**Next source work:** complete the Start Fresh preservation/reseed manifest and implement it with journaled recovery; then implement controlled schema repair from the existing approved WP-CR09 14-header scope (block all unapproved defects), and add post-operation schema/security verification plus discoverable lifecycle history without introducing an unapproved schema tab.

---

## WP-CR11 — PMO Tools database lifecycle UX target (2026-12-23)

The Database Management interface is to be consolidated around six responsibilities: (1) Audit Database Completeness via Cutover (read-only), (2) Repair Database Structure from an approved schema-v8 repair plan, (3) Back Up Current Database, (4) Restore from Previous Database, (5) Start Fresh Database with explicit security/login preservation and approved Role_Permissions reseeding, and (6) Database Integrity Verification and Operation History. Remove unrelated legacy schema-v7 migration and blank-template controls from this workflow; keep scoped CSV exports in the existing Governance / Data Exports area unless a simple navigation link is useful. Keep Start Fresh visually separate as destructive. Do not make an unavailable/inert control appear operational. Source-level UI/backend alignment and live acceptance remain separate gates.

---

# WP-CR13 — Live Read-only Schema Audit & Evidence Collection (2026-12-23)
**Status:** Read-only audit collector implemented; exact-head CI verification pending; owner-run live audit not performed.
- Added a manual owner-run audit function that inventories all schema-v8 application tabs and workbook-only tabs and runs the 14-field migration preflight without writes.
- The collector returns spreadsheet identity, ordered headers, dimensions, required/optional tab status, and an explicit read-only / no-authorization result. It does not read business-row values or perform backup/migration.
- Added regression coverage and workflow wiring. First CI attempt exposed one test-fixture expectation issue (workbook-only tabs are correctly included among extra tabs); corrected, but final exact-head CI has not yet been confirmed.
- Live Apps Script synchronization/execution remains pending. No deployment, live data mutation, backup, staging or migration performed.

# WP-CR12 — Migration Approval & Go/No-Go Control Package (2026-12-23)

**Status:** Approval package prepared; live execution not authorized.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

- Added `DOCUMENTATION/WP-CR12_MIGRATION_APPROVAL_AND_GO_NO_GO_CONTROL.md`.
- Consolidates the exact 14-header allowlist across Projects, Activity, Task, Progress_Updates and Weekly_Reports.
- Defines evidence gates for a fresh read-only live audit, full backup integrity, disposable staging rehearsal, production-adapter review and explicit target-specific user authorization.
- Distinguishes the historical 2026-12-22 user-reported baseline from evidence that must be freshly collected. The historical counts are not treated as current.
- Establishes NO-GO by default, explicit stop conditions, no-backfill/no-broad-migration rules, and no blind retry or automatic column deletion.
- Blank decision record; approval of this document or a general “continue” does not authorize a live write.
- **No live Google Sheets/Drive/Apps Script operation, backup, staging copy, migration, trigger, email, deployment or merge was performed.**

**Disposition: APPROVAL PACKAGE READY — LIVE EXECUTION NOT AUTHORIZED.**

---

# WP-CR09 — Read-only Schema Migration Preflight & In-memory Rehearsal (2026-12-23)

**Status:** Source implementation and exact-head regression verification complete.

- Added a pure schema-v8 migration preflight planner for the five approved physical tabs and exact 14-field WP-CR08 scope.
- The planner rejects duplicate, blank, unexpected, out-of-order or out-of-scope missing headers and emits canonical insertion positions only for eligible in-memory inputs.
- `READY_FOR_STAGING_ONLY` does not authorize a live write; the returned `liveMutationAuthorized` flag is always false.
- Added in-memory insertion simulation and negative/idempotency regression coverage. No production migration executor or spreadsheet write was introduced.
- Exact tested source/test head `e7df56aadbc8474a2d0f8d187aa90386e2f6b5d0`: Database Schema Regression **67/67**, WP-SI01 Consolidated **350/350**, and Progress Log Lifecycle Governance **22/22**; zero failures/skips (runs `51228008690`, `51228008743`, `51228008666`; counts overlap).
- Full scope: `DOCUMENTATION/WP-CR09_READ_ONLY_SCHEMA_MIGRATION_PREFLIGHT.md`. Actual Google Sheets staging and live acceptance remain deferred.

---

# Weekly Report schema mutation governance — 2026-12-23

Weekly Report record operations no longer append missing lifecycle/provenance headers as a side effect. The read-only validator requires the seven canonical retention fields and returns `SCHEMA_MIGRATION_REQUIRED` when fields are missing or duplicated. Save, delete and void are blocked until an approved schema migration is completed. No automatic repair, header write, column insertion or cache invalidation occurs.

The Digest Schedule interface already displays the safe, escaped field-level configuration diagnostic for INVALID/UNAVAILABLE stored configuration. Executive Dashboard progress reads use the canonical `Progress_Updates` table; remaining `Progress_Logs_Count` labels are reporting metric names, not sheet identifiers.

This source change is governed by WP-CR07. Exact tested source/test head: `140bb9d66bf39443b6e97a32eb952c123f80a273`. All **15/15 associated push workflows passed**, zero failed/skipped: WP-SI01 Consolidated **344/344** (run `51226529724`), WP-SI02 Source Integrity **203/203** (run `51226529843`), Weekly Report Contract **21/21** (run `51226529653`), and Weekly Report Mutation Recovery **12/12** (run `51226529723`), plus the other 11 associated regression workflows. Suite counts overlap and are not additive. Live schema repair and operational acceptance remain deferred.

---

# Production Cutover & Readiness Diagnostics — source/CI completion (2026-12-23)

**Status:** Source/CI complete; final live acceptance pending.

- The existing readiness feature now checks the canonical schema, exposes exact header exceptions, validates backend/frontend contracts, distinguishes unavailable operational state and shows a consolidated non-authorizing cutover evaluation.
- The Digest Schedule diagnostic distinguishes invalid/unavailable configuration and trigger inventory from verified zero/disabled state.
- Final source-level regression evidence: 14 workflows / 1,266 test executions, all passed. See DOCUMENTATION/WP-CR06_REGRESSION_VERIFICATION_AND_DOCUMENTATION.md.
- Live Apps Script/Google Sheets, browser, RBAC, backup/restore, trigger execution, deployment and production-owner acceptance remain deferred. The diagnostic does not authorize cutover.
- Final handoff: DOCUMENTATION/PRODUCTION_CUTOVER_READINESS_DIAGNOSTICS_FINAL_HANDOFF.md.

---

# Production Cutover Readiness — consolidated evaluation (2026-12-23)

**Status:** Source implementation and exact-head regression verification completed (61/61 tests passed; run 51220384754).

- The panel now separates structural schema status from the overall cutover evaluation.
- A schema failure blocks the evaluation; a structural pass remains NOT VERIFIED until final manual acceptance.
- Digest configuration and current-user trigger visibility are summarized separately; no project-wide trigger inventory is implied.
- Manual acceptance remains pending and the diagnostic never grants cutover authorization.
- Full evaluation contract: DOCUMENTATION/WP-CR05_CONSOLIDATED_CUTOVER_READINESS_EVALUATION.md.

---

# Digest Schedule — operational diagnostic hardening (2026-12-23)

**Status:** Source implementation and regression verification completed (API Dispatcher 213/213; run 51219611447).

- Digest configuration now reports NOT_CONFIGURED, VALID, INVALID or UNAVAILABLE rather than silently converting read/parse failures to disabled.
- Trigger inventory failures and unclassifiable configuration states are shown as unavailable/unverified, not as zero. The count is explicitly scoped to triggers visible to the current user.
- Scheduled digest execution fails closed when stored configuration is invalid/unavailable or an enabled schedule lacks its trigger identity.
- Save confirmation does not report a verified schedule state when trigger inventory is unavailable.
- Full audit: DOCUMENTATION/WP-CR04_APPLICATION_INTEGRITY_OPERATIONAL_DIAGNOSTICS.md.

---

# Production Cutover Readiness — API contract validation (2026-12-23)

**Status:** Source implementation and exact-head regression verification completed (60/60 tests passed; run 51218254065).

- The readiness frontend now rejects incomplete or internally inconsistent backend responses, including mismatched required/optional tab names, header-issue counts, tab/header statuses and schema-validity state.
- Trigger count nullability is validated against the availability flag. The display identifies the inventory as current-user-visible.
- Stale Project/request responses remain ignored; backend failure messages are HTML-escaped.
- Full request/response contract: DOCUMENTATION/WP-CR03_FRONTEND_BACKEND_API_CONTRACT_RECONCILIATION.md.

---

# Production Cutover Readiness — database structure detail (2026-12-23)

**Status:** Source implementation and exact-head regression verification completed (59/59 tests passed; run 51217828962).

- The readiness panel now includes tab-specific header contract exceptions: expected/actual header counts, missing canonical headers, unexpected headers, same-count order mismatches, duplicate headers and blank-header positions.
- Additional workbook tabs are listed as informational; missing optional application tabs remain distinct from missing required tabs.
- Header names are HTML-escaped before display. No spreadsheet data, schema, records or formatting are changed.
- Full audit: DOCUMENTATION/WP-CR02_DATABASE_STRUCTURE_AUDIT.md.

---

# Production Cutover Readiness — diagnostic UI alignment (2026-12-23)

**Status:** Source implementation and regression verification completed (59/59 tests passed; run 51217174278).

- The existing readiness panel now reports database structural status only; it no longer presents a “READY FOR CUTOVER” badge based solely on missing critical tabs.
- The panel displays all application-owned schema tabs and ordered-header status, differentiates required from lazy-created optional tabs, and distinguishes unavailable trigger inventory from a verified zero and discloses that the count is limited to triggers visible to the current user.
- The UI explicitly states that deployment, Apps Script runtime, browser/keyboard/mobile, RBAC, scheduled-job and production acceptance are not verified by this structural check.
- This is a bounded diagnostic correction, not a new application feature or a redesign of unrelated PMO panels.
- Full audit and exit criteria: DOCUMENTATION/WP-CR01_EXISTING_DIAGNOSTIC_ENGINE_ASSESSMENT_AND_HARDENING.md.

---

# WP-SI09 — Database Transfer UI alignment (2026-12-23)

**Status:** Implemented and source-level regression verified; live browser/Apps Script acceptance remains deferred.

- Renamed the database-copy action to **Create Full Database Backup**. Its description now explains that the copied spreadsheet is reopened and structurally checked before being reported as verified.
- The front end now requires a successful verification manifest (including tab count) before displaying backup success and reports the verified tab/data-row counts.
- Full Restore copy now explicitly states that application data values are replaced but spreadsheet presentation settings (formatting, column widths, validations, protections and filter views) are not restored.
- Uncertain restore messaging distinguishes the Audit_Logs partial-failure event from the independent Script Properties restore journal.
- Exact regression evidence is recorded in DOCUMENTATION/WP-SI09_EXIT_AUDIT.md. The final source/API suite passed; no live layout, browser, keyboard, mobile or Apps Script acceptance is claimed.
- No layout redesign, new feature, schema change, deployment, merge or live operation.

---

# Broader API Dispatcher regression reconciliation — 2026-12-22

**Status:** Completed at source/test level. The four failures from API Dispatcher run 51047774967 were traced and the regression assertions were aligned to the current implementation. No application source changes were required for this reconciliation.

- **F05:** Replaced obsolete literal Project Register warning-string assertions with checks for the current shared `mutationConfirmationFailureMessage_` helper and its Project/WBS/Activity/Progress Log/Weekly Report call sites. The helper distinguishes rejected, uncertain, missing, mismatched identity and wrong-Project confirmations; existing behavior remains under test.
- **F42:** Corrected the expected shared archive-helper occurrence count from 10 to 9 after inspecting the current `buildDatabaseImportPreflight_` function. The existing assertion that rejects legacy inline archive-string parsing remains.
- **B39:** Updated the test to reflect the current cascading WBS selector design: initial Activity selector is disabled, and `onActivityMainWbsChange` filters Activities by `Parent_Main_WBS_ID`, then disables the selector when no eligible Activity exists.
- **B41:** Updated the test to reflect the current Team Workload cascading design: initial Activity placeholder is disabled, and `onWorkloadModuleChange_` filters Activity options by the selected Module's `parentId`.
- **Regression change was test-only** in `tests/wp_si07_frontend_api_alignment.test.js`; no application source, API, permission, schema, database, workflow, or data behavior was changed.
- Exact tested commit: `64dcd7d3d5f617dbe70a2bf4bb94921ff992fa7b`. API Dispatcher **209/209 passed** (run `51049622345`). All six associated push/PR workflows passed: API Dispatcher, Progress Log Lifecycle (push + PR), Project Controls Registry Mutation Recovery, Weekly Report Contract, and Weekly Report Mutation Recovery. Run IDs: `51049622345`, `51049622464`, `51049632977`, `51049632989`, `51049633003`, `51049633182`.
- Earlier Project Overview-focused evidence remains separate: WBS Consumer Parity **166/166** (run `51047775059`) and WP-SI01 Consolidated **334/334** (run `51047775080`). These were not rerun by the test-only API Dispatcher correction.
- Browser/keyboard/mobile acceptance, Apps Script runtime, live Google Sheets integration, identity/role behavior and production operations remain untested and deferred to the user's final acceptance. PR #109 remains Draft/Open/Unmerged; no merge or deployment.

---

# Project Overview refresh and chart-state hardening — 2026-12-22

**Status:** Implemented at source level. Focused Project Overview and consolidated regression suites passed. One unrelated API Dispatcher suite remains red due to four unrelated source/test expectation mismatches outside this change. Browser, Apps Script runtime and live Sheets acceptance remain deferred.

- Retained the existing two-minute refresh cadence; no increase in polling frequency.
- Same-Project refresh requests are coalesced. A request for another Project supersedes the older request. Success/failure callbacks are ignored when their request is stale, the selected Project changes, or the user has left Project Overview.
- Identical response payloads are fingerprinted and skipped, avoiding a full dashboard DOM/chart rebuild when nothing changed.
- Background refresh failures leave the last usable dashboard visible; explicit/manual load failures retain the visible error state.
- Actual/Weighted metric mode and Module/Activity filter are held in APP_STATE and restored after a changed-data refresh.
- Existing Chart.js canvas nodes and chart instances are retained across changed-data renders. The overall doughnut chart data and WBS chart datasets/options are updated in place; chart updates use update('none').
- Added explicit Project Overview state fields to APP_STATE and focused regressions for request coalescing, stale-tab response rejection, unchanged-response skip, state retention, chart reuse and JavaScript syntax.
- Source changes are in SOURCE_CODE/index.html (source commits 5aada8e1cad5407fc0ffe548609f37edca5337b1, 7e604604945b4538b1a7d271fd410e3bbae69b92, 3f82606c3a60fbc204d424debbaf22ef37ce5a02). Regression tests are in tests/wbs_consumer_parity.test.js (latest test commit db7f789d91014fd369c952fd525561d68e2f70d6).
- WBS Consumer Parity: **166/166 passed** (run 51047775059); WP-SI01 Consolidated: **334/334 passed** (run 51047775080). All four associated PR workflows passed. Across the 17 push workflows, 16 passed and API Dispatcher Contract Regression failed on four assertions in unrelated F05/F42/B39/B41 areas of tests/wp_si07_frontend_api_alignment.test.js; those assertions concern stale Project Register text/method-count and WBS/Team Workload selector expectations, not Project Overview code touched here. No unrelated code was changed to mask those failures.
- No backend/API, schema, permission, data, database, deployment or merge changes. No paid services. Final browser/keyboard/mobile, Apps Script runtime and live Google Sheets verification remain pending.

---
# Parent-filtered Module / Activity form selectors — 2026-12-22

**Status:** Implemented at source level; focused regression suites passed. Browser/live operational acceptance remains pending.

- Applied cascading Module → Activity selection to Project Controls forms with both selectors: Deliverables, Permits, Risks, Issues and Approvals.
- Activity options now include only children of the selected Module. Changing or clearing Module clears Activity; Modules without Activities show an explicit empty state and disable the Activity selector.
- Existing registry edits restore Activity only after verifying that its parent matches the saved Module; invalid/stale pairs are not retained.
- Applied the same behavior to Team Workload assignments, including parent-change clearing and validated edit restoration.
- Existing Task form and Daily Progress Log cascading selectors remain unchanged. No database/schema, backend/API, permission, WBS hierarchy, progress calculation or workflow changes.
- Added regression coverage for registry and Team Workload cascading behavior and updated output-encoding checks to verify escaped values in the filtered option renderer.
- Verified CI: WBS Consumer Parity **164/164** (run `51008605533`); WP-SI01 Consolidated **331/331** (run `51008605525`); WP-SI02 Source Integrity **189/189** (run `51008948715`); Progress Log Lifecycle **22/22** (run `51008948702`); Project Controls Registry Mutation Recovery **9/9** (run `51008648162`). All listed runs passed with zero failures/skips. These are component workflow runs associated with the source/test commits in this change sequence, not one single combined workflow run.
- An initial SI02 run failed on two stale escaping assertions and one stale import-preflight expectation. The escaping assertions now target the filtered option renderer, and the import-preflight assertion now checks the strict Task→Activity parent requirement. The latest SI02 run passed 189/189.
- Browser/keyboard/mobile and live Apps Script/Google Sheets acceptance remain deferred. No merge or deployment.

---

## Gantt Chart — freeze WBS and progress columns (2026-12-22)

- Keep WBS No., WBS / Task, Assigned, Earned and Progress visible while the user scrolls horizontally through the timeline.
- The timeline remains horizontally scrollable; the existing vertical scroll viewport and sticky header are retained.
- Sticky left offsets for Assigned, Earned and Progress are calculated from the adjustable WBS / Task column width. The fixed Progress edge has a subtle shadow to distinguish it from the scrolling timeline.
- Frozen cells retain their row/header backgrounds and hierarchy styling.
- Presentation-only. No schedule, progress, calculation, API, backend, data or schema changes. Verify horizontal/vertical scrolling, column resizing, keyboard interaction and narrow viewport behavior during final browser acceptance.

---

## WBS and Gantt hierarchy visual simplification (2026-12-22)

- WBS No. values are flush-aligned at every hierarchy level; the third-level Task number has no extra left indent.
- The redundant Record ID column is removed. Expand/collapse controls sit beside Module and Activity names; Task rows do not show a placeholder dot.
- The WBS table now has nine columns, with empty-state and integrity-warning spans updated accordingly.
- Gantt Activity rows use a subtle 8px indent and Task rows a restrained 16px indent. Orphan rows remain visually distinct.
- These are presentation-only changes; hierarchy behavior, numbering and record identity remain unchanged.

---

## Project Overview — responsive KPI breakpoints (2026-12-22)

- Keep seven KPI cards in one row only at wide desktop viewport widths (`2xl`).
- Use four columns at `lg`, two at `sm`, and one below `sm`. This lets browser zoom naturally move the cards into a less crowded arrangement before text wrapping makes the seven-column layout uneven.
- Preserve equal 120px card height, consistent padding and internal alignment at every breakpoint; retain all existing card content and behavior.
- Presentation-only; no changes to calculations, APIs, permissions, backend, database, schema, or charts.
- Validate actual browser zoom and responsive widths during final user acceptance.

---

## Project Overview — KPI card dimension consistency (2026-12-22)

- Preserve the one-row, seven-column desktop arrangement; do not redesign it into multiple desktop rows.
- All seven KPI cards use a consistent 120px height, padding, internal flex layout, label reservation and supporting-text reservation. Values align consistently across cards.
- Supporting text is clamped to two lines to prevent content-dependent card height. The Earned Project Weight card uses a non-visible spacer for the shared supporting-text slot.
- This is presentation-only. Keep the existing KPI order, labels, colors, values, calculations, data sources, responsive breakpoints, charts, APIs and database contracts unchanged.
- Focused source regression was added; browser/responsive/keyboard and live Apps Script/Sheets acceptance remain part of final user validation.

---

## Strict WBS hierarchy — frontend correction (2026-12-22)

**Current hierarchy:** Project → Module → Activity → Task. This supersedes earlier UI notes that described the Activity selector as optional or allowed direct Module Tasks. Older optimization notes later in this file that mention direct-Task indexing, display, or export describe the former compatibility model and are historical only; they do not authorize or define the current hierarchy.

- Task creation/editing requires both the owning Module and a Parent Activity. The Activity selector is populated only with Activities under the selected Module; it is unavailable when no eligible Activity exists.
- WBS tree and Gantt show Tasks only beneath their valid Activity. Orphan Tasks are not rendered as valid Module children; they appear in integrity diagnostics.
- Project Overview breakdown and hierarchy exports use the same strict parent chain. Invalid Task records are listed separately as hierarchy exceptions.
- Numbering follows Module 1.0, Activity 1.1, Task 1.1.1; no direct Module Task number is generated.
- Daily Progress Logs target an Activity leaf or a Task under an Activity. A Module with no Activities remains a progress-bearing leaf and is updated through the existing Project Progress **Update WBS Progress** action.
- Backend and frontend changes are aligned. The 624 passing assertions are a combined checkpoint across four related runs at component heads, not one exact-head CI run; see `DEVELOPMENT_STATUS.md` for run IDs and commit-head qualifications. The PR-triggered CI at the pre-documentation source checkpoint is recorded in `SESSION_HANDOFF.md`; subsequent commits in this documentation pass changed documentation only. Final browser, keyboard, mobile, Apps Script runtime and live Sheets acceptance remain deferred to the user.

---

## Project Overview — Earned Project Weight card (2026-12-22)

- Removed the redundant subtitle “Weighted WBS accomplishment (not monetary EV)” beneath Earned Project Weight.
- Preserve the KPI label, value, calculation, and all underlying data and reporting behavior; presentation-only change.

---

## Hierarchical WBS numbering — 2026-12-22

- Added a dedicated WBS No. column to the WBS / Schedule hierarchy and Gantt Chart.
- Module: `1.0`; Activity: `1.1`, `1.2`, …; Task under an Activity: `1.1.1`, `1.1.2`, … .
- Only valid Tasks under an Activity are numbered; orphan Tasks are excluded from the valid hierarchy and shown as integrity exceptions.
- Numbering is generated from ordered hierarchy data at render time; it is not a stored field and does not alter record IDs, APIs, progress, schedules, or database schema.
- Original record IDs remain available in row tooltips.
- Exact source/test head `444e3629839f6771ee3ecd740f9ce714dd769d0f` passed all four focused workflows: 618/618 assertions, zero failures or skips.

---

## Gantt Chart — WBS label clarity and adjustable name column (2026-12-22)

- Use item names as the visible WBS / Task labels; retain record IDs in hover title text and all underlying records.
- Do not repeat progress ownership guidance on every Activity row or Task bar tooltip. Project Progress remains the designated WBS progress editor; Gantt remains schedule monitoring and Task schedule quick-edit.
- Keep the separate quantity-based roll-up note and data-integrity/dependency warnings where relevant.
- Provide a keyboard-accessible draggable column separator with a 220px–560px range. Preserve the selected width in application state during the current session and apply it consistently to the WBS / Task header and all rows.
- Preserve the existing Weighted Progress and Baseline Comparison cards, including their current permission behavior.

## WBS and Schedule hierarchy display-level control — 2026-12-22

- Added a **Show hierarchy** selector with Level 1 (Modules), Level 2 (Modules + immediate Activities), Level 3 (all valid Tasks), and Custom.
- Individual Module and Activity chevrons remain available; using one switches the selector to Custom so mixed branch expansion is preserved.
- Display-only behavior: no record, schedule, progress, API, or schema changes. Selection persists within the current application session and is reapplied on WBS refresh.
- Source-level implementation and focused regression added; exact-head push CI passed 4/4 workflows. Final browser/keyboard/mobile acceptance remains pending.

---

## Project Progress WBS editor compact action — 2026-12-22

- Replaced the full-height WBS progress target list with an **Update WBS Progress** toolbar action beside **Submit Daily Progress Log** (when the corresponding actions are available).
- The modal uses one dropdown containing only eligible editable Modules, Activities and Tasks. Progress fields appear only after a target is selected; clearing the selection hides them. No eligible targets means no WBS update action is shown.
- Preserved the existing progress API calls, authorization, measurement rules, remarks/evidence requirements, audit and roll-up behavior. No schema or runtime behavior change.
- Focused regression updated; exact-head CI pending. Final browser, keyboard and mobile acceptance remains with the user.

---

# PMS-VRY UX/UI Modernization Plan

## Objective

Modernize the PMS-VRY web application into a coherent, professional project portfolio and controls workspace. Improve visual consistency, navigation, data presentation, responsive behavior, accessibility, and maintainability while preserving the existing PMIS business rules and Apps Script architecture.

## Design direction

- Enterprise PMIS visual language: restrained navy/indigo, neutral surfaces, clear typography, consistent spacing and status colors.
- Consistent page and workspace hierarchy; users should always understand which portfolio, project, Module, Activity, or Task they are working in.
- Content-driven panels and dialogs; do not stretch short forms to fill the viewport.
- Responsive layouts: single column on phones, two columns on compact screens, and up to three columns for dense forms where appropriate.
- Consistent loading, empty, success, warning, and error states.
- Keep dependencies and hosting within the zero-cost constraint; do not introduce paid UI services.

## Work packages and acceptance criteria

### WP-UX01 — Design system and CSS consolidation (Critical)

Scope:
- Inventory repeated `:root`, theme, header, sidebar, panel, form-control, and responsive CSS rules.
- Establish a single documented token set for colors, spacing, radii, shadows, typography, and breakpoints.
- Consolidate duplicate/overriding rules incrementally.
- Preserve current light/dark theme behavior and reduced-motion support.

Acceptance:
- No unintended duplicate/conflicting component rules remain in the consolidated areas.
- Existing screens retain their business functionality and theme behavior.
- Responsive breakpoints are deliberate and documented.

### WP-UX02 — Navigation and workspace redesign (High)

Scope:
- Clarify portfolio administration versus project execution.
- Improve active navigation, page titles, breadcrumbs/context, project identity, and action grouping.
- Keep Module → Activity → Task terminology consistent.

Acceptance:
- Navigation state is visually clear.
- Users can identify their current project/workspace and hierarchy.
- Mobile navigation remains usable without obscuring primary content.

### WP-UX03 — Standardized modal and form architecture (Critical)

Scope:
- Inventory all static and dynamically generated Add/Edit/Details dialogs.
- Standardize modal width tiers, maximum height, internal scrolling, header/footer placement, spacing, button alignment, and responsive behavior.
- Keep short forms compact and let complex forms use more width only when justified by field density.
- Standardize dialog labels, Escape/backdrop close behavior where safe, focus handling, and body scroll locking.
- Ensure the Task form requires a valid Module → Activity → Task parent chain.

Initial size guidance (subject to content validation):
- Compact: approximately 34–38rem.
- Standard: approximately 44–48rem.
- Wide: approximately 52–56rem.
- Maximum height: approximately 85vh, with internal scrolling for long content.
- Mobile: viewport-width minus safe side margins; avoid horizontal overflow.

Acceptance:
- All Add/Edit dialogs use a documented size tier or a justified exception.
- Short forms do not show excessive blank space.
- Long forms scroll internally while dialog actions remain reachable.
- Dialogs fit phone and desktop viewports.
- Existing form IDs, handlers, validations, and data payloads remain intact unless separately approved.

### WP-UX04 — Dashboard, tables and data visualization (High)

Scope:
- Improve KPI hierarchy and visual prioritization.
- Standardize table headings, row density, number/date alignment, status badges, search/filter/action placement, and empty/loading/error states.
- Use responsive card or controlled horizontal-scroll patterns for dense tables.
- Keep financial and schedule data legible and consistently formatted.

Acceptance:
- Key project health, schedule, progress, financial, and risk information is easy to scan.
- Table actions and status meanings are consistent.
- No important data is hidden on smaller screens.

### WP-UX05 — Notifications, validation and accessibility (High)

Scope:
- Replace inconsistent native alerts/confirms/prompts where feasible with consistent in-app feedback and confirmation patterns.
- Improve inline validation and actionable error messages.
- Ensure dialog names, labels, keyboard access, visible focus, focus restoration, and reduced-motion support.
- Preserve security-sensitive confirmation steps.

Acceptance:
- Feedback is consistent and specific.
- Keyboard users can open, use, and close dialogs.
- Focus is not lost behind a closed dialog.
- Destructive actions retain appropriate confirmation safeguards.

### WP-UX06 — Frontend performance and maintainability (High)

Scope:
- Identify repeated inline markup/logic and oversized frontend responsibilities.
- Separate reusable presentation helpers into Apps Script HTML partials only where this reduces complexity without disrupting deployment.
- Avoid unnecessary dependencies and load expensive visualization code only where justified.
- Keep the Apps Script source structure compatible with the existing project.

Acceptance:
- Changes are incremental and maintainable.
- No paid dependencies or hosting are introduced.
- Existing server calls and authorization boundaries remain intact.


## Current authoritative programme status and closure sequence

This status snapshot supersedes earlier sequencing notes and historical “next step” entries below. Historical entries are retained as an audit trail; they are not current instructions.

| Work package | Current status | Closure focus |
|---|---|---|
| WP-UX01 — Design system and CSS consolidation | **Done — source-level scope** | User-accepted browser, keyboard, and physical mobile verification limitations remain explicit residual risks for final acceptance. |
| WP-UX02 — Navigation and workspace redesign | **Done — source-level scope** | Final browser, keyboard, responsive viewport, and Apps Script role-change verification remains reserved for the user's final acceptance stage. |
| WP-UX03 — Standardized modal and form architecture | **Done — source-level scope; user-approved** | Browser rendering, actual keyboard execution, mobile-device acceptance, and Apps Script runtime remain deferred to final user acceptance. |
| WP-UX04 — Dashboard, tables and data visualization | **Done — source-level scope** | Final browser rendering, responsive overflow, chart rendering, and assistive-technology acceptance remain deferred to final user acceptance. |
| WP-UX05 — Notifications, validation and accessibility | **Done — source-level scope** | Browser, Apps Script runtime, live data, email, trigger, printing, and role workflows remain for final acceptance; known Users & Permissions defects remain open. |
| WP-UX06 — Frontend performance and maintainability | **Done — source-level scope** | Actual browser profiling, Lighthouse/network measurements, and live Apps Script performance remain deferred to final acceptance; no measured performance claim is made. |

**Next closure sequence:** WP-UX02 → WP-UX03 → WP-UX04 → WP-UX06 → programme scope freeze → final user-led browser, Apps Script runtime, and live Google Sheets acceptance.

Do not reopen WP-UX01 or WP-UX05 for cosmetic refinement unless a concrete, material defect is discovered. Do not create additional work packages. Improvements outside the approved scope belong in a future backlog.

## Programme Definition of Done and scope freeze

The source-level modernization programme is ready for implementation closure when:
1. All six approved work packages meet their documented source-level scope, with each criterion recorded as evidenced, not applicable, accepted limitation, or outstanding.
2. No unresolved critical/high-severity source defect remains within the approved UX/UI scope.
3. Available static/source checks and deterministic regression/parity checks pass, with exact limitations recorded. Do not imply a browser, Apps Script, identity, or live-data test passed when it was not run.
4. `DEVELOPMENT_STATUS.md` and this plan agree on work-package status, residual risks, and the next action.
5. Both documents contain the final acceptance checklist and handoff. Scope is then frozen; new enhancements are deferred to a future backlog.

The user's final operational verification is a separate acceptance stage, not a reason to keep adding source changes indefinitely. It includes browser/responsive/keyboard acceptance, actual Apps Script runtime, live Google Sheets persistence and identity/role workflows, and relevant operational functions. Previously reported Users & Permissions defects must be retested and explicitly dispositioned. No production deployment, live data mutation, or destructive test is authorized by this plan.

## Continuous improvement cycle

1. Assess the current source and record the baseline.
2. Identify concrete usability defects and affected screens.
3. Prioritize by user impact, risk, and implementation cost.
4. Implement a small, reviewable change.
5. Verify statically and with available tests.
6. Record actual results and limitations.
7. Carry forward the next specific improvement.

## Non-regression controls

Do not unintentionally change:
- Database tabs, headers, schemas, or data migration behavior.
- Module, Activity, and Task IDs or hierarchy.
- Scheduling, dependencies, Gantt, progress roll-up, or parent status propagation.
- Financial, EVM, procurement, reporting, and executive dashboard calculations.
- Authentication, authorization, Google identity, session handling, and audit trails.
- Apps Script API contracts and existing integration behavior.

No live spreadsheet, production deployment, role/account mutation, paid service, or merge into `main` without explicit authorization.

## Modal inventory — source audit baseline (2026-12-17)

The current `index.html` contains multiple modal families rather than one universal dialog system. The following are confirmed implementation groups from source inspection; this is an inventory baseline, not a claim that every modal has been runtime-tested.

| Dialog family | Current implementation | UX/UI concern / treatment |
|---|---|---|
| Module, Activity, Task | Shared `enableProjectFormModal_` wrapper; compact/standard/wide widths; content-sized shell with bounded scroll | Primary standardization target. Initial sizing/grid changes are committed. Keyboard focus and Escape handling have now been added to this family. |
| Controls registry, Daily Progress Log, Weekly Report, Team Workload, Procurement, Finance | Same shared project-form wrapper | Reuse shared sizing and interaction behavior; validate each form's field density and footer behavior. |
| User edit | Static, independently authored modal, max-width 2xl, 85vh scroll | Accessible dialog name, labeled close control, shared focus entry/return, Escape and Tab handling, and viewport-safe internal scrolling added. Preserve user/role behavior. |
| Record details | Dynamically created read-only modal, max-width 4xl, 85vh outer height with internal content scroll | Viewport cap, programmatic focus fallback, shared focus entry/return, Escape and Tab handling, and scroll-lock coordination added; preserve field-aware read-only presentation. |
| Executive dashboard | Dynamic wide modal, max-width 5xl, 85vh, flex column with scrollable body | Viewport cap and mobile-safe overlay gutters aligned; keep as a justified wide exception and continue reviewing header/close and keyboard behavior. |
| Database transfer and overview report builder | Dynamically created compact/medium panels with independent close/remove logic | Both now have named dialog semantics, labeled close controls, compact sticky headers, 85vh viewport caps, and internal scrolling. Existing actions and safeguards preserved. |
| Governance, alerts, schedule risk, PMO digest, digest schedule, escalations, snapshots/templates, cross-work, cutover readiness, client deck | Several dynamically generated administrative/reporting dialogs | Review each for width/height, scroll ownership, close behavior, accessible name, focus restoration and mobile layout. Treat dashboards/decks as justified wide exceptions. |

### Shared project-form accessibility work completed

- Focus is moved into the dialog when opened.
- Tab and Shift+Tab are contained within the active project-form dialog.
- Escape closes the topmost active project-form dialog.
- Focus returns to the element that opened the dialog when closed.
- Body scrolling remains locked while another visible fixed overlay is still open.
- The dialog shell has a programmatic focus fallback.

These are source-level changes only. Browser/keyboard acceptance testing remains outstanding. The focus trap is currently scoped to the shared project-form modal family; it is not yet a global modal manager for every independent dialog.

### WP-UX03 progress — independent dialogs

- User Edit now exposes a named modal dialog, has an explicitly labeled close control, and uses shared focus entry/return, Escape close, Tab/Shift+Tab containment, and body-scroll coordination.
- Record Details now uses an 85vh viewport cap (down from 92vh), retains its wide read-only layout and internal content scroll, and uses the same keyboard/focus and body-scroll behavior.
- The shared auxiliary-dialog helper preserves the original return-focus target if Record Details refreshes its contents after loading reference names.
- Administrative/reporting overlay gutters were normalized to responsive `p-2 sm:p-4`; the oversized 88vh/90vh administrative shells were reduced to 85vh while preserving their internal scrollable body regions.
- Database Transfer and Overview Report Builder now use compact, viewport-bounded scroll shells with sticky headers and accessible dialog/close labels. Existing export, import, reset, and report-generation handlers were retained. Both now enter through the shared auxiliary-dialog focus helper, support Escape and Tab/Shift+Tab containment, restore focus on close, and coordinate body-scroll locking. Their remove-on-close behavior is retained through the shared close helper.
- The Executive Portfolio Dashboard now has a programmatically named dialog and uses the shared auxiliary-dialog behavior for focus entry/return, Escape close, Tab/Shift+Tab containment, and body-scroll coordination. Refreshing an already-open dashboard no longer steals focus from the active control. The same behavior and programmatic dialog names now cover Governance Admin, PMO Alerts, Schedule Risk, PMO Digest, Digest Schedule, Escalations, Snapshots & Templates, Cross-Module Work, Cutover Readiness, and the Client Presentation Generator.
- The shared keyboard handler now selects the topmost visible overlay by computed z-index rather than relying only on DOM insertion order, so nested higher-layer dialogs (such as Record Details) receive Escape and Tab handling ahead of underlying panels.
- The Gantt Quick Edit drawer is explicitly labeled as a region, opens focus on its first editable control, has a named close action that restores focus to its invoking control when possible, and uses a one/two/three-column responsive form layout (single column on narrow screens). It remains a non-modal in-page drawer rather than being misrepresented as a dialog.
- The nine shared Add/Edit forms now use mobile-first responsive grids: Module, Activity, Task, registry and Daily Log forms use up to three columns; Weekly Report, Workload, Procurement and Finance use up to four columns. Field spans now match the breakpoints so controls do not overflow narrow layouts.
- These changes are source-level only; they have not been keyboard- or browser-tested.

### Additional static form review

- Project Register now uses a mobile-first one/two/four-column layout instead of switching directly from one to four columns at the medium breakpoint. All 21 single-control labels are associated with their input/select IDs; the combined Health & Priority control is exposed as a labeled group.
- User Edit now uses a one/two-column responsive grid, its six labels are explicitly associated with their controls, and the existing 85vh scrollable modal and shared keyboard/focus behavior remain intact.
- User Add was reviewed and already has clearly separated Identity, Login and Access, and Project Assignment sections with associated labels and responsive grids; no change was needed.

### Remaining WP-UX03 work

1. Review dynamically rendered Add/Edit templates and their action rows, labels, and responsive spacing outside the nine shared project-form dialogs; do not change field/API behavior.
2. Continue reviewing width tiers, sticky headers, close controls and mobile layout, retaining justified wide exceptions for dashboards and presentation decks.
3. Validate short and long forms at desktop and narrow mobile viewport sizes.
4. Run source/static checks and record the limits of any checks that cannot run without the Apps Script browser runtime.


### WP-UX03 continuation — dynamic utility forms (2026-12-18)

- Reviewed the dynamically generated Database Transfer and Project Overview Report Builder panels in the current index.html source.
- Project Overview Report Builder section-selection checkboxes now use a one-column mobile layout and two columns from the small breakpoint upward.
- Project Overview Report Builder actions now stack in reverse visual order on narrow screens, use full-width controls on mobile, and return to a right-aligned inline row on larger screens.
- Database Transfer's spreadsheet source field now has a visible label explicitly associated with its input ID; URL autocomplete is enabled. The import action is full-width on narrow screens and auto-width on larger screens.
- Existing element IDs, click handlers, import safeguards, report-generation handlers, and server API calls were preserved.
- This is source-level refinement only; visual browser acceptance and Apps Script runtime testing remain outstanding.


### WP-UX03 continuation — generated Controls Registry form (2026-12-18)

- Generated Controls Registry field labels now explicitly reference their corresponding generated input/select IDs.
- The registry form action row now stacks on narrow screens and returns to a right-aligned row at wider breakpoints.
- Existing field IDs, required attributes, button types, handlers, payload construction, and API operations were preserved.
- Static source verification only; visual and keyboard browser acceptance remains outstanding.


### WP-UX03 continuation — operational Add/Edit forms (2026-12-18)

- Added explicit label-to-control associations for 54 fields across Daily Progress Log, Weekly Report, Team Workload, Procurement, and Finance forms.
- Standardized all five action rows for narrow screens: Reset and Save controls stack and use full width on mobile, then align right in a row at larger widths. The Finance action row now spans its responsive grid.
- Existing form/control IDs, required attributes, submit/reset handlers, API calls, and payload behavior were preserved.
- Static source verification only; visual, keyboard, and Apps Script runtime acceptance remains outstanding.


### WP-UX03 continuation — hierarchy forms and independent dialog refinement (2026-12-18)

- The Module, Activity, and Task Add/Edit forms now expose accessible names for all 30 visible controls (7, 8, and 15 respectively). This includes selects and date inputs, which previously relied on placeholders, option text, or title attributes.
- The three hierarchy-form action rows now stack on narrow screens; Reset, Cancel Edit, and Save controls are full-width on mobile and auto-width at the small breakpoint and above.
- The Client Presentation Generator now has four explicit label/control associations, a one/two/three-column responsive field grid, responsive content padding with contained vertical scrolling, and a header that stacks on narrow screens.
- Eleven independent administrative/reporting dialog headers now use a responsive stacked-to-horizontal layout and smaller mobile gutters. Existing dialog width tiers, 85vh viewport caps, and internal scroll regions are retained.
- Existing IDs, required attributes, submit/reset handlers, API calls, payloads, and business logic were preserved.
- Static verification only: 30/30 hierarchy controls have accessible names; all four Client Deck labels are associated; all 11 targeted independent dialog headers have the responsive layout class; the hierarchy forms retain responsive action rows. No browser, keyboard, JavaScript runtime, Apps Script, or mobile-device acceptance was performed.


### User acceptance record — 2026-12-18

- User explicitly provided: **“Browser Acceptance - I accept.”**
- Recorded as user acceptance/sign-off of the current WP-UX03 UI changes presented for review.
- This is a user acceptance decision; it is not evidence that automated browser tests, a separate browser session, keyboard test execution, Apps Script runtime tests, or mobile-device tests were run. Those technical verification items remain unperformed unless separately evidenced.
- WP-UX03 may be reported as **User-Accepted (scope presented)**, but must not be marked **Done** until the remaining applicable technical checks and work-package DoD evidence are completed or explicitly dispositioned.


### WP-UX03 continuation — remaining dynamic form and independent-dialog audit (2026-12-18)

- Rechecked the complete form inventory in `index.html`: login, Project Register, Add User, Edit User, Module, Activity, Task, Controls Registry, Daily Progress Log, Weekly Report, Team Workload, Procurement, and Finance. No additional unreviewed Add/Edit form template was found in the current source inventory.
- Rechecked 13 independently rendered administrative, reporting, utility, and presentation dialogs. All retain bounded 85vh viewport shells; long content has internal scrolling. The administrative/reporting workspaces use flex-column shells with independently scrollable bodies; Database Transfer and Project Overview Report Builder use bounded scrolling panels with sticky headers.
- Widths remain intentionally tiered: narrow utility dialogs and wider administrative/reporting workspaces (4xl–6xl) for dense tables and multi-column content. No blanket width change was warranted.
- Close controls are present and expose accessible names through visible Close text or explicit aria-labels. Shared auxiliary-modal focus/keyboard behavior remains applicable.
- No code change was made in this audit because no additional defect was substantiated. This is static source inspection, not browser, keyboard, Apps Script runtime, live database, or mobile-device testing.
- WP-UX03 remains User-Accepted (scope presented), but not Done. Technical acceptance evidence and any test limitations still require disposition.


### WP-UX03 verification inventory and browser acceptance checklist (2026-12-18)

- The active branch currently contains seven tracked files and no test/spec files, package manifest, lint configuration, or GitHub Actions workflow. The latest combined commit status returned no CI status entries.
- Additional source inventory found 13 form IDs and 13 independently rendered modal templates. A simple literal-ID scan found only the expected generated Controls Registry template token repeated; runtime DOM uniqueness still requires browser verification.
- Future authorized browser/keyboard acceptance should cover: responsive widths (desktop/tablet/mobile); all nine shared Add/Edit forms; Project Register and User Add/Edit; all independent dialogs; internal scrolling and close controls; initial focus, Tab/Shift+Tab containment, Escape, focus restoration, and stacked-dialog order; visible focus indicators; reduced-motion and dark-theme presentation.
- Keep this pass read-only. Do not submit records or invoke database import/export, Start Fresh, or other live administrative actions. Destructive testing must not use production data.
- Browser, keyboard, Apps Script runtime, live Sheets/identity, and physical mobile tests have not been evidenced. WP-UX03 remains User-Accepted (scope presented), not Done.


### WP-UX01 kickoff and CSS baseline — 2026-12-18

- Audited the primary global stylesheet in `index.html` before editing.
- Baseline: 167 parsed CSS rule blocks; two competing `:root` token blocks; repeated foundational selectors across global and responsive scopes. Existing light/dark theme and reduced-motion behavior are present. Responsive queries include 767px, 640px, and 420px widths.
- Consolidated the two root token blocks into one canonical token set. Preserved the effective cascade values for ink, muted text, borders, canvas, and radius; retained declared surface, panel, accent, and brand tokens to avoid removing potential compatibility hooks.
- Commit: `3ee73f4a45147cd0e1e675e411c80726aa15e523`.
- Static verification confirms one primary `:root` block remains and every referenced custom property has a definition. No visual/browser/runtime validation was performed.
- WP-UX01 remains **In Progress**. The next safe consolidation target is the repeated header/navigation rule family, followed by panels and form controls. Work incrementally and preserve the cascade at each responsive breakpoint.


### WP-UX01 continuation — header/navigation rule consolidation (2026-12-18)

- Consolidated duplicated global header and header-action selectors after confirming the later rules supplied the effective values.
- Preserved the unique header bottom border and desktop right-aligned action grouping. Removed superseded earlier global title, project-selector, and sidebar declarations; responsive/mobile overrides remain unchanged.
- Commit: `978e3ec895d5fac0cfdb0258efa27879ddd39a2e`.
- Static check: exactly one global base rule remains for `body > header` and `body > header > div:last-child`. No browser/visual regression test was run.


### WP-UX01 continuation — panel/card and form-control CSS audit (2026-12-18)

- Reviewed shared panel/card styles, view-specific panels, KPI cards, workspace sub-panels, overflow containers, and dark-theme overrides. Kept the overlapping panel rules intact because their specificity, visual values, and theme scope are not equivalent; a broad consolidation could change the cascade.
- Removed two superseded global form-control declarations from `index.html`: the earlier `input, select, textarea` block and earlier `textarea` minimum-height rule. Their declarations were fully covered by later global rules. Kept button/control minimum height, canonical 38px input/select/textarea sizing and padding, 88px textarea sizing, button states, and focus-visible treatment.
- Implementation commit: `e331b32bada4bff503b35a048bf23082aec95919`.
- Static stylesheet check: 159 parsed rule blocks remain (from 161); one canonical global `input, select, textarea` rule remains. No responsive, theme, reduced-motion, HTML, or JavaScript rules were changed.
- WP-UX01 remains **In Progress**. Browser/visual and runtime acceptance have not been performed. Next audit: tables, data display, and responsive overflow.


### WP-UX01 continuation — table/data-display CSS audit (2026-12-18)

- Reviewed table base styling, sticky headers, row states, dark-theme overrides, and responsive horizontal overflow.
- Removed the earlier superseded table typography/sticky-header block and earlier row-hover color. Later canonical rules already provide the effective table width/numeric alignment, sticky header z-index/background/typography, row separators, and hover treatment. Retained the row transition because it remains independently effective.
- Preserved dark-theme table header/hover overrides, both responsive minimum table widths (620px and 650px in their existing media scopes), and horizontal overflow max-width rules. These support scrollable dense tables rather than forced column compression.
- Implementation commit: `040d868c45ba0fdd8b060107dc8553fb479a8b97`.
- Static CSS inventory: 156 parsed rule blocks remain (from 159 before this edit); one canonical global table base and one table-header rule remain. Responsive table sizing and dark-theme overrides remain intact.
- No markup, JavaScript, data logic, breakpoint, or theme behavior was intentionally changed. Browser/visual/runtime acceptance remains outstanding.
- WP-UX01 remains **In Progress**. Next review: responsive breakpoint overlap and theme/reduced-motion consistency, with no broad rewrite absent verified cascade equivalence.


### WP-UX01 continuation — responsive breakpoint, theme, and motion audit (2026-12-18)

- Re-inspected the primary `index.html` stylesheet after the table/data-display cleanup. The primary stylesheet retains responsive scopes at 767px, 640px, and 420px, plus a reduced-motion preference query.
- The 767px rules serve distinct layout concerns: app-shell/sidebar/header/table behavior and workspace action-toolbar behavior. The 640px rule is specific to the floating PMO tools panel. The 420px rules provide compact header, KPI, and main-content refinements. These scopes were not merged merely to reduce rule count.
- An early max-767px fallback contains sidebar width/max-width and main padding declarations that are superseded for the current application shell by later responsive rules. It was retained because it can still function as a generic fallback for alternate markup; removing it without browser evidence would not be a justified improvement.
- Reviewed light/dark theme layering. Repeated dark body/header/sidebar selectors have different importance, specificity, or effective background values; they are not all equivalent duplicates. Dedicated dark overrides remain for form controls, placeholders, tables, KPI cards, workspace sub-panels, and navigation.
- Reduced-motion support remains present and globally overrides smooth scrolling and transition/animation durations. Focus-visible outlines remain defined. No contradictory reduced-motion rule was identified in the inspected primary stylesheet.
- No source code was changed in this pass. This is an intentional audit outcome: no safe, user-visible improvement was substantiated by static cascade inspection.
- Verification is limited to source inspection. No CSS parser/linter, browser rendering, visual regression, keyboard test, Apps Script runtime, or physical mobile-device test was performed.
- WP-UX01 remains **In Progress**. Next review: inspect theme-token consumption and focus/contrast-sensitive selectors for concrete issues, preserving the existing light/dark and reduced-motion behavior. Do not flatten theme overrides solely to reduce selector count.


### WP-UX01 continuation — theme-token and keyboard-focus contrast audit (2026-12-18)

- Re-fetched the active branch stylesheet and both programme status documents before editing. The canonical design-token block contains nine tokens; ink, muted, line, canvas, and radius are currently consumed by the primary stylesheet. Surface, panel, accent, and brand tokens are declared but not consumed there; they were retained as intentional design-system extension points rather than removed without a component migration plan.
- Found that the later combined `button:focus-visible`, `a:focus-visible`, `input:focus-visible`, `select:focus-visible`, and `textarea:focus-visible` rule replaced the earlier solid indigo focus outline with a low-opacity indigo outline. This weakened the visible keyboard-focus cue for those controls.
- Updated that combined rule to use the same solid `#6366f1` outline as the global `:focus-visible` rule, retaining the existing 3px width, `!important`, and 2px offset. No selectors, DOM, handlers, theme state, data logic, or application behavior were changed.
- Static verification: the primary stylesheet now uses the solid focus color in both focus-visible declarations; the reduced-motion query and light/dark theme selectors remain present. This is source-level verification only; actual contrast against rendered components and focus visibility still require browser/keyboard testing in both themes.
- Implementation commit: `d2ca2908b3f85f89caeee5c03c48f2793649ccf9`.
- WP-UX01 remains **In Progress**. No browser, visual regression, keyboard, Apps Script runtime, live Sheets/identity, or physical mobile test was performed.


### WP-UX01 user acceptance disposition — 2026-12-18

- User explicitly stated: **“Browser rendering, actual keyboard navigation, and mobile-device acceptance have not been performed. approved on my end”** (the message began with “WP-UX01”).
- Disposition: **User-Accepted — Verification Limitations Accepted; Closure Review Pending**.
- The accepted limitations are specifically: browser rendering, actual keyboard navigation, and physical mobile-device acceptance were not performed. This is acceptance of those known omissions, not evidence of successful test execution.
- No new browser, keyboard, or mobile-device test was performed to record this approval. Existing source-level CSS findings remain source-level evidence only.
- WP-UX01 must not be labelled Done solely on this approval. Complete a DoD closure review against the remaining requirements and retain the limitations as explicit residual risks. Do not report the unperformed tests as passed.


### WP-UX01 Definition of Done closure review — 2026-12-18

- **Inventory and incremental consolidation:** evidenced for the primary stylesheet. Root tokens, header/navigation, form controls, and table/data-display rules received targeted consolidation. Panel/card and theme/responsive rules were retained where scopes, specificity, or effective values differ.
- **Documented token set:** partially satisfied. The current canonical root block contains nine tokens, five consumed in the primary stylesheet and four retained as unused extension points. It does not yet define a complete documented token scale for spacing, shadows, typography, and breakpoints. Repeated literal spacing/font/radius values and distinct shadow declarations remain; breakpoints currently present are 767px, 640px, and 420px.
- **Theme/reduced-motion preservation:** source inspection confirms relevant light/dark selectors and reduced-motion support remain. This does not establish rendered runtime behavior.
- **Duplicate/conflict acceptance:** targeted consolidated areas have source-level evidence; distinct panel, theme, and breakpoint rules were not flattened where their cascade roles differ. No full CSS parser/linter or runtime visual test is available in the recorded evidence.
- **User disposition:** browser rendering, actual keyboard navigation, and physical mobile-device acceptance have not been performed; the user accepted these as verification limitations. This acceptance is not a test pass.
- **Closure decision:** **WP-UX01 remains In Progress — User-Accepted Verification Limitations; DoD Closure Pending.** The documented token-system criterion remains incomplete. Continue by inventorying and defining spacing, typography, shadow, and breakpoint tokens from existing effective values, then migrate repeated declarations incrementally without changing rendered values.


### WP-UX01 design-token implementation and closure — 2026-12-18

- Expanded the canonical `:root` token block from 9 to 43 tokens: existing colors/surfaces, spacing, typography, component radii, and component-specific shadows/elevation. Four original surface/accent/brand tokens remain reserved extension points; no artificial usage was introduced.
- Documented the existing responsive breakpoints as design literals: 767px (app shell/navigation), 640px (PMO tools panel), and 420px (narrow header/content refinements). The existing `@media` values and scopes are unchanged because CSS custom properties cannot be used directly in media-query conditions.
- Migrated matching spacing, typography, border-radius, and box-shadow declarations to tokens while preserving original numeric values and units. Distinct shadow treatments remain separately named and scoped.
- Static comparison against the prior committed stylesheet confirmed 82 affected declarations have equivalent effective values after token expansion. One canonical `:root` block remains; all referenced PMO variables are defined; no undefined PMO references were found; breakpoint occurrences are unchanged; reduced-motion and solid focus-visible declarations remain; brace counts balance.
- No business logic, DOM structure, API contract, data schema, routing, theme state, or breakpoint value was intentionally changed in this WP-UX01 token pass.
- User acceptance disposition remains: browser rendering, actual keyboard navigation, and physical mobile-device acceptance were not performed and are accepted as limitations. This is not a claim that those tests passed.
- **WP-UX01 status: Done — source-level implementation complete; user-accepted verification limitations retained as residual risk.** The Done decision closes the documented source-level work package scope and static checks; it does not represent runtime/browser/device test completion.


### WP-UX02 source audit and first implementation — 2026-12-18

**Baseline findings**
- Portfolio navigation and permission-filtered project-module navigation are separate sidebar groups. Project identity is shown in the header selector, sidebar project title, and workspace header; the current module appears in the workspace heading. No explicit breadcrumb trail exists.
- Top-level and project-tab active states were CSS-only and did not expose `aria-current` to assistive technology.
- The mobile sidebar toggle had no accessible name, `aria-controls`, or `aria-expanded` state, and navigation selection did not explicitly close the drawer.
- Clearing the selected project could hide the project navigation group while leaving the prior project workspace visible.

**Implemented**
- Added accessible name, `aria-controls`, and dynamic `aria-expanded` state to the mobile menu toggle.
- Labeled portfolio and project-workspace navigation landmarks.
- Exposed active top-level view and project tab through `aria-current="page"` and clear stale markers on selection changes.
- Close the mobile drawer after a navigation selection.
- When project selection is cleared, return to an accessible non-project view when available rather than leaving stale project content on screen. Existing access checks and server/API contracts remain intact.

**Verification and limitations**
- Full inline JavaScript parsed successfully after replacing the Apps Script template expression in a temporary parse-only copy; the committed template itself was not altered for this check.
- Static source checks confirm the mobile toggle labels/state, navigation landmark labels, active-page markers, and project-clear fallback.
- No browser, actual keyboard, responsive-device, Apps Script runtime, live Sheets, or account/role test was performed. These remain separate acceptance activities; no test pass is implied.
- WP-UX02 remains **In Progress**. Continue with a navigation-context audit across all views, including page headings and project identity, then review mobile drawer focus/keyboard behavior without changing routing or authorization boundaries.


### WP-UX02 continuation — page identity and browser title context (2026-12-18)

- Added a page-level `h1` and concise description to Users & Permissions; the existing User Management panel heading and form structure remain unchanged.
- Browser document title now follows the selected top-level view and, in a project workspace, the selected project name and module (`[Project Name] — [Module] | PMS-VRY`).
- The workspace header already presents project ID/category, name, client, PM, location, status and health; the module heading and selected project tab provide the next hierarchy level. A separate breadcrumb was not added because it would repeat this existing context without a clear additional benefit.
- Static verification: inline JavaScript parses after a temporary replacement of the Apps Script template expression; Users view has a page-level H1; page-title updates and prior navigation state improvements remain present.
- No routing, authorization, server/API, database, or project hierarchy behavior was changed. Runtime/browser/device acceptance remains outstanding.
- WP-UX02 remains **In Progress**. Next: inspect mobile drawer close behavior, focus order and Escape handling in relation to existing shared keyboard handlers. Do not implement a focus trap unless the navigation is intentionally treated as a modal dialog.


### WP-UX02 continuation — mobile drawer keyboard behavior (2026-12-18)

- The existing shared modal keydown handler was inspected and reused; no competing document-level Escape listener was added.
- Opening the mobile navigation moves focus to the first visible enabled navigation button. Selecting a destination closes the drawer and returns focus to the menu toggle. Escape closes the drawer and restores focus when no modal is open.
- The drawer remains non-modal navigation. Tab is intentionally not trapped, and open dialog Escape/Tab handling retains priority. No modal semantics or focus trap were introduced.
- Static verification: inline JavaScript parses after temporary Apps Script template substitution; source checks confirm initial focus movement, Escape close, focus restoration, selection close, and no Tab trap. Actual browser focus order and keyboard operation remain untested.
- WP-UX02 remains **In Progress** pending final source audit and runtime acceptance where available.



### WP-UX02 final source audit — permission state and responsive drawer (2026-12-18)

- Reconciled visible navigation state after role/permission context refresh: unauthorized project tabs lose stale `aria-current`; a visible view that is no longer authorized is replaced by an accessible fallback, or hidden when no permitted fallback exists. If access to the current project module is removed but Project Overview remains authorized, the workspace returns to Project Overview.
- Added a desktop-breakpoint resize reset for the mobile drawer so a drawer opened on a narrow viewport does not reappear unexpectedly after resizing back from desktop. Existing non-modal navigation behavior is retained: no focus trap or dialog role was added.
- Static source checks: drawer reset listener present; unauthorized active markers cleared; visible-view authorization reconciliation present; project-tab fallback present; JavaScript brace counts balanced. These are source checks, not browser or runtime acceptance.
- No routing, server/API contract, authorization grants, data schema, Apps Script service calls, live Sheets, or production state changed. Existing server-side authorization gates were retained.
- WP-UX02 remains **In Progress**. Remaining acceptance includes browser rendering, actual keyboard/focus behavior, role-change runtime behavior, responsive viewport testing, and applicable Apps Script integration verification; no such test is represented as passed by this source audit.

- Also aligned top-level navigation visibility with `pageAccess.Portfolio` and hide the project navigation section when the current context no longer permits the selected project workspace. This prevents visible navigation affordances from remaining after the corresponding workspace access is withdrawn.

- Additional project-tab consistency refinement: introduced `getFirstAccessibleProjectTab_()` so permission refreshes select the first currently authorized project tab rather than hard-coding Project Overview as the only fallback. Selecting a different project now validates the previously selected tab against current access and defaults to Project Overview when needed. Existing project-workspace entry and per-tab authorization guards remain intact. Static checks confirm the helper is unique, both fallback paths are present, braces balance, and existing guards remain; browser/runtime behavior remains unverified.

- Refined the accessible-tab fallback to exclude tabs already hidden by feature availability (including the optional Financial Monitoring tab), in addition to checking authorization. This avoids selecting a module that is permission-allowed but disabled by the active feature configuration. Static predicate and brace checks passed; runtime behavior remains unverified.


### WP-UX02 final source audit checkpoint — 2026-12-18

- Re-fetched the active branch source and rechecked the mobile navigation toggle, drawer open/close/focus behavior, responsive breakpoint declarations, and role-aware project-tab fallback.
- Confirmed the toggle retains `aria-controls="sidebar"`, an accessible open/close label, and synchronized `aria-expanded`; drawer selection and Escape handling restore focus to the toggle; desktop breakpoint resize resets the drawer state.
- Reconfirmed the 767px mobile navigation breakpoint and retained 640px/420px compact-layout scopes. Existing reduced-motion and solid focus-visible rules remain in the source.
- Rechecked that project-tab fallback excludes both unauthorized tabs and tabs hidden by feature configuration. Existing workspace-entry and per-tab access guards remain present.
- No further source change was justified by this audit. Some responsive CSS declarations are repeated in distinct style scopes; their cascade and actual rendered outcome require browser inspection before consolidation, so they were deliberately retained.
- Source-level checkpoint only. Browser rendering, keyboard-only acceptance, Apps Script runtime behavior, and physical mobile-device checks remain unverified. Inline JavaScript parsing was not completed in this checkpoint; balanced-brace and targeted source checks are not a substitute for a parser or runtime test. WP-UX02 therefore remains **In Progress — awaiting acceptance/verification disposition**, not Done.


## WP-UX04 — Dashboard, Tables and Data Visualization

**Status: In Progress — baseline audit started.**

### Baseline inventory
- Portfolio dashboard includes six filters (search, status, health, project manager, client, priority), ten KPI cards, two charts, and a nine-column portfolio snapshot table.
- KPI cards are rendered dynamically from portfolio summary values. The layout uses five columns at large desktop widths and two columns on narrow screens.
- The two charts are Projects by Status and Planned vs. Actual Progress. Both are Chart.js bar charts; the progress chart is limited to the first eight projects in the current filtered list and uses a 0–100 y-axis.
- Portfolio and Project Register tables use horizontal overflow wrappers; the responsive stylesheet retains 620px/650px table minimum widths in separate mobile scopes.
- Project Register combines a full project entry/edit form with the project listing table and archive/restore actions.

### Initial findings / review items
- Chart canvases currently have headings but no explicit accessible text alternative or chart-specific accessible description. Add accessible names and a concise data summary or adjacent fallback where practical.
- KPI cards are currently rendered as non-interactive display cards; review visual hierarchy, compactness, consistent number formatting, and behavior when values are unavailable.
- The portfolio snapshot and Project Register contain dynamic values interpolated into HTML. Several text fields are escaped, but other displayed fields are inserted directly. Review and consistently HTML-escape every dynamic text value before rendering; do not alter server-side authorization or data semantics.
- Chart behavior for empty datasets, large project portfolios, long project names/IDs, and narrow viewports needs review. The current progress chart only plots the first eight filtered projects; clarify and document the selection/sorting basis before changing it.
- Browser rendering, chart interaction, keyboard accessibility, color contrast, and real data behavior remain unverified. No live data was used for this baseline.

### Constraints
- Preserve existing project data, business rules, API contracts, permissions, and filter semantics.
- Keep the existing branch and zero-cost policy. No deployment, live spreadsheet operation, paid service, merge, or new branch.

- WP-UX04 initial hardening: normalized HTML escaping for every dynamic text/number field displayed in the Portfolio Snapshot and Project Register rows. Project IDs/names were already escaped; client, manager, location, status, health, and progress values now consistently pass through the existing `escapeHtmlSafe_()` helper. This is output encoding only: no API, data, filter, archive, permission, or business-rule changes. Targeted source checks confirm all identified table fields are escaped; browser/runtime behavior remains unverified.

- Hardened the Project Register Edit action's inline JSON payload by applying the shared HTML escaping helper to the complete serialized project object before it is embedded in the single-quoted event attribute. This complements the table-cell output encoding and prevents raw entity/quote content from being interpreted as attribute markup. The edit handler and payload structure are unchanged. Static source checks only; browser interaction remains unverified.


### WP-UX04 continuation — KPI presentation and accessible chart summaries (2026-12-18)

- Standardized the ten portfolio KPI values with locale-aware numeric formatting, preserving legitimate zero values and displaying null, undefined, blank, or non-numeric values as an em dash rather than presenting missing data as zero. Paired KPI metrics use the same unavailable-value treatment. KPI cards now expose a concise accessible group name and use tabular numerals with safer wrapping for narrow cards.
- Added explicit accessible names and live text summaries for the Projects by Status and Planned vs. Actual Progress charts. The summaries report current filtered counts and status breakdowns, and provide clear no-matching-project messages when the filtered dataset is empty. Canvas accessible labels are updated with the current summary.
- Preserved the existing chart calculations, filters, y-axis range, and progress-chart selection rule: the first eight projects in the current filtered order. The summary makes that limitation visible rather than silently changing which projects are compared.
- Chart construction now checks for the canvas and Chart.js availability before instantiating; chart data and rendering behavior otherwise remain unchanged. No API, server logic, data schema, permissions, or business calculations were changed.
- Static source checks: KPI renderer and both chart markup blocks updated; empty-data branches and accessible descriptions present; first-eight selection remains explicit; source braces balanced. No browser rendering, screen-reader, Apps Script runtime, or live Sheets test was performed. These remain reserved for the final coordinated acceptance stage.
- WP-UX04 remains **In Progress**. Next: inspect table readability/responsive overflow and light/dark theme consistency, then complete source-level syntax and regression checks.


### WP-UX04 continuation — accessible and responsive project tables (2026-12-18)

- Added descriptive, visually-hidden captions to the Portfolio Snapshot and Project Register tables, and explicit column-header scope to each table header cell.
- Made each horizontally scrollable table container a labelled keyboard-focusable region so users navigating by keyboard can identify and reach the wide table viewport.
- Improved long-value handling: project names, client names, manager names, and locations can wrap within bounded cell widths; project IDs, status/health values, and progress figures remain compact and readable without splitting key identifiers or percentages.
- Preserved the existing table columns, sorting/filter behavior, action handlers, archive/edit logic, data values, and HTML escaping. No server/API or data changes were made.
- Static source checks only; actual horizontal keyboard scrolling, narrow viewport rendering, screen-reader announcement, and light/dark contrast remain for the final coordinated browser acceptance stage. WP-UX04 remains **In Progress**.


### WP-UX04 continuation — dashboard dark-theme contrast (2026-12-18)

- Audited the dashboard and register theme rules after adding KPI/chart summaries and table regions. Added explicit dark-theme surfaces for portfolio and register panels, readable chart/register headings and chart summary text, and lighter semantic KPI value colors for dark backgrounds.
- Preserved light-theme styling, KPI values, chart rendering, filters, table behavior, and all data/business logic. Theme selection and persistence behavior were not changed.
- Static CSS/source review only. Actual light/dark visual contrast and theme-toggle behavior remain part of the final coordinated browser acceptance stage. WP-UX04 remains **In Progress** pending remaining source audit and verification.


### WP-UX04 continuation — distinguish missing progress from zero (2026-12-18)

- Corrected the planned-versus-actual progress chart so null, undefined, blank, and non-numeric progress values remain unavailable (null) in Chart.js datasets instead of being coerced to a misleading zero-percent bar. Explicit numeric zero remains a genuine zero.
- Updated the chart's accessible text summary to describe unavailable planned/actual values as unavailable, without appending a misleading percent sign. The chart still compares the first eight projects in filtered order and retains the existing 0–100 axis.
- This is a presentation/data-interpretation correction only; no stored values, server calculations, filters, API contracts, or schema were changed. Browser chart rendering remains unverified and is reserved for the final acceptance stage.


### WP-UX04 correction — align all progress displays with the API contract (2026-12-18)

- A follow-up review of `apiGetPortfolioData()` found that the existing backend deliberately applies `parseFloat(progress) || 0` when calculating portfolio average progress and ahead/behind counts. The portfolio table and Project Register also historically render missing progress as `0%`.
- Superseding the immediately preceding chart-only unavailable-value presentation: the dashboard chart, accessible chart summary, Portfolio Snapshot, and Project Register now consistently use the same zero-fallback convention. Numeric zero remains zero; blank, null, and non-numeric values are displayed/calculated as zero to match the current API behavior.
- No server-side calculations, data schema, stored records, filters, or permissions were changed. This preserves the existing API contract while eliminating conflicting visual interpretations. A future business-rule decision could separately determine whether missing progress should be treated as unknown rather than zero; that would require coordinated backend/KPI/table changes and is not included here.
- Static syntax and source consistency checks are recorded for this correction. Browser chart rendering and live Apps Script/Sheets behavior remain reserved for the final verification stage.


### WP-UX04 continuation — portfolio filter option output hardening (2026-12-18)

- Escaped Project Manager and Client filter option values and labels with the existing `escapeHtmlSafe_()` helper before inserting them into the dashboard select controls. These values originate from project records and were previously interpolated directly into HTML.
- Preserved filter option values, selected-filter restoration, filter behavior, and backend/API behavior. This is a client-side output-encoding correction; no permissions or data were changed.


### WP-UX05 start — accessible global loading and system error announcements (2026-12-18)

- Marked the global loading panel as a polite, atomic status region so assistive technology can announce its loading message without interrupting the user.
- Marked the global system/access error panel as an assertive, atomic alert and made its container programmatically focusable for future explicit focus management. Existing hidden-state behavior, error text updates, authentication flow, and error handling remain unchanged.
- This is a source-level accessibility improvement only. Actual screen-reader announcement timing and focus behavior require the deferred browser/accessibility acceptance stage.


### WP-UX05 continuation — user-management submission feedback and duplicate guards (2026-12-18)

- Marked the Administrator User Management status message as a polite, atomic live status region so add-user progress, success, and failure feedback is exposed to assistive technology.
- Added client-side in-flight guards to Add User and Edit User submit handlers to ignore repeated submissions while their submit buttons are disabled. Existing button states and server calls are preserved.
- Added explicit feedback when the Add User API returns without a successful confirmation (`success` false/missing), instead of leaving the Administrator without a result message. The form is not reset and the user list is not reloaded on an unconfirmed result; the message advises checking the list before retrying to avoid blind duplicate attempts.
- This does not resolve or claim to resolve the previously reported Users & Permissions persistence/confirmation defects. Those remain a separate final-stage live Apps Script/Google Sheets verification item.
- Static source checks only; browser behavior, server response variations, and actual duplicate-submit behavior remain unverified until final acceptance.


### WP-UX05 continuation — operational form duplicate-submission guards (2026-12-18)

- Added an in-flight submission guard to the shared Controls Registry save handler and the Daily Progress Log, Weekly Report, Team Workload, Procurement, and Financial Item save handlers.
- Each handler now returns when its own Save button is already disabled, preventing repeat Enter-key/programmatic form submissions from initiating another client request while the first request is pending.
- Existing payload construction, API method/arguments, server-side validation, success/failure callbacks, button reset behavior, and business rules remain unchanged.
- This is a client-side duplicate-submit safeguard only; it is not a substitute for server-side idempotency and does not guarantee transaction-level exactly-once behavior.
- Static syntax and source checks only. Actual keyboard interaction, browser validation, and Apps Script request behavior remain reserved for final acceptance.


### WP-UX05 continuation — Controls Registry required-field validation alignment (2026-12-18)

- Corrected the dynamic Controls Registry select renderer to apply each schema field's existing `required` metadata to select controls, matching the behavior already applied to text/date/url input controls.
- Marked Risk Probability and Impact Level as required in the Risks registry schema, consistent with their existing required asterisk labels.
- Required dynamic select fields now receive an explicit empty “Select an option” placeholder, so native browser constraint validation cannot silently accept the first real option as an unreviewed default. Optional select fields retain their existing options and default behavior.
- No backend validation, stored data, permissions, registry field definitions beyond the two visibly required risk fields, or API behavior changed.
- Static source verification only; browser-native validation UI and focus behavior remain part of final acceptance.


### WP-UX05 continuation — non-negative numeric input constraints (2026-12-18)

- Added native `min="0"` constraints to Project Contract Value and Approved Budget, Module Weight, Activity Weight, Task Weight, Task Target Quantity, and Daily Progress Log Quantity Accomplished.
- Existing decimal precision (`step="0.01"`) and optional/required status were preserved. The changes prevent negative values through native browser constraint validation without changing server-side rules or silently clamping submitted values.
- Existing constraints remain unchanged for progress percentages (0–100), workload allocation (0–200), procurement quantities/costs, and financial budget/committed/actual amounts.
- No date-order rules or sibling-weight totals were introduced because those require explicit business-rule confirmation and coordinated validation across edit paths.
- Static source checks only; native browser validation and Apps Script behavior remain reserved for final acceptance.


### WP-UX05 continuation — date-field contract review (2026-12-18)

- Reviewed all 19 date inputs across Project Register, Module/Activity/Task forms, Gantt quick edit, Daily Progress Log, Team Workload, and Procurement.
- Confirmed these controls use native `type="date"` inputs and their values are mapped into the corresponding save payloads.
- Inspected the relevant Apps Script save APIs (`apiSaveMainWbs`, `apiSaveSubWbs`, `apiSaveActivity`, `apiSaveTeamWorkloadAssignment`, and `apiSaveProcurementItem`). These APIs normalize/store the date strings but do not establish a consistent start-before-finish or cross-date ordering rule.
- Therefore no `min`/`max` relationship or submit-time rejection was added. Introducing such a rule only in the UI would create a new restriction not consistently enforced by the server and could block legitimate historical, forecast, or corrected records.
- Existing date-entry controls and payload mappings were preserved. Calendar validity is provided by the native date control; business chronology remains an explicit policy gap for a future coordinated server-and-client decision.
- Static review only. No browser, Apps Script runtime, or live Sheets validation was performed.


### WP-UX05 continuation — validation feedback consistency audit (2026-12-18)

- Re-fetched the active-branch `index.html` and reviewed validation and feedback patterns across the login, project/module/activity/task, Gantt quick-edit, Controls Registry, progress/reporting, workload, procurement, financial, and Administrator User Management flows.
- No shared `checkValidity()`, `reportValidity()`, or `setCustomValidity()` workflow was found, and no `aria-invalid` field-state handling was found. Required fields and native input constraints remain distributed across form markup and schema-driven controls.
- Feedback patterns differ: some save failures use browser `alert()` dialogs, while Administrator User Management uses an inline polite live status region; the global system error panel is an assertive alert region. Equivalent inline, field-associated feedback is not consistently implemented across operational forms.
- No shared validation framework was introduced in this audit. A broad replacement of alerts or a new submit wrapper could alter asynchronous save/error behavior and native form submission semantics; it should be designed and regression-tested as a separate controlled change.
- Recommendation: in a later source-only iteration, introduce a small reusable form-feedback pattern that associates messages with the relevant form/field, exposes status and error announcements with appropriate live-region semantics, preserves native constraint validation, and restores controls reliably on both success and failure. Do not infer new required fields or business constraints as part of that work.
- No application source, server/API behavior, stored data, permissions, or business rules were changed in this audit. Static source inspection only; actual browser validation UI, focus placement, keyboard behavior, and screen-reader announcements remain reserved for final coordinated acceptance.


### WP-UX05 continuation — Module, Activity, and Task duplicate-submit recovery (2026-12-18)

- Extended the existing client-side in-flight submission guard pattern to the Module, Activity, and Task save forms. Each handler now checks its own submit button's disabled state, disables it, and displays a temporary “Saving...” label before starting the existing Apps Script request.
- Restored the correct button state and label on both server-confirmed callback paths and transport failure callbacks. A server response explicitly reporting `success: false` restores the button before showing the existing error message; successful responses retain the existing reset/refresh behavior.
- Preserved the payload fields, API method names/arguments, server-side validation, permissions, and business rules. This prevents repeated client submissions while a request is pending but does not create server-side idempotency or resolve uncertain transaction outcomes.
- Targeted source checks confirm all three handlers have independent guards and restore button state on failure. No browser or Apps Script runtime test was performed; actual submission behavior remains reserved for final acceptance.


### WP-UX05 continuation — Gantt quick-edit duplicate-submit recovery (2026-12-18)

- Added a stable ID to the Gantt quick-edit submit button and applied the same in-flight guard used by the other operational save forms. The button now disables and displays “Updating...” while the existing `apiQuickUpdateGanttActivity()` request is pending.
- The success and transport-failure callbacks restore the button's enabled state and original label. The existing success behavior (close quick edit, reload Gantt/baselines, refresh data) and failure alert remain intact.
- No date/progress rules, payload fields, API behavior, permissions, or stored data were changed. The guard is client-side only and does not provide server-side idempotency.
- Targeted markup/handler source checks passed. Browser interaction and Apps Script runtime remain untested and reserved for final acceptance.


### WP-UX05 continuation — unsuccessful save-result handling (2026-12-18)

- Inspected the client save handlers against the current Apps Script API implementations. The Controls Registry, Daily Progress Log, Weekly Report, Team Workload, Procurement, Financial Monitoring, and Gantt quick-edit APIs return structured success results on normal completion and may also be represented by an explicit success-false error result in client-facing failure handling.
- Updated the seven corresponding success callbacks to inspect an explicit success-false response before navigating away, closing the quick-edit dialog, or refreshing the saved view. The existing button is restored first; the server-provided error is shown with the existing alert-based feedback pattern, and the current form/view remains available for correction or inspection.
- Transport exceptions continue through the existing failure callbacks. The existing API names, payloads, success navigation/refresh behavior, permissions, and business rules were preserved.
- Targeted source checks verified all seven handlers contain the explicit unsuccessful-result guard. No browser, Apps Script runtime, or live Google Sheets test was performed. This change does not establish whether an ambiguous transport failure occurred before or after a server-side write; users must continue to inspect records before retrying when the outcome is uncertain.

### WP-UX05 continuation — Administrator user-operation confirmation handling (2026-12-18)

- Reconciled the Administrator User Management client callbacks with the actual Apps Script API contracts for `apiCreateUser`, `apiUpdateUser`, `apiToggleUserStatus`, `apiAdminResetPassword`, and `apiAdminDeleteUser`.
- Add User now requires an explicit `success: true` result and a non-empty returned `user.User_ID` before resetting the form or announcing success. An unverified response leaves the form intact and instructs the Administrator to inspect the user list/database before retrying.
- Edit User now requires explicit success and a returned User_ID matching the edited record before closing the dialog and reloading the list. Unconfirmed responses leave the edit dialog open for inspection.
- Activate/Deactivate now validates explicit success, the returned User_ID, and the returned `Is_Active` value against the requested state before reloading the list. A mismatched or incomplete response is not presented as a completed status change.
- Reset Password now requires explicit `success: true` before displaying the success message or reloading the list. It does not claim a reset occurred on an empty or unsuccessful callback response.
- Delete User now requires explicit success and an exact matching `deletedUserId` before announcing deletion or refreshing the list. This preserves the API's returned deletion confirmation contract.
- Existing Apps Script API names, payloads, authorization checks, database operations, audit behavior, and business rules were not changed. No automatic retries were added; transport failures can still have uncertain server-side outcomes and should be inspected before retrying.
- Static source checks only. No browser, Apps Script runtime, or live Google Sheets test was performed; the previously reported Users & Permissions persistence and status-display defects remain reserved for final coordinated verification.


- Follow-up audit of the Administrator user-list read paths: `reloadAdminUsersList_` now reports an explicit unsuccessful or malformed list response instead of silently retaining a potentially stale table; `openEditUserModal_` now requires an explicit successful list response with a users array before opening the editor. Existing API calls and rendering behavior on valid responses are preserved.


### WP-UX05 continuation — asynchronous response and request-state recovery audit (2026-12-18)

- Corrected the Project Register request-in-flight lifecycle: the flag is now cleared immediately when the server success callback arrives, before validating the response. An explicit unsuccessful or malformed response can no longer leave the loader permanently blocking subsequent refresh attempts. Valid responses still render the returned project array; transport failures still clear the flag and show the existing error row.
- Hardened Module/Activity/Task archive and restore callbacks against the actual `apiSetWbsRecordArchived` result contract. The client now requires explicit success, matching record ID/type, and the expected archive state before reloading the hierarchy.
- Hardened permanent WBS record deletion against the actual `apiDeleteWbsRecord` contract. The client requires explicit success and matching record ID/type before reloading the hierarchy or implying the requested operation completed.
- Hardened Escalation create/update/resolve callbacks against the `apiUpsertEscalationItem` contract, which returns the escalation-list data. The client now requires explicit success and an escalation array before rerendering; incomplete responses retain the current view and prompt inspection before retrying.
- No Apps Script APIs, payloads, permissions, stored data, audit behavior, or business rules were changed. No automatic retries were added. These guards do not resolve uncertain transport outcomes or prove database persistence.
- Targeted static checks only. No browser, Apps Script runtime, or live Google Sheets test was performed.


### WP-UX05 continuation — reporting, financial, and governance operation confirmations (2026-12-18)

- Reconciled additional client callbacks against the current Apps Script API return contracts.
- Controls Registry, Weekly Report, Procurement, and Financial Item delete handlers now require explicit `success: true` before refreshing the relevant view. Their APIs return `{ success: true }` after the delete/audit operation; no record identifier is returned, so no unsupported ID check was introduced.
- Daily Progress Log review now requires explicit success and a returned `log.Log_ID` matching the reviewed record before reloading the list or refreshing portfolio data.
- Baseline capture now requires explicit success and a non-empty returned `baseline.Baseline_ID` before announcing completion.
- Weighted progress recalculation now checks explicit success and a summary object before updating the displayed KPIs or refreshing dependent views. Existing button restoration remains in place.
- PMO digest email dispatch now requires explicit success and a non-empty recipients array before announcing that email was sent. This validates the Apps Script dispatch result; it does not verify recipient inbox delivery.
- Digest trigger configuration now requires explicit success, a returned configuration object, and a numeric active-trigger count before announcing that the schedule was updated.
- PMO snapshot capture now requires explicit success and a snapshots array before replacing the displayed snapshot data.
- No Apps Script API, payload, permission, stored data, business rule, or audit operation was changed. No automatic retries were added. Ambiguous transport outcomes still require inspection before retrying.
- Targeted static source checks only. No browser, Apps Script runtime, email dispatch, trigger creation, or live Google Sheets verification was performed.


### WP-UX05 continuation — data-loader and export failure visibility (2026-12-18)

- Updated Project WBS/Schedule, Gantt/Baseline, Controls Registry, Progress/Weekly Reports, and Procurement/Financial Monitoring loaders to handle missing or unsuccessful success-callback payloads explicitly. Instead of silently retaining the loading state or stale content, each affected workspace now displays a clear in-view message and leaves the existing state unmodified.
- Scoped CSV export now requires an explicit successful response with a string CSV payload before starting a download. An unsuccessful, empty, or malformed response displays an error and does not create a misleading empty download.
- Existing API calls, payloads, permissions, business logic, and valid-response rendering were preserved. Transport failure handlers remain unchanged.
- Static source checks only; no browser, Apps Script runtime, or live Sheets verification was performed.


### WP-UX05 continuation — workload, project archive, and cross-module confirmations (2026-12-18)

- Team Workload loader now requires explicit success and complete assignment/resource-rollup arrays before replacing the current state. An unsuccessful or malformed response displays an in-view error rather than leaving a permanent loading panel.
- Team Workload save now requires explicit success and a returned assignment ID; updates additionally require the returned ID to match the edited assignment. This follows the current `apiSaveTeamWorkloadAssignment` contract, which returns `{ success: true, assignment: record }`.
- Team Workload deletion now requires explicit success before refreshing the view; the API returns only `{ success: true }`, so no unsupported record-ID assertion was added.
- Project archive/restore now validates explicit success, matching returned Project_ID, and the returned Is_Archived state against the requested operation before refreshing the portfolio.
- Cross-module work panel now requires explicit success, an items array, and counts object before replacing its cached data; malformed responses now display an actionable in-panel error.
- No API, payload, permission, stored data, audit behavior, or business rule changed. No automatic retry was introduced. Static source checks only; browser, Apps Script runtime, and live Sheets checks remain deferred.


### WP-UX05 continuation — client presentation loading, publishing, and output safety (2026-12-18)

- Presentation scope/history loading now requires explicit success and arrays for Main WBS, Sub WBS, and published decks. Missing or malformed responses display an in-panel error rather than leaving “Loading history…” indefinitely. Transport-error text is HTML-escaped.
- WBS selection checkbox values and labels are now HTML-escaped before template insertion.
- Published presentation history now escapes title, scope, and created-at values; share links are rendered only for HTTPS URLs and use `rel="noopener noreferrer"`. Invalid/missing links display “Link unavailable” instead of creating an unsafe or broken anchor.
- Client presentation publishing now requires explicit success, a deck object, a non-empty deck ID, a slides array, and an HTTPS share URL before announcing/rendering publication. Slide titles and takeaways are escaped before HTML insertion.
- Existing Apps Script generation API, data scope, permissions, and presentation business rules remain unchanged. This confirms the server-side publication response only; it does not establish successful external sharing or recipient access.
- Static source checks only. No live AI provider call, presentation creation, browser rendering, or Apps Script runtime test was performed.


### WP-UX05 continuation — project module report response validation (2026-12-18)

- Project Module Report export now requires explicit success, a project object with an ID, and a records array before generating the printable report. An incomplete response closes the reserved report window and displays a clear inspection/retry message rather than dereferencing missing project data or generating a misleading empty report.
- Valid report generation, status aggregation, print layout, permission checks, and Apps Script API contract are unchanged.
- Static source verification only; browser popup/print behavior and Apps Script runtime remain deferred.


## WP-UX05 closure — source-level scope complete (2026-12-18)

**Status: Done for source-level implementation and static review.**

The work package now covers global announcements; user and operational form feedback; duplicate-submit prevention; native required/numeric/date constraint review; explicit async save/delete/review/archive/restore confirmations; request-state recovery; dashboard/workspace loaders; CSV and project-module report exports; financial/governance operations; workload and cross-module views; and client presentation loading, publishing, and dynamic output encoding.

No server API contracts, stored data, permissions, or business rules were changed as part of the UX response-handling work. No live service calls or data changes were made.

**Deferred final acceptance:** browser rendering and keyboard/screen-reader behavior; Apps Script runtime; Google Sheets persistence; email delivery; trigger operation; report printing; client presentation generation/sharing; and all real-user/role workflows. These remain unverified and are reserved for the user's final coordinated verification stage. Previously reported Users & Permissions defects remain open for that stage; WP-UX05 closure does not imply they are fixed.

## WP-UX06 start — Frontend Performance and Maintainability (2026-12-18)

**Status: In Progress.** Begin with a source-only baseline audit of index.html: asset loading strategy, large inline script organization, repeated DOM queries and render work, event-listener lifecycle, avoidable layout/reflow patterns, and maintainability hotspots. Do not introduce bundlers, paid services, new hosting, deployment changes, or broad rewrites. Preserve the single active branch and existing API/business behavior. Record static findings before making narrowly scoped optimizations.


### WP-UX06 baseline audit and targeted DOM-scan optimization (2026-12-18)

- Source baseline for index.html: approximately 526 KB / 8,746 lines; 253 function declarations; three external scripts (Tailwind CDN, Chart.js CDN, Google Identity Services); eight event-listener registrations; one two-minute interval; four timeouts; 136 innerHTML assignments; and 651 document-level selector/getElementById calls. Static counts are source indicators, not runtime performance measurements.
- The two-minute refresh interval is visibility-aware and refreshes session context plus Project Overview only when the page is visible and that tab is active. It was retained; no unnecessary polling change was made.
- Identified a repeated whole-document scan in responsible-employee datalist attachment: after employee options had loaded for the active project, every focus on a matching text input rescanned every text input in the document. Updated the helper to accept the focused input and process only that element on the cached-project path. The initial successful directory load still performs one full scan so existing matching controls receive the datalist; dynamically created controls are attached individually when focused.
- No API calls, cache lifetime, data, authorization, UI behavior, or form fields changed. No new dependencies or services introduced.
- Static source checks only. No browser profiling, Lighthouse run, network waterfall, or Apps Script runtime test was performed. External script loading changes are deferred pending a browser/network acceptance baseline because changing Tailwind/Chart.js loading order may cause styling or chart initialization regressions.

### WP-UX06 continuation — Project Overview hierarchy aggregation optimization (2026-12-18)

- Reviewed the Project Overview weighted-progress row builder. Its Module peer-share calculation repeatedly filtered the full Activity collection for each Module/Activity, and the selected Module/Activity views repeatedly filtered the full hierarchy arrays. This created avoidable repeated scans as portfolios and WBS hierarchies grow.
- Reworked the client-side aggregation to build one-pass indexes for Activities by parent Activity, direct Tasks by Module, Activities by parent Module, and the relevant weight-basis totals. Selected rows and weighted shares now use those indexes rather than repeatedly scanning the complete arrays.
- Preserved the existing progress-method rules, hierarchy levels, ordering (Modules/Activities/Tasks retain source-array order), exact identifier matching, fallback behavior for missing parent records, and the existing first-eight-project portfolio chart behavior. No API calls, server code, payloads, stored data, permissions, or business rules changed.
- Static review only. The optimization has not been benchmarked in a browser, and no Apps Script runtime or live Google Sheets test was performed. Final visual and data-parity acceptance remains reserved for the user's final verification stage.

### WP-UX06 continuation — Project Overview chart lifecycle reuse (2026-12-18)

- Reviewed the Project Overview progress chart lifecycle. Every filter or Weighted/Actual toggle previously destroyed and reconstructed the Chart.js instance on the same canvas, repeatedly rebuilding its observers and event handlers.
- Updated the chart refresh path to reuse the existing instance when it is still attached to the same canvas: labels, datasets, and options are replaced and the chart is updated in place. A new instance is created only when no reusable instance exists or the canvas changes; a mismatched old instance is destroyed before replacement.
- Preserved chart types, dataset labels and values, filter selection, Weighted/Actual behavior, tooltip content, axis configuration, and canvas identity. No dependency, API, server code, data, permissions, or business rule changed.
- A deterministic client-side mock check verified that the first call creates one instance and a subsequent Activity selection/Actual-mode refresh reuses that same instance (one construction, one update, zero destroys) with the updated Task label and dataset. This is a source-level mock test, not browser or real Chart.js acceptance.
- Browser rendering, responsive chart sizing, real Chart.js interaction, Apps Script runtime, and live Sheets checks remain deferred to final acceptance.


### WP-UX06 continuation — portfolio chart lifecycle reuse (2026-12-18)

- Reviewed the Portfolio status and planned/actual progress charts. Each portfolio filter refresh previously destroyed and reconstructed both Chart.js instances even when their canvas elements remained mounted.
- Added a shared client-side chart refresh helper. When the existing chart still belongs to the same canvas, it replaces the data/options and calls Chart.js update in place. It destroys/recreates only when the canvas changes, and safely destroys/clears the instance when the canvas or Chart.js is unavailable.
- Applied the helper to both status and progress charts. Preserved chart types, labels, datasets, first-eight-project filtered-order behavior, accessibility summaries, responsive options, and the existing empty-state behavior. No API, server code, data, permissions, dependencies, or business rules changed.
- Static source assertions passed: both portfolio charts use the helper, both update paths reuse the existing instance, and chart destruction is isolated to missing/unavailable canvas or canvas replacement. No browser, real Chart.js, Apps Script runtime, or live Sheets test was performed.
- Final acceptance still needs to check chart resizing, filter transitions, empty portfolios, long labels, and responsive rendering in the actual web app.


### WP-UX06 continuation — Portfolio table-rendering lifecycle review (2026-12-18)

- Reviewed the Portfolio filter pipeline and table renderer. Each filter application derives a new ordered result from the current project collection, then refreshes the table and its associated chart summaries.
- The table renderer currently replaces the table body for a changed filtered result. This is intentional: the visible row set and row-level Open actions change with the filter, and no stable keyed-row reconciliation layer exists. Introducing one solely to avoid the table-body replacement would add state/focus/event-handler complexity without a demonstrated benefit at the current scale.
- Confirmed that project identifiers, names, client/manager values, status/health labels, and row action arguments continue through the existing HTML/JavaScript escaping helpers. Empty results retain the explicit “No matching projects found” row. The current filtered order remains the source for the first-eight-project progress chart.
- No table DOM rewrite was made. Keep this as a measured design decision rather than introducing speculative virtualization or row-diffing. Browser responsiveness, keyboard focus after filtering, horizontal overflow, and larger-portfolio performance remain final-acceptance checks.


### WP-UX06 continuation — modal keyboard event hot-path optimization (2026-12-18)

- Reviewed the shared document-level modal keydown handler. It previously queried visible modal overlays, measured their z-index values, sorted them, and allocated the auxiliary-modal ID Set for every key press, including ordinary typing and navigation keys.
- Added an early return for keys other than Escape and Tab before any modal DOM query or computed-style work. Hoisted the auxiliary-modal ID Set to one shared constant rather than recreating it for each relevant key event.
- Preserved Escape handling for mobile navigation and open dialogs, topmost-modal ordering, Tab/Shift+Tab focus containment, and the existing auxiliary-dialog list. No modal structure, focus rules, authorization, APIs, or business behavior changed.
- Static source assertions passed: the key guard precedes modal queries; the Set is declared once; Escape and Tab paths remain present. No browser, keyboard, screen-reader, Apps Script runtime, or live Sheets verification was performed.
- Final acceptance should verify Escape and Tab behavior across nested dialogs, mobile drawer interaction, and keyboard navigation in the deployed web app.


### WP-UX06 continuation — modal stacking style-read optimization (2026-12-18)

- Continued the shared modal keyboard-handler review. For Escape/Tab events, visible overlays were sorted by z-index, but the comparator called getComputedStyle repeatedly for the same elements during O(n log n) comparisons.
- Changed the handler to capture each visible modal's numeric z-index once before sorting, then sort the small snapshot by z-index with original DOM order as the stable tie-breaker. The selected top modal is then read from that snapshot.
- Preserved the Escape/Tab early return, visible-overlay filtering, equal-z-index DOM ordering, mobile navigation behavior, topmost-dialog selection, and focus containment logic. No modal behavior, API, authorization, data, or business rule changed.
- Static assertions passed for one style read per modal snapshot, a comparator with no computed-style reads, top-modal extraction, and the Escape/Tab guard. This reduces repeated style reads but is not a browser performance benchmark.
- Final browser keyboard acceptance, nested-dialog stacking, screen-reader behavior, Apps Script runtime, and live Sheets checks remain deferred.


### WP-UX06 continuation — Project Overview report hierarchy indexing (2026-12-18)

- Reviewed the optional WBS section of Project Overview report generation. For every Module it previously filtered the full Activity/Sub-WBS array to find child Activities, then filtered the full Task/Activity array for each Activity and again for direct Module Tasks. This repeated hierarchy scans as report size grew.
- Added one-pass indexes for Activities by parent Module, Tasks by parent Activity, and direct Module Tasks. Report row generation now reads the corresponding ordered buckets while traversing Modules.
- Preserved the existing hierarchy labels, row field values, source-array order within each parent, direct-Task classification, string-based identifier matching, and behavior for records not reachable from the displayed Module hierarchy. No report fields, print layout, APIs, server code, stored data, permissions, or business rules changed.
- Static assertions passed. A deterministic Node fixture compared the previous filtering algorithm with the indexed algorithm across multiple Modules, multiple Activities, nested Tasks, direct Module Tasks, and orphaned records; row membership and order were identical.
- No browser report-print test or Apps Script runtime/live Sheets test was performed. Final acceptance should verify report output and printing with actual project data.


### WP-UX06 continuation — Schedule Risk single-pass aggregation (2026-12-18)

- Reviewed the Schedule Risk panel's deadline aggregation. It previously filtered the source items into the displayed list, then performed two additional full scans of that filtered list to count overdue and due-soon items.
- Consolidated selection and both counters into one pass over the source items. The renderer retains the original record order, active-project filter semantics (including the no-active-project fallback), displayed list, count definitions, empty state, and table mapping.
- No API, server code, payload, stored data, permissions, dependencies, or risk-classification rules changed.
- Static assertions passed: one source iteration, no repeated filter calls, counters calculated during selection, and existing ordered table mapping/empty state retained. A deterministic fixture compared the prior algorithm with the new algorithm across six filter/active-project combinations; selected records, order, overdue count, and due-soon count were identical.
- This is a source-level algorithm parity check, not browser profiling or Apps Script runtime validation. Actual Schedule Risk panel rendering and live data behavior remain reserved for final acceptance.


### WP-UX06 continuation — hierarchical WBS export indexing (2026-12-18)

- Reviewed the Module / Activity / Task hierarchy export. It previously filtered the full Activity collection for direct Module Tasks, filtered the Sub-WBS collection for each Module, and filtered the Activity collection again for every Activity node.
- Added one-pass indexes for Tasks by Activity, direct Tasks by Module, and Activities by parent Module. Export row construction now traverses the same Module → Activity → Task order using ordered index buckets.
- Preserved the existing exported fields, hierarchy labels, direct-Task handling, source-array order, string-based ID comparisons, and omission of orphaned records not reachable from displayed Modules. The dependency section and print layout are unchanged.
- Static assertions passed: all three indexes are present, nested filter calls are absent from the export renderer, and each source collection is indexed once. A deterministic fixture with multiple Modules, Activities, nested Tasks, direct Module Tasks, and orphaned records produced identical row membership and order under the old and new algorithms.
- No APIs, server code, data, permissions, business rules, or dependencies changed. Browser printing, Apps Script runtime, and live Sheets checks remain deferred to final acceptance.


### WP-UX06 continuation — WBS tree rendering hierarchy indexing (2026-12-18)

- Reviewed the interactive Module / Activity / Task tree. Each expanded Module previously filtered the complete Task collection for direct Module Tasks and the complete Activity collection for child Activities; each expanded Activity then filtered the complete Task collection again. Collapse toggles rerendered the tree and repeated those scans.
- Added one-pass indexes for Tasks by parent Activity, direct Tasks by Module, and Activities by parent Module. The renderer now retrieves the same ordered child buckets while retaining its existing collapse-state checks.
- Preserved the empty state, hierarchy row order, direct Module Task classification, string-based ID comparisons, collapse/expand behavior, row fields, action controls, and omission of orphaned records outside the displayed Module hierarchy.
- Static assertions passed: all three indexes are built, no filter calls remain in the tree renderer, each hierarchy lookup uses its indexed bucket, and both collapse guards remain. A deterministic fixture with multiple Modules, Activities, nested Tasks, direct Module Tasks, and orphaned records produced identical row membership and order under the old and new algorithms.
- No API, server code, data, permissions, business rules, or dependencies changed. Browser interaction, responsive table rendering, Apps Script runtime, and live Sheets verification remain deferred to final acceptance.


### WP-UX06 continuation — Gantt hierarchy and dependency indexing (2026-12-18)

- Reviewed the interactive Gantt renderer. Repeated collection scans were used to locate child Activities by Module, Tasks by Activity, orphan Tasks by Module, unlinked Tasks, baseline snapshots, Task records by ID, and dependencies by successor. Weighted-progress allocation also repeatedly rebuilt peer collections and sibling totals.
- Added ordered one-pass indexes for baseline snapshots, Activities by parent Module and Activity, direct Module Tasks, Activity lookup by ID, and dependencies by successor. The renderer now uses those indexes for hierarchy rows and weighted-progress allocation; the Task row helper accepts the pre-indexed dependency map while retaining its existing array fallback for other callers.
- Preserved source-array order within each hierarchy bucket; first-match behavior for baseline and Activity ID lookups; the existing usedActIds behavior for attached/orphan/unlinked Tasks; direct-Task classification; parent fallback; dependency ordering/text; and all four progress methods (Approved Task Weights, Quantity-Based Accomplishment, Duration-Based Weighting, and Manually Approved WBS Weights).
- Removed a previously computed Task sibling collection that was never consumed. No output or calculation depended on it.
- Static assertions passed: the renderer indexes Activities, Sub-WBS and dependencies once; contains no remaining filter/find collection scans; retains first-match lookups, orphan tracking, direct-Task classification, and all four progress-method branches.
- Deterministic old-versus-new fixture parity passed for all four progress methods. The fixture covered multiple Modules, nested Activities/Tasks, direct Module Tasks, an orphaned Task, multiple dependencies for one Task, and mixed progress/weight/duration/quantity values. Row order, dependency ordering, assigned weights, and earned weights matched exactly.
- This is source-level deterministic validation, not browser performance profiling, real Chart/Gantt rendering, Apps Script runtime testing, or live Google Sheets verification. Those remain deferred to final acceptance.
- No server/API contract, stored data, permissions, business rules, dependencies, or external services changed.


### WP-UX06 continuation — Daily Progress Log KPI counting (2026-12-18)

- Reviewed the Progress & Reports workspace summary. Pending and approved Daily Progress Log KPIs each independently scanned the complete log collection.
- Consolidated both counters into one pass while retaining the exact trimmed, case-sensitive Submitted/Approved status comparisons. All other statuses remain excluded from these two counts.
- Static assertions and deterministic fixture parity passed across Submitted, Approved, Rejected, blank, null, and whitespace-padded status values. Both counters matched the previous two-filter implementation.
- No row filtering, display order, server/API contract, stored data, permissions, or business rules changed. Browser/runtime/live Sheets verification remains deferred to final acceptance.

### WP-UX06 continuation — Controls Registry summary aggregation (2026-12-18)

**Source change:** Optimized the Controls Registry summary renderer to calculate closed-record totals, module-specific alert totals, and Risk Matrix buckets in one pass per record collection. This removes repeated collection filters and a second Risk Matrix pass for Risks.

**Behavior preserved:** Existing module-specific status/date predicates, exact case and trimming semantics, risk score parsing/defaults, matrix eligibility, alert labels, KPI definitions, and displayed outputs. No API/server/data/permission/business-rule changes.

**Validation:** Deterministic old-versus-new fixture parity passed for Risks, Permits, Milestones, Issues, and Approvals. Closed counts, alert counts, and Risk Matrix buckets were identical. Static source checks and fixture parity are not substitutes for browser, Apps Script runtime, or live Google Sheets verification; those remain reserved for final acceptance.


### WP-UX06 continuation — Record Details reference indexing (2026-12-18)

Optimized the shared read-only Record Details modal's reference-name resolution. It now builds first-match Maps once per modal render for Projects, Modules, Activities, Tasks, employees, and workload assignments, rather than repeatedly concatenating and scanning the same collections for every reference field. The server-provided reference directory retains precedence.

Behavior preserved: source collection precedence, duplicate-ID first-match behavior, fallback name-field order, reference-field mapping, directory overrides, and unresolved-reference output. Maps are rebuilt on each render rather than persisted. No API, server, stored data, permission, or business-rule changes.

Validation: deterministic old-versus-new parity passed across 108 cases (nine reference-field types × 12 IDs), including duplicates, directory overrides, fallback names, and missing IDs. Static assertions confirmed one-time map construction and no repeated collection `.find()` calls in the resolver. Browser rendering, Apps Script runtime, and live Sheets verification remain deferred to final acceptance.


### WP-UX06 continuation — Team Workload KPI aggregation (2026-12-18)

Consolidated Workload view over-allocation counting and average active utilization into a single traversal of the resource-rollup collection. The existing truthy over-allocation predicate, numeric conversion/zero fallback, all-resource denominator, one-decimal rounding, and empty-list display remain unchanged. Five deterministic fixture cases passed, including empty and mixed-type data. No server/API, data, permission, or allocation-rule changes. Browser/runtime/live Sheets acceptance remains deferred.


### WP-UX06 continuation — bounded Cross-Module Work rendering (2026-12-18)

The Cross-Module Work panel previously materialized all matching records in a filtered array and then sliced the first 150 for display. The renderer now counts all matches while retaining only the first 150 rows in source order, avoiding an additional full-size intermediate array for large result sets. Active-project, module, risk-state, and search predicates, predicate semantics/order, empty state, 150-row display cap, row content/actions, and visible ordering are unchanged. Deterministic old-versus-new fixture parity covered filter combinations and 0/1/150/151/400 matches with identical counts and row identities/order. No API, server, data, permissions, or business rules changed. Browser/runtime/live Sheets checks remain deferred to final acceptance.


### WP-UX06 continuation — Admin Users project-reference indexing (2026-12-18)

Admin Users rendering previously scanned the full portfolio project collection for every assigned project on every user row. It now builds a per-render Project_ID lookup Map once and resolves each assignment from that index. The Map preserves the old first-match behavior for duplicate project IDs. User and assignment ordering, string-based ID matching, unresolved-ID display, non-array fallback, and all row actions/status behavior are unchanged. Deterministic parity fixtures confirmed identical assigned-project display strings, and static assertions confirmed there is no project-array .find() inside the row renderer. No API, server, data, permissions, or business rules changed. Live Users & Permissions verification remains reserved for final acceptance.


### WP-UX06 continuation — Record Details field grouping (2026-12-18)

The shared read-only Record Details modal previously rescanned its visible record keys separately for each of five ordered field groups, then scanned again for remaining and wide fields. Replaced this with one ordered pass that assigns each field to its first matching group and captures wide-layout membership simultaneously. Preserved group priority, field order, section headings, hidden-key exclusions, Additional Information fallback, and all issue-specific layout behavior. Deterministic old-versus-new parity passed 300 fixtures; static assertions confirmed one grouping pass and no repeated key filters in the non-Issue path. No API/server/data/permission/business-rule changes. This is source-level validation only; browser rendering, long-field layout, reference refresh, Apps Script runtime, and live Sheets checks remain deferred to final acceptance.


### WP-UX06 continuation — PMO Alerts rendering allocation reduction (2026-12-18)

The PMO Alerts modal previously materialized a filtered alert-object array and then a second card-string array, retaining the first only for its count. The renderer now applies the same active-project predicate in one pass, counts matching alerts, and retains only rendered card strings. Card ordering, severity styling, escaped content, displayed count, empty state, and project/focus filtering are unchanged. Deterministic parity passed 2,500 comparisons across 500 fixtures and five filter configurations. No threshold, API, server, data, permission, or business-rule changes. Source-level validation only; browser and live service verification remain deferred to final acceptance.


### WP-UX06 continuation — report table column discovery allocation reduction (2026-12-18)

The shared print-report table helper previously used `flatMap` plus per-row `filter` arrays to discover the ordered union of visible column keys. Replaced those intermediate arrays with a single ordered pass that inserts non-underscore-prefixed keys into a `Set`, then materializes the final ordered key list once. Preserved first-seen column order, hidden-key exclusion, empty-report behavior, row rendering, value formatting, and print layout. Deterministic old-versus-new parity passed six fixtures, including empty rows, overlapping and sparse columns, null/zero/false values, hidden metadata, and 500 rows with repeated/sparse keys. No report fields, APIs, server code, data, permissions, or business rules changed. This is source-level validation only; actual browser printing, Apps Script runtime, and live Sheets verification remain deferred to final acceptance.


### WP-UX06 continuation — Resource Rollup table rendering allocation reduction (2026-12-18)

The Resource Rollup table now evaluates its existing search predicate and renders matching rows in one ordered pass, avoiding the previous intermediate filtered-record array followed by a second mapped row-string array. It retains only the final row strings and a match count.

**Behavior preserved:** Exact search haystack and escaped employee-name search semantics, trim/lowercase behavior, source order, row fields/markup, allocation numeric fallback, three capacity badge branches, and empty-state message. No API/server/data/permission/allocation-rule changes.

**Validation:** Deterministic old-versus-new HTML parity passed 15 fixtures across empty, mixed, and 420-row datasets and five search terms, including escaped names, missing fields, no-match searches, and mixed allocation values. Static source assertions passed. This is not browser profiling, Apps Script runtime, or live Google Sheets verification; those remain reserved for final acceptance.


### WP-UX06 continuation — operational table rendering allocation reductions (2026-12-18)

Daily Progress Log and Controls Registry renderers now apply their existing filters and build matching row strings in one ordered collection traversal, rather than first materializing a filtered record array and then mapping it into a second row-string array.

**Behavior preserved:** Daily Log search/status semantics, scope labels, status badges, permission-gated actions, row markup and empty state; Controls Registry schema-specific search-field ordering and value conversion, status trimming/case comparison, columns, badges, links, permission-gated actions and schema-specific empty states. No API/server/data/permission/business-rule changes.

**Validation:** Daily Log filter/order parity passed 75 fixtures across empty, mixed and 420-record datasets. Controls Registry filter/order parity passed 100 fixtures across five registry types, four status filters and five search terms. Static assertions passed. These are source-level checks, not browser/runtime/live Sheets acceptance.

### WP-UX06 continuation — Schedule Risk rendering allocation reduction (2026-12-18)

Schedule Risk now applies the existing project-scope filter, updates overdue/due-soon counters, and builds matching table row strings in one ordered traversal. The intermediate filtered-item array and subsequent rendering traversal were removed.

**Behavior preserved:** Active-project filter semantics, source order, overdue/due-soon counts, timing labels, escaped row values, CSS classes, total count, and empty-state output. No API/server/data/permission/schedule-rule changes.

**Validation:** Deterministic old-versus-new output and counter parity passed 18 cases across empty, mixed, and 500-item datasets, including active-project filtering off/on and multiple selected project IDs. Static assertions passed. This is source-level validation only; browser/runtime/live Sheets checks remain reserved for final acceptance.

### WP-UX04 / WP-UX06 source review — portfolio scale and bounded rendering (2026-12-18)

Static review confirmed the Portfolio charts intentionally compare the first eight projects in filtered order, with accessible summaries stating the displayed count and total matching count. The Portfolio table still renders every filtered project. The Portfolio and Project Register table regions are labelled and keyboard-focusable, with captions and scoped column headers; Project Register and workload tables are placed in horizontal-overflow containers.

Cross-Module Work retains its existing first-150-row rendering cap while counting all matching records and preserving source order. No pagination, truncation, or chart-scope change was introduced because this review did not provide measured evidence to justify changing established behavior.

These are static source observations only, not browser viewport, keyboard, assistive-technology, chart-rendering, or performance benchmark results.

### WP-UX05 / WP-UX06 continuation — Weekly Reports and Executive Dashboard output encoding (2026-12-18)

- Source review found several API-backed text fields interpolated directly into HTML in the Weekly Reports cards and Executive Dashboard audit/portfolio tables. Added the existing HTML text encoder to Weekly Report form value attributes, report titles/periods/progress/content/lead/remarks, audit timestamp/actor/action/entity/summary, and executive portfolio project ID/name/status/latest-progress/over-allocation cells.
- Preserved field selection, fallback labels, numeric formatting/calculations, row ordering, permission-gated actions, and existing layout. No API/server/data/permission/business-rule changes.
- Static verification confirmed all identified dynamic text sinks in these two renderers use the established encoder. Encoder behavior was checked for ampersand, angle brackets, quotes, apostrophes, null, and ordinary text. This is a source-level output-encoding correction; browser rendering, Apps Script runtime, and live Sheets verification remain reserved for final acceptance.

- Follow-up static review also encoded the Executive Dashboard's active-project/portfolio scope label, closing the remaining API-backed text interpolation in that report tab.


### WP-UX04 / WP-UX05 continuation — Project Overview count and workspace-scope output hardening (2026-12-18)

- Reviewed the Project Overview KPI and generic workspace-scope output after the Weekly Reports / Executive Dashboard encoding pass. Pending/total deliverable counts and open risk/issue counts were directly interpolated into HTML; these are now normalized to numeric values (existing missing-value fallback of zero) and HTML-encoded before rendering. The generic workspace scope now encodes the tab label, Project_ID, and Project_Name.
- Preserved KPI meanings, zero fallback, existing progress calculations, hierarchy filters, labels, and workspace behavior. No server/API, data, permission, or business-rule changes.
- Static source assertions confirmed the targeted KPI and scope values are normalized/encoded. This is source-level validation only; browser rendering, Apps Script runtime, and live Sheets checks remain deferred to final acceptance.


### WP-UX02 source-level closure review — 2026-12-18

**Decision: Done — source-level implementation and review complete.** This closes the approved source-level work package; it does not claim browser, keyboard, mobile-device, or live Apps Script runtime acceptance.

Review covered the active `index.html`, `Security.gs`, and relevant `Code.gs` authorization context:
- Mobile navigation toggle exposes and updates its accessible name and `aria-expanded` state; opening moves focus into the drawer; closing by selection, Escape, or responsive reset restores/normalizes state.
- The desktop breakpoint resets the mobile drawer state so returning to a narrow viewport does not expose a stale open drawer.
- Portfolio, Project Register, Users & Permissions, and project-module navigation visibility are derived from explicit `pageAccess` values. Unauthorized project tabs are hidden and lose `aria-current`.
- Current workspace and selected project tab are reconciled against the latest access context; project selection is checked against the assigned-project collection.
- Server-side `getRolePageAccess_()` provides the Project Overview page for known system roles, consistent with the workspace-entry guard. Server-side page access and project assignment checks remain in place; no client-side permission grant or server authorization change was made.
- Session-context refresh reapplies role navigation; role/assignment changes trigger portfolio refresh and project-scope reconciliation.

**Static verification:** 12/12 targeted source assertions passed across the mobile drawer, ARIA/focus state, Escape handling, responsive reset, role-aware navigation, selected-view/tab reconciliation, assigned-project validation, and server-side page/assignment guards. Source references reviewed: `index.html` blob `1aa1cc5c418b512d98012a2dfeba50f84d19bd74`, `Security.gs` blob `579f970c63a27a39c3f1b880cf6d37a079d4ac60`, and `Code.gs` blob `f0ad7016d1ee5e6187ba498ef7f5db1e50746a77`.

**Limitations retained:** no JavaScript parser/linter, browser rendering, actual keyboard execution, physical mobile-device test, live Google identity/role-change test, Apps Script runtime, or live Sheets verification was performed. These are reserved for the final coordinated acceptance stage. Static assertions are not runtime tests.

No application source code changed in this closure review. No API, routing contract, permission rule, project assignment, data, or business logic changed.

**Next work package:** WP-UX03 final source-level closure review, then WP-UX04 and WP-UX06. Keep the programme scope frozen to the six approved work packages.


### WP-UX03 source-level closure review — 2026-12-18

**Decision: Done — source-level implementation and review complete; user-approved scope.** This closes the approved source-level work package. It does not claim that browser rendering, actual keyboard operation, mobile-device acceptance, or Apps Script runtime verification has occurred.

**Current source inventory (supersedes earlier inventory counts):**
- 13 form IDs: login, Project Register, Add User, Edit User, Module, Activity, Task, Controls Registry, Daily Progress Log, Weekly Report, Team Workload, Procurement, and Finance.
- 15 independently rendered administrative/reporting/utility dialog surfaces are registered with the shared keyboard behavior: User Edit, Record Details, Executive Dashboard, Database Transfer, Project Overview Report Builder, Governance Admin, PMO Alerts, Schedule Risk, PMO Digest, Digest Schedule, Escalations, Snapshots & Templates, Cross-Module Work, Cutover Readiness, and Client Deck.
- Project Add/Edit forms use a generated shared modal family; their runtime IDs are derived from the form IDs and are not counted as additional static form IDs.

**Final source review findings:**
- All 15 independent dialog surfaces expose dialog semantics, modal state, an accessible name, and a bounded 85vh content shell in their current static or generated markup.
- Generated project-form dialogs expose `role="dialog"`, `aria-modal="true"`, an accessible name linked to the generated title, responsive maximum width, content-driven height, and bounded internal scrolling.
- The shared form architecture retains intentional compact/standard/wide tiers (36rem / 46rem / 54rem), rather than forcing every form into one width.
- Opening a dialog records the return-focus target, moves focus into the dialog, and locks body scrolling. Closing restores focus and releases the scroll lock when no other dialog remains.
- Shared keyboard handling selects the topmost visible dialog by z-index, handles Escape, and contains Tab/Shift+Tab focus within the active dialog. Existing nested-dialog handling is retained.
- The previously reported complete form inventory and responsive form/label improvements remain documented in the historical WP-UX03 entries.

**Static verification:** 11/11 targeted source assertions passed: 13-form inventory, 15-dialog inventory, dialog semantics and accessible names, 85vh bounds, width tiers, generated dialog accessibility, focus entry/return, body-scroll lifecycle, topmost-dialog/Tab containment, Escape handling, and absence of the obsolete 92vh cap. Source file: `index.html`, blob `1aa1cc5c418b512d98012a2dfeba50f84d19bd74`.

**Accepted limitations / residual risk:** the user has accepted that browser acceptance is deferred to the final stage. No browser rendering, actual keyboard execution, assistive-technology test, physical mobile-device test, JavaScript parser/linter, Apps Script runtime, or live Google Sheets test was performed. Runtime DOM ID uniqueness for generated controls and actual visual/focus behavior remain to be verified during final acceptance. These checks are not represented as passed.

No application source, form payload, validation rule, API, server behavior, database schema, permission, or business rule changed in this closure review.

**Next work package:** WP-UX04 dashboard, tables, and data visualization closure review. Then WP-UX06 bounded performance/maintainability review, scope freeze, and final user-led operational acceptance.


### WP-UX04 source-level closure review — 2026-12-18

**Decision: Done — source-level implementation and review complete.** This closes the approved source-level scope; it does not claim browser rendering, real Chart.js rendering, responsive viewport, keyboard table scrolling, or assistive-technology acceptance has occurred.

**Dashboard and chart review:**
- Portfolio KPI formatting distinguishes missing/invalid values from legitimate numeric zero; missing values display an em dash and progress normalization retains the API's existing parseFloat/zero-fallback convention.
- Portfolio status chart handles empty and populated datasets with matching text summaries. The progress comparison intentionally retains the established first-eight-project filtered-order behavior, while its accessible summary reports the number shown versus total matches.
- Portfolio chart instances update while their canvas remains mounted and are destroyed when the canvas is unavailable/replaced.
- Project Overview actual completion remains clamped to 0–100. Its WBS chart retains existing weighted/actual calculations, hierarchy selection, and chart lifecycle behavior.
- **New correction:** Project Overview's two canvases now expose accessible chart names and descriptions. The WBS chart updates a screen-reader-only summary for the selected metric, previews up to eight hierarchy rows, reports additional row count, and describes the empty-filter state. The overall completion chart is described by its adjacent numeric actual-output summary. Text is assigned through `textContent`; no project data, calculations, API, or permissions changed.
- Long identifiers/names and portfolios larger than eight remain represented in the full table and chart summary; no chart scope or table truncation behavior was changed.

**Table review:**
- Portfolio and Project Register tables retain captions, scoped column headers, and labelled keyboard-focusable horizontal-scroll regions.
- Source inventory found 26 table markup/template occurrences; the 24 operational table renderers are placed in horizontal-overflow containers. The two non-overflow cases are print/export output tables, not interactive workspace tables.
- Portfolio table renders all filtered projects; the chart's first-eight comparison is separately disclosed. Project Register and Portfolio dynamic text values remain HTML-escaped.
- No pagination, row truncation, or broad table-rendering rewrite was introduced without measured evidence.

**Static verification:** 12/12 targeted source assertions passed for KPI missing/zero handling, progress normalization, empty/populated chart summaries, first-eight chart behavior, chart lifecycle, full filtered table rendering, output escaping, Project Overview progress bounds, accessible chart descriptions, bounded WBS summary preview/empty state, numeric overall-chart description, and text-summary availability without Chart.js. Source file: `index.html`, blob `f585b77dd7c0427f2f0703bb0ac506d04d0db9d4`.

**Limitations retained:** no JavaScript parser/linter, browser rendering, real Chart.js rendering, responsive viewport test, actual horizontal keyboard scrolling, screen-reader/assistive-technology test, Apps Script runtime, or live Google Sheets verification was performed. These remain reserved for final acceptance.

**Implementation commit:** `9d2f7cdeeb0b9ca9b2fcff9205ce8056f3bcdbfe`. No server/API, database, permission, financial, schedule, progress-calculation, or business-rule change.

**Next work package:** WP-UX06 bounded performance and maintainability closure review, followed by programme scope freeze and final user-led operational acceptance.


### WP-UX06 bounded source-level closure review — 2026-12-18

**Decision: Done — source-level optimization and maintainability scope complete.** This closes the approved source-level work package. It does not claim measured browser performance, Lighthouse scores, network waterfall improvements, or live Apps Script performance.

**Closure review:**
- Reconciled the 22 previously documented optimization/review increments across employee suggestions, Project Overview and Portfolio chart lifecycle, hierarchy/report/Gantt indexes, modal keyboard handling, KPI aggregation, Controls Registry, Workload, Admin Users, Record Details, PMO Alerts, report columns, bounded Cross-Module Work, and operational table/Schedule Risk rendering.
- Reviewed the current source after the WP-UX04 chart accessibility update. The existing one-pass/indexed render paths and bounded 150-row Cross-Module Work behavior remain in place. Existing order, filter, duplicate-first-match, fallback, and calculation semantics remain documented in the prior deterministic parity entries.
- No further optimization was justified by the bounded source review. Event delegation, broad rendering rewrites, splitting Apps Script HTML partials, and dependency changes remain out of scope without measured evidence.
- Current source inventory: 3 external script references, 8 event-listener registrations, 1 interval, 4 timeouts, 136 `innerHTML` assignments, 652 document selector calls, and 255 function declarations. The 3 external scripts, 8 listeners, 1 interval, and 4 timeouts match the recorded baseline; the selector/function counts are static source indicators only. These counts are not performance measurements.
- The single recurring refresh interval remains visibility-aware and refreshes session context plus Project Overview only when the page is visible and Project Overview is the selected tab.
- No new dependencies, paid services, hosting, or external services were introduced.

**Verification:** Existing deterministic old-versus-new parity evidence for the 22 increments remains recorded in the preceding WP-UX06 entries. This bounded closure pass rechecked current-source markers and the recurring refresh/dependency/listener inventory; it did not rerun every historical fixture suite because no repository test harness or fixture files are present. No browser profiler, Lighthouse, network waterfall, Apps Script runtime benchmark, or live Sheets performance test was run.

**Residual limitations:** actual browser performance, real Chart.js/Gantt rendering, device responsiveness, Apps Script runtime, and live Google Sheets behavior remain reserved for final acceptance. No performance improvement percentage or runtime speed claim is made.

No further source change was warranted by this audit. Existing APIs, server code, data, permissions, calculations, dependencies, and business rules remain unchanged.

**Decision:** WP-UX06 is **Done — source-level scope**. All six approved work packages are now source-level complete. Proceed to programme scope freeze and prepare the final user-led operational acceptance checklist; new enhancements belong in a future backlog.

## Project Register progress ownership / progress-method UI update — 2026-12-19

The Project Register form no longer exposes editable Overall Planned Progress or Overall Actual Progress inputs. It now explains that overall progress is calculated from the approved WBS. Project Register save payloads omit those fields; the server rejects direct create/update overrides.

Progress weighting options now display the canonical `Approved Activity Weights` label. The legacy `Approved Task Weights` alias is normalized by the API without rewriting stored historical values. Unknown stored methods remain unselected with an explanatory note and are preserved unless the user explicitly chooses an approved method. This UI work remains on the same approved modernization branch and does not create a new UX work package.

## Structural Integrity — Project Overview and Gantt progress consumer alignment (2026-12-19)

Project Overview and Gantt now consume server-derived effective Task progress and assigned project weights rather than calculating divergent client-side values. Quantity-based progress, weight basis and minimum-one fallback follow the authoritative WBS roll-up helpers. Derived values are response-only and do not rewrite persisted Task.Actual_Progress or WBS weights.

Both surfaces use the strict Task parent-chain validation contract. Invalid, archived, cross-Project, blank or mismatched Activity parent references are surfaced in an integrity warning and excluded from valid progress weighting; no automatic repair or reparenting occurs. Every valid Task must be nested beneath an Activity under its Module. This source-level SI-D10/SI-D11 work remains on the existing modernization branch and is not a new UX work package.

## Project Overview / Gantt WBS progress integrity update — 2026-12-19

Project Overview and Gantt now consume the same server-side WBS progress projection used by the roll-up engine. Task rows display effective progress (including quantity-derived progress where the configured method and quantities permit) without rewriting raw Task.Actual_Progress. Effective weight bases and assigned project weights follow the engine's zero-basis fallback rules.

The shared parent-chain validator classifies Tasks with blank, missing, archived, cross-Project or mismatched Activity parents as orphans. Overview excludes them from valid progress and shows a diagnostic warning. Gantt shows them as diagnostic-only rows with zero assigned/earned weight and an integrity warning. Every valid Task requires an Activity parent under its Module. No automatic re-parenting or data repair occurs.

## Weekly Reports canonical field alignment — 2026-12-19

Weekly Report form submission, cards, editing, Project Overview narrative, printing and CSV export now use the canonical `Ongoing_Activities`, `Pending_Activities` and `Management_Attention_Required` fields. Historical aliases are normalized server-side with canonical-first precedence. The UI no longer reads or submits the non-header `Ongoing_Tasks`, `Pending_Tasks` or `Management_Support_Needed` properties. This is source-level alignment only; no live report or browser acceptance was performed.

## SI-D05 / SI-D06 UI behavior — 2026-12-19

- WBS Schedule and Gantt now surface read-only Schedule_Dependencies reconciliation findings. The dependency table identifies multiple, invalid, orphaned, cyclic and legacy-mirror discrepancies; it does not auto-select or repair relationships.
- Task editing is blocked for ambiguous/invalid normalized relation sets. A stale Task mirror can be synchronized from the canonical relation on an explicit save. A legacy-only mirror requires an explicit predecessor selection; a blank save is rejected.
- Task saves submit one `Dependency_Relation` payload rather than independently managed predecessor/type/lag form fields.
- Project restore uses the pre-archive Project_Status from audit history. The UI asks the user to select a status only when an older archived Project has no recoverable audit status, and validates the server's returned status before refreshing.
- These are source-level UI/API changes only; browser/runtime acceptance remains pending.

## SI-D07 Database Transfer UI safety update — 2026-12-19

The Database Transfer UI now shows the exact configured import table coverage and source row counts before confirmation, explicitly warns that all 25 configured core tables include user/authentication/permission/assignment/settings/audit records, and identifies the three optional ancillary plus two workbook-only exclusions. It warns that import is sequential/non-atomic and forbids blind retry after an uncertain outcome.

The uncertain-state message now shows the exact completed and attempted tables, persistence stage, backup link/ID, and whether the partial-failure Audit_Logs entry was written. If journaling failed, the Administrator is told to verify Audit_Logs manually. This is source-level UI work only; no live import, restore, browser acceptance, or Apps Script runtime test was performed.

## SI-D08 committed-value availability UI — 2026-12-19

The Financial summary card and PMO snapshot views now distinguish a valid zero committed amount from unavailable committed data. The snapshot current-metrics panel includes Current Committed; the report template renders “Unavailable” for null committed values while retaining `0.00` for valid zero; archived snapshot history displays `Total_Committed` and labels blank historical values as unavailable. No historical snapshot was rewritten and no UI schema field was added.

## WP-SI02 UI alignment — 2026-12-19

The approved WP-SI02 remediation pass aligned visible controls with server contracts:
- Team Workload allocation input maximum changed to 100% per assignment.
- Project Controls and Team Workload data-derived table values, option labels, titles and status fields are escaped before HTML rendering.
- Repository links are rendered only for absolute HTTP(S) URLs; unsupported schemes are not clickable.
- Start Fresh copy now discloses the 19 core operational tables plus present Escalations/PMO_Snapshots/Client_Presentations, token revocation, preserved identity/system/workbook-only tabs, full backup and no-retry partial-failure recovery.
- Import copy explicitly states that the 25-table import is not a full 28-tab restore.
- Snapshot capture retains an idempotency request key after uncertain failure and clears it only after confirmed success.



## Operational form consistency pass — 2026-12-22

The Daily Progress Log, Weekly Report, Team Workload assignment and shared Project Controls Registry create/edit forms (Milestones, Deliverables, Permits, Risks, Issues, Repository Links and Approvals) now use a common responsive field and section treatment. Form labels, spacing, two-column layout, wide fields and action rows are standardized; registry dialogs identify the current record type. Existing form behavior and data contracts are preserved. Source-level implementation and regression coverage are committed; browser/device and live runtime acceptance remain pending.


## Daily Progress Log form refinement — 2026-12-22

The Daily Progress Log form was separately refined after user review. Fields are grouped into log details, work scope, progress measurement, work accomplished, evidence reference and correction reference. The submitter sits with the date; work notes use a multiline input; dynamic scope/progress-method guidance has a distinct information treatment; and an empty layout cell was removed. Existing control IDs, handlers, validation, payload, API and persistence behavior are preserved. Exact-head CI passed all eight associated workflows; browser/device acceptance remains pending.

## Operational form multiline narrative refinement — 2026-12-22

Substantive descriptions, causes, impacts, plans, actions, requirements and remarks now use multiline textareas in the Project Controls Registry forms. Weekly Report narrative sections and Team Workload responsibility/remarks fields are multiline; Module remarks is also multiline. Daily Progress Log notes and Activity remarks were already multiline. No Task narrative field was added because none exists in the current Task form.

The shared registry field renderer now handles an explicit textarea type. Existing field IDs, required validation, value-based edit/save behavior, API payload mappings and database schema are retained. Controls use compact 3–4 row defaults and remain vertically resizable. No rich-text editor or schema/API/business-rule changes were introduced. Exact-head CI: **8/8 associated push/PR workflows succeeded**, zero failures; WBS Leaf Regression **108/108**, including the new multiline-form contract test. Browser/device and live runtime acceptance remain deferred.
## Project Register and WBS multiline consistency — 2026-12-22

- Project Description uses a 3-row starting height; Project Remarks and WBS Module/Activity remarks remain compact at 2 rows.
- All WBS form textareas, including nested progress/remarks controls, use the shared multiline-control class and row-based sizing already used by the Project Controls Registry, Daily Progress Log, Weekly Report, and Team Workload forms.
- Native multiline editing and vertical resizing are retained. Existing control IDs, event handlers, validation, payloads, and data contracts are unchanged.
- Source commit: `a59dd13c9d82669337ef333fbb9e4be0d0705031`; regression commit: `b2389f5f062b465c30b8cb9074f137cce167c331`. Exact-head CI: 8/8 relevant workflows successful.
- Browser and deployed-runtime acceptance remain pending; no deployment or live data operation.



## Gantt Progress Management panel refinement — 2026-12-22

**Status:** Implemented at source level; exact source/test-head CI passed 16/16 associated workflow runs.

- Centralize progress changes behind one **Update Progress** action in the Gantt toolbar. Keep the progress action in its own responsive group, separate from the admin-only weighting/recalculation controls and baseline controls.
- Use a right-side drawer to list active Modules, Activities and Tasks with current progress, measurement method, editability and a concise read-only reason.
- Keep progress derived for parent Modules/Activities with active child work. Offer manual updates only for childless Modules, leaf Activities and eligible Tasks whose measurement method permits direct progress entry.
- Preserve Task schedule quick editing from the Gantt bars; remove individual Activity-row progress buttons.
- Retain existing permission checks, mutation lock, evidence/remarks rules, audit trail and roll-up behavior. No new schema fields or paid UI dependencies.
- Browser rendering, keyboard/focus behavior, mobile layout and live Apps Script/Google Sheets acceptance remain deferred to the user's final validation.



## Project Progress as the sole WBS progress-editing workspace — 2026-12-22

- Direct cumulative progress updates for eligible childless Modules, leaf Activities and Tasks are managed in Project Progress.
- Daily Progress Logs remain the evidence-and-approval workflow; submission is evidence only, and approved logs apply their progress snapshot through the governed approval process.
- Gantt Chart is monitoring/visualization only for progress. Task-bar quick edit is restricted to schedule fields; no progress-edit action remains in Gantt.
- Parent roll-ups remain derived from active child work. Unsupported methods, invalid hierarchy records and parent items remain read-only.


### Exact-head source verification — 2026-12-22

- Tested source/test head: `064f847ca67217b80b367f6c7a91c8d1bcf1c77f`.
- 19 associated push/PR workflow runs passed. Focused results: WBS Leaf 115/115; WBS Consumer Parity 151/151; WP-SI01 Consolidated 318/318; API Dispatcher Contract 209/209; Project Progress Security 38/38; Progress Log Lifecycle 22/22. Zero failures/skips.
- Project Progress contains the direct cumulative WBS progress editor; daily logs remain evidence-and-approval records. Gantt is progress-monitoring only; Task quick edit is schedule-only.
- Live Apps Script, browser, keyboard/mobile and Google Sheets acceptance remain deferred. No merge, deployment, schema change or live data operation.

## Gantt Weighted Progress and Baseline Comparison cards — 2026-12-22

The Gantt toolbar now uses two balanced responsive cards for Weighted Progress and Baseline Comparison. Headings, short explanations, labels, full-width selectors and action buttons follow one consistent hierarchy. The cards stack on smaller screens and sit side by side at wider viewports.

Existing IDs, weighting choices, callbacks, API calls and permission rules are retained. In particular, baseline comparison remains visible independently of the admin-only capture action. This is a presentation-only change with regression coverage; CI and browser/device acceptance are pending. No calculation, schema or live workbook behavior was changed.


### Gantt weighting and baseline card refinement — exact-head verification — 2026-12-22

- Source commit: `a43796c1ee177898264243441c0b34401a866907`.
- Corrected regression test commit: `0699fd5dbb37bf12d1c249acae8e4506a86ecd4d`.
- Exact test-head CI: **4/4 associated push workflows passed**, zero failures/skips — WBS Leaf 117/117; WP-SI01 Consolidated 320/320; WBS Consumer Parity 153/153; Progress Log Lifecycle 22/22.
- The first test attempt's overly broad visibility assertion was narrowed to the Baseline Comparison card itself; corrected exact-head results are green.
- Browser rendering, keyboard/focus, responsive-device acceptance, Apps Script runtime and live Google Sheets validation remain deferred. No merge, deployment or schema/data changes.


## Project Overview Approval KPI and Gantt frozen-column opacity — 2026-12-22

Added a compact **Open Approvals** KPI to Project Overview, matching the existing Open Risks / Open Issues card styling and dimensions. The large value reports approvals awaiting a final decision; the supporting line reports closed approvals. Closed outcomes are Approved, Approved with Comments, Approved with Conditions and Rejected. The summary is Project-scoped and only supplied to users with Approvals.view; otherwise the card displays an unavailable state without blocking access to the rest of Project Overview.

The KPI grid now supports eight cards at the wide desktop breakpoint. Gantt frozen cells from WBS No. through Progress now use fully opaque row backgrounds, preserving Module, orphan, Activity and Task distinctions while preventing timeline bars from showing through during horizontal scrolling.

No approval workflow, status taxonomy, calculations, schema, or database records were changed. Exact tested test commit 8cc8fc172e0014b7a943a0a746dde67f00c827d4 passed all three associated push workflows: WBS Consumer Parity 162/162, WP-SI01 Consolidated 329/329 and Progress Log Lifecycle 22/22, with zero failures or skips. Browser visual/keyboard/mobile acceptance, Apps Script runtime and live Google Sheets validation remain deferred.

## WebApp-wide save confirmation diagnostics — 2026-12-22

The shared record-save confirmation path now reports actionable outcomes instead of collapsing every mismatch into the same generic warning. The diagnostic distinguishes a clear server rejection and its error detail, an uncertain/possibly persisted write with failed stage and generated record ID where available, and a nominal success response whose record, identity or Project scope does not match the expected contract.

Coverage includes Module, Activity, Task, Project, all Project Controls registries (including Approvals), Progress Logs, Weekly Reports, Procurement and Financial Monitoring. Registry uncertain-save alerts now include the generated record ID and server error detail where available. Users are still instructed to inspect the original register and Audit_Logs before retrying an uncertain write.

This is a client-side response-diagnostics improvement only. Server validation, mutation locking, audit journals, permissions, API response contracts, data, schema and refresh/workspace safeguards remain unchanged. Regression tests cover rejection, uncertainty, missing response/record/identity and wrong-Project responses. Exact test commit `f2318e8304fa6d53b76e47932a8eedf2aa20bf06`: Project Controls Registry Mutation Recovery **11/11**; associated WP-SI02, Progress Log Lifecycle, Weekly Report Contract and Weekly Report Mutation Recovery workflows passed. Browser and live Apps Script/Google Sheets acceptance remain pending. No merge or deployment.


## Project Overview Open Approvals Administrator visibility correction — 2026-12-22

The Open Approvals KPI previously relied only on `ctx.permissions.Approvals.view`. The central authorization contract explicitly bypasses module-level permission rows for trusted Administrators, but this KPI's separate summary gate did not apply that bypass. This mismatch could return `approvals: null` and display “Approval view unavailable” to an Administrator even though the Administrator could access the Approvals module.

The overview summary now includes approvals when `ctx.isAdmin === true`; all other roles still require the explicit `Approvals.view === true` permission. Approval aggregation remains scoped to the selected Project, and the existing final-status classification is unchanged. No permission grants, approval records, workflow/status rules, database schema, or data were modified.

Regression coverage verifies the Administrator bypass path, the explicit permission path for other roles, and inclusion of the summary in the Overview response. Source-level correction only; Apps Script deployment/runtime and live Google Sheets verification remain pending. No merge or deployment.


**Verification update:** Source commit `3683ed68a31d7df20bd1016a46b3982f8ee0a344`; regression test commit `a6fa4749aa1848fbd1265f33fff817cdb2a2b5b2`. Exact test-commit workflows passed: Composite Permission **17/17** (run `51018538671`), WP-SI01 Consolidated **332/332** (run `51018538637`), and Progress Log Lifecycle **22/22** (run `51018538571`). A later documentation-head Progress Log Lifecycle run `51018565277` also passed **22/22**. No skipped tests in these runs. A separate API Dispatcher Contract run triggered by the source commit failed four unrelated field-alignment assertions (tests F05, F42, B39 and B41); this is recorded as an unrelated suite failure requiring separate review, not as a pass. PR #109 remains Draft/open/unmerged; no deployment or merge. The fix is not yet present in the live Apps Script deployment.


## Procurement & Financial Monitoring form/schema alignment — 2026-12-23

WP-SI08 aligns the Procurement and Financial Monitoring UI with the approved schema-v8 contracts. Procurement forms now expose all 20 fields, including distinct required/ordered/delivered quantities, unit of measure, costs, delivery dates and three separate statuses. Total Order Cost is read-only and calculated from Ordered Quantity × Unit Cost. Financial forms expose the complete 16-field contract, including Forecast Cost, Payment Milestone, Payment Status and Transaction Date. The Committed Amount field now explains that it excludes Actual Spend; blank means unknown and zero means no outstanding commitments. The table distinguishes Forecast Variance (Budget − Forecast) from the existing Budget − Actual variance.

The Database Backup / Full Restore panel now describes the schema-v8 30-tab / 469-header baseline. Blank template creation remains disabled pending the complete 30-tab field/API audit. The existing schema-v6 to v7 action is explicitly scoped to ancillary Escalations/PMO_Snapshots migration and does not claim to apply schema-v8 Procurement/Financial headers.

Source and automated regression verification passed: WP-SI01 337/337, WP-SI02 196/196, WP-SI03 12/12, Database Schema 51/51, Database Import Preflight 25/25 and API Dispatcher 209/209. Browser visual, keyboard and mobile acceptance, Apps Script runtime and live Google Sheets integration remain deferred to final user-led acceptance. PR #109 remains Draft/open/unmerged; no merge or deployment.


## Procurement & Financial form layout refinement — 2026-12-23

- Reused the existing operational form standardizer for Tabs 14 and 15, matching the grouped two-column form treatment already used by the other operational forms. Existing form IDs, field IDs, submission handlers, modal trigger behavior, validation and API contracts are preserved.
- Procurement sections: Item & Supplier Details; Quantities & Order Value; Delivery & Fulfillment; Remarks & Supporting Information.
- Financial sections: Cost Item Details; Budget & Cost Position; Payment & Transaction Details; Remarks & Supporting Information.
- Converted only long-form Item / Line Item Description and Remarks fields to compact, two-row, vertically resizable textareas. Numeric values, dates, selectors, statuses and reference fields remain single-line controls. Textareas span the form width for comfortable entry.
- Presentation-only change. No backend, calculations, permissions, schema, database headers, records, imports, or live Google Sheets behavior changed. No merge or deployment.


**Focused verification:** Test commit `be2ea8940340e56632055f2b84a8abd81c2d2ebf` passed WP-SI01 Consolidated **338/338** (run `51116779176`), Database Schema **52/52** (run `51116778997`), and Progress Log Lifecycle **22/22** (run `51116779141`); all zero failures/skips. Associated PR workflows also passed: Progress Log Lifecycle (`51116787676`), Project Controls Registry Mutation Recovery (`51116787784`), Weekly Report Mutation Recovery (`51116787590`) and Weekly Report Contract (`51116787596`). The verification is source/test-level only; browser visual/keyboard/mobile acceptance and live Apps Script/Google Sheets checks remain deferred.


## WP-CR10 — Automated Schema Migration Executor Design (2026-12-23)

Source-only migration orchestration has been added as `SOURCE_CODE/DatabaseSchemaMigration.gs`. The runner accepts an injected adapter for lock acquisition/release, header reads, one-column header insertion and journaling. It reuses the WP-CR09 read-only planner, validates the exact five-tab / 14-field allowlist, checks each tab immediately before a write, verifies each complete ordered header array after insertion, and stops on any uncertain result without retry or automatic rollback.

No production Apps Script adapter, API endpoint or live execution path is included. The runner always returns `liveMutationAuthorized: false`. Fake-adapter regression coverage is in `tests/schema_migration_executor.test.js`; Database Schema Regression has been updated to run it. Exact-head CI and source review are pending. No live Sheets/Drive/Apps Script, backup, staging, deployment or merge operation was performed.

Detailed scope and exit gates: `DOCUMENTATION/WP-CR10_AUTOMATED_SCHEMA_MIGRATION_EXECUTOR_DESIGN.md`.


**WP-CR10 verification update:** Exact tested source/test head `681732a779d5bfb4d16229c33d3a63b3a635ebb3`. A dedicated regression also confirms no direct Apps Script/Drive service dependencies and that lock-release failure returns UNCERTAIN. Database Schema Regression passed **76/76** (run `51229358443`); Progress Log Lifecycle Governance Regression passed **22/22** (run `51229358426`). Both had zero failures and zero skips. The first CI attempt exposed a cross-realm array comparison in the fake fixture; this was corrected and the final run passed. Counts are separate and not additive. Source review confirms no production adapter/API call path and no direct Apps Script service dependency in the new runner. Live Sheets/Drive/Apps Script, staging, deployment and merge remain untouched.

## WP-CR11 — Backup Integrity & Staging Rehearsal Design (2026-12-23)

Source review established that the existing backup verifier is structural-only: it compares sheet count, names/order, used dimensions and headers, not every cell, formula or workbook feature. The backup-copy endpoint does not explicitly reconcile/delete a Drive copy if verification fails after creation. Full restore replaces application-owned data rows, blocks source/destination data formulas during preflight, writes values and preserves workbook-only tabs outside the schema import scope; it is not a targeted rollback mechanism.

Added pure snapshot comparison helpers in `SOURCE_CODE/DatabaseBackupIntegrity.gs` and fixture tests in `tests/database_backup_integrity.test.js`. The comparator checks typed static values, formula text, tab order/dimensions and optional supplied metadata; it has no Apps Script/Drive dependency and does not collect real snapshots. Database Schema Regression includes the new test. Exact-head CI verified: Database Schema Regression **86/86** (run `51230738796`) and Progress Log Lifecycle Governance Regression **22/22** (run `51230738798`), zero failures/skips. Exact tested source/test head `802d1e4170a8529fd3bbf711e6ac59df4668b14b`.

No live workbook read/write, Drive backup/copy, restore, staging, deployment or merge was performed. Detailed scope and limits: `DOCUMENTATION/WP-CR11_BACKUP_INTEGRITY_AND_STAGING_REHEARSAL_DESIGN.md`.
 
## WP-CR11 — backup snapshot exact-coverage hardening (2026-12-23)

The pure backup-integrity comparator now rejects values/formulas matrices with extra or missing rows/columns and rejects invalid dimensions. This prevents undeclared cells from being silently omitted from a successful backup comparison.

Exact tested source/test head: `88d7eaa917e9732207fac5b676708e5463f4c0bb`. Database Schema Regression **93/93** and Progress Log Lifecycle Governance **22/22** passed; all six exact-head checks succeeded.

No live backup, staging copy, restore, spreadsheet mutation, deployment or merge was performed. Backup/staging live evidence remains deferred and unauthorized.


## LIVE-F120 — Client sidebar labels remain visible; specificity and parent-section correction (2026-12-23)

**Owner-reported defect:** after LIVE-F119, a Client account still displayed the sidebar heading "Portfolio Level" and/or Portfolio Dashboard, Project Register, Users & Permissions, Team Workload, Procurement & Logistics, and Financial Monitoring labels. This is a navigation-rendering defect; hiding page content and blocking direct routes did not fully remove the labels from the sidebar.

**Root cause confirmed by source inspection:**
- The "Portfolio Level" heading lived in a wrapper without its own Client-role visibility rule. Hiding its three child buttons did not hide the heading.
- The sidebar stylesheet defines `#sidebar .proj-tab { display: flex; }`. Its selector specificity can override the ordinary Tailwind `.hidden` rule, so role-hidden project tabs could remain rendered.

**Source correction:**
- Added `id="portfolio-nav-section"` to the complete Portfolio Level sidebar group and hide that parent group for Client accounts in `applyRoleNavigation_()`.
- Added a higher-specificity rule `#sidebar .nav-btn.hidden, #sidebar .proj-tab.hidden { display: none !important; }` so role-hidden sidebar controls remain hidden despite sidebar display styling.
- Existing page-access checks and direct-route denials remain in place. No permission rows, backend authorization, schema, database, or project assignments were changed.

**Changed files and commits:**
- `SOURCE_CODE/index.html`: source commit `879cc3824c95efed6aefcf9a862be39905d8fd47`.
- `tests/wp_si07_frontend_api_alignment.test.js`: regression assertions commit `f76d641cae3957e8abe7f17fd43a95b66e2517a5`.
- The regression test now asserts the Portfolio group wrapper, Client role parent-group hiding, and CSS specificity override.

**Automated verification:**
- All 14 workflows triggered by source commit `879cc3824c95efed6aefcf9a862be39905d8fd47` completed successfully (run IDs include API Dispatcher `51308060019`, Composite Permission `51308059971`, Project Progress/Client Presentation Security `51308060045`, and the remaining 11 source regression workflows).
- The two workflows triggered by test commit `f76d641cae3957e8abe7f17fd43a95b66e2517a5` were still running/queued at documentation time: API Dispatcher Contract `51308100402` and Progress Log Lifecycle Governance `51308100435`. Do not describe test-commit CI as complete until both are rechecked.

**Live status and boundary:** this is a source/automated-regression correction only. It has not been pushed to the isolated TEST Apps Script project, deployed, merged, or verified in a live Client browser. After exact-head test CI passes, sync the latest branch source to the isolated TEST project through the established TEST-only workflow, then verify the actual Client sidebar. PR #109 remains open/draft/unmerged; do not touch production or Google Sheets data.


## LIVE-F125 — Gantt Weighted Progress visibility for view-only roles (2026-12-23)

**Owner-reported defect:** Weighted Progress initially appeared in Gantt Chart, then disappeared after loading for both Client and Project Team Member accounts. The same behavior could affect other non-privileged/view-only roles.

**Root cause confirmed:** `apiGetGanttAndBaselines()` returns `canManageControls` based on the privileged-role allowlist. The Gantt loader used that flag to hide the entire Weighted Progress card, conflating the ability to view progress analysis with permission to mutate the approved weighting configuration. The API separately returns `canApprove`, and the server-side baseline/recalculation mutation endpoints independently require `WBS_Schedule.approve`.

**Source correction:** The Weighted Progress card now remains visible to users who can access Gantt Chart. The current approved weighting method remains populated and the selector/recalculation action are disabled for users without approval permission, with a clear read-only explanation. The Capture Baseline action is shown only when `canApprove` is true. Existing backend authorization checks remain unchanged; no role grants, schema, database records, or calculations were changed.

**Regression coverage:** Added F118 to assert that the loader does not hide the Weighted Progress card based on `canManageControls`, uses `canApprove` to gate the selector/recalculation action, and gates baseline capture independently. Live role acceptance must cover Client, Project Team Member, Management/other configured view-only roles, and privileged roles.

**Verification boundary:** Source and regression test committed to the existing modernization branch. Automated tests/CI are pending. No TEST Apps Script push, deployment, merge, schema change, or live Google Sheets operation was performed. Browser, keyboard/focus, responsive-device and Apps Script runtime acceptance remain deferred to final user-led validation.


**Regression alignment update:** The first source/test CI runs exposed two pre-existing assertions that encoded the old behavior (the API alignment test expected the loader to consume `canManageControls`, and the WBS leaf regression expected the entire weighting card to be hidden for non-privileged roles). Those assertions have been updated to require `canApprove`-based mutation gating and persistent card visibility. The test updates are committed; rerun the affected workflows and record their final exact-head results before marking automated verification complete.


**Automated verification update — 2026-12-23:** The corrected source/test state passed the relevant regression workflows:
- API Dispatcher Contract Regression — run `51348908550` — success (head `9f6a60a67f3ca4a1cc5aa4cd0be4fb6dff04152f`).
- WBS Consumer Parity Regression — run `51348924704` — success (head `ff23957d0e2478b85f97b839d74a01100ffb2eab`).
- WBS Leaf Regression — run `51348924405` — success (same test head).
- WP-SI01 Consolidated Source Regression — run `51348924395` — success (same test head).
- Progress Log Lifecycle Governance Regression — run `51348924361` — success (same test head).

The API dispatcher run includes `tests/wp_si07_frontend_api_alignment.test.js` with F118. The WBS Leaf run includes the corrected card-visibility permission assertions. Subsequent documentation-only commits do not change source or tests. PR #109 remains Draft/open/unmerged on the existing modernization branch. No TEST push, deployment, merge, schema change, or live Sheets operation was performed. Live browser/keyboard/mobile and Apps Script acceptance remain pending.


## LIVE-F126 — Project Progress WBS update form remains inline for view-only roles (2026-12-23)

**Owner clarification:** View-only roles must not receive an “Update WBS Progress” toolbar button. The existing permission distinction is retained.

**Root cause confirmed:** Project Progress initialized the p8-progress-form modal only when at least one directly editable Module, Activity or Task existed. When a view-only role had zero eligible targets, the modal initializer was skipped; because the form panel was originally rendered inline in the page, its empty selector and “no WBS items” message remained permanently visible.

**Source correction:** The shared enableProjectFormModal_() helper now accepts an optional showTrigger argument (default true to preserve existing callers). It always removes any stale trigger for that form, then creates a new trigger only when showTrigger is true and the existing role/tab conditions permit it. Project Progress now always initializes and relocates the WBS progress panel into its modal container, passing editableProgressTargets > 0 as the trigger condition. Thus view-only users have no Update WBS Progress button and no stray inline panel; eligible roles retain the existing button and modal. No server-side authorization, permission grants, progress calculations, API contracts, schema, or data were changed.

**Regression coverage:** Added LIVE-F126 to tests/wp_si07_frontend_api_alignment.test.js, asserting unconditional modal initialization, conditional trigger creation, and removal of stale triggers. Exact-head CI is pending.

**Changed files:** SOURCE_CODE/index.html; tests/wp_si07_frontend_api_alignment.test.js; this tracking entry.

**Verification boundary:** Source/test change only. No TEST Apps Script push, deployment, merge, production operation, live Google Sheets access, or data/schema change. After CI passes, live role/browser acceptance remains deferred to the established final user-led testing stage. PR #109 remains Draft/open/unmerged on the existing modernization branch.


**LIVE-F126 clarification and regression-test correction (2026-12-23):** The view-only presentation now explicitly follows the established tab pattern: when `st.permissions.progressCreate || st.permissions.progressEdit` is false, the editor markup is not rendered; a neutral notice states, “View-only mode: your role does not have create/edit permissions for WBS Progress.” No Update WBS Progress trigger is created. For users with progress-write permission, the editor remains available and the trigger still depends on eligible direct-edit targets. The first API Dispatcher run exposed a JavaScript regular-expression syntax error in the newly added test (not an application-source failure); the assertion was rewritten using literal source checks. A corrected exact-head CI run is pending.


**LIVE-F126 verification update (2026-12-23):** Corrected exact-head CI passed. API Dispatcher Contract Regression run `51352107338` (run #652) — success; Progress Log Lifecycle Governance Regression run `51352107444` (run #3926) — success. The source and regression-test commits are on the existing modernization branch. Live browser/role acceptance remains pending and is not claimed as completed.


## PRM-134–155 — Project Team Member permission alignment (2026-12-23)

**Owner-provided rule:** PRM-134 through PRM-155 are the authoritative module-level permission rows for Project Team Member. The seven flags are Can_View, Can_Create, Can_Edit, Can_Delete, Can_Approve, Can_Import, and Can_Export. Field Engineer remains included under this role; no separate role or permission set is introduced.

**Findings and root causes:**
- The server-side role ceiling in Security.gs classified Deliverables as view-only. Even when the Role_Permissions row granted create/edit/export, getEffectiveRolePermissions_() capped those grants at the role ceiling. This explains why the Deliverables create/edit actions were unavailable.
- The WBS toolbar modal initializer could create Add buttons before the project permission response was received. Its generic role check did not distinguish Module/Activity structure creation from Task creation, so Add Module and Add Activity could appear despite WBS_Structure being denied.
- apiGetProjectWbsAndSchedule() projected Task create/edit capabilities from WBS_Schedule, while the Task save API enforces the Task permission. This caused the frontend capability contract to disagree with the authoritative save permission.

**Owner-aligned behavior:**
- Add Module and Add Activity require WBS_Structure.create; these remain unavailable to this role.
- Add Task requires Task.create; PRM-153 grants it, so the Task action remains available. Task editing continues to follow Task.edit and existing record ownership restrictions.
- Deliverables create and edit are enabled by PRM-139. The create trigger follows Deliverables.create; row Edit actions follow Deliverables.edit. Backend save authorization and project/record ownership checks remain authoritative.
- The Project Team Member role ceiling now matches the supplied matrix, including its view-only and denied modules; no Role_Permissions database rows were modified.

**Source/test changes:**
- SOURCE_CODE/Security.gs: align the Project Team Member effective permission ceiling with PRM-134–155, including Deliverables create/edit/export.
- SOURCE_CODE/Code.gs: return WBS structure create/edit capabilities from WBS_Structure and Task create/edit capabilities from Task.
- SOURCE_CODE/index.html: defer WBS toolbar triggers until the server permission response is available and synchronize triggers using the specific form's create permission. Deliverables Add is gated by create permission; record Edit remains gated by edit permission.
- tests/wp_si07_frontend_api_alignment.test.js: add regression coverage for the role ceiling, WBS structure versus Task action visibility, Deliverables create/edit actions, and the updated shared modal-trigger behavior.

**Commits:** Security policy a11b1096af203f2292bc6907fe08f8bdf3995b30; API capability projection e5f5d9b41fc0a65243b54d7f70da6641d859d9b2; frontend permission gating 89b9e111fc0d12c72f9cd0bd051a1566bbb50a6b; regression coverage e9dfad87f1c99069e73918079a856b4c11fbad58 and 59779dd1c041dcab8bc4897dc5afa8a25c6165d4.

**Verification boundary:** Source and regression tests committed to the existing modernization branch only. Exact-head CI has not yet been confirmed. No TEST Apps Script push, deployment, merge, production operation, live Google Sheets access, permission-row mutation, or schema change was performed. Live role/browser acceptance remains deferred to final user-led validation.


**Exact-head regression update — 2026-12-23:** The first API Dispatcher attempt on test commit 59779dd1c041dcab8bc4897dc5afa8a25c6165d4 failed one legacy Client WBS assertion that still expected the old inline trigger condition; all three newly added permission tests passed in that run. The assertion was updated to verify the shared permission-aware trigger synchronizer. On corrected exact head 5c0d1f455ce9af3b4d4dabb90f8a1ac456b3ae73, API Dispatcher Contract Regression run 51360545825 passed **254/254** (0 failures, 0 skips), and Progress Log Lifecycle Governance Regression run 51360546168 succeeded. The earlier failure was test expectation drift, not a newly exposed application-source failure. These are automated Node/source regressions only; live Apps Script and role/browser acceptance remain pending.


## Permission/action visibility follow-up — Project Team Member Task creation and cross-tab toolbar scope (2026-12-23)

The owner clarified that Project Team Members do not need Task creation. The effective role ceiling now denies `Task.create` while retaining the existing Task edit permission/ownership rule; the configured permission row is not changed by this source-only correction. The WBS/Schedule API's existing effective-permission projection therefore returns `canCreateActivities: false`, suppressing Add Task. Shared toolbar trigger metadata now records its registering project tab, and the synchronizer rejects triggers whose tab does not match the active tab. This prevents stale Add actions from carrying across module navigation. Regression tests cover the effective Task create denial, hidden Add Task capability, and tab-scoped trigger synchronization. Exact-head CI and live browser retest are pending. Deliverables create/edit visibility remains open pending a separate live retest. No live Apps Script push, deployment, merge, production action, or Google Sheets mutation occurred.


## Gantt Chart — stale view-only visibility assertion reconciled (2026-12-23)

The earlier owner-confirmed LIVE-F125 rule is authoritative: users with Gantt view access see Baseline Comparison only; Weighted Progress is a management/approval panel and stays hidden unless the server confirms `canApprove`. The source already implements this by rendering the Weighted Progress card hidden in the initial skeleton and revealing it only when `canApprove` is true. The stale WBS Leaf regression assertion incorrectly required that card not to be hidden and contradicted the approved rule. Updated the regression to assert the hidden initial state and permission-driven visibility while retaining the independent Baseline Comparison visibility and baseline-capture permission checks. No Gantt application source, permission, calculation, API, schema or data change was made. Automated exact-head regression is required before closure; browser/live role acceptance remains deferred to WP-PERF06.


### Gantt visibility regression reconciliation — exact-head CI (2026-12-23)

The stale WBS Leaf assertion was updated to match the already owner-approved LIVE-F125 behavior: view-only roles see Baseline Comparison only; Weighted Progress is hidden unless `canApprove` is true. No Gantt application source change was required. Exact test commit `eb3bea4118ed588c570de641538348831ee274ff`: WBS Leaf `51375002860`, WBS Consumer Parity `51375002876`, and WP-SI01 Consolidated `51375002855` all passed. Progress Log Lifecycle Governance `51375002908` also passed. Browser/device role acceptance remains reserved for WP-PERF06.


## 2026-12-24 — Scoped Project Overview/Gantt export action cleanup

Removed only the shared `Export Report` control from Project Overview and Gantt Chart. Suppression applies regardless of role permission; the shared handler also rejects direct calls from those tabs. The Gantt-specific print/export branch was removed without changing Gantt rendering, schedule data, baseline comparison or other Gantt functionality. Project Overview's separate `Build Overview Report` control and dedicated report-builder path are retained. Shared report export remains available on all other tabs under existing module permissions.

Client Deck is explicitly retained per the owner's revised decision. Its launcher, role visibility, frontend modal, backend generation APIs, `Presentation.html`, public routes, security/permission logic, module registration, optional database schema and stored records were not changed. Added F72A/F72B source regression assertions; CI execution is pending. Source/test only; live browser/runtime acceptance, deployment and merge are not performed.


**Exact-head CI:** The first API Dispatcher run identified one stale existing assertion that expected the previous visibility expression (260/261; both new tests passed). The assertion was aligned with the new tab-specific suppression rule. Corrected head `e75086ae9e2cf759ee08ff612098cb431a436139`: API Dispatcher #691 passed 261/261; Progress Log Lifecycle Governance #4060 passed 28/28. No skipped or failed tests. Browser/device role acceptance remains deferred.


**Final scoped cleanup:** Removed the obsolete Gantt export-permission mapping as well as the Gantt print/export branch. The Project Overview mapping remains because the separate Build Overview Report still uses the Projects export permission. Exact-head API Dispatcher #693 passed 261/261 and Progress Log Lifecycle #4066 passed 28/28, with zero failures/skips, on test head `82062b4fa6a0dbba43f29120810a44030093f776`.
