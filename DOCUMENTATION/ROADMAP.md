## Restore read-back verification implementation checkpoint (2026-12-23)

## Read-only record-identifier integrity verification checkpoint (2026-12-23)

- Added `apiVerifyDatabaseIntegrity` with an explicit schema-v8 identifier-column map for all 30 schema-defined application tabs. It checks nonblank/unique record identifiers and reports missing required tabs or unusable key-header contracts.
- The verifier is Administrator-only, read-only, and records `INTEGRITY_VERIFICATION / COMPLETED` or `ISSUES_FOUND` in the shared operation history with checked-row and issue counts. It does not change or delete records.
- PMO Tools now exposes **Run Integrity Verification**, **View Operation History**, and **Review Cutover Audit** within the approved sixth responsibility. Cutover remains the sole structural tab/header audit.
- Added regression fixtures proving the verifier reports duplicate `AUD-00008` and `AUD-00032` in `Audit_Logs` and writes history without data mutation. The existing historical records remain untouched.
- Integrity verification currently covers record-identifier blank/duplicate diagnostics; it must not be represented as a complete foreign-key/business-rule audit. Any further relationship checks require an explicit, evidence-backed relationship map.
- Source commits: `de11df9024601866653932959ead801e8543e33b`, `26fb582e4973a5f9dd4352d3a5bc96d821081b75`, `a94c88d5d1e587637aae73d32c93cc23d8aa634b`, `ce9da8c48a89510828de90f7635bd56f7823e42a`; test commits: `df2698bf2d9042a7814c371f220f811ea2a74ffa`, `e9eef0b900a03048df30407603a1d6735f41ed3c`, `edccf8caa4286e0494b87f1c73fcda5dd9073d32`.
- Exact tested source/test head: `edccf8caa4286e0494b87f1c73fcda5dd9073d32`. All associated workflows passed: push **2/2** (API Dispatcher Contract; Progress Log Lifecycle Governance) and pull request **4/4** (Progress Log Lifecycle Governance; Weekly Report Mutation Recovery; Project Controls Registry Mutation Recovery; Weekly Report Contract).
- This closes the current source/mock scope for the six PMO Tools functions and front-end wording/entry-point alignment, subject to the stated primary-key-only boundary. It does not authorize live testing, deployment, merge, or destructive operations. Repair and Start Fresh remain disabled pending the user's final live acceptance.


## Follow-on Start Fresh lifecycle-history hardening (2026-12-23)

- Extended the Start Fresh endpoint's outer failure handling so pre-mutation failures, partial/uncertain reset failures, postcondition failures, and completed-but-history/journal-finalization failures are appended to the shared lifecycle history with explicit outcomes where the history store remains writable.
- The hard safety gate remains disabled. A gated attempt is recorded as `START_FRESH / BLOCKED`; no reset was executed.
- Added source regression assertions for the new failure/uncertain history mapping.
- Source commit: `8ee06462a76c127a633f4758cd31ec2bf79f2901`; test commit: `98c17139585313c6e027e7c0ee14e66a52afe747`.
- The earlier exact-head checks at `de04f8e27a592bbf5a1c660e84029e2ab08c354c` passed 2/2 push and 4/4 pull-request workflows, but they do **not** cover this later Start Fresh hardening. Exact-head workflows for `98c17139585313c6e027e7c0ee14e66a52afe747` are currently queued/in progress and must pass before source-level closure.
- No live testing is authorized yet. No live Sheets/Drive operation, deployment, or merge was performed.
**Exact-head verification for the follow-on Start Fresh history hardening:** source/test head `98c17139585313c6e027e7c0ee14e66a52afe747`. All associated observed workflows completed successfully: push **2/2** (API Dispatcher Contract Regression; Progress Log Lifecycle Governance Regression) and pull request **4/4** (Progress Log Lifecycle Governance Regression; Weekly Report Mutation Recovery Regression; Project Controls Registry Mutation Recovery Regression; Weekly Report Contract Regression). This exact-head run covers the added Start Fresh failure/uncertain lifecycle-history assertions. Results remain source/mock CI only, not live runtime acceptance.



## PMO Tools Data Management source/UI alignment checkpoint (2026-12-23)

**Scope:** Continue only the six owner-approved PMO Tools database-management responsibilities. No schema-upgrade control, blank-template control, new lifecycle feature, or live database operation is authorized by this checkpoint.

**Source changes in this checkpoint:**
- Added a history-aware database audit adapter that reuses the existing Cutover/system-readiness audit. It does not create a second schema audit engine. The PMO Tools Cutover entry point now calls this adapter, and the result is recorded as `AUDIT / COMPLETED` or `AUDIT / ISSUES_FOUND`.
- Lifecycle history now captures the active actor email when the Apps Script identity service makes it available. The UI displays actor and operation reference, alongside audit/repair/backup/restore/reset result details.
- Schema Repair records blocked safety-gate attempts, blocked preflight results, and `ALREADY_CURRENT` no-op outcomes, in addition to its completed/uncertain/postcondition-failure outcomes. The stale source comment describing a 14-header allowlist was corrected; repair remains manifest-wide.
- Start Fresh records a blocked safety-gate attempt while its execution gate remains disabled.
- Audit_ID allocation and Audit_Logs insertion now share one ScriptLock critical section. This closes the identified concurrent next-ID allocation race going forward. It does **not** establish the cause of historical duplicate values `AUD-00008` or `AUD-00032`; those records remain untouched and require separate evidence-based review.
- The front-end history summary now surfaces audit/repair/backup/restore/Start Fresh outcomes and available operation evidence.

**Relevant source/test commits:** `99b3f40786e47bb7d0e1eee644bf1416967631df`, `b235b6fcb5ef5bae1573107ccea133452a2c9080`, `d507ea236094cfaab6ba90d8de8123e6fb0810e0`, `2b4f10f4beb6e50cf45867422c6fc2ce4b9f12e7`, `5f95f0a58a770b964e017284edeb1f47f9494a51`, `0ef672834ddd3909dbd019c9f11801e2e7b2b2ef`, `ccf310156361518319c5308d5f3aaaf3a076cc42`, `a988b54d17fe03b68401165685e433decfe7f8cc`, `afccd15140e17b2987c2ec53c25dcc299df65f43`, `a37e0474247b786ffb6f9b24274c17da087d0b5e`, `1497e79818c5a11b3fc9008f8ed691da719a9b2b`.

**Verification status:** Exact-head GitHub regression workflows have been triggered for the source changes; final results must be checked at the resulting branch head before source-level closure. This is still source/mock verification, not Apps Script runtime, browser, or live Google Sheets acceptance. Repair and Start Fresh remain hard-gated/disabled. No live Sheets/Drive backup, restore, repair, reset, migration, deployment, or merge was performed.
**Exact corrected source/test verification:** source/test head `de04f8e27a592bbf5a1c660e84029e2ab08c354c`. All observed associated workflows completed successfully: push **2/2** (API Dispatcher Contract Regression; Progress Log Lifecycle Governance Regression) and pull request **4/4** (Weekly Report Contract Regression; Weekly Report Mutation Recovery Regression; Project Controls Registry Mutation Recovery Regression; Progress Log Lifecycle Governance Regression). The first API Dispatcher attempt on the immediately preceding test commit exposed one stale F74 UI test mock still expecting the former Cutover endpoint; the test harness was updated to expect the history-aware adapter, and the corrected exact-head rerun passed. These are source/mock CI results only; they do not constitute Apps Script runtime, browser, or live Sheets acceptance.


**Next:** verify all relevant exact-head push and pull-request workflows; inspect any failures; complete the consolidated source/API/UI contract review; then issue a clear live-testing readiness decision. Live testing should begin only after that decision and the user's final controlled acceptance plan.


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

## WP-CR11 — Database lifecycle consolidation (2026-12-23)

- **Owner-approved target:** six functions — Cutover audit (read-only), controlled schema repair, current database backup, restore from previous database, Start Fresh with security/login preservation plus approved role-permission reseeding, and post-operation integrity/history.
- **Current gap:** Start Fresh preserves existing Role_Permissions instead of rebuilding the approved baseline; it also preserves broad settings/audit/dispatch/workbook data that needs an explicit policy decision. The UI still exposes a legacy schema-v7 migration and disabled blank-template control.
- **Next:** define the exact Start Fresh preservation manifest from source dependencies; reconcile UI actions to existing APIs; implement only supported, fail-closed operations; add focused regression tests; update WP-CR11, development status, UX/UI, session handoff and continuation prompt.
- **Boundary:** schema-v8 remains authoritative; Cutover stays read-only; no blind schema repair, live Google Sheets/Drive mutation, deployment, merge, new branch or paid service. Existing backup verification is structural-only; restore is sequential without full read-back.

---

## WP-SI07 current continuation checkpoint — 2026-12-21

- **Status:** Active; findings F65–F83 closed at source/mock level. WP-SI07 is not yet formally closed.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 remains Draft/open/unmerged. No additional development branch was created.
- **Latest application/test checkpoint:** F83 exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`; API Dispatcher 148/148, 0 failed/skipped; 7/7 associated workflows succeeded, including WP-SI02 Source Integrity.
- **Latest closed scope:** dashboard/report read contracts, Project register/snapshot/cross-module work, Client Presentation, System Readiness, Project Controls Registry, Procurement/Financial, Progress/Weekly Reports, Team Workload, Digest Trigger Status/configuration, Digest preview/ledger/manual dispatch identity.
- **Next work:** continue the remaining mutation request/response and uncertain-outcome crosswalk outside the digest family. For each endpoint, reconcile UI payload fields to backend validation, permission and Project scope; backend result to UI success/failure state; idempotency/request identity; and rollback/reconciliation behavior. Then perform the complete source-level exit-gate review and update the matrix/handoff.
- **Hard limits:** no feature additions; no schema/database changes without evidence and approval; no paid services; no merge/deployment; no live Apps Script, Google Sheets, Drive, identity, browser or email testing before the user's final validation. Do not close WP-SI07 until the source exit gate is complete. These CI results are source/mock verification only.

> **WP-SI07-F70 — Snapshot archive response, Project-scope isolation and idempotency-key preservation (2026-12-21):** The snapshot archive loader now requires explicit success, exact echoed Project scope, typed current metrics, and valid snapshot rows (including legacy blank-scope/numeric cells). It ignores late responses after the selected Project changes and displays an explicit incomplete/scope warning. Crucially, a read-only archive refresh no longer clears a pending snapshot idempotency key; only a confirmed capture mutation retires that key, preserving safe retry/replay behavior after an uncertain write. Backend snapshot calculations, permissions, API payload and schema v7 are unchanged.
>
> Source commit `16feb3e91ad6da2f565fad4587ac4ca47b1bbcd0`; regression commit `be28a70c72f5c1351eb8be338a672a60fc71a562`. Exact test-head CI: six successful workflows — push API Dispatcher `50717168776`, push Progress Log Lifecycle `50717168770`; pull_request Weekly Report Contract `50717174897`, Progress Log Lifecycle `50717174850`, Project Controls Registry Mutation Recovery `50717175135`, Weekly Report Mutation Recovery `50717174865`. API Dispatcher log confirms **120/120 passed, 0 failed, 0 skipped**, including both F70 tests. F70 is closed at source level only; no live Apps Script/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F69 — Project Register response contract and archive-filter consistency (2026-12-21):** The Project Register loader now validates explicit success, exact archive-filter echo, unique Project identities, nullable computed progress, progress-quality state and required display fields. The archive checkbox refreshes both Portfolio and Project Register when the Register view is active. If a Register request is already in flight, a pending refresh is retained in shared application state; after the earlier request completes, the latest archive filter is re-read and fetched. Stale/malformed responses are not rendered. Backend calculations, permissions, API payload and schema are unchanged.
>
> Source commit `715378cba2861822e4b0ffbb03d54c567c483272`; final regression commit `e7f7f128226ababb1c0b93718a3c78541d291690`. Exact test-head CI: six successful workflows — push API Dispatcher `50716811765`, push Progress Log Lifecycle `50716811792`; pull_request Progress Log Lifecycle `50716817568`, Weekly Report Contract `50716817597`, Project Controls Registry Mutation Recovery `50716817573`, Weekly Report Mutation Recovery `50716817530`. API Dispatcher job log confirms **118/118 passed, 0 failed, 0 skipped**, including both F69 tests. F69 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F68 — Portfolio response contract and refresh-order protection (2026-12-21):** The Portfolio loader now validates explicit success, unique typed Project rows, nullable planned/actual progress, quality/unavailable state, typed filter options, and KPI/count consistency before replacing current dashboard data. A monotonically increasing request sequence ensures that an older refresh cannot overwrite a newer request. Malformed/current failures clear stale Portfolio data and show an explicit unavailable state. Backend calculations, permission rules, response payload, schema and stored data are unchanged.
>
> Source commit `2de0f2b42b214536f1ff1f071eae9419d542fbbb`; final regression commit `127115608a5f8cd7f198b913aca350e0ff3ec60a`. The first test attempt exposed a test-only cross-VM deep-equality assertion; it was corrected to assert the filter value directly, with no product-code change. Final exact test-head CI: six successful workflows — push API Dispatcher `50716381033`, push Progress Log Lifecycle `50716381024`; pull_request Project Controls Registry `50716387028`, Progress Log Lifecycle `50716387078`, Weekly Report Contract `50716387031`, Weekly Report Mutation Recovery `50716387021`. API Dispatcher job log confirms **116/116 passed, 0 failed, 0 skipped**, including both F68 tests. F68 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F67 — Escalations response contract and Project-workspace race protection (2026-12-21):** The Escalations loader now requires `success === true`, validates escalation identities/scope/link counts, candidate projection types and count consistency (total/open/critical-high/suggested), and ignores late success/failure callbacks after the selected Project changes. Malformed current responses display an explicit warning rather than rendering unverified records. The backend lock, permissions, portfolio/Project scope rules, candidate generation and schema remain unchanged.
>
> Source commit `f159823b750d48e5d29b83509b94e6a4c1c5b049`; regression commit `542a62a07b4f99bead61918f1f301eabcc3b7206`. Exact test-head CI: six successful workflows — push API Dispatcher `50716079892`, push Progress Log Lifecycle `50716079860`; pull_request Progress Log Lifecycle `50716082534`, Weekly Report Mutation Recovery `50716082550`, Weekly Report Contract `50716082571`, Project Controls Registry Mutation Recovery `50716082609`. API Dispatcher job log confirms the focused WP-SI07 suite **114/114 passed, 0 failed, 0 skipped**, including both F67 tests. F67 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F66 — Executive Dashboard response contract and workspace-scope isolation (2026-12-21):** The Executive Dashboard loader now requires an explicit successful response and validates the complete typed envelope: unique project rows and nullable financial/progress values, overallocated-person records, audit-log records, report text, module-visibility flags, and summary counts/totals with cross-field count consistency. The returned `activeProjectId` must match the requested Project, or the backend's first visible Project when the request is portfolio-wide. The loader captures the requested Project before dispatch, ignores late success/failure callbacks after the selected Project changes, clears stale cached data before loading, and shows a clear warning for malformed or mismatched responses. Backend calculations, permissions, API payload, schema v7 and data remain unchanged.
>
> Source commit `d9b2989b60ce6fa6cca4770c58c706c14e9098e0`; focused regression commit `b350909966042a598916ccff5017243d42126ab6`. Exact test-head CI: six successful workflows — push API Dispatcher `50715889106`, push Progress Log Lifecycle `50715889056`; pull_request Project Controls Registry `50715893668`, Weekly Report Mutation Recovery `50715893766`, Progress Log Lifecycle `50715893658`, Weekly Report Contract `50715893693`. API Dispatcher log confirms the focused WP-SI07 suite **112/112 passed, 0 failed, 0 skipped**, including both F66 tests. F66 is closed at source level only. No live Apps Script/browser/Sheets/Drive/identity/production acceptance is implied.
> **WP-SI07-F65 exact-head CI closeout (2026-12-21):** Test commit `aba542b61e5d7078f6aecdd72c344dc63b6a296c` passed six associated GitHub Actions workflows (runs `50714768411`, `50714768439`, `50714770617`, `50714770593`, `50714770636`, `50714770743`). API Dispatcher confirms **110/110 passed, 0 failed, 0 skipped**, including F65. F65 is closed at source level only; operational acceptance remains excluded.
> **WP-SI07-F65 EXACT-HEAD CI CLOSEOUT — 2026-12-21:** F65 is now verified and closed at source level. Test commit `aba542b61e5d7078f6aecdd72c344dc63b6a296c` was associated with six successful GitHub Actions runs: push — API Dispatcher Contract `50714768411` and Progress Log Lifecycle `50714768439`; pull_request — Weekly Report Contract `50714770617`, Project Controls Registry Mutation Recovery `50714770593`, Progress Log Lifecycle `50714770636`, and Weekly Report Mutation Recovery `50714770743`. The API Dispatcher job log explicitly includes `tests/wp_si07_frontend_api_alignment.test.js` and reports **110/110 passed, 0 failed, 0 skipped**, including F65 subtest 110. All six workflow jobs completed successfully. This is source/mock CI only; it does not establish Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance. WP-SI07 remains ACTIVE for the remaining nested response/conditional-branch and field-to-schema crosswalk.
> **LATEST WP-SI07 CHECKPOINT — SI07-F65 Project Overview response and Project-scope protection (2026-12-21):** The Project Overview frontend now requires an explicit successful response, an exact returned `project.Project_ID` match for the requested/current Project, and typed required arrays/count summaries before rendering. Requests capture the Project ID at dispatch; success and failure callbacks from a prior Project are ignored after the active Project changes. Invalid current-scope responses display an incomplete-response warning rather than rendering potentially stale or malformed dashboard data. Backend calculations, permissions, API payload, schema v7, stored data, and features are unchanged.
>
> Source implementation commit **54051051e75fcb31ba6bbf4080964d37f02f1fe5**; focused regression commit **aba542b61e5d7078f6aecdd72c344dc63b6a296c**. The F65 regression covers positive response, active/requested Project mismatch, returned Project identity mismatch, malformed success flag, malformed arrays, milestone/count summary types, negative orphan count, null response and blank scope. An isolated local Node harness of the validator logic passed **11/11 cases**; this does not execute the repository test file or replace CI. **Exact-head GitHub Actions verification PASSED:** see the F65 exact-head CI closeout immediately below.
>
> WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk, exact field-to-schema mapping, source exit review and exact-head verification. Schema v7 remains frozen (30 tabs / 462 ordered headers); F27/F28 remain held. WP-SI08/WP-FIN01 remain REMOVED. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.
> **LATEST WP-SI07 CHECKPOINT — SI07-F63/F64 PMO Alert and Schedule Risk response hardening (2026-12-21):** Alert Thresholds now validates explicit success, exact Project scope, thresholds, alerts, counts and digest; Schedule Risk validates explicit success, exact Project/lookahead scope, risk items, counts and digest. Both ignore stale responses after scope changes and display clear incomplete/scope-change states. No backend calculations, permission rules, schema, stored data or features changed.
>
> Exact source/test head **f66aab2be68d67bf2e3c439375ad0dde62478e23**. API Dispatcher **109/109** (50712477275; includes F62–F64); Progress Log Lifecycle push **22/22** (50712477300); associated PR workflows: Progress Log Lifecycle **22/22** (50712482778), Weekly Report Contract **21/21** (50712482745), Project Controls Registry **9/9** (50712482698), Weekly Report Mutation Recovery **11/11** (50712482690). **6/6 exact-head workflows successful.**
>
> F63/F64 are closed at source level only. WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk and source exit review. Schema v7 remains frozen; F27/F28 remain held; WP-SI08/WP-FIN01 remain removed. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.


> **LATEST WP-SI07 CHECKPOINT — SI07-F62 Project Reference Names response and Project-scope isolation (2026-12-21):** The API now returns an explicit `success` and normalized `projectId` alongside its five existing lookup maps. The record-details UI validates the envelope, map shapes and exact requested/current Project identity before caching; stale prior-Project responses are ignored. Blank Project IDs are rejected. No schema, permission, lookup content or feature changed.
>
> Exact source/test head **d413947711d4d0b55665dc5b6f997aa1b653d227**. API Dispatcher **107/107** (50711864365; includes F62); Progress Log Lifecycle push **22/22** (50711864364); associated PR workflows: Progress Log Lifecycle **22/22** (50711869448), Weekly Report Mutation Recovery **11/11** (50711869428), Weekly Report Contract **21/21** (50711870349), Project Controls Registry Recovery **9/9** (50711869527). **6/6 exact-head workflows successful.**
>
> F62 is closed at source level only. WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk and source exit review. Schema v7 remains frozen; F27/F28 remain held; WP-SI08/WP-FIN01 remain removed. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.


> **LATEST WP-SI07 CHECKPOINT — SI07-F61 Project Employee Directory response and workspace-race protection (2026-12-21):** The employee-suggestion loader now requires an explicit successful, typed response for the exact currently selected Project. Late responses from a previously selected Project are ignored; malformed current-Project responses clear stale suggestions and permit retry. No backend/API, permissions, assignment rules, schema, or employee data changed.
>
> Exact source/test head **3f00f9f31d615009cbce31c7fb7eebab445f2d7b**. API Dispatcher **105/105** (50710692954; includes F60/F61); Progress Log Lifecycle push **22/22** (50710692937); associated PR workflows: Progress Log Lifecycle **22/22** (50710697990), Weekly Report Contract **21/21** (50710697988), Project Controls Registry Recovery **9/9** (50710697972), Weekly Report Mutation Recovery **11/11** (50710697971). **6/6 final exact-head workflows successful.**
>
> F61 is closed at source level only. WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk and source exit review. Schema v7 remains frozen; F27/F28 remain held; WP-SI08/WP-FIN01 remain removed. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.


> **LATEST WP-SI07 CHECKPOINT — SI07-F60 Bootstrap User Admin credential capability parity (2026-12-21):** The bootstrap User Admin projection now returns the boolean `Has_Password_Login` consumed by the active user-table renderer. It is derived from active Auth_Credentials User_IDs using the same archive/flag normalization as the dedicated user-list API. Password hashes and credential records remain excluded. This fixes the initial-render versus refresh action mismatch; no authentication policy, permissions, schema or user data changed.
>
> Exact source/test head **96babfbf960f65f7cba598e41c8d61004518606f**. API Dispatcher **102/102** (50710273587); Progress Log Lifecycle push **22/22** (50710273593); associated PR workflows: Progress Log Lifecycle **22/22** (50710278595), Weekly Report Mutation Recovery **11/11** (50710278519), Project Controls Registry Recovery **9/9** (50710278596), Weekly Report Contract **21/21** (50710278529). **6/6 workflows successful.**
>
> F60 is closed at source level only. WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk and source exit review. Schema v7 remains frozen; F27/F28 remain held; WP-SI08/WP-FIN01 remain removed. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.


> **LATEST WP-SI07 CHECKPOINT — B51 User Admin legacy path removal and status-refresh clarity (2026-12-21):** A literal callsite scan proved the old `renderAdminUsersSection` / `renderUsersTable` / `handleToggleUserActive` / `refreshUsersList` chain was unreachable; all references were internal to the legacy block. Removed 4,589 characters of dead UI code. The active `handleToggleUserStatus` path remains and now tells the user when the status change was confirmed but the subsequent user-list refresh failed. Uncertain mutation paths do not claim success.
>
> Exact source/test head **b5e82c72a053c0200d90e6e10b59035c48095c1b**. CI: API Dispatcher **101/101** (50709735839), Progress Log Lifecycle push **22/22** (50709735825), Progress Log Lifecycle PR **22/22** (50709738466), Weekly Report Contract **21/21** (50709738427), Weekly Report Mutation Recovery **11/11** (50709738420), Project Controls Registry Recovery **9/9** (50709738367). All six successful. The first cleanup attempt exposed an outdated F17 test reference to the removed legacy path; the test was aligned to the active handler and the final exact-head run passed.
>
> F59 Role Access Admin response contract remains verified at source head `62f932724c8442e2ba298187208ce63fa4affb9f` (API 101/101 and five related workflows). F58 User Admin delete/status identity confirmation remains verified at `44df2264c0058056f17b6fd5c1ce4ad97478904d`. B49 schema v7 owner parity remains verified: Database Schema **48/48** (run 50708782440; checkout `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`).
>
> **Remaining:** WP-SI07 ACTIVE for remaining nested response/conditional branch crosswalk across the 71-method inventory, exact field-to-schema matrix, and source exit review. Schema v7 frozen; F27/F28 held. WP-SI08/WP-FIN01 removed. PR #109 Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.

> **LATEST WP-SI07 CHECKPOINT — B50 Role Access Admin response contract + B49 schema parity verified (2026-12-21):** `apiGetRoleAccessAdminData` response contract is now explicitly checked before rendering. UI requires `success === true`, boolean `isAdmin`, string `currentUser`/`currentRole`, and array `rolePermissions`/`userAssignments`. Invalid envelopes display an incomplete-response warning instead of leaving the governance modal loading. No backend, permission, schema or data change.
>
> Focused F59 tests. Exact source/test head **62f932724c8442e2ba298187208ce63fa4affb9f**. Exact-head CI: API Dispatcher **101/101** (50709331425), Progress Log Lifecycle push **22/22** (50709331327), Weekly Report Mutation Recovery **11/11** (50709337452), Project Controls Registry Recovery **9/9** (50709337511), Weekly Report Contract **21/21** (50709337488), associated Progress Log Lifecycle PR **22/22** (50709337513). All six successful.
>
> F58 User Admin delete/status response identity checks passed exact-head regressions on source head `44df2264c0058056f17b6fd5c1ce4ad97478904d`: API **100/100** (50709104681), Database Import Preflight **24/24** (50709104685), Weekly Report Contract **21/21** (50709104699), Project Controls Recovery **9/9** (50709104703), WBS Consumer Parity **141/141** (50709104701), Progress Reporting Output Security **7/7** (50709104705); four associated PR checks also succeeded. F58/B48 closed source-level.
>
> B49 schema-v7 ownership crosswalk is now CI-verified: 30 tabs / 462 ordered headers, 25 configured names + five optional tabs, seven separately maintained header arrays exact-match the central manifest. Added two manifest parity assertions; Database Schema Regression **48/48 passed** (run 50708782440), with workflow log confirming checkout of `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1` containing test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`.
>
> **Remaining:** WP-SI07 ACTIVE for the remaining 71-method nested response/conditional branch crosswalk, final exact field-to-schema matrix and source exit review. Schema v7 frozen; F27/F28 held. WP-SI08/WP-FIN01 removed. PR #109 Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.

> **LATEST WP-SI07 CHECKPOINT — B50 Role Access Admin response contract (2026-12-21):** `apiGetRoleAccessAdminData` response contract is now explicitly checked before rendering. UI requires `success === true`, boolean `isAdmin`, string `currentUser`/`currentRole`, and array `rolePermissions`/`userAssignments`. Invalid envelopes display an incomplete-response warning rather than leaving the governance modal loading or passing malformed collections to the renderer. Backend/API permission and schema contracts unchanged.
>
> Focused F59 tests added. Exact source/test head **62f932724c8442e2ba298187208ce63fa4affb9f**. Exact-head CI: API Dispatcher **101/101** (50709331425), Progress Log Lifecycle push **22/22** (50709331327), Weekly Report Mutation Recovery **11/11** (50709337452), Project Controls Registry Recovery **9/9** (50709337511), Weekly Report Contract **21/21** (50709337488), associated Progress Log Lifecycle PR **22/22** (50709337513). All six successful.
>
> F58 User Admin delete/status identity checks also passed exact-head regressions on source head `44df2264c0058056f17b6fd5c1ce4ad97478904d` (API 100/100 plus five other source suites; four associated PR checks successful). B48/F58 closed source-level.
>
> B49 schema v7 crosswalk: 30 tabs / 462 ordered headers, 25 configured names + five optional tabs, seven separate header arrays all exact-match the central manifest. Two missing test assertions were added; dedicated Database Schema CI for those assertions has not been observed and remains explicitly pending.
>
> **Remaining:** WP-SI07 ACTIVE for the remaining 71-method nested response/conditional branch crosswalk, final exact field-to-schema matrix and source exit review. Schema v7 frozen; F27/F28 held. WP-SI08/WP-FIN01 removed. PR #109 Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.

> **LATEST WP-SI07 CHECKPOINT — B48 User Admin delete/status confirmation + B49 schema-owner crosswalk (2026-12-21):** F58 centralizes User Admin delete and status confirmation. Delete now requires explicit success, exact normalized `deletedUserId`, and `retainedAuditHistory === true` before claiming deletion/audit retention. Both current and legacy status handlers require explicit success, exact normalized `User_ID`, and requested active state. Existing backend returns these contracts; no backend/permission/schema/data changes.
>
> Focused F58 regressions added. An initial run exposed an obsolete F26 static assertion tied to the previous inline status guard; the test was updated to assert the shared helper. Exact source head **44df2264c0058056f17b6fd5c1ce4ad97478904d**, test commit **815a71c2e754f9ffa3aa2b779caf266ac99ca766**. Exact source-head push CI: API Dispatcher **100/100** (50709104681), Database Import Preflight **24/24** (50709104685), Weekly Report Contract **21/21** (50709104699), Project Controls Registry Recovery **9/9** (50709104703), WBS Consumer Parity **141/141** (50709104701), Progress Reporting Output Security **7/7** (50709104705). Associated PR checks: Weekly Report Contract **21/21**, Project Controls Recovery **9/9**, Weekly Report Mutation Recovery **11/11**, Progress Log Lifecycle **22/22** (runs 50709111334, 50709111356, 50709111386, 50709111344). All 6 source-head push and 4 associated PR workflows succeeded.
>
> B49 schema-v7 owner crosswalk: all 25 `DB_CONFIG.TABS` names match the 30-tab / 462-header central manifest; five optional application-owned tabs are identified; seven independently maintained header arrays match their manifest entries in exact order. Added manifest parity assertions for `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_`. Test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`; workflow comment correction `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`. **Dedicated Database Schema CI for these assertions has not been observed; do not mark those new assertions CI-verified.**
>
> **Remaining:** WP-SI07 remains ACTIVE for the remaining 71-method nested response/conditional branch crosswalk, final exact field-to-schema matrix, dormant compatibility endpoint boundary, and source exit review. Schema v7 remains frozen; F27/F28 held. WP-SI08/WP-FIN01 removed. PR #109 Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.

> **LATEST WP-SI07 CHECKPOINT — B43 schema ownership crosswalk (2026-12-21):** Reconciled `DatabaseSchema.gs` schema v7 against `Database.gs` `DB_CONFIG.TABS` and separately owned header arrays in `Code.gs`, `Security.gs`, and `DigestDispatchLedger.gs`. The manifest has 30 tabs / 462 ordered headers: 25 configured core tabs plus five optional application-owned tabs. All 25 configured names are present; the seven separately maintained arrays (Auth_Credentials, Auth_Sessions, Escalations, Escalation_Project_Links, Client_Presentations, PMO_Snapshots, PMO_Digest_Dispatches) match the manifest in exact ordered header content. No schema/data changes. Expanded `tests/database_schema.test.js` to assert parity for the previously unlinked Escalation_Project_Links and PMO_Digest_Dispatches arrays. Test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`; workflow scope comment corrected from stale 28-tab wording to 30-tab / 462 headers in `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`. **Exact-head Database Schema CI has not yet been observed for these commits; do not mark the new assertions CI-verified.**
>
> User Admin review found existing response identity checks for delete (matching `deletedUserId`), status changes (matching `User_ID` and `Is_Active`), and password reset (matching `userId`). Add/Edit checks F56/F57 were added in prior checkpoint. No further User Admin change promoted. WP-SI07 remains ACTIVE for remaining nested response/conditional process-flow review and source exit gate. Schema v7, F27/F28 holds, zero-cost/no-live-operation controls remain unchanged. WP-SI08/WP-FIN01 remain REMOVED; PR #109 Draft/open/unmerged; main untouched.

> **LATEST WP-SI07 CHECKPOINT — F56/F57 User Admin response identity (2026-12-21):** F56 Add User confirmation now requires explicit success, a non-empty User_ID, and a normalized returned-email match; username-only accounts remain supported when both emails are blank. F57 Edit User confirmation now requires explicit success plus matching User_ID and normalized returned email before the edit modal closes. Mismatches follow the existing unconfirmed/failure path and refresh the user list. No backend, permission, schema, or live user-record change.
>
> Six focused F56 cases and six F57 cases added to `tests/wp_si07_frontend_api_alignment.test.js`. Exact tested source/test head **02b1e6eefdcd95c9d47b89e0bd4349b9b3371f4b**. Exact-head CI: API Dispatcher **98/98** (run 50708381582; includes F56/F57), Progress Log Lifecycle push **22/22** (50708381575), Weekly Report Contract **21/21** (50708384787), Weekly Report Mutation Recovery **11/11** (50708384794), Project Controls Registry Mutation Recovery **9/9** (50708384797), and Progress Log Lifecycle PR workflow **22/22** (50708384800). All six workflows succeeded.
>
> **Remaining:** WP-SI07 remains ACTIVE for nested response/mutation reconciliation, exact ordered schema-v7 ownership mapping, conditional failure/uncertain-outcome review, and source exit assessment. Schema v7 remains unchanged (30 tabs / 462 ordered headers). F27/F28 remain held pending owner approval and live-sheet/historical-consumer evidence. WP-SI08 and WP-FIN01 remain REMOVED. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No deployment or live Apps Script/browser/Sheets/Drive/identity acceptance; owner-led live validation remains after WP-SI07 source-level completion.

> **LATEST WP-SI07 CHECKPOINT — F56 Add User identity confirmation (2026-12-21):** The Add User frontend previously treated any successful response with a non-empty User_ID as confirmed, without checking that the returned Email matched the submitted email. Added `isConfirmedCreatedUserResponse_` to require explicit success, a non-empty User_ID, and an exact normalized email match. Username-only accounts remain valid when both expected and returned email are blank. Mismatches now follow the existing unconfirmed/failure path and refresh the user list. No backend, permission, database schema, or live user-record change.
>
> Focused six-case regression added in `tests/wp_si07_frontend_api_alignment.test.js`. Exact tested source/test head **91e30ad444cfae475a4531eba53051802ea073f8**. Exact-head CI: API Dispatcher **97/97** (run 50708215527; includes F56), Progress Log Lifecycle **22/22** (50708215508), Weekly Report Contract **21/21** (50708219826), Weekly Report Mutation Recovery **11/11** (50708219822), Project Controls Registry Mutation Recovery **9/9** (50708219811), and associated Progress Log PR workflow **22/22** (50708219823); all six workflows successful.
>
> **Remaining:** WP-SI07 remains ACTIVE for the remaining nested response/mutation crosswalk, exact ordered schema-v7 ownership mapping, conditional failure/uncertain-outcome review, and source exit assessment. Schema v7 remains unchanged (30 tabs / 462 ordered headers). F27 and F28 remain held pending owner approval and live-sheet/historical-consumer evidence. WP-SI08 and WP-FIN01 remain REMOVED. Keep PR #109 Draft/open/unmerged, main untouched, zero-cost only. No deployment or live Apps Script/browser/Sheets/Drive/identity acceptance; owner-led live validation remains after WP-SI07 source-level completion.

> **LATEST WP-SI07 CHECKPOINT — B42 / F53–F55 (2026-12-21):** Continued the source-level API crosswalk on the existing branch. Fresh scan of all eight application files confirms 71/71 private dashboard API methods have server definitions and are in the 74-entry private allowlist (three additional non-dashboard compatibility/auth routes). index.html has 80 API call expressions across those 71 methods plus the apiDispatch transport wrapper; Presentation.html has one separate public tokenized deck retrieval call. The 25 private apiGet* read methods have named source-level audit coverage; the public deck route is covered separately in B21. This inventory does not claim every nested conditional response or mutation failure branch is fully closed.
>
> **F53–F55 regression hardening:** Added behavioral test for stripInternalSheetRowIndex_: returns a clone, strips only top-level _rowIndex, preserves business fields and numeric zero, does not mutate frozen source records, and safely passes through null/undefined/primitives. Exact source/test head **6bfe2f716a89d1818ccb80bb938db1cf48f60187**. CI on that exact head: API Dispatcher **96/96**, Progress Log Lifecycle **22/22**, associated PR checks **4/4** (22/22, 11/11, 9/9, 21/21); all successful.
>
> **Remaining:** WP-SI07 stays ACTIVE for nested response/mutation outcome crosswalk and source exit gate. Schema v7 remains unchanged (30 tabs / 462 ordered headers). F27 (Task.Sub_Sub_WBS_ID) and F28 (Progress_Updates.Correction_Of_Log_ID) remain explicit schema decisions; no removal/addition without owner approval and live-sheet/historical-consumer evidence. WP-SI08 and WP-FIN01 remain REMOVED. Keep PR #109 Draft/open/unmerged; main untouched; zero-cost only; no deployment, live data mutation or operational acceptance. Owner-led live Apps Script/browser/Sheets/identity validation remains after source-level closure.


> **LATEST WP-SI07 SOURCE CHECKPOINT — 2026-12-21:** F53–F55 are implemented on the existing development branch. The shared stripInternalSheetRowIndex_ projection helper removes the private database _rowIndex locator from Project Register, Gantt/Baselines, and WBS/Schedule API read responses. Effective progress/weight/dependency fields, business record fields, IDs, permissions, API envelope shapes, and schema v7 are preserved. No database schema or live data changed.
>
> **Verification:** source commit 4c2f5e3858dda0db2623692acb37775bc0009dc7; final branch checkout used by rerun CI 7c5163184cf58d03fad71e15cb218a607eff4bee. All **15/15** source regression workflows passed after rerunning three initially failing harness/assertion cases against the latest branch checkout. Additional API Dispatcher runs passed **95/95** and **95/95**; Progress Log Lifecycle passed; the four associated PR workflows passed **4/4**. Key suites: WP-SI01 **306/306**, WP-SI02 **181/181**, WBS Consumer **141/141**, Project Progress **37/37**, Database Import Preflight **24/24**. CI workflows explicitly checked out the existing branch head 7c516318...; run metadata for the initial source event retains the triggering commit SHA. Source/mock CI only; no Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance.
>
> **Programme control:** WP-SI07 remains ACTIVE for remaining nested response/mutation contract crosswalk, schema-v7 ordered mapping, conditional failure/uncertain-outcome review, and source-level exit gate. WP-SI08 and WP-FIN01 remain REMOVED. F27/F28 and financial/currency/EVM policy questions remain unresolved limitations. After source-level closure, hand over to the owner for live validation. Keep PR #109 Draft/open/unmerged; main untouched; zero-cost only; no deployment, live data mutation, or additional features.

> **AUTHORITATIVE CONTINUATION CHECKPOINT — 2026-12-20 (supersedes older checkpoint values below):** Repository `vryburanfh-prog/PMS-VRY`; only development branch `pms-modernization/workspace-actions-and-compact-forms`; branch HEAD at checkpoint `07106cef4798624ee949c0fe358067182aa43ff2`; `main` remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7` (2,733 commits ahead / 0 behind); PR #109 remains Draft / open / unmerged. The exact application-source and focused-test blobs on this documentation head are byte-identical to tested source/test commit `bda0903bb1b2b6b35346213b53838af1db79454a`. That source/test commit completed **15/15 push-triggered GitHub Actions workflows successfully**. Source/test checkpoint only; this is not Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance.
>
> **API inventory revalidated against all eight current .gs/.html source files:** 75 direct private API invocation expressions across 71 distinct dashboard API methods; all 71 have server definitions and are in `PMS_API_ALLOWLIST_`. The three additional allowlist entries without dashboard callers are `apiImportDatabaseFromGoogleSheet` (approved compatibility alias), `apiSaveProjectWbsDepth` (fixed-depth compatibility endpoint), and `apiLoginWithGoogleCredential` (separate authentication route). The dispatcher itself is not counted as a private business API. No frontend-to-server definition or allowlist gap was found.
>
> **Programme owner direction remains binding:** WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap; older mentions are historical audit records only and must not be treated as deferred, planned, or restartable work. F27/F28 and the financial/currency/EVM policy questions formerly associated with F02/F03 remain unresolved limitations; removing WP-FIN01 does not resolve them. Complete nested response/schema-field reconciliation and the WP-SI07 source-level exit review. After source-level closure, hand over to the user for live testing and validation. Do not perform live Sheets/Drive, deployment, browser, identity, or production acceptance.
>
> **Controls:** zero-cost only; no branch creation, merge, deployment, paid service, main modification, live data mutation, destructive test, or operational acceptance. Preserve schema v7 (30 tabs / 462 ordered headers), IDs, current API contracts and the approved Project → Module → Activity → Task hierarchy unless a separately evidenced and owner-approved correction is required.

> **AUTHORITATIVE CURRENT STATE — 2026-12-20:** WBS-LEAF-01–06, WP-UX01–06 and WP-SI01–WP-SI06 are closed at their documented source-level boundaries. **WP-SI07 — Frontend–API–Process Flow Alignment — is the FINAL ACTIVE SOURCE-DEVELOPMENT WORK PACKAGE.** F01/F04/F05, F06–F26, F29, F30 and F31 are owner-approved and source-implemented with recorded regression evidence. F27/F28 and the financial/currency policy questions remain unresolved limitations for the exit report and owner-led live validation; no policy is inferred. Complete nested response/schema-field crosswalk and source-level exit review remain open. WP-SI08 and WP-FIN01 are REMOVED from the active roadmap by owner direction; historical material is retained as audit history only. After WP-SI07 source-level closure, proceed to owner-led live testing and validation. Continue on the single branch `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged; `main` untouched; zero-cost only; no deployment or live data mutation.

**Status:** WBS-LEAF-01 through WBS-LEAF-06, WP-UX01–06 and WP-SI01–WP-SI06 closed at source level; WP-SI07 final active source-development package; owner-led live validation follows  
**Date:** 2026-12-20  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`

## 1. Purpose

Close the functional gap that prevents a user from reliably managing progress on an Activity that has no Tasks, while preserving the approved hierarchy:

**Project → Module → Activity → Task**

An Activity may be an executable leaf when it has no Tasks. If it has Tasks, progress is derived from those Tasks and is not independently editable. In either case, its progress must correctly contribute to its parent Module and then to the Project.

This is a WBS/Scheduling functional-correctness workstream. It is not a seventh UX/UI work package and does not reopen the six completed WP-UX packages.

## 2. Completed source audit — authoritative findings

The full source map and gap matrix are recorded in [WBS_LEAF_SOURCE_AUDIT.md](WBS_LEAF_SOURCE_AUDIT.md) (audit commit `aff5de03955a350c44c8eb347479af51f021f5f2`). This replaces the preliminary observations below.

- Internal mapping: Project = `Projects`; Module = `Main_WBS`; Activity = `Sub_WBS`; Task = `Activities_Schedule` records keyed by `Activity_ID`.
- The backend roll-up engine preserves stored Activity progress when the Activity has no active Tasks and includes that Activity in the Module roll-up. The editor, Progress Log and Gantt user paths are now aligned at source level; live Apps Script behavior remains unverified.
- The initial gap was missing Activity editor progress controls, incomplete Activity-only Progress Log handling, and Task-only Gantt quick edit. The Activity editor, leaf-only Progress Log selection/review behavior, and leaf Activity Gantt quick edit have since been implemented at source level; Task-bearing Activities remain Task-derived/read-only.
- Adding the first Task recalculates the Activity from its Tasks and can overwrite prior leaf progress without a defined transition. Last-Task archive/restore/delete and Activity/Module archive/reparent/delete paths do not consistently recalculate.
- The roll-up engine has weighting/status edge cases: Cancelled Tasks are excluded from parent status but included in weighted progress; Closed/Completed handling differs; empty Module behavior can preserve stale progress in standard methods; client-side quantity/duration weighting can differ from backend fallback behavior.
- Archiving an Activity with active Tasks creates inconsistent orphan handling across standard/manual weighting and the WBS tree/Gantt.
- Static API/UI mismatch: the WBS API returns `canCreateActivities` / `canEditActivities`, while the UI reads `canCreateTasks` / `canEditTasks`.
- Existing direct Module→Task assignment is supported as a compatibility path and is retained under `WBS_LEAF_EXECUTION_CONTRACT.md`.
- A zero-dependency Node built-in regression harness and free GitHub Actions workflow now cover the source contract. Latest verified run: 50420992451, exact checkout `c5f4324060ebeafc6d8ed4d72a7b9b8836dee33e`, 89 passed / 0 failed / 0 skipped. Browser, Apps Script runtime, and live Sheets behavior remain untested.

**Audit boundary:** source inspection only; no application source or database schema was changed. No runtime/browser/Sheets result is claimed.

## 3. Binding execution-mode contract

The binding rules are documented in [WBS_LEAF_EXECUTION_CONTRACT.md](WBS_LEAF_EXECUTION_CONTRACT.md). Key decisions:

- Zero non-archived Tasks under an active Activity means the Activity is the progress-owning execution leaf.
- One or more non-archived Tasks means Task progress owns the Activity roll-up; direct Activity progress is read-only.
- Archived Tasks do not make an Activity Task-bearing. Cancelled but non-archived Tasks remain active and retain their frozen weighted contribution.
- Existing direct Module→Task compatibility is retained; invalid nonblank parent references are orphan exceptions, not direct Tasks.
- First Task addition records the previous Activity leaf snapshot but does not copy it into the new Task. Last Task archive/removal preserves the last derived Activity values as the new leaf starting point.
- Activity-only Progress Logs apply only after approval and only while the Activity remains a leaf; repeated application is idempotent and stale snapshots cannot overwrite newer applied progress.
- Parent archive is blocked while active children remain; reparenting must maintain a valid parent chain and preserve IDs/history.
- Existing weighting methods/fallbacks and current Cancelled/Closed status meanings are retained. Empty Modules/Projects resolve to 0% rather than stale values or false completion.
- The current Activity/Sub WBS record has no quantity fields. Activity-leaf progress is percentage-based; Activity-log quantity remains evidence only. Quantity-based Task calculations remain unchanged, while Activity-level weighting uses the existing WBS-weight fallback.
- All progress/tree mutations trigger roll-up under a server-side mutation guard; existing role ceilings, project scope and audit controls remain authoritative.

## 4. Target business rules

- **Leaf Activity (zero Tasks):** Activity is the lowest populated execution level. Authorized users can record actual progress, status, actual dates, remarks/evidence, and progress history at Activity level.
- **Parent Activity (one or more Tasks):** Task records are the source of actual progress. Activity progress is calculated from Tasks according to the configured weighting method and is read-only in direct Activity editing.
- **Roll-up:** Activity contributes to Module; Module contributes to Project. Use existing approved weighting semantics. Do not silently substitute equal weighting or change the weighting model.
- **Planned vs actual:** Keep planned progress separate from actual progress. Do not infer one from the other.
- **Status:** Parent status must be consistent with its applicable children and existing status rules. Cancelled/On Hold/Completed semantics must be preserved and explicitly tested.
- **No executable children:** A parent with no applicable execution children must not be automatically marked 100% complete. A leaf Activity is an execution endpoint, not an empty parent.
- **Auditability:** Direct Activity updates and Daily Progress Log approvals must be traceable; do not bypass approval or audit controls.
- **Compatibility:** Existing IDs, sheet headers, historical records, APIs, authorization boundaries, dependencies, baseline/schedule fields, and Task-based behavior must remain compatible unless a narrowly justified migration is separately approved.

## 5. Work packages and sequence

| ID | Work package | Scope | Status |
|---|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | Source map and gap matrix completed; findings recorded in `WBS_LEAF_SOURCE_AUDIT.md`. | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | Binding execution-mode, log, transition, archive, weighting, authorization, audit and UI/API contract recorded in `WBS_LEAF_EXECUTION_CONTRACT.md`. | **Done — contract baseline** |
| WBS-LEAF-03 | Backend persistence and roll-up | Execution-mode transitions, Activity-leaf progress/log application, archive/reparent integrity, mutation locking, recalculation and partial-failure audit coverage implemented and source-audited. | **Done — source-level implementation and consumer audit** |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Align Activity editor, Daily Progress Log, Gantt and progress report presentation with the execution-mode contract. | **Done — source-level alignment** |
| WBS-LEAF-05 | Regression and reconciliation | Dependency-free source regression suite and broader weighting, roll-up, transition, audit, permission and reconciliation scenarios. | **Done — 93/93 deterministic tests passed; source-level scope closed** |
| WBS-LEAF-06 | Documentation and closure | Final evidence, residual risk, handoff and user-led acceptance record. | **Done — documentation and final-stage acceptance checklist prepared** |

WBS-LEAF-01 through WBS-LEAF-06 are complete at their documented/source-level scope. Final browser, Apps Script runtime, live Sheets and identity/role acceptance remains reserved for the user's final stage.

## 6. Required source audit coverage

**WBS-LEAF-01 completion record:** the coverage below was inspected and the resulting source map/gap matrix is in `WBS_LEAF_SOURCE_AUDIT.md`. Any source changes discovered later must be reconciled against that audit.

Inspect the current branch versions of all relevant files, not only `Database.gs`, `Code.gs`, and `index.html`:

- WBS record creation/update/archive/restore/delete and relationship validation.
- All progress calculation methods and weighting validation.
- Every call site that recalculates Activity, Module, or Project progress.
- Activity/Task edit and quick-update APIs, including server-side permission checks.
- Daily Progress Log creation, review/approval, application, rejection, and audit behavior.
- Gantt data retrieval, rendering, quick edit, dependencies, baseline and forecast fields.
- Project Overview, dashboards, PMO summaries, reports, exports, and any other progress consumers.
- Database headers, schema setup/repair, migration/compatibility helpers, and test fixtures if present.

Produce a source map and a gap matrix before editing. Do not infer runtime behavior from UI labels alone.

## 7. Acceptance criteria / Definition of Done

- A leaf Activity can be updated without creating a dummy Task.
- Its direct progress, status, dates and remarks persist through the existing authorized server path.
- An approved Activity-level progress log applies to the Activity and is auditable.
- A Task-bearing Activity cannot receive conflicting direct progress updates; its progress is calculated from Tasks.
- Adding the first Task to a previously leaf Activity has a deterministic, documented transition that avoids silently mixing direct Activity progress with Task progress. Preserve history; do not silently discard data.
- Removing/archiving/restoring the last Task has deterministic, documented execution-mode behavior.
- Activity → Module → Project roll-up is correct for every supported weighting method and does not produce false 100% completion for empty parents.
- Planned and actual progress remain separate.
- Parent status and schedule/Gantt presentation remain consistent.
- Existing Task-based workflows and historical records pass regression checks.
- Server-side authorization, project scoping, validation and audit controls are preserved.
- Static/source tests and available automated tests pass with exact outcomes recorded.
- Browser, actual Apps Script runtime and live Google Sheets acceptance remain explicitly Not Tested until the user performs them in the final stage.

## 8. Explicit exclusions and controls

- No new development branch. Use only `pms-modernization/workspace-actions-and-compact-forms`.
- Do not merge into or modify `main`.
- Zero-cost only: no paid services, subscriptions, billing changes or paid hosting.
- No production deployment, live Google Sheets mutation, account/role changes, destructive test, or production data migration.
- Do not run interim browser/runtime/live-Sheets acceptance; the user reserved those checks for the final stage.
- Do not reopen WP-UX01 through WP-UX06. Any UI changes here are limited to the behavior required by this WBS/Scheduling workstream.
- Do not change the approved hierarchy, IDs, sheet headers, weighting semantics, or unrelated business rules.

## 9. Next action

WBS-LEAF-01 through WBS-LEAF-06 are complete at source level. The final operational acceptance checklist is prepared but not executed; browser, Apps Script runtime and live Sheets/identity acceptance remain user-owned final-stage checks.


## WBS-LEAF-03 implementation increment — roll-up integrity (2026-12-18)

- Updated `Database.gs` to classify active Task records once against active Module and Activity parents.
- Blank `Sub_WBS_ID` remains the only direct Module→Task compatibility path. A nonblank missing, archived, or cross-Module Activity reference is now excluded from normal roll-up rather than being counted as a direct Module Task.
- Activity rows under missing/archived Modules are excluded from the active Activity roll-up population. Activity values remain authoritative when no valid active Tasks exist; no Task values are blended into a leaf Activity.
- Both manual and standard weighting paths use the same validated Task grouping. Existing weighting bases, fallbacks, manual allocation validation, and Task quantity calculation are retained.
- Empty Modules now resolve to 0% planned/actual; explicit On Hold/Cancelled/Closed statuses are preserved, otherwise status becomes Not Started. Projects with no active Modules resolve to 0% planned/actual rather than retaining stale prior values.
- Roll-up summary now returns orphan Task IDs and count for reconciliation. No sheet headers, IDs, or records are added or changed.
- Commit: `0cea0531983fc628c762267c3fb0810dcebb566b` (orphan Task classification); `f19c57e62b2bac584f44fde2afa07c91d1f5745e` (empty-parent behavior).
- Static checks: legacy orphan-as-direct filters absent; both weighting paths use validated grouping; empty Module and Project zero paths present; delimiter-balance check passed. No automated application test harness, JavaScript runtime, Apps Script runtime, browser, or live Sheets test was run.
- Remaining WBS-LEAF-03 work: execution-mode helper and guarded first/last-Task transitions; direct Activity-leaf progress update; Activity-only log review/application/idempotency/order checks; archive/restore/delete/reparent validation; all mutation recalculation triggers and audit consistency.


---


## WBS-LEAF-03 implementation increment — guarded execution-mode transitions (2026-12-18)

**Source commit:** `717d4effd545d9a8a8f5663292743c5b6b942bf3`  
**Changed source:** `Code.gs` (blob `81e7f6ca892f2aa7e8dc3c743858362568ba1e5f`)

- Added `withWbsExecutionMutationLock_()` to serialize the Task create/update and WBS archive/restore mutation paths under the Apps Script script lock. Nested database helpers retain their existing lock ownership behavior.
- Added `getActivityExecutionState_()` as the authoritative server-side Activity execution-mode helper. It counts only non-archived Tasks linked to the same Project and Activity; archived Activities and wrong-project references return no active execution state.
- Wrapped the public `apiSaveActivity()` Task create/update endpoint and `apiSetWbsRecordArchived()` endpoint so the full validation, persistence, audit and roll-up sequence runs under the same mutation guard.
- Task creation, same-Project reparenting, archive and restore now capture before/after Activity execution states and write an `WBS_EXECUTION_MODE_TRANSITION` audit event when the mode changes. The first Task is not initialized from the old Activity progress; the Activity leaf snapshot is retained in the audit record. When the last Task is archived, existing roll-up behavior preserves the last Task-derived Activity values as the new leaf starting value.
- Task creation/reparenting now rejects archived Modules/Activities; cross-Project Task migration is explicitly rejected. Task restoration requires its Module and (when present) Activity parent to be active and consistent.
- Module archive is blocked while active child Activities or Tasks remain. Activity archive is blocked while active Tasks remain. Task archive remains independent.
- Archive/restore of Module, Activity or Task now triggers Project progress recalculation. Repeating the same archive state is an idempotent no-op.
- No visible UI, sheet schema/header, ID format, role ceiling, or live data changed.

### Verification
- JavaScript syntax compilation using `new Function(source)` passed for `Code.gs`, `Database.gs`, and `Security.gs` (syntax check only; no Apps Script runtime).
- 5/5 isolated deterministic checks passed against the actual execution-state and transition-audit helper source using in-memory stubs: leaf mode with zero Tasks; Task-bearing mode with one active plus one archived Task; project mismatch rejection; archived Activity rejection; and audit only on an actual mode transition.
- Static source assertions confirmed exactly one public and one locked implementation for each wrapped endpoint, child archive guards, restore parent guards, transition audit marker, and recalculation call.
- No full integration test harness exists. No browser, Apps Script runtime, live Sheets, identity/role, concurrency, or destructive test was performed. Script-lock behavior has not been exercised in Apps Script.

### Remaining WBS-LEAF-03 work
- Activity-leaf direct progress update endpoint and Activity-only Progress Log approval/application, including same-log idempotency and stale/out-of-order protection.
- Guarded Activity (Sub_WBS) reparenting with consistent child Task parent references; Module/Activity save recalculation coverage.
- Permanent-delete historical-reference guards; remaining create/update/archive/restore/delete/reparent/weight/schedule recalculation triggers and audit completeness.
- Source-level regression coverage for weighting, status, transitions, archive/restore, reparent and log scenarios.

**Next action:** implement Activity-leaf progress and Activity-only Progress Log server behavior; do not begin WBS-LEAF-04 UI until WBS-LEAF-03 backend coverage is complete.

---

## WBS-LEAF-03 implementation increment — guarded Progress Log application (2026-12-18)

**Source commit:** `70e8cdffad177c95dc61c6f0041697e4e8946c34`  
**Changed source:** `Code.gs` (blob `11634ed33394d489d7c8e72daf52bb904d5e825f`)

- Wrapped the existing `apiSaveProgressLog` and `apiReviewProgressLog` public endpoints in the shared WBS execution mutation lock; existing client-facing function names and parameters remain unchanged.
- Changed Progress Log submission to evidence-only behavior. The save endpoint no longer writes Task/Activity progress or recalculates the Project, even when the legacy `applyToSchedule` argument is supplied. Application is handled only by the separate review endpoint after `Progress.approve` authorization.
- New Activity-only Progress Logs (nonblank `Sub_WBS_ID`, blank `Activity_ID`) are accepted only while that Activity is a leaf with no active Tasks. Existing logs remain historical evidence if Tasks are subsequently added.
- Added a shared approved-log application helper for both Task-scoped and Activity-leaf-scoped snapshots. It validates the current active parent chain; preserves the direct Module→Task compatibility path; applies Activity-only progress percentage/status/dates without writing quantity to the Activity record; and leaves an Activity-only log unapplied when the Activity has become Task-bearing.
- Added schema-neutral idempotency and date ordering using existing `Audit_Logs`: an already-applied `Log_ID` is not applied again, and an older dated cumulative snapshot cannot replace a later applied snapshot for the same execution target. Successful applications record target type/ID and Log_Date in the existing audit Updated_Value. A roll-up failure is separately audited and surfaced; Apps Script/Sheets are not treated as transactional.
- No sheet columns, IDs, role ceilings, UI, or live data were changed.

### Verification
- JavaScript source syntax compilation using `new Function(source)`: passed.
- 9/9 deterministic isolated checks passed against the committed helper source with in-memory stubs: prior-application detection, latest target date selection, target isolation, unknown Log_ID handling, Task snapshot application, Activity-leaf application without quantity mutation, Task-bearing Activity-only log preservation, duplicate-application rejection, and stale-snapshot rejection.
- Static assertions passed for both public lock wrappers, submission-only behavior, Activity-leaf submission guard, review-only application, audit-backed idempotency/date ordering, direct Module→Task compatibility, and Activity quantity preservation.
- These are source-level and isolated helper checks only. No Apps Script runtime, live Sheets, identity/role, browser, concurrent execution, or deployment test was performed.

### WBS-LEAF-03 remaining
- Guarded direct Activity-leaf progress update endpoint.
- Guarded `apiSaveSubWbs` Activity reparenting with consistent child Task Module references and recalculation.
- Permanent-delete protection for historical Progress_Updates/dependency references.
- Remaining Module/Activity/Task mutation recalculation and audit coverage, plus broader source-level regression coverage.
- WBS-LEAF-04/05/06 remain not started. WP-UX01–WP-UX06 remain closed/frozen; do not reopen UX work or begin WBS UI work yet.

**Next action:** implement the privileged, project-scoped direct Activity-leaf progress endpoint under the shared mutation lock, preserving Task-bearing read-only behavior and existing progress/status semantics. Then continue Activity reparent/delete guards and remaining recalculation coverage.

**Repository checkpoint at source commit:** branch `pms-modernization/workspace-actions-and-compact-forms`; source commit `70e8cdffad177c95dc61c6f0041697e4e8946c34` (2026-12-18T13:25:14Z); `main` baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison at checkpoint reported 350 ahead / 0 behind. No other development branch was found (branch listing pagination completed).


## WBS-LEAF-03 implementation increment — guarded leaf Activity progress (2026-12-18)

**Source commit:** `6f19cd1c25d4a0f02b5e69539eaee74696771a82`  
**Changed source:** `Code.gs` (blob `00394554eec35f3bcc481ecd03da8019ab3b479f`)

- Added the server endpoint `apiUpdateLeafActivityProgress(projectId, subWbsId, updates)` for direct progress maintenance on a Sub_WBS Activity only while it has zero active Tasks.
- The endpoint executes under the shared WBS mutation lock, validates the current active Activity and parent Module in the requested Project, and uses the existing privileged WBS role/permission path (`assertPrivilegedWbsRole_(..., 'edit')`).
- Task-bearing Activities are rejected as derived/read-only; no Task progress is overwritten by an Activity-level edit.
- Supports only the approved leaf fields: Planned_Progress, Actual_Progress, Status, Actual_Start_Date, Actual_Finish_Date and Remarks. Progress values are validated to 0–100; supplied dates must be valid YYYY-MM-DD calendar dates. No schema/header or quantity fields were added.
- The update is recorded in existing Audit_Logs, followed by Project roll-up recalculation. If roll-up fails after persistence, a separate failure audit is written and the error is surfaced; no transaction guarantee is claimed.
- Existing APIs and UI were not changed; this endpoint is backend-only and is not yet wired to the Activity editor or Gantt.

### Verification
- Full `Code.gs` source compiled with JavaScript `new Function(source)`: passed.
- Static pre-commit assertions passed for unique endpoint insertion, shared lock, privileged permission, leaf-mode guard, 0–100 validation, date validation, roll-up call, audit action and schema/quantity neutrality.
- No Apps Script runtime, live Sheets, identity/role, browser, concurrency, or deployment test was performed. No isolated behavioral test was claimed for this increment.

### WBS-LEAF-03 remaining
- Guard `apiSaveSubWbs` with the shared mutation lock; safely reparent its child Tasks' Module references, preflight manual-weight constraints, audit and recalculate affected parents.
- Protect permanent deletion against Progress_Updates/dependency references and active children.
- Complete mutation-triggered recalculation and audit coverage across Module/Activity/Task save, archive, restore, reparent, delete, weights, schedule edits and progress updates.
- Add broader zero-cost source-level regression coverage before WBS-LEAF-03 closure.

**Next action:** inspect and implement safe guarded Activity reparenting in `apiSaveSubWbs`; do not begin WBS-LEAF-04 UI until WBS-LEAF-03 backend and source-level regression coverage are complete.

**Repository checkpoint:** development branch `pms-modernization/workspace-actions-and-compact-forms`; source commit `6f19cd1c25d4a0f02b5e69539eaee74696771a82`; `main` remains protected and untouched. The current branch was verified as the only development branch (branch search pagination complete).

## WBS-LEAF-03 implementation increment — guarded Activity reparenting (2026-12-18)

**Source commit:** `9a077aa3015667f489c34d0de70ce6d38fa8040d`  
**Changed source:** `Code.gs` (blob `9c3bb8c19c0d651c324ca262bdc049b3965cf310`)

- Wrapped `apiSaveSubWbs(payload)` in the shared WBS execution mutation lock; the implementation now runs through `apiSaveSubWbsLocked_`.
- Saving an Activity requires its target Module to exist in the same Project and be active. Existing Activity IDs and the existing save API/payload shape are preserved.
- On same-Project Activity reparent, all child Task records referencing that Activity (including archived historical Tasks) are checked for consistent Project/old-Module references, then their `Main_WBS_ID` is synchronized to the new Module. Task IDs, Activity IDs, Task history and dependencies remain unchanged.
- Activity and child Task reference changes are audited using existing Audit_Logs. The Activity reparent uses `REPARENT_SUB_WBS`; each child Task reference uses `REPARENT_TASK_WITH_ACTIVITY`.
- A best-effort compensation restores child Task Module references if the Task batch is incomplete or the Activity save fails. Compensation failures are separately audited. This is not an Apps Script/Sheets transaction and no atomicity guarantee is claimed.
- For `Manually Approved WBS Weights`, a preflight simulates the post-reparent active hierarchy and rejects invalid or non-100% allocations; no automatic reweighting or normalization is performed. Other existing progress methods retain their weighting basis.
- Activity create/update/reparent now triggers Project roll-up recalculation. A roll-up failure after persistence is audited and surfaced rather than reported as success.
- No sheet headers, schema, IDs, role policy, Task workflows, or UI were changed.

### Verification
- Full `Code.gs` compiled with JavaScript `new Function(source)`: passed.
- Static assertions passed for lock wrapper, active target Module, child Task consistency checks and reference synchronization, manual-weight preflight, audit, roll-up and schema neutrality.
- Deterministic isolated helper checks against the committed source passed for: non-manual weighting bypass; manual zero-weight reparent with valid sibling totals; and rejection of a nonzero reparent that would break old-Module allocation totals.
- No Apps Script runtime, live Sheets, identity/role, browser, concurrency, or deployment test was performed. No live data was changed.

### WBS-LEAF-03 remaining
- Protect permanent deletion against Progress_Updates/dependency references and active or archived children/history.
- Complete recalculation/audit coverage for Module save, Task save and remaining progress/log mutation paths; inspect Progress Log review/application for authorization, leaf-mode, idempotency and out-of-order snapshot rules.
- Add broader zero-cost source-level regression coverage before WBS-LEAF-03 closure.

**Next action:** inspect permanent WBS deletion and Progress Log approval/application paths, then implement the next guarded backend increment. Do not begin WBS-LEAF-04 UI before WBS-LEAF-03 backend and source-level regression coverage are complete.

**Repository checkpoint:** development branch `pms-modernization/workspace-actions-and-compact-forms`; source commit `9a077aa3015667f489c34d0de70ce6d38fa8040d`; `main` remains untouched.

## WBS-LEAF-03 implementation increment — permanent-delete history guards (2026-12-18)

**Source commit:** `9bf71b225e39d0da035de2fee3c9b41d3c28d2b5`  
**Changed source:** `Code.gs` (blob `f4c4d297db074b38de0ece47e84cf93bb0418fc8`)

- Wrapped `apiDeleteWbsRecord` in the shared WBS execution mutation lock and moved its implementation to `apiDeleteWbsRecordLocked_`.
- Module permanent deletion is blocked while any Activity, Task, or Progress Log references the Module.
- Activity permanent deletion is blocked while any child Task or Progress Log references the Activity.
- Task permanent deletion is blocked while any Progress Log or schedule dependency references the Task. Dependency references are checked regardless of active/inactive state so historical dependency records are not orphaned.
- Existing archive workflows remain the safe retention path. Successful permanent deletion now triggers Project roll-up recalculation; roll-up failure is recorded in existing Audit_Logs and surfaced to the caller.
- No schema/header, ID, role policy, UI, or live data changes were made.

### Verification
- Full `Code.gs` compiled with JavaScript `new Function(source)`: passed.
- Static assertions passed for lock wrapper, all three Progress Log reference guards, dependency-history guard, recalculation and failure audit.
- No Apps Script runtime, live Sheets, identity/role, browser, concurrency, or deployment test was performed. No live data was changed.

### WBS-LEAF-03 remaining
- Complete Module save/weight mutation behavior without breaking the manual-weight workflow; inspect all remaining Task save and Gantt quick-update recalculation/locking paths.
- Add focused source-level tests for Progress Log application authorization, leaf-mode transition, idempotency and stale cumulative snapshots; current source paths were inspected and existing review/apply separation is retained.
- Add broader zero-cost source-level regression coverage before WBS-LEAF-03 closure.

**Next action:** audit the remaining progress/schedule mutation entry points and the Module save path; preserve the manual allocation rule that sibling weights must total exactly 100% and must never be auto-normalized.

**Repository checkpoint:** development branch `pms-modernization/workspace-actions-and-compact-forms`; source commit `9bf71b225e39d0da035de2fee3c9b41d3c28d2b5`; `main` remains untouched.

## WBS-LEAF-03 implementation increment — guarded Gantt quick updates (2026-12-18)

**Source commit:** `262d1ce5901840b7b741ce6e896daba139774140`  
**Changed source:** `Code.gs` (blob `88a2666c5ee379808b01ff36043e32f3065b1978`)

- Wrapped `apiQuickUpdateGanttActivity` in the shared WBS execution mutation lock and moved its implementation to `apiQuickUpdateGanttActivityLocked_`.
- The locked implementation re-reads the Task, rejects missing/archived Tasks, and validates that its Module and optional Activity parents exist, belong to the same Project, and are active/consistent before writing.
- Progress values supplied by the quick-update endpoint are now explicitly constrained to numeric 0–100 values; blank status values are rejected. Existing date, status, critical-path, audit and project-roll-up behavior is retained.
- The existing function name, argument shape, return shape, Gantt UI call, sheet schema, record IDs, and authorization policy are unchanged.

### Verification
- Full committed `Code.gs` parsed with JavaScript `new Function(source)`: **PASS**.
- Eight source assertions passed: lock wrapper, single locked implementation, active Task guard, Module ownership, Activity ownership, progress bounds, Project roll-up, and existing Gantt audit action.
- These are syntax/static source checks, not Apps Script runtime, browser, concurrency, or live Sheets tests. No live data was changed.

### WBS-LEAF-03 remaining
- Inspect and safely address Module save mutation consistency while preserving multi-record manual-weight reallocation semantics.
- Complete the Progress Log review/application audit and deterministic source-level regression coverage for authorization, leaf-mode transition, idempotency and stale cumulative snapshots.
- Audit remaining schedule/progress mutation entry points and add broader zero-cost source-level regression checks before closing WBS-LEAF-03.

**Next action:** inspect the Module save and Progress Log apply paths in full; do not add a per-record manual-weight recalculation that rejects valid staged reallocations. Do not begin WBS-LEAF-04 UI until backend behavior and source-level regression coverage are complete.

**Repository checkpoint:** source commit `262d1ce5901840b7b741ce6e896daba139774140`; `main` remains protected and untouched.


## WBS-LEAF-03 implementation increment — audit non-applied approved Progress Logs (2026-12-18)

**Source commit:** `864331f0959c0bf7733fa7858231e1e668ec9eaa`  
**Changed source:** `Code.gs` (blob `e05c0ca165ce58f9e62ec6daac397face55cb519`)

- The approval endpoint already separated review from submission and only invokes schedule application after server-side `Progress.approve` authorization. The application helper returns explicit non-application outcomes for stale snapshots, duplicate Log_ID application, inactive/missing targets, invalid parent chains, and Activity-only logs whose Activity has become Task-bearing.
- Added a durable `SKIP_PROGRESS_LOG_APPLICATION` audit entry whenever an approved log was explicitly requested for application but the helper reports that it was not applied. The audit retains the log's reviewed snapshot and records the result reason, target type/ID where known, stale indicator, and latest applied date where applicable.
- The approved log remains historical evidence; this change does not force application, rewrite the target, change the Progress_Updates schema, or alter the API response shape. Successful application and existing `APPLY_PROGRESS_LOG` idempotency/order records are unchanged.

### Verification
- Full modified `Code.gs` parsed with JavaScript `new Function(source)`: **PASS**.
- Six targeted source assertions passed: unique skip-audit path, reason capture, target capture, stale/latest-date capture, conditional execution only for non-applied outcomes, and unchanged review response shape.
- Source inspection confirmed the UI's Save call remains separate from the explicit `apiReviewProgressLog` action; the save endpoint's `applyToSchedule` argument is not used to mutate execution records. No live data was changed.
- No Apps Script runtime, live Sheets, browser, concurrency, or identity/role test was performed.

### Module save finding / deferred decision
- `apiSaveMainWbs` still has no shared mutation lock or roll-up trigger. Its `WBS_Weight` is a roll-up input under the manually approved weighting method.
- A per-record recalculation/strict 100% validation is not safe to add without a defined batch reallocation workflow: a legitimate redistribution of sibling Module weights can pass through an intermediate state whose total is not 100%. Do not auto-normalize, reject an intermediate step, or introduce a new API/UI workflow without first tracing the current weight-edit experience and approval semantics.
- Next step is to inspect the existing project weight configuration, every Module weight editor/caller, and the exact roll-up engine implementation before choosing a safe locked/batched mutation contract.

### WBS-LEAF-03 remaining
- Resolve Module save locking/recalculation with a safe manual-weight editing contract.
- Audit the remaining schedule/progress mutation endpoints and verify approval/application authorization, leaf-mode behavior, idempotency, and stale snapshot handling with deterministic source-level checks.
- Add broader zero-cost regression coverage before WBS-LEAF-03 closure. Do not begin WBS-LEAF-04 UI until backend behavior and source-level coverage are complete.

**Repository checkpoint:** source commit `864331f0959c0bf7733fa7858231e1e668ec9eaa`; `main` remains untouched.


## WBS-LEAF-03 implementation increment — shared mutation lock coverage (2026-12-18)

**Implementation commits:** `662fd78b63613454a114b076448fa0a8e558b7c0` and `f3a8cdcc1c89c2f9d262970c4baace8f9f84b32c`.

- `apiSaveMainWbs` now serializes Module create/update with all existing WBS execution mutations through `withWbsExecutionMutationLock_`; the previous save implementation is preserved in `apiSaveMainWbsLocked_`.
- `apiRecalculateWeightedProgress` now holds the same lock across optional `Progress_Method` update, Project roll-up and audit write through `apiRecalculateWeightedProgressLocked_`.
- No schema, IDs, payloads, public signatures, response shapes, audit actions, UI handlers or weighting semantics changed.
- No Module save-triggered recalculation was added. The current UI performs individual Module saves, while manual weighting requires active sibling Module weights to total exactly 100%; automatic recalculation/validation after each individual save would reject a legitimate staged redistribution. No auto-normalization was introduced.

### Verification
- Full `Code.gs` and `Database.gs` syntax parsing with `new Function(source)`: **PASS**.
- Targeted static assertions for both lock wrappers, locked implementation uniqueness, preserved response/audit contracts and absence of premature Module-save recalculation: **PASS**.
- No Apps Script runtime, live Sheets, browser or concurrency test was performed.

### Remaining
- Project Register updates `Progress_Method` through `apiUpdateProject`, a separate direct-write path that is not yet serialized or followed by roll-up. Inspect and resolve this path without breaking manual-weight staging.
- Complete remaining schedule/progress mutation audit and dependency-free deterministic regression coverage before WBS-LEAF-03 closure.


## WBS-LEAF-03 — Project weighting-method path reconciled (2026-12-18)

- `apiUpdateProject` is now serialized with the shared WBS execution mutation lock. When `Progress_Method` actually changes, the endpoint recalculates the Project under that lock before success is returned.
- A failed method-change roll-up restores the prior method and records `ROLLBACK_PROGRESS_METHOD_CHANGE` in existing `Audit_Logs`. The same compensating recovery now protects `apiRecalculateWeightedProgress`.
- Commits: `56ffee2100110274034d444710441ebc0d7dda3e`, `3dfc2da7bb50da0df85af3f519e208db3a4691c8`.
- `Code.gs` syntax and targeted source assertions passed. No runtime/live Sheet test; compensating writes are not transaction guarantees. Other Project Register fields may already have persisted if a method-change roll-up fails.

**Next:** finish the mutation-entry-point audit and deterministic source-level regression coverage. WBS-LEAF-04 remains blocked until WBS-LEAF-03 backend closure.


## WBS-LEAF-03 — baseline snapshot consistency and authorization audit (2026-12-18)

- `apiCreateProjectBaseline` now holds the shared WBS mutation lock across schedule reads, snapshot creation, persistence and audit (`2933b2c1fb4062746666a767fb038fc50377e8f8`).
- Project Register `Progress_Method` changes now additionally require `WBS_Schedule.edit`; the existing `Projects.edit` requirement remains. Roll-up audit uses the WBS-authorized context; permission/roll-up failure restores the previous method (`5425110e04e7012eaefd8ed2e4b2cbce1d8078d6`).
- Reviewed all WBS execution mutation endpoints: Activity/Task save, leaf Activity progress, archive/restore/delete, Module save, Gantt quick update, Progress Log submit/review, weighted recalculation and baseline snapshot capture are serialized under the shared lock. The fixed-depth compatibility endpoint performs no write.
- No repository-local test harness or package manifest exists. Next: create dependency-free deterministic source-level regression coverage and complete WBS-LEAF-03 closure review. No runtime/live Sheet verification was performed.


## WBS-LEAF-05 — dependency-free regression artifact started (2026-12-18)

Added `tests/wbs_leaf_regression.test.js` using Node built-ins only (`node:test`, `assert`, `vm`, `fs`). It covers execution-mode classification, status/empty-parent behavior, lock coverage, method-change authorization/rollback, manual weights, Progress Log approval/idempotency/staleness/leaf-mode safeguards, and orphan handling. Intended command: `node --test tests/wbs_leaf_regression.test.js`.

The test file parses, and 22 targeted source assertions plus isolated leaf/task-bearing/status helper execution checks passed in the available tool runtime. The complete Node test runner was not executed: the container could not resolve GitHub to obtain a repository checkout. This is explicitly Not Run, not Pass. WBS-LEAF-05 and WBS-LEAF-03 remain open pending full execution and additional coverage review.


## 2026-12-18 — WBS-LEAF-05 GitHub-native test execution

- Added one dependency-free regression case for Progress Log submit/review separation, evidence-only submission, Team Member ownership and reviewed-record protection.
- Added `.github/workflows/wbs-leaf-regression.yml` to run the Node built-in test suite on relevant changes to the approved development branch. No external packages or secrets are required; GitHub-hosted runner use is limited to a five-minute job.
- Workflow run `50311978906` is queued. Test status remains **Pending** until its final result and logs are inspected.
- WBS-LEAF-03/WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked until backend contract and regression evidence are complete.


## 2026-12-18 — GitHub Actions result

- GitHub Actions run `50311978906` completed successfully: `node --test tests/wbs_leaf_regression.test.js` — **12 passed, 0 failed, 0 skipped**. The job steps and full log were inspected. The initial runner limitation is resolved; broader regression scenarios remain before WBS-LEAF-05 closure.


2026-12-18 — WBS regression expansion

- Regression suite now contains 16 tests. GitHub Actions run `50312778982` passed: **16 passed, 0 failed, 0 skipped** (Node 20; 54.06 ms test duration). It includes automatic/manual Task-bearing→leaf snapshot retention, archive/restore transition audit, Activity reparent consistency/compensation source checks, and Module staged-weight behavior.
- Clarification of the Module-save item: `apiSaveMainWbs` is protected by the shared mutation lock, but intentionally does not recalculate after each individual save. The current editor is single-record; manually approved sibling weights can require staged redistribution. Per-save recalculation would reject intermediate totals and no automatic normalization is allowed. Keep this as a documented contract limitation until a batch-edit workflow is designed; do not change silently.
- WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked pending backend closure.


2026-12-18 — Progress Log application-failure audit

- Closed a source-audit gap: exceptions during an approved Progress Log's schedule application now produce `PROGRESS_LOG_APPLICATION_FAILED` in existing Audit_Logs, including the requested/applied flags and original error. The original error is rethrown; audit-write failure does not mask it. Approval remains a review decision and the log remains evidence; no transaction guarantee is claimed.
- Commits: `6b38fa1a9435298b0a9a7c5395ecfc1f2254c7af` (Code.gs); `7a3e1d085ac7fb87942d2da78757d21d412938dd` (regression test).
- GitHub Actions run `50313284976`: **17 passed, 0 failed, 0 skipped**; Node 20, 93.04 ms. Full TAP output inspected.
- WBS-LEAF-03/05 remain open; continue authorization and failure-recovery audit. WBS-LEAF-04 remains blocked.


2026-12-18 — Project archive hierarchy guard

- Project archive/restore now runs under the shared WBS mutation lock. Archive is rejected while any child Module, Activity or Task is active; no cascade occurs. Existing Project permission and archive/restore audit actions are preserved. Restore remains available.
- Commits: `20cc9ea566875c2a0e0ac1593cfa4d85703a077e` (source), `9a4c875f5fb6436bac06fec2551d62a9df59172b` (test), `56b07c0033277ee0c8d5b61978e83f0786362e21` (source comment).
- GitHub Actions run `50314128988`: **18 passed, 0 failed, 0 skipped**; Node 20; 74.25 ms. TAP output inspected.
- Next source audit: Task save plus predecessor-dependency synchronization partial failure. Keep WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked.


## 2026-12-18 — WBS-LEAF-03 partial Task-save failure handling

Inspected `apiSaveActivityLocked_`: Task persistence precedes predecessor-dependency synchronization and Project roll-up. Because these are separate Sheets writes, a later failure can leave a partial save. Added an existing-`Audit_Logs` breadcrumb (`ACTIVITY_SAVE_PARTIAL_FAILURE`) with stage/completion flags and original error; original failure is rethrown and secondary audit failure cannot mask it. Added two dependency-free regression cases. Source commit `26610289eb169754a6f4230a86c7a2da092d3c78`; tests commit `778a665b035305a73a9d4ac85f323ac1fe00ab48`; Actions run `50314732332` verified 20/20 passing from checkout SHA `778a665b035305a73a9d4ac85f323ac1fe00ab48`. This is audit/reconciliation visibility only, not rollback or a Sheets transaction. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked. Next: assess dependency schema/history and safe compensation, then audit Gantt quick-update/baseline restore failure paths.

### CI confirmation — 2026-12-18

The second push-triggered run `50314768666` for test commit `778a665b035305a73a9d4ac85f323ac1fe00ab48` has completed successfully. Its job log confirms **20 passed, 0 failed, 0 skipped** (Node 20; 62.23 ms). This supersedes the earlier pending status for that run; no additional source change was made.

## 2026-12-18 — Dependency model and Gantt quick-update failure audit

- Re-read the dependency schema and traced all repository-local writers/readers. `Schedule_Dependencies` stores `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, and `Remarks`; legacy Activity predecessor fields are retained for compatibility. Runtime Task save is the only Code.gs dependency mutation path found; Database.gs has the idempotent legacy-field migration writer. Readers include WBS/Gantt retrieval, cycle detection, Task deletion protection, baseline capture and roll-up dependency filtering. Removed links are soft-deactivated, not deleted; existing matching links are reactivated/updated, preserving dependency IDs/history. No schema change or destructive cleanup was introduced.
- Confirmed Task-save failure audit from prior increment is necessary because a dependency update can fail after the Task row has persisted. No safe automatic compensation was introduced: restoring multiple dependency rows after an uncertain Sheets write could itself fail and could overwrite a concurrent/historical change. Existing stage audit plus manual reconciliation remains the safer documented boundary.
- Audited `apiQuickUpdateGanttActivityLocked_`: it updates the Task row then recalculates Project roll-up. A roll-up failure previously propagated without a Gantt-level partial-write audit. Added `GANTT_UPDATE_PARTIAL_FAILURE` with Task/Project IDs, persistence stage, attempted-update payload, task-write and roll-up flags, and original error. The handler rethrows the original error if audit writing fails and only returns success from inside the guarded try after roll-up and normal success audit complete. This is audit/reconciliation visibility, not rollback.
- Source commits: `9bffc445c000f4b53dea0f16d2ed7b9b0df7fc8a` (initial Gantt failure audit) and `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (scope/return correction). Regression commit: `6cc698ca30355c99fd8bc3ffadaca326312531d1`.
- GitHub Actions run `50315425503` passed on source commit `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (20 tests; full run inspected). Run `50315459498` passed on test commit `6cc698ca30355c99fd8bc3ffadaca326312531d1`: **21 passed, 0 failed, 0 skipped**, Node 20; 80.68 ms. Job logs inspected.
- Remaining: inspect baseline capture partial insert/audit failure and the full remaining public mutation inventory. Keep manual-weight staged Module save limitation explicit. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. No merge/deployment/live Sheets mutation/paid service/runtime verification.

## 2026-12-18 — Baseline and remaining schedule mutation failure audit

- Added BASELINE_CREATE_PARTIAL_FAILURE handling for the immutable Project Baseline insert/audit sequence. The failure audit includes baseline ID/revision and stage flags; the original error is preserved and retry requires checking whether the ID/revision already exists.
- Added MAIN_WBS_SAVE_PARTIAL_FAILURE for Module row save followed by audit failure. Module saves remain serialized and intentionally do not recalculate after each individual save while manual sibling weights may be staged.
- Hardened leaf Activity and Activity(Sub-WBS) roll-up failure handling so a secondary audit-write error cannot mask the original roll-up error.
- Regression suite expanded to 27 tests. GitHub Actions run 50316898729 completed successfully: 27 passed, 0 failed, 0 skipped (Node 20; checkout SHA 89dbf52259efab3abaa02623ffae130229cba4ec). Prior baseline helper harness defect was corrected and the successful run's checkout/logs were inspected.
- Baseline snapshots are immutable capture records; no baseline restore endpoint exists in the current public API inventory.
- Continue the finite backend audit on Activity reparent batch/audit compensation, Sub-WBS partial persistence, weighted-method rollback/audit failures, and archive/delete roll-up exception auditing. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked; UX packages frozen. No runtime/live Sheets/deployment/merge/paid-service operations.

## 2026-12-18 — Activity reparent compensation hardening

- Activity reparent now guards child Task batch updates and per-Task audit writes. Pre-Activity failures trigger best-effort restoration of child Task Main_WBS_ID references, with changed-row count verification and explicit compensation/partial-failure audit events.
- If the Activity save throws, the implementation rereads the persisted Activity parent before compensating. It avoids speculative Task rollback when the Activity is already moved or its persisted state cannot be read.
- Regression suite: 32 passed, 0 failed, 0 skipped. GitHub Actions run 50318144486, Node 20, checkout SHA 7c0bb70925b09633c1e9d155e012478afed24bf0.
- Compensation is not transactional; unresolved state requires controlled reconciliation. Continue with Sub-WBS create/update failure, weighted-method rollback/audit failure and archive/delete roll-up failure paths.

## 2026-12-18 — Weighted rollback and archive/delete failure hardening

- Weighted Progress_Method rollback now records rollback and rollback-audit failures without masking the original roll-up error. Distinct user-facing errors identify whether the prior method was restored.
- WBS archive/restore now records staged partial failures across record persistence, primary audit, Project roll-up and execution-mode transition audit.
- WBS deletion now records delete/audit partial failures and preserves the original roll-up error if the secondary failure audit also fails.
- Regression suite: **38 passed, 0 failed, 0 skipped**, Node 20; Actions run 50318628455, checkout SHA 05e40f555604be76858b953d7228a3af6064e142.
- Next: Sub-WBS create/update partial persistence, initial Progress_Method uncertain-write behavior, final recalculation audit failure and Project archive/restore failure paths. Backend and regression packages remain in progress.


## 2026-12-18 — Activity create/update partial-failure audit

Added `SUB_WBS_SAVE_PARTIAL_FAILURE` handling to the non-reparent Activity create/update path. The audit captures CREATE/UPDATE, Activity and Project IDs, row-write/audit stage flags, attempted record and original error. Secondary audit failure does not mask the original error. Reparent handling and roll-up behavior are unchanged. This is reconciliation visibility, not rollback; inspect the Activity ID/row before retrying an uncertain insert/update. Source `2949b3115acc097dbfff5c9ef20cddde53cdbd95`; tests `3b1f892f821ed991e34262fb94430bfdaf9f68fc`; Actions run `50319766019` passed **40/40**, 0 failed, 0 skipped, Node 20, checkout SHA verified. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked. UX packages frozen; final user-led acceptance pending. Next: initial Progress_Method uncertain write, final recalculation audit failure, Project archive/restore partial persistence.


## 2026-12-18 — Progress_Method, weighted audit, and Project archive/restore hardening

Added three bounded failure-audit controls. (1) A failed initial `Progress_Method` write is followed by a best-effort Project reread and `PROGRESS_METHOD_CHANGE_WRITE_FAILED` classification (requested/previous/other/unknown); roll-up does not start and no speculative rollback occurs. (2) If weighted roll-up succeeds but `RECALCULATE_PROGRESS` audit fails, `WEIGHTED_RECALCULATION_AUDIT_FAILED` records the completed roll-up and original audit error; success is not returned. (3) Project archive/restore row-write uncertainty and primary audit failure now produce `PROJECT_ARCHIVE_PARTIAL_FAILURE` with requested/persisted state. Source commits `7330e17a`, `fee9320a`, `26eb29ea`; final tests `dd29a476`; Actions run `50321044293` passed **46/46**, 0 failed, 0 skipped, Node 20, checkout SHA verified. These are best-effort reconciliation breadcrumbs, not Sheets transactions or guaranteed rollback. WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked; UX packages frozen; final user-led operational acceptance remains pending.


## 2026-12-18 — Progress Log save/review partial-failure audit

- Audited the complete Progress Log submission and review paths. Both previously persisted or updated the `Progress_Updates` row and then wrote the primary audit entry without a stage-specific failure record if either step threw.
- Added `auditProgressLogMutationPartialFailure_` and existing-`Audit_Logs` events `PROGRESS_LOG_SAVE_PARTIAL_FAILURE` and `PROGRESS_LOG_REVIEW_PARTIAL_FAILURE`. Events capture operation stage, row-write attempted/completed flags, primary-audit completion, readable persisted-row snapshot where available, attempted record, and original error.
- A failed row write triggers a best-effort reread by `Log_ID`; an unreadable outcome is left explicitly unknown. A primary audit failure after a successful row write records the persisted row and does not proceed to review-triggered schedule application. Secondary audit failure never masks the original save/review error. No speculative rollback, retry, or transaction guarantee is claimed.
- Existing ownership, Project scope, Team Member edit ceiling, reviewed-log immutability, approval permission, evidence-only submission, and separate schedule-application behavior are preserved. No schema/header/API/ID/business-rule changes.
- Source commit: `97f52bf890d9ff8e4621c831009530e8a249c396`.
- Regression commit: `1786081ded2912da3602bc7d5bf1d8f8bafd0bc3`.
- GitHub Actions run `50322224431` completed successfully on exact checkout SHA `1786081ded2912da3602bc7d5bf1d8f8bafd0bc3`: **48 passed, 0 failed, 0 skipped**, Node 20; full TAP output and job checkout inspected. The source-push run `50322215318` also completed successfully.
- No live Apps Script/Sheets fault injection, browser acceptance, deployment, merge, paid service, or production data operation.

**Next bounded action:** continue the Project/Progress mutation inventory. Inspect `apiCreateProject` multi-write creation (Project row → creator assignment → primary audit), then `apiUpdateProjectLocked_` weighting-method authorization/write/rollback/audit ordering and final Project update audit. Also inspect the approved Progress Log application target-write → roll-up → final-audit sequence for any audit failure that could mask the original error or misstate whether application completed. Add only evidence-backed, dependency-free regression coverage. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked; WP-UX01–WP-UX06 remain frozen. Final browser, Apps Script runtime, live Sheets and identity/role acceptance remains reserved for the user and Not Tested.


## 2026-12-18 — Project Register and approved Progress Log application hardening

- Project Register weighting-method updates now read the current Project and perform the additional `WBS_Schedule.edit` authorization check **before any Project Register write**. A permission denial can no longer occur after unrelated Project fields have already been persisted.
- `apiUpdateProjectLocked_` now separates weighted roll-up failure from the later `RECALCULATE_PROGRESS` audit. Only an actual roll-up failure attempts to restore the previous `Progress_Method`; rollback and rollback-audit failures are recorded with the existing best-effort helper. If the roll-up succeeds but its primary audit fails, the completed roll-up is stage-audited and the previous method is not rolled back. Project row-write and final Project audit failures use `PROJECT_UPDATE_PARTIAL_FAILURE` with persisted state where readable.
- Project creation now generates the creator-assignment ID before the first write, then stage-guards the Project row, creator assignment and primary `CREATE_PROJECT` audit. `PROJECT_CREATE_PARTIAL_FAILURE` records the stage, attempted Project/assignment records and persisted Project/assignment snapshots where readable. No speculative deletion/rollback is attempted; partial creation must be reconciled before retrying.
- Approved Progress Log application now stage-audits execution-target write uncertainty, Project roll-up failure and final `APPLY_PROGRESS_LOG` audit failure using `PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE`. Target-write exceptions trigger a best-effort reread by target ID. The existing roll-up-failure audit is now best-effort and cannot mask the original roll-up exception. A final application-audit failure records that target persistence and Project roll-up completed; it does not claim the operation was rolled back.
- Existing Project and WBS permissions, Project update response shape, Progress Log approval/ownership rules, target validation, duplicate/stale snapshot guards, hierarchy semantics, weighting rules, and existing API identifiers are preserved. No sheet headers/schema, IDs, or business rules changed.
- Project Register update source commit: `0f6054d4d45acbaebb184f574977ba0fcd09e615`; tests corrected/finalized at `684c93297e2c873cbc30f668a844b40f6a76f252`. Actions run `50323199158`: **51/51 passed**, 0 failed, 0 skipped, exact checkout SHA verified.
- Project creation source commit: `e7c086e4e9a7707aace5cd0b1ff26043c4998b85`; test commit: `3b71571c4999361f33c7b66f1707863d75016cd3`. Actions run `50323412061`: **53/53 passed**, 0 failed, 0 skipped, exact checkout SHA verified.
- Progress Log application source commit: `b442728b4051e6194d2b0eca4c248d092f20bb71`; final test commit: `f7198064323866673641aa870319faf1477ad738`. Actions run `50323638753`: **55/55 passed**, 0 failed, 0 skipped, exact checkout SHA verified; full TAP summary inspected.
- These controls are best-effort audit/reconciliation across separate Google Sheets writes, not database transactions. No automatic rollback, retry idempotency, or guaranteed atomicity is claimed. A write exception with an unreadable persisted state remains unknown and must be reconciled before retrying.
- No live Apps Script/Sheets fault injection, browser acceptance, production mutation, deployment, merge, paid service, or main-branch modification.

**Next bounded audit:** continue inventorying remaining Project/Progress mutation paths and cross-check API callers for the new partial-failure behavior. In particular, inspect any Project Register create/update callers and confirm the returned Project object and approval/application messages remain consistent. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked; WP-UX01–WP-UX06 remain frozen. Final browser, Apps Script runtime, live Sheets and identity/role acceptance remains reserved for the user and Not Tested.



### Project/Progress API caller cross-check — 2026-12-18

- Static inspection of `index.html` confirms Project Register create/update share the same success callback and the server response shape remains `{ success: true, project }`; server exceptions flow to the existing failure callback. No caller contract adjustment was required.
- Progress Log review validates `res.success` and matching `Log_ID` before refreshing. Its failure callback currently displays an error but does not refresh the log list. Because approval can persist while schedule application fails, the displayed status may remain stale after such an error. **Deferred to the already-blocked WBS-LEAF-04 targeted UI alignment**, not treated as a new UX work package or WP-UX07. Until then, refresh and inspect the log's Approval_Status and Audit_Logs before retrying; do not infer that approval failed from the UI error alone.
- Progress Log submission currently refreshes after success; no UI behavior or API payload was changed in this source audit.


## 2026-12-18 — Progress Log skip-audit and leaf Activity progress hardening

- Progress Log approval can intentionally skip schedule application when its target is no longer eligible or a snapshot is stale. The `SKIP_PROGRESS_LOG_APPLICATION` audit write is now guarded. If it fails, best-effort `PROGRESS_LOG_SKIP_AUDIT_FAILED` records the Project/Log, skip reason, target, stale/latest-date context and original audit error. The original primary skip-audit exception is rethrown; approval remains recorded and no schedule update is claimed.
- Direct leaf Activity progress updates through `apiUpdateLeafActivityProgress` now reread the Activity after an uncertain row-write exception and write `LEAF_ACTIVITY_PROGRESS_PARTIAL_FAILURE` to existing Audit_Logs. A failure of the primary `UPDATE_LEAF_ACTIVITY_PROGRESS` audit after the Activity row has been saved is also recorded with the persisted Activity snapshot and explicit `Project_Rollup_Completed: false`; roll-up is not started after the primary audit fails. Original exceptions are preserved; no speculative rollback/retry.
- Source commits: skipped-application audit guard `d896fa428ff8bcffc3aadc6bae99aaf07ff0a7ce`; leaf Activity progress partial-write guard `a0e695ebed05a340945cfbaef8b0eb6173deb801`.
- Regression commits: `b575a3d45b76a0d5f32b5f3f4deb686b4e0dd6a7` and `99ca7c405b3c7d09990b044b498802fb5bfaf6c1`. GitHub Actions run `50324406634`: **57/57 passed**, 0 failed, 0 skipped; run `50324549242`: **59/59 passed**, 0 failed, 0 skipped. Exact test checkout SHA verified from the run log.
- These are source-level best-effort reconciliation controls over separate Sheets writes, not transactional guarantees. No sheet schema/header, ID, API payload, hierarchy, weighting, permission or approval rule changed.
- Static endpoint inventory reconfirmed that Project create/update/archive, Project baseline creation, Module/Activity saves, Progress Log save/review/application and leaf Activity progress have dedicated partial-failure handling or existing guarded stage audits. Generic Project Controls registry CRUD remains a separate module-level audit scope and was not changed in this WBS leaf pass.
- No browser acceptance, Apps Script runtime, live Sheets, live identity/role test, production mutation, deployment, merge, paid service, or `main` change. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked pending backend source-level completion. WP-UX01–WP-UX06 remain frozen; no WP-UX07.


## 2026-12-18 — Task save/dependency reconciliation and transition-audit stage

- Continued source-level mutation inventory across Project, Module, Activity, Task, Progress Log, baseline, archive/restore and roll-up endpoints. The Task save endpoint (`apiSaveActivityLocked_`) already emitted `ACTIVITY_SAVE_PARTIAL_FAILURE`, but its flags did not distinguish a successful Task-row write from its primary audit, and the audit omitted the persisted Task/dependency state needed to reconcile a partial dependency synchronization.
- Added explicit `Activity_Save_Completed` and `Activity_Primary_Audit_Completed` flags and a separate `ACTIVITY_PRIMARY_AUDIT` stage. On any Task-save/dependency/roll-up/transition-audit failure, the handler now best-effort rereads the Task and all related dependency rows (active and inactive) for that successor and includes clean snapshots/readability flags in the existing partial-failure audit. It does not retry or compensate dependency writes speculatively; the original exception remains authoritative.
- The Task save path now separately marks `EXECUTION_MODE_TRANSITION_AUDIT`, including started/completed flags. A failure after the Project roll-up therefore records that the roll-up completed while the execution-mode transition audit did not.
- Source commits: Task/dependency reconciliation `e23e058f1ffab6b2484118223bbe184b7522eff2`; transition-audit stage `b5b0cd03a701356c74455d06403b9a09025ddd5c`.
- Regression commits: `605f31ad3ed182432ce9202ac9a36b4afb75f618` (61/61 passed) and `b69982a870b5ec32474f0e44910f5af527619d28` (62/62 passed, 0 failed, 0 skipped). An earlier intermediate run exposed one overly broad test assertion that searched the Task endpoint for a field emitted by its audit helper; the assertion was corrected to inspect both endpoint and helper. The final run checked out the exact latest test SHA.
- These changes only improve stage classification and reconciliation evidence in the existing Audit_Logs; no database headers/schema, IDs, API success payloads, hierarchy, weighting, authorization, business rules or dependency semantics changed.
- Source inventory still distinguishes WBS execution paths from separate Project Controls registry CRUD, Weekly Reports, Team Workload, Procurement and Financial modules. Those are not being silently absorbed into this WBS leaf scope. No new UX work package was created.
- No browser acceptance, Apps Script runtime, live Sheets, live identity/role test, production mutation, deployment, merge, paid service, or `main` change. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress pending completion of the remaining source-level cross-module/roll-up consistency review; WBS-LEAF-04 remains blocked until that backend audit is complete. WP-UX01–WP-UX06 remain frozen.

## 2026-12-18 — Module-to-Project roll-up consistency correction

- The source-level roll-up caller audit found that `apiSaveMainWbsLocked_` persisted and audited Module create/update operations but never invoked Project recalculation. This left Project-level progress potentially stale after Module edits under non-manual weighting methods.
- Updated Module save behavior: for every weighting method other than `Manually Approved WBS Weights`, the save now invokes the existing `recalculateProjectProgressEngine_` under the existing WBS mutation lock. Manual sibling-weight edits continue to be staged without automatic recalculation so intermediate allocations are not rejected or normalized; the explicit weighted-recalculation operation remains the validation/application point.
- If the post-save roll-up fails, the existing `MAIN_WBS_SAVE_PARTIAL_FAILURE` audit now records the `PROJECT_ROLLUP` stage, save/audit/roll-up completion flags, best-effort reread of the persisted Module, and the original error. Secondary audit failure cannot mask the original roll-up exception.
- Preserved the existing Module API success response shape `{ success: true, mainWbs }`; no new sheet columns, schema changes, IDs, permission changes, weight normalization, or weighting-method semantics were introduced.
- Added deterministic regression coverage for standard-method recalculation, manual-weight staging without automatic recalculation, and best-effort roll-up failure audit evidence. GitHub Actions run **50330677929** succeeded on exact test commit `3ebd6c31b57f99e48bdf4c5912fa1c3f7d0cbdb1`: **64 passed, 0 failed, 0 skipped**.
- This closes the identified Module-save-to-Project-roll-up gap at source level. It does not complete the entire WBS-LEAF-03 audit: continue checking roll-up callers, project/portfolio/report consumers, and any cross-module derived-value discrepancies before unblocking WBS-LEAF-04. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked. WP-UX01–WP-UX06 remain done/frozen; do not create WP-UX07.
- No Apps Script runtime, browser acceptance, live Sheets/identity verification, production mutation, deployment, merge, paid service, or `main` change was performed.

## 2026-12-18 — Executive dashboard progress-source consistency

- Cross-module consumer audit found `apiGetExecutiveDashboardData` populated each project's `Latest_Progress` from the last row in `Progress_Updates` (`Completion_Pct` / `Progress_Pct`). That is a submitted-log snapshot, not necessarily the currently approved, Task-aware WBS roll-up. Unreviewed, rejected, stale or superseded log rows could therefore make the Executive Portfolio Dashboard and executive report disagree with the Project Register / Project Overview progress.
- Changed `Latest_Progress` to read the project's persisted `Overall_Actual_Progress`, which is maintained by the WBS recalculation engine. The separate `Progress_Logs_Count` remains a count of log history and is unchanged; Progress Log approval and history semantics were not altered.
- `apiGetPortfolioData` already uses `Overall_Actual_Progress` / `Overall_Planned_Progress` for portfolio KPIs. `apiGetProjectOverviewData` already returns Project-level persisted progress and stored Module/Activity/Task progress. The Project Overview report builder consumes those values. No UI change was needed in this pass.
- Added a deterministic regression assertion that Executive Dashboard `Latest_Progress` is sourced from `Overall_Actual_Progress`, while Progress Log counts remain separate. GitHub Actions run **50331585320** succeeded on exact test commit `d2449d48db87869fdd6c80895aa8e66242035c65`: **65 passed, 0 failed, 0 skipped**.
- This resolves the identified executive-dashboard discrepancy at source level. Continue checking remaining report/export and hierarchy consumers for any progress values sourced from unreviewed logs or stale snapshots; do not infer complete cross-module consistency from this one correction.
- WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked until the backend consumer audit is complete. WP-UX01–WP-UX06 remain done/frozen; no WP-UX07.
- No browser acceptance, Apps Script runtime, live Sheets/identity verification, production mutation, deployment, merge, paid service, or `main` change was performed.


## 2026-12-18 — Project Progress report source alignment and WBS handoff

- Re-read all seven required tracking/contract files and verified the approved branch before this continuation. The active branch is pms-modernization/workspace-actions-and-compact-forms; HEAD at the beginning was a95804db2dc47943491538ef586177ea6558e504 (2026-12-18T15:54:03Z), main remains 0f1439266b090af71eee4bc06fc8c67f4da7bce7, comparison 575 ahead / 0 behind, and paginated branch discovery returned exactly the two branches main and the approved development branch.
- Completed the remaining report/export progress-source review. Portfolio KPIs use Project Overall_Actual_Progress / Overall_Planned_Progress; Executive Dashboard and its generated report use the persisted Project WBS roll-up; PMO digest derives from that executive read model; Project Overview and the hierarchical WBS print/export use persisted Project, Module, Activity and Task progress. Weekly Reports retain authored historical snapshots by design. Scoped CSV exports are Project, workload, procurement and financial datasets, not a current-progress calculation.
- Confirmed apiGetProjectModuleReportData('Project Progress') intentionally returns Progress_Updates rows as a historical detailed register, but the report overview previously omitted the current WBS roll-up. This could visually conflate submitted log snapshots with current progress. The endpoint now adds an additive currentProgress object (planned, actual, configured method and source) for the Project Progress report only. Existing records, project identifiers, permissions and request parameters are unchanged.
- Updated the Project Progress print/export overview to show current planned/actual Project WBS progress and its method, and explicitly label the detailed Progress Log register as historical evidence. No historical log values are rewritten or reinterpreted.
- Added two dependency-free regression tests for the API's current-versus-historical separation and the print report's explanatory labels. GitHub Actions run 50333096759 succeeded on exact checkout SHA f720283c5b75d95e561a9b246db19e9c6bf78be8: 67 passed, 0 failed, 0 skipped, Node 20. The source-only Actions run for the API commit 54bc974833629795143b407398315cd1526bb11e also succeeded. The test job log confirmed the checkout SHA and TAP summary.
- Report/export source audit is complete for this pass. Backend WBS-LEAF-03 implementation and source-level consumer audit are complete; WBS-LEAF-04 is now unblocked and in progress for the remaining targeted Activity editor, Daily Progress Log, Gantt and approval-failure refresh alignment. WBS-LEAF-05 remains in progress for broader regression/reconciliation coverage; 67 passing tests are not a claim of full acceptance.
- WP-UX01–WP-UX06 remain Done and frozen. No WP-UX07, branch creation, merge, main change, deployment, paid service, live Sheets mutation, account/role change, destructive test, browser acceptance or Apps Script runtime verification occurred. Final browser, actual Apps Script runtime, live Google Sheets and identity/role acceptance remain reserved for the user's final stage and Not Tested.

**Next concrete action:** inspect the exact current Activity editor, Daily Progress Log and Gantt callers against the now-complete backend execution-mode contract; implement only the remaining WBS-LEAF-04 targeted UI/API alignment, preserving existing Task workflows and API contracts. In particular, show leaf Activity progress controls only when no active Tasks exist, show Task-derived Activity progress read-only when Tasks exist, support Activity-leaf log selection without a dummy Task, and refresh/reconcile the log list after an approval/application error without implying approval was rolled back. Keep all changes on the approved branch and add regression coverage before proceeding.


## 2026-12-18 — WBS-LEAF-04 Activity editor and Daily Progress Log alignment

- Re-read the seven required programme/contract documents, verified the approved branch, full pagination and main comparison. Starting HEAD was 83701e170e8a6ee6b23cb57125b4af7a20bf9732; main was 0f1439266b090af71eee4bc06fc8c67f4da7bce7; comparison was 585 ahead / 0 behind; only main and the approved development branch exist.
- Activity editor source review found that the Sub-WBS form exposed only structural fields and omitted the Activity's planned/actual progress, status, actual dates and remarks. The server record already supports these fields, but the form did not submit them. Added the six fields to the existing Activity editor. Leaf Activities can edit them; when one or more active Tasks exist, the values are disabled and the editor explains that Task records own execution. The form omits these disabled fields from the Task-bearing save payload.
- Added server-side `assertActivityExecutionModeAllowsProgressEdit_` enforcement inside the existing locked `apiSaveSubWbsLocked_` path. Task-bearing Activity saves reject explicit changes to planned/actual progress, status, actual dates or remarks; omitted fields and unchanged legacy payload values remain compatible. Server-side validation remains authoritative; UI disabling is not treated as security.
- Corrected the WBS permission-property mismatch in `index.html`: the server returns `canCreateActivities` / `canEditActivities`, while the client previously checked undefined `canCreateTasks` / `canEditTasks`. The Task form visibility and Task edit affordance now use the actual server response properties; permission ceilings and server authorization are unchanged.
- Daily Progress Log Activity selector now offers an explicit blank-Task Activity-level scope only when the selected Activity has zero active Tasks. Task-bearing Activities require selecting a Task; direct Module→Task selection remains intact. Added a scope note to clarify the selected execution target. The existing server already validates new Activity-only logs as leaf-only and applies them only if the Activity is still a leaf at approval/application time.
- Progress Log review failure/malformed-response handling now refreshes the source log list and warns that approval may already have persisted; it instructs the reviewer to inspect Approval Status and Audit_Logs before retrying. Confirmation wording distinguishes Task, leaf Activity and direct Module Task targets. The existing approval and application API semantics are unchanged.
- Regression suite grew from 67 to **73 tests**. First run 50334622445 exposed one case-sensitive test assertion (72/73); corrected the test assertion without changing application behavior. Final GitHub Actions run 50334726319 succeeded on exact test checkout SHA 6988b0834825a5f341e2d9507fc228c1a9f55bbb: **73 passed, 0 failed, 0 skipped**, Node 20.
- WBS-LEAF-04 is In Progress: Activity editor and Daily Progress Log alignment implemented at source level; Gantt Activity-leaf quick edit remains pending. WBS-LEAF-05 remains In Progress; current regression count is 73. WBS-LEAF-03 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.
- No live Apps Script runtime, browser acceptance, Google Sheets integration, account/role test, deployment, merge, main change, paid service or production data mutation was performed. User-reserved final acceptance remains Not Tested.

**Next concrete action:** inspect Gantt row construction and quick-edit callers for Activity rows. If leaf Activity quick edit can be added without ambiguous IDs or breaking the existing Task API, extend it under the same mutation lock and enforce leaf-only progress edits server-side; keep Task quick-edit behavior unchanged. Then expand Activity-leaf Progress Log/API regression cases and reconcile Gantt/report source behavior. Keep all work on the approved branch.


## 2026-12-19 — WBS-LEAF-04 Gantt leaf Activity quick-edit alignment

- Re-read all seven required programme, handoff, UX and execution-contract documents before source work. Verified the only approved development branch, its current HEAD, full branch-list pagination and comparison with `main`.
- Gantt source audit confirmed the chart renders Module rows (`MAIN`), Activity rows (`SUB`) and Task rows (`TSK`). Task rows use `apiQuickUpdateGanttActivity(Activity_ID, updates)`; Activity rows had no quick-edit action. These record types use different IDs/tables, so reusing the Task endpoint would be unsafe.
- Added leaf-only Activity quick edit to the existing Gantt panel. The row builder classifies Activity rows from the already-loaded active Task collection: zero active Tasks enables quick edit; one or more active Tasks remain calculated/read-only. The client rechecks this condition before opening the editor.
- Leaf Activity quick edit submits only Planned_Progress and Actual_Progress through the existing `apiUpdateLeafActivityProgress(Project_ID, Sub_WBS_ID, updates)` endpoint. That endpoint already acquires the shared WBS mutation lock, revalidates execution mode, enforces privileged WBS edit permission and active parent Module, validates the 0–100 values, audits the change and recalculates Project roll-up. The server remains authoritative if a Task is added after chart load.
- Task quick edit retains its existing fields, `apiQuickUpdateGanttActivity(Activity_ID, updates)` call, and date/critical/progress payload. Task-bearing Activity rows disclose that progress is calculated from Tasks. Task-only date and critical controls are hidden for leaf Activity edits; no unsupported schedule fields are submitted.
- Added three dependency-free regression tests for Activity-row leaf/task-bearing gating, leaf endpoint routing plus client recheck, and hiding Task-only controls. No server code, database schema, API signature, IDs, permissions, weighting rules or Task workflow changed.
- Automated test result is pending this commit's GitHub Actions run; do not report a pass until the exact checkout SHA and TAP result are verified.
- No browser/keyboard/mobile acceptance, Apps Script runtime, live Sheets, account/role check, deployment, merge, paid service, destructive test or production mutation was performed. Those operational checks remain reserved for final user acceptance.
- WBS-LEAF-04 Gantt source alignment is implemented; WBS-LEAF-05 regression verification remains in progress. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.

**Next concrete action:** run and inspect the dependency-free regression workflow, then add targeted server/API regression coverage for Activity-only Progress Log lifecycle and verify remaining WBS progress consumers/reconciliation cases. Keep all changes on the approved branch.


## 2026-12-19 — Gantt leaf Activity quick edit, permission alignment and Progress Log regression

- Gantt hierarchy mapping was confirmed from current source: Module rows are `MAIN`, Activity rows are `SUB`, and Task rows are `TSK`. Existing Task quick edit remains routed to `apiQuickUpdateGanttActivity(Activity_ID, updates)`.
- Leaf Activity Gantt quick edit is now available from an explicit row-label action (so it does not depend on the Activity having a visible timeline bar) and its progress bar. It is offered only when the loaded active Task set is empty. A Task-bearing Activity displays “Progress from Tasks” and remains read-only.
- Leaf Activity edits submit only Planned_Progress and Actual_Progress to `apiUpdateLeafActivityProgress(Project_ID, Sub_WBS_ID, updates)`. Task-only baseline/forecast date and critical controls are hidden for this mode, while the submit button remains visible. Task quick-edit fields and endpoint are unchanged.
- The Gantt read model now exposes additive `canEditLeafActivity`, derived from the privileged role and `WBS_Structure.edit` permission used by the server endpoint. The leaf Activity affordance uses this property rather than assuming `WBS_Schedule.edit` alone is sufficient. This avoids advertising an action to a user who can edit Tasks but lacks WBS Structure edit authority. Server-side authorization remains decisive.
- The existing leaf Activity endpoint performs the final check under the shared mutation lock; if a Task is added after Gantt data is loaded, the endpoint rejects the stale leaf-mode edit. No new server endpoint, ID, sheet column, API signature, permission ceiling, weighting rule or Task workflow was introduced.
- Added regression coverage for Gantt Activity row leaf/task-bearing gating, label action, endpoint routing, active-Task recheck, hidden Task-only controls, visible submit action, server lock/mode guard, and WBS Structure permission gating. Added Progress Log lifecycle assertions confirming Activity-only logs are leaf-only at submission and application, task-bearing historical logs are not applied, Activity quantity remains evidence only, and direct Module Task parent mismatches are rejected.
- GitHub Actions run **50336781410** succeeded on exact checkout SHA `8be37668e487654d1a584f59009c5c932c324e2e`: **78 passed, 0 failed, 0 skipped**, Node 20. Earlier intermediate CI runs exposed test-assertion escaping/syntax issues; those assertions were corrected. The final run includes the corrected tests and all Gantt source changes.
- WBS-LEAF-04 is now **Done — source-level targeted alignment**. WBS-LEAF-05 remains In Progress for broader regression/reconciliation. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.
- Browser/keyboard/mobile acceptance, Apps Script runtime, live Sheets, account/role integration, deployment, merge, paid service, destructive test and production mutation were not performed. User-reserved operational acceptance remains Not Tested.

**Next concrete action:** complete the remaining source-to-consumer audit, verify all approval/baseline partial-failure paths, run the final regression set and prepare the WP-SI03 exit gate. Seven-field schema/API approval was recorded on 2026-12-20; implementation is underway.


## 2026-12-19 — WBS-LEAF-05 Progress Log parent integrity and cross-Module reconciliation

- Re-read the seven required tracking, UX and execution-contract documents and verified the approved branch before source changes. Branch remains `pms-modernization/workspace-actions-and-compact-forms`; no branch switch or creation.
- Executable inspection found a parent-reference validation gap in `applyApprovedProgressLogToExecutionTarget_`: a nested Task log with a blank `Sub_WBS_ID` could pass the conditional comparison, and the application path did not independently verify that the log's `Main_WBS_ID` matched the Task/Activity's actual Module. Save-time validation normally prevented malformed submissions, but application must also defend against legacy, stale or otherwise inconsistent stored records.
- Hardened application-time checks:
  - Task log `Main_WBS_ID` must exactly match the Task's current `Main_WBS_ID`.
  - Nested Task log `Sub_WBS_ID` must exactly match the Task's current Activity ID; blank is no longer treated as “no comparison”.
  - Direct Module→Task records continue to require a blank Activity reference.
  - Activity-only log `Main_WBS_ID` must match the leaf Activity's current parent Module.
  - Mismatches are returned as non-applied outcomes before target persistence or roll-up.
- Added executable in-memory tests for malformed nested Task references, wrong Module references, direct Module Task and leaf Activity parent mismatches, duplicate application, older cumulative snapshot rejection, Activity-scope quantity remaining evidence-only, Task quantity application, and multi-Module Project roll-up.
- Cross-Module roll-up fixture confirms Module 1's Activity/Task and Module 2's direct Task remain separately weighted, a Task whose nonblank Activity belongs to another Module is reported as an orphan, and the Project receives the expected weighted aggregate. This is deterministic source execution with stubbed data, not a live spreadsheet test.
- First Actions run for the new cross-Module fixture failed only because Node strict deep equality compared an array created in the VM realm with a host-realm array. The assertion was corrected to compare normalized values. Final run **50337864359** succeeded on exact checkout SHA `91bbb610ce2679afd32ab4e73531096ffdd8a642`: **83 passed, 0 failed, 0 skipped**, Node 20.
- WBS-LEAF-05 remains In Progress: the targeted Progress Log application and multi-Module reconciliation cases now have executable coverage, but the full mutation-path/weighting/status/restore/reparent and final source-consumer matrix still requires reconciliation before closure. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, account/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**WBS-LEAF status:** source-level work is closed; do not reopen WBS-LEAF-01–06 unless a confirmed critical/high-severity defect is identified. Continue WP-SI03 only, on the same branch.


## 2026-12-19 — WBS-LEAF-05 archive/restore, status and reparent-weight coverage

- Re-read the seven required programme/UX/contract documents and verified the approved branch before continuing. Work remained on `pms-modernization/workspace-actions-and-compact-forms`; no new branch or branch switch.
- Added executable in-memory coverage of the actual `apiSetWbsRecordArchivedLocked_` function:
  - Module archive is rejected while active Activities or Tasks remain.
  - Activity archive is rejected while active Tasks remain.
  - Activity restore is rejected while its parent Module is archived.
  - Task restore is rejected while its parent Activity is archived.
  - Successful Task archive and restore each trigger Project roll-up and Activity execution-mode transition audit.
- Added executable coverage for `deriveWbsRollupStatus_` and `deriveEmptyWbsParentStatus_`: empty-parent On Hold/Cancelled/Closed preservation, Completed-to-Not Started reset for otherwise empty parents, Cancelled-child exclusion, all-complete aggregation, and mixed On Hold/In Progress outcomes.
- Added executable coverage for `assertManualWbsWeightsAfterActivityReparent_`: moving an Activity is rejected when the source Module's remaining immediate-child weights no longer total 100%; no auto-normalization is performed.
- First run **50338490433** exposed a test-fixture record-ID selection mistake (the fixture passed the Task's Module ID rather than Activity_ID); this was test code only. Corrected the fixture. The corrected archive/restore/status suite passed in run **50338671359** (86/86). A further manual-weight reparent case was added and final run **50338776728** succeeded on exact checkout SHA `d3b478c8f2acb435c0fb8f300467bb98eac16e14`: **87 passed, 0 failed, 0 skipped**, Node 20.
- Source consumer review reconfirmed that Project Overview exposes current Project roll-up fields and separate Module/Activity/Task records; Portfolio reads persisted `Overall_Planned_Progress` / `Overall_Actual_Progress`; Executive Dashboard `Latest_Progress` uses persisted Project WBS actual progress, while Progress Log counts remain historical counts. Project Progress report already separates current WBS roll-up from historical log records. No source change was warranted in these consumers during this pass.
- WBS-LEAF-05 remains In Progress: executable coverage now includes Progress Log lifecycle/parent integrity, multi-Module roll-up/orphan handling, archive/restore guards and transition audit, status roll-up, and manual-weight reparent validation. Remaining work is broader reconciliation of all weighting methods/fallbacks, transition and reparent compensation paths, plus final regression/source-consumer matrix review. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, identity/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**Next bounded action:** continue WBS-LEAF-05 by adding deterministic tests for automatic weighting methods (Approved Activity Weights, Duration-Based Weighting and Quantity-Based Accomplishment), preserving existing fallback semantics; then inspect reparent compensation and first/last Task transition behavior for any uncovered edge. Keep all work on the single approved branch.


## 2026-12-19 — WBS-LEAF-05 automatic and manual weighting reconciliation

- Re-read the seven required programme/UX/contract documents and verified the approved branch before continuing. All changes remained on `pms-modernization/workspace-actions-and-compact-forms`; no branch switch or creation.
- Added an executable regression that calls the actual `recalculateProjectProgressEngine_` for the three automatic methods and checks their distinct weighting bases:
  - **Approved Activity Weights:** uses `Activity_Weight`, falling back to minimum weight 1 when the configured weight is absent/zero.
  - **Duration-Based Weighting:** uses positive `Baseline_Duration`, otherwise falls back to `Activity_Weight` and then minimum weight 1.
  - **Quantity-Based Accomplishment:** uses positive `Target_Quantity` as weight; derives actual progress from `Actual_Quantity / Target_Quantity` only when both are positive; retains stored progress and the existing weight fallback when target quantity is zero.
- Expected-value corrections were made from observed source execution, not by changing application calculations. The final automatic-method test passes for all three methods and verifies a zero-target Task with nonzero Actual_Quantity does not incorrectly replace its stored Actual_Progress.
- Added a second executable test of the actual **Manually Approved WBS Weights** roll-up, covering nested Activity Task weights, a direct Module→Task compatibility record, sibling Module allocations and Project-level weighted aggregation. Expected values: nested Activity 70% actual / 50% planned; first Module 64% / 65%; second Module 10% / 20%; Project 42.40% / 47.00%. No normalization is applied.
- Reconciled existing source and tests for first/last active Task lifecycle and Activity reparent compensation: the test suite already exercises last-Task archive snapshot retention, transition audit, child Task Module-reference synchronization, compensation after uncertain Activity save, compensation verification and failure-audit handling. No additional source change was warranted in those paths in this pass.
- Final GitHub Actions run **50420992451** succeeded on exact checkout SHA `c5f4324060ebeafc6d8ed4d72a7b9b8836dee33e`: **89 passed, 0 failed, 0 skipped**, Node 20. The first two runs for the new automatic-method test failed because of incorrect expected-value arithmetic in the test assertions; source behavior was inspected, expected values corrected, and the final run passed. No application source file was modified in this session.
- WBS-LEAF-05 remains In Progress pending the final full regression/source-consumer matrix and any uncovered authorization, reparent, weighting fallback or status edge cases. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, identity/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**Next bounded action:** complete the remaining WBS-LEAF-05 source/test matrix audit, including direct Module Task edge cases, empty/archived parent behavior and role/permission boundaries; then close WBS-LEAF-05 only if the coverage evidence supports closure. Proceed to WBS-LEAF-06 documentation/closure after that. Keep all work on the single approved branch.


## 2026-12-19 — WBS-LEAF-05 source-level closure and WBS-LEAF-06 kickoff

### WBS-LEAF-05 final coverage matrix — Done at source level

The final deterministic suite contains **93 tests, 93 passed, 0 failed, 0 skipped**. Final GitHub Actions run: **50425550417**, exact checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb`, Node.js 20.

Coverage evidence now includes:

| Area | Source-level regression coverage |
|---|---|
| Execution-mode detection | Active versus archived Tasks; missing, archived, cross-Project and invalid Activity references |
| First/last Task transitions | Task-bearing versus leaf Activity; preserved final Task-derived snapshot; transition audit |
| Progress Logs | Evidence-only submission; approval-only application; leaf-only Activity scope; exact Module/Activity/Task parent references; idempotency; older cumulative snapshot rejection; quantity evidence versus Task quantity update |
| Roll-up and status | Multiple Modules; nested and direct Module Tasks; cross-Module orphans; empty-parent status; Cancelled-child handling |
| Weighting | Approved Activity Weights; Duration-Based Weighting; Quantity-Based Accomplishment; existing fallbacks; manual nested/direct allocations; no automatic normalization |
| Archive/restore | Active-child guards; parent restore order; roll-up; execution-mode transition audit |
| Permanent deletion | Archived child records, Progress Log history and Task dependencies block deletion; unreferenced Task deletion succeeds and recalculates |
| Reparenting | Child Task Module synchronization; same-Project checks; manual sibling-weight reconciliation; compensation and partial-failure audit |
| Authorization | Privileged WBS role; assigned Project scope; WBS_Structure permission; Task role ceiling; Project Team Member ownership; central permission action/scope checks |
| Partial failures | Persistence, audit, roll-up and compensation failures preserve original errors and record reconciliation evidence |
| UI/API alignment | Leaf Activity editor, Task-bearing read-only behavior, Progress Log selector, Gantt quick edit, capability-property names and review refresh behavior |
| Reporting | Current Project WBS progress distinguished from historical Progress Log counts/details |

The authorization regression initially exposed a case-sensitive test expectation mismatch, not an application defect. The expected text was aligned with the server's actual denial message. A further deletion-guard test initially had incomplete archived-parent fixture references; those fixtures were corrected. The final CI run passed all 93 tests. No application source code was changed in this final coverage pass.

### WBS-LEAF-06 — In Progress

Begin documentation and closure preparation. Reconcile the execution contract, source audit, roadmap, development status, handoff and continuation prompt; prepare a final user-led acceptance checklist that clearly separates source-level verification from tests requiring the user's browser, Apps Script runtime, live Google Sheets and identity/role environment.

**Operational acceptance still outstanding and explicitly reserved for the user's final stage:** browser rendering and interaction; keyboard navigation; mobile-device acceptance; deployed Apps Script runtime behavior; live Sheets integration and persistence; actual account identity, role and project assignment checks. No live environment has been accessed or changed by this work.

### Current package status

- WBS-LEAF-01 — Done.
- WBS-LEAF-02 — Done.
- WBS-LEAF-03 — Done at source level.
- WBS-LEAF-04 — Done at source level.
- WBS-LEAF-05 — **Done at source level; 93/93 deterministic tests passing.**
- WBS-LEAF-06 — **In Progress.**
- WP-UX01–WP-UX06 — Done and frozen. No WP-UX07.

**Next bounded action:** complete WBS-LEAF-06 documentation reconciliation and produce the final operational acceptance checklist, without deploying, merging, mutating live Sheets or requesting interim user verification. Keep all repository work on `pms-modernization/workspace-actions-and-compact-forms`.


## WBS-LEAF-06 artifact — Final operational acceptance checklist

Created `WBS_LEAF_FINAL_ACCEPTANCE_CHECKLIST.md` on the approved branch. It organizes the final user-led checks for browser/responsive behavior, keyboard interaction, WBS leaf-versus-Task execution mode, Daily Progress Logs, Gantt, weighting/reporting, role/project scope and archive/restore boundaries. It explicitly prohibits permanent deletion and unsafe live-data rollback tests, distinguishes source-level test evidence from operational acceptance, and leaves all live/runtime/browser outcomes Not Tested until the user's final stage.

The checklist is prepared, not executed. It does not authorize production deployment, merge, production data mutation or account/role changes.


## 2026-12-19 — WBS-LEAF-06 documentation closeout and final-stage handoff

**Decision: WBS-LEAF-06 Done — source-level documentation and acceptance preparation complete.**

- Reconciled the WBS execution contract, source audit, roadmap, development status, session handoff, continuation prompt and final operational acceptance checklist.
- The final user-led checklist is `WBS_LEAF_FINAL_ACCEPTANCE_CHECKLIST.md`. It covers responsive/browser behavior, keyboard/accessibility, Activity leaf versus Task-bearing execution, Progress Logs, Gantt, weighting/reporting, role/project scope, archive/restore safeguards and acceptance recording.
- WBS-LEAF-05 source-level regression evidence remains **93 passed, 0 failed, 0 skipped** in GitHub Actions run **50425550417**, on exact tested checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb` (Node.js 20). This is deterministic source-level evidence, not live Apps Script or Sheets acceptance.
- WBS-LEAF-01 through WBS-LEAF-06 are now complete at their documented/source-level scope. WP-UX01 through WP-UX06 remain Done and frozen; no WP-UX07 is authorized or planned.
- Final operational acceptance is a separate user-owned stage and remains **Not Tested / Pending**: browser and responsive rendering, keyboard/assistive technology, Apps Script runtime, live Google Sheets persistence, identity/roles/project assignments, and end-to-end workflows. Do not mark these passed until the user performs them and supplies results.
- Permanent deletion, destructive live-data rollback, production deployment, live data mutation, account/role changes, paid services and merge to `main` remain outside authorization.
- Repository controls at closeout: active branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD before this documentation closeout `02f27c7bc318963ea13596b19d7d0dacd42661e0`; `main` baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison before closeout **663 ahead / 0 behind**. The latest 11 commits since the WBS-LEAF-05 test SHA were documentation/checklist changes only. Keep the same single branch; protect `main`.

**Next stage:** no further planned source work packages remain. Wait for the user's final-stage operational acceptance results. When results are provided, record Pass/Fail/Blocked/Not Tested with evidence, triage only confirmed defects, and obtain separate explicit authorization before any release, deployment, live-data operation or merge.


---

# PMS-VRY Structural Integrity & Project Controls Standardization Programme

**Approved:** 2026-12-19  
**Programme charter:** [STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md](STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md)  
**Scope:** Strict structural hardening; no feature additions.  
**Database decision:** Complete Google Sheets/source schema audit first; schema changes require evidence and separate user approval.  
**Only branch:** `pms-modernization/workspace-actions-and-compact-forms`.

This programme is the next bounded stage after the source-level closure of WBS-LEAF-01 through WBS-LEAF-06 and WP-UX01 through WP-UX06. It does not reopen those workstreams. Operational/browser/Apps Script/live Sheets/identity acceptance remains pending and user-owned.

## Binding programme controls

- Preserve Project → Module → Activity → Task and existing direct Module→Task compatibility.
- Preserve IDs, records, headers, APIs, audit history, permissions, weighting/status semantics and current user workflows.
- No new features, dashboards, reports, modules, fields, hierarchy levels or paid dependencies.
- No schema mutation, header/column deletion/renaming/reordering, live Sheets operation, production deployment, account/role changes or destructive test.
- Use only `pms-modernization/workspace-actions-and-compact-forms`; no parallel branch, merge or modification of `main`.
- Use zero-cost tools only.
- Do not normalize manual weights, regenerate Activity IDs, or replace the approved Activity-leaf / Task-bearing execution behavior.
- Treat historical logs as evidence, not current accomplishment. Treat Gantt as a representation of authoritative schedule records.

## Fixed work-package plan

| ID | Work package | Status | Gate |
|---|---|---|---|
| WP-SI01 | System Architecture & Source-of-Truth Audit | **CLOSED — Source-Level Completion** | Source map, owners/readers/writers, calculation lineage, mutation paths, documentation/status reconciliation. |
| WP-SI02 | WBS & Database Structural Integrity | **CLOSED — Source-Level Completion** | Complete field/header and relationship audit; classify every field; no schema change. |
| WP-SI03 | Scheduling & Gantt Standardization | **CLOSED — Source-Level Completion; Operational Validation Outstanding** | One schedule rule matrix and Gantt/source parity evidence. |
| WP-SI04 | Progress Measurement & Calculation Governance | **CLOSED — source-level; owner approved 2026-12-20** | Exit gate passed at source level; operational validation limitations retained as residual risks in WP-SI04_EXIT_GATE_AUDIT.md. |
| WP-SI05 | Progress Logs, Reporting & Performance Reconciliation | **CLOSED — source-level; owner approved 2026-12-20** | Audit evidence/current-state distinction, Progress Log lifecycle, report/portfolio/PMO reconciliation and historical snapshot semantics before implementation. |
| WP-SI06 | UI/UX, Database & System-Wide Conformance | **IN PROGRESS — audit/discovery only** | Full conformance matrix, residual risks, final handoff. |

The six packages are fixed. No additional package is authorized. Execute sequentially and record a finite exit decision for each.

## Field classification

Every header/field must be classified: **Essential, Operational, Derived, Historical, Compatibility, Redundant, Unused, or Uncertain**. Record data type, requiredness, blank/default behavior, owner, readers, writers, validation, calculation role, API/UI/report consumers and compatibility/history risk. “Unused” is not a deletion instruction. “Redundant” is a candidate for a documented proposal, not an automatic removal.

## Architecture and calculation principles

Google Sheets remains the configured store. Server APIs own validation, authorization and controlled mutations. One calculation contract defines planned/actual progress, weights, fallbacks, dates/status and roll-ups. UI, Gantt, project overview, portfolio, reports and exports must consume consistent authoritative values. Persisted inputs, derived outputs, historical evidence and presentation values must be distinguished.

## Acceptance and approval gates

No package is complete without an evidence register, affected-source/consumer map, test record, limitations, residual risks and updated handoff. Static checks must not be called runtime tests. Any necessary schema change must be presented with field-level evidence, complete impact analysis and migration/rollback proposal, then paused for explicit user approval. No approval means no schema change.

**Current execution:** WP-SI01–WP-SI05 are closed at their documented source-level boundaries; WP-SI06 is active for audit/discovery only. Begin with a complete UI/UX, database, architecture and system-wide conformance inventory. All operational residual risks from prior packages remain open and must not be represented as passed.


### WP-SI01 audit extension — code-defined schema and existing PMO Tools transfer

User-requested investigation: inspect the existing Administrator PMO Tools Database Import/Export functions and determine how they should align with a possible dedicated `.gs` schema manifest/generator/validator. This remains an audit of existing capability and a proposal only; it does not authorize a new feature, live database change, or schema migration. Preliminary evidence and limitations:
- `DB_CONFIG.TABS` names 25 tabs but does not define canonical headers or field metadata.
- Current blank-template generation copies headers from existing physical tabs and skips missing tabs.
- Current import checks exact header text/order only for tabs present on both sides, then backs up and replaces matched-tab contents; it does not validate full schema coverage or row-level integrity and has no explicit multi-tab compensation path.
- Existing full database export is a whole-spreadsheet copy; existing Start Fresh is a separate destructive reset and remains excluded.

Target alignment to evaluate after full field/API audit: a code-defined ordered schema manifest should drive blank-template generation and read-only validation; existing PMO Tools should be reused as the entry point; imports should have complete preflight/preview and explicit failure-recovery design. No implementation until WP-SI01/WP-SI02 evidence and separate approval gates are satisfied.


### WP-SI01 implementation checkpoint — provisional schema manifest

The current branch maps `Main_WBS`, `Sub_WBS`, and `Activities_Schedule` logical constants to physical tabs `Module`, `Activity`, and `Task`, respectively. The uploaded sample workbook contains all 25 configured tabs plus four unconfigured tabs (`Escalations`, `Client_Presentations`, `Roles`, `Import_Export_History`). Earlier missing-tab findings were based on stale source and are superseded.

A first, bounded implementation is now committed: `DatabaseSchema.gs` defines ordered headers for the 25 configured tabs; the template-copy API now generates a new blank spreadsheet from that manifest. A read-only validator helper reports structural differences without changing data. This is a provisional header baseline only; field semantics and full source-consumer reconciliation remain open. No live database reconciliation or import behavior change is included.

## WP-SI01 follow-up correction — application-owned ancillary tabs and test isolation (2026-12-19)

The 29-tab workbook comparison was refined against the actual source callers:
- `Escalations` is application-owned: `Code.gs` defines its header contract and lazy sheet creation/read paths; `Security.gs` exposes related access.
- `Client_Presentations` is application-owned: `Code.gs` defines its header contract and sheet creation/read paths.
- These two tabs are included in `DatabaseSchema.gs` so generated blank templates represent all 27 source-supported application tables (25 `DB_CONFIG.TABS` entries plus two ancillary application-owned tabs).
- `Roles` and `Import_Export_History` have no confirmed source reader/writer/creation path in the reviewed application files; they remain excluded pending further evidence.

**Import safety boundary:** the two ancillary tabs were deliberately not added to `DB_CONFIG.TABS` at this stage. That avoids silently expanding the existing destructive import replacement loop before its full impact/recovery design is complete. The existing import scope and Start Fresh allowlist remain unchanged.

The schema tests were separated into their own GitHub Actions workflow so the schema implementation can be evaluated independently of the existing WBS regression suite. The first combined run (#100) showed all four new schema tests passing, but the overall workflow failed on an unrelated existing WBS test 96 (`Task authorization allows only privileged roles or assigned Project Team Members editing their own Tasks`): 97 passed, 1 failed. Do not attribute that failure to the schema changes without further evidence. A dedicated Database Schema Regression run was queued separately (run ID `50431972884`) and its final result must be checked before declaring CI green.

The schema now covers 27 application-owned tabs and 408 headers. This remains a header-only provisional baseline; field semantics and full consumer reconciliation are pending.

## WP-SI01 final checkpoint for this session — 2026-12-19

- Corrected physical workbook inventory: 29 sheets total. All 25 current `DB_CONFIG.TABS` sheets are present, including logical WBS mapping `MAIN_WBS → Module`, `SUB_WBS → Activity`, and `ACTIVITIES → Task`.
- Two additional sheets have confirmed application-owned source paths and are included in the schema manifest: `Escalations` (Phase 18 headers and lazy creation/read path) and `Client_Presentations` (Phase 22 headers and creation/read path).
- `Roles` and `Import_Export_History` remain unconfigured and have no confirmed reader/writer/creation path in the reviewed source files.
- `DB_CONFIG.TABS` remains at 25 entries. The two ancillary tabs were intentionally **not** added to DB_CONFIG, to avoid expanding the current destructive import replacement loop before its full safety/recovery review.
- The code-defined manifest therefore covers **27 application-owned tabs and 408 ordered headers**, following the workbook's tab order. The template API uses this manifest and does not copy data from the active spreadsheet.
- Automated tests cover parsing, 27-tab manifest/defensive-copy behavior, validator pass/fail reporting, and blank-template generation. Test corrections were made for final ordering and missing-tab selection by name.
- CI evidence: the earlier combined run #100 passed all four schema tests but failed the existing WBS regression test 96 (97 passed / 1 failed). Dedicated schema workflow run #3 (ID `50431972884`, head SHA `2f2651f03ca9ef04788094a48547e229de964fae`) was still in progress at last inspection and predates the final manifest-order/test corrections. **Do not mark the final schema implementation CI-verified yet.**
- No live database mutation, template creation, import, export, Start Fresh, Apps Script runtime, browser, deployment or production operation was performed.

Repository state immediately before this documentation checkpoint: approved branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `8ce50f84e509c562c77cb5f61ecd8f57900f1c82`; `main` baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 713 ahead / 0 behind. No new development branch was created.

**Next action:** verify a dedicated schema regression run against the final manifest/test content; then complete source-to-sheet field/reader/writer/API reconciliation, including migration arrays and import/export impact. Keep the live database and current import replacement behavior unchanged until that review is complete.

## WP-SI01 continuation checkpoint — corrected 28-tab source inventory (2026-12-19)

This checkpoint supersedes the preceding 27-tab / 408-header baseline. A deeper scan of every direct `insertSheet()` and source-defined ancillary header array found a third lazy-created application table: `PMO_Snapshots` (Phase 19, `PHASE19_HEADERS_`, `ensurePhase19Sheet_`, `readPhase19RowsSafe_`). The earlier audit had omitted this table.

**Current source-owned schema:**
- 25 configured `DB_CONFIG.TABS` tables.
- Three source-owned ancillary tables: `Escalations` (Phase 18), `PMO_Snapshots` (Phase 19), and `Client_Presentations` (Phase 22).
- Total: **28 application-owned tabs / 421 ordered headers**.
- The three ancillary tabs are lazy-created and marked optional by schema version 2 for existing-database validation. A new blank template includes all 28.
- Workbook-only `Roles` and `Import_Export_History` remain unclassified legacy/reference candidates; no reviewed source reader/writer/creation path was found. Do not delete or rename them.

**Implementation updates:**
- `DatabaseSchema.gs` schema version 2 adds `PMO_Snapshots` and optional-tab metadata.
- Read-only validation now separates missing required tabs from missing lazy-created optional tabs.
- Tests now cover the 28-tab manifest, 421 headers, optional missing ancillary tabs, required missing tabs, header mismatches, duplicate/blank headers and template generation.
- Added `WP-SI01_DATABASE_SCHEMA_AUDIT.md` with the source-to-sheet inventory, migration and transfer findings, workbook validation/formatting evidence, reset boundaries and unresolved decisions.

**Exact-head CI:** Database Schema Regression run #15, ID `50432657025`, commit `fd6232e262d9549400dd09e666c23b46671df1ef`: **6 passed / 0 failed**. This is Node.js source-level regression evidence only; no Apps Script runtime or Google Sheets operation was performed.

**Workbook evidence:** 29 tabs; no formula cells; three data-validation rules (Project_Status, Project_Health, and Schedule_Dependencies.Dependency_Type); existing styles and column widths are present. The current template generator writes ordered headers and freezes row 1 only. It does not yet reproduce validations, formatting, widths, protections, filters or named ranges; call it a blank header-structure template, not a fully formatted operational database.

**Confirmed transfer/reset boundaries (unchanged):**
- Export makes a whole-spreadsheet Drive copy.
- Import still loops only the 25 `DB_CONFIG.TABS` entries, silently skips missing source/destination tabs, checks exact header order on matched tabs, backs up, then clears/writes; no row-level integrity validation or compensating rollback exists.
- Import does not transfer the three ancillary tables.
- Start Fresh resets its existing 19-tab operational allowlist and does not clear the three ancillary tables. Their desired reset policy remains unresolved.
- No change was made to import scope, `DB_CONFIG.TABS`, Start Fresh allowlist, or live data.

**Current status:** WP-SI01 remains In Progress. Next: complete field-level readers/writers/record-builder/UI consumer reconciliation; compare migration arrays and workbook validations with actual server/UI accepted values; decide field metadata and import failure-recovery contract; resolve ancillary Start Fresh policy and workbook-only tabs. Do not begin WP-SI02 until WP-SI01 exit criteria and decision are recorded.

Browser acceptance, Apps Script runtime, live Google Sheets integration, identity/role checks and end-to-end acceptance remain Not Tested / Pending User Acceptance.

## WP-SI01 source-contract verification and enum finding — 2026-12-19

- The source inventory is now 28 application-owned tables / 421 ordered headers: 25 `DB_CONFIG.TABS` tables plus lazy-created `Escalations`, `PMO_Snapshots`, and `Client_Presentations`. These three ancillary tabs are optional in existing databases but included in new blank templates.
- `WP-SI01_DATABASE_SCHEMA_AUDIT.md` contains the detailed source-to-sheet matrix, migration/transfer/reset boundaries and workbook metadata.
- Added a source-contract regression that verifies all 25 configured table names and exact ordered header parity for Phase 18, Phase 19, Phase 22, Auth_Credentials and Auth_Sessions.
- Exact-head Database Schema Regression run #19 (`50432857138`, SHA `27110a767e24b336f7c9e40af9d5bf1881aba5ba`): **7 passed / 0 failed**.
- Cross-layer discrepancy recorded: workbook Project_Status validation includes `Archived`; archive API writes `Project_Status='Archived'`; Project Register dropdown omits it. Project_Health and dependency-type options match. Server project create/update paths do not enforce a canonical enum. Decision is pending; no status or archive behavior changed.
- Template generation remains header-only and does not reproduce workbook formatting or the three Excel data-validation rules.
- Import still covers only 25 configured tabs; Start Fresh remains its existing 19-tab allowlist and does not clear ancillary tables. No live DB, import, reset, deployment or runtime operation was performed.
- WP-SI01 remains In Progress. Continue field-level record-builder/UI/server consumer tracing and define the field-semantic contract. Do not start WP-SI02 until WP-SI01 exit decision is recorded.

## WP-SI01 critical field-contract discovery and template safety hold — 2026-12-19

The Phase 10 Procurement and Financial Monitoring UI/API record contracts materially conflict with the workbook-derived headers. This is not just an order mismatch:
- Procurement API/UI expects `Main_WBS_ID`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, and `Delivery_Status`; these are absent from the workbook's `Procurement_Logistics` headers.
- Financial API/UI expects `Financial_ID`, `Main_WBS_ID`, `Cost_Category`, `Line_Item_Description`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, and `Financial_Status`; these are absent from the workbook's `Financial_Monitoring` headers. The workbook's `Financial_Record_ID` is not the API's `Financial_ID`.
- Older portfolio summary consumers still read workbook-style fields such as `Logistics_Status`, `Approved_Budget`, and `Actual_Expenditure`. The codebase therefore contains competing field contracts for the same physical tables.
- Generic persistence writes only fields present in the physical header row. With workbook headers, several Phase 10 fields are not persisted; notably Financial_ID is absent even though later Phase 10 lookups use it.

**Safety action:** `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` is now false, and the PMO Tools `apiCreateDatabaseTemplateCopy()` endpoint refuses template creation with a clear error while these contracts remain unresolved. The internal template helper remains unit-tested; no spreadsheet was created. No live headers, record builders, import scope or reset allowlist were changed.

Additional candidate mismatch: Users code contains `Role_ID` and `Department_Or_Team` compatibility aliases not present in the workbook Users headers. Task `Sub_Sub_WBS_ID` and Weekly_Reports `Management_Support_Required` had no direct source references in the static scan. Treat these as audit candidates, not deletions.

Project_Status enum discrepancy also remains open: workbook validation and archive API include `Archived`, while the Project Register dropdown omits it. The separate `Is_Archived` flag is also written.

**CI / regression note:** WBS Leaf Regression run #107 (ID `50433074937`, commit `37b9022626736bf8cbefb04b36b9f092140690a7`) reported 92 passed / 1 failed. The failing test was `Task authorization allows only privileged roles or assigned Project Team Members editing their own Tasks` with `Schedule permission denied`. The change in that commit only added the schema-template safety gate; it did not change WBS authorization code. Keep this suite failure visible and do not mark WBS CI green based on the database-schema workflow.

Continue WP-SI01 by reconciling both procurement/financial contracts and every remaining table's record builders, readers, writers and UI/report consumers. A canonical field contract and any schema migration require an explicit evidence-based decision. WP-SI02 remains Not Started.

## Latest schema regression checkpoint — 2026-12-19

Database Schema Regression run #22, ID `50433078140`, exact tested commit `2d4d92fb5070ca3217d03b5798e76c454a605862`: **7 passed / 0 failed**. This run includes the 28-tab / 421-header manifest, DB_CONFIG and source-header parity checks, optional-tab behavior, and the template-readiness safety flag. The PMO Tools template endpoint is gated while the field-contract conflicts remain open.

WBS Leaf Regression run #107 remains separately failed at the Task authorization test (92 passed / 1 failed); do not treat the database schema workflow as a substitute for WBS regression evidence.

## WP-SI01 latest checkpoint — template gate and Phase 10 persistence risk (2026-12-19)

- Exact-head Database Schema Regression run #23 (`50433255326`, SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`): **8 passed / 0 failed**, including a static assertion that the PMO Tools template endpoint remains gated until the schema contracts are ready.
- `apiCreateDatabaseTemplateCopy()` now blocks creation while `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`. The internal helper remains tested, but no Google spreadsheet was created.
- The Phase 10 workbook/API mismatch has a concrete conditional impact: `insertRecord_()` silently omits record properties without matching physical headers; `generateNextId_()` does not verify ID-column presence; `findRecordRowById_()` and `updateRecordById_()` throw when the ID column is missing. If the live Financial_Monitoring tab uses the uploaded workbook headers, Phase 10 `Financial_ID` can be generated but not persisted, causing subsequent lookup/update/delete failures and possible repeated IDs. This remains conditional until actual live sheet verification.
- Procurement's shared `Procurement_ID` can persist, but the Phase 10 quantity/cost/vendor/PO/delivery fields are absent from the workbook layout and would be dropped on insert/update. The UI/API then reads missing fields.
- Full evidence and field lists are in `WP-SI01_DATABASE_SCHEMA_AUDIT.md`. No physical schema, record builder, import or reset behavior was changed.
- WBS Leaf Regression run #107 remains failed at one Task authorization test (92 passed / 1 failed); keep this separate from the passing database-schema workflow.
- Continue WP-SI01 field-level source contract mapping. Do not create templates, modify live tabs, migrate columns, or start WP-SI02 until the source contracts and schema-change boundary are resolved and documented.


## WP-SI01 field-contract reconciliation checkpoint — 2026-12-19

Static record-builder comparison has now confirmed exact manifest-key parity for Module, Activity, Task, Progress_Updates, Project_Baselines, and Team_Workload. It also identified a further Weekly_Reports mismatch: the API/UI uses `Management_Support_Needed`, while the workbook-derived header is `Management_Support_Required`. The Users create builder also supplies `Department_Or_Team` and `Role_ID`, which are absent from the workbook-derived Users headers. Procurement and Financial Monitoring conflicts remain as previously recorded.

Detailed field counts, exact absent keys, conditional persistence effects, and next audit steps are recorded in [WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md](WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md). This is source-level evidence only. No record builder, schema header, live database, or production behavior was changed. Template creation remains gated; WP-SI01 remains In Progress and WP-SI02 remains Not Started.


## WP-SI01 UI/API/header reconciliation checkpoint — 2026-12-19

A deeper static comparison of the actual Project Controls UI schemas, server registry configuration, and manifest corrected the prior audit's incomplete count: there are **seven** generic registries (Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals). Every UI form field and every configured table display key in those seven registries exists in its matching manifest; each server registry points to the expected physical tab and ID column. No field/header change is indicated by this comparison.

Additional exact parity: `apiCreateProject()` builds 27 Project fields matching the 27 Projects headers, and its initial Project_Assignments record contains 12 keys matching 12 headers.

Users create/update objects include `Department_Or_Team` and `Role_ID` compatibility aliases not persisted by the 10-column Users schema; canonical persisted values are `Department` and `Role_Name`. Bootstrap responses expose both aliases as compatibility fields.

**New confirmed Weekly Reports UI/API defect:** the UI submits and reads `Ongoing_Tasks` and `Pending_Tasks`, while `apiSaveWeeklyReport()` reads/persists `Ongoing_Activities` and `Pending_Activities`. Those server fields therefore receive empty values from the current UI payload. In addition, UI/API `Management_Support_Needed` is absent from the workbook-derived header (`Management_Support_Required`); the API duplicates the value into persisted `Management_Attention_Required`, but the UI currently reads the non-persisted name without that fallback. These findings and the full seven-registry parity matrix are in `WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md`.

No application source, manifest header, live spreadsheet or record was changed. No schema migration, template generation, import/export, deployment, or destructive operation occurred. Database Schema Regression remains 8/8 on its last verified test SHA; this documentation-only checkpoint was not represented as a new test run. WBS Leaf Regression #107 remains 92/93 with the Task authorization failure. WP-SI01 remains In Progress; WP-SI02 remains Not Started.


## WP-SI01 governance and ancillary-table audit checkpoint — 2026-12-19

Completed another static source pass across Security.gs, Code.gs, DatabaseSchema.gs and the registry UI. Confirmed:
- Role_Permissions writer fields (Permission_ID, Role_Name, Module_Name, Can_View/Create/Edit/Delete/Approve/Import/Export) match all 10 manifest headers.
- Audit_Logs writer fields match all 10 manifest headers.
- Project_Assignments initial-create record matches all 12 headers; assignment synchronization writes the canonical assignment fields and bootstrap/user-list APIs derive assigned project IDs from active assignment rows.
- WBS Task save creates Schedule_Dependencies records using all 12 manifest fields.
- Escalations (11), PMO_Snapshots (13), and Client_Presentations (13) source header arrays match the manifest in ordered form and have confirmed lazy-create/read/write paths.
- Phase 12 Role & Access Admin resolves its role data to physical Role_Permissions, not the workbook-only Roles tab. No direct Code.gs/Security.gs reference to Import_Export_History was found.
- System_Settings is read in bootstrap for the approved enable_financial_module preference; no general application writer for arbitrary settings was found in the reviewed source.

The detailed matrix and remaining gaps are in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md. The seven Project Controls registry forms remain confirmed field/header parity. The Weekly Reports UI/API mismatch, Users aliases, Procurement/Financial conflict, Project_Status Archived discrepancy, and import/Start Fresh policy remain open.

No app source or manifest field was changed; no live Sheet or production data was accessed. No template/import/export/reset/deployment/merge was performed. WP-SI01 remains In Progress; WP-SI02 remains Not Started. This was static inspection and documentation only; no new CI run is claimed.


## WP-SI01 Users/authentication mutation-path checkpoint — 2026-12-19

Static inspection of current Code.gs and Security.gs confirms Users, Auth_Credentials and Auth_Sessions use the manifest's canonical fields. The two Users properties `Department_Or_Team` and `Role_ID` are compatibility/response aliases; the persisted canonical fields are `Department` and `Role_Name`. `ensureHybridAuthTables_()` can lazily create Auth_Credentials/Auth_Sessions and append missing headers at runtime; it was not executed.

New mutation-path risk recorded: user create/update/deactivate/delete and password reset span Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs in multiple sequential writes. Script locks serialize selected operations but do not make these cross-tab sequences atomic; no complete compensating rollback path was found for the user create/update/delete sequences. These are source-level partial-state risks, not confirmation of live failures. The detailed flow and boundaries are in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.

No app source, schema, live sheet or data was changed. No Apps Script runtime or live integration test was run. WP-SI01 remains In Progress; WP-SI02 remains Not Started. Existing historical Users acceptance cases remain open for final user-led verification.


## Current WP-SI01 continuation checkpoint — 2026-12-19

WP-SI01 remains In Progress. The latest critical blocker is the Phase 10 Procurement/Financial record-contract incompatibility: current API builders and legacy workbook manifest do not share field names, and Financial_ID cannot round-trip against Financial_Record_ID. Portfolio, Executive Dashboard, Alert Thresholds, digest and snapshot consumers consequently disagree or calculate incomplete values. See WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md for the exact mapping matrix and required decision boundary.

Current schema manifest is version 2, **28 tabs / 421 ordered headers**. The earlier 27/408 counts and the 8-pass CI run on that earlier manifest are historical only; current-version regression evidence is still required. No schema or source code changes are authorized by this audit checkpoint.


## CI evidence correction — schema version 2 (2026-12-19)

Database Schema Regression run #23 (ID `50433255326`) at `827be5896d39b92aa4c08652f5eb68e24ca6b7f0` already tested the current schema version 2 / 28-tab / 421-header manifest and passed **8/8**. Current manifest, test and workflow blob SHAs match that tested commit exactly. Prior wording that current-version CI was pending is superseded; no new run was triggered for documentation-only changes. The consolidated WP-SI01 register is `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.


## Latest WP-SI01 checkpoint — 2026-12-19

- Current work package: **WP-SI01 In Progress**; WP-SI02–WP-SI06 remain Not Started. Six-package scope remains fixed.
- Current branch: `pms-modernization/workspace-actions-and-compact-forms`; latest verified commit `0913831e19f62a93dd478cf8883476bd192704c4`; main comparison **847 ahead / 0 behind**. Paginated branch discovery found only main and the approved branch.
- Current schema manifest: version 2, 28 tabs / 421 headers. Schema CI run #23 (ID `50433255326`) passed 8/8 on tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`; current manifest/test/workflow blobs match exactly. Prior statements that version 2 CI was pending are superseded.
- Consolidated register: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains blocked from closure by the critical Phase 10 Procurement/Financial persistence/identity mismatch and high-priority Project progress second-writer, Alert Thresholds permission and Weekly Report payload/read defects, plus unresolved lifecycle/recovery decisions.
- Progress Log approval/application/roll-up and Gantt/baseline/dependency source maps are documented. No source/schema changes, live data operation or new CI run occurred in the latest documentation-only continuation.
- Next: complete all-consumer reader/writer/permission and report/export/snapshot trace; finalize calculation/data-flow and mutation/recovery maps; resolve or disposition all SI-D/SI-U items; then record explicit WP-SI01 exit. Do not start WP-SI02 before formal closure.

## Latest continuation checkpoint — 2026-12-19 06:12 UTC

- Latest verified commit: `c19acbb9dccde9f0c5552b8f9ce1486cf5e137c0`.
- Branch comparison: approved branch is **861 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only main and the approved branch.
- Defect register now includes **SI-D01–SI-D10**. New SI-D10 records Quantity-Based Task progress display divergence: server roll-up derives actual progress from quantities, but Project Overview and Gantt display the unchanged stored Task Actual_Progress; Project Overview also omits the engine's minimum weight fallback for zero-basis rows.
- Consolidated register: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No application source/schema changes, CI run, live Sheet, runtime, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Latest continuation checkpoint — 2026-12-19 06:14 UTC

- Latest verified commit: `6a4bc5a2e7b80012486ebce3b0fde2563bc6094f`.
- Approved branch comparison: **873 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only `main` and the approved branch.
- Consolidated defect register now contains **SI-D01–SI-D11**: one Critical, five High, four Medium and one Low source-level findings. SI-D10 covers Quantity-Based Task display/weight divergence; SI-D11 covers Gantt rendering/weighting of orphan or mismatched Task parent references that the server roll-up excludes.
- Consolidated audit: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No source/schema change, CI run, live Sheets/runtime operation, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Superseding final checkpoint — 2026-12-19

This section supersedes the immediately preceding 873-ahead checkpoint. Fresh verification before this update found commit `4e129b41231dc9ab7e5a4c3fde239a305f8e473b`, branch **878 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`, and only the two expected branches after full pagination. Defect register is SI-D01–SI-D11 (one Critical, five High, four Medium, one Low). SI-D10 and SI-D11 are both high-priority progress display/hierarchy conformance findings. WP-SI01 remains In Progress and not ready to close.


## WP-SI01 continuation update — PMO/reporting consumers (2026-12-19)

The latest source audit completed the Executive Dashboard, Alert Thresholds, PMO Snapshot, Project Module Report and scoped CSV paths. It confirmed SI-D03, SI-D08 and SI-D04 impacts, and added SI-D12 (project snapshot falls back to portfolio totals for a selected project whose budget and actual are both zero). Current defect count is 12: 1 Critical, 5 High, 5 Medium, 1 Low.

Executive Dashboard and CSV/report permission controls were also checked: Executive gates Financial/Procurement rows by module view flags; report endpoints apply module view plus project scope; CSV uses dataset export permissions and formula-injection-safe serialization. Alert Thresholds remains the exception: it reads Financial and Procurement records without their module view checks. No source/schema changes were made. WP-SI01 remains In Progress; WP-SI02 is not authorized to start.


## WP-SI01 permission-consumer finding — 2026-12-19

Added SI-D13 (High): composite Project/PMO endpoints have weaker module-level authorization than Project Module Reports. Executive Dashboard exposes Team_Workload-derived employee allocation details without Team_Workload.view; Alert Thresholds, Schedule Risk and Cross-Module Work read source modules without corresponding module view gates; Project Overview reads several module datasets under Projects.view only. The actual affected live role assignments are unknown pending final-stage review of Role_Permissions. Current defect count: 13 (1 Critical, 6 High, 5 Medium, 1 Low). No source changes made; WP-SI01 remains in progress.

## Superseding repository checkpoint — 2026-12-19 06:19 UTC

This checkpoint supersedes earlier same-day branch counts and defect totals. Verified branch HEAD is `bb8e331c57f718878936125cd396bb0cb31d4d07` (2026-12-19T06:19:36Z); main baseline remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison is **897 ahead / 0 behind**. Branch inventory remains only `main` and the approved `pms-modernization/workspace-actions-and-compact-forms` branch. Comparison from prior verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a` shows documentation-only changes; no application source or schema files changed in these continuation commits.

Consolidated source-level defect register: **SI-D01–SI-D13; 1 Critical, 6 High, 5 Medium, 1 Low**. WP-SI01 remains In Progress. WP-SI02–WP-SI06 remain Not Started. No new CI, Apps Script runtime, browser, live Sheets, identity/role, import/reset, deployment, merge or production mutation was performed.

## Decision and recovery proposal added — 2026-12-19

Created `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as a draft proposal covering SI-D01–SI-D13, canonical field/identity mapping, progress ownership, module permission enforcement, dependency/import/archive recovery, snapshot correctness, regression evidence and WP-SI01 exit criteria. It is explicitly **not approved for implementation** and authorizes no schema/data/source change. Use it as the next review artifact; resolve remaining decisions and approval boundaries before WP-SI01 closure.


## SI-D13 authorization coverage expansion — 2026-12-19

The 79-entry API guard inventory was reviewed, including custom auth/page/admin/transfer guards and WBS locked-wrapper delegation. No additional endpoint was found with no authorization mechanism. SI-D13's composite surface now includes Project Reference Names, Project Overview, Portfolio KPI aggregation, Client Presentation options/generation, Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work. A proposed endpoint matrix in `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` separates source details, aggregate-only KPIs, reference labels and external disclosure. No new defect ID/count; runtime/role verification remains pending.


## SI-D14 — Task permission alias mismatch (2026-12-19)

Added High finding: Task API/UI paths request `Task`, absent from Security.gs SYSTEM_MODULES and effective permission materialization; the catalogue defines `Task`. Non-Administrator Task create/edit is denied and UI capability flags remain false for all roles. Proposed mapping is Task → Task, subject to policy confirmation and all-role authorization/UI regression tests. No code/schema changes. Defect total: 14 (1 Critical, 7 High, 5 Medium, 1 Low).

## Canonical Task permission key adopted — 2026-12-19

The permission catalogue, role ceilings, Management view policy, Task server authorization and Task UI capability checks now use **Task** as the single canonical module key. The prior SI-D14 key mismatch is resolved in source; SI-D14 is closed as a code-contract defect, while regression validation remains pending. The defect register returns to **13 open findings: 1 Critical, 6 High, 5 Medium, 1 Low**.

Important deployment boundary: no live Google Sheet was inspected or changed. Existing Role_Permissions rows in any deployed workbook may still use the former module key. Those rows would not match the new canonical key and could cause their per-action restrictions to be ignored in favor of role ceilings. Before deployment, inspect the actual rows and perform a controlled, backed-up data-key migration (or confirm no legacy rows exist). Do not assume this repository source change migrated any workbook.


## WP-SI01 implementation authorization — 2026-12-19

The user approved the decision and recovery plan as the implementation baseline. Proceed with WP-SI01 source-only corrections and regression tests on the approved branch, in the plan's sequence. SI-D01 is first; its approved field/identity contract is in `WP-SI01_SI-D01_CANONICAL_MAPPING.md`. Do not change physical headers, migrate/backfill data, inspect or mutate live Sheets, deploy, merge, or use paid services. WP-SI02–WP-SI06 remain Not Started until WP-SI01 exit is documented.
## SI-D01 source adapter checkpoint — 2026-12-19 06:39 UTC

Implemented on the approved development branch:
- Added schema-aware Phase 10 header contract detection without creating or changing headers.
- Added canonical read normalization for the approved Financial legacy aliases (Financial_Record_ID, Budget_Category, Approved_Budget, Committed_Cost, Actual_Expenditure) and the limited Procurement aliases (Purchase_Order_Number, Supplier_Or_Vendor). Physical legacy fields remain available in the returned object.
- Financial create/read/update/delete now resolve the actual physical identity header; legacy Financial_Record_ID is supported when Financial_ID is absent. Duplicate identity rows and conflicting dual identity values fail closed.
- Canonical writes map only approved aliases. Unsupported nonblank fields fail before the row write; updates omit untouched legacy-only columns so the generic updater does not rewrite them (including formulas/date cells). A supplied ID that does not exist no longer silently becomes a new create.
- Added tests/phase10_schema_adapter.test.js; extended Database Schema Regression workflow to execute it.
- GitHub Actions: Database Schema Regression #29 and #30 passed; WBS Leaf Regression #113 passed. #30 ran on HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80.

This is **partial SI-D01 remediation**, not closure. The current legacy workbook contract cannot safely store Phase 10 Procurement Quantity, Unit_Cost, Total_Cost, Delivery_Status, or Financial Main_WBS_ID, Line_Item_Description, Financial_Status; writes containing these unsupported values intentionally fail closed. UI handling for the detected legacy schema, read-only discrepancy reporting, full CRUD round-trip coverage for canonical-only and mixed schemas, and downstream consumer parity remain to be completed. No live Sheets test or physical schema/data change occurred.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80 (2026-12-19T06:39:19Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 960 ahead / 0 behind; complete branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D01 schema-aware UI checkpoint — 2026-12-19 06:42 UTC

- Added a server-side write-compatibility report for Procurement and Financial forms based on the actual physical headers. No headers are created or modified.
- The module UI now displays a legacy-schema warning and hides create/edit forms and per-row Edit actions when the full form cannot be safely persisted. View and permitted Delete actions remain available. This prevents the UI from inviting writes that the adapter must reject.
- Added regression assertions for canonical/legacy capability evaluation, warning display and hidden Edit actions. Database Schema Regression #31, #32 and #33 passed; WBS Leaf Regression #114, #115 and #116 passed. The latest validation commit is e6f695b245a4b0844619bb2070859196e10fa209.
- This remains partial SI-D01 remediation. The legacy physical schema is intentionally read-only for full Phase 10 create/edit until a separately approved additive schema plan or a complete, semantically safe mapping exists. Read-only discrepancy reporting, mixed-schema conflict review, and broader consumer parity remain open.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD e6f695b245a4b0844619bb2070859196e10fa209 (2026-12-19T06:42:03Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 976 ahead / 0 behind. Full branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 fail-closed UI and compatibility refinement — 2026-12-19 08:14 UTC

- Refined the server-side schema capability calculation so optional WBS association and Financial line-item description columns do not unnecessarily disable create/edit. The actual write adapter still rejects any nonblank field without an approved physical destination before writing.
- Changed the Procurement/Financial UI fallback to **fail closed** when the schema compatibility report is missing or unavailable. Previously, a missing report could default the UI to write-enabled; that unsafe fallback is removed.
- Added regression assertions for optional-field treatment and missing-report fail-closed behavior.
- CI passed: Database Schema Regression #34 and #35; WBS Leaf Regression #117 and #118. #35 ran against current branch HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a`; #118 validated the UI commit `8194d853cc0d828c2e8596041c4d2afb729833ad`.
- The earlier SI-D01 UI safeguard remains: legacy schema create/edit and row Edit are disabled when required canonical fields cannot be safely stored; view and permission-authorized delete remain available.
- Still open: read-only alias-conflict and duplicate-identity discrepancy reporting; expanded canonical-only, legacy-only and mixed-schema CRUD round-trip tests; cross-module finance/procurement consumer parity; confirmation of actual sample workbook headers for every optional field. No live spreadsheet or deployment test occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a` (2026-12-19T08:14:18Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 986 commits ahead / 0 behind. No open PR was present at verification. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No merge, deployment, live Sheets change, schema migration or paid service was used.


## SI-D01 read-only discrepancy diagnostics — 2026-12-19 08:15 UTC

Implemented:
- Added a pure, read-only project-scoped diagnostics builder for approved canonical/legacy alias conflicts, conflicting Financial identity values, and duplicate identity groups.
- The Procurement/Financial data API now returns separate `schemaDiagnostics` for each module. Diagnostics include counts and a bounded list of examples; they do not select a winning value or mutate records.
- Both module panels surface a reconciliation warning when discrepancies are detected. The warning explicitly states that no values were automatically changed.
- Added regression coverage for alias conflicts, conflicting IDs, duplicate IDs, project scoping, and non-mutation.
- CI passed: Database Schema Regression #36 and #37; WBS Leaf Regression #119 and #120. #37 validated HEAD `091f73d8616df163031f01cbb6383bc5167537b2`; #120 validated UI commit `4399e9d9b764853d4f45413dd2be0b4a3d187616`.

Remaining SI-D01 work: expanded canonical-only / legacy-only / mixed-schema CRUD round trips, broader duplicate identity coverage for all record types, consumer parity review across dashboards/reports/exports, and a documented read-only reconciliation output that can be reviewed before any future migration. This is not SI-D01 closure.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `091f73d8616df163031f01cbb6383bc5167537b2` (2026-12-19T08:15:46Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 998 commits ahead / 0 behind; no open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No live Sheets read/write, physical schema change, deployment, merge, or paid service.


## SI-D01 mixed-schema alias synchronization — 2026-12-19 08:16 UTC

A source review identified a mixed-schema edge case: when both a canonical column and its approved legacy alias exist, writing only the canonical column could leave the legacy mirror stale and cause a new read conflict. The adapter now synchronizes both physical columns for approved aliases when both are present. Existing conflicting values are still rejected before the update; no value is selected or overwritten automatically during conflict handling.

Regression tests cover:
- Mixed-schema Financial writes synchronizing canonical and legacy columns for the approved aliases.
- Pre-existing alias conflicts blocking the write.
- Existing legacy-only normalization and unmapped-field fail-closed behavior.

CI passed: Database Schema Regression #38 and #39; WBS Leaf Regression #121. #39 validated test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; #121 validated implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`.

Remaining: full CRUD round-trip coverage, schema-wide consumers, and review of optional legacy columns. SI-D01 remains In Progress. No live Sheets test or data/schema mutation occurred.

Verified checkpoint: approved branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`; regression-test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; base main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; branch comparison remains 998 ahead / 0 behind before this documentation checkpoint. No open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 downstream consumer parity checkpoint — 2026-12-19 08:20 UTC

Implemented on the approved branch:
- Phase 12 safe row retrieval now detects Procurement and Financial tabs and applies the canonical read projection while retaining physical legacy fields. This covers scoped CSV exports without removing historical columns.
- Phase 14 safe row retrieval now applies the same canonical projection, so financial alert/burn calculations can consume approved legacy aliases and canonical-only records consistently.
- Project module reports now normalize Phase 10 rows before returning them, while preserving the original physical fields for historical report visibility.
- Portfolio financial aggregation now prefers canonical `Budget_Amount` / `Actual_Spend`, falls back to approved legacy `Approved_Budget` / `Actual_Expenditure`, and distinguishes an explicit zero from a missing canonical value.
- Added source regression coverage for Phase 12/14/report normalization and canonical-first portfolio totals.

CI passed:
- Database Schema Regression #40 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.
- Database Schema Regression #41 on test commit `0a165014d3869a4545fc98600a0c4413b05333bb`.
- WBS Leaf Regression #122 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.

Important mapping boundary: legacy `Logistics_Status` and canonical `Delivery_Status` remain separate because the approved mapping explicitly says they are not equivalent. Legacy manufacturing/logistics status fields, staged procurement quantities, and legacy financial-only fields are not collapsed into canonical fields. The adapter continues to preserve raw physical fields and does not infer equivalence.

Remaining SI-D01: add deeper runtime-style CRUD round-trip tests for canonical-only, legacy-only and mixed schemas; audit all remaining Phase 10 field consumers and UI displays; review the portfolio procurement status KPI so it does not imply a false equivalence; prepare a read-only discrepancy export/reconciliation artifact. No live Sheets test, physical schema/data change, deployment, merge or paid service occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`; test commit `0a165014d3869a4545fc98600a0c4413b05333bb`; both database regression runs and WBS run passed. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 continuation checkpoint — 2026-12-19 (latest; supersedes earlier SI-D01 next-action notes)

**Scope and controls**
- Continued only WP-SI01 / SI-D01 on the approved branch `pms-modernization/workspace-actions-and-compact-forms`.
- Starting HEAD for this continuation: `b3a9bb718a28e3ea02598fc1035d022074a7a2d7`.
- No new branch, PR, merge, deployment, paid service, live Google Sheets read/write, physical schema change, or production operation.

**Implementation**
1. Corrected procurement status semantics across the server summary, PMO alerts, and Procurement panel. Missing `Delivery_Status` is now counted as unclassified rather than silently treated as Pending. `Logistics_Status` remains a separate operational field and produces a separate logistics-delay signal; it is never mapped to `Delivery_Status`.
2. The Procurement panel now displays Delivery Status and Logistics Status in separate columns. Its summary separately reports open deliveries, records without a delivery status, and logistics delays.
3. Added canonical-only, legacy-only, and mixed-schema round-trip regression coverage for Financial and Procurement adapters. Tests cover valid zero values, physical legacy field preservation, stage quantities, approved alias mirroring, unsupported-field fail-closed behavior, duplicate Procurement identities, and project-scoped diagnostics.
4. Added a permission-scoped, read-only Phase 10 reconciliation CSV API. The artifact contains project/tab/row references, issue types, identity-column names, field names, and recommended actions. It deliberately excludes cell values and financial amounts; it does not write a file or modify records.

**Verification**
- Database Schema Regression #45 passed on source implementation commit `c0508a31f59593848f93aa178be488060c402fd2`.
- WBS Leaf Regression #126 passed on the same source implementation commit.
- Database Schema Regression #46 passed on test commit `2ffa5fc061a8b9dad57f586bce8faa789c25e132`; 32 tests passed, 0 failed.
- The reconciliation export tests confirm project scoping, CSV escaping, permission checks, and omission of sample sensitive identity values from the export rows.
- These are GitHub automated source/regression checks. They are not Apps Script runtime, browser, live Google Sheets, or operational acceptance tests.

**Current disposition**
- SI-D01 remains **In Progress**; do not start SI-D02.
- WP-SI01 remains **In Progress**; WP-SI02–WP-SI06 remain **Not Started**.
- Remaining SI-D01 work: inspect all remaining UI/server consumers against the actual sample workbook header set; validate API/adapter create-read-update-delete orchestration through isolated runtime-style mocks (not live Sheets); decide whether to add a user-facing download control for the redacted reconciliation CSV; complete final security review of diagnostics/export permissions and bounded output.
- The repository sample workbook is not evidence of the current live workbook schema. No claim is made that the actual live spreadsheet has these headers.
- Preserve all existing project IDs, physical headers, stage-specific quantities, financial-only fields, and distinct status meanings. Do not automatically reconcile, migrate, backfill, rename, or append headers.

**Latest known source/test commit:** `2ffa5fc061a8b9dad57f586bce8faa789c25e132` (2026-12-19). Subsequent commits in this documentation update sequence only update tracking/handoff documents. Recheck the actual branch HEAD and CI before the next implementation step.


## SI-D01 continuation checkpoint — sample workbook alignment and read-only presentation (2026-12-19)

### Sample workbook header inspection (actual uploaded file)
Inspected `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` from its workbook bytes, not inferred from prior notes.
- Physical WBS tab names in the workbook are `Module`, `Activity`, and `Task`; source `DB_CONFIG.TABS` maps `MAIN_WBS` → `Module`, `SUB_WBS` → `Activity`, and `ACTIVITIES` → `Task`. The workbook has no separate `Main_WBS`, `Sub_WBS`, or `Activities_Schedule` tabs.
- The Phase 10 sample `Procurement_Logistics` tab has 17 physical headers: `Procurement_ID`, `Project_ID`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Item_Description`, `Item_Category`, `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, `Expected_Delivery_Date`, `Actual_Delivery_Date`, `Logistics_Status`, `Remarks`.
- The Phase 10 sample `Financial_Monitoring` tab has 12 physical headers: `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.
- Both Phase 10 sample tabs contain header rows but zero non-empty data rows. This validates the sample's header contract only; it is not evidence of the current live Google Sheet schema or its data.

### Source/UI changes
1. Phase 10 write compatibility now returns the exact available physical headers as read-only metadata; it does not add, rename, or mutate columns.
2. Procurement read view now derives columns from the physical headers. For the sample legacy schema it displays the staged required/ordered/delivered/outstanding quantities, manufacturing status, expected/actual delivery dates, and logistics status. It does not fabricate a single `Quantity`, `Unit_Cost`, `Total_Cost`, or `Delivery_Status` value.
3. Financial read view now displays physical legacy fields when present, including remaining budget, forecast cost, stored cost variance, payment milestone, and payment status. Calculated Budget − Actual variance is labeled separately from stored `Cost_Variance`.
4. Procurement summary now states that delivery status is not in the schema when the physical `Delivery_Status` header is absent. It does not count every row as a missing delivery status. `Logistics_Status` remains independent.
5. Added a user-facing **Download Redacted Reconciliation CSV** control. The export remains permission-scoped to both Procurement and Financial Monitoring view access, project-scoped, metadata-only, and read-only. It omits record IDs and cell values/financial amounts, exports at most 50 examples per issue type, and returns truncation metadata with a user notice.

### Test coverage and CI
- Added isolated mocked API create → update → delete round-trip tests for both canonical Procurement and Financial schemas.
- Added cross-project update rejection coverage.
- Added tests proving the sample legacy physical schemas reject both create and update attempts before any row write or audit event, because required canonical fields are not physically supported.
- Added sample-header contract and schema-driven UI tests, including distinct delivery/logistics status handling and redacted CSV download/truncation tests.
- Database Schema Regression #55 passed on test commit `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`: 39 tests passed, 0 failed.
- WBS Leaf Regression #134 passed on UI/source commit `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`.
- Source change commits in this checkpoint: compatibility header metadata `8ff4992bbff902babc0983f63d35f0fc697f57dd`; physical-header Procurement table `8ae30db3da33e49d57bbd6cf5f2b0ff9d19d4538`; physical-header Financial table `ff666bb4f4eb64e731d65bc940bfb499fe4a60a9`; status-schema semantics `c1ef0e934d673dab565c03854b07b121620a84af`; reconciliation export truncation metadata `37d3744589d55a5d61e0133d69d729d6e2d1cc05`; CSV download UI `d5e30f7c9b233780e8eefb4915262f235d0f92f6`; delivery-status blank-state refinement `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`; final tests `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`.

### Current disposition and controls
- SI-D01 remains **In Progress**. WP-SI01 remains **In Progress**. Do not start SI-D02.
- Approved branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- No merge, deployment, paid service, live Google Sheets read/write, browser acceptance test, schema migration, data migration, automatic reconciliation, or physical header changes were performed.
- Continue next with API permission/identity/transaction consistency review, adapter edge cases against the sample's physical fields, and audit remaining direct Phase 10 consumer reads. Do not infer semantics for stage quantities or map `Logistics_Status` to `Delivery_Status`.


## SI-D01 continuation checkpoint — Phase 10 CRUD/audit consistency and authorization (2026-12-19)

### Source-level integrity changes
- Added `withPhase10MutationLock_` so Procurement/Financial create, update, and delete serialize the identity read, primary row mutation, and audit write under one Apps Script script lock. Database write helpers detect an already-held lock and do not release the caller's lock.
- The project-scoped Procurement/Financial read API and redacted reconciliation export use the same lock so they do not observe an intermediate Phase 10 mutation while its audit write/compensation is in progress.
- Create: if audit insertion fails after the data row is inserted, the code attempts to delete the just-created row by its physical identity. If rollback cannot be confirmed, it raises an explicit manual-reconciliation error.
- Update: captures the prior values only for the physical columns being changed. If audit insertion fails, it attempts to restore those columns; unrelated columns/formulas remain untouched. Rollback uncertainty is surfaced explicitly.
- Delete: captures the original row values and formulas, deletes under the lock, and restores the row at its original position if audit insertion fails. The restoration helper rewrites the original formulas after values. Rollback uncertainty is surfaced explicitly.
- These are lock-serialized operations with compensating rollback, not a claim of an ACID transaction across Google Sheets. Manual/external edits outside the Apps Script lock are not serialized by this mechanism.
- Save endpoints now authorize create/edit permission before looking up a supplied record ID. Unauthorized callers cannot use the endpoint to distinguish an existing ID from a missing one. Project ownership is still checked after the authorized lookup and before mutation.
- Delete endpoints already authorize before identity lookup and now use the same serialized/compensating mutation path.

### Regression evidence
- Isolated canonical-schema mocked API tests exercise Procurement and Financial create → update → delete, verify lock ownership remains held through audit writes, and verify lock release afterward.
- Failure-injection tests verify create rollback, update rollback, delete restoration, and formula restoration when audit insertion fails.
- Cross-project update protection and permission-before-identity-lookup behavior are tested.
- Sample legacy physical schemas still reject create and update before any physical write or audit event.
- Database Schema Regression #66 passed on commit `5f6b576c5698a7981d46d814d406723c038b6794`: 43 tests passed, 0 failed.
- WBS Leaf Regression #138 passed on commit `fdb0a3563df79393e57d5de15b9648ddaad705cf`.
- The previous unsuccessful CI attempts were test harness/expectation issues during development; the current head's database and WBS runs are green.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. Do not start SI-D02.
- Continue with a final source audit of other Phase 10 read consumers and review compensation edge cases (especially a failure after the primary write but before audit insertion). No live Google Sheets validation, browser acceptance, deployment, merge, or physical schema/data change was performed.
- Current working branch remains `pms-modernization/workspace-actions-and-compact-forms`; do not create another branch.


## SI-D01 continuation checkpoint — downstream consumer lock coverage (2026-12-19)

### Remaining Phase 10 consumer audit completed
A repository-wide source scan of `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `Presentation.html`, and `index.html` found no remaining `Schedule_Activities` references. All WBS schedule references use the current `Task` tab configuration.
- Portfolio dashboard reads Procurement and Financial records together under one Phase 10 read lock and normalizes both before aggregation.
- Executive dashboard, Phase 12 CSV export, and Phase 14 alerts use the safe Phase 11/12/14 readers; those readers now take the Phase 10 lock when the requested tab is Procurement or Financial Monitoring.
- The project module report now locks its Procurement/Financial read and normalizes the physical rows before returning report data.
- The project-scoped Procurement/Financial UI read and redacted reconciliation export were already locked in the prior checkpoint.
- The Phase 10 safe sheet reader also uses the lock for all downstream callers.
- All inspected Phase 10 downstream consumers use canonical normalization with original physical fields preserved. `Logistics_Status` remains separate from `Delivery_Status`; legacy stage quantities and financial-only fields are not reinterpreted.

### Transaction and authorization review
- The CRUD lock spans identity lookup, permission/project checks, physical mutation, and audit write.
- Reads that can observe Phase 10 records now share the lock, including the portfolio dashboard and project report.
- Save permission checks precede identity lookup; cross-project ownership checks remain before mutation.
- Create/update/delete audit-failure compensation remains best-effort with explicit error reporting if rollback cannot be confirmed. This is not an ACID transaction and does not serialize manual/external edits made outside the Apps Script lock.

### Latest verification
- Database Schema Regression #72 passed on source commit `3b34fc4675a92d667f67d7d15f347359108cdfa3`: 44 tests passed, 0 failed.
- WBS Leaf Regression #141 passed on the same source commit.
- Test coverage includes canonical/legacy/mixed adapter round trips, sample workbook write rejection, isolated CRUD round trips, lock ownership, audit-failure rollback and formula restoration, authorization-before-lookup, cross-project rejection, downstream consumer locking, and redacted reconciliation export.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. SI-D02–SI-D06 remain **Not Started**.
- Remaining SI-D01 work is acceptance/evidence review of the source-level safeguards and a final check of reconciliation export limits/permissions. No live spreadsheet, browser, or production acceptance was performed; no schema/data changes, merge, deployment, or paid service occurred.
- Continue on the existing single branch `pms-modernization/workspace-actions-and-compact-forms` only.

## SI-D01 continuation checkpoint — primary-write compensation and reconciliation review (2026-12-19)

- Phase 10 CRUD recovery now covers primary write helpers that throw after a write may already have been applied, in addition to the existing audit-write failure compensation.
- Create recovery reads back the generated identity and removes only one uniquely matched row. Update recovery restores only known before/after field states and refuses to overwrite unexpected values. Delete recovery reads back the identity and restores the captured values/formulas if the row has disappeared.
- Four new isolated regression tests cover these paths and endpoint wiring. Database Schema Regression #75 passed: 48 tests, 0 failures, commit `1f88042434161f6a53b966575227ba3622f77e91`.
- Reconciliation CSV review confirms dual server-side view permission checks, selected-project scoping, metadata-only output, no cell/record identity values or financial amounts, 50 examples per issue type per module, and a surfaced truncation notice.
- This does not provide ACID semantics or serialize manual/external spreadsheet edits. Live Sheets, Apps Script runtime, browser, and operational acceptance remain untested.

**Disposition:** SI-D01 remains In Progress; WP-SI01 remains In Progress. SI-D02–SI-D06 remain Not Started. **Next:** final SI-D01 exit-evidence review against `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`; do not begin SI-D02.

## SI-D01 source closeout; SI-D03/SI-D13 active — 2026-12-19

- SI-D01 source-level implementation is complete under the approved preserve-rather-than-guess mapping policy. See `WP-SI01_SI-D01_CANONICAL_MAPPING.md`; live acceptance and schema migration remain separately gated.
- SI-D03 now checks source-module view permissions for workload, finance and procurement before Alert Thresholds reads.
- SI-D13 adds a shared source-module guard to Project Overview, Portfolio, Executive Dashboard, Schedule Risk, Cross-Module Work, Project Reference Names and Escalations. Financial/procurement KPI values are null/Restricted when the caller lacks those permissions.
- Client presentation now has a distinct `Client_Presentation_Export` permission. It is default-deny for every role (including Administrator) until explicit view/export grants are set in `Role_Permissions`; generation also checks the selected source modules. No live role permission data was changed.
- Validation: Composite Permission Regression #3 7/7; Database Schema Regression #82 48/48; WBS Leaf Regression #148 93/93.

**Next work:** SI-D03/SI-D13 negative integration coverage for Digest/Escalation/Snapshot and UI restricted states. SI-D02 remains Not Started. WP-SI01 remains In Progress.

## Structural Integrity progress — 2026-12-19

Source-level implementation is complete for SI-D01, SI-D02, SI-D03, SI-D09 and SI-D13. Evidence is recorded in the dedicated SI-D01, SI-D02 and SI-D09 files and the source-of-truth defect register.

- Project overall planned/actual progress is now derived from WBS and read-only in the Project Register. Direct create/update overrides are validated and rejected.
- `Approved Activity Weights` is canonical; `Approved Task Weights` is accepted as a legacy alias without rewriting existing stored labels.
- Alert, schedule-risk, cross-module, Project Overview, Portfolio, Executive Dashboard, reference-name, Escalation, Digest and Snapshot paths enforce source-module view permissions.
- Client presentation uses a separate default-deny `Client_Presentation_Export` entitlement plus selected source-module permissions. No live role grants were changed.

Latest CI: Composite Permission #12 15/15; Project Progress Integrity #7 11/11; Database Schema #91 48/48; WBS Leaf #161 93/93.

**Next approved work:** SI-D10 and SI-D11 together. 8 SI-D findings remain; WP-SI01 is still In Progress. Live/runtime acceptance, schema migration, deployment and merge remain excluded.

## Structural Integrity update — SI-D10 / SI-D11 complete at source level (2026-12-19)

- SI-D10 and SI-D11 are now source-level complete. Project Overview and Gantt use a shared server-derived progress/weight projection and canonical Task parent-chain validation.
- Quantity-based effective progress and minimum-one weight fallback match the roll-up engine. Raw Task.Actual_Progress and existing weights remain unchanged.
- Orphan Tasks are surfaced with IDs/reasons, excluded from valid progress weighting, and never auto-repaired or reparented. Valid direct Module→Task records remain supported.
- Baseline snapshots retain raw source arrays; derived projection fields are not persisted into immutable baseline JSON.

CI at source/test checkpoint `046d98cc73e4ef2af821834fb6b838e360d4543f`: WBS Leaf #184 95/95; WBS Consumer Parity #2 102/102; Project Progress Integrity #27 11/11; Database Schema #105 48/48; Composite Permission #22 15/15.

6 findings remain (0 Critical, 1 High, 5 Medium, 0 Low): SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12. **Next:** SI-D04 Weekly Report mapping. WP-SI01 remains In Progress; runtime/browser/live Sheets acceptance remains excluded.

## Structural Integrity progress — 2026-12-19 (SI-D10/SI-D11)

Source-level implementation is now complete for SI-D01, SI-D02, SI-D03, SI-D09, SI-D10, SI-D11 and SI-D13.

- Effective Task progress and weight-basis projections are shared by the roll-up engine, Project Overview and Gantt. Quantity-derived values do not overwrite raw Task progress.
- A single parent-chain validator distinguishes valid direct Module→Task records from orphan Tasks. Orphans are excluded from valid progress and surfaced as diagnostics; no automatic repair occurs.
- Project Register overall progress remains WBS-derived/read-only; progress method aliases are canonicalized without rewriting historical values.
- Composite source-module permissions and default-deny Client Presentation export remain enforced.

Latest CI: WBS Consumer Parity #6 103/103; Project Progress Integrity #28 12/12; Database Schema #106 49/49; Composite Permission #25 16/16.

**Next approved work:** SI-D05, SI-D06, SI-D07 and SI-D08 together. SI-D04 and SI-D12 remain final. 6 SI-D findings remain; WP-SI01 is still In Progress. Live/runtime acceptance, schema migration, deployment and merge remain excluded.

## Sequence correction — SI-D04 is next (2026-12-19 10:12 UTC)

This correction supersedes any immediately preceding checkpoint text that says to start SI-D05–SI-D08 next. The approved sequence in Section 4 of `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` is controlling:

1. SI-D01
2. SI-D03/SI-D13
3. SI-D02/SI-D09, then SI-D10/SI-D11
4. **SI-D04 — next**
5. SI-D05/SI-D06
6. SI-D07
7. SI-D12
8. consolidated source-level regression

The remaining findings are SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12: **6 total — 0 Critical, 1 High, 5 Medium, 0 Low**. SI-D04 is High; SI-D05–SI-D08 and SI-D12 are Medium. Do not start SI-D05–SI-D08 until SI-D04 is completed. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## Structural Integrity update — SI-D04 complete (2026-12-19)

SI-D04 is source-level complete. The Weekly Report save API now accepts legacy request aliases but writes canonical fields only. The same canonical-first dual-read adapter normalizes historical records for the Weekly Reports API and Project Overview. Weekly Report form submission, cards, edit, Overview narrative, print and CSV export now use canonical properties. Pending Activities and Next Steps remain separate. Legacy columns and historical values were not migrated or rewritten.

CI at source/test checkpoint `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`: Weekly Report Contract #5 5/5; WBS Leaf #189 95/95; WBS Consumer Parity #8 102/102; Project Progress Integrity #33 11/11; Database Schema #109 48/48; Composite Permission #27 15/15.

8 source-level findings are complete: SI-D01, SI-D02, SI-D03, SI-D04, SI-D09, SI-D10, SI-D11 and SI-D13. 5 remain (0 Critical, 0 High, 5 Medium, 0 Low): SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12.

**Next approved slice:** SI-D05 and SI-D06 together. This follows Section 4, step 5 of the approved recovery plan. SI-D07, SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress; runtime/browser/live Sheets acceptance remains excluded.

## Superseding sequence correction — SI-D04 is complete; SI-D05/SI-D06 are next (2026-12-19 10:18 UTC)

The immediately preceding correction that named SI-D04 as next is stale and is superseded by the later verified programme checkpoint. **SI-D04 is already Source-level implementation complete**, documented in `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md` and the later DEVELOPMENT_STATUS / ROADMAP / SESSION_HANDOFF checkpoints. Do not repeat SI-D04.

The remaining findings are **SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12**: 5 total — **0 Critical, 0 High, 5 Medium, 0 Low**. The next approved slice is **SI-D05 and SI-D06 together** (Section 4, step 5). SI-D07, SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## WP-SI01 progress — SI-D05 / SI-D06 complete (2026-12-19)

SI-D05 and SI-D06 are source-level complete. See the dedicated dependency reconciliation and archive/restore status records. The implementation makes `Schedule_Dependencies` authoritative, adds read-only integrity diagnostics and journaled Task relation synchronization, and restores a Project's recorded pre-archive status or requires an explicit legacy status choice.

CI at source/test checkpoint `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`: 289 passed / 0 failed across seven regression workflows.

3 findings remain: SI-D07, SI-D08 and SI-D12 (all Medium). **Next: SI-D07 only.** SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress. No live Sheet changes, migrations, deployment, merge, paid services or runtime acceptance.

## SI-D07 complete — 2026-12-19

SI-D07 is **Source-level implementation complete**. See `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

- Preflight covers all 25 configured core tables; checks exact ordered schema-v2 headers, missing tabs, duplicate/blank headers and IDs, formulas, unclassified source tabs, WBS/User/project/dependency/progress references and dependency cycles.
- Preview is read-only; import repeats preflight under a script lock before creating a full backup.
- Import is sequential and explicitly non-atomic. Per-table progress and partial failure return the exact backup, completed/attempted tables and persistence stage; blind retry is prohibited.
- Three optional ancillary tables and two workbook-only tabs are excluded and preserved.
- Corrected over-escaped Google Sheets ID parsing in both preview and import APIs.
- UI now identifies when the partial-failure Audit_Logs event could not be written.

CI: Database Import Preflight and Recovery #5 9/9. Existing seven regression suites passed at the import source correction: 289/289 combined. Affected UI regressions also passed after the status-message refinement.

**Remaining WP-SI01 findings:** SI-D08 and SI-D12 (both Medium). **Next approved sequence item:** SI-D12, Section 4 step 7. SI-D08 remains open; its SI-D01 dependency is resolved but the committed-cost source/aggregation is not implemented. WP-SI01 remains In Progress. Live Sheets/runtime/browser acceptance remains reserved for the user.

## SI-D12 complete — 2026-12-19

SI-D12 is **Source-level implementation complete**. See `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`.

Project snapshots now use the selected project's own authorized Executive Dashboard row even when its budget and actual are both zero. Portfolio summary values are used only for explicit portfolio scope (blank Project_ID). A missing selected project row throws an explicit error, and snapshot capture stops before sheet creation/append. No schema or historical snapshot changes occurred.

Regression: Project Progress Integrity 16/16; Composite Permission 16/16; Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. **302 passed, 0 failed** across eight workflows.

**One finding remains:** SI-D08 (Medium), committed-cost aggregation for PMO snapshots. SI-D01's mapping dependency is resolved; the committed-cost source/permission-gated Executive/portfolio aggregation remains outstanding. **Next: SI-D08**, then consolidated source-level regression. WP-SI01 remains In Progress; live acceptance remains reserved for the user.

## SI-D08 complete — WP-SI01 exit evidence in progress (2026-12-19)

SI-D08 is **Source-level implementation complete**. See `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md`. Committed totals now use the shared Financial_Monitoring aggregation, support canonical `Committed_Amount` and legacy `Committed_Cost`, are permission-gated, and distinguish unavailable from valid zero. Executive/portfolio, Phase 10 Financial, PMO Digest, snapshot and UI consumers are aligned. Procurement is not used as a substitute.

**WP-SI01 source-level findings:** SI-D01–SI-D13 complete; SI-D14 closed. No open SI-D finding remains. Consolidated source regression #1 passed **215/215**.

**WP-SI01 is not yet closed.** The exit audit (`WP-SI01_EXIT_GATE_AUDIT.md`) has two partial evidence items: complete dynamic reader/writer/consumer crosswalk for the 28 source-owned tabs, and concise Progress Log apply/user multi-tab recovery crosswalk. Complete these and record the formal source-level exit decision. WP-SI02 remains Not Started until then. Live acceptance remains reserved for the user.

## Structural Integrity programme status — 2026-12-19

WP-SI01 is complete at source level (223/223 consolidated tests; SI-D01–SI-D13 complete; SI-D14 closed). See `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md` and `WP-SI01_EXIT_GATE_AUDIT.md`.

WP-SI02 — WBS & Database Structural Integrity — is the next approved package. Audit/classification only; preserve existing headers/data and do not make schema changes without separate explicit approval. WP-SI03–WP-SI06 remain Not Started.

## WP-SI02 kickoff — 2026-12-19

**WP-SI01:** Complete at source level (Consolidated Source Regression #2: 223/223; run 50480503649). Live Sheets, Apps Script runtime, browser and identity/role acceptance remain Pending User Acceptance.

**WP-SI02 — WBS & Database Structural Integrity:** In Progress; audit/classification only. See `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.

Initial baseline:
- Code manifest: 28 tabs / 421 ordered headers; DB_CONFIG: 25 required core tabs; three optional lazy-created application-owned tabs.
- Supplied sample workbook: 29 tabs / 424 nonblank headers / 514 non-empty data rows. It contains all 25 configured tabs plus Escalations and Client_Presentations; optional PMO_Snapshots is absent; Roles and Import_Export_History are workbook-only/uncertain.
- Per-tab header counts match for the 27 shared tabs, but exact ordered header-name comparison is still pending.
- `Task.Sub_Sub_WBS_ID` has no literal application/test reference outside the schema manifest; keep it Uncertain pending dynamic/external/legacy review.
- `Projects.WBS_Hierarchy_Depth`, generic WBS parent metadata, dependency mirrors, User assignment aliases and Weekly Report historical aliases require explicit field-level contract classification.

No schema change, header change, migration, historical rewrite, live workbook operation, deployment, merge or paid service is authorized. Next: exact header comparison and core WBS field/relationship inventory. WP-SI03–WP-SI06 remain Not Started; the six-package sequence is unchanged.

## WP-SI02 sample-header reconciliation — 2026-12-19

**Completed:** exact ordered header comparison for the supplied sample workbook: 27 shared tabs / 408 headers / zero mismatches. Optional `PMO_Snapshots` is absent; workbook-only `Roles` and `Import_Export_History` are retained and not in the source manifest.

**New field-format findings:** `Projects.WBS_Hierarchy_Depth` contains two date-typed/date-formatted populated cells and one numeric cell although source expects a numeric depth; `System_Settings.Setting_Value` is heterogeneous text/boolean; `Deliverables.Revision_Number` is mixed text/numeric but UI intentionally declares text; `Task.Sub_Sub_WBS_ID` appears in historical Audit_Logs JSON despite no current literal app/test reference, so it is Historical + Compatibility / Uncertain, not Unused.

See `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`. Next: field-by-field WBS core inventory and relationship contract. No schema/header/data change is authorized.

## WP-SI02 WBS field-contract refinement — 2026-12-19

- `Projects.WBS_Hierarchy_Depth`: legacy/compatibility field with unclear semantics (create clamp 1–3; Module/Activity threshold checks; backward-compatible depth endpoint fixed at 2; active dashboard fixed two-tier). Preserve pending explicit contract.
- `Task.Actual_Duration`: physical Task field with one populated sample cell, but no current Task save writer or Task/Gantt reader identified; preserve as Historical/Compatibility/Uncertain.
- `Task.Sub_Sub_WBS_ID`: no current literal source/test consumer, but historical Audit_Logs snapshots retain it; Historical + Compatibility/Uncertain, not Unused.
- Corrected WBS execution contract's physical Task mapping to `Task`.

Next: finish WBS core field-level classification and cross-consumer evidence. No schema mutation.

## WP-SI02 WBS core inventory progress — 2026-12-19

Initial source-backed field contracts now cover 7/28 manifest tabs and 149/421 fields:
- Projects + Module: `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md` (54).
- Activity + Task: `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md` (62).
- Schedule_Dependencies + Progress_Updates + Project_Baselines: `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md` (33).

Key contracts: direct Module→Task remains valid; invalid nonblank Activity links are orphans; Task Is_Archived blank is currently active; Schedule_Dependencies is authoritative with legacy Task mirrors; Progress_Updates is evidence-only until approval/application; Baselines capture archived WBS rows and active dependencies. Task.Actual_Duration and Sub_Sub_WBS_ID remain historical/compatibility uncertain; WBS_Hierarchy_Depth requires a decision.

**Next:** inventory remaining 21 tabs / 272 fields, starting with Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions. WP-SI02 remains In Progress; no schema changes.

## WP-SI02 field inventory progress — 2026-12-19

First-pass source-backed inventory now covers **12/28 tabs / 200/421 fields**:
- Projects + Module (54)
- Activity + Task (62)
- Schedule_Dependencies + Progress_Updates + Project_Baselines (33)
- Users + Project_Assignments + Auth_Credentials + Auth_Sessions + Role_Permissions (51)

New inventory: `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md`.

Important findings: normalized assignments are authoritative over legacy Users.Assigned_Project_IDs; assignment role/status/timestamp pairs still need canonical precedence; API aliases Role_ID and Department_Or_Team are not physical headers; credential/session verifier values are sensitive and were not reproduced; Role_Permissions is constrained by role ceilings and canonical Task key.

Remaining: 16 tabs / 221 fields. Next: Project Controls, Weekly Reports, Team Workload, Procurement/Financial and ancillary tables. WP-SI02 remains In Progress; no source/schema/live data changes.

## WP-SI02 Project Controls and workload inventory — 2026-12-19

Coverage is now 20/28 tabs / 314/421 fields. New document: `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md` (114 fields across Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals and Team_Workload).

Confirmed audit findings: generic Project Controls save does not enforce WBS reference, required-field, enum, date or numeric constraints server-side; Risk rating defaults invalid inputs to 3; Team_Workload save does not validate WBS parent chains and accepts >100 per-row allocation; registry/workload deletes are physical with Audit_Logs before-images. No remediation implemented.

Remaining: 8 tabs / 107 fields — Weekly Reports, Procurement, Financial, System Settings, Audit Logs and ancillary app tabs. WP-SI02 remains In Progress.

## WP-SI02 — complete first-pass field inventory checkpoint (2026-12-19)

**Inventory coverage:** 28/28 schema-v2 manifest tabs; 421/421 fields. Six dedicated inventories are consolidated by `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md`. The supplied sample workbook has 27 shared tabs / 408 headers with exact ordered-name parity and zero mismatches; optional PMO_Snapshots is absent and workbook-only Roles / Import_Export_History remain externally uncertain.

The complete inventory confirms source-level gaps and compatibility concerns, including generic Project Controls API validation, Team_Workload WBS/percentage validation, assignment field precedence, Activity predecessor semantics, import/export parity, audit redaction/identity, Client Presentation public output, and PMO snapshot assignment scope. These are findings only; no remediation was silently implemented.

**Next WP-SI02 action:** cross-consumer writer/reader trace for all 421 fields, including dynamic registry, import/export/backup/restore, JSON snapshots, report/export/client presentation, PMO digest/snapshot and manual/external consumers. Then complete relationship matrix and evidence-backed remediation decisions. WP-SI02 remains In Progress; no schema/header/API behavior change is authorized without separate explicit approval.

## WP-SI02 cross-consumer audit — first focused pass (2026-12-19)

Completed a source recheck of Project Controls, Team_Workload, Client Presentations and PMO Snapshots. Findings are documented in the field-contract files and coverage matrix.

- Project Controls generic API does not enforce configured WBS relationships or UI field constraints, accepts caller fields outside the UI schema, performs existing-record lookup before authorization on save, and lacks a compensating audit-failure path.
- Team_Workload has corresponding WBS, numeric/date/status validation and audit-failure gaps.
- Registry and workload renderers have unescaped database-to-HTML sinks, including Repository URL href handling.
- Client Presentation sanitizer/status gates and PMO Snapshot assignment-scope filtering/own-row audit IDs are verified by source tests; earlier preliminary exposure/scope findings are superseded.
- Remaining ancillary risks include existing-header reconciliation, Client Presentation generation audit/ID collision, and Snapshot append/audit uncertainty.

**Next:** trace import/export/backup/restore and JSON snapshot paths, then report builders/exports and PMO Digest/Snapshot consumers. Audit only; no remediation is authorized yet.

## WP-SI02 import/export/backup/restore audit — first pass (2026-12-19)

Completed source inspection of database backup, import preflight, sequential import/journaling, Start Fresh, scoped CSV export, Phase 10 reconciliation export and project module report readers. Evidence: `WP-SI02_IMPORT_EXPORT_BACKUP_RESTORE_AUDIT.md`.

Key findings: 25-tab import excludes 3 optional ancillary tabs and 2 workbook-only tabs; preflight checks selected structural relationships but not the complete field validation contract; import is non-atomic with backup/journaling but no automatic restore; Start Fresh clears 19 tabs and lacks per-table failure journaling while leaving optional ancillary rows untouched; backup is full spreadsheet but import restore is partial; safe export reads can mask errors as empty data.

Latest tested source checkpoint CI: Consolidated Source Regression #11 223/223; Composite Permission #63 16/16. No live backup/import/restore/Start Fresh/export operation was executed.

**Next:** finish Weekly Report/report-builder/export and PMO Digest/Snapshot/JSON snapshot consumers, then relationship matrix and remediation decision package. No source/schema remediation during audit.

## WP-SI02 Weekly Report / Digest / Snapshot consumer audit — first pass (2026-12-19)

Created `WP-SI02_WEEKLY_REPORT_DIGEST_SNAPSHOT_CONSUMER_AUDIT.md`.

Confirmed: canonical-first Weekly Report alias normalization for primary reads and Project Overview; canonical-only writes; snapshot scope and own-ID audit checks; digest builder propagates source permission failures.

Open: raw Weekly Report module export parity; server-side percentage bounds; WBS lookup permission gate on Progress endpoint; direct digest dispatch caller-supplied text/source permission revalidation; email-before-audit recovery; trigger config partial state/hour 0/scheduled audit; snapshot/escalation existing-header checks, silent empty-on-read-failure, append/audit recovery and snapshot idempotency.

**Next:** finish remaining source consumers, then complete relationship matrix and consolidated remediation decision package. No code/schema remediation during audit.

## WP-SI02 complete first-pass relationship matrix — 2026-12-19

Created `WP-SI02_RELATIONSHIP_MATRIX.md`, covering all 28 manifest tabs and their primary identities, parent/reference fields, semantics, source enforcement, import/export/report/snapshot consumers and compatibility risks.

The matrix consolidates WBS, dependencies, Progress_Updates, baselines, user assignments/auth, Project Controls, Team_Workload, Procurement/Financial, Weekly Reports, Audit_Logs, Escalations, Client Presentations and PMO Snapshots. It explicitly preserves direct Module→Task, the three progress target modes, canonical/legacy aliases, free-text identity, polymorphic/embedded historical references and workbook-only uncertainty.

**Remaining WP-SI02 work:** finish external/manual consumer and complete field-level writer/reader parity, reconcile every relationship against import/export/restore and JSON snapshot paths, then prepare the evidence-backed remediation decision package. No source/schema changes yet.

## WP-SI02 Portfolio / Schedule Risk consumer audit — 2026-12-19

Created `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

**Important finding:** Schedule Risk reads date/status property names that do not match the current schema-v2 fields for Activity, Milestones, Deliverables and Permits; it reads Activity but not Task. It can miss real schedule dates and Task deadlines. Alert Thresholds uses Delivery_Status although the physical Procurement contract keeps Manufacturing_Status and Logistics_Status distinct. Phase 11/14/15/18/19/12 safe readers can hide source/schema errors as empty data, yielding false zero counts.

Project Overview and Portfolio use current schema fields and source permissions; their direct read errors generally propagate. Next: consolidate findings and decisions before any source change.

## WP-SI02 consolidated defect register — 2026-12-19

Created `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`, mapping 20 provisional findings to affected fields, source consumers, priority, test gaps and proposed decisions. It separates confirmed defects from policy/compatibility uncertainties and records verified controls and superseded preliminary findings.

**Next:** prepare the separate remediation decision package for review. Do not implement code/schema changes until the package's decisions are explicitly approved.

## WP-SI02 remediation decision package drafted — 2026-12-19

Created `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md` (D01–D16). It proposes decisions for Schedule Risk field mappings, fail-closed aggregate readers, Project Controls/Team_Workload server validation, Progress-to-WBS permissions, Weekly Report parity, Digest dispatch/trigger, ancillary recovery, import/restore/Start Fresh, audit redaction, Procurement status semantics, assignment field precedence, Activity predecessor compatibility, Client Presentation generation audit and HTML output encoding.

**Status:** Draft for explicit approval only. No source/schema remediation has been implemented. Existing SI01 approvals do not automatically approve WP-SI02 decisions.

## WP-SI02 approved remediation implementation — pass 01 (2026-12-19)

The user approved all D01–D16 in `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md`. Implementation is recorded in `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`.

Implemented source-only controls include schema-v2 Schedule Risk mappings (Activity baseline-only; Task forecast/baseline), strict aggregate source availability, Project Controls allowlists/WBS validation, Team_Workload 0–100/date/status/WBS validation, Progress WBS permission, Weekly Report validation/export parity, server-generated Digest dispatch, recoverable trigger replacement and scheduled audit, ancillary header validation/compensation and Snapshot idempotency, import semantic validation, Start Fresh 22 operational-tab scope with backup/journal/partial-failure outcomes, audit redaction, canonical assignment status, Client Presentation generation audit/UUID identity and HTML output encoding.

**CI:** WP-SI02 Source Integrity Regression passed at `832a2a4b9d10326e5004cf96bde1a377434b133b`. The Project Progress/Client Presentation and WP-SI01 consolidated workflows had earlier failures caused by test harness mocks missing the new ancillary header validator / row index; those mocks have been updated and the full workflow set must be rerun.

**Residual:** D10 remains partial because the existing 25-table import is not a full 28-tab restore. External/manual workbook consumer review and SI02-F20 (not in approved D01–D16) remain open/deferred. No live Sheets, trigger, email, backup, import, restore, Start Fresh, deployment or merge operation occurred.

## WP-SI02 cross-suite CI gate closed — 2026-12-19

Final source/mock reruns succeeded: WP-SI01 Consolidated Regression (50490145974), Project Progress and Client Presentation Security Regression (50490146021), and WP-SI02 Source Integrity Regression (50489830696). The earlier harness-only failures are resolved.

WP-SI02 remains In Progress due to external/manual workbook consumer uncertainty, D10's incomplete 28-tab restore design, and deferred SI02-F20. These are explicit residual gates, not a reason to repeat the same CI run.


## WP-SI02 exit-gate audit — 2026-12-19

Created `WP-SI02_EXIT_GATE_AUDIT.md` after the approved D01–D16 source implementation and successful cross-suite CI reruns. WP-SI02 remains In Progress: external/manual workbook consumers are Unknown; D10 remains a 25-table importer rather than a full 28-tab restore; SI02-F20 remains deferred and unchanged. Do not start WP-SI03 or expand restore/export behavior until the residual decision gates are resolved or the programme owner explicitly changes the sequence. No live or production acceptance is implied.


## WP-SI02 follow-up proposals — 2026-12-19

D17 (full 28-tab application-owned restore) and D18 (strict scoped CSV key/read-availability contract) were approved and implemented at source level. External consumer inventory confirmed no Excel workbooks, external scripts/automations, external dashboards/reports, manual copying/reporting or external Roles/Import_Export_History consumers. WP-SI02 is formally CLOSED; see `WP-SI02_EXIT_GATE_AUDIT.md`.


## WP-SI02 D17 / D18 implementation checkpoint — 2026-12-19

User approved both D17 (full 28-tab application-owned restore) and D18 (strict scoped CSV dataset/read contract). Both are implemented at source/mock level on `pms-modernization/workspace-actions-and-compact-forms`. Restore now covers all 28 schema-v2 application-owned tabs / 421 ordered fields, blocks missing optional tabs, preserves workbook-only Roles and Import_Export_History, verifies a full backup through Drive before writes, and journals per-tab progress with DO NOT RETRY recovery metadata. CSV accepts only exact portfolio/workload/procurement/financials keys, preserves valid empty datasets, surfaces read/permission failures, and marks audit uncertainty explicitly. CI passed at tested source checkpoint `606693af12dc5ecf1a526373c57b32ac4e19664d` (WP-SI02 126/126, restore preflight 14/14, WP-SI01 230/230, plus the other listed regression workflows). No live Sheet/Drive operations, restore, runtime/browser/identity acceptance, deployment or merge occurred. External/manual workbook consumers remain Unknown; WP-SI02 remains In Progress and WP-SI03 must not start before a formal WP-SI02 exit decision.



## WP-SI02 external consumer-integrity review — 2026-12-19

The programme owner confirmed no external Excel workbooks, scripts/automations, dashboards/reports, manual copying/reporting, or external use of workbook-only `Roles` / `Import_Export_History`. No additional details were supplied. The external/manual inventory is therefore recorded as **user-confirmed: no known external consumers**.

A bounded repository source scan at `e7db6403234b67733bb28f17f6a6dd4374a36032` inspected `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, and `Presentation.html`. Spreadsheet I/O resides in Apps Script server files; browser HTML delegates to server APIs. No application reader/writer path for workbook-only `Roles` or `Import_Export_History` was found. This is not an external-account or live-workbook audit.

D17/D18 are approved and implemented at source/mock level: full 28-tab / 421-field application-owned restore and strict `portfolio` / `workload` / `procurement` / `financials` CSV contract. Earlier roadmap statements describing D10 or SI02-F20 as still open are superseded by the D17/D18 implementation checkpoint. WP-SI02 is ready for formal exit-gate reconciliation; do not begin WP-SI03 until that decision is recorded.


## WP-SI02 formal closure and WP-SI03 kickoff — 2026-12-19

The programme owner approved formal closure of WP-SI02 at the documented source/mock acceptance level. Closure evidence includes the 28-tab / 421-field inventory, sample workbook header reconciliation, relationship and consumer audits, approved/implemented D17 and D18, successful source/mock CI evidence, user-confirmed no known external/manual consumers, and the bounded repository source scan. See WP-SI02_EXIT_GATE_AUDIT.md.

Live Google Sheets/Drive, Apps Script runtime, browser, identity/role and production acceptance are not implied; they remain untested and outside scope. No live mutation, deployment, merge or paid service occurred.

**WP-SI02: CLOSED. WP-SI03: IN PROGRESS.** The next fixed package is WP-SI03 — Scheduling & Gantt Standardization. Its kickoff and initial source map are recorded in WP-SI03_SCHEDULING_GANTT_AUDIT.md. Continue on the same branch. WP-SI04 remains blocked until WP-SI03's formal exit decision.


## WP-SI03 source discovery checkpoint — 2026-12-19

WP-SI03 is In Progress. Initial source discovery and the first Schedule Rule & Consumer Matrix are recorded in WP-SI03_SCHEDULING_GANTT_AUDIT.md and WP-SI03_SCHEDULE_RULE_MATRIX.md. Confirmed findings include inclusive calendar-day duration, signed calendar-day schedule variance, Task forecast-to-baseline persistence fallback, Gantt quick-edit forecast defaulting, Forecast_Start_Date UI omission, decimal dependency lag write/read mismatch, timezone-sensitive Gantt tick formatting, duration override validation gaps and divergent date-sensitive timezone choices across consumers. These were source-observed findings. The approved WP-SI03 progress/schema contract is now implemented at source level; findings G01–G40 include corrections and remaining exit checks. See the 2026-12-20 checkpoint below.


WP-SI03 source-discovery has expanded through SI03-G17. The rule matrix now includes Project-level date defaults/projections and import/restore preflight parity. Confirmed source observations include project forecast-to-contract fallback, Project Actual date omissions in Overview/Client Presentation, WBS date-pair order not checked by import/restore, negative duration values not rejected by generic preflight, decimal lag accepted by writes/preflight but rejected by read projection, and Gantt timezone-sensitive tick labels. All remain audit findings; no code change authorized yet.


## WP-SI03 approved progress-measurement standard — 2026-12-19

The programme owner approved the integrated Project Controls Framework: quantity-based physical progress as preferred default; weighted milestone/step measurement for staged work; evidence-based manual percentage as a controlled exception; Level of Effort (LOE) only for genuine time-phased support work; separate roll-up weighting; weighted WBS aggregation; distinct Planned Progress, Physical Actual Progress, schedule performance and EVM; baseline/status-date/date-calendar governance; and integrated monitoring/reporting controls.

Created `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` as the binding target design. Important source finding: the current Project `Progress_Method` combines multiple concepts. Quantity-Based Accomplishment derives Task progress from quantities; Manually Approved WBS Weights controls sibling allocation; Approved Activity Weights uses existing WBS weights; Duration-Based Weighting uses Baseline_Duration as a roll-up weight basis and does NOT calculate elapsed-time physical progress. The target design explicitly separates execution-level measurement method from roll-up weight basis and preserves legacy behavior through a compatibility adapter.

Current physical schema constraints: Task has Target_Quantity, Actual_Quantity and Unit_Of_Measure; Activity and Module do not. Task has Activity_Weight; Activity/Module use WBS_Weight. Progress_Updates is an evidence/approval record. Do not imply quantity or milestone measurement is already supported at every hierarchy level, do not add schema fields without a field contract and migration/restore compatibility review, and do not treat Project Milestones as WBS execution children without an explicit relationship design.

**Next:** complete the source-to-consumer and legacy compatibility matrix for measurement methods, weight bases, LOE, Progress_Updates, WBS roll-up, EVM and reports; then define minimum API/schema changes and tests before application source implementation. No WP-SI03 application source change is made by this documentation increment. Continue on the same branch; WP-SI04 remains blocked. No live Sheets/Drive, deployment, merge, paid service, trigger/email execution or destructive test.


## WP-SI03 progress consumer parity checkpoint — 2026-12-19

The source-to-consumer trace now includes SI03-G28 and SI03-G29. Client Presentation generation reads raw Task `Actual_Progress` rather than the shared effective quantity-derived projection used by Project Overview/Gantt. The Progress Log data API filters candidate Tasks and displays raw `Actual_Progress`, so a quantity-derived-complete Task may remain selectable and display inconsistently. Both are confirmed source-level consumer parity gaps and must be included in regression coverage. See `WP-SI03_SCHEDULING_GANTT_AUDIT.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`.

Current SI03 findings: G01–G29. No application source/schema behavior has changed. Continue the remaining PMO/Portfolio/financial and export trace, then finalize the minimum compatibility/schema proposal before source implementation.

## WP-SI03 source-consumer checkpoint — 2026-12-19

The approved Integrated Progress Measurement & Project Controls Standard is binding for WP-SI03. The source trace now covers the progress projection, Progress_Updates approval/application, Project Overview, Gantt, Portfolio KPI, Executive Dashboard, PMO_Snapshots, Project_Baselines, Weekly_Reports, Financial_Monitoring and the relevant database headers.

New findings SI03-G28–G33 are recorded in `WP-SI03_SCHEDULING_GANTT_AUDIT.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`. Key conclusions: Portfolio average progress is an equal-weighted mean of project percentages; Executive Dashboard and PMO snapshots are operational aggregate views, not EVM; current schedule baselines do not freeze progress method/weight policy or a time-phased financial baseline; Weekly Reports are historical submitted snapshots; and Project Overview/Gantt combine stored parent values with derived Task progress.

**Next gate:** produce the minimum additive measurement-method, roll-up-weight, status-date and baseline-policy data/API contract; map import/restore, permissions, audit and all consumer compatibility; then implement only after the design is internally reconciled. No WP-SI03 source/schema behavior has changed. WBS-LEAF-05 regression/reconciliation remains tracked separately and must not be mistaken for SI03 closure.


## WP-SI03 Gantt tick correction — 2026-12-19

SI03-G11 has been corrected at source level in `index.html`: Gantt tick labels now format local year/month/day components rather than converting local midnight to a UTC ISO date. Added a deterministic positive-UTC-offset boundary regression. CI on exact tested checkout `0e8d4e61439572353d2df237f1b5224af45e4090`: WBS Leaf Regression run 50508489948 **96/96 passed**; WBS Consumer Parity run 50508490004 success; WP-SI01 Consolidated Source Regression run 50508489978 success. Browser and actual Apps Script runtime timezone acceptance remain Not Tested.

The schema/API proposal `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` is prepared for review. No schema change or progress-method behavior change has been made. The next implementation gate is approval of the seven proposed additive fields and compatibility rules; full EVM remains separately phased because time-phased PV and WBS-linked dated actual-cost data are not present in the current schema.

## WP-SI03 approved implementation checkpoint — 2026-12-20

**Status:** Approved seven-field schema/API contract is implemented at source level; WP-SI03 remains In Progress pending final source-to-consumer reconciliation and formal exit gate.

- Schema v3: 28 application-owned tabs / 428 ordered fields; seven additive fields are appended.
- Migration and restore: additive migration source plus exact schema-v2→v3 mapping; mixed/unknown schemas blocked. No live migration/restore.
- Progress: Activity/Task QUANTITY, MANUAL_PERCENT and Task MILESTONE_BINARY; LOE disabled. Progress Updates remain evidence-only until approval; Log_Date is the accomplishment status date.
- Roll-up: separate Project Rollup_Weight_Basis; existing blank values remain legacy. Technical sibling weights are normalized with a positive denominator; manual weights must total 100% at each parent.
- Controls: Project policy changes require approval and capture a baseline revision. WBS weight edits require approval; manual allocations are staged until explicit weighted recalculation and baseline capture.
- Consumers: Project Overview, WBS, Gantt, Progress Log target lists and Client Presentation use effective progress. Measured progress cannot be directly edited in ordinary WBS/Gantt quick edit.
- EVM remains unavailable until WBS-linked time-phased PV/EV/AC sources exist.
- Findings SI03-G01–G40 are documented in the scheduling audit.

**Regression evidence:** WBS Leaf 98/98 (50514767429); WBS Consumer Parity 106/106 (50514767423); WP-SI01 Consolidated 236/236 (50514767413); WP-SI02 Source Integrity 126/126 (50514566768); WP-SI03 Progress Measurement 9/9 (50514753806); Database Import Preflight 17/17 (50514359967); Database Schema 49/49 (50514360011); Project Progress/Presentation 36/36 (50514360014); Weekly Report 7/7 (50514359962); Composite Permission 16/16 (50514359992); Dependency/Archive 9/9 (50514360076). All are dependency-free source tests across the same source checkpoint; no live runtime acceptance.

**Next:** finish the cross-consumer audit for raw/stale progress and weight semantics, verify every weight/policy baseline failure path and test, then formalize WP-SI03 exit. WP-SI04 remains blocked.

## WP-SI03 latest continuation checkpoint — 2026-12-20

**Status:** The approved seven-field progress-measurement implementation and the latest raw-progress consumer corrections pass source regression. WP-SI03 remains **In Progress**; schedule semantics and the formal package exit gate are not yet closed.

- Sole working branch: `pms-modernization/workspace-actions-and-compact-forms`.
- Current branch HEAD: `dbae427eee4c9736476de0edfbc786a7bf49acac` (2026-12-20T00:02:11Z).
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison: 1,878 commits ahead, 0 behind. Remote branch discovery returned two branches on page 1 and zero on page 2.
- Latest application-source commits: Code.gs `3c75647ef96c`; Database.gs `5a25338bdd5c`; DatabaseSchema.gs `212073ed4418`; ProgressMeasurement.gs `fcc4ae900918`; index.html `0da8d8eaa27e`; Presentation.html `38e77139bed9`.
- Schema v3: 28 application-owned tabs / 428 ordered headers. The exact schema-v2-to-v3 restore adapter and mixed-version blocking remain in place. No live migration or restore was executed.
- Progress policy, Activity/Task measurement, approval/evidence and baseline revision controls are source-implemented. LOE remains disabled; full EVM remains unavailable pending WBS-linked time-phased PV/EV/AC data.

**Latest final consumer corrections:**
- SI03-G41: Project Overview weekly narrative now uses effective Module progress and effective earned weight, not stale stored Module percentages.
- SI03-G42: hierarchical WBS print/export now outputs effective Module, Activity and Task progress from the WBS API.
- SI03-G43: custom Client Presentation WBS scope now uses effective Module rows, matching OVERALL and WBS scopes.
- Regression coverage was added for these paths.

**Latest green regression evidence:**

| Suite | Tests passed | Run ID | Tested commit |
|---|---:|---:|---|
| WP-SI01 Consolidated Source Regression | 238/238 | 50556979602 | 3c75647ef96c |
| WP-SI02 Source Integrity Regression | 129/129 | 50557003132 | dbae427eee4c |
| WP-SI03 Progress Measurement Contract | 11/11 | 50556979640 | 3c75647ef96c |
| Database Schema Regression | 49/49 | 50556979596 | 3c75647ef96c |
| Database Import Preflight and Recovery | 17/17 | 50556979638 | 3c75647ef96c |
| Project Progress and Client Presentation Security | 36/36 | 50556979591 | 3c75647ef96c |
| Composite Permission Regression | 16/16 | 50556979583 | 3c75647ef96c |
| Dependency and Archive Recovery | 9/9 | 50556979666 | 3c75647ef96c |
| Weekly Report Contract | 7/7 | 50556979657 | 3c75647ef96c |
| WBS Leaf Regression | 98/98 | 50556979600 | 3c75647ef96c |
| WBS Consumer Parity | 108/108 | 50556979574 | 3c75647ef96c |

All listed runs completed successfully. These are dependency-free source/mock tests; they do not constitute live Apps Script runtime, spreadsheet, browser or identity/role acceptance.

**Remaining WP-SI03 work:** continue the schedule-rule exit review for G01–G10 and G12–G17, including blank forecast semantics, forecast date inputs, date precedence, inclusive calendar-day duration, missing/invalid variance, weekday/holiday calendar limits, explicit duration validation, dependency lag precision/range, timezone authority and Project actual-date reporting. G11 Gantt tick formatting was corrected earlier. Do not alter business semantics merely to make tests pass; define and document the rule before changing behavior. Then audit policy/weight baseline partial-failure and reconciliation paths, update the SI03 exit audit, and make a formal closure decision.

**Operating boundary:** keep the same branch and zero-cost tools; no merge, deployment, paid service, live Sheets/Drive operation, live trigger/email, or destructive test. WP-SI04 remains blocked until WP-SI03 formally closes.


## WP-SI03 schedule forecast correction checkpoint — 2026-12-20

**Status:** G01–G03 corrected at source level and CI-verified. WP-SI03 remains **IN PROGRESS**.

- Baseline and forecast are now distinct in Task persistence: blank Forecast_Start_Date / Forecast_Finish_Date remain blank rather than being populated from baseline fields.
- Task Add/Edit and Gantt Quick Edit now expose Forecast_Start_Date; Quick Edit no longer pre-populates blank Forecast_Finish_Date from Baseline_Finish_Date.
- Existing Gantt timeline date fallback (Actual → Forecast → Baseline) remains display-only; it does not write a forecast value.
- No schema/header/API signature change and no bulk rewrite of historical records.
- Source commit `c8bbde48868b67e7ae2844277704b2a5aadfc59d`; UI commit `0e5fa85f1c1b3e96907e206ea5f0f89d5b8d4a7b`; regression commit `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`.
- WBS Consumer Parity run **50562151240**: **109/109 passed**. WP-SI01 Consolidated run **50562151251**: **239/239 passed**. Exact tested checkout: `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`.
- These are zero-cost Node source/mock checks only. Apps Script runtime, browser, live Sheets/Drive, identity/role, deployment, merge and destructive tests remain unperformed/excluded.
- Remaining schedule-rule review: G04–G10 and G12–G17, including duration/variance semantics, working-day/holiday calendar limits, date validation, dependency lag precision/range, timezone authority and Project actual-date reporting. Then complete the baseline-policy failure/reconciliation audit and formal WP-SI03 exit gate.
- WP-SI04 remains blocked until WP-SI03 formally closes.


## WP-SI03 schedule-rule clarification checkpoint — 2026-12-20

- G01–G03: corrected at source level and CI-verified. Task forecast dates remain independent from baseline; Task Add/Edit and Gantt Quick Edit expose Forecast Start and Finish; blank forecast values are not auto-filled from baseline.
- G04: resolved by rule clarification. Duration remains inclusive calendar-day count; schedule variance remains signed calendar-day displacement. Different arithmetic is intentional because the measures have different meanings.
- G05: resolved by scope clarification. Current scheduling is calendar-day based. No project calendar, holiday exceptions or working-day schedule engine is established; do not claim holiday-aware scheduling.
- G06: resolved by consumer-purpose clarification. Gantt timeline placement uses Actual → Forecast → Baseline fallback; Schedule Risk emits forecast events where present or separately labeled baseline events otherwise. These read fallbacks do not populate forecast fields.
- G07: resolved by capability-boundary clarification. Dependencies are stored, validated and displayed; no CPM, float calculation, calculated critical path or dependency-driven date propagation is implemented. `Is_Critical` remains a manual designation.
- G01–G07 are corrected/resolved at source or documented rule-contract level. G08–G10 and G12–G17 remain open.
- CI evidence for the G01–G03 source change remains WBS Consumer Parity 109/109 (50562151240) and WP-SI01 Consolidated 239/239 (50562151251) at checkout `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`. G04–G07 were documentation-only dispositions and do not change source behavior.
- WP-SI03 remains IN PROGRESS. Next: resolve date-only timezone authority (G08/G14) through a cross-consumer source trace and deterministic boundary cases; then G09 dependency lag precision/range, G10 unavailable variance semantics, G12/G15 validation parity, and G16/G17 Project date behavior. WP-SI04 remains blocked.


## WP-SI03 timezone reconciliation checkpoint — 2026-12-20

- G08/G14 corrected at source level: Schedule Risk now parses strict date-only `YYYY-MM-DD` values as timezone-neutral calendar dates with validation; Date/timestamp values and the risk lookahead current date use the configured Apps Script timezone. Project Overview now uses the same configured timezone as Portfolio and Schedule Risk.
- Gantt retains local-calendar parsing for date-only visual axis placement and the prior G11 tick-label correction; no browser-local timestamp is persisted.
- Regression CI at exact checkout `01425690b7487e9f37d352ab9cde824d6b45b8f1`: WBS Consumer Parity **111/111** (run 50562408749); WP-SI01 Consolidated **241/241** (run 50562408829).
- G01–G08 and G11 and G14 are corrected/resolved at source or documented rule-contract level. G09–G10 and G12–G13, G15–G17 remain open.
- Apps Script runtime timezone and browser acceptance remain Not Tested. No live Sheets/Drive, deployment, merge, paid service or destructive operation.
- Next: resolve G09 dependency lag precision/range, then G10 unavailable variance semantics, G12/G15 duration/date validation parity, and G16/G17 Project actual-date reporting. WP-SI04 remains blocked.


## WP-SI03 dependency lag and variance checkpoint — 2026-12-20

- G09 precision corrected: Task writer, dependency projection and import/restore preflight now consistently require finite safe whole calendar-day lag/lead values. Negative values represent lead; positive values represent lag. No arbitrary business maximum/minimum is imposed; the practical range remains an open policy decision.
- G10 corrected: schedule variance is null/unavailable when either baseline or comparison finish is missing/invalid; a valid equal pair is numeric zero. UI displays an em dash for unavailable variance.
- CI at tested checkout `9970f06d23fdbc5cff195d1eb662b78e1e80eac9`: WBS Consumer Parity **114/114** (50562763927); WP-SI01 Consolidated **244/244** (50562763930).
- G01–G10 except G09's business range, G11 and G14 are corrected/resolved at source or rule-contract level. G12–G13, G15 date/duration validation and G16–G17 remain open.
- No schema/header changes, historical row rewrites, live Sheets/Drive, Apps Script runtime/browser/identity acceptance, deployment, merge or paid services.
- Next: close duration and date-pair validation parity (G12/G15) across Module, Activity, Task and import/restore, without changing existing calendar-day duration semantics. Then finish Project actual-date reporting (G16/G17) and formal exit assessment. WP-SI04 remains blocked.


## WP-SI03 date-pair and duration validation checkpoint — 2026-12-20

- G12/G15 source corrections: Module/Activity save validates Baseline and Actual date pairs; Task save validates Baseline, Forecast and Actual pairs; Gantt Quick Edit applies the same date checks.
- Populated dates must be valid calendar dates; when both endpoints exist, Finish must be on or after Start. Explicit Module/Activity Baseline_Duration and Actual_Duration and Task Baseline_Duration must be finite and non-negative. Decimal durations and zero-duration records remain valid; inclusive calendar-day derivation is unchanged.
- Shared import/restore preflight rejects reversed WBS date pairs and negative durations, as well as invalid whole-day dependency lag.
- CI at checkout `c3548fca5a3fb8a0e795b1ec55461c715c75b55b`: WBS Leaf **98/98** (50563026881), WBS Consumer Parity **116/116** (50563026873), WP-SI01 Consolidated **246/246** (50563026879).
- G12/G15 validation parity is corrected at source level and CI-verified. G09 business lag range, G13 and G16–G17 remain open.
- No live Sheet/Drive, import/restore, runtime/browser/identity acceptance, deployment, merge, paid service or destructive test.
- Next: complete G13 cross-consumer schedule date projection and G16/G17 Project actual-date read/report parity. WP-SI04 remains blocked.


## WP-SI03 Project date reporting checkpoint — 2026-12-20

- G13 corrected: hierarchical WBS export now carries baseline, forecast and actual date fields for Tasks and baseline/actual date fields for Module/Activity; Project Overview and Client Presentation include Project actual dates. Portfolio remains a milestone-focused consumer.
- G16 corrected: Project create no longer defaults blank Forecast_Completion_Date from Contract_Completion_Date. Existing Projects are not bulk-rewritten.
- G17 corrected: Project Actual_Start_Date and Actual_Completion_Date are exposed in Project Overview API/visible summary, Client Presentation fact packet and Project WBS summary.
- CI at checkout `51a15f72ba480400e06bed2eec00aadf76a26a0e`: WBS Consumer Parity **118/118** (50563268879); WP-SI01 Consolidated **248/248** (50563268887).
- G01–G17 are now corrected/resolved at source/UI or documented rule-contract level except the unapproved practical maximum/minimum range for whole-day dependency lag/lead (G09). G11 remains corrected from the earlier timezone tick fix.
- No live Sheet/Drive, Apps Script runtime/browser/identity acceptance, deployment, merge, paid service or destructive test.
- Next: document the remaining G09 lag/lead range decision (preserve signed whole-day values without arbitrary cap unless a business rule is approved), complete the baseline/policy failure reconciliation audit, and prepare the WP-SI03 formal exit gate. WP-SI04 remains blocked until that gate is passed.


## WP-SI03 source-level exit-gate checkpoint — 2026-12-20

- All numbered schedule rules G01–G17 have been corrected/resolved at source level or by an explicit rule/capability contract. G01–G03 forecast independence/UI parity; G04–G07 duration/calendar, consumer precedence and CPM boundary; G08/G14 timezone; G09 signed whole-day lag/lead with no arbitrary cap; G10 nullable variance; G11 Gantt tick labels; G12/G15 date/duration/import parity; G13 WBS export parity; G16/G17 Project forecast and actual dates.
- Progress-measurement schema/API and SI03-G28–G43 consumer parity are implemented at source level.
- Policy/weight baseline failure paths were audited: approval-before-write; policy rollback on roll-up failure; distinct rollback/audit failures; uncertain baseline capture reporting; baseline insert/audit partial-failure breadcrumbs; manual-weight staging; no automatic retries; UI DO NOT RETRY warnings.
- Final regression evidence: WBS Leaf **101/101** (run 50563550686); WBS Consumer Parity **122/122** (run 50563555137); WP-SI01 Consolidated **252/252** (run 50563555105). Source/mock tests only.
- Formal source-level exit audit created: `WP-SI03_EXIT_GATE_AUDIT.md`.
- **Disposition:** the programme owner approved conditional closure on 2026-12-20. WP-SI03 is **CLOSED — Source-Level Completion; Operational Validation Outstanding**. The unperformed runtime, browser, live Sheets/Drive, identity/role, trigger/email and production acceptance checks remain accepted residual risks, not completed tests.
- **WP-SI04:** authorized to start. Continue on the same single branch and retain all zero-cost/no-deployment/no-merge/no-live-data-mutation controls. No paid services or destructive tests.


## 2026-12-20 — WP-SI03 formal conditional closure / WP-SI04 authorization

- Programme-owner approval received to close WP-SI03 at the source-level completion boundary while explicitly retaining operational validation limitations as residual risks.
- WP-SI03 status: **CLOSED — Source-Level Completion; Operational Validation Outstanding**.
- Residual validations remain Not Tested / Not Authorized: Apps Script runtime, browser/Gantt acceptance, live Sheets/Drive persistence and restore rehearsal, Google identity/roles, email/triggers, and production operational acceptance.
- WP-SI04 is authorized to commence. Its scope must not assume these operational validations passed; any dependency on live acceptance must remain gated.
- Controls unchanged: same branch only, zero-cost tools, no merge to `main`, no deployment, no live data mutation, no destructive tests, no paid services.
- Authoritative closure evidence: `WP-SI03_EXIT_GATE_AUDIT.md`.


## 2026-12-20 — WP-SI04 kickoff

- WP-SI03 formally closed at source-level completion by explicit owner approval; operational validations remain accepted residual risks.
- WP-SI04 — Progress Measurement & Calculation Governance — is now **IN PROGRESS** under the fixed six-package programme plan.
- Created WP-SI04_PROGRESS_MEASUREMENT_GOVERNANCE_AUDIT.md defining the calculation source-of-truth, measurement, weighting, status-date, cross-consumer, baseline governance and EVM boundary audits.
- Initial inspection confirms ProgressMeasurement.gs contains pure measurement/weight helpers and legacy compatibility routing. This is an initial observation, not a completed audit or fresh test result.
- Next: map the full calculation call graph and all consumer read paths; define edge-case rules and identify any parity gaps before proposing code changes.
- Same branch and controls retained: zero-cost only; no merge, deployment, live data mutation, destructive tests, paid services, or account/role changes.


## 2026-12-20 — WP-SI04 source-of-truth and first parity findings

- Completed the initial read-side API call-site inventory and identified the separate persisted recalculation engine as the main parity control point. See WP-SI04_CALCULATION_SOURCE_OF_TRUTH_MATRIX.md.
- **SI04-F01 corrected:** direct Module-to-Task records now use effective Task measurement in persisted roll-up for manual and technical weighting paths. Regression added in tests/wbs_leaf_regression.test.js.
- **SI04-F02 corrected:** read-side technical WBS projection now uses the configured technical WBS weight basis consistently for peer and Task numerators and denominators; legacy quantity/duration weighting and minimum-one fallback no longer override explicitly selected technical weights. Regression added in tests/wbs_consumer_parity.test.js.
- **SI04-F03 corrected:** explicitly submitted Planned_Progress and Actual_Progress are range-checked at Module/Activity/Task save boundaries; read-side planned progress now clamps consistently with persisted roll-up. Regressions added for input bounds and summary parity.
- **SI04-F04 reviewed:** legacy Completed/0% compatibility, explicit measurement precedence, binary milestone evidence, and Cancelled-scope weight retention are documented as governance rules. No production code change; regression added.
- **SI04-F05 corrected:** Module-local progress now uses its own child weights even when its Project allocation is zero; Project aggregate contribution remains zero. Regression added for manual and technical weighting.
- Calculation rule inventory is in WP-SI04_CALCULATION_RULE_AND_EDGE_CASE_MATRIX.md. No schema or header changes.
- All three correction test groups are committed but **CI execution remains pending / not claimed passed**. Do not treat these tests as verified until an exact-commit workflow result is available.
- Next: continue full parity review of zero/missing weights, status/Completed/Cancelled semantics, empty parents, invalid hierarchy, planned progress and snapshot consumers. No further semantic change without a demonstrated finding.
- Controls remain unchanged: same branch, zero-cost only, no merge/deployment/live data mutation/destructive tests/paid services.


## 2026-12-20 — WP-SI04 third parity checkpoint

- SI04-F03 added submitted-value 0–100 validation for Planned_Progress and Actual_Progress in Module, Activity and Task save APIs. Partial updates validate only fields supplied by the caller, preserving untouched historical values.
- Read-side project summary now clamps Activity/Task Planned_Progress to 0–100, matching the persisted roll-up engine's range behavior.
- Added regressions in tests/wbs_leaf_regression.test.js and tests/wbs_consumer_parity.test.js. The F01/F02 regressions remain included.
- CI status for all WP-SI04 correction tests remains **PENDING — NOT CLAIMED PASS**. No runtime or live database tests occurred.
- Next: continue audit of status semantics, empty-scope availability, legacy compatibility and snapshot consumers.


## 2026-12-20 — WP-SI04 fourth rule checkpoint

Status and measurement semantics are now documented in the calculation rule matrix. Legacy Completed/0% remains a compatibility promotion; explicit methods rely on their own validated values/evidence. Binary milestone completion requires approved evidence. Cancelled work is excluded from parent status derivation but its weight is not automatically redistributed in progress calculations; any scope removal must be approved, weighted and baselined. Regression coverage was added. CI remains pending/not claimed. No production code change for this rule review.


## 2026-12-20 — WP-SI04 fifth parity checkpoint

SI04-F05 fixed read-side Module-local progress for zero-weight Modules. The Module summary now normalizes against the Module's own child weights, while overall Project progress continues to use assigned Project weights. Focused pure-function verification passed for both manual and technical weighting fixtures (75% Module actual, 60% planned, 0% Project contribution). Full regression CI remains pending/not claimed. See the updated calculation matrices.


## WP-SI04 continuation — SI04-F06 validated hierarchy parity (2026-12-20)

- **Finding:** read-side progress summary independently grouped raw Tasks by `Sub_WBS_ID` and raw direct Tasks by `Main_WBS_ID`, instead of consuming the parent-chain validator's groups. An orphan Task with a valid Activity ID but a mismatched Module parent could falsely switch an Activity from leaf-owned to Task-derived progress.
- **Correction:** `ProgressMeasurement.gs` now uses `projection.tasksBySubId` and `projection.directTasksByMainId` for both Project aggregation and Module-local progress.
- **Regression:** wrong-parent orphan Task fixture verifies that an Activity with no valid Tasks retains its 75% actual / 60% planned progress and that its Module and Project summaries remain 75%.
- **Verification:** actual current-branch pure helper source executed in an isolated V8 environment; expected orphan classification and all progress values confirmed. This does not constitute full Node/CI, Apps Script runtime, browser or live Sheets acceptance.
- **Commits:** source `de1532bc810fb416603b6a8bcccf8b8b04795d62`; regression `f383cd258d3fd4d6988e4fff70654721223c2107`.
- **CI:** no exact-commit Actions run or combined status returned; pending/not claimed.
- **Controls:** active branch only; no main change, merge, deployment, live data mutation, paid service or destructive test.


## WP-SI04 continuation — SI04-F07 rounding-stage parity (2026-12-20)

- **Finding:** persisted roll-up rounds Task-bearing Activity planned/actual values to two decimals before Module aggregation. Read-side summary previously used unrounded Task-earned values for Project and Module calculations, creating small possible parity differences.
- **Correction:** read-side Task-bearing Activity actual/planned values are now rounded to two decimals before both Module-local and Project-level aggregation, matching persisted roll-up stages.
- **Regression:** two MANUAL_PERCENT Tasks at 0.009% under a 50%-weighted Activity produce 0.01% at Activity, Module and Project levels after the same intermediate rounding.
- **Verification:** actual current-branch pure helpers executed in isolated V8 and returned 0.01% at Activity/Module/Project levels; syntax compilation passed for ProgressMeasurement.gs and tests/wbs_consumer_parity.test.js.
- **Commits:** source `c50d71e28669735000eee113470bd0a177bbc203`; regression `26f10145c9e523f47745a1ba672451232b80d7b5`.
- **CI:** no exact-commit GitHub Actions run or combined status returned; full Node/CI remains pending/not claimed.


## WP-SI04 verification checkpoint — SI04-F06/F07 CI pass (2026-12-20)

- Exact test checkout: `906fd9ae6c62b00aec3d1411af3bfaca5d0172fa`.
- WBS Consumer Parity Regression: Actions run `50566188953`, **130/130 passed**.
- WP-SI01 Consolidated Source Regression: Actions run `50566189080`, **260/260 passed**.
- Initial failed attempt (128/130 and 258/260) was traced to test-only fixture/helper setup. Those were corrected in `tests/wbs_consumer_parity.test.js` and `tests/wbs_leaf_regression.test.js`; the successful exact-head runs include the SI04-F06/F07 regression cases.
- These remain zero-cost Node source/mock checks, not Apps Script runtime, browser, live Sheets/Drive, identity/role, trigger/email or production acceptance.


## WP-SI04 continuation — SI04-F08 empty-scope / zero-denominator audit (2026-12-20)

- No active Project Modules: read-side summary returns unavailable with null planned/actual; downstream portfolio/register/overview/Gantt/Progress Log/executive consumers preserve that unavailable state. Persisted zero is a storage fallback, not an earned-progress assertion.
- Active empty Module: resolves to 0% local planned/actual and preserves On Hold/Cancelled/Closed, otherwise Not Started.
- Non-empty technical peer group with zero total weight: fails closed at Project Module, Module child and Activity Task levels. No silent normalization or minimum-one substitution is applied to the technical basis.
- Manual exact-100% and legacy fallback rules remain distinct.
- Added deterministic coverage for no active Modules, empty Module, and all three technical zero-denominator levels.
- Test commit: `30926586c25228d737102d23a4bd4af3b5827a96`; Actions verification pending.


## WP-SI04 verification checkpoint — SI04-F08 CI pass (2026-12-20)

- Exact test checkout: `30926586c25228d737102d23a4bd4af3b5827a96`.
- WBS Consumer Parity Regression run `50566342650`: **131/131 passed**.
- WP-SI01 Consolidated Source Regression run `50566342598`: **261/261 passed**.
- Empty Project, empty Module and technical zero-denominator regression cases are included.
- No Apps Script runtime, browser, live Sheets/Drive, identity/role, trigger/email or production acceptance is claimed.


## WP-SI04 continuation — SI04-F09 historical snapshot presentation (2026-12-20)

- Project Overview Weekly Narrative previously displayed current WBS-derived Module actual progress beside narrative content from the current week's Weekly Report without exposing the report's own saved progress snapshot.
- API now returns the Weekly Report's stored planned/actual snapshot and submission date separately from current WBS progress. UI labels the values **Current WBS Actual** and **Submitted Snapshot**.
- Weekly Report save defaults omitted progress values from current WBS; explicit submitted values are range-validated. Authorized edits replace the same report row, refresh Submission_Date and record before/after Audit_Logs. Reports are auditable but not strictly immutable/versioned; any immutable revision ledger requires a separate approval and design.
- Daily Progress Log submission remains evidence-only; approval and application are separate and application is ordering/idempotency controlled.
- CI: WBS Consumer 132/132 and WP-SI01 Consolidated 262/262 on `919398d5dea2bf41533e204d046ed2ffb99197fb`; Weekly Report Contract 7/7; Project Progress/Security 36/36; Database Import 17/17; Dependency/Archive 9/9; WBS Leaf 104/104. WP-SI02 Source Integrity 147/147 on `7bde940c16237a71bd46afc31e6f4ab44c488a9e`.
- Operational acceptance remains outstanding; no merge, deployment or live-data mutation.


## WP-SI04 continuation — SI04-F10 baseline/change-control audit (2026-12-20)

- Project progress method and roll-up basis changes are approval-gated, recalculated, rolled back on recalculation failure, audited and baseline-revision captured.
- Module/Activity/Task weight changes are approval-gated. Manual weighting stages changes and defers recalculation/baseline capture until the approved Project recalculation.
- Baseline schema v2 stores progress policy, capture time/status date, all project WBS rows (including archived) and active dependencies.
- Baseline capture failure is returned as an explicit unsuccessful/uncertain state and audited; successful WBS changes are not silently represented as complete baseline capture.
- Reparent-only Activity/Task moves are audited and recalculated but do not automatically create a baseline revision unless a weight changes. Whether this is administrative reclassification or baseline restructuring requires an explicit governance decision; no permission/schema change was made.
- Explicit recalculation currently creates a baseline checkpoint even when weighting method is unchanged; retain pending revision-policy decision.


## Future capability boundary — Earned Value Management

WP-SI04 governs WBS-based physical/weighted progress; the current Financial Monitoring feature reports budget, committed amounts, actual spend, variance and burn. It does not provide a cost-loaded, time-phased performance measurement baseline or monetary PV/EV/AC and EVM indices. The Project Overview label is clarified as **Earned Project Weight**, not monetary Earned Value.

A separate EVM work package should be planned only after agreeing WBS/cost-account mapping, time-phased budget distribution, status-date rules, actual-cost data quality, baseline revision treatment and EV earning rules. No EVM feature or financial schema change is included in WP-SI04.


## WP-SI04 continuation — approved reparent governance and exit evidence (2026-12-20)

- Owner approved mandatory WBS_Schedule approval before Activity/Task structural parent changes and a new baseline revision after successful Project roll-up.
- Activity reparent synchronizes child Task Module references with existing compensation/audit protections.
- Task reparent now has a pre-write manual-allocation simulation across Module, Activity and Task sibling groups.
- Structural reparent forces Project roll-up and baseline capture even when a manual weight change is bundled in the same save. Manual weight-only changes retain their approved-recalculation deferral.
- Exact tested code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349. Regression commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity 136/136 (50568709029); WP-SI01 Consolidated 266/266 (50568708973); WP-SI03 Progress Measurement 11/11 (50568691254); WP-SI02 Source Integrity 151/151 (50568691334); Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.
- Added WP-SI04_CONSUMER_PARITY_AUDIT.md, WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md and WP-SI04_EXIT_GATE_AUDIT.md. WP-SI04 remains open: field-level CSV/Client Presentation/Module report checks and the no-change explicit-recalculation baseline checkpoint policy remain unresolved.
- PR #109 remains Draft/open/unmerged. main untouched. No deployment, live data mutation or operational acceptance.


## 18. SI04-F12 — unavailable-state propagation across all consumers

A final read-side trace found raw stored progress fallbacks in WBS/Schedule, Gantt, Project Overview, Progress/Weekly Reports and Client Presentation. It also found the Client Presentation scope-options endpoint referencing undeclared Project/Task collections. These were corrected.

- All affected APIs now return null/blank effective progress when the shared Project summary is unavailable; no stale stored Actual_Progress/Planned_Progress is substituted as current progress.
- Gantt, Project Overview, Progress/Weekly Reports and Module Report provide explicit unavailable warnings/reasons.
- Client Presentation scope options now use the shared projection/summary and label unavailable progress. Generated deck facts preserve null and data-quality reason.
- Project Overview's Module planned value now uses Module summary; the previous out-of-scope Activity summary reference was corrected.
- CSV, Project Register, Portfolio, Executive Dashboard and Module Report retain their unavailable contracts; Module Report no longer coerces null to 0%.

**Verification:** code commit 94dfa64206dcec2cc98389a5591734133d43916c; WBS Consumer 138/138 (run 50569537430); WP-SI01 Consolidated 268/268 (run 50569537449); WP-SI02 Source Integrity 154/154 (run 50569560051); WP-SI03 Progress Measurement 11/11 (run 50569527568); Project Progress/Client Presentation Security 36/36 (run 50569527614). Other affected suites on the same code commit passed, including Database Schema, Database Import, WBS Leaf, Weekly Report, Composite Permission and Dependency/Archive.

The source-level consumer audit is complete. WP-SI04 remains open for one owner decision: whether an explicit weighted recalculation with no baseline-defining change should create a new baseline revision. The exit-gate recommendation is to create a revision only when baseline-defining state differs from the latest approved baseline, while still detecting deferred manual weight changes.


## WP-SI04 update — 2026-12-20 (owner decision approved)

The owner approved the change-aware baseline revision policy. Implementation is on the active modernization branch: no new revision for unchanged weighted recalculation; create a revision for baseline-defining changes; detect deferred manual weight edits; exclude actual progress/operational timestamps; create initial baseline when missing; fail closed on malformed latest snapshot; preserve explicit manual baseline capture. Project-level baseline/planned schedule fields are included in new snapshots. Regression tests were added. Exact-head CI remains the immediate verification gate; do not close WP-SI04 until green evidence is recorded.


## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## WP-SI04 final source review — 2026-12-20

The final SI04-F13 source review is complete. Baseline revision comparison covers Project progress configuration/schedule, Module/Activity/Task row fields and active schedule dependencies; separate finance/risk/resource/procurement records are outside the progress/schedule baseline contract. Expanded exact-head tests passed (270/270 consolidated; 140/140 WBS consumer parity). WP-SI04 is ready for the owner's formal closure decision, with Apps Script runtime/browser/live Sheets/Drive/identity/role validation retained as explicit residual risks.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.


## 2026-12-20 — WP-SI04 formal owner-approved closure / WP-SI05 kickoff

- Owner explicitly approved formal closure of WP-SI04 with Apps Script runtime, browser, live Sheets/Drive, identity/role, trigger/notification/email and production acceptance limitations retained as residual risks.
- WP-SI04 is **CLOSED at source-development level only**. This is not production acceptance and does not claim operational validation passed.
- WP-SI05 — Progress Logs, Reporting & Performance Reconciliation — is the next fixed package and is authorized to begin with source audit/discovery. Do not change its scope or jump to implementation before the audit and evidence-backed gap register are complete.
- Keep PR #109 Draft/open/unmerged, `main` untouched, the same single branch, and zero-cost/no-live-operation constraints.

WP-SI05 kickoff audit: [WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md](WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md). The initial inventory is source discovery only; complete the lifecycle, reporting, consumer and recovery matrices before implementation.


## WP-SI05 progress checkpoint — 2026-12-20

WP-SI05 source audit is expanded and first source-only security/workflow-clarity corrections are implemented. F01, F09, F10, F11 and F12 are resolved at source level; focused security CI passed 7/7 and eight affected regression workflows passed. The work package remains open for Progress Log approval/edit/rejection lifecycle decisions, Weekly Report partial-failure recovery, submission provenance, retention, reporting calendar and snapshot identity. See `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md`. No schema migration, merge, deployment or live operation.


## WP-SI05 lifecycle governance checkpoint — 2026-12-20

Owner-approved Progress Log controls F02–F04 are implemented at source level: save API always writes Submitted; reviewed logs are immutable for every role; corrections are new logs linked through the existing Notes field; already-applied logs cannot be rejected. Focused lifecycle regression passed 7/7 (run 50573273129). Continue WP-SI05 with Weekly Report partial-failure recovery, submission provenance, reporting calendar, snapshot identity and retention. Keep the same branch and PR #109 Draft/open/unmerged; no schema migration, deployment, live operations or merge.


## WP-SI05 regression confirmation — 2026-12-20

Progress Log lifecycle controls F02–F04 are implemented, UI hardened against status/submitter overrides, and focused tests pass 8/8. Nine affected regression workflows passed on source head 7e4816c. Proceed to F05 Weekly Report partial-failure recovery and F06/F15 submission provenance, then resolve F07/F08/F13 policy items. WP-SI05 remains open. Same branch/PR #109; no merge, deployment, schema migration or live validation.


## WP-SI05 Weekly Report recovery checkpoint — 2026-12-20

F05 source remediation complete: API-level script lock across create/update/delete, persisted-state reread and best-effort partial-failure audit, cache invalidation after delete, no speculative retry/restore. Recovery regression 6/6 passed (run 50574126725); Progress Log lifecycle 8/8 passed (run 50574126751). Next fixed priorities: F06/F15 original Weekly Report attribution and update chronology; F07 retention/delete policy; F08/F13 reporting calendar, snapshot provenance and deterministic duplicate selection. WP-SI05 remains open; same branch/PR #109, no schema migration, live operation, deployment or merge.


## WP-SI05 exit-gate checkpoint — 2026-12-20

The F01–F15 source audit is complete and the exit-gate assessment is recorded in `WP-SI05_EXIT_GATE_AUDIT.md`. Recommend owner approval to close WP-SI05 at source-development level only, with all runtime/browser/live Sheets/Drive/identity/role/trigger/email/production validation limitations retained as residual risks. Duplicate Project/Module/ISO Week reports remain allowed; no hard-block policy was approved. Do not start the next package or mark WP-SI05 closed until explicit owner disposition. PR #109 remains Draft/open/unmerged; no merge, deployment or live operation.


## 2026-12-20 — WP-SI05 owner-approved closure / WP-SI06 kickoff

WP-SI05 was formally closed by explicit owner approval at source-development level. The final four relevant PR-head CI checks all completed successfully: Weekly Report Contract run 50580734792; Weekly Report Mutation Recovery 50580734784; Progress Log Lifecycle runs 50580734791 and 50580729967. All concluded success. The fixed next package, WP-SI06 — UI/UX, Database & System-Wide Conformance — is now active for audit/discovery only. Its first task is to establish the full conformance matrix across the approved hierarchy, source/API contracts, database schema, permissions, UX/UI, Gantt, progress, reporting, import/export, audit and recovery. No new feature or schema change is authorized; present evidence and impact analysis before any proposed modification. Keep the same branch and PR #109 Draft/open/unmerged; no merge, deployment, live Sheets/Drive mutation or paid service.


## WP-SI06 kickoff — 2026-12-20

WP-SI05 is formally closed by owner approval at source-development level. WP-SI06 — UI/UX, Database & System-Wide Conformance — is now IN PROGRESS for audit/discovery only. Kickoff artifact: `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Initial inventory identifies the core server, persistence/schema, security, progress, UI and public presentation sources; six WP-UX packages remain source-level complete with operational acceptance deferred; schema-v5 (28 tabs / 435 headers) must be reconciled with earlier schema-v2 field matrices (28 / 421) and the supplied sample workbook (27 shared / 408) as versioned artifacts, not presumed mismatches. Next: reconcile current statuses and build source-to-contract-to-consumer matrix. No new features/schema changes, deployment, live operations, merge or paid services. PR #109 remains Draft/open/unmerged on the single approved branch.


## WP-SI06 first conformance findings — 2026-12-20

The initial UI-to-server audit recorded three source-level findings in `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`: (1) five UI-invoked API methods are absent from the 66-entry `PMS_API_ALLOWLIST_` and are rejected by `apiDispatch` (leaf Activity progress, Weekly Report void, Phase 10 reconciliation export, restore preflight and restore execution); their server-side operation permissions were verified in source, so the confirmed issue is dispatcher availability, not an established authorization bypass; (2) the Database Transfer UI still states schema-v2 / 421 headers while the current manifest/test record is schema-v5 / 435; (3) blank-template generation is intentionally server-gated but the UI still presents an enabled action. Proposed bounded corrections are documented but **not yet approved or implemented**. No application source or schema changed. Await owner disposition before remediation.


## 2026-12-20 — WP-SI06 programme status reconciliation

Reconciled the latest dated status across WP-SI01–WP-SI06 and WP-UX01–WP-UX06 against the individual exit audits. WP-SI01–WP-SI05 are closed at their documented source-level boundaries; WP-UX01–WP-UX06 are source-level complete; WP-SI06 remains active for audit/discovery. Older in-progress/blocked statements remain historical checkpoints where superseded by later formal closure decisions. Details and operational boundaries are recorded in `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`, Section 10. The three SI06 findings remain pending owner approval; no application source/schema changes were made.


## 2026-12-20 — WP-SI06 database transfer conformance trace

The SI06 audit now records the schema-v5 restore compatibility path: exact v5 headers; additive exact v2/v3/v4 legacy mapping; fail-closed mixed/inexact source headers; and unknown historical snapshot provenance left blank. Existing tests explicitly cover v2, v3, v4 mapping and mixed-version rejection. Restore remains sequential/non-atomic with uncertain-state recovery; no destructive or live restore was performed. See Section 11 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. The standard UI restore path remains affected by pending SI06-F01 dispatcher allowlist parity; no code/schema change was made.


## 2026-12-20 — WP-SI06 approved remediation implementation

The programme owner approved the three bounded SI06-F01/F02/F03 corrections. Implemented: five existing UI-dispatched APIs added to the private dispatcher allowlist with their operation-level authorization preserved; dashboard-to-allowlist parity/dispatcher regression and a dedicated zero-cost Actions workflow added; Database Transfer static disclosure updated to schema-v5 / 435 ordered headers; blank-template UI action visibly disabled while the server readiness gate remains false. No restore/template/live data operation occurred. CI result is pending; see Section 12 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`.


## 2026-12-20 — WP-SI06 F01–F03 regression verified

The approved dispatcher, schema disclosure and template availability corrections are source/mock regression-verified. Dedicated API dispatcher, Database Schema, Composite Permission, WBS Leaf, Progress Reporting Security, WP-SI02 Source Integrity, Weekly Report Contract, Weekly Report Mutation Recovery and Progress Log Lifecycle Actions checks passed. The WP-SI02 rerun passed after updating its stale schema-v2 disclosure assertion. See Section 12.5 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Operational acceptance remains outstanding.


## 2026-12-20 — WP-SI06 financial/procurement audit update

The financial/procurement source trace confirms legacy schema compatibility is fail-closed and the UI clearly disables create/edit where canonical form fields cannot be persisted safely. A new audit-only finding SI06-F04 records a missing `deliveryStatusFieldAvailable` property in the Procurement/Financial API response, which can suppress the open-delivery KPI for physical layouts that contain Delivery_Status. Proposed bounded correction is pending owner approval. See Section 13 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`.


## 2026-12-20 — WP-SI06 reporting/export cross-check

Cross-checked scoped CSV, Phase 10 reconciliation export, Portfolio/Executive Dashboard, PMO digest and Project Overview/Module report contracts against existing source/mock regression evidence and closed WP-SI04/WP-SI05 audits. No additional confirmed defect was identified in this bounded pass. Email, trigger, browser, chart/print rendering and live export acceptance remain untested. SI06-F04 remains the one new pending API/UI summary mismatch. See Section 14 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`.


## 2026-12-20 — WP-SI06 hierarchy and recovery cross-check

Completed the source-level cross-check of Project → Module → Activity → Task execution ownership, direct Module→Task compatibility, orphan handling, Activity leaf/Task-bearing transitions, schedule dependency authority, WBS locks, reparent compensation, archive/restore and delete protections. Existing SI01/SI03/SI04 audits and WBS/dependency regression suites provide source/mock evidence; no additional defect confirmed in this pass. Locks do not make multi-tab writes transactional or serialize manual spreadsheet edits. See Section 15 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`.


## 2026-12-20 — WP-SI06 consolidated finding disposition

SI06-F01/F02/F03 are implemented and source/mock regression-verified. SI06-F04 was a Low-severity conditional procurement API/UI response mismatch; it has since been implemented and regression-verified. The programme owner approved formal WP-SI06 closure at source-development level on 2026-12-20. Operational acceptance limitations remain open residual risks.


## 2026-12-20 — WP-SI06 F04 approved implementation

Owner approved and the bounded SI06-F04 correction is implemented: Procurement/Financial API summary now includes the helper-derived `deliveryStatusFieldAvailable` flag, with a regression assertion in `tests/phase10_schema_adapter.test.js`. No schema, procurement data, historical rows or live database changes. CI confirmation and final SI06 exit review completed; the programme owner subsequently approved source-development closure.


## 2026-12-20 — WP-SI06 final source-level review

All four SI06 findings F01–F04 are implemented and source/mock regression-verified. F04 validation: Database Schema Regression 49/49 (50584387208), WP-SI01 Consolidated Source Regression passed (50584387231), Progress Log Lifecycle Governance Regression passed (50584387200). The final audit recommends source-development closure only, retaining all operational validation limitations as residual risks. Formal source-development closure was approved by the programme owner on 2026-12-20. No merge, deployment, live data operation or paid service.


## 2026-12-20 — WP-SI06 formally closed

WP-SI06 is CLOSED at source-development level by programme-owner approval. All findings F01–F04 are resolved and source/mock regression-verified. Carry forward all Apps Script runtime, browser/accessibility, live Sheets/Drive, identity/roles, restore/recovery, trigger/email, live export/report and production/operator acceptance limitations as OPEN operational risks. This does not authorize merge or deployment. PR #109 remains Draft/Open/Unmerged on the existing single branch.

## Historical record — WP-FIN01 (removed from active programme by owner direction)

**Programme status (2026-12-20): ACTIVE; Workstream A complete, Workstream B pending owner policy decisions.**

Approved by the programme owner after closure of WP-SI06. Work continues on the existing branch `pms-modernization/workspace-actions-and-compact-forms` and PR #109; no new branch is created.

- **A — Source-to-consumer audit:** completed and recorded in [WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md](WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md).
- **B — Cost structure, financial data and EVM policy design:** next; resolve cost-account/WBS allocation, project/line budget reconciliation, currency policy, commitments vs actual/invoice/payment/forecast, time-phased PMB, status-date/period close, EV earning rules, forecast assumptions and baseline revision governance.
- **C — Follow-on implementation proposal:** requires separate scope and approval after B.
- **D — Source/mock regression and documentation:** only after implementation is separately approved.
- **E — Live operational acceptance:** remains separately authorized and outside current source-only scope.

Current WBS physical/weighted progress is not monetary EV. Do not relabel it, derive EV from elapsed duration, or substitute procurement commitments/cash payments for actual cost. No schema-v5, historical financial/procurement data, live workbook, deployment, merge or paid service is authorized by the WP-FIN01 kickoff.


## Historical record — superseded WP-SI07 / WP-SI08 sequencing decision

The programme owner approved the recommended Frontend–API–Process Flow Alignment Audit as the next WP-SI07. The original WP-SI07 scope is moved intact to WP-SI08 and remains deferred. This owner decision supersedes prior charter wording that stopped at WP-SI06 or prohibited a WP-SI07.

**Active:** WP-SI07 — Frontend–API–Process Flow Alignment Audit.  
**Historical status at the time (superseded):** WP-SI08 was then described as deferred. Owner direction dated 2026-12-20 subsequently REMOVED WP-SI08 from the active programme and future roadmap; do not schedule or revive it.  
**Existing branch / PR:** pms-modernization/workspace-actions-and-compact-forms / #109, Draft/Open/Unmerged.  
**Audit source baseline:** ebb092de9b8c2072eacdb6360b1acc110e2024b3.  
**Audit artifact:** WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md.

The source inventory covers 69 distinct allowlisted dashboard API methods, with matching server definitions. Initial critical-path findings: (1) Progress Log approval confirmation Cancel still sends Approved without schedule application; (2) Financial/Procurement save APIs do not validate a submitted optional Module reference against the Project; (3) the Finance/Procurement workspace displays monetary numbers without a project currency identifier; (4) the Gantt measured-progress API path uses ctx before initialization, although the current UI suppresses that path; and (5) multiple mutation forms do not positively verify success envelopes and returned identity before clearing input. Existing Finance/Procurement combined-read permission coupling remains in WP-FIN01; schema-v5 unsupported fields remain fail-closed.

**Sequence and controls:** Complete the remaining SI07 contract trace, resolve owner dispositions, then implement only separately approved bounded corrections with exact-head source/mock regressions. Do not start WP-SI08 until SI07 exits and the owner explicitly authorizes it. Historical status at the time (superseded): WP-FIN01 Workstream B was then active/pending financial policy choices. Owner direction dated 2026-12-20 subsequently REMOVED WP-FIN01 from the active programme and future roadmap. The unresolved financial/currency/EVM policy questions remain limitations and are not resolved by package retirement.

No application code, schema, live workbook, user record, permission or deployment was changed by this audit checkpoint. No CI run is claimed. Operational Apps Script/browser/identity/Sheets/Drive/restore/trigger/email/production acceptance remains outside source-only scope.


## 2026-12-20 — WP-SI07 callsite signature reconciliation

The final static RPC call-expression pass counted **77 frontend .api*() invocations**, including dispatcher calls, across **69 distinct private API methods**. All 69 match a backend definition and the private dispatcher allowlist. No required-argument arity mismatch was found. Two calls omit only trailing optional/defaulted arguments (legacy Progress Log submission applyToSchedule and user-status audit reason). This does not replace the remaining field-level payload, validation, permission and response-contract audit. See WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md. No application source changed; no CI or live operational validation is claimed.


## 2026-12-20 — WP-SI07 owner-approved F01 / F04 / F05 remediation increment

**Owner approval:** Approved in-session on 2026-12-20. Scope is limited to SI07-F01, SI07-F04 and SI07-F05. SI07-F02 and SI07-F03 remain deferred to their Finance/Procurement policy dependencies; no currency or schema policy is introduced here.

### Implemented

- **SI07-F01 — Progress Log review cancellation:** the confirmation now gates both Approved and Rejected review operations. Cancel returns before configuring/calling the review API. Approval continues to mean approval plus application of the submitted progress snapshot; Cancel is no longer interpreted as approval without application. No new approve-without-apply action was introduced.
- **SI07-F04 — Gantt measured-progress authorization:** apiQuickUpdateGanttActivityLocked_ now obtains the WBS edit authorization context before checking the privileged-role requirement. The existing manual-correction reason/evidence validation and quantity/binary restrictions remain unchanged.
- **SI07-F05 — mutation response confirmation:** Project, Module, Activity, Task, Progress Log, Weekly Report, Project Controls registry, Procurement and Financial form callbacks now require success === true, a nonblank returned entity identity, the expected identity on updates, and matching Project_ID where applicable before resetting/navigating as success. Malformed or uncertain responses retain the form, refresh the relevant source-of-truth view, and instruct the operator to inspect before retrying. Project baseline-capture outcomes remain separately presented from the confirmed Project update.

### Regression and CI

Added tests/wp_si07_frontend_api_alignment.test.js for:
- Cancelled Approved and Rejected review confirmations making no RPC call.
- Gantt manual-progress role validation using the initialized authorization context.
- Positive success, returned identity and Project scope checks.
- All audited save forms using the response-confirmation guard.

Updated the existing Progress Reporting Security regression to assert the corrected cancellation gate. The existing API Dispatcher Contract workflow now runs the new WP-SI07 test file and is also triggered by the Progress Reporting Security test file.

Initial CI evidence:
- API Dispatcher Contract Regression — **passed** on 1a9eaf08bbfd8493f881012d28f046280e324cf1, including the new WP-SI07 tests.
- Progress Reporting Output Security Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Progress Log Lifecycle Governance Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Weekly Report Contract Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Weekly Report Mutation Recovery Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.

Latest workflow-trigger commit at this documentation checkpoint: 08488de1a961fda108793b5e82a5fcf3f3d545cd. Exact-head API Dispatcher Contract and Progress Log Lifecycle runs were still queued/in progress when this note was prepared; do not treat them as passed until their final conclusions are checked.

### Boundaries and remaining work

No database header/schema, stored data, permission matrix, Progress Log approval policy, financial/currency policy or new user-facing capability was added. F02 and F03 remain unresolved/deferred. The full SI07 request/response, field, schema, permission and process-flow matrix is not yet complete; WP-SI07 remains IN PROGRESS. Historical WP-SI08 deferred status (superseded by owner removal direction) and unchanged.

All evidence is source/mock regression only. Apps Script runtime, browser/accessibility/responsive behavior, live Sheets/Drive, identity/role, concurrency, triggers/email, export rendering and production acceptance remain untested operational residual risks. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only.


### Exact source/test checkpoint verification — 2026-12-20

The application/test source checkpoint 08488de1a961fda108793b5e82a5fcf3f3d545cd is now verified by the relevant zero-cost GitHub Actions suites:
- API Dispatcher Contract + WP-SI07 Frontend/API Alignment tests: **9/9 passed**, run 50597340867.
- Progress Log Lifecycle Governance: **8/8 passed**, run 50597340877.
- Weekly Report Contract: **21/21 passed**, run 50597344614.
- Weekly Report Mutation Recovery: **11/11 passed**, run 50597344613.
- Progress Reporting Output Security: **7/7 passed**, run 50597320210 (same application/UI and test source; later workflow-only changes do not alter these sources).

The earlier failed Progress Reporting run 50597244308 was caused by an outdated test assertion expecting the superseded Cancel behavior. The assertion was corrected to test the new cancellation gate, and the rerun passed 7/7. No unresolved failure from this remediation increment remains in the relevant suites.

Documentation-only follow-up commits were made after source/test checkpoint 08488de1a961fda108793b5e82a5fcf3f3d545cd; they do not alter the tested application or regression-test sources. The current branch head must still be read from GitHub rather than inferred from this source/test checkpoint.


## WP-SI07 latest audit update — 2026-12-20

WP-SI07 remains **IN PROGRESS**. The owner-approved F01/F04/F05 fixes remain verified. The latest read-only PMO digest trace added three findings to `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`: F06 (manual dispatch response-envelope mismatch), F07 (preview/dispatch option mismatch), and F08 (missing dispatch idempotency/serialization guard). No behavior change is authorized or implemented for these findings. F02/F03 remain deferred to WP-FIN01; Historical WP-SI08 deferred status (superseded by owner removal direction). Continue the remaining API field/permission/process audit on the existing development branch only.


## WP-SI07 mutation audit update — 2026-12-20

The source-only audit added F09 (generic delete success envelopes without deleted-record identity) and F10 (inconsistent full-operation serialization in Project Controls and Team Workload mutation paths, including a plausible generated-ID race). These findings are documented but not implemented; owner disposition is required before behavior changes. WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED.


## 2026-12-21 — WP-SI07 F71 Cross-Module Work contract hardening

F71 closes the Cross-Module Work read contract: exact Project/lookahead scope, typed item projections, risk-state enum, internally consistent counts, and request sequencing for overlapping loads. A late callback cannot populate a different workspace or overwrite a newer request. Exact tested head `d00878e77703a912e4e2fce2089c8577c175ed45`: API Dispatcher 122/122 and six associated push/PR workflows all successful. Source/mock CI only; live operational validation remains deferred.


## 2026-12-21 — WP-SI07 F72 Project Module Report response contract

F72 hardens the module-report export consumer before printing: it verifies explicit success, requested Project/module identity, typed metadata and records, and the Project Progress nullable/quality contract. Non-Progress modules require a null currentProgress field. Exact tested head `7a1553513d88ed1a96b6b2cdf619b013f666212a`: API Dispatcher 124/124 and all six exact-head workflows succeeded. Source/mock CI only; generated report rendering remains part of final live acceptance.


## 2026-12-21 — WP-SI07 F73 Client Presentation scope-options contract

F73 adds an explicit `projectId` echo to the existing presentation scope-options response and validates the returned Project, unique Module/Activity option identities, progress/null availability, counts and published-deck fields before caching. The Client Deck loader sequences requests and rejects late results after Project changes. A first test run failed only because an isolated VM test asserted a top-level cache binding through the sandbox object; the assertion was corrected without changing application source. Final exact tested head `3fa0f6973aca82141e9fcecfecef2a2c1b1e475e`: API Dispatcher 126/126 and all six corrected exact-head workflows succeeded. Source/mock CI only; live Client Deck rendering remains pending.


## 2026-12-21 — WP-SI07 F74 System Readiness response contract

F74 hardens the Cutover Readiness consumer: explicit success, typed spreadsheet/user metadata, integer counters, unique typed tab-check rows, and reconciliation of missing critical tabs. The loader sequences overlapping requests and rejects callbacks from a changed Project context. Malformed responses display a clear incomplete state. Exact tested head `c802ade4a0633c93f04a5610e0a314f648c84690`: API Dispatcher 128/128 and all six exact-head workflows succeeded. Source/mock CI only; actual workbook/trigger/browser readiness remains for owner-led live validation.


## 2026-12-21 — WP-SI07 F75 Project Controls Registry read contract

F75 validates the complete registry response before the active UI consumes it: exact registry key, ID column, Project-bound unique records, Module/Activity lookup rows and typed permission flags. The loader sequences module requests and ignores callbacks from a prior Project. Exact tested head `b04ecf93c1aa693e616fd397167359ca96a316e1`: API Dispatcher 130/130 and all six exact-head workflows succeeded. Source/mock CI only; live registry read/write and browser acceptance remain pending.


## 2026-12-21 — WP-SI07 F76 Procurement/Financial read contract

F76 hardens the combined Procurement/Financial read model: exact Project scope, typed records and Module lookup rows, internally consistent summary counts, explicit committed-amount availability, complete schema compatibility/diagnostic reports, and permission flags. The loader sequences requests and ignores late responses after Project changes. Exact tested head `ac239952c7aff16360f0a4f518d3600d1a5bf5b9`: API Dispatcher 132/132 and all six exact-head workflows succeeded. Source/mock CI only; live Sheets/Drive and browser acceptance remain pending.


## 2026-12-21 — WP-SI07 F77 Progress and Weekly Reports read contract

F77 validates the full Progress/Weekly response: exact Project identity, nullable progress-quality semantics, Project-scoped logs/reports, WBS/Task projections, permission flags and subset relationships. The loader no longer substitutes empty arrays or permissions for missing response fields and now rejects stale requests. Exact tested head `31afb817de4beb558370c10e192433f7abe82569`: API Dispatcher 134/134 and all six exact-head workflows succeeded. Source/mock CI only; real role filtering and live report/browser acceptance remain pending.


## 2026-12-21 — WP-SI07 F78 Team Workload read contract

F78 validates the active Project's assignment records and the cross-project resource rollup. The UI reconciles each employee's active assignment count, distinct active Projects, total allocation and over-allocation flag using backend-equivalent status exclusions and incremental rounding. Permission flags and Module/Activity lookup rows are also required. The loader sequences requests and ignores stale Project responses. A legacy B41 test assertion was adjusted to match the new strict response assignment; no product-source change was needed for that correction. Exact tested head `ab07951b455b326e949cd0f9f2870bb878ef1fa5`: API Dispatcher 136/136 and all six exact-head workflows succeeded. Source/mock CI only; real cross-project visibility remains for live validation.


## 2026-12-21 — WP-SI07 F79 Digest Trigger Status contract

F79 adds an explicit active-Project context echo to Digest Trigger Status and validates the full UI response: admin state, config, schedule frequency/hour, trigger counts, cleanup warning, history and recipient redaction for non-admins. The loader sequences requests and ignores stale context responses. Exact tested head `928890dc9cb13cc80f2b0a6b3dfd88237f0a838b`: API Dispatcher 138/138 and all six exact-head workflows succeeded. Source/mock CI only; live trigger and email behavior remains pending.


## 2026-12-21 — WP-SI07 F80 Unified PMO Digest preview contract

F80 binds the digest preview response to the requested Project and validates its text, counts and normalized threshold/lookahead options. The frontend protects against stale/overlapping requests and Project changes. Exact tested head `9f590ea7501f048d20625a38e8229d3d0daa3bcb`: API Dispatcher 140/140 and all six exact-head workflows succeeded. Source/mock CI only; runtime aggregation, role scope, browser and email delivery remain pending.


## 2026-12-21 — WP-SI07 F81 PMO Digest Dispatch Ledger read contract

F81 binds both initialized and lazy/uninitialized ledger responses to the active Project context, validates the bounded record envelope and allowed dispatch states, and preserves the existing removal of recipient fingerprints. The frontend validates before rendering and rejects stale Project requests. Exact tested head `99713ed8067d8a12eddccd8f6d8d59e55c5dc50b`: API Dispatcher 143/143 and all six exact-head workflows succeeded. Source/mock CI only; live ledger/Administrator/browser reconciliation remains pending.


## 2026-12-21 — WP-SI07 F82 Digest Trigger save outcome contract

F82 validates the schedule-save response against the exact submitted configuration and active Project context. The UI now requires an Administrator response, exact enabled/frequency/hour/target-Project/recipient values, expected active trigger count and coherent stale-trigger cleanup warning. A context change or mismatched result does not overwrite the current schedule panel and requires a fresh status read before retry. Exact tested head `8c37e8736a3e60fa0b1d589d33dbeef337d1bbb1`: API Dispatcher 145/145 and all six exact-head workflows succeeded. Source/mock CI only; live Apps Script trigger and audit behavior remains pending.


## 2026-12-21 — WP-SI07 F83 Manual Digest Dispatch identity

F83 closes a response-identity gap in manual PMO digest dispatch. The ledger helper now echoes the exact request key and Project on both fresh and duplicate outcomes; the UI verifies those identities and state semantics before clearing or retaining the session request key. Uncertain statuses continue to block a resend until ledger reconciliation. Exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`: API Dispatcher 148/148 and all seven affected exact-head workflows succeeded, including WP-SI02 Source Integrity. Source/mock CI only; live email/browser/ledger acceptance remains pending.
