## Restore read-back verification implementation checkpoint (2026-12-23)

**Source commits:** `ced11c59a60e69c9de813dd007a221fe72ed21ad`, `259c4605e170946dbd341791e918b888a7bcfb51`.

- Restore now performs a destination read-back pass after the sequential writes and before reporting completion.
- For every restored schema application tab, it compares canonical header values, actual data-row count, and the complete destination cell-value matrix against the source rows captured during preflight.
- The restore journal and lifecycle history now include read-back verified tab and row totals.
- The API success result includes `destinationReadBackVerified:true` and per-tab verification evidence. The UI accepts a restore as successful only when this evidence covers every imported tab.
- A mismatch throws while the restore is in its post-mutation stage; the existing failure path therefore records an uncertain outcome and directs manual reconciliation. No automatic retry or rollback is introduced.
- This is source-level implementation only; no live restore was executed. CI for the exact latest source commit is pending/under observation at the time this checkpoint was authored.
- Other lifecycle scope remains unchanged: audit reuses Cutover; schema upgrade remains separate migration governance; Start Fresh and Repair remain disabled pending final live acceptance.

**Next:** inspect exact-head regression results; finish lifecycle-history coverage for blocked/unchanged repair and audit evidence where supported; inspect and reconcile duplicate Audit_ID data anomaly from the uploaded workbook; keep all live operations gated.

## PMO Tools database-management alignment implementation checkpoint (2026-12-23)

**Source commit:** `69412e0b201830b980b056088374d916818fc806`  
**Test correction commit:** `923f82996f6641d70c8382d9c149cf38bdd6e8c5`

- Replaced the schema repair planner's 14-header allowlist dependency with a manifest-wide comparison against every schema-defined tab and every canonical header.
- Repair now plans safe insertion of any missing expected header when existing headers are nonblank, unique, known, and in canonical relative order. It reports missing optional tabs without creating them.
- It blocks ambiguous header layouts (blank, duplicate, unexpected, or out-of-order headers), missing security-critical tabs, and empty security-critical tabs for controlled recovery.
- Missing required non-security tabs and genuinely empty non-security tabs remain eligible for controlled creation/initialization.
- Header operations use the generic `INSERT_SCHEMA_HEADER` type; source UI wording now describes complete-manifest repair, not the former 14-header limit.
- Added regression coverage for missing headers outside the historical 14-field group and for unsafe header layouts.
- The old tests that asserted the 14-header restriction were updated to assert the new comprehensive policy.
- Database Schema Regression: **106/106 passed** on run `51254921106`.
- WP-SI01 Consolidated Source Regression: passed on run `51254921023`.
- Progress Log Lifecycle Governance: passed on run `51254921049`.
- This is source/mock CI evidence only. Repair remains hard-gated and UI-disabled pending final Apps Script runtime and live-database acceptance.
- The separate schema-upgrade/migration governance remains distinct from the six PMO Tools database-management responsibilities. Audit reuses Cutover; backup, restore, Start Fresh, and operation history retain their independent safeguards.
- No live Sheets/Drive changes, backup, restore, reset, migration, deployment, merge, or paid service was performed.

**Next:** finish full six-function interface/backend reconciliation, especially unified operation-history coverage and independent restore destination read-back verification; then run all exact-head regression workflows. Keep destructive operations gated.

## PMO Tools — Approved Database Management Scope (2026-12-23)

**This six-function scope is the owner-approved boundary for the PMO Tools database-management interface.** It supersedes ad hoc collections of backup, template, migration, and reset controls. The functions are:

1. **Audit Database** — use the existing Cutover/database audit capability as the authoritative, comprehensive read-only audit of every schema-defined application tab and all expected headers. Check tab existence and required/optional status, exact header names and order, blank/duplicate/unexpected headers, and supported structural discrepancies. Do not create a second competing audit engine.
2. **Repair Database** — consume the audit findings and correct all safe, unambiguous structural defects across the complete approved schema, including missing required tabs and missing headers in canonical positions. Preserve existing records and values. Do not limit repairs to the former 14-header allowlist. Ambiguous mappings, destructive changes, unknown columns, and missing security-critical structures must be blocked for controlled recovery rather than guessed or silently discarded.
3. **Back Up Current Database** — create a complete native workbook backup and report its identity and verification level. Structural verification alone must not be described as full content/workbook integrity verification.
4. **Restore Previous Database** — provide a controlled restore from a selected, verified backup, with preflight, authorization, locking, journaling, per-table progress, explicit uncertain-state handling, and post-operation verification. Never imply multi-tab writes are atomic or blindly retry an uncertain restore.
5. **Start Fresh Database** — provide a separately gated, deliberate reset. Preserve the security/login foundation and its required headers/data (Users, Auth_Credentials, Auth_Sessions history with active sessions revoked, and the approved retained login-audit evidence); rebuild Role_Permissions from the approved role/module baseline; clear only classified operational data; block unknown or unclassified tabs. Require verified backup, preflight, journal, postcondition checks, and explicit final acceptance before enabling.
6. **Database Integrity Verification and Operation History** — provide read-only integrity verification and a unified, Administrator-only history of database-management actions, including operation, timestamp, actor where available, outcome, backup/recovery reference, and unresolved/uncertain status. Record audit, repair, backup, restore, and Start Fresh outcomes. Report data-integrity anomalies for review; do not silently delete or rewrite business/audit records.

### Scope exclusions and separation of concerns
- **Database Schema Upgrade is not a seventh ordinary PMO Tools lifecycle button.** Schema-version changes, migrations, backfills, and physical schema evolution remain under the separate controlled schema-upgrade/migration governance, with evidence, impact assessment, backup/recovery design, and explicit approval.
- Blank-template download/generation is not part of this six-function database-management scope.
- Generic import/export is not a substitute for full backup or restore. Any separately authorized import/export capability retains its own permission, scope, and recovery controls.
- The Cutover audit is reused as the authoritative audit source; PMO Tools must not maintain a narrower or conflicting tab/header list.
- Schema repair addresses structural defects. Duplicate IDs, broken foreign keys, and other row-level data-integrity findings are diagnostics requiring separate reconciliation; they are not permission to delete or mutate records automatically.
- Roles and Import_Export_History remain separately classified workbook-only tabs under the existing workbook policy; they must not be mistaken for additional schema-defined application tabs.
- All operations remain subject to Administrator authorization, explicit confirmations where destructive, backup/recovery safeguards, lifecycle journaling, and the user's reserved final Apps Script/runtime/live-database acceptance. Documentation and source/mock tests do not authorize live Sheets/Drive changes, deployment, merge, or paid services.

### Required interface and acceptance alignment
The Database Management panel should present these six responsibilities as the coherent lifecycle. Audit results feed Repair; Backup is the recovery prerequisite for authorized Repair/Restore/Start Fresh; Restore and Start Fresh remain distinct operations; Integrity Verification and Operation History provide evidence across the lifecycle. Remove or relocate confusing duplicate controls that imply blank templates or schema upgrades are routine database-management actions. Do not expose an operation as ready merely because its UI control exists: its backend, authorization, verification, history, and acceptance gates must all agree.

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

## WP-CR11 — user-approved database lifecycle target (2026-12-23)

**Target design:** PMO Tools should expose six clear responsibilities, with Cutover remaining the read-only audit/evidence authority and Database Management handling controlled lifecycle actions.

1. **Audit database completeness** — use the existing Cutover audit to identify missing application tabs, missing/incorrect ordered headers and schema-v8 deviations. Audit remains read-only.
2. **Repair database structure** — a separate controlled repair action may create missing tabs and apply only an approved, deterministic schema-v8 repair plan. It must preserve existing rows, reject duplicate/blank/unexpected/out-of-order headers and require a verified pre-repair backup. No blind append and no automatic broad security migration.
3. **Back up current database** — create a recoverable copy and report the exact verification level. Current production verification is structural (tab order/names, used dimensions and headers), not full cell/formula/workbook-feature equality.
4. **Restore previous database** — restore from a selected, validated prior backup using preflight, backup, lock, journal, per-table audit and explicit uncertain-outcome handling. The current restore is sequential and does not perform a full destination read-back comparison.
5. **Start fresh database** — clear operational/project data while preserving the agreed security/login identity records and all canonical tab/header structures; repopulate Role_Permissions from the current approved role-policy baseline. Before implementation, define the exact preserved login/security rows, treatment of active sessions, Authentication audit records, System_Settings and workbook-only tabs. Do not equate “preserve existing Role_Permissions” with “repopulate the approved baseline.” Require backup, explicit two-step confirmation, journal, audit and no-blind-retry recovery.
6. **Database integrity verification and operation history** — verify the schema and required security baseline after each operation; make lifecycle outcomes discoverable from the existing audit/journal mechanisms. Do not add a new schema tab without separate schema approval.

**Current source findings:** the transfer modal still exposes a schema-v6/v7 legacy migration control and a disabled blank-template control (neither is part of the six requested lifecycle actions); Start Fresh currently clears 19 required operational tabs and four optional tabs, but preserves existing Role_Permissions, System_Settings, all Audit_Logs, PMO_Digest_Dispatches and workbook-only Roles/Import_Export_History. It does not call the default permission seeder. This does not yet match the owner's stated reset intent. The blank-template backend is deliberately gated by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`; do not enable it as part of this work.

**Implementation status:** target design recorded; front-end/backend consolidation and reset-preservation policy still require source changes and focused regression coverage. No live spreadsheet, Drive, deployment or merge operation is authorized or performed by this design record.
# WP-CR11 — Backup Integrity & Staging Rehearsal Design

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Source-only integrity comparator and regression tests implemented and CI-verified  
**Related work:** WP-CR08, WP-CR09, WP-CR10

## 1. Objective

Establish the actual assurance boundary of the existing Database Backup / Full Restore / Export code and add a pure, testable comparison contract for a future authorized backup/staging rehearsal. This package does not create a Drive backup, access a spreadsheet, run a restore, or authorize a production migration.

## 2. Source review findings

### 2.1 Full database backup

`apiCreateDatabaseBackupCopy()` performs an Administrator-gated operation under a ScriptLock, copies the configured spreadsheet through Drive, reopens the copy using its ID, and invokes `verifyDatabaseBackupCopy_()`. The current verifier checks:

- Total sheet count.
- Sheet names and order.
- Used row and column dimensions.
- Header row equality for non-empty sheets.

It returns a structural verification manifest with tab names and dimensions. It does **not** compare every cell value, formula, formatting rule, data validation, protection, named range, filter, frozen pane, hidden state, row/column sizing, chart, drawing, or other workbook-level setting. Therefore `verified: true` currently means structural verification only; it is not proof of full content or workbook-feature integrity.

If structural verification throws after Drive creates the copy, the current backup endpoint has no explicit cleanup/reconciliation path for the newly created copy. A future live rehearsal must record the copy ID as soon as it is created and reconcile the outcome; do not blindly retry and create duplicates.

### 2.2 Full restore

`apiPreviewDatabaseRestoreFromGoogleSheet()` runs the read-only import preflight. `apiRestoreDatabaseFromGoogleSheet()` then:

1. Acquires the script lock and repeats preflight.
2. Creates a pre-restore full-spreadsheet copy and verifies it using the same structural-only backup verifier.
3. Writes an independent restore journal and audit events.
4. Iterates through all schema-defined application tabs, clearing existing destination data rows and writing the imported values; it may also create a missing tab or add an explicitly supported legacy column.
5. Preserves workbook-only tabs outside the schema-defined import scope, including `Roles` and `Import_Export_History`.

Restore is a high-impact full application-data replacement, not a targeted rollback for the 14-header migration. It does not constitute a workbook-level restoration rehearsal. The current import preflight explicitly blocks source formulas (`SOURCE_FORMULAS_NOT_SUPPORTED`) and destination data-area formulas (`DESTINATION_FORMULAS_WOULD_BE_CLEARED`); the restore transfers values, not formulas. No post-write full content comparison is performed before the endpoint reports completion.

### 2.3 Export

The source contains a scoped CSV export endpoint (`apiExportScopedDatasetCsv`) and the full-workbook backup-copy endpoint. CSV export is a scoped dataset export, not a substitute for a full workbook backup. The term Export in the UI must not be interpreted as proof that all workbook metadata, formulas, permissions or workbook-only tabs are represented in a CSV.

## 3. New pure integrity comparison contract

Added `SOURCE_CODE/DatabaseBackupIntegrity.gs` with no Apps Script or Drive service dependency.

`comparePMSDatabaseBackupSnapshots_(sourceSnapshot, backupSnapshot)` accepts already-captured snapshots from a future adapter and compares:

- Tab count, order and names.
- Used dimensions.
- Every cell in each used range.
- Formula cells by exact formula text (not calculated result).
- Non-formula cells by typed value, preserving distinctions between strings, numbers, booleans, nulls, undefined and dates.
- Optional supplied workbook metadata inventories, using key-order-independent serialization.

The report returns mismatch coordinates and categories only; it does not echo cell values. Incomplete snapshot arrays fail closed. `comparePMSDatabaseBackupMetadata_()` requires both inventories and never claims metadata verification when one is absent.

**Important limitations:** This is a deterministic comparator, not a snapshot collector, cryptographic checksum, Google Sheets adapter or proof that a copy can be restored. Formula results are intentionally not compared because volatile formulas may recalculate; formulas themselves are compared. A real adapter must capture values and formulas for all used cells consistently and separately inventory supported workbook features. Metadata coverage is only as complete as the inventory adapter. Permission/accessibility and Drive ownership/sharing need separate checks.

## 4. Required future staging evidence

Before any live migration approval, a separate authorized staging work package must:

1. Capture a read-only pre-copy inventory: file ID, tab order, all used dimensions, row counts, ordered headers, values, formulas, and supported workbook metadata.
2. Create a full workbook copy and record its ID immediately, including uncertain/failed outcomes.
3. Reopen the copy and capture the same inventory.
4. Run the pure comparator and require `MATCHED`, zero mismatches and no missing inventory categories.
5. Verify the copy can be opened by the designated recovery operator and that its Drive location/access are appropriate; do not broaden sharing automatically.
6. Create a separate disposable staging copy of the verified backup. Never rehearse against the live workbook or the sole recovery backup.
7. Apply only the exact 14 approved header insertions to the staging copy, then re-capture and compare all pre-existing cells, formulas, row counts, dimensions, unrelated tabs and metadata. Expected changes must be limited to the 14 new header cells and the corresponding affected-tab column dimensions.
8. Run schema diagnostics and safe consumer tests against staging. Do not use the broad `runPMSecurityMigration_()` routine.
9. Preserve a signed-off evidence record and reconcile/delete the disposable staging copy only under an explicitly approved retention policy.

## 5. Scope boundaries

**Included:** Source inspection; pure snapshot comparator; fixture tests; documentation of backup/restore assurance and staging requirements.

**Excluded:** Live workbook reads/writes; Drive copy creation/deletion; real snapshot collection; production adapter; full restore; CSV export execution; schema changes; backfill; triggers, emails, deployment, merge or paid services.

## 6. Regression coverage

New files: `SOURCE_CODE/DatabaseBackupIntegrity.gs` and `tests/database_backup_integrity.test.js`. The Database Schema Regression workflow runs the new suite.

Tests cover matching typed values, changed cell values, formula text and volatile formula results, tab order, dimensions, metadata comparison, incomplete snapshots, no sensitive cell-value echo, and absence of direct Apps Script/Drive service dependencies. The first CI attempt exposed malformed source formatting and two incomplete fixture expectations; these were corrected, and the final exact-head run passed.

## 7. Exit criteria

- [x] Existing backup-copy verifier and restore/import path inspected at source level.
- [x] Structural-only assurance boundary documented.
- [x] Restore impact, formula restrictions, values-only transfer and workbook-only tab treatment documented.
- [x] Pure typed-cell/formula/metadata comparison helper added.
- [x] In-memory regression suite added and workflow wired.
- [x] Exact-head CI passes with zero failures/skips: Database Schema Regression **86/86** (run `51230738796`) and Progress Log Lifecycle Governance Regression **22/22** (run `51230738798`).
- [x] Source review and test evidence recorded. Exact tested source/test head: `802d1e4170a8529fd3bbf711e6ac59df4668b14b`.
- [ ] Real Drive backup and disposable Google Sheets staging rehearsal remain deferred to an explicitly authorized later package.
- [ ] User approval, live migration and post-migration acceptance remain outstanding.

## 8. Current disposition

**SOURCE-ONLY BACKUP INTEGRITY DESIGN IMPLEMENTED AND CI-VERIFIED — NO LIVE BACKUP OR STAGING PERFORMED.** Exact tested source/test head: `802d1e4170a8529fd3bbf711e6ac59df4668b14b`. The existing backup verifier must continue to be described as structural-only until an authorized real workbook rehearsal demonstrates broader integrity.
 
## 9. Exact snapshot-shape hardening follow-up — 2026-12-23

A follow-up source review found that the original comparator accepted value/formula matrices larger than the declared used dimensions because it checked minimum rather than exact row/column coverage. That could leave undeclared cells outside the comparison while still allowing a match.

Correction in `SOURCE_CODE/DatabaseBackupIntegrity.gs`:
- Every values/formulas matrix must now contain exactly `lastRow` rows.
- Every row must contain exactly `lastColumn` columns.
- Dimensions must be non-negative safe integers.
- Oversized, undersized or invalid matrices produce `SNAPSHOT_SHAPE` mismatch and cannot return `MATCHED`.

Regression additions in `tests/database_backup_integrity.test.js` cover extra rows, extra columns and non-integer dimensions.

Exact tested source/test head: `88d7eaa917e9732207fac5b676708e5463f4c0bb`.
- Database Schema Regression: **93/93 passed**, 0 failed, 0 skipped (run `51242268633`).
- Progress Log Lifecycle Governance Regression: **22/22 passed**, 0 failed, 0 skipped (run `51242268641`).
- All six exact-head check runs completed successfully, including the four PR regression checks.

This is still a pure comparator hardening change. No snapshot collector, Drive backup, Google Sheets read/write, staging copy, restore, migration, deployment or merge was performed. Metadata completeness and real recovery access remain unverified until a separately authorized rehearsal.

**Disposition:** exact matrix coverage regression closed at source/CI level; WP-CR11 live backup/staging evidence remains pending.


## Backup-copy verification failure reconciliation hardening — 2026-12-23

Source review found that `apiCreateDatabaseBackupCopy()` could create a Drive copy and then throw if structural verification failed, leaving the UI without the created copy ID/URL. The generic failure message correctly warned against retrying, but did not provide a direct artifact reference for reconciliation.

Correction:
- The API now catches structural verification failure after copy creation and returns an explicit `success:false`, `backupCreated:true`, `verificationStatus:'FAILED'` result with the copy ID, name and URL.
- It attempts a `DATABASE_BACKUP_VERIFICATION_FAILED` audit event containing the backup ID and failure reason; audit failure is returned as a separate warning and does not conceal the existing copy.
- The UI displays the copy reference, backup ID, failure reason and audit warning, and explicitly instructs the Administrator not to retry until the copy is inspected.
- Added regression coverage for the failure response, retained artifact reference, audit event, lock release and UI reconciliation message.

Exact tested source/test HEAD: `3802080b0508b09fba53ba86e3ee3ccb8708e455`.
Exact-head GitHub Actions all succeeded (zero failed): Database Schema Regression **run 51243319089**; Progress Log Lifecycle Governance **runs 51243319036 and 51243323010**; Weekly Report Mutation Recovery **run 51243323155**; Project Controls Registry Mutation Recovery **run 51243323038**; Weekly Report Contract **run 51243323003**. Suite counts are not summed because suites may overlap.

This is source/mock verification only. No Drive copy, live spreadsheet access, restore, staging, deployment or merge was performed. The existing backup verifier remains structural-only; this correction improves failed-copy discoverability and auditability but does not prove full workbook integrity or restorability. WP-CR11 live backup/recovery and staging evidence remains pending.


## 10. Full Restore and CSV Export contract review — 2026-12-23

### Full Restore source/UI reconciliation

Reviewed apiPreviewDatabaseRestoreFromGoogleSheet(), apiRestoreDatabaseFromGoogleSheet(), the authentication dispatcher allowlist, and the PMO Tools UI caller.

- Restore remains Administrator-only and uses a read-only preflight before confirmation.
- The restore endpoint acquires the ScriptLock, repeats preflight, creates/reopens a pre-restore Drive copy, and runs the existing structural verifier before destination table writes.
- An independent Script Properties journal is started before the first destination mutation. Per-table start/completion events and Audit_Logs entries surround the sequential replacement process.
- The import scope is the schema-defined application tabs. Workbook-only Roles, Import_Export_History, and unrelated destination tabs are excluded/preserved.
- Formula-bearing source data and destination data-area formulas are blocked by preflight. Restore transfers values, not formulas or workbook presentation settings.
- A failure after any destination mutation is returned as uncertain, identifies completed/attempted tables and the backup, and instructs the operator not to retry. No automatic rollback is attempted.
- The operation does not perform a full post-write read-back comparison. The UI previously described a successful sequence as “Full restore complete”; this was narrowed to “Restore write sequence completed” and explicitly says destination data has not been independently read-back verified.
- The restore endpoint is present in PMS_API_ALLOWLIST_; the UI dispatcher call is therefore aligned with the authenticated API surface.

### CSV Export source/UI reconciliation

- apiExportScopedDatasetCsv() supports exactly four datasets: portfolio summary, Team Workload, Procurement and Financials. This is a scoped CSV export, not a full-workbook export.
- Project-scoped exports enforce module export permissions and Project assignment. Portfolio output is filtered to globally visible or assigned Projects and checks both Projects export and WBS/Schedule view rights.
- CSV serialization escapes delimiters/quotes/newlines and prefixes formula-like untrusted text (including leading whitespace/control characters before =, +, - or @) to reduce spreadsheet formula injection risk. The UI downloads only a successful response containing CSV text.
- A concrete UI/backend mismatch was found: the Portfolio Summary button is available without a selected Project, but the backend passed an empty Project_ID to the WBS/Schedule permission helper, which requires a Project_ID. The backend now validates the WBS/Schedule view grant directly for the unselected portfolio case; when a Project is selected, the project-scoped permission/assignment check remains in place. Users without WBS/Schedule view permission remain denied.
- Backup success UI wording now says “structurally verified” to avoid implying cell-by-cell or workbook-feature verification.

### Exact-head source/mock regression evidence

Final branch head: 168e618990fd20e43f618364aed5dcf12755cfcf.

- Database Schema Regression: **97/97 passed**, 0 failed, 0 skipped (run 51244517852).
- WP-SI01 Consolidated Source Regression: **352/352 passed**, 0 failed, 0 skipped (run 51244517825).
- Progress Log Lifecycle Governance: **22/22 passed**, 0 failed, 0 skipped (run 51244517907).
- Weekly Report Mutation Recovery: **12/12 passed**, 0 failed, 0 skipped (run 51244528453).
- Project Controls Registry Mutation Recovery: **11/11 passed**, 0 failed, 0 skipped (run 51244528305).
- Weekly Report Contract: **21/21 passed**, 0 failed, 0 skipped (run 51244528243).

Counts are from separate suites and are not additive. All six distinct workflows completed successfully on the exact final head.

**Disposition:** Backup, Restore and CSV Export source/UI contract review and focused regression coverage are complete at source/mock level. The full backup verifier remains structural-only; the restore remains sequential and has no post-write full-content verification. Real Drive copy integrity, actual restore/recovery, CSV download in the browser, Apps Script runtime and live Google Sheets acceptance remain pending and are not authorized by this source work. No live Drive/Sheets operation, deployment or merge was performed.
