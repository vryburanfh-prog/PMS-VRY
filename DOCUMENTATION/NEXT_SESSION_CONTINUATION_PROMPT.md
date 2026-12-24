## 2026-12-24 — Current continuation checkpoint: weighted-progress baseline integrity

- **Current branch head:** `538325c876322e2d206c1e179650c3ed28aeec55`. The latest source/test correction remains `91062f5db6a6233175234454fdc85a3c6394730d`; the intervening head is documentation-only.
- **Baseline integrity source gate:** The applicable five regression workflows recorded below passed on the corrected source/test state: API Dispatcher Contract (`51388175397`), Progress Log Lifecycle (`51389780282`), WBS Consumer Parity (`51389780196`), WP-SI01 Consolidated (`51389780308`), and WBS Leaf (`51389780205`). The API Dispatcher run includes all three new baseline-integrity regressions.
- **Operational gate remains blocked:** The affected `Project_Baselines` and matching `Audit_Logs` records have not been inspected. Do not retry the weighted-progress recalculation or change the weight again until the owner completes a read-only reconciliation.
- **Required read-only evidence:** Capture the affected Project_ID; all candidate baseline rows for that project ordered by Revision_Number; Baseline_ID, Revision_Number, Created_At/By, Snapshot_JSON blank/nonblank state, character length, JSON parse result and top-level JSON type; plus matching baseline/recalculation/audit events from Audit_Logs (event/action, record/entity ID, timestamp, actor, status/details). Preserve exact raw values securely; redact credentials and unrelated personal data. Do not edit, delete, repair, or replace rows.
- **PR / branch safety:** PR #109 is Draft/open/unmerged. The live GitHub comparison currently reports the development branch has diverged from `main` (4,594 ahead / 6 behind) and PR mergeability is false. Do not merge, rebase, retarget, or alter `main`; treat this as a separate repository reconciliation issue requiring an explicit decision.
- **WP-PERF06 remains open.** No Apps Script push, deployment, live Sheets access/mutation, production operation, or performance-improvement claim is authorized or evidenced by this checkpoint.

This entry supersedes older continuation notes that still describe the baseline-integrity CI as pending.

---

## 2026-12-23 — LIVE-F117 DB_CONFIG initialization-order hardening — live retest passed

The reported Apps Script runtime error `ReferenceError: DB_CONFIG is not defined` pointed to the top-level `CONTROLS_REGISTRY_CONFIG` initializer in `SOURCE_CODE/Code.gs`, which eagerly dereferenced `DB_CONFIG.TABS.*` from `Database.gs` during project initialization. Replaced the top-level object with `getControlsRegistryConfig_()`, resolving the same seven registry mappings only when a registry API is called. No registry names, ID fields, permissions, validation, mutation/audit behavior, schema, or data were changed.

**Regression coverage and CI:** Project Controls mutation harness and seven-registry mapping test updated; API Dispatcher F05 source assertion updated to the lazy factory. The earlier CI failures were stale source/test expectations: F05 expected the removed top-level constant, and the WBS heading regression assertion was over-escaped. Both assertions were corrected. Focused runs passed: Project Controls Registry Mutation Recovery `51293271619`; WP-SI02 Source Integrity `51293271661`; API Dispatcher Contract `51293605763`; Progress Log Lifecycle `51293614779`; WBS Leaf `51293614810`; WBS Consumer Parity `51293614792`; WP-SI01 Consolidated Source Regression `51293614985`. Final branch head at this checkpoint: `54485bfd2b9c268ffa9f128d08fd3e47bdd4f63b`. These are automated source/regression results, not live Apps Script runtime acceptance.

**Next:** Push the corrected source to the isolated TEST Apps Script project using the existing guarded workflow, then update the TEST web-app deployment to a new version (or use its test/dev deployment endpoint) before retesting. A successful source push alone does not change the version served by an existing `/exec` deployment. Confirm the deployment belongs to the isolated TEST Script ID; do not touch production. Retest the same URL only after its TEST deployment version is updated. No deployment, merge, production action, or database mutation was performed by this source correction.

**Live retest closure (2026-12-23):** User confirmed, “all good now,” following the isolated TEST deployment update and retest. The reported `DB_CONFIG is not defined` runtime error is therefore treated as resolved in the user's TEST environment. Mark LIVE-F117 **Closed — user-confirmed live retest**. This confirmation applies to the TEST environment only; it is not evidence of production deployment or production acceptance. No production deployment, merge, or database change is implied.

## 2026-12-23 — WBS deletion alert heading de-duplication

Removed the redundant `SYSTEM NOTIFICATION` prefix from the WBS deletion-blocked message body. The shared in-app dialog already supplies that title in its form header, so the diagnostic now begins directly with the deletion-blocked explanation. The shared dialog title and all other notifications remain unchanged. Added a regression assertion that the WBS diagnostic calls `alert(diagnosticText.trim())` and does not prepend the duplicate heading. This is a frontend presentation-only change; blocker collection, deletion safeguards, audit behavior and Archive guidance are unchanged. Source/mock regression and exact-head CI are pending. No deployment, merge, live Apps Script operation or database mutation was performed.
## Next session — LIVE-F116 WBS blocker diagnostic live acceptance

Read `DOCUMENTATION/LIVE_TEST_DEFECT_REGISTER.md`, `DEVELOPMENT_STATUS.md`, and `SESSION_HANDOFF.md` first. Exact WBS permanent-delete blocker diagnostics are implemented in `SOURCE_CODE/Code.gs` and surfaced by `SOURCE_CODE/index.html`. Tested source/test head `bcac5dcad6bbe2c4a1447357b9a46a0b8013fdc1`: API Dispatcher 232/232 (`51273557126`), Progress Log Lifecycle (`51273557150`), WBS Leaf (`51273419956`), WBS Consumer Parity (`51273421780`) passed. On isolated Apps Script test project, test a disposable Module with child Activity/Task/Progress Log references; verify exact IDs/names/status and no deletion. Confirm no other-project blockers leak. Also test Activity child Tasks/logs, Task Progress Log/dependency blockers, and a safe delete. Confirm Archive remains available and no records are automatically removed. Do not deploy production or alter the database to manufacture blockers. Record live acceptance before closing LIVE-F116.

---

## Next session — LIVE-F115 global dialog live acceptance

Read `DOCUMENTATION/LIVE_TEST_DEFECT_REGISTER.md`, `DEVELOPMENT_STATUS.md`, and `SESSION_HANDOFF.md` first. Global native browser `confirm()` and `prompt()` calls in `SOURCE_CODE/index.html` have been replaced with shared asynchronous SYSTEM CONFIRMATION and SYSTEM INPUT dialogs; `alert()` remains SYSTEM NOTIFICATION. Final tested source/test head `80e2e29584688041f706da70e370af64c6aee35e`: API Dispatcher Contract 230/230 (`51271384444`), Progress Log Lifecycle passed (`51271384392`), all four inline scripts syntax-validated. Sync exact source only to isolated Apps Script test project. Live-test ordinary alert; confirm with Cancel/Continue; text input with Cancel/Submit/default values; cancellation prevents RPC; exact typed destructive confirmation rejects mismatches; password field masks text. Check responsive and dark theme, and confirm no `script.googleusercontent.com` origin appears. Do not use real account passwords, production database, or production deployment. Record user acceptance before closing LIVE-F115.

---

## Next session — LIVE-F114 Daily Progress Log Delete live acceptance

Read `DOCUMENTATION/LIVE_TEST_DEFECT_REGISTER.md`, `DEVELOPMENT_STATUS.md`, and `SESSION_HANDOFF.md` first. Source/test correction is complete at tested head `4cbbd125c3c8bd63cb18be7bdc15f684f3559c09`. Sync only the exact branch source to the isolated Apps Script test project (not production). Verify a disposable Submitted Progress Log can be deleted by a privileged user; Project Team Members can delete only their own Submitted logs; the deleted row disappears from Progress_Updates and the prior record is captured in Audit_Logs as `DELETE_PROGRESS_LOG`; approved/rejected/already-applied logs cannot be deleted; and WBS hard-delete remains blocked when any retained log, child record or dependency exists. Use Archive where reviewed history must be retained. Do not change schema, cascade-delete logs, weaken WBS safeguards, merge PR #109, or deploy to production. Record the owner's live retest outcome before closing LIVE-F114.

---



## SYSTEM NOTIFICATION UI refinement — automated verification passed, live acceptance pending

Source `2a1de7c974fae0844e3f794fe9b0412bafd86ef5` replaces dashboard native `window.alert()` calls with an in-app **SYSTEM NOTIFICATION** dialog. Final regression test commit `7b2e4b833509e8fab3e853187f7f459313743cc2`; exact-head API Dispatcher workflow `51267148197` and Progress Log Lifecycle workflow `51267148184` both passed. The first test attempt had a malformed regex in the new test only; it was corrected and final rerun passed. Verify after syncing exact branch source to the isolated Apps Script test project: validation/error/success alert, multiline/long text, keyboard focus and OK dismissal, mobile layout and dark theme. `confirm()` and `prompt()` still use browser-native dialogs and may continue to show the Apps Script origin. Do not deploy to production; this is awaiting owner live acceptance.



## SYSTEM NOTIFICATION UI refinement — verify and live retest

A branded in-app dialog titled **SYSTEM NOTIFICATION** now replaces native browser `alert()` dialogs centrally in `SOURCE_CODE/index.html`. It preserves existing message text and validation logic, uses safe `textContent`, accessible alert-dialog semantics, focus on OK, responsive layout and dark-theme styling. Native `confirm()` and `prompt()` remain unchanged. Source commit `2a1de7c974fae0844e3f794fe9b0412bafd86ef5`; test commit `186047fcec040974d4ddf1074e4b7a282f06107d`. Check exact-head workflows `51266894778` and `51266894781`; if passed, ask owner to sync source to isolated Apps Script test project and verify ordinary alerts display SYSTEM NOTIFICATION with no Apps Script origin. Also verify multiline text, long messages, keyboard focus/OK dismissal, mobile layout, and dark theme. Confirm and prompt dialogs will still show browser-native origin wording; replacing those requires a separate asynchronous interaction redesign and is not included. No deployment has occurred.



## Live mutation response serialization — source/test verified, live retest pending

Read `LIVE_TEST_DEFECT_REGISTER.md` first. `Security.gs:apiDispatch()` now serializes all API results because `updateRecordById_()` returns raw spreadsheet Date values while other read helpers normalize them; several edit/save APIs returned those raw values. Source commit `424e63bcb0969eb9fa9dc22d7daf0e593cba4294`. API Dispatcher Contract passed 226/226 (run `51265346346`). Additional final checks passed: Database Schema `51265547823`, WP-SI01 `51265547735`, Progress Log Lifecycle `51265559382`, Weekly Report Contract `51265559480`, Weekly Report Mutation Recovery `51265559349`, Project Controls Registry Mutation Recovery `51265559311`, WP-SI02 `51265429410`. The API test head was `a2bff492985e76c11053bd0473e3b2b1e1ec38b0a`; later test-only fixes brought other relevant suites to head `9c609c0d213fb4eef1a3262c725f1cb121bbc33b`. Await owner synchronization and isolated live retest of Project Register and representative other edit/save forms. If warning persists, compare live `apiDispatch` and collect sanitized runtime logs; do not relax client identity/scope checks. LIVE-F113 remains open for live acceptance; LIVE-F112 remains open.



## Live mutation response serialization correction — mandatory continuation

Read `LIVE_TEST_DEFECT_REGISTER.md` and check CI for exact test head `22a4f210149076bac9d325bb3c13eb44522522e7`. Source correction at `be1550ca03a09f8239e8af09047aebb07dfbef66` adds `serializeApiResponseForClient_()` at `Security.gs:apiDispatch()` because `updateRecordById_()` returns raw spreadsheet Date cells while the read helpers normalize them; several edit/save endpoints return those raw records. The dispatcher now recursively normalizes Dates to timezone-aware `yyyy-MM-dd`, omits undefined/function object properties, normalizes undefined array elements, and rejects circular results. Strict client identity/scope validation remains unchanged. If CI passes, record results, then ask owner to sync the exact branch source to isolated Apps Script test project and retest Project Register and representative editable forms. Do not deploy to production. If alert persists, compare live `apiDispatch`/backend and capture sanitized execution logs. Owner confirmed the reported Project and Audit_Logs rows both persisted. LIVE-F112 username/password Email requirement remains open; no credential sharing.



## Cross-form save confirmation investigation — mandatory

Owner confirmed LIVE-F113's Project changes were saved to both `Projects` and `Audit_Logs`; classify the observed alert as false-negative confirmation after successful persistence/audit. The root cause of the absent/unaccepted structured response is still unconfirmed. User explicitly requested checking all other editable/save forms. Inventory all frontend create/update/edit RPC handlers (including direct Apps Script RPC and `PMS_SERVER_RUN`), map each to its backend success/failure return shape, identify mismatches, and add focused contract tests per response family. The shared helper currently validates Project, WBS Module/Activity/Task, Controls Registry and other schema-driven records; this is an exposure surface, not proof of universal failure. Do not globally relax response validation. Keep LIVE-F112 open. Consult `LIVE_TEST_DEFECT_REGISTER.md` before work.



## Live testing defects — mandatory continuation

Before continuing live bug work, read [`LIVE_TEST_DEFECT_REGISTER.md`](LIVE_TEST_DEFECT_REGISTER.md), `DEVELOPMENT_STATUS.md`, and `SESSION_HANDOFF.md`. Open items: LIVE-F112 (User and Permission edit form requires Email for a username/password account; verify role and `Has_Password_Login` API value) and LIVE-F113 (Project Register update success callback returned no structured object; reconcile the Project row and `Audit_Logs` before any retry). Compare the live Apps Script source against the existing development branch. Do not claim a live fix from source/mock tests alone. Keep both defects open until the owner confirms successful live retest. Preserve the existing branch, no-cost policy, and no-merge/no-deployment constraints.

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

## WP-CR11 — Database lifecycle continuation instructions (2026-12-23)

Continue from branch `pms-modernization/workspace-actions-and-compact-forms` in `vryburanfh-prog/PMS-VRY`; PR #109 remains Draft/open/unmerged. Read `DEVELOPMENT_STATUS.md`, `UX_UI_MODERNIZATION.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, and `WP-CR11_BACKUP_INTEGRITY_AND_STAGING_REHEARSAL_DESIGN.md` first.

The owner-approved Database Management target has exactly six responsibilities: (1) Cutover audit (read-only); (2) controlled repair of missing tabs/headers from approved schema-v8 manifest; (3) backup current database; (4) restore previous database; (5) Start Fresh while preserving security/login identity data and reseeding approved Role_Permissions; (6) integrity verification and operation history. Keep CSV export as a separate scoped Governance/Data Export capability. Do not re-enable blank template creation while `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` is false. Remove/hide the obsolete schema-v7 migration control from ordinary Database Management UI.

Before coding Start Fresh, trace every consumer of Users, Auth_Credentials, Auth_Sessions, Audit_Logs, System_Settings, Roles and Role_Permissions. Define exactly which login/security records survive, whether sessions remain valid or are revoked, and which non-login audit/settings/workbook records are cleared or retained for application viability. The current endpoint preserves broad tables and existing Role_Permissions without reseeding; this is not yet aligned. Reuse `getRolePermissionCeiling_()`, `REQUIRED_SYSTEM_ROLES`, `SYSTEM_MODULES` and `seedDefaultPermissions_()` only after confirming reset semantics and cache/ID behavior. Never call broad `runPMSecurityMigration_()` as a repair shortcut.

No live Sheets/Drive mutation, backup, restore, reset, deployment, merge, paid service or new branch. Add focused tests and update the development status, UX/UI, roadmap, session handoff, continuation prompt and WP-CR11 design document after each material checkpoint. Clearly separate source/mock CI from live acceptance.

---

# Authoritative continuation checkpoint — 2026-12-22 (WBS hierarchy + UX/UI handoff)

**Current state:** The owner-approved strict WBS hierarchy and the December 22 UX/UI refinements are implemented at source level on this branch. This checkpoint supersedes older continuation instructions below it where they conflict.

- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`. Continue on this existing branch only.
- **PR:** #109 remains Draft / Open / Unmerged. `main` remains untouched. No merge, deployment, paid service, or production operation is authorized.
- **Branch tip at documentation review:** `bb5d98f366d49a6352700d50df898913006e86fc`. The latest PR-triggered workflows associated with this head completed successfully: Project Controls Registry Mutation Recovery, Progress Log Lifecycle Governance, Weekly Report Mutation Recovery, and Weekly Report Contract (4/4 workflows). These runs are not the same thing as the focused WBS hierarchy suite.
- **WBS strict hierarchy:** Project → Module → Activity → Task only. Project contains Modules; Module contains Activities; Activity contains Tasks; Task has no children. No direct Project→Activity, Project→Task, or Module→Task relationship is valid.
- **Progress leaves and roll-up:** A Module without Activities remains a progress-bearing leaf; an Activity without Tasks remains a progress-bearing leaf. Once children exist, parent progress is derived from its children. Project progress derives from Modules. Tasks always belong to an Activity.
- **Legacy direct Module→Task rows:** preserved unchanged, excluded from valid hierarchy and normal roll-up, and surfaced as integrity exceptions. Do not auto-reparent, delete, archive, or migrate them. Reconcile only through an explicitly approved mapping of each Task to an Activity.
- **Frontend/backend alignment:** Task create/edit requires a valid Parent Activity; WBS, Gantt, Project Overview, numbering and exports use the strict chain; invalid Task parent chains are diagnostic exceptions, not valid Module children.
- **WBS regression evidence:** the 624 total is a combined checkpoint across four related runs: WBS Leaf 121/121 (run 50991918234, source/test head `7d8a6c85`); WBS Consumer Parity 157/157 (run 50991943850, head `9159f7a3`); Progress Log Lifecycle 22/22 (run 50991944626); WP-SI01 Consolidated Regression 324/324 (run 50991943752). Total 624 passed / 0 failed. These component runs were not all executed on one identical commit SHA; do not label the combined total as one exact-head run.
- **Other December 22 UI changes:** hierarchy display-level selector (Levels 1–3 and Custom); hierarchical WBS numbering (Module 1.0, Activity 1.1, Task 1.1.1); Gantt name-first labels and keyboard-operable adjustable WBS column; compact Project Progress WBS editor; removal of the redundant Earned Project Weight subtitle. See `UX_UI_MODERNIZATION.md` and `DEVELOPMENT_STATUS.md`.
- **Operational acceptance remains pending:** browser visual/responsive checks, keyboard interaction in the running app, mobile-device acceptance, Apps Script runtime, live Google Sheets integration, and controlled reconciliation of any legacy orphan Tasks. Automated source/mock tests do not constitute operational acceptance.
- **Zero-cost / safety boundary:** no schema/header changes without evidence and owner approval; no live data mutation, production operation, merge, deployment, new branch, or paid service. The user performs final operational acceptance in an approved test environment.

**Next action:** use the updated `WBS_LEAF_FINAL_ACCEPTANCE_CHECKLIST.md` for user-led acceptance. Do not restart completed source work or claim production readiness. If a new defect is observed, record reproducible evidence first and address only that demonstrated issue.

---


## WP-SI07 consolidated continuation checkpoint — 2026-12-21

**Authoritative status:** WP-SI07 remains ACTIVE pending the bounded source-level exit assessment. This checkpoint supersedes earlier continuation notes below it where they describe F103 or earlier as the latest state.

- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; retain this single branch.
- **PR:** #109 remains Draft / Open / Unmerged. `main` remains untouched. No merge, deployment, paid service, or production operation is authorized.
- **Latest tested application source/test head:** `f90e58c2d0fad4066baa4626ce98da58aa72ffea`. Exact-head CI: 6/6 associated push/PR workflows succeeded; API Dispatcher 199/199, Progress Log Lifecycle 22/22, Project Controls Registry Recovery 9/9, Weekly Report Contract 21/21, Weekly Report Mutation Recovery 11/11. F106 source commit `b6fe2b6fa9a21713f54dab13d11c53384aaecc1c` also passed 16/16 triggered source-regression workflows. Later commits recorded documentation only; source/test blobs were verified unchanged at the branch tip `81b1bb18c03cb72458e4c7d90f3a589d3f4f505e`.
- **F104–F106:** closed at source/mock level. F104 protects User Administration list/editor reads from out-of-order responses; F105 protects session refresh against stale requests/token generations and logout; F106 invalidates bootstrap success/failure callbacks after logout, token changes or newer bootstrap.
- **B16.2:** 73 private API invocation expressions across 71 distinct dashboard methods; 71/71 have server definitions and allowlist entries. The three additional allowlist entries are documented compatibility/authentication routes. Presentation's token-scoped public deck API is separate. Schema v7 remains 30 tabs / 462 ordered headers. Literal reference screening found only the existing F27 zero-reference candidate and 33 low-occurrence headers; low counts do not prove non-use. No schema change is proposed.
- **Consolidation rule:** do not create another micro-finding or rerun broad overlapping CI merely to generate activity. Make a source change only for a demonstrable correctness, security, integrity, or contract defect. Group any related corrections, add focused regressions, and run the relevant exact-head suite once.
- **Remaining source-level gate:** reconcile the documented 71-method inventory against nested response properties and conditional failure paths where UI behavior depends on them; finish mutation persistence/audit/idempotency/uncertain-outcome checks; classify each item as verified, accepted design, residual limitation, or live-validation-only. If a method has no material nested consumer or no unresolved contract ambiguity, record that disposition instead of inventing work.
- **Known residual limitations:** F27/F28 schema questions and financial/currency/EVM policy questions remain unresolved and are not grounds for changing frozen schema v7 in this work package. WP-SI08 and WP-FIN01 remain removed.
- **Operational boundary:** Apps Script runtime, browser/accessibility/responsiveness, live Google Sheets/Drive, real identity/role behavior, concurrent users, triggers/email, backup/restore and operator acceptance remain for the user's final live validation. Source/mock CI is not operational acceptance.
- **Exit decision:** WP-SI07 may be closed at source level only after the above source gate is reconciled and residual risks are explicit. Then hand over to the user for live validation. Do not merge or deploy.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F106 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F106 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest tested source commit:** `b6fe2b6fa9a21713f54dab13d11c53384aaecc1c`; 16/16 triggered regression workflows passed. **Latest tested source/test head:** `f90e58c2d0fad4066baa4626ce98da58aa72ffea`; 6/6 exact-head push/PR workflows passed, including API Dispatcher 199/199 and Progress Log Lifecycle 22/22. Tracking-document commits follow; application source and test blobs are unchanged.
- **F104:** User Administration ignores obsolete overlapping user-list and edit-load callbacks; stale Progress Log/Gantt test assertions aligned to the current captured-Project contract. All relevant regressions passed.
- **F105:** Session refresh requests are ordered and bound to the captured auth-token generation; logout/new bootstrap invalidates pending refresh callbacks.
- **F106:** Bootstrap success/failure callbacks are invalidated across logout, token changes and newer bootstrap requests. No backend/API/schema/data changes in F105/F106.
- **B16.2 source census:** 71/71 distinct dashboard private API calls have server definitions and allowlist entries; 74 allowlist entries include three documented non-dashboard compatibility/authentication routes. Schema-v7 literal reference screening found only the existing F27 zero-reference candidate; 33 low-occurrence fields remain protected pending semantic evidence. No schema change.
- **Next:** complete the method-specific API-to-schema-v7 ordered field crosswalk and conditional failure/uncertain-outcome review, then perform the consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F104 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F104 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest verified source/test head:** `fcae50bb9183c39df3ff2ec7be06db30e0e2e460`. F104 source changes are in `index.html` at source commit `d3119b3fd78f8ed57fff32e7f9fb9fbb6782dc6d`; the final regression-test corrections were validated at `e824c00e862a0cea3e46535bd4d3ca56c7539c61` and `fcae50bb9183c39df3ff2ec7be06db30e0e2e460`. Subsequent commits update only tracking/audit documents; the source and test blobs remain unchanged. Current documentation branch tip: `993f07207e64a5a7af0d864d41eb195c62fbfd56`.
- **F104:** User Administration now ignores obsolete overlapping list and edit-load callbacks. Stale test assertions for the existing Progress Log/Gantt captured-Project behavior were aligned to current source. 11/11 relevant CI runs across the two sequential test heads passed; details are recorded in the audit.
- **Next:** continue the remaining API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review, and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F103 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F103 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `81075b2bdbcb05330f34b1cb0c128124f7b50026`; API Dispatcher **191/191**, Progress Log Lifecycle **22/22**, Project Controls Registry Mutation Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; 6/6 associated exact-head workflows succeeded.
- **F101:** Project Controls Registry recovery regression aligned to captured Project/registry context; 7/7 exact-head workflows passed, including WP-SI02 Source Integrity 181/181.
- **F102:** Project Register save and Project archive/restore callbacks preserve switched workspaces and unsaved forms; 6/6 exact-head workflows passed.
- **F103:** User edit/create callbacks preserve a different active editor or newer Add User draft after delayed responses; 6/6 exact-head workflows passed. No backend/API/schema/data change.
- **Next:** complete remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F102 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F102 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `75361a811444870c760031543be84775896fa20c`; API Dispatcher **189/189**, Progress Log Lifecycle **22/22**, Project Controls Registry Mutation Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; 6/6 associated exact-head workflows succeeded.
- **F101:** Project Controls Registry recovery regression aligned with the captured `requestedProjectId` / `requestedRegistryKey` contract; 7/7 exact-head workflows passed, including WP-SI02 Source Integrity 181/181.
- **F102:** Project Register save and Project archive/restore callbacks capture the initiating workspace and do not reset or refresh a switched workspace; late restore-status failures do not trigger a second prompt. No backend/API/schema/data change.
- **Next:** complete remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review, and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F100 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F100 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `109dbdbb37274c6291fc8c1a46c2e471d2e5cf13`; API Dispatcher **187/187**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94–F95:** Progress Log and Weekly Report mutations capture initiating Project/subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F96:** Module, Activity and Task saves reject missing Project and reconcile uncertain transport outcomes without refreshing a switched Project.
- **F97:** WBS archive/restore uncertain transport failures preserve a switched Project and direct reconciliation against original WBS/Audit_Logs.
- **F98:** Controls Registry and Team Workload saves capture initiating Project; registry saves also capture registry key; stale outcomes cannot refresh another workspace.
- **F99:** Gantt quick edits capture initiating Project, validate typed response/roll-up against it, and preserve switched workspace after uncertain outcomes.
- **F100:** Baseline capture and weighted-progress recalculation now reconcile uncertain outcomes against the initiating Project without refreshing a switched workspace.
- **Next:** continue the remaining source-level mutation callback inventory, then finish the exact API-to-schema-v7 field crosswalk and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F99 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F99 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `891da5c23993bbe3c11642f38fd3caba761dc941`; API Dispatcher **185/185**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94–F95:** Progress Log and Weekly Report mutations capture initiating Project/subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F96:** Module, Activity and Task saves reject missing Project and reconcile uncertain transport outcomes without refreshing a switched Project.
- **F97:** WBS archive/restore uncertain transport failures preserve a switched Project and direct reconciliation against original WBS/Audit_Logs.
- **F98:** Controls Registry and Team Workload saves capture initiating Project; registry saves also capture registry key; stale outcomes cannot refresh another workspace.
- **F99:** Gantt quick edits capture initiating Project, validate typed response/roll-up against it, and preserve switched workspace after uncertain outcomes.
- **Next:** inspect baseline capture and weighted-progress recalculation callbacks for stale Project context/uncertain outcomes; then complete exact API-to-schema-v7 field crosswalk and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F98 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F98 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `12c50f79f2570bd504fec162a6fbe7716720d99d`; API Dispatcher **183/183**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94–F95:** Progress Log and Weekly Report mutations capture initiating Project/subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F96:** Module, Activity and Task saves reject missing Project and reconcile uncertain transport outcomes without refreshing a switched Project.
- **F97:** WBS archive/restore uncertain transport failures preserve a switched Project and direct reconciliation against original WBS/Audit_Logs.
- **F98:** Controls Registry and Team Workload saves capture initiating Project; registry saves also capture registry key; stale outcomes cannot refresh another workspace.
- **Earlier F91–F93:** Procurement/Financial deletion; Procurement/Financial save; WBS permanent deletion; all source/mock verified.
- **Next:** inspect remaining mutation callbacks, especially Project archive/update and Gantt/baseline progress mutations, for stale Project context and uncertain outcomes; complete exact API-to-schema-v7 field crosswalk; then consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F97 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F97 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `2f0b69d04b4c2b2af7e45a35c31cbc428a48dc9a`; API Dispatcher **180/180**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94:** Progress Log save/review captures initiating Project + active subtab; delayed success and uncertain outcomes cannot hijack another workspace.
- **F95:** Weekly Report save, Draft delete and submitted-report void capture initiating Project + active subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F96:** Module, Activity and Task saves reject missing Project and reconcile uncertain transport outcomes without refreshing a switched Project.
- **F97:** WBS archive/restore uncertain transport failures now preserve a switched Project and direct reconciliation against original WBS/Audit_Logs.
- **Earlier F91–F93:** Procurement/Financial deletion; Procurement/Financial save; WBS permanent deletion; all source/mock verified.
- **Next:** inspect remaining mutation callbacks and lifecycle endpoints for stale Project/subtab context and uncertain outcomes; complete exact API-to-schema-v7 field crosswalk; then consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F96 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F96 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `64024fad4a6cfe0e5d0ad24daf4fd12774ca0360`; API Dispatcher **179/179**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94:** Progress Log save/review captures initiating Project + active subtab; delayed success and uncertain outcomes cannot hijack another workspace.
- **F95:** Weekly Report save, Draft delete and submitted-report void capture initiating Project + active subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F96:** Module, Activity and Task saves reject missing Project and reconcile uncertain transport outcomes without refreshing a switched Project.
- **Earlier F91–F93:** Procurement/Financial deletion; Procurement/Financial save; WBS permanent deletion; all source/mock verified.
- **Next:** continue remaining WBS archive/restore and other mutation callbacks with stale Project or uncertain-outcome risks; then finish exact API-to-schema-v7 field crosswalk and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F95 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F95 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `54e32adea9ef2124d60a70c4294a7bf3c2514d22`; API Dispatcher **177/177**, 0 failures/skips; Progress Log Lifecycle **22/22**, 0 failures/skips; both associated workflows succeeded.
- **F94:** Progress Log save/review captures initiating Project + active subtab; delayed success and uncertain outcomes cannot hijack another workspace.
- **F95:** Weekly Report save, Draft delete and submitted-report void capture initiating Project + active subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **Earlier F91–F93:** Procurement/Financial deletion; Procurement/Financial save; WBS permanent deletion; all source/mock verified.
- **Next:** continue remaining WBS save/reparent/archive/restore and any other mutation callbacks with stale Project/subtab risks; then finish exact API-to-schema-v7 field crosswalk and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F93 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F93 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `313ede51325a83140cf7b970818a55b3b7461e67`; API Dispatcher **171/171**, 0 failures/skips; 2/2 associated workflows succeeded.
- **F91:** Procurement and Financial deletion capture initiating Project + subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F92:** Procurement and Financial saves capture initiating Project + subtab; stale success/uncertain outcomes cannot hijack another workspace.
- **F93:** WBS permanent deletion captures initiating Project; stale success/uncertain outcomes cannot refresh another Project. Missing Project is rejected before dispatch.
- **Exact-head CI:** API Dispatcher **171/171** (run 50727434843); Progress Log Lifecycle **22/22** (run 50727434819). Both succeeded.
- **Next:** inspect remaining WBS save/reparent/restore callbacks and Progress Log / Weekly Report mutation callbacks for stale Project/subtab context, then finish the exact API-to-schema-v7 field crosswalk and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F92 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F92 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `64479dc2462f89390af72de744cd8fa0c7f1430d`; API Dispatcher **168/168**, 0 failures/skips; **6/6** associated workflows succeeded.
- **F91:** Procurement and Financial deletion capture initiating Project + subtab; delayed success/uncertain outcomes cannot hijack another workspace.
- **F92:** Procurement and Financial saves capture initiating Project + subtab; stale success/uncertain outcomes cannot hijack another workspace. Backend save semantics and schema unchanged.
- **Exact-head CI:** API Dispatcher **168/168** (run 50727030755); Progress Log Lifecycle push **22/22** (50727030763); Progress Log Lifecycle PR **22/22** (50727035565); Project Controls Registry Recovery **9/9** (50727035544); Weekly Report Mutation Recovery **11/11** (50727035588); Weekly Report Contract **21/21** (50727035541). All 6/6 succeeded.
- **Next:** continue remaining non-digest mutation/restoration workflows and uncertain-outcome reconciliation; complete exact API-to-schema-v7 field crosswalk; then consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F91 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F91 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `1995a7bf5a8d451f5e4e468ab3a13da5adf5b34b`; API Dispatcher **166/166**, 0 failures/skips; **6/6** associated workflows succeeded.
- **F88:** WBS archive/restore captures initiating Project; stale callbacks cannot refresh another Project.
- **F89:** Project Controls Registry deletion captures Project + registry key; stale success/uncertain outcomes cannot hijack another workspace.
- **F90:** Team Workload deletion captures initiating Project; stale success/uncertain outcomes cannot refresh another Project.
- **F91:** Procurement and Financial deletion capture initiating Project + subtab; delayed success, uncertain response and transport failure cannot hijack another Project/subtab. Backend mutation semantics unchanged.
- **Exact-head CI:** API Dispatcher **166/166** (run 50726650391); Progress Log Lifecycle push **22/22** (50726650457); Progress Log Lifecycle PR **22/22** (50726654331); Project Controls Registry Recovery **9/9** (50726654352); Weekly Report Mutation Recovery **11/11** (50726654384); Weekly Report Contract **21/21** (50726654354). All 6/6 succeeded.
- **Next:** continue remaining non-digest mutation and restoration workflows, transaction rollback/uncertain-outcome reconciliation, exact API-to-schema-v7 field crosswalk, then consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

## WP-SI07 current continuation checkpoint — 2026-12-21 (F90 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F90 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `dbd975d8b770f94c4534f9759debc1697377a5e1`; API Dispatcher **164/164**, 0 failures/skips; 6/6 associated workflows succeeded.
- **F84:** weighted progress recalculation captures and validates its initiating Project before Gantt rendering.
- **F85:** snapshot capture validates read-model scope and binds pending idempotency keys to their originating Project.
- **F86:** Escalations read/mutation responses validate active Project scope; save/resolve reject stale workspaces.
- **F87:** Module, Activity and Task saves preserve the newly selected Project's unsaved form after delayed prior-Project responses.
- **F88:** WBS archive/restore captures its initiating Project and suppresses stale refreshes after a Project switch.
- **F89:** Project Controls Registry deletion captures Project + registry key; stale success/uncertain outcomes cannot reopen or refresh another workspace.
- **F90:** Team Workload deletion captures Project; stale success/uncertain outcomes cannot refresh a different Project.
- **Exact-head CI:** API Dispatcher **164/164** (run 50725613798); Progress Log Lifecycle push **22/22** (50725613813); Progress Log Lifecycle PR **22/22** (50725620590); Project Controls Registry Recovery **9/9** (50725620586); Weekly Report Mutation Recovery **11/11** (50725620589); Weekly Report Contract **21/21** (50725620691). All 6/6 workflows succeeded.
- **Next:** continue remaining non-digest mutation lifecycle request/response, persistence/audit, uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk; then perform consolidated source-level exit review.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue on the existing WP-SI07 branch and PR #109. Re-read current status, handoff, audit, field matrix and disposition register before making changes. Work one bounded non-digest mutation family at a time. Trace UI request → server permission and ownership validation → persistence → primary/secondary audit → roll-up/side effects → exact response → UI confirmation and workspace refresh → thrown/partial/uncertain outcome → safe retry or reconciliation. Reconcile exact fields to ordered schema-v7 headers, distinguishing canonical, legacy, derived, optional, compatibility and UI-only fields. Test source-level failure paths and stale workspace callbacks when supported. No feature additions or policy changes without evidence.

Do not start WP-SI08/WP-FIN01, create another branch, merge, deploy, alter main, modify live Sheets/Drive, or perform live Apps Script/browser/identity/email acceptance. The user performs final live validation after WP-SI07 source exit criteria are satisfied.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F89 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F89 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `53a7c4dcf8b6458f4a7e375cb1dc7483ed29e897`; API Dispatcher **162/162**, 0 failures/skips; 6/6 associated workflows succeeded.
- **F84:** weighted progress recalculation captures and validates its initiating Project before Gantt rendering.
- **F85:** snapshot capture validates read-model scope and binds pending idempotency keys to their originating Project.
- **F86:** Escalations read/mutation responses validate active Project scope; save/resolve reject stale workspaces.
- **F87:** Module, Activity and Task saves preserve the newly selected Project's unsaved form after delayed prior-Project responses.
- **F88:** WBS archive/restore captures its initiating Project and suppresses stale refreshes after a Project switch.
- **F89:** Project Controls Registry deletion captures Project + registry key; stale success/uncertain outcomes cannot reopen or refresh another workspace.
- **Exact-head CI:** API Dispatcher **162/162** (run 50725302161); Progress Log Lifecycle push **22/22** (50725302150); Progress Log Lifecycle PR **22/22** (50725308189); Project Controls Registry Recovery **9/9** (50725308185); Weekly Report Mutation Recovery **11/11** (50725308180); Weekly Report Contract **21/21** (50725308205). All 6/6 workflows succeeded.
- **Next:** continue remaining non-digest mutation lifecycle request/response, persistence/audit, uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk; then perform consolidated source-level exit review.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue on the existing WP-SI07 branch and PR #109. Re-read current status, handoff, audit, field matrix and disposition register before making changes. Work one bounded non-digest mutation family at a time. Trace UI request → server permission and ownership validation → persistence → primary/secondary audit → roll-up/side effects → exact response → UI confirmation and workspace refresh → thrown/partial/uncertain outcome → safe retry or reconciliation. Reconcile exact fields to ordered schema-v7 headers, distinguishing canonical, legacy, derived, optional, compatibility and UI-only fields. Test source-level failure paths and stale workspace callbacks when supported. No feature additions or policy changes without evidence.

Do not start WP-SI08/WP-FIN01, create another branch, merge, deploy, alter main, modify live Sheets/Drive, or perform live Apps Script/browser/identity/email acceptance. The user performs final live validation after WP-SI07 source exit criteria are satisfied.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F88 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F88 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `ff0e2d264ba95999629a3eff1c52e4bc005a8730`; API Dispatcher **160/160**, 0 failures/skips; 6/6 associated workflows succeeded.
- **F84:** weighted progress recalculation captures and validates its initiating Project before Gantt rendering.
- **F85:** snapshot capture validates read-model scope and binds pending idempotency keys to their originating Project.
- **F86:** Escalations read/mutation responses validate active Project scope; save/resolve reject stale workspaces.
- **F87:** Module, Activity and Task saves preserve the newly selected Project's unsaved form after delayed prior-Project responses.
- **F88:** WBS archive/restore captures its initiating Project and suppresses stale refreshes after a Project switch; both archive and restore paths covered.
- **Exact-head CI:** API Dispatcher **160/160** (run 50724775784); Progress Log Lifecycle push **22/22** (50724775792); Progress Log Lifecycle PR **22/22** (50724781263); Project Controls Registry Recovery **9/9** (50724781252); Weekly Report Mutation Recovery **11/11** (50724781300); Weekly Report Contract **21/21** (50724781320). All 6/6 workflows succeeded.
- **Next:** continue remaining non-digest mutation lifecycle request/response, persistence/audit, uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk; then perform consolidated source-level exit review.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue on the existing WP-SI07 branch and PR #109. First re-read the current status, handoff, audit, field matrix and disposition register. Work one bounded non-digest mutation family at a time. Trace UI request → server permission and ownership validation → persistence → primary/secondary audit → roll-up/side effects → exact response → UI confirmation and workspace refresh → thrown/partial/uncertain outcome → safe retry or reconciliation. Reconcile exact fields to ordered schema-v7 headers, distinguishing canonical, legacy, derived, optional, compatibility and UI-only fields. Test source-level failure paths and stale workspace callbacks when supported. No feature additions or policy changes without evidence.

Do not start WP-SI08/WP-FIN01, create another branch, merge, deploy, alter main, modify live Sheets/Drive, or perform live Apps Script/browser/identity/email acceptance. The user performs final live validation after WP-SI07 source exit criteria are satisfied.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F87 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F87 are closed at source/mock level; formal WP-SI07 exit is still pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged. `main` untouched; no new development branch.
- **Latest exact tested source/test head:** `5fdd5de464e2b55465ac398497bbf5b1ed9fd437`.
- **F84:** weighted recalculation captures and validates its originating Project and rejects stale callbacks before Gantt rendering.
- **F85:** snapshot capture validates returned read-model scope, binds pending idempotency keys to their originating scope, blocks cross-Project key reuse while unresolved, and prevents stale responses from rendering in another workspace.
- **F86:** Escalations read/mutation responses echo and validate active Project scope; save/resolve callbacks reject stale workspaces before rendering.
- **F87:** Module, Activity and Task saves preserve the new Project's unsaved form and suppress old baseline messaging and refresh after a delayed prior-Project response.
- **Exact-head CI:** API Dispatcher **158/158** (run 50724391975); Progress Log Lifecycle push **22/22** (50724391969); Progress Log Lifecycle PR **22/22** (50724396313); Weekly Report Contract **21/21** (50724396351); Project Controls Registry Recovery **9/9** (50724396415); Weekly Report Mutation Recovery **11/11** (50724396310). **6/6 workflows succeeded; 0 failures / 0 skips in the API suite.**
- **Next work:** continue non-digest mutation lifecycle crosswalk, conditional failure/uncertain outcomes, exact schema-v7 field/header reconciliation, then complete consolidated WP-SI07 source exit review.
- **Hard limits:** no feature additions; no schema change without evidence and approval; no paid services, new branches, merge, deployment, live Apps Script, Sheets/Drive, browser, identity, email or production acceptance before the user's final validation. Schema v7 remains 30 tabs / 462 ordered headers. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue from the existing WP-SI07 source state. First re-read the latest `DEVELOPMENT_STATUS.md`, `SESSION_HANDOFF.md`, `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`, `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`, and `WP-SI07_FINDING_DISPOSITION_REGISTER.md` on this branch. Do not assume historical handoff checkpoints supersede the latest F87 checkpoint.

Work the remaining non-digest mutation endpoints one bounded family at a time. For each, trace frontend payload → server validation/permission/Project ownership → persistence and audit stages → exact response identity/state → frontend confirmation/refresh → thrown-error or partial/uncertain outcome → safe retry/reconciliation. Reconcile fields to the exact ordered schema-v7 headers; distinguish canonical persisted, legacy alias, derived, optional, compatibility-only and UI-only fields. Add tests only for demonstrated source gaps. Keep calculations and business rules unchanged unless an evidenced defect requires correction.

Preserve the current single branch and PR #109. Do not start WP-SI08/WP-FIN01. Do not merge, deploy, modify main, mutate live Sheets/Drive, test live Apps Script/browser/identity/email, or use paid services. After all source-level exit criteria are met, hand over for the user's planned final live validation; do not perform it yourself.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F86 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F86 are closed at source/mock level; formal WP-SI07 exit is still pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged. `main` untouched; no new development branch.
- **Latest exact tested source/test head:** `980b31ef81e8f877e7d646145db5ae44f723b7bc`.
- **F84:** weighted recalculation captures and validates its originating Project and rejects stale callbacks before Gantt rendering.
- **F85:** snapshot capture validates returned read-model scope, binds pending idempotency keys to their originating scope, blocks cross-Project key reuse while unresolved, and prevents stale responses from rendering in another workspace.
- **F86:** Escalations read/mutation responses echo and validate active Project scope; save/resolve callbacks reject stale workspaces before rendering. Portfolio mutation scope remains separate from active read-model scope.
- **Exact-head CI:** API Dispatcher **157/157** (run 50724116486); Progress Log Lifecycle push **22/22** (50724116507); Weekly Report Contract **21/21** (50724123190); Project Controls Registry Recovery **9/9** (50724123182); Weekly Report Mutation Recovery **11/11** (50724123257); Progress Log Lifecycle PR **22/22** (50724123197). **6/6 workflows succeeded; 0 failures / 0 skips in the API suite.**
- **Next work:** continue non-digest mutation lifecycle crosswalk, conditional failure/uncertain outcomes, exact schema-v7 field/header reconciliation, then complete consolidated WP-SI07 source exit review.
- **Hard limits:** no feature additions; no schema change without evidence and approval; no paid services, new branches, merge, deployment, live Apps Script, Sheets/Drive, browser, identity, email or production acceptance before the user's final validation. Schema v7 remains 30 tabs / 462 ordered headers. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue from the existing WP-SI07 source state. First re-read the latest `DEVELOPMENT_STATUS.md`, `SESSION_HANDOFF.md`, `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`, `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`, and `WP-SI07_FINDING_DISPOSITION_REGISTER.md` on this branch. Do not assume historical handoff checkpoints supersede the latest F86 checkpoint.

Work the remaining non-digest mutation endpoints one bounded family at a time. For each, trace frontend payload → server validation/permission/Project ownership → persistence and audit stages → exact response identity/state → frontend confirmation/refresh → thrown-error or partial/uncertain outcome → safe retry/reconciliation. Reconcile fields to the exact ordered schema-v7 headers; distinguish canonical persisted, legacy alias, derived, optional, compatibility-only and UI-only fields. Add tests only for demonstrated source gaps. Keep calculations and business rules unchanged unless an evidenced defect requires correction.

Preserve the current single branch and PR #109. Do not start WP-SI08/WP-FIN01. Do not merge, deploy, modify main, mutate live Sheets/Drive, test live Apps Script/browser/identity/email, or use paid services. After all source-level exit criteria are met, hand over for the user's planned final live validation; do not perform it yourself.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F85 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F85 are closed at source/mock level; formal WP-SI07 exit is still pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged. `main` untouched; no new development branch.
- **Latest exact tested source/test head:** `02f698324ed5cd8a62bc9bd000a0e54944b8a067`.
- **F84:** weighted recalculation captures and validates its originating Project and rejects stale callbacks before Gantt rendering.
- **F85:** snapshot capture validates the returned read-model Project scope, binds pending idempotency keys to their originating scope, blocks cross-Project key reuse while unresolved, and prevents stale responses from rendering in another workspace.
- **Exact-head CI:** API Dispatcher **154/154** (run 50723689458); Progress Log Lifecycle push **22/22** (50723689461); Weekly Report Mutation Recovery **11/11** (50723694375); Weekly Report Contract **21/21** (50723694397); Progress Log Lifecycle PR **22/22** (50723694396); Project Controls Registry Recovery **9/9** (50723694338). **6/6 workflows succeeded; 0 failures / 0 skips in the API suite.**
- **Next work:** continue non-digest mutation lifecycle crosswalk, conditional failure/uncertain outcomes, exact schema-v7 field/header reconciliation, then complete consolidated WP-SI07 source exit review.
- **Hard limits:** no feature additions; no schema change without evidence and approval; no paid services, new branches, merge, deployment, live Apps Script, Sheets/Drive, browser, identity, email or production acceptance before the user's final validation. Schema v7 remains 30 tabs / 462 ordered headers. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue from the existing WP-SI07 source state. First re-read the latest `DEVELOPMENT_STATUS.md`, `SESSION_HANDOFF.md`, `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`, `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`, and `WP-SI07_FINDING_DISPOSITION_REGISTER.md` on this branch. Do not assume historical handoff checkpoints supersede the latest F85 checkpoint.

Work the remaining non-digest mutation endpoints one bounded family at a time. For each, trace frontend payload → server validation/permission/Project ownership → persistence and audit stages → exact response identity/state → frontend confirmation/refresh → thrown-error or partial/uncertain outcome → safe retry/reconciliation. Reconcile fields to the exact ordered schema-v7 headers; distinguish canonical persisted, legacy alias, derived, optional, compatibility-only and UI-only fields. Add tests only for demonstrated source gaps. Keep calculations and business rules unchanged unless an evidenced defect requires correction.

Preserve the current single branch and PR #109. Do not start WP-SI08/WP-FIN01. Do not merge, deploy, modify main, mutate live Sheets/Drive, test live Apps Script/browser/identity/email, or use paid services. After all source-level exit criteria are met, hand over for the user's planned final live validation; do not perform it yourself.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F84 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F84 are closed at source/mock level; formal WP-SI07 exit is still pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged. `main` untouched; no new development branch.
- **Latest exact tested source/test head:** `9f513fea607dc17a2adc0a71f44dfb9c411e2d66`.
- **F84:** weighted progress recalculation captures the initiating Project, verifies returned `summary.projectId` and numeric progress bounds, and prevents a delayed prior-Project callback from updating the active Gantt view. No backend calculation/API/schema/data change.
- **Exact-head CI:** API Dispatcher **151/151** (run 50723230253); Progress Log Lifecycle push **22/22** (50723230000); Project Controls Registry Recovery **9/9** (50723233913); Weekly Report Contract **21/21** (50723233934); Weekly Report Mutation Recovery **11/11** (50723233962); Progress Log Lifecycle PR **22/22** (50723233968). **6/6 workflows succeeded; 0 failures / 0 skips in the API suite.**
- **Next work:** continue non-digest mutation lifecycle crosswalk, conditional failure/uncertain outcomes, exact schema-v7 field/header reconciliation, then complete consolidated WP-SI07 source exit review.
- **Hard limits:** no feature additions; no schema change without evidence and approval; no paid services, new branches, merge, deployment, live Apps Script, Sheets/Drive, browser, identity, email or production acceptance before the user's final validation. Schema v7 remains 30 tabs / 462 ordered headers. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## Continuation instructions

Continue from the existing WP-SI07 source state. First re-read the latest `DEVELOPMENT_STATUS.md`, `SESSION_HANDOFF.md`, `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`, and `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` on this branch. Do not assume historical handoff checkpoints supersede the latest F84 checkpoint.

Work the remaining non-digest mutation endpoints one bounded family at a time. For each, trace frontend payload → server validation/permission/Project ownership → persistence and audit stages → exact response identity/state → frontend confirmation/refresh → thrown-error or partial/uncertain outcome → safe retry/reconciliation. Reconcile fields to the exact ordered schema-v7 headers; distinguish canonical persisted, legacy alias, derived, optional, compatibility-only and UI-only fields. Add tests only for demonstrated source gaps. Keep calculations and business rules unchanged unless an evidenced defect requires correction.

Preserve the current single branch and PR #109. Do not start WP-SI08/WP-FIN01. Do not merge, deploy, modify main, mutate live Sheets/Drive, test live Apps Script/browser/identity/email, or use paid services. After all source-level exit criteria are met, hand over for the user's planned final live validation; do not perform it yourself.

---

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

> **LATEST SOURCE / CI REVALIDATION — 2026-12-20:** The final F32 source refinement is commit `eccf4dc84b4389e88c5533055ea6a18ea9b8f02a`. All 17 push-triggered workflows for that exact source commit completed successfully (**17/17 success, 0 failed**). WP-SI01 consolidated regression run `50644999034` passed **299/299 tests**; API Dispatcher Contract Regression also passed. This revalidation includes the authentication-table preparation stage tracking and moves it after target validation in update/delete flows. Static JavaScript parsing again passed for `Code.gs`, `index.html` (template expression substituted for parsing only), and the focused test file. No live Apps Script/browser/Sheets/identity/production validation was performed.
>
> **AUTHORITATIVE WP-SI07 UPDATE — 2026-12-20:** Owner approved SI07-F32. It is now IMPLEMENTED in `Code.gs`, `index.html`, and `tests/user_admin_mutation_integrity.test.js`. All five user-administration mutation families (create, update, activate/deactivate, delete, password reset) track ordered write stages under the existing script lock. A failure before any write is returned as `outcome: rejected`; a failure after writes begin returns `success:false`, `partialFailure:true`, `outcome:'uncertain'`, target User_ID, completed stages, failed stage and whether the existing Audit_Logs partial-failure entry was written. No new sheet/header/schema was added.
>
> The UI now refreshes the user list and directs the operator to inspect Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs before retrying an uncertain operation. Password-reset failures explicitly warn not to share the temporary password until a later verified reset. Delete records intent and completion as separate audit actions. **This is not atomicity or guaranteed rollback:** automatic compensation was not added because cross-tab operations and credential/session side effects are not proven safely reversible. Partial outcomes are journaled where possible and require deliberate inspection/reconciliation; if audit writing also fails, the response marks `journaled:false`.
>
> **Verification:** all 6 `.gs` files, the templated inline script in `index.html` (after substituting its Apps Script template expression for syntax-only parsing), and `Presentation.html` passed static JavaScript parsing. The focused user-admin test file has 14 tests. Latest WP-SI01 consolidated regression: **299/299 passed, 0 failed** (workflow run 50644569690); latest test commit `4161dda9d27b42e9ce2de3859d4bb3c7f8392e80` had **5/5 triggered workflows successful**. API Dispatcher Contract Regression also passed on the unchanged application-source version. These are source/mock CI checks only, not Apps Script runtime, browser, live Sheets/Drive, identity or production acceptance.
>
> WP-SI07 remains ACTIVE / IN PROGRESS for the remaining nested API response/schema-field crosswalk and source-level exit review. After source-level closure, hand over to the user for live validation. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy questions remain unresolved limitations.

> **WP-SI07 CONTINUATION UPDATE — 2026-12-20:** The full current source set has now been rechecked, including `DigestDispatchLedger.gs` (the two digest-ledger APIs are defined there). Current inventory: **75 direct private API invocation expressions / 71 distinct dashboard API methods; 71/71 have server definitions and 71/71 are allowlisted.** The 74-entry allowlist additionally contains three non-dashboard routes: the approved legacy import alias, the fixed-depth WBS compatibility endpoint, and the separate Google-credential login route. No frontend-to-server method gap was found.
>
> Static syntax checks passed for all six `.gs` files; the inline JavaScript in `index.html` passed after substituting its single Apps Script template expression with an empty JavaScript string for parsing; the inline JavaScript in `Presentation.html` passed unchanged. This is syntax-only, not Apps Script/browser runtime acceptance. The exact source/test blobs remain identical to tested commit `bda0903bb1b2b6b35346213b53838af1db79454a` (15/15 push workflows successful). No application source or schema was changed in this continuation update.
>
> Remaining work is still substantive: complete the per-method nested response, conditional-branch, failure-callback and schema-field crosswalk; preserve F27/F28 and financial/currency/EVM policy questions as unresolved limitations; then perform the WP-SI07 source-level exit review. WP-SI08 and WP-FIN01 remain removed, not deferred. User-led live validation follows source-level closure.

> **AUTHORITATIVE CONTINUATION CHECKPOINT — 2026-12-20 (supersedes older checkpoint values below):** Repository `vryburanfh-prog/PMS-VRY`; only development branch `pms-modernization/workspace-actions-and-compact-forms`; branch HEAD at checkpoint `07106cef4798624ee949c0fe358067182aa43ff2`; `main` remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7` (2,733 commits ahead / 0 behind); PR #109 remains Draft / open / unmerged. The exact application-source and focused-test blobs on this documentation head are byte-identical to tested source/test commit `bda0903bb1b2b6b35346213b53838af1db79454a`. That source/test commit completed **15/15 push-triggered GitHub Actions workflows successfully**. Source/test checkpoint only; this is not Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance.
>
> **API inventory revalidated against all eight current .gs/.html source files:** 75 direct private API invocation expressions across 71 distinct dashboard API methods; all 71 have server definitions and are in `PMS_API_ALLOWLIST_`. The three additional allowlist entries without dashboard callers are `apiImportDatabaseFromGoogleSheet` (approved compatibility alias), `apiSaveProjectWbsDepth` (fixed-depth compatibility endpoint), and `apiLoginWithGoogleCredential` (separate authentication route). The dispatcher itself is not counted as a private business API. No frontend-to-server definition or allowlist gap was found.
>
> **Programme owner direction remains binding:** WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap; older mentions are historical audit records only and must not be treated as deferred, planned, or restartable work. F27/F28 and the financial/currency/EVM policy questions formerly associated with F02/F03 remain unresolved limitations; removing WP-FIN01 does not resolve them. Complete nested response/schema-field reconciliation and the WP-SI07 source-level exit review. After source-level closure, hand over to the user for live testing and validation. Do not perform live Sheets/Drive, deployment, browser, identity, or production acceptance.
>
> **Controls:** zero-cost only; no branch creation, merge, deployment, paid service, main modification, live data mutation, destructive test, or operational acceptance. Preserve schema v7 (30 tabs / 462 ordered headers), IDs, current API contracts and the approved Project → Module → Activity → Task hierarchy unless a separately evidenced and owner-approved correction is required.

> **CURRENT OWNER DIRECTION — 2026-12-20:** Continue **WP-SI07 — Frontend–API–Process Flow Alignment** as the final active source-development package. SI07-F30 and SI07-F31 are approved and implemented: the Task editor guard now uses the API-provided `canEditActivities` capability, and System Readiness labels the canonical Activity tab `Activity`; focused regression assertions were added. **WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap** and must not be revived or scheduled. Preserve prior records only as historical audit evidence. F27/F28 and the financial/currency/EVM questions previously associated with F02/F03 remain unresolved limitations; explicitly disclose them in the WP-SI07 exit report and owner-led live-validation checklist. Complete the remaining nested API response/schema-field crosswalk, reconcile exact-head regression results, and prepare WP-SI07's source-level exit review. After WP-SI07 closes at source level, hand over to the user for live testing and validation. Do not perform live Sheets/Drive, deployment, identity, browser or production acceptance on the user's behalf. Continue only on `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged; `main` untouched; zero-cost only.


> **LATEST CONTINUATION OVERRIDE — 2026-12-20:** Continue **WP-SI07 — Frontend–API–Process Flow Alignment Audit**. Owner approved and source remediation is implemented for SI07-F01, F04 and F05. The latest tested application-source checkpoint is `fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f` (Code.gs/index.html byte-identical to tested source blobs at `1bf9cdb7fc412a9c29a51721853cb4e4f097c30f`); API Dispatcher Contract 53/53 at test checkpoint `15d8efbd63f869459ffb28efb2757d0b552a5923`, WP-SI01 Consolidated 294/294 at `fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f`, and B10 Progress Log/Weekly Report suites passed as recorded in the matrix. Later branch commits are documentation-only. Read the actual current branch HEAD before making further changes. Then continue the remaining field-level request/response, validation, schema, permission and process-flow reconciliation. Current findings F14–F21 await owner disposition; do not implement them without approval. SI07-F02/F03 remain deferred to WP-FIN01 policy decisions. WP-SI08 remains the original WP-SI07 scope, deferred unchanged. Continue only on pms-modernization/workspace-actions-and-compact-forms; PR #109 Draft/open/unmerged; main untouched; zero-cost only; no deployment, live Sheets/Drive, runtime/browser/identity acceptance, live triggers/email, or destructive testing.

## Historical continuation context — WP-SI03 (superseded; do not use as the current session instruction)

The following WP-SI03 continuation material is retained for historical reference only. The active continuation instruction is the WP-SI07 override at the top of this file.

### Archived prompt — PMS-VRY WP-SI03 Scheduling & Integrated Project Controls


> **AUTHORITATIVE CURRENT STATE — 2026-12-20:** WBS-LEAF-01–06 are complete at source level; WP-UX01–06 remain closed/frozen; WP-SI01 and WP-SI02 are CLOSED. **WP-SI03 — Scheduling, Gantt & Integrated Project Controls — remains IN PROGRESS.** The approved seven-field progress schema/API increment is implemented at source level: schema v3, 28 application-owned tabs / 428 ordered headers, strict schema-v2→v3 restore preview mapping, method-specific Activity/Task measurement, evidence-backed approval, separate roll-up weights and baseline revision controls. Final consumer corrections SI03-G41–G43 now align Overview narratives, WBS print/export and custom Client Presentation scope with effective WBS progress. Latest tested application-source commits: Code.gs 3c75647ef96c; Database.gs 5a25338bdd5c; DatabaseSchema.gs 212073ed4418; ProgressMeasurement.gs fcc4ae900918; index.html 0da8d8eaa27e; Presentation.html 38e77139bed9. Latest pre-handoff branch checkpoint: dbae427eee4c9736476de0edfbc786a7bf49acac (2026-12-20T00:02:11Z); main 0f1439266b090af71eee4bc06fc8c67f4da7bce7; 1,878 ahead / 0 behind. All 11 relevant source regression suites are green, including WP-SI01 238/238, WP-SI02 129/129, WP-SI03 measurement 11/11, WBS Leaf 98/98 and WBS Consumer Parity 108/108; detailed run IDs are in the latest checkpoint below. These are dependency-free source/mock tests only. Live Sheets/Drive migration/restore, Apps Script runtime/browser/identity acceptance, deployment, merge, paid services, live trigger/email execution and destructive tests remain excluded. SI03 schedule semantics G01–G10 and G12–G17 and the formal exit gate remain open; WP-SI04 remains blocked.


Continue the PMS-VRY WBS/Scheduling workstream in:

Repository: https://github.com/vryburanfh-prog/PMS-VRY

**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms` (the existing UX/UI modernization branch). Do not create or switch to another development branch. Do not merge into or modify `main`.

## Mandatory first actions

1. Read the complete current `DEVELOPMENT_STATUS.md`.
2. Read the complete current `UX_UI_MODERNIZATION.md`.
3. Read `ROADMAP.md`, `SESSION_HANDOFF.md`, `WBS_LEAF_SOURCE_AUDIT.md`, and `WBS_LEAF_EXECUTION_CONTRACT.md`.
4. Verify actual branch, latest HEAD SHA/date, branch comparison with `main`, and available branch list. Do not rely on stale SHAs in this prompt.
5. Inspect current source relevant to the next step before editing.
6. Reconcile with the latest authoritative handoff at the end of `DEVELOPMENT_STATUS.md`.

## Programme controls

- One branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- Zero-cost: no paid services, subscriptions, hosting, billing changes or paid dependencies.
- No deployment, production/live Google Sheets mutation, account/role changes, destructive tests, or merge to `main`.
- User reserves browser acceptance, actual Apps Script runtime verification and live Google Sheets/identity checks for the final stage. Do not request or perform interim acceptance.
- Preserve Project → Module → Activity → Task as the approved user-facing hierarchy.
- Preserve IDs, sheet headers/schema, existing records, API contracts, permissions, audit history, approved weighting semantics and existing Task workflows.
- WP-UX01 through WP-UX06 remain Done for source-level scope and closed/frozen. Do not reopen them or create WP-UX07. Strictly necessary WBS behavior UI changes belong only to WBS-LEAF-04.

## Workstream objective

An Activity with zero active Tasks is an executable leaf and owns its progress. When one or more active Tasks exist, Task progress is the source of truth and Activity progress/status are calculated/read-only.

Internal source mapping:
- Project = `Projects`
- Module = `Main_WBS`
- Activity = `Sub_WBS`
- Task = `Activities_Schedule` records keyed by `Activity_ID`
- Activity-scope Progress Log = `Progress_Updates` with `Sub_WBS_ID` and no `Activity_ID`
- Task-scope Progress Log = `Progress_Updates` with `Activity_ID`

The existing direct Module→Task compatibility path (blank `Sub_WBS_ID`) is retained. Invalid nonblank parent references are orphan exceptions, not direct Tasks.

## Current work-package status

| ID | Work package | Status |
|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | **Done — contract baseline** |
| WBS-LEAF-03 | Backend persistence and roll-up | **Done — source-level implementation and consumer audit** |
| WBS-LEAF-04 | Targeted UX/UI adjustment | **Done — source-level targeted alignment** |
| WBS-LEAF-05 | Regression and reconciliation | **Done — 93/93 deterministic tests passed; source-level scope closed** |
| WBS-LEAF-06 | Documentation and closure | **Done — handoff and final-stage acceptance checklist prepared** |

### Completed design documents

- `WBS_LEAF_SOURCE_AUDIT.md`: source map, ten direct Project roll-up mutation call sites, API/permission and UI traces, report/export consumer audit, and gap matrix.
- `WBS_LEAF_EXECUTION_CONTRACT.md`: binding rules for execution modes, direct Module Task compatibility, progress ownership, log approval/application/idempotency, first/last Task transitions, archive/reparent/delete, weighting/status, recalculation, authorization, audit and targeted UI/API requirements.

### Binding contract highlights

1. Leaf Activity = active Activity with zero non-archived Tasks. Activity owns progress and may be directly updated by authorized schedule editors.
2. Task-bearing Activity = one or more non-archived Tasks. Task progress owns Activity roll-up; Activity progress/status are read-only.
3. Archived Tasks do not make an Activity Task-bearing; Cancelled but non-archived Tasks remain active and retain their frozen weighted contribution.
4. Preserve direct Module→Task records; invalid nonblank parent references are not treated as direct Tasks.
5. First Task addition records the previous leaf snapshot in audit history and does not copy it into the new Task. Last Task archive/removal retains the last Task-derived Activity values as the new leaf starting point.
6. Activity-only Progress Logs apply only after approval and only if the Activity remains a leaf. Same-log application is idempotent; stale snapshots cannot overwrite newer applied progress.
7. Parent archive is blocked while active children remain. Reparenting must preserve valid parent references, IDs and history.
8. Retain existing weighting methods/fallbacks and current Cancelled/Closed semantics. Empty Modules/Projects resolve to 0%, not stale values or false completion.
9. Recalculate after all progress/tree mutations under a server-side mutation guard. Preserve existing authorization ceilings, project scope and audit history.
10. No new database headers/columns are required by the contract baseline. Current `Sub_WBS` Activity records have no quantity fields; leaf Activity progress is percentage-based and Activity-log quantity remains evidence only. Task quantity behavior remains unchanged.

## Next action — WBS-LEAF-04 targeted alignment

The backend execution-mode contract is implemented and source-audited. Continue only with targeted UI/API alignment against `WBS_LEAF_EXECUTION_CONTRACT.md`:

- Show direct Activity progress controls only for leaf Activities; show Task-derived progress/status read-only when active Tasks exist.
- Allow Activity-leaf Progress Log selection with Task blank; retain Task selection for Task-bearing Activities and direct Module→Task compatibility.
- Align Gantt progress display/quick edit with the selected execution level; preserve Task quick-edit behavior.
- Add current Project WBS planned/actual progress to the Project Progress print/export overview while retaining Progress Log rows as historical evidence (implemented in this continuation).
- Refresh/reconcile the Progress Log list after review/application errors that may occur after approval has persisted; do not imply rollback.
- Preserve server-side project scope, role ceilings, ownership, audit behavior, existing IDs, API contracts and Task workflows.

Before each source edit, inspect the exact current function and its callers. Keep changes small and coherent. WBS-LEAF-04 now permits only the targeted UI/API behavior listed above; do not reopen WP-UX01–WP-UX06 or add unrelated cosmetic work.

## Testing and completion behavior

- Use the existing zero-cost, dependency-free Node built-in test harness in tests/wbs_leaf_regression.test.js and GitHub Actions workflow wbs-leaf-regression.yml. Keep tests offline and free of secrets/live Sheets.
- Do not require secrets, live Sheets, browser, Apps Script runtime, paid services or destructive data for automated regression checks.
- Record exact checks and results; do not call static checks runtime tests.
- Do not claim atomic transaction guarantees that Apps Script/Sheets do not provide.
- Update `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md` and this prompt as appropriate.
- Verify commit, branch, HEAD date and comparison with `main` after changes.
- At session end, leave one concrete next action and a resumable handoff.

Browser acceptance, keyboard/mobile acceptance, actual Apps Script runtime and live Google Sheets/identity verification remain **Not Tested** until the user's final stage.

---

## Latest continuation checkpoint — WBS-LEAF-03 (2026-12-18)

- Verified branch: `pms-modernization/workspace-actions-and-compact-forms`; `main` and this branch are the only available branches.
- Source commits: `0cea0531983fc628c762267c3fb0810dcebb566b` and `f19c57e62b2bac584f44fde2afa07c91d1f5745e`.
- `Database.gs` now classifies active Tasks against active Module/Activity parents. Blank `Sub_WBS_ID` remains the only direct Module Task path. Invalid, archived, missing or cross-Module Activity references are surfaced in roll-up diagnostics and excluded from normal roll-up.
- Activity values remain authoritative when no valid active Tasks exist. Empty Modules resolve to 0% planned/actual in manual and standard weighting paths; explicit On Hold/Cancelled/Closed statuses are preserved, otherwise Not Started. Projects with no active Modules resolve to 0% planned/actual.
- Existing weighting methods, manual allocation validation, Task quantity calculations, IDs and sheet headers are unchanged. No application UI or database schema changes were made.
- Static checks passed for the targeted routing/empty-parent conditions and balanced source delimiters. No runtime, browser, Apps Script or live Sheets tests were run.
- WBS-LEAF-01 through WBS-LEAF-06 are complete at their documented/source-level scope. Do not reopen unless a confirmed critical/high-severity structural defect is found. WP-UX01 through WP-UX06 remain closed/frozen.

**Next action:** implement the authoritative Activity execution-mode helper, then integrate it into guarded Task create/archive/restore and preserve first/last-Task progress snapshots. Next implement Activity-leaf progress update and Activity-only Progress Log review/application, idempotency and out-of-order protection. Continue source-only and zero-cost; do not start UI.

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


## Latest WBS-LEAF-03 checkpoint — 2026-12-18

Current branch: `pms-modernization/workspace-actions-and-compact-forms`. Starting HEAD for this increment: `9921618a657ace829d551fd6d2aabf652cf3868b`.

Commits:
- `662fd78b63613454a114b076448fa0a8e558b7c0` — serialize `apiSaveMainWbs` with `withWbsExecutionMutationLock_`; implementation preserved in `apiSaveMainWbsLocked_`.
- `f3a8cdcc1c89c2f9d262970c4baace8f9f84b32c` — serialize `apiRecalculateWeightedProgress` so optional Progress_Method update, roll-up and audit share the WBS mutation guard.

Both public API signatures, response shapes, audit actions, field payloads and UI callers remain unchanged. No per-Module roll-up was added: the UI saves one Module at a time, while manual weighting requires all active Module siblings to total 100%, so recalculating after each save would break staged redistribution.

Static checks: complete `Code.gs` and `Database.gs` parsed with `new Function(source)`; targeted source assertions passed. No Apps Script runtime, live Sheets, browser, concurrency or identity test.

**Next action:** inspect and reconcile the Project Register's `apiUpdateProject` path, which can write `Progress_Method` directly without the shared lock or roll-up. Then finish the remaining schedule/progress mutation audit and deterministic source-level regression coverage. Keep WBS-LEAF-04 blocked until WBS-LEAF-03 is closed. Preserve the manual-weight staging constraint and do not auto-normalize.


## Latest WBS-LEAF-03 checkpoint — Project weighting-method path (2026-12-18)

Current branch: `pms-modernization/workspace-actions-and-compact-forms`. Starting HEAD: `01e5e683f3a15b71e7bce1a6c303d357ddb62a75`.

Commits:
- `56ffee2100110274034d444710441ebc0d7dda3e`: serialize `apiUpdateProject`; if `Progress_Method` actually changes, recalculate the Project under the same lock. On roll-up failure, restore the previous method and audit `ROLLBACK_PROGRESS_METHOD_CHANGE`.
- `3dfc2da7bb50da0df85af3f519e208db3a4691c8`: apply the same prior-method restoration to `apiRecalculateWeightedProgress` when a method-change roll-up fails.

`Code.gs` syntax and targeted static assertions passed. No Apps Script runtime, browser, concurrency or live Sheet test. Compensation is not a transaction; other Project Register fields may have persisted if the method-change roll-up fails.

**Next action:** finish inventory of all schedule/progress mutation endpoints, verify lock and recalculation requirements for each writer, then add dependency-free deterministic source-level regression coverage. Do not start WBS-LEAF-04 until WBS-LEAF-03 closure evidence is complete.


## Latest WBS-LEAF-03 checkpoint — mutation inventory (2026-12-18)

Commits:
- `2933b2c1fb4062746666a767fb038fc50377e8f8` — shared lock around baseline snapshot capture.
- `5425110e04e7012eaefd8ed2e4b2cbce1d8078d6` — Project Register `Progress_Method` change requires both `Projects.edit` and `WBS_Schedule.edit`; WBS authorization context is used for recalculation audit; prior method is restored on failure.

Reviewed mutation endpoints: Activity/Task save, leaf Activity progress, archive/restore/delete, Module save, Gantt quick update, Progress Log submit/review, weighted recalculation and baseline capture all use the shared lock. The fixed-depth compatibility endpoint is read-only/no-op. No repository-local tests/package manifest were found.

**Next action:** add repeatable, dependency-free deterministic source-level regression checks for execution-mode transitions, weighting, Progress Log application/idempotency/staleness, authorization and lock coverage. Then finish WBS-LEAF-03 source audit; WBS-LEAF-04 remains blocked.


## Latest WBS-LEAF-05 checkpoint — regression artifact (2026-12-18)

Added `tests/wbs_leaf_regression.test.js`, dependency-free using Node built-ins. Run command: `node --test tests/wbs_leaf_regression.test.js`.

Covers source syntax, Activity execution mode and target validation, status semantics, shared lock coverage, Project Register method-change authorization/rollback, dedicated recalculation rollback, manual WBS weight validation, Progress Log approval/skip/idempotency/staleness/leaf-mode safeguards, and orphan Tasks.

Artifact parses; isolated leaf/task-bearing/status helper checks and 22 source assertions passed. Full Node test runner remains **Not Run** because the container could not resolve GitHub to retrieve the checkout. Do not claim it passed. Test commits: `dd664b7ad82e8dbe8316ad8d332c8d135dadde85`, `ea536d0c3733595167c9586bdbf62e82d921c5b9`, `d7bdcdba9ac4238256347111b4114a524bdaf40b`, `62454900262e26d885dd4ba4b8867472c2945b88`.

**Next action:** review and extend the test artifact against the final source, then execute `node --test tests/wbs_leaf_regression.test.js` from an available repository checkout. Keep WBS-LEAF-03 and WBS-LEAF-05 open until actual test-runner output is recorded. Do not start WBS-LEAF-04 yet.


## Latest GitHub-native continuation — 2026-12-18

Continue only on `pms-modernization/workspace-actions-and-compact-forms` in `vryburanfh-prog/PMS-VRY`. Before the next step, reread `DEVELOPMENT_STATUS.md`, `UX_UI_MODERNIZATION.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WBS_LEAF_SOURCE_AUDIT.md`, and `WBS_LEAF_EXECUTION_CONTRACT.md`; verify branch listing pagination, exact HEAD/date, and compare to `main`; inspect relevant current source. Never create another branch, merge, deploy, mutate live Sheets, change identity/roles, or use paid services.

Recent commits: `2d6d4d91eeeb24e6e1d917fb9781d19185770c50` adds Progress Log evidence-only/team-member immutability source coverage; `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8` adds the free, dependency-free GitHub Actions runner (`.github/workflows/wbs-leaf-regression.yml`, Node 20, `node --test tests/wbs_leaf_regression.test.js`). Run `50311978906` was queued. **First action: fetch its current status, jobs, step summaries and logs; record the actual result.**

Then continue the source audit and regression suite: first/last active Task mode transitions and snapshot preservation; archive/restore parent-child guards; same-Project Activity reparent and compensation/audit; manual and automatic weight roll-up; baseline lock; Progress Log stale/duplicate/failure paths. Keep WBS-LEAF-03 and WBS-LEAF-05 In Progress until verified. Do not start WBS-LEAF-04 UI until backend source audit and regression coverage are complete. Browser, Apps Script runtime, live Sheets and identity/role acceptance remain reserved for the user's final stage.


## 2026-12-18 — GitHub Actions result

Workflow run `50311978906` is now **successful**: 12 passed, 0 failed, 0 skipped. Node 20 test duration was 74.47 ms; logs and checkout SHA `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8` were inspected. Continue broadening tests and source audit; do not treat this as Apps Script/runtime/live Sheets acceptance.


Latest test checkpoint: commit `0a1311495b61d21c79858bf17d36082f0b010033`; GitHub Actions run `50312778982` passed **16/16** (0 failed, 0 skipped), Node 20 test duration 54.06 ms. New checks cover last Task archive/restore transition, Activity reparent child synchronization/compensation, actual roll-up execution for Task-bearing→leaf snapshot retention under automatic and manual weighting, and single Module-save staged manual-weight behavior. Reparent compensation is source-asserted, not fault-injected.

Important open contract: `apiSaveMainWbs` is shared-lock guarded but does not recalculate after each individual Module save. Manual sibling-weight changes are staged through a single-record editor; intermediate totals can be invalid and the engine rejects them. Do not add per-save recalculation or normalization. A batch reallocation workflow would need an explicit future design decision. Keep WBS-LEAF-03/05 In Progress and WBS-LEAF-04 blocked; continue audit of remaining schedule/progress mutation endpoints.


Latest progress-audit increment: `6b38fa1a9435298b0a9a7c5395ecfc1f2254c7af` adds `PROGRESS_LOG_APPLICATION_FAILED` audit in `apiReviewProgressLogLocked_` when an approved Log's schedule application throws, preserving/rethrowing the original error. Regression commit `7a3e1d085ac7fb87942d2da78757d21d412938dd`. GitHub Actions run `50313284976` passed **17/17**, 0 failed, 0 skipped (Node 20; 93.04 ms); TAP output inspected.

Continue full schedule/progress writer and authorization audit, focusing on partial persistence/roll-up failure recovery and API permission boundaries. Revisit the single Module save/manual sibling-weight staging constraint without automatic normalization. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked. Re-read all seven required docs, verify branch listing pagination and main comparison before the next increment.


Latest WBS increment: Project archive/restore now uses the shared WBS lock; archive is rejected until all child Modules, Activities and Tasks are archived, without cascading. Restore remains available. Source `20cc9ea566875c2a0e0ac1593cfa4d85703a077e`, regression `9a4c875f5fb6436bac06fec2551d62a9df59172b`, source comment `56b07c0033277ee0c8d5b61978e83f0786362e21`. GitHub Actions run `50314128988` passed **18/18**, 0 failed, 0 skipped (Node 20; 74.25 ms); logs inspected.

Next audit `apiSaveActivityLocked_`: Task persistence precedes predecessor Dependency synchronization. Determine partial-write failure behavior and add isolated regression/audit coverage. Preserve the approved branch, zero-cost tools, no merge/deploy/live Sheets. Re-read all seven tracking/contract files and verify branch pagination/HEAD/main comparison before the next increment.


## Latest WBS-LEAF-03 increment — Task save partial-failure audit (2026-12-18)

- Source: `26610289eb169754a6f4230a86c7a2da092d3c78`; tests: `778a665b035305a73a9d4ac85f323ac1fe00ab48`.
- `apiSaveActivityLocked_` persists the Task, then syncs predecessor dependencies, then recalculates Project roll-up. These are not transactional Sheets operations.
- Added `auditActivitySavePartialFailure_` and stage flags; failures record `ACTIVITY_SAVE_PARTIAL_FAILURE` in existing Audit_Logs and rethrow the original error. Audit failure is best-effort and does not mask the original.
- GitHub Actions run `50314732332`: success; checkout SHA `778a665b035305a73a9d4ac85f323ac1fe00ab48`; 20 passed, 0 failed, 0 skipped (Node 20.20.2).
- This adds observability only, not rollback. Partial records can remain; do not claim transactionality.

**Next action:** inspect exact dependency schema and every dependency writer/reader; design/test safe compensation or explicitly document manual reconciliation. Then audit Gantt quick-update and baseline restore partial-failure behavior. Re-read all seven required files, verify branch pagination/HEAD/date/main comparison, and inspect source before each change. Keep WP-UX01–WP-UX06 frozen; WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked. No merge/deploy/live Sheets/paid services.

### CI confirmation — 2026-12-18

The second push-triggered run `50314768666` for test commit `778a665b035305a73a9d4ac85f323ac1fe00ab48` has completed successfully. Its job log confirms **20 passed, 0 failed, 0 skipped** (Node 20; 62.23 ms). This supersedes the earlier pending status for that run; no additional source change was made.

## 2026-12-18 — Dependency model and Gantt quick-update failure audit

- Re-read the dependency schema and traced all repository-local writers/readers. `Schedule_Dependencies` stores `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, and `Remarks`; legacy Activity predecessor fields are retained for compatibility. Runtime Task save is the only Code.gs dependency mutation path found; Database.gs has the idempotent legacy-field migration writer. Readers include WBS/Gantt retrieval, cycle detection, Task deletion protection, baseline capture and roll-up dependency filtering. Removed links are soft-deactivated, not deleted; existing matching links are reactivated/updated, preserving dependency IDs/history. No schema change or destructive cleanup was introduced.
- Confirmed Task-save failure audit from prior increment is necessary because a dependency update can fail after the Task row has persisted. No safe automatic compensation was introduced: restoring multiple dependency rows after an uncertain Sheets write could itself fail and could overwrite a concurrent/historical change. Existing stage audit plus manual reconciliation remains the safer documented boundary.
- Audited `apiQuickUpdateGanttActivityLocked_`: it updates the Task row then recalculates Project roll-up. A roll-up failure previously propagated without a Gantt-level partial-write audit. Added `GANTT_UPDATE_PARTIAL_FAILURE` with Task/Project IDs, persistence stage, attempted-update payload, task-write and roll-up flags, and original error. The handler rethrows the original error if audit writing fails and only returns success from inside the guarded try after roll-up and normal success audit complete. This is audit/reconciliation visibility, not rollback.
- Source commits: `9bffc445c000f4b53dea0f16d2ed7b9b0df7fc8a` (initial Gantt failure audit) and `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (scope/return correction). Regression commit: `6cc698ca30355c99fd8bc3ffadaca326312531d1`.
- GitHub Actions run `50315425503` passed on source commit `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (20 tests; full run inspected). Run `50315459498` passed on test commit `6cc698ca30355c99fd8bc3ffadaca326312531d1`: **21 passed, 0 failed, 0 skipped**, Node 20; 80.68 ms. Job logs inspected.
- Remaining: inspect baseline capture partial insert/audit failure and the full remaining public mutation inventory. Keep manual-weight staged Module save limitation explicit. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. No merge/deployment/live Sheets mutation/paid service/runtime verification.

## Latest continuation — baseline and schedule mutation failure audit (2026-12-18)

Current checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, tested commit 89dbf52259efab3abaa02623ffae130229cba4ec. GitHub Actions run 50316898729 passed 27/27 (Node 20).

Completed this increment:
- Baseline capture now records BASELINE_CREATE_PARTIAL_FAILURE if baseline insertion or the normal creation audit fails; inspect baseline ID/revision before retrying.
- Module save now records MAIN_WBS_SAVE_PARTIAL_FAILURE if persistence/audit fails; do not add per-save roll-up or auto-normalization to the staged manual-weight editor.
- Leaf Activity and Activity(Sub-WBS) roll-up failure handlers preserve the original roll-up error even if the secondary audit write fails.
- Baseline capture and WBS mutation paths remain under the shared lock; no baseline restore endpoint exists.

Next bounded source action:
1. Audit Activity reparent child-Task batch update followed by per-Task audit writes; ensure audit failure cannot leave Task Module references changed while the Activity remains on its old Module.
2. Complete Sub-WBS create/update/reparent partial-persistence audit, including compensation failure and original-error preservation.
3. Inspect apiRecalculateWeightedProgressLocked_ rollback/audit failure paths so rollback failure cannot mask the initial roll-up error and uncertain state is auditable.
4. Review WBS archive/delete roll-up exception paths for best-effort failure audit and original-error preservation.
5. Add dependency-free tests, run the existing GitHub Actions workflow, inspect the exact checkout SHA and full TAP summary.
6. Update the same tracking files and source audit. Keep WBS-LEAF-03/05 In Progress until the backend audit and regression DoD is complete; WBS-LEAF-04 remains blocked.

Before proceeding, re-read all seven required records, verify branch pagination/HEAD/date/main comparison, and inspect current source. Do not create branches, merge, deploy, mutate live Sheets, change identities/roles, add paid services, or reopen WP-UX01–WP-UX06. Browser acceptance, Apps Script runtime, live Sheets and identity checks remain reserved for the user's final stage.

## Latest checkpoint — Activity reparent compensation (2026-12-18)

Current branch: pms-modernization/workspace-actions-and-compact-forms
Source commit: 2c6b86c0f0bfc359ef3fbf2c8ea519bef8853c55
Tested commit: 7c0bb70925b09633c1e9d155e012478afed24bf0
Actions run 50318144486: 32/32 passed, 0 failed, 0 skipped, Node 20.

Implementation:
- apiSaveSubWbsLocked_ now guards Task-reference batch writes and per-Task audit writes during Activity reparent.
- Best-effort compensation restores child Task Main_WBS_ID to the old Module and verifies changed-row count.
- Uncertain Activity update failure rereads persisted Activity parent. Compensate only if still old; do not speculate if unreadable.
- Added ACTIVITY_REPARENT_PARTIAL_FAILURE and ACTIVITY_REPARENT_COMPENSATION_FAILED audit helpers; original errors remain primary.

Next bounded tasks:
1. Audit Sub-WBS create/update insert/update followed by audit failure; add stage-aware best-effort audit while preserving original errors.
2. Audit apiRecalculateWeightedProgressLocked_ rollback update and rollback-audit failures; do not mask original roll-up failure.
3. Review WBS archive/delete roll-up and audit failure handling; preserve original errors and reconciliation visibility.
4. Add regression tests and run existing free Actions workflow; inspect exact checkout SHA and TAP summary.
5. Update the same tracking documents and verify branch/HEAD/date/main comparison/branch pagination.

No merge, deployment, live Sheets mutation, identity changes, paid services, new branch, or WP-UX01–WP-UX06 reopening. User's final browser acceptance, Apps Script runtime and live Sheets/identity verification remain pending.

## Latest checkpoint — WBS reparent, weighted rollback, archive/delete failure audit (2026-12-18)

Branch: pms-modernization/workspace-actions-and-compact-forms
Latest tested commit: 05e40f555604be76858b953d7228a3af6064e142
Actions run 50318628455: **38/38 passed**, 0 failed, 0 skipped, Node 20.

Completed:
1. Activity reparent child Task batch/audit failure compensation and uncertain Activity parent reread.
2. Weighted Progress_Method rollback and rollback-audit failure preservation; PROGRESS_METHOD_CHANGE_ROLLBACK_FAILED.
3. WBS archive/restore/delete staged partial-failure auditing; preserve original roll-up errors if secondary audit writes fail.

Next bounded source audit:
- Sub-WBS create/update insert/update followed by audit failure.
- Initial Progress_Method update uncertain-write behavior.
- Successful weighted recalculation followed by final audit failure.
- Project archive/restore partial persistence and roll-up failure.
Add deterministic tests, run existing Actions workflow, inspect exact checkout SHA and TAP summary. Update the same five tracking records and source audit.

Before work, re-read all seven records and verify branch pagination, HEAD/date, main comparison. Keep branch pms-modernization/workspace-actions-and-compact-forms only. No merge, deploy, live Sheets mutation, identity/role changes, paid services, or WP-UX reopening. Browser/Apps Script runtime/live Sheets acceptance remains for the user's final stage.


## Latest checkpoint — Activity create/update partial-failure audit (2026-12-18)

Source `2949b3115acc097dbfff5c9ef20cddde53cdbd95`; regression `3b1f892f821ed991e34262fb94430bfdaf9f68fc`; Actions run `50319766019` passed **40/40**, 0 failed, 0 skipped, Node 20, exact checkout SHA confirmed.

The non-reparent Activity create/update path now records `SUB_WBS_SAVE_PARTIAL_FAILURE` with operation, IDs, stage flags, attempted record and original error. The best-effort audit cannot mask the original exception. This is not rollback or transactionality; inspect Activity ID/row before retrying uncertain writes. Reparent path, roll-up, API contracts and schema are unchanged.

**Next bounded work:** inspect initial Project `Progress_Method` write uncertainty (including an update that throws after a possible persistence); reread and audit persisted state without speculative rollback. Then cover successful weighted roll-up followed by final audit failure, followed by Project archive/restore partial persistence. Re-read all seven required documents, verify branch pagination/HEAD/date/main comparison, and inspect exact source before editing. Keep one branch and zero-cost; no merge/deployment/live Sheets/identity changes/paid services. UX packages remain frozen; WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked. User's browser/Apps Script runtime/live Sheets/identity checks remain final-stage Not Tested items.


## Latest checkpoint — Project method/recalculation/archive failure audit (2026-12-18)

Source commits `7330e17a72985fa197ef2fd615dd997918152cd0`, `fee9320acedb239e19db54b129b4c138fec58e8f`, `26eb29eaee2faa4439f6af4a902bde0b98e7d7eb`; regression commit `dd29a476e792e8e46810f0a8331e82099facefdc`; Actions run `50321044293` passed **46/46**, 0 failed, 0 skipped, Node 20, exact checkout SHA confirmed.

- Initial Progress_Method update exception: reread Project row; audit requested/previous/other/unknown persisted state via `PROGRESS_METHOD_CHANGE_WRITE_FAILED`; no roll-up, no speculative rollback, preserve original error.
- Successful roll-up plus final primary audit failure: best-effort `WEIGHTED_RECALCULATION_AUDIT_FAILED`; no success return; preserve original audit exception.
- Project archive/restore update uncertainty and primary audit failure: `PROJECT_ARCHIVE_PARTIAL_FAILURE` records stage and requested/persisted state.

These are best-effort audit breadcrumbs, not transactions or guaranteed rollback. Unreadable persisted state remains unknown and requires reconciliation before retry. No schema/API/ID/business-rule change.

**Next:** re-read all seven records, verify branch pagination/HEAD/date/main comparison, then inspect the complete Project and Progress mutation inventory for remaining uncovered partial-persistence/audit gaps. Keep the approved branch only, zero-cost and deterministic. WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. Browser/Apps Script runtime/live Sheets/identity acceptance remains reserved for the user's final stage. No merge/deployment/live mutation/paid services.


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

**Next concrete action:** continue WBS-LEAF-05 by checking the remaining Progress Log application and cross-module reconciliation scenarios against the execution contract, then close WBS-LEAF-06 documentation only after source-level evidence is complete. Keep all work on the approved branch.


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

**Next bounded action:** continue WBS-LEAF-05 by reconciling the remaining archive/restore/reparent and weighted/status scenarios against the contract, then inspect the remaining Project/Portfolio/report consumers for stale Activity leaf values. Do not close WBS-LEAF-05 until that matrix is covered and the final test run passes. Keep all work on the single approved branch.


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

# CURRENT AUTHORITATIVE CONTINUATION — Structural Integrity & Project Controls Standardization Programme

Continue PMS-VRY in repository https://github.com/vryburanfh-prog/PMS-VRY.

**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`. This is the existing UX/UI modernization branch. Do not create or switch to another development branch. Do not merge into or modify `main`.

## User-approved scope decisions

- **Strict structural hardening only. No feature additions.**
- **Google Sheets: complete audit first.** Schema/header/column changes are prohibited unless WP-SI02 supplies field-level evidence, impact and migration/rollback plan and the user gives separate explicit approval.
- Maintain zero-cost tooling and dependencies. No paid services, hosting, subscriptions, billing changes or infrastructure.
- No deployment, production/live Sheets mutation, account/role changes, destructive tests or production-data rollback.
- User reserves browser acceptance, actual Apps Script runtime verification, live Google Sheets integration, identity/role checks and end-to-end acceptance for the final stage. Keep these Not Tested/Pending until the user performs them.

## Mandatory preflight before every continuation/development step

1. Read the complete current `DEVELOPMENT_STATUS.md`.
2. Read the complete current `UX_UI_MODERNIZATION.md`.
3. Read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md`, and relevant WBS source/contract documents.
4. Verify the actual branch, latest HEAD SHA and commit date, complete available branch list (paginate until no cursor), and comparison with `main`. Do not rely on SHAs or branch counts in historical notes.
5. Inspect all current relevant source files and their callers/readers/writers before making any change.
6. Reconcile with the latest authoritative checkpoint in `DEVELOPMENT_STATUS.md` and the final handoff section. Historical notes are evidence, not current instructions.

Repeat the mandatory document reread and branch/HEAD check before the next substantive development increment. Update all tracking/handoff documents after each substantive session.

## Programme objective

Create one reliable structural contract across WBS, scheduling, Gantt, progress calculations, Progress Logs, reporting, UI/UX and the Google Sheets schema. Remove neither fields nor records merely because they appear excessive. Determine each field's purpose and usage from evidence; identify gaps, duplication, stale parallel logic and ambiguous ownership. Make only the smallest justified corrections within strict structural-hardening scope.

Preserve:
- Project → Module → Activity → Task and existing direct Module→Task compatibility.
- Activity with zero active Tasks is the executable progress-owning leaf; with active Tasks, its progress is Task-derived.
- Existing IDs, records, headers, history, API contracts, role ceilings, project scope, audit behavior, weighting methods, fallbacks, status semantics and user workflows.
- Manually Approved WBS Weights without auto-normalization; existing Duration-Based and Quantity-Based behavior unless a proven inconsistency requires a separately approved correction.
- Progress Logs as evidence/history; review/approval distinct from application; repeated application controlled/idempotent.
- Gantt as a representation of authoritative schedule records, not a second calculation engine.

Do not add new features, dashboards, reports, modules, hierarchy levels, columns or fields. Do not regenerate Activity IDs. Do not silently change calculation rules, statuses or permission ceilings. Do not claim transaction guarantees that Apps Script/Sheets do not provide.

## Fixed work packages — execute sequentially

| ID | Work package | Current status |
|---|---|---|
| WP-SI01 | System Architecture & Source-of-Truth Audit | **Next — Not Started** |
| WP-SI02 | WBS & Database Structural Integrity | Not Started |
| WP-SI03 | Scheduling & Gantt Standardization | Not Started |
| WP-SI04 | Progress Measurement & Calculation Governance | Not Started |
| WP-SI05 | Progress Logs, Reporting & Performance Reconciliation | Not Started |
| WP-SI06 | UI/UX, Database & System-Wide Conformance | Not Started |

These six packages are fixed. Do not add WP-SI07, split work merely to extend the programme, or reopen WP-UX01 through WP-UX06. The WBS-LEAF-01 through WBS-LEAF-06 source-level workstream is closed; do not reopen it unless WP-SI01 identifies a confirmed critical/high-severity structural defect that must be dispositioned within the approved scope.

### WP-SI01 — immediate next action

Perform a source-only, end-to-end system-of-record audit:
- Map physical sheets/tabs, configuration, headers, field builders, schema checks/migrations and compatibility code.
- Map every authoritative record owner and all API/function readers and writers.
- Trace WBS parent-child relationships, IDs, active/archive/restore/reparent/delete paths and direct Module→Task compatibility.
- Trace planned/actual progress, weighting, duration/quantity/manual methods, fallbacks, rounding, status and roll-up callers.
- Trace schedule dates, durations, dependencies, Gantt rows/edits and baseline/forecast/actual meanings.
- Trace Progress Log submission, approval, rejection, application, audit history and idempotency.
- Trace Project Overview, portfolio, dashboard, reports, exports and UI field consumers.
- Reconcile conflicting documentation/status entries; preserve historical notes and mark one current authoritative status.
- Produce source-of-truth matrix, reader/writer matrix, calculation/data-flow map, mutation-path map, confirmed defect register and uncertain-item register.

Do not edit application source or schema during the initial audit. If a source defect is confirmed, document its smallest safe correction and affected contracts; do not implement until the evidence and change boundary are recorded.

## Field classification required in WP-SI02

Classify every in-scope header/field as one of:
- Essential
- Operational
- Derived
- Historical
- Compatibility
- Redundant
- Unused
- Uncertain

For each record the type, requiredness, blank/default behavior, authoritative owner, writers, readers, validation, calculation role, API/UI/report consumers and history/compatibility risk. Unused is not a deletion instruction; uncertain means retain and investigate. Do not inspect or mutate live production rows.

## Evidence, testing and change control

For each package: baseline → evidence → findings → target contract → minimal approved correction (if any) → zero-cost tests → regression results → limitations → updated documents. Distinguish static source checks, unit/regression checks, browser tests, Apps Script runtime tests and live Sheets tests. Never describe one as another.

For a schema candidate, stop and submit the complete evidence/impact/migration/rollback proposal for user approval. No explicit approval means no schema change.

At session end update `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md` and this prompt with actual branch/HEAD, work package status, files changed, commit, tests/results, limitations, risks and one concrete next action.

## Prior acceptance boundary

WP-UX01–WP-UX06 remain complete at source-level scope and frozen. WBS-LEAF-01–06 remain complete at source-level scope. The recorded final WBS-LEAF regression result is 93 passed / 0 failed / 0 skipped (Actions run 50425550417, checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb`). These results do not establish operational acceptance.

Browser rendering, keyboard/assistive technology, responsive/mobile device, actual Apps Script runtime, live Google Sheets, Google identity/roles/project assignments and end-to-end acceptance remain **Not Tested / Pending User Acceptance**. Do not request interim acceptance; the user reserved these checks for the final stage.

**Start with WP-SI01 only. Do not change the approved plan or scope.**


### User-requested WP-SI01 audit focus — database generator and PMO Tools transfer

Inspect the existing PMO Tools Database Import/Export implementation before proposing a dedicated `.gs` schema manifest/generator. Confirmed interim findings: `DB_CONFIG.TABS` defines 25 tab names but not canonical headers/field metadata; current blank-template export copies headers from existing physical tabs; import validates exact headers only for matching tabs, skips missing tabs, then backs up and replaces matched-tab data without explicit multi-tab rollback; full export is a Drive copy; Start Fresh is a separate destructive reset. See the current WP-SI01 interim evidence in `DEVELOPMENT_STATUS.md` and `SESSION_HANDOFF.md`.

Continue source-only. Do not create `DatabaseSchema.gs`, change the template/import APIs, modify headers, run import/export/Start Fresh, or mutate a live sheet during this audit. Evaluate a code-defined ordered schema manifest as the future source of truth only after all 25 tabs, fields, writers/readers, compatibility and row-integrity rules are mapped. Reuse the existing PMO Tools entry rather than adding a parallel UI. Any eventual schema/migration change still requires a complete proposal and separate explicit approval.


## WP-SI01 latest correction and implementation checkpoint

The current approved branch already maps logical WBS constants to physical tabs: `MAIN_WBS = Module`, `SUB_WBS = Activity`, `ACTIVITIES = Task`. Do not repeat the stale mismatch claim. The uploaded 29-tab sample contains all 25 configured tabs plus four currently unconfigured tabs: `Escalations`, `Client_Presentations`, `Roles`, and `Import_Export_History`.

Initial implementation commits:
- `9366819abb5cad4083f9cb2bb6f0561784792ba2`: add `DatabaseSchema.gs` provisional ordered-header manifest and read-only validator.
- `905a21123a2f1fd3abbc38191feb1ecb0d75d0d6`: change `apiCreateDatabaseTemplateCopy()` to generate a blank spreadsheet from the manifest.

The manifest covers 25 configured tabs and is header-only/provisional. It does not establish types, requiredness, defaults, formulas or business semantics. No live sheet was changed and no Apps Script runtime/template/import/export test was performed.

Next session: inspect the new file and API integration; add automated tests for schema report behavior; complete the 25-tab source consumer/reader/writer/API/header audit; investigate the four extra workbook tabs. Keep import and Start Fresh unchanged. Do not silently reconcile a live database or promote unverified fields into a final canonical contract.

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


## Repository checkpoint — 2026-12-19 (field-contract audit)

- Active branch remains `pms-modernization/workspace-actions-and-compact-forms`; no other development branch exists. Remote branch listing returned `main` and the approved branch only (pagination complete; second page empty).
- Before this tracking update, branch HEAD was `97c6b3434fb04b8f135bd787dffa022f85d69c62`, compared with `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`: 771 ahead / 0 behind.
- Database Schema Regression run #23 (`50433255326`, tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`) completed successfully: 8 passed / 0 failed.
- WBS Leaf Regression run #107 (`50433074937`) remains failed at its test step; prior recorded result is 92 passed / 1 failed.
- WP-SI01 remains In Progress. No app source or schema fields were changed in this field-contract audit step; no live Sheet operation, template generation, deployment, merge, or destructive operation was performed.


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


## Authoritative Structural Integrity continuation — 2026-12-19

Continue **Milestone: Structural Integrity & Project Controls**, not the historical UX/WBS workstream prompts earlier in this file. The six approved packages remain fixed; WP-SI01 is In Progress and WP-SI02–WP-SI06 are Not Started.

Before continuing, reread DEVELOPMENT_STATUS.md, UX_UI_MODERNIZATION.md, ROADMAP.md, SESSION_HANDOFF.md, this prompt, STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md, WP-SI01_DATABASE_SCHEMA_AUDIT.md and WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md. Reverify the single approved branch and current HEAD/main comparison with full branch pagination.

Use only `pms-modernization/workspace-actions-and-compact-forms`; no parallel branch, merge, main change, deployment, paid tool, live Sheet mutation, import/reset, or destructive test. Keep browser acceptance, Apps Script runtime, live Sheets and identity/role checks pending for the user's final stage.

Latest source-level audit additions:
- Weekly Reports UI payload/read names `Ongoing_Tasks` and `Pending_Tasks` conflict with API/persisted `Ongoing_Activities` and `Pending_Activities`; raw read/list/edit/print paths do not normalize these fields. Management support is retained through `Management_Attention_Required` for Project Overview, but the Weekly Reports UI still reads the noncanonical `Management_Support_Needed`.
- Phase 10 Procurement/Financial APIs, Executive Dashboard and Alert Thresholds use newer field names; Portfolio KPIs still read legacy workbook fields. Do not change headers or calculations before a canonical mapping decision.
- Project restore unconditionally sets Project_Status to Active; prior status is not preserved. Archive requires child WBS records to be archived first.
- Assignment synchronization, Import and Start Fresh coverage/recovery boundaries are documented in the WP-SI01 reconciliation files.

Next action: finish WP-SI01 permission/module-name parity and trace remaining PMO snapshot/digest, alert, executive, portfolio and report/export consumers; complete the source-of-truth, calculation/data-flow and mutation/recovery maps; record explicit WP-SI01 exit decision before starting WP-SI02.


### Additional high-priority security finding — 2026-12-19

Alert Thresholds does not enforce the effective Procurement_Logistics and Financial_Monitoring view permissions that Executive Dashboard enforces. Unified PMO Digest and PMO snapshot metrics consume the alert output. Continue the source audit and define permission-safe output behavior before implementing any correction; no live permission rows or runtime behavior have been tested.


## Latest authoritative continuation — 2026-12-19

Continue the six-package **Milestone: Structural Integrity & Project Controls**. WP-SI01 is In Progress; WP-SI02–WP-SI06 remain Not Started. Do not follow older UX/WBS historical prompts as current work instructions.

Repository is `vryburanfh-prog/PMS-VRY`; use only `pms-modernization/workspace-actions-and-compact-forms`; main remains protected. Reverify current HEAD, main comparison and paginated branch list before further edits. Zero-cost only. No deployment, merge, production/live Sheet mutation, import/reset, destructive test, account/role change or paid service. Browser acceptance, Apps Script runtime and live Sheets remain for user's final stage.

Current manifest is schema version 2: **28 tabs / 421 headers**. Old 27/408 counts are historical. The 8-pass schema CI result was for the earlier 27-tab version; do not claim it validates current version 2. Template readiness remains false.

Critical WP-SI01 blocker: Phase 10 Procurement/Financial API builders do not match the legacy sample-workbook headers. Generic header serialization drops unmatched fields. Financial_ID is incompatible with Financial_Record_ID; only Project_ID and Remarks overlap. Procurement retains only five overlapping fields. Portfolio reads legacy financial/logistics fields while Executive Dashboard/Alert Thresholds read newer absent fields. Digest/snapshot consumers inherit the conflict. See WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md and WP-SI01_DATABASE_SCHEMA_AUDIT.md.

Next tasks: finish downstream report/export/snapshot consumer trace and Progress Logs, approvals/apply-to-execution, WBS/Gantt and progress roll-up calculation map; complete source-of-truth, reader/writer, mutation/recovery and uncertainty matrices; then document formal WP-SI01 exit decision. Do not start WP-SI02 until WP-SI01 is formally closed and required policy/schema decisions are recorded.


### Progress Log / calculation flow already traced

Progress Log submission is evidence-only; review is permission-gated; application is separate and only for Approved logs; WBS/Project roll-up follows successful target update. Activity-only logs apply only while no active Tasks exist. Audit_Logs supplies duplicate/stale snapshot guards. The roll-up supports standard quantity/duration/weight methods and strict 100% manual immediate-child allocations without normalization. Stage-specific partial-failure audits do not constitute a multi-sheet transaction or automatic rollback. See the reconciliation file; continue remaining report/export/snapshot consumers and complete the full calculation/data-flow map.


### Gantt / baseline / dependency flow traced

Gantt reads current WBS and active Schedule_Dependencies; saved baseline snapshots are used for date comparison only. Task predecessor fields and Schedule_Dependencies are dual persisted; normal Task save synchronizes them but partial multi-write failure can leave them divergent. Include a safe reconciliation procedure in the mutation/recovery map. No automatic repair or transaction is claimed.


### Additional progress source-of-truth finding

Project Register currently lets users directly edit Overall_Planned_Progress and Overall_Actual_Progress. The API writes these values without WBS recalculation unless Progress_Method changes and does not enforce 0–100 server-side. Downstream consumers treat these as current progress. Include a read-only-versus-governed-override decision in WP-SI01; do not change it during the audit.

## Progress-method naming normalization — 2026-12-19

The Project Register select's first option submits `Approved Task Weights`, while server defaults and several API/read-model fallbacks use `Approved Activity Weights`. The roll-up engine treats both values through the same default WBS/Activity-weight branch (only Quantity-Based, Duration-Based and Manually Approved are explicit branches), so this is currently a stored-label/contract inconsistency rather than a distinct calculation formula. It can nevertheless cause unnecessary `methodChanged` detection and recalculation when a project changes between the two strings. A canonical enum/legacy alias decision belongs in the progress-method contract; do not rewrite historical Project values silently.


### CI evidence correction

Schema version 2 / 28 tabs / 421 headers has existing passing regression evidence: Database Schema Regression run #23 (ID `50433255326`), tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`, 8 passed / 0 failed. Current manifest, test and workflow blobs are identical to the tested checkout. Do not claim this CI is pending; it is not a fresh run on latest documentation-only HEAD. Use `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md` as the consolidated audit register.


## Latest authoritative continuation — 2026-12-19

Continue **Milestone: Structural Integrity & Project Controls**. WP-SI01 is In Progress; WP-SI02–WP-SI06 remain Not Started. Six-package scope is fixed.

Use only repository `vryburanfh-prog/PMS-VRY`, branch `pms-modernization/workspace-actions-and-compact-forms`. Latest verified commit `0913831e19f62a93dd478cf8883476bd192704c4`; main baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 847 ahead / 0 behind; only main and the approved branch exist. Reverify before any write.

Current schema version 2 is 28 tabs / 421 headers. Schema Regression run #23 (50433255326) passed 8/8 on SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`; current manifest/test/workflow blobs are identical. Do not claim CI pending for version 2.

Read `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md` as the consolidated source-of-truth, reader/writer, calculation, mutation/recovery, defect and uncertainty authority. Critical/high items include Phase 10 Procurement/Financial persistence and identity mismatch; Project Register second writer for derived progress; Alert Thresholds module view permission gap; Weekly Report Ongoing/Pending and management-support alias/read mismatch. Other items include dependency dual-write recovery, archive restore policy, import partial-write recovery, PMO snapshot committed metric, and Progress_Method label alias.

Continue the remaining Portfolio/Executive/Alert/Digest/Snapshot/report/export consumer trace, finish calculation/data-flow and mutation/recovery maps, and disposition SI-D/SI-U items. Do not start WP-SI02 until WP-SI01 is formally closed and required policy/schema decisions are documented.

No paid services, deployment, merge, main change, production/live Sheet mutation, import/reset, destructive test or account/role changes. Browser acceptance, Apps Script runtime, live Sheets, identity/roles and end-to-end checks remain for the user's final stage.


### Additional high-priority calculation consumer finding

Quantity-Based Accomplishment derives Task progress from quantities for server roll-up but does not write the derived percentage to Task.Actual_Progress. Project Overview and Gantt display the raw stored percentage, causing possible visual mismatch. Overview also omits the engine's minimum weight 1 fallback for zero-basis rows. SI-D10 is in the consolidated register; continue source audit and do not change calculation behavior before the correction plan.

## Latest continuation checkpoint — 2026-12-19 06:12 UTC

- Latest verified commit: `c19acbb9dccde9f0c5552b8f9ce1486cf5e137c0`.
- Branch comparison: approved branch is **861 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only main and the approved branch.
- Defect register now includes **SI-D01–SI-D10**. New SI-D10 records Quantity-Based Task progress display divergence: server roll-up derives actual progress from quantities, but Project Overview and Gantt display the unchanged stored Task Actual_Progress; Project Overview also omits the engine's minimum weight fallback for zero-basis rows.
- Consolidated register: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No application source/schema changes, CI run, live Sheet, runtime, import/reset, deployment, merge or production mutation in this documentation-only continuation.


### Additional hierarchy conformance finding

Gantt can render or attach Tasks with invalid/mismatched Activity references that the server roll-up explicitly excludes as orphans. It does not consistently validate Task.Main_WBS_ID against Activity.Parent_Main_WBS_ID and can treat a nonblank invalid Sub_WBS_ID as a direct Task. SI-D11 is recorded; continue static source audit and do not change behavior before a correction plan.

## Latest continuation checkpoint — 2026-12-19 06:14 UTC

- Latest verified commit: `6a4bc5a2e7b80012486ebce3b0fde2563bc6094f`.
- Approved branch comparison: **873 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only `main` and the approved branch.
- Consolidated defect register now contains **SI-D01–SI-D11**: one Critical, five High, four Medium and one Low source-level findings. SI-D10 covers Quantity-Based Task display/weight divergence; SI-D11 covers Gantt rendering/weighting of orphan or mismatched Task parent references that the server roll-up excludes.
- Consolidated audit: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No source/schema change, CI run, live Sheets/runtime operation, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Superseding final checkpoint — 2026-12-19

This section supersedes the immediately preceding 873-ahead checkpoint. Fresh verification before this update found commit `4e129b41231dc9ab7e5a4c3fde239a305f8e473b`, branch **878 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`, and only the two expected branches after full pagination. Defect register is SI-D01–SI-D11 (one Critical, five High, four Medium, one Low). SI-D10 and SI-D11 are both high-priority progress display/hierarchy conformance findings. WP-SI01 remains In Progress and not ready to close.


## Superseding continuation checkpoint — 2026-12-19

Continue WP-SI01 only. Re-read all tracking documents and consolidated defect register before work. Approved repo/branch remain `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; latest verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a`; main baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 883 ahead / 0 behind. Full branch pagination returned only main and the approved branch.

Defect register is SI-D01–SI-D12 (1 Critical, 5 High, 5 Medium, 1 Low). SI-D12: in `computePhase19CurrentMetrics_(pid)`, the fallback condition `!pid || (budget === 0 && actual === 0 && execData.summary)` can replace a selected project's legitimate zero budget/actual with portfolio totals. SI-D08 separately records missing committed totals from Executive Dashboard outputs. SI-D03 remains Alert Thresholds missing Financial_Monitoring.view and Procurement_Logistics.view checks; SI-D04 Weekly Report UI/API alias mismatch.

Recent completed review: Executive Dashboard permission gating, Alert Thresholds, PMO Snapshot read/capture/calculation, Project Module Report authorization/project scoping, scoped CSV export permissions and formula-injection handling. Reports/CSV did not yield another confirmed defect in this pass.

Next work: finish any remaining source consumer and mutation/recovery coverage; document safe reconciliation/policy options and unresolved decisions; then prepare a formal WP-SI01 exit recommendation. Do not begin WP-SI02 before the exit decision. Do not modify application code/schema, live data, deployment or main; retain the user's final-stage browser/runtime/live Sheets/identity/role acceptance boundary.


## Additional permission-consumer finding — 2026-12-19

SI-D13 (High) is now in the consolidated register. Composite Project/PMO endpoints use Projects.view (and sometimes a privileged-role check) while reading Team_Workload, WBS Tasks, Milestones, Deliverables, Permits, Risks, Issues and Weekly Reports without consistently checking source-module view permissions. Executive Dashboard returns Team_Workload-derived employee names/allocation totals/project IDs without Team_Workload.view. Project Module Reports are stricter and enforce module view. Treat this as a static authorization-contract defect; actual live Role_Permissions rows and affected accounts remain unknown. Define the permission matrix and add negative authorization tests before implementation. Defect total 13 (1 Critical, 6 High, 5 Medium, 1 Low).

## Superseding repository checkpoint — 2026-12-19 06:19 UTC

This checkpoint supersedes earlier same-day branch counts and defect totals. Verified branch HEAD is `bb8e331c57f718878936125cd396bb0cb31d4d07` (2026-12-19T06:19:36Z); main baseline remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison is **897 ahead / 0 behind**. Branch inventory remains only `main` and the approved `pms-modernization/workspace-actions-and-compact-forms` branch. Comparison from prior verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a` shows documentation-only changes; no application source or schema files changed in these continuation commits.

Consolidated source-level defect register: **SI-D01–SI-D13; 1 Critical, 6 High, 5 Medium, 1 Low**. WP-SI01 remains In Progress. WP-SI02–WP-SI06 remain Not Started. No new CI, Apps Script runtime, browser, live Sheets, identity/role, import/reset, deployment, merge or production mutation was performed.

## Decision and recovery proposal added — 2026-12-19

Created `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as a draft proposal covering SI-D01–SI-D13, canonical field/identity mapping, progress ownership, module permission enforcement, dependency/import/archive recovery, snapshot correctness, regression evidence and WP-SI01 exit criteria. It is explicitly **not approved for implementation** and authorizes no schema/data/source change. Use it as the next review artifact; resolve remaining decisions and approval boundaries before WP-SI01 closure.


## API authorization inventory continuation — 2026-12-19

Continue WP-SI01 only. Static inventory covered 79 Code.gs `api*` entry points and accounted for direct module guards, current-user context, page access, Administrator/transfer-admin custom guards and locked WBS wrapper delegation. No additional endpoint was identified as lacking an auth/authorization mechanism in this pass. Public published client deck token lookup is an intentional bearer-link exception (32-hex token + PUBLISHED status).

SI-D13's expanded composite surface now includes Project Reference Names (employee ID/name lookup), Project Overview, Portfolio KPI aggregation, Client Presentation scope/generation, Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work. Review Section 7 of `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` for the proposed permission matrix. No new defect ID; total remains 13. Runtime/role tests remain user-reserved.


## SI-D14 — Task permission key mismatch

New High finding: Code.gs calls `assertPermission_('Task', ...)` and reads `ctx.permissions['Task']`, but Security.gs SYSTEM_MODULES contains `Task` and no `Task`. Non-Administrator Task create/edit is denied; Task editor UI capability flags are false for all roles. Proposed alias Task → Task requires policy confirmation. Add all-six-role API/UI regression tests before code change. Defect count 14 (1 Critical, 7 High, 5 Medium, 1 Low). No implementation authorized.

### SI-D14 static permission-key cross-check — 2026-12-19

A literal cross-check of Code.gs `assertPermission_('...')` arguments and literal `ctx.permissions['...']` reads against Security.gs `SYSTEM_MODULES` found exactly one unresolved key in both sets: `Task`. All other literal keys map to the 22 configured system modules or the documented Procurement/Financial aliases. This strengthens the SI-D14 source finding; it does not replace role/runtime tests. The proposed canonical mapping remains `Task` → `Task`, subject to approval.

## Canonical Task permission key adopted — 2026-12-19

The permission catalogue, role ceilings, Management view policy, Task server authorization and Task UI capability checks now use **Task** as the single canonical module key. The prior SI-D14 key mismatch is resolved in source; SI-D14 is closed as a code-contract defect, while regression validation remains pending. The defect register returns to **13 open findings: 1 Critical, 6 High, 5 Medium, 1 Low**.

Important deployment boundary: no live Google Sheet was inspected or changed. Existing Role_Permissions rows in any deployed workbook may still use the former module key. Those rows would not match the new canonical key and could cause their per-action restrictions to be ignored in favor of role ceilings. Before deployment, inspect the actual rows and perform a controlled, backed-up data-key migration (or confirm no legacy rows exist). Do not assume this repository source change migrated any workbook.


## Superseding approval instruction — 2026-12-19

The user has approved `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as the implementation baseline. The earlier statement that it was a draft/not approved is superseded. Continue WP-SI01 source-only implementation and regression tests on `pms-modernization/workspace-actions-and-compact-forms`, beginning with SI-D01. Read `WP-SI01_SI-D01_CANONICAL_MAPPING.md` before changing Procurement/Financial code. Preserve physical headers, historical rows and identifiers; fail closed for semantically unmapped fields. No live Sheets access/mutation, schema/header migration, import/reset, deployment, merge or paid services. WP-SI02–WP-SI06 remain Not Started.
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

Resume by reading this checkpoint and the SI-D01 mapping. Continue only WP-SI01; first address the legacy-schema UI path so users are not presented with save actions that the safe adapter must reject. Keep physical headers/data untouched.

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

## Latest continuation checkpoint — WP-SI01 / SI-D01 (2026-12-19)

Continue only in repository `vryburanfh-prog/PMS-VRY`, branch `pms-modernization/workspace-actions-and-compact-forms`. Do not create/switch branches, modify or merge `main`, deploy, access/mutate live Google Sheets, change accounts/roles, use paid services, or perform destructive tests.

### Mandatory before the next step
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this continuation prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, and `WP-SI01_SI-D01_CANONICAL_MAPPING.md`.
3. Verify current branch list, latest HEAD/date, and comparison with `main`; do not rely on the checkpoint SHA.
4. Inspect the current source and regression tests relevant to the next action.

### Current status
- WP-SI01: In Progress. SI-D01: In Progress. SI-D02–SI-D06: Not Started.
- Latest HEAD at checkpoint: `1f88042434161f6a53b966575227ba3622f77e91`; 1,084 ahead / 0 behind `main`.
- Phase 10 primary-write recovery now handles uncertain create/update/delete write exceptions for Procurement and Financial records. Update recovery fails closed if affected fields contain values other than the recorded before/after states.
- Redacted reconciliation export requires both Procurement and Financial Monitoring view permissions, is project-scoped, excludes cell/record identity values and financial amounts, caps examples at 50 per issue type per module, and reports truncation.
- Database Schema Regression #75: 48 passed, 0 failed. Run #74 failed only because the new isolated test fixtures omitted a helper binding; that test setup was corrected before #75.

### Next concrete action
Complete the SI-D01 exit-evidence review against `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` and the canonical mapping document. Record evidence, remaining uncertainties, and exact source-level vs live/runtime limitations. Keep SI-D01 and WP-SI01 In Progress unless every approved exit criterion is evidenced. Do not start SI-D02 prematurely.

## Latest continuation checkpoint — SI-D01 source closeout / SI-D03-SI-D13 active (2026-12-19 09:15 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create/switch branches, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change user accounts/roles, or run destructive tests.

### Mandatory before next work
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and `WP-SI01_SI-D01_CANONICAL_MAPPING.md`.
3. Verify the complete remote branch list, current development HEAD/date, `main` HEAD and branch comparison; the checkpoint SHA below may be stale after documentation commits.
4. Inspect current source and tests before any additional change.

### Current programme position
- WP-SI01: In Progress.
- SI-D01: Source-level implementation complete under the approved mapping policy; live/runtime acceptance and schema migration remain excluded.
- SI-D03: In Progress.
- SI-D13: In Progress.
- SI-D02 and other not-yet-sequenced defects: Not Started.

### Latest source checkpoint
- Source HEAD: `b0592f2b4dac26cb989bfe8f4e90f748b46c133f`.
- `main` checkpoint: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison at source checkpoint: 1,099 ahead / 0 behind; only `main` and the approved branch were found.
- Database Schema Regression #82: 48/48.
- WBS Leaf Regression #148: 93/93.
- Composite Permission Regression #3: 7/7.

### Implemented permission boundaries
- Alert Thresholds checks Team_Workload, Financial_Monitoring and Procurement_Logistics view permissions.
- Project Overview, Portfolio source KPI inputs, Executive Dashboard workload/progress/weekly counts, Schedule Risk, Cross-Module Work, Project Reference Names and Escalations use source-module view checks.
- Restricted financial/procurement KPI values are null/Restricted rather than zero.
- Client presentation requires a separate `Client_Presentation_Export` permission plus the selected source-module permissions. It is default-deny for every role, including Administrator, until explicit `Can_View` and `Can_Export` grants exist in `Role_Permissions`. No live permission rows were changed or seeded.
- Published token-based deck retrieval remains the intentional public exception.

### Next concrete action
Add runtime-mocked negative integration tests proving a denied source permission stops Alert Thresholds, Escalations, Unified PMO Digest and Snapshot metric calculation before any restricted data read. Then inspect UI restricted-state messaging and presentation permission handling. Do not start SI-D02 until the approved sequence reaches it.

## Latest continuation checkpoint — SI-D01/SI-D02/SI-D03/SI-D09/SI-D13 source completion (2026-12-19 09:30 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create/switch branches, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live user accounts/roles, or run destructive tests.

### Mandatory before next work
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, `WP-SI01_SI-D01_CANONICAL_MAPPING.md`, `WP-SI01_SI-D02_PROGRESS_OWNERSHIP.md` and `WP-SI01_SI-D09_PROGRESS_METHOD_ALIAS.md`.
3. Verify the complete remote branch list, current development HEAD/date, `main` HEAD and branch comparison; the checkpoint below may be stale after documentation commits.
4. Inspect current source and regression tests before any additional change.

### Current programme position
- WP-SI01: In Progress.
- SI-D01, SI-D02, SI-D03, SI-D09 and SI-D13: Source-level implementation complete; live/runtime acceptance remains pending and excluded.
- SI-D04, SI-D05, SI-D06, SI-D07, SI-D08, SI-D10, SI-D11 and SI-D12: Not Started.

### Latest source/test checkpoint
- Source/test HEAD: `c132f38390e803e2f83207941e12f10040c46358`.
- `main` checkpoint: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison at source/test checkpoint: 1,127 ahead / 0 behind.
- Composite Permission #12: 15/15.
- Project Progress Integrity #7: 11/11.
- Database Schema #91: 48/48.
- WBS Leaf #161: 93/93.

### Important implemented boundaries
- Project overall progress is WBS-derived and read-only in Project Register; direct API overrides fail closed.
- `Approved Activity Weights` is canonical; `Approved Task Weights` is a legacy alias. Existing stored labels are preserved until migration.
- Composite endpoints require the source-module view permissions for the data/counts they expose.
- Client presentation requires `Client_Presentation_Export` view/export grants plus selected source-module view permissions. It is default-deny for all roles, including Administrator; no live grants were made.
- The published token endpoint remains the documented public exception.

### Next concrete action
Continue with SI-D10 and SI-D11 together, following the approved recovery-plan sequence. Do not jump to SI-D04/SI-D12 or SI-D05–SI-D08. Re-read the complete updated tracking documents before starting.

## Latest continuation checkpoint — SI-D10 / SI-D11 source-level closeout (2026-12-19 09:43 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Keep the existing no-merge, no-deployment, no-live-Sheets, no-production-operation, no-paid-service and no-destructive-test boundaries.

### Before the next implementation step
1. Re-read the complete `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, this continuation prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and dedicated SI-D01/SI-D02/SI-D09/SI-D10-SI-D11 evidence files.
2. Re-verify the complete remote branch list, current development HEAD/date, `main` HEAD and branch comparison. Documentation commits may have advanced HEAD beyond the source/test checkpoint below.
3. Inspect current Weekly Reports source, schema headers, API write/read paths, edit/list/print/export consumers and existing regression fixtures before changing SI-D04.

### Programme position
- WP-SI01: In Progress.
- SI-D01, SI-D02, SI-D03, SI-D09, SI-D10 and SI-D11: Source-level implementation complete; live/runtime acceptance pending and excluded.
- SI-D13: Source-level implementation complete; live/runtime acceptance pending and excluded.
- SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12: Not Started.

### Latest source/test checkpoint
- Source/test HEAD: `046d98cc73e4ef2af821834fb6b838e360d4543f`.
- `main` checkpoint: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison: 1,162 ahead / 0 behind.
- WBS Leaf #184: 95/95.
- WBS Consumer Parity #2: 102/102.
- Project Progress Integrity #27: 11/11.
- Database Schema #105: 48/48.
- Composite Permission #22: 15/15.

### Important implementation constraints
- Effective Task progress/weights are derived response values only; do not persist them to Task rows.
- The existing engine calculation is the source of truth, including its quantity/duration basis, minimum-one fallback, Completed/zero behavior and legacy raw-progress fallback when quantity inputs do not establish a ratio.
- Orphan Tasks must not be treated as direct Module Tasks; show diagnostic IDs/reasons and exclude them from valid progress weights. Do not auto-repair or reparent.
- Preserve raw immutable baseline snapshots.
- No physical header changes, schema migration, historical backfill, or live permission changes.

### Next concrete action
Continue SI-D04 Weekly Report canonical/legacy field mapping, following the approved plan. Review the current source before editing; update tests and tracking documents as the work progresses. Do not jump to SI-D05–SI-D08 or SI-D12.

## Latest continuation checkpoint — SI-D10/SI-D11 source completion (2026-12-19 10:05 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create/switch branches, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live user accounts/roles, or run destructive tests.

### Mandatory before next work
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and the SI-D01/SI-D02/SI-D09/SI-D10/SI-D11 evidence files.
3. Verify the complete remote branch list, current development HEAD/date, `main` HEAD and branch comparison; the checkpoint below may be stale after documentation commits.
4. Inspect the approved SI-D05–SI-D08 decisions and current source/tests before editing.

### Current programme position
- WP-SI01: In Progress.
- SI-D01, SI-D02, SI-D03, SI-D09, SI-D10, SI-D11 and SI-D13: Source-level implementation complete; live/runtime acceptance remains pending and excluded.
- SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12: Not Started.

### Latest source/test checkpoint
- Source/test HEAD: `632bcc3279d958509ab231624c82843405c7410f`.
- `main` checkpoint: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison before the documentation update: 1,167 ahead / 0 behind.
- WBS Consumer Parity #6: 103/103.
- Project Progress Integrity #28: 12/12.
- Database Schema #106: 49/49.
- Composite Permission #25: 16/16.

### Important implemented boundaries
- Project overall progress is WBS-derived and read-only in Project Register; direct API overrides fail closed.
- `Approved Activity Weights` is canonical; `Approved Task Weights` is a legacy alias. Existing stored labels are preserved until migration.
- Effective Task progress/weight and parent-chain classification are shared by the roll-up engine, Project Overview and Gantt.
- Invalid parent Tasks are excluded from valid progress and exposed in diagnostic state. No automatic re-parenting or data repair occurs.
- Composite endpoints require source-module view permissions; Client Presentation requires `Client_Presentation_Export` plus selected source-module grants and remains default-deny for all roles.

### Next concrete action
Continue with SI-D05, SI-D06, SI-D07 and SI-D08 together, following the approved recovery-plan sequence. SI-D04 and SI-D12 remain the final sequence. Re-read the complete updated tracking documents before starting.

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

## Latest continuation checkpoint — SI-D04 complete (2026-12-19 09:50 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. No new branch, main changes, merge, deployment, paid services, live Sheets inspection/mutation, production role/account changes, destructive tests or schema/data migration.

### Mandatory before next work
1. Re-read the complete `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and dedicated SI-D01/SI-D02/SI-D04/SI-D09/SI-D10-SI-D11 evidence files.
2. Re-verify complete remote branches, current development HEAD/date, `main` HEAD, branch comparison and open PRs. Documentation commits may advance HEAD beyond the source/test checkpoint.
3. Inspect SI-D05 and SI-D06 decisions and current source/tests before editing: Schedule_Dependencies vs Task predecessor mirror/reconciliation; Project archive/restore prior-status capture and legacy records with no recoverable prior status.

### Programme position
- WP-SI01: In Progress.
- Source-level complete: SI-D01, SI-D02, SI-D03, SI-D04, SI-D09, SI-D10, SI-D11 and SI-D13.
- Remaining: SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12.

### Latest source/test checkpoint
- Source/test HEAD: `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`.
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison at docs verification: 1,193 ahead / 0 behind.
- Remote branches: `main` and the approved branch only; no open PR.

### Passing CI evidence
- Weekly Report Contract #5: 5/5.
- WBS Leaf #189: 95/95.
- WBS Consumer Parity #8: 102/102.
- Project Progress Integrity #33: 11/11.
- Database Schema #109: 48/48.
- Composite Permission #27: 15/15.

### Next concrete action
Proceed with SI-D05 and SI-D06 together, matching Section 4, step 5 of the approved recovery plan. Do not bundle SI-D07/SI-D08/SI-D12 into this slice. Keep SI-D08's dependency on the completed SI-D01 mapping explicit; do not invent committed-cost mappings without canonical finance evidence.

### Important boundaries
No live spreadsheet/runtime/browser acceptance, physical header change, historical backfill, migration, deployment, merge or paid service. Preserve audit/history and fail closed on uncertain cross-tab writes.

## Superseding sequence correction — SI-D04 is complete; SI-D05/SI-D06 are next (2026-12-19 10:18 UTC)

The immediately preceding correction that named SI-D04 as next is stale and is superseded by the later verified programme checkpoint. **SI-D04 is already Source-level implementation complete**, documented in `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md` and the later DEVELOPMENT_STATUS / ROADMAP / SESSION_HANDOFF checkpoints. Do not repeat SI-D04.

The remaining findings are **SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12**: 5 total — **0 Critical, 0 High, 5 Medium, 0 Low**. The next approved slice is **SI-D05 and SI-D06 together** (Section 4, step 5). SI-D07, SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## Superseding continuation checkpoint — SI-D05 / SI-D06 complete (2026-12-19)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create/switch branches, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Mandatory before next work

1. Re-read the complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and the dedicated SI-D01 through SI-D06 records, plus SI-D09 and SI-D10/SI-D11 evidence.
3. Verify the complete remote branch inventory, current development HEAD/date, `main` HEAD and branch comparison. The source/test checkpoint below predates documentation-only commits and may be stale.
4. Inspect current source and regression tests before editing.

### Current programme position

- WP-SI01: In Progress.
- Source-level complete: SI-D01, SI-D02, SI-D03, SI-D04, SI-D05, SI-D06, SI-D09, SI-D10, SI-D11 and SI-D13.
- SI-D14: closed as source key mismatch.
- Remaining: SI-D07, SI-D08 and SI-D12 (all Medium).
- SI-D08's SI-D01 dependency is resolved; SI-D08 itself remains Not Started.

### Latest source/test checkpoint

- Source/test HEAD: `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`.
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Branch comparison: 1,251 ahead / 0 behind.
- Regression: Project Progress 12/12; WBS Leaf 95/95; WBS Consumer Parity 103/103; Database Schema 49/49; Weekly Report Contract 5/5; Composite Permission 16/16; Dependency and Archive Recovery 9/9. Total 289/289.

### Next concrete action

Proceed with **SI-D07 only**: import preflight, explicit table coverage, uncertain-state detection and controlled restore/recovery. Do not begin SI-D08 or SI-D12 out of sequence. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

### Boundaries

No live Sheets/runtime/browser acceptance, physical schema migration, historical rewrite, role grant, import execution, deployment, merge, paid service or destructive test. Do not claim live acceptance from source-level CI.

## Latest continuation checkpoint — SI-D07 complete (2026-12-19 10:43 UTC)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Mandatory before the next step
1. Re-read the complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, and the SI-D01 through SI-D07 evidence files plus SI-D09/SI-D10/SI-D11.
3. Verify all remote branches (including pagination), current branch HEAD/date, `main` HEAD, branch comparison and open PRs. The checkpoint below may have advanced after documentation commits.
4. Inspect current snapshot calculation source, finance aggregation source and tests before editing.

### Programme position
- WP-SI01: In Progress.
- Source-level complete: SI-D01, SI-D02, SI-D03, SI-D04, SI-D05, SI-D06, SI-D07, SI-D09, SI-D10, SI-D11 and SI-D13.
- SI-D14: closed as source permission-key mismatch.
- Remaining: SI-D08 and SI-D12 (both Medium).
- SI-D08's dependency on SI-D01 is resolved; committed-cost aggregation remains incomplete.

### Latest source/test checkpoint
- HEAD: `7017fa3f0e700bb063e22a04b335e46a33e81b09`.
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Comparison before documentation update: 1,275 ahead / 0 behind.
- Import Preflight/Recovery #5: 9/9.
- Seven existing regression suites passed at source correction: Database Schema 49/49; Composite Permission 16/16; WBS Leaf 95/95; WBS Consumer Parity 103/103; Project Progress Integrity 12/12; Weekly Report Contract 5/5; Dependency and Archive Recovery 9/9.

### Next concrete action
Proceed with **SI-D12 only**, following Section 4, step 7 of the approved recovery plan: remove the project-zero-to-portfolio fallback while preserving legitimate project zero values; distinguish a missing project row from a valid zero-value project; add regression coverage. SI-D08 remains open and must receive a documented disposition before WP-SI01 exit. Do not silently mark it complete or skip the consolidated source regression.

### Important boundaries
No live Sheets import/restore, Apps Script runtime/browser/identity acceptance, physical schema migration, historical rewrite, deployment, merge, paid service or destructive test. A backup copy is a recovery source, not proof of rollback. Keep all live acceptance reserved for the user.

## Latest continuation checkpoint — SI-D12 complete; SI-D08 next (2026-12-19)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Mandatory before SI-D08
1. Re-read the complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, SI-D01 mapping, SI-D07 import/recovery, SI-D12 snapshot scope, and SI-D09/SI-D10/SI-D11 evidence.
3. Verify complete remote branch inventory (all pages), current branch HEAD/date, `main` HEAD, branch comparison and open PRs.
4. Inspect current Financial canonical adapter, schema field classification, Executive Dashboard finance aggregation, PMO snapshot consumer and regression tests before editing.

### Programme position
- WP-SI01: In Progress.
- Source-level complete: SI-D01, SI-D02, SI-D03, SI-D04, SI-D05, SI-D06, SI-D07, SI-D09, SI-D10, SI-D11, SI-D12 and SI-D13.
- SI-D14: closed as source permission-key mismatch.
- Remaining: SI-D08 only (Medium).
- SI-D08's dependency on SI-D01 is resolved; committed-cost aggregation remains incomplete.

### Latest source/test checkpoint
- Source/test checkpoint: `1ef361da985df730261fc56306f2a4fccaea7fbf`.
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Comparison: 1,289 ahead / 0 behind.
- Project Progress 16/16; Composite Permission 16/16; Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. Total 302/302.

### Next concrete action
Proceed with **SI-D08**. Add committed totals to the canonical Executive/portfolio financial summary only from the approved Financial mapping. Preserve Financial_Monitoring permission gates; return unavailable distinctly from zero; do not derive committed amounts from Procurement without an approved rule. Test project and portfolio totals, missing/zero values, permission denial and PMO snapshot parity. After SI-D08, run the consolidated source-level regression and prepare the WP-SI01 exit decision; live/runtime acceptance remains user-reserved.

### Boundaries
No live Sheets, Apps Script runtime/browser/identity acceptance, physical schema migration, historical rewrite, deployment, merge, paid service or destructive test. Do not claim live acceptance from CI.

## Latest continuation checkpoint — all SI-D findings complete; exit gate next (2026-12-19)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Mandatory before next work
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`, `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`, `WP-SI01_EXIT_GATE_AUDIT.md`, `WP-SI01_DATABASE_SCHEMA_AUDIT.md`, and `WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md`.
3. Verify the full remote branch inventory (all pages), current branch HEAD/date, `main` HEAD, branch comparison and open PRs.
4. Complete the two remaining exit-gate evidence items below. Inspect current source before changing any tracking document.

### Programme position
- SI-D01–SI-D13: Source-level implementation complete.
- SI-D14: Closed as source permission-key mismatch.
- Open source-level SI-D findings: 0.
- WP-SI01: In Progress pending exit-gate evidence and formal exit decision.
- WP-SI02: Not Started until WP-SI01 exit decision.

### Latest consolidated source regression
- Workflow run #1 / ID `50479434574`.
- Tested commit: `0ae095d76ed2ee71c57766631781115e2c542b72`.
- Result: **215 passed, 0 failed** across Database Schema + Phase 10 adapter, Composite Permission, WBS Leaf + Consumer Parity, Project Progress, Weekly Report, Dependency/Archive and Database Import.

### Next concrete actions
1. Complete a dynamic reader/writer/consumer crosswalk for all 28 source-owned tabs; retain `Roles` and `Import_Export_History` as workbook-only/unknown external-use tabs.
2. Consolidate Progress Log apply and User CRUD/assignment multi-tab recovery into a concise operator crosswalk with exact audit markers, uncertain states, verification and safe retry/no-retry rules.
3. Update `WP-SI01_EXIT_GATE_AUDIT.md`, defect register, status, roadmap and handoff. Re-run the consolidated suite if source/tests change.
4. Record the WP-SI01 source-level exit decision only after all exit items are satisfied or residual uncertainty is explicitly accepted.

### Boundaries
No live Sheets, Apps Script runtime/browser/identity acceptance, migration, historical rewrite, deployment, merge, paid service or destructive test. Do not start WP-SI02 before the documented WP-SI01 exit decision.

## Latest continuation checkpoint — WP-SI01 source-level exit; WP-SI02 next (2026-12-19)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Mandatory before WP-SI02
1. Re-read the complete `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md`, `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, and this prompt.
2. Re-read the WP-SI01 exit audit, source tab crosswalk, mutation/recovery crosswalk, defect register, source contract reconciliation and database schema audit.
3. Verify the full remote branch inventory (all pages), current branch HEAD/date, `main` HEAD, branch comparison and open PRs.
4. Locate and inspect the sample workbook from the prior user upload through Files if it is not attached in this conversation. Do not infer its unseen headers from old summaries.
5. Inspect `DatabaseSchema.gs`, `DB_CONFIG.TABS`, actual header/field consumers in Code.gs/Database.gs/Security.gs/index.html/Presentation.html, and tests before changing anything.

### Programme position
- WP-SI01: **Complete at source level**; live/runtime acceptance remains user-reserved.
- WP-SI02: **Next / ready to start** — WBS & Database Structural Integrity.
- WP-SI03–WP-SI06: Not Started.
- Fixed six-package sequence remains WP-SI01 → WP-SI02 → WP-SI03 → WP-SI04 → WP-SI05 → WP-SI06. No WP-SI07.

### WP-SI01 final evidence
- Consolidated Source Regression #2: **223 passed, 0 failed**.
- Run ID `50480503649`; tested commit `ee23be38ca7f38dc4f7202e514891170be8fdb58`.
- SI-D01–SI-D13 complete; SI-D14 closed.
- Exit evidence: `WP-SI01_EXIT_GATE_AUDIT.md`.

### WP-SI02 scope and boundaries
Perform a source/sample-workbook field, header and relationship audit; classify every in-scope field and record physical position, type/format, requiredness, blank/default behavior, owner, readers, writers, validations, calculations and UI/report/export consumers. Identify duplicate/orphan/uncertain relationships. Preserve all existing headers, IDs, records, history and compatibility paths. Do not make schema changes, generate a new live template, migrate/backfill, rename/delete/reorder columns or mutate live Sheets. Any schema proposal must include evidence, consumer impact, compatibility, migration/rollback and explicit user approval.

### Boundaries
No live Sheets, Apps Script runtime/browser/identity acceptance, migration, historical rewrite, deployment, merge, paid service or destructive test. Do not treat source/CI evidence as operational acceptance.

## Superseding continuation checkpoint — WP-SI02 started (2026-12-19)

Continue only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, inspect/mutate live Google Sheets, change live accounts/roles, or run destructive tests.

### Programme position
- WP-SI01: **Complete at source level**. Consolidated Source Regression #2 passed 223/223 (run 50480503649; tested commit `ee23be38ca7f38dc4f7202e514891170be8fdb58`).
- WP-SI02 — WBS & Database Structural Integrity: **In Progress**; audit/classification only.
- WP-SI03–WP-SI06: Not Started.
- Fixed six-package sequence remains WP-SI01 → WP-SI02 → WP-SI03 → WP-SI04 → WP-SI05 → WP-SI06. No WP-SI07.

### Mandatory before the next development step
1. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`.
2. Re-read `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`, WP-SI01 exit audit, database schema audit, source contract reconciliation, source tab crosswalk and mutation/recovery crosswalk.
3. Verify all remote branch pages, current branch HEAD/date, main HEAD, comparison and open PRs.
4. Inspect current source and tests before any code or schema proposal.

### WP-SI02 baseline and first findings
- Current source manifest: schema v2, 28 tabs / 421 ordered headers; `DB_CONFIG.TABS`: 25 required core tabs plus three optional/lazy-created application-owned tabs in the manifest.
- User sample workbook located in Library: `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx`; 29 visible tabs / 424 nonblank headers / 514 non-empty data rows. All 25 core tabs are present; Escalations and Client_Presentations are present; optional PMO_Snapshots is absent; Roles and Import_Export_History are workbook-only/uncertain.
- Per-tab header counts align across the 27 shared tabs. Exact ordered header-name comparison remains pending.
- `Task.Sub_Sub_WBS_ID` has no literal application/test reference outside the manifest; classify as Uncertain pending dynamic/legacy/external review, not as approved Unused.
- `Projects.WBS_Hierarchy_Depth`, generic WBS parent metadata, Activity predecessor fields, Task dependency mirrors, User assignment aliases and Weekly Report historical aliases need field-by-field reconciliation.
- Detailed evidence: `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.

### Next action
Complete exact ordered-header comparison and begin the 421-field inventory with Projects, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Project_Baselines. For every field record physical position, type/format, requiredness, blank/default behavior, owner, writers, readers, validation, calculation, UI/report/export consumers, classification and compatibility/history implications. Audit relationships and orphan rules. Preserve all headers/data/IDs. Do not generate a template, migrate/backfill, rename/delete/reorder fields, or mutate a workbook. Any schema proposal requires separate evidence and explicit user approval.

### Boundaries
No live Sheets, Apps Script runtime/browser/identity acceptance, schema/header migration, historical rewrite, deployment, merge, paid service or destructive test. Do not treat static source/CI evidence as operational acceptance.

## WP-SI02 latest audit checkpoint — exact sample header parity completed (2026-12-19)

The supplied sample workbook has been compared to the schema-v2 manifest by exact ordered header names: 27 shared tabs, 408 headers, zero mismatches. The sample lacks optional `PMO_Snapshots`; `Roles` and `Import_Export_History` are workbook-only/uncertain.

New sample-only observations:
- `Projects.WBS_Hierarchy_Depth`: two populated cells parse as date-typed/date-formatted and one as numeric, while source expects numeric depth.
- `System_Settings.Setting_Value`: heterogeneous text/boolean values; type-by-key contract not documented.
- `Deliverables.Revision_Number`: mixed text/numeric storage; current UI declares text, so preserve as text-compatible.
- `Task.Sub_Sub_WBS_ID`: no current literal app/test consumer outside manifest, but present in historical `Audit_Logs` before/after JSON; classify Historical + Compatibility / Uncertain, not Unused.

Update the audit record `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md` before continuing. Next concrete step: WBS core field-contract inventory and relationship checks for Projects, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Project_Baselines. No schema/header/data changes, migrations, template generation or live operations.

## WP-SI02 WBS core follow-up — 2026-12-19

Preserve these additional findings:
- `Projects.WBS_Hierarchy_Depth` is Compatibility / Uncertain: create path clamps 1–3, Module/Activity saves perform threshold checks, while `apiSaveProjectWbsDepth` always reports fixed depth 2 and active dashboard is fixed two-tier.
- `Task.Actual_Duration` is present and populated in one sample row but not written by the current Task save builder or read by current Task/Gantt consumers; retain as Historical/Compatibility/Uncertain pending external/historical review.
- `Task.Sub_Sub_WBS_ID` appears in historical Audit_Logs JSON snapshots despite no current literal source/test consumer; not Unused.
- `WBS_LEAF_EXECUTION_CONTRACT.md` now correctly maps Task to the physical `Task` sheet.

Next: continue WBS core field-level contracts. Keep all headers and data unchanged.

## WP-SI02 latest field-inventory checkpoint — 2026-12-19

Initial source-backed field-contract inventories cover 7/28 manifest tabs and 149/421 fields:
- `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md` — Projects, Module (54).
- `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md` — Activity, Task (62).
- `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md` — Schedule_Dependencies, Progress_Updates, Project_Baselines (33).

Re-read these three inventory documents and `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md` before continuing. Keep the known findings: Task Is_Archived blank currently means active; Task Actual_Duration and Sub_Sub_WBS_ID are Historical/Compatibility/Uncertain; WBS_Hierarchy_Depth semantics conflict with fixed-depth behavior; Schedule_Dependencies is canonical; Progress_Updates is evidence-only until approved application; Baseline snapshots retain archived WBS records and active dependencies.

**Next:** inventory the remaining 21 manifest tabs / 272 fields, beginning with Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions. Continue on the same branch. No schema/header changes, migration, live operations or deployment.

## WP-SI02 user/auth inventory checkpoint — 2026-12-19

Combined field inventory now covers 12/28 tabs / 200/421 fields. Re-read `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md` along with the Project/Module, Activity/Task and dependency/progress/baseline inventories.

Preserve these findings: Users.Assigned_Project_IDs is legacy compatibility; Project_Assignments role/status/timestamp pairs have unresolved canonical precedence; Role_ID and Department_Or_Team are API aliases, not physical headers; auth verifier fields are sensitive and must never be reproduced; Role_Permissions is constrained by server role ceilings, Task is canonical and Client_Presentation_Export default-deny. No live user/account/role/auth operation occurred.

**Next:** inventory remaining 16 manifest tabs / 221 fields: Project Controls, Weekly Reports, Team Workload, Procurement/Financial and ancillary tables. Continue on the same branch, no schema mutation.

## WP-SI02 Project Controls/workload inventory checkpoint — 2026-12-19

First-pass inventory now covers 20/28 tabs / 314/421 fields. Re-read `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md`.

Preserve findings for a later remediation proposal: generic Project Controls save lacks server-side WBS reference/required-field/enum/date/numeric validation; Risk invalid Probability/Impact falls back to 3; Team_Workload save does not validate WBS parent chains and accepts per-row allocation >100; Project Controls/Team_Workload delete is physical with Audit_Logs before-image. Do not fix these until the remaining tabs and all consumers are inventoried.

**Next:** inventory Weekly_Reports, Procurement_Logistics, Financial_Monitoring, System_Settings, Audit_Logs, Escalations, Client_Presentations and PMO_Snapshots (8 tabs / 107 fields).

## Superseding WP-SI02 continuation — complete first-pass inventory (2026-12-19)

Continue the PMS-VRY Structural Integrity & Project Controls programme only in `vryburanfh-prog/PMS-VRY` on `pms-modernization/workspace-actions-and-compact-forms`. Do not create another branch, modify `main`, merge, deploy, use paid services, mutate live Google Sheets, change live identities/roles, run import/restore/public-token/destructive tests, or change schema/headers/history without separate explicit approval.

### Mandatory pre-step

Re-read the complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md`, verify the complete remote branch list (including pagination), active branch HEAD/date and `main` SHA, compare branch refs, then inspect the relevant source and tests. Also re-read `ROADMAP.md`, `SESSION_HANDOFF.md`, this prompt, `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md`, `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`, `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md` and all six WP-SI02 field-contract inventories before continuing cross-consumer work.

### Current programme state

- WP-SI01: Complete at source level; SI-D01–SI-D13 complete; SI-D14 closed. Operational acceptance remains user-led/pending.
- WP-SI02: In Progress. First-pass field inventory is complete: 28/28 schema-v2 tabs and 421/421 fields.
- Exact sample workbook header reconciliation: 27 shared tabs / 408 headers, zero ordered-name mismatches. PMO_Snapshots is absent from the sample; Roles and Import_Export_History are workbook-only/externally uncertain.
- WP-SI03–WP-SI06: Not Started. Keep the approved fixed six-package sequence.

### Current evidence files

- `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md` — consolidated 28-tab/421-field coverage and cross-table findings.
- `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md` — baseline, sample parity, known findings and next audit gate.
- `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md`
- `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md`
- `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md`
- `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md`
- `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md`
- `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md`

### Next concrete action

Complete the cross-consumer writer/reader trace for all 421 fields. Prioritize dynamic registry configuration, import/export/backup/restore, JSON snapshots, report builders/exports, Weekly Reports, Client Presentation public output, PMO Digest/Snapshot and external/manual workbook consumers. Build a full relationship matrix and evidence-backed remediation decision package. Keep unknown external semantics explicitly Uncertain. Do not implement source/schema remediation as part of this audit.

No live Sheet, runtime/browser/identity, import/restore, public token, migration, deployment, merge, paid service or destructive test has occurred. Static source/CI evidence is not operational acceptance.

## WP-SI02 cross-consumer audit continuation — 2026-12-19

First-pass inventory is complete: 28/28 manifest tabs / 421/421 fields. The first focused consumer audit covered Project Controls, Team_Workload, Client Presentations and PMO Snapshots. Read the newest sections of `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`, `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md`, `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md` and `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md`.

Preserve these current findings:
- Project Controls generic save lacks WBS validation, server-side field allowlist and full UI constraints; record lookup/ownership check precedes authorization.
- Team_Workload has WBS/allocation/date/status validation gaps and the same lookup-before-auth ordering.
- Generic CRUD lacks Phase 10-style compensation around audit failures; physical delete precedes audit.
- Registry/workload UI has unescaped database-to-HTML sinks, including Repository URL href.
- No dedicated Project Controls/Team_Workload CRUD regression suite exists.
- Client Presentation sanitizer and explicit publication status checks are present and regression-tested; public rawMetrics/notes exposure and blank-status publication claims are superseded.
- PMO Snapshot assignment-scope filter and own-row audit IDs are present and regression-tested; unconditional portfolio visibility and wrong audit ID claims are superseded.

**Next concrete action:** trace all import/export/backup/restore and JSON snapshot paths against the 421-field inventory, then Weekly Reports/report builders/exports and PMO Digest/Snapshot consumers. Record field-level writer/readers and recovery boundaries. No code/schema remediation is authorized until the full cross-consumer audit and evidence-backed decision package are complete.

## WP-SI02 import/export/backup/restore audit continuation — 2026-12-19

Read `WP-SI02_IMPORT_EXPORT_BACKUP_RESTORE_AUDIT.md` before continuing.

Preserve these findings:
- Import scope is 25 configured core tabs; 3 optional ancillary and 2 workbook-only tabs are excluded.
- Preflight is structural/selected-relationship validation, not full field-contract validation; it does not fully validate Progress_Updates target tuples, Project Controls/Team_Workload business constraints, assignment field pairs or Phase 10 identity/alias conflicts.
- Import is sequential/non-atomic, backup-first and journaled; post-mutation failure is explicitly uncertain/DO NOT RETRY, with no automatic restore.
- A full spreadsheet backup is not a full restore through the 25-tab importer.
- Start Fresh clears 19 core operational tabs, leaves optional ancillary records untouched and lacks per-table partial-failure journaling/compensation.
- CSV formula escaping and Phase 10 metadata-only reconciliation export are present; safePhase12Rows_ can turn read errors into empty results; unknown export keys fall through to Projects.
- CI at source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: consolidated 223/223, composite permission 16/16.

**Next concrete action:** audit Weekly Reports and report builder/export consumers, then PMO Digest/Snapshot and JSON snapshot writers/readers. Complete the field-level reader/writer matrix before remediation decisions. Do not run any backup, import, restore, Start Fresh or live operation.

## WP-SI02 Weekly Report / Digest / Snapshot audit checkpoint — 2026-12-19

Read `WP-SI02_WEEKLY_REPORT_DIGEST_SNAPSHOT_CONSUMER_AUDIT.md` and the newest sections of the coverage matrix and master relationship audit.

Preserve:
- Weekly Report alias normalization exists in primary read and Project Overview, but module report export returns raw rows.
- Weekly Report server percentage bounds and mutation failure recovery are incomplete.
- Progress & Weekly Reports returns WBS lookups under Progress.view without explicit WBS_Schedule.view.
- Digest builder propagates source permission errors; direct email dispatch accepts caller-supplied text without source permission revalidation and sends before audit.
- Trigger config may be persisted before trigger creation, hour 0 becomes 8, and scheduled sends are not audited.
- Snapshot/Escalation existing headers are not validated; read errors become empty arrays; append/update-before-audit has no recovery; snapshot idempotency is absent.

**Next concrete action:** complete remaining report/export and JSON snapshot consumers, then produce the full relationship matrix and consolidated evidence-backed remediation decision package. Do not implement source/schema changes during audit.

## WP-SI02 relationship matrix checkpoint — 2026-12-19

Read `WP-SI02_RELATIONSHIP_MATRIX.md` before continuing. It is the first-pass relationship map for all 28 manifest tabs / 421 fields.

Preserve the approved rules: Project→Module→Activity→Task with direct Module→Task allowed; Schedule_Dependencies is canonical for Task dependencies; Progress_Updates has three exact target combinations; Project_Assignments is current user/project membership; employee/person names are not automatically User FKs; Project Controls/Team_Workload optional WBS references remain unvalidated by generic save; Procurement/Financial aliases remain no-guessing; baseline/client deck/audit/snapshot JSON or polymorphic fields are historical embedded references; PORTFOLIO is explicit scope, not a Project FK; workbook-only Roles and Import_Export_History remain uncertain.

**Next concrete action:** complete the remaining field-level writer/reader trace and external/manual consumer review across every tab, reconcile against import/export/backup/restore/report/digest/snapshot paths, then prepare a consolidated evidence-backed remediation decision package. No code/schema remediation until approved.

## WP-SI02 Schedule Risk and aggregate consumer audit — 2026-12-19

Read `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

Critical items to preserve:
- Schedule Risk date/status names do not match schema-v2 fields for Activity, Milestones, Deliverables and Permits; it reads Activity but not Task. It can produce false zero overdue/due-soon counts and omit Task deadlines.
- Alert Thresholds reads Delivery_Status while physical Procurement fields retain distinct Manufacturing_Status and Logistics_Status. No alias is approved.
- Phase 11/14/15/18/19/12 safe readers swallow read/schema failures as empty arrays, causing possible false zero dashboards/alerts/digest/snapshot/exports.
- Project Overview and Portfolio are better aligned to current schema fields and generally propagate direct read failures.

**Next concrete action:** prepare a consolidated defect-to-field-to-consumer register and evidence-backed decision package. Do not implement fixes until the complete audit and decisions are reviewed.

## WP-SI02 consolidated defect register checkpoint — 2026-12-19

Read `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md` before any implementation planning. It contains 20 provisional findings with affected fields, source consumers, priorities, evidence, test gaps and proposed decisions.

Next action is to prepare a separate remediation decision package. Keep source/schema changes blocked until the user explicitly approves the package. Do not interpret the register's proposed responses as authorization.

## WP-SI02 decision package — draft for approval (2026-12-19)

Read `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md` and `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`.

The remediation package contains 16 proposals D01–D16, implementation sequence and source-only tests. It is **not approved**. Existing SI01 approvals do not transfer to WP-SI02. Do not implement any proposal until the user explicitly approves the full package or a clearly identified subset.

Continue only on the approved branch and retain the zero-cost/no-live-data/no-deployment/no-merge boundaries.

## WP-SI02 approved implementation pass 01 — continuation checkpoint (2026-12-19)

Read `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`, `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md`, `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`, `WP-SI02_RELATIONSHIP_MATRIX.md`, `ROADMAP.md`, `DEVELOPMENT_STATUS.md` and `SESSION_HANDOFF.md` before continuing.

User approved all D01–D16. Source implementation pass 01 is committed on the same branch. WP-SI02 CI passed at `832a2a4b9d10326e5004cf96bde1a377434b133b`. The existing Project Progress/Client Presentation and WP-SI01 Consolidated workflows had failures due to stale test mocks; the mocks are updated. **Next action: trigger and inspect the full existing workflow set after those harness updates.**

Preserve these boundaries:
- Activity has Baseline_Finish_Date and Actual_Finish_Date only; it has no Forecast_Finish_Date. Task has forecast/baseline/actual finish fields.
- D10 remains partial: 25-table import is not a full 28-tab restore. Do not describe it as full restore.
- Start Fresh clears the 19 core operational tabs plus any present Escalations, PMO_Snapshots and Client_Presentations; preserves Users/Auth/Permissions/Settings/Audit and workbook-only Roles/Import_Export_History; Client Presentation tokens are revoked by clearing that table. It backs up first and journals per-table progress. Never execute it during source audit.
- SI02-F20 (unknown CSV dataset key fallback) is outside approved D01–D16 and remains deferred; do not implement without a separate approval.
- External/manual workbook consumers remain uncertain.

Continue only on `pms-modernization/workspace-actions-and-compact-forms`, free tools only. No live Sheets, identity/roles, browser acceptance, email, trigger execution, backup/import/restore/Start Fresh, deployment, merge, paid services or destructive tests.

## WP-SI02 continuation — final CI rerun passed (2026-12-19)

Read `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`.

Final source/mock CI status:
- WP-SI01 Consolidated Regression run 50490145974: success.
- Project Progress / Client Presentation Security Regression run 50490146021: success.
- WP-SI02 Source Integrity Regression run 50489830696: success.

The next concrete action is to close the residual evidence/documentation gates: external/manual workbook consumer review (mark unknowns explicitly where no workbook evidence exists), D10 restore-scope gap (25-table importer is not a 28-tab restore), and deferred SI02-F20. Do not implement SI02-F20 or expand the 28-tab restore scope without separate approval. Preserve no-live-data/no-deployment/no-merge/free-tool boundaries.



## WP-SI02 exit-gate continuation — 2026-12-19

Before continuing, read `WP-SI02_EXIT_GATE_AUDIT.md`, `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`, `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md`, `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`, `ROADMAP.md`, `DEVELOPMENT_STATUS.md` and `SESSION_HANDOFF.md`.

Current position: approved D01–D16 source implementation is complete; final source/mock cross-suite CI reruns passed (runs 50490145974, 50490146021 and 50489830696). WP-SI02 remains In Progress for three residual gates: external/manual workbook consumers are Unknown; D10's 25-table importer is not a full 28-tab restore; SI02-F20 is deferred and unchanged because it was not included in D01–D16 approval.

Keep all work on `pms-modernization/workspace-actions-and-compact-forms`, free tools only. Do not change the 28-tab/421-field manifest, extend restore scope, alter unknown dataset-key behavior, rewrite historical data, access or mutate live Sheets, run backup/import/restore/Start Fresh, send email, execute triggers, deploy or merge without the applicable explicit approval. Do not start WP-SI03 until WP-SI02 receives a recorded exit decision or the programme owner explicitly changes the sequence. Treat unverified external/manual consumers as Unknown, not absent.


## WP-SI02 D17/D18 proposal review — 2026-12-19

Read `WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md` and `WP-SI02_EXIT_GATE_AUDIT.md`. D17 (full 28-tab application-owned restore) and D18 (scoped CSV unknown-key/read-availability contract) are proposals only. Do not implement until explicit user approval. Preserve workbook-only Roles and Import_Export_History; do not infer missing optional tabs mean empty/delete; unknown dataset keys must not be silently redirected to Projects. External/manual workbook consumers remain Unknown. Keep WP-SI02 In Progress and do not start WP-SI03 until a formal WP-SI02 exit decision or explicit programme sequence change.


## WP-SI02 D17 / D18 implementation handoff — 2026-12-19

The user explicitly approved both D17 and D18. Read `WP-SI02_EXIT_GATE_AUDIT.md`, `WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md`, and `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md` before the next step.

**D17 source implementation:** full restore now covers all 28 schema-v2 application-owned tabs / 421 ordered fields. Escalations, PMO_Snapshots and Client_Presentations are included; a missing optional application tab on source or destination blocks. Workbook-only Roles and Import_Export_History and unrelated destination tabs are preserved. Full backup is re-opened through Drive before writes. Per-tab start/completion audit events, RST operation IDs, backup references, exact completed/attempted tab, stage and DO NOT RETRY response are provided. The restore is sequential/non-atomic. New explicit Restore API endpoints exist; former Import API names remain compatibility aliases.

**D18 source implementation:** only exact `portfolio`, `workload`, `procurement`, `financials` dataset keys are accepted. Unknown/padded/case-mismatched keys are rejected before reads. Valid empty exports remain successful. Read/schema/permission errors are surfaced. CSV serialization precedes success audit; audit failure returns explicit uncertain non-download status.

**Source/mock verification at checkpoint `606693af12dc5ecf1a526373c57b32ac4e19664d`:** WP-SI02 run 50493238453 (126/126); Database Import Preflight run 50493238509 (14/14); WP-SI01 Consolidated run 50493238477 (230/230); Project Progress/Client Presentation Security 50493238441; WBS Consumer Parity 50493238408; WBS Leaf 50493238375; Dependency/Archive Recovery 50493238366; Weekly Report Contract 50493238473 — all successful.

No live Google Sheets/Drive operations, backup/import/restore/Start Fresh, Apps Script runtime, browser/identity acceptance, triggers, email, deployment or merge occurred. External/manual workbook consumers remain Unknown. Keep WP-SI02 In Progress and do not start WP-SI03 until a formal WP-SI02 exit decision or explicit sequence change. Continue on `pms-modernization/workspace-actions-and-compact-forms`, free tools only.



## Latest WP-SI02 consumer-integrity continuation — 2026-12-19

The programme owner confirmed No for each external/manual consumer category: Excel workbooks, scripts/automations, dashboards/reports, manual copying/reporting, and external use of workbook-only `Roles` / `Import_Export_History`. Additional details were blank. Record this as **user-confirmed: no known external consumers**.

A bounded repository audit at branch HEAD `e7db6403234b67733bb28f17f6a6dd4374a36032` inspected `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, and `Presentation.html`. Spreadsheet I/O is server-side; HTML uses Apps Script APIs; no app reader/writer path for `Roles` or `Import_Export_History` was found. No external account or live workbook was inspected.

D17/D18 are approved and implemented; old text saying D10's 25-tab scope and SI02-F20 remain open is superseded. Next: reconcile and update the WP-SI02 exit audit and present a formal exit recommendation. Do not start WP-SI03 until a formal exit decision is recorded. Continue on `pms-modernization/workspace-actions-and-compact-forms`; free tools only; no live Sheets/Drive, deployment, merge, paid service or destructive operation.


## Current continuation state — WP-SI02 closed; WP-SI03 active (2026-12-19)

The programme owner formally approved WP-SI02 closure at the documented source/mock acceptance level. Treat WP-SI02 as **CLOSED**. The closure audit is WP-SI02_EXIT_GATE_AUDIT.md. Do not reopen its completed scope absent new evidence.

Current work package: **WP-SI03 — Scheduling & Gantt Standardization (IN PROGRESS)**. Before further work, read ROADMAP.md, SESSION_HANDOFF.md, DEVELOPMENT_STATUS.md, this continuation prompt, and WP-SI03_SCHEDULING_GANTT_AUDIT.md. Continue on branch pms-modernization/workspace-actions-and-compact-forms only.

Next action: continue SI03-A source inventory across schedule-bearing fields, APIs, Gantt UI, schedule-risk/report consumers and date/duration helpers; build the schedule rule matrix and gap register. Do not change application source until the source-to-consumer matrix and evidence-backed gaps are complete. Preserve all established hierarchy, IDs, headers and compatibility semantics.

Free tools only. No paid services, billing changes, live Sheets/Drive mutation, production data, runtime/browser/identity acceptance, deployment, merge, trigger/email execution or destructive tests. WP-SI04 remains blocked until WP-SI03 formal closure.


## WP-SI03 continuation details — 2026-12-19

WP-SI03 is active. Read WP-SI03_SCHEDULING_GANTT_AUDIT.md and WP-SI03_SCHEDULE_RULE_MATRIX.md. SI03-A initial source mapping is complete for the primary APIs/UI/report consumers listed in those files, but the complete writer/reader and import/restore trace remains open.

Current gap register: SI03-G01–G14. Do not treat source observations as business decisions. Do not change forecast fallback, duration validation, lag precision/range, timezone/date parsing or Gantt tick formatting until the intended contract and cross-consumer impact are documented. Next trace import/restore date validation and all report/presentation paths, then complete Gantt date axis/dependency mapping and propose evidence-backed resolutions. No application source change has been made under WP-SI03. WP-SI02 is CLOSED; WP-SI04 remains blocked.


SI03 gap register is now SI03-G01 through SI03-G17 (not only G01–G14). New G15–G17 cover import/restore schedule validation parity, Project forecast completion fallback and Project actual-date response omissions. Continue the audit docs as the authoritative current inventory. No application source code changes have been made under WP-SI03; do not implement until full consumer trace and semantics are documented.


## WP-SI03 approved progress-measurement standard — 2026-12-19

The programme owner approved the integrated Project Controls Framework: quantity-based physical progress as preferred default; weighted milestone/step measurement for staged work; evidence-based manual percentage as a controlled exception; Level of Effort (LOE) only for genuine time-phased support work; separate roll-up weighting; weighted WBS aggregation; distinct Planned Progress, Physical Actual Progress, schedule performance and EVM; baseline/status-date/date-calendar governance; and integrated monitoring/reporting controls.

Created `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` as the binding target design. Important source finding: the current Project `Progress_Method` combines multiple concepts. Quantity-Based Accomplishment derives Task progress from quantities; Manually Approved WBS Weights controls sibling allocation; Approved Activity Weights uses existing WBS weights; Duration-Based Weighting uses Baseline_Duration as a roll-up weight basis and does NOT calculate elapsed-time physical progress. The target design explicitly separates execution-level measurement method from roll-up weight basis and preserves legacy behavior through a compatibility adapter.

Current physical schema constraints: Task has Target_Quantity, Actual_Quantity and Unit_Of_Measure; Activity and Module do not. Task has Activity_Weight; Activity/Module use WBS_Weight. Progress_Updates is an evidence/approval record. Do not imply quantity or milestone measurement is already supported at every hierarchy level, do not add schema fields without a field contract and migration/restore compatibility review, and do not treat Project Milestones as WBS execution children without an explicit relationship design.

**Next:** complete the source-to-consumer and legacy compatibility matrix for measurement methods, weight bases, LOE, Progress_Updates, WBS roll-up, EVM and reports; then define minimum API/schema changes and tests before application source implementation. No WP-SI03 application source change is made by this documentation increment. Continue on the same branch; WP-SI04 remains blocked. No live Sheets/Drive, deployment, merge, paid service, trigger/email execution or destructive test.


## WP-SI03 progress consumer parity checkpoint — 2026-12-19

The source-to-consumer trace now includes SI03-G28 and SI03-G29. Client Presentation generation reads raw Task `Actual_Progress` rather than the shared effective quantity-derived projection used by Project Overview/Gantt. The Progress Log data API filters candidate Tasks and displays raw `Actual_Progress`, so a quantity-derived-complete Task may remain selectable and display inconsistently. Both are confirmed source-level consumer parity gaps and must be included in regression coverage. See `WP-SI03_SCHEDULING_GANTT_AUDIT.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`.

Current SI03 findings: G01–G29. No application source/schema behavior has changed. Continue the remaining PMO/Portfolio/financial and export trace, then finalize the minimum compatibility/schema proposal before source implementation.

## Latest continuation checkpoint — 2026-12-19

The programme owner has approved the integrated progress measurement/project-controls standard. The branch source audit now records SI03-G01–G33. Latest additions: Portfolio average is an equal-weighted mean of project actual percentages; Executive Dashboard and PMO snapshots are not EVM; schedule baseline snapshots do not freeze progress policy or time-phased financial baseline; Weekly Reports are historical submitted snapshots; Project Overview and Gantt combine stored parent percentages with effective Task projections.

Before implementation, define a backward-compatible additive contract separating execution-leaf measurement method from roll-up weight basis, freezing the approved policy/weights in a baseline revision, defining a status/data date, and preserving historical Weekly Report/PMO/schedule-baseline semantics. Do not infer PV/EV/AC from aggregate budget, actual spend, commitments or forecast cost. Continue full source trace for schema setup/repair, import/restore, permission/audit boundaries and report/export consumers. WP-SI03 schema/progress source implementation is underway under the approved 2026-12-20 contract. Keep the same single branch, zero-cost limits, no merge/deployment/live Sheets/Drive/browser/identity/trigger/email/destructive operations, and keep WP-SI04 blocked until formal SI03 closure. WBS-LEAF-05 remains separately tracked.


## WP-SI03 Gantt tick correction — 2026-12-19

SI03-G11 has been corrected at source level in `index.html`: Gantt tick labels now format local year/month/day components rather than converting local midnight to a UTC ISO date. Added a deterministic positive-UTC-offset boundary regression. CI on exact tested checkout `0e8d4e61439572353d2df237f1b5224af45e4090`: WBS Leaf Regression run 50508489948 **96/96 passed**; WBS Consumer Parity run 50508490004 success; WP-SI01 Consolidated Source Regression run 50508489978 success. Browser and actual Apps Script runtime timezone acceptance remain Not Tested.

The schema/API proposal `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` is prepared for review. No schema change or progress-method behavior change has been made. The next implementation gate is approval of the seven proposed additive fields and compatibility rules; full EVM remains separately phased because time-phased PV and WBS-linked dated actual-cost data are not present in the current schema.

## Latest WP-SI03 continuation instructions — 2026-12-19

- The G11 Gantt tick timezone correction is already implemented and verified by WBS Leaf Regression 96/96 at tested checkpoint `0e8d4e61439572353d2df237f1b5224af45e4090`, plus successful WBS Consumer Parity and WP-SI01 consolidated regressions. Do not duplicate it.
- SI03 source findings are G01–G36. Read `WP-SI03_SCHEDULING_GANTT_AUDIT.md`, `WP-SI03_SCHEDULE_RULE_MATRIX.md`, `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`, `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` and `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` before the next change.
- The seven-field schema/API proposal was approved on 2026-12-20 and is implemented at source level. Continue final review/testing; do not add fields beyond the approved seven without a new decision. LOE remains disabled until a real time-phased earning profile/calendar is defined; full EVM remains phased because PV/EV/AC sources are not present.
- The earlier `WP-SI03_PROGRESS_DATA_API_COMPATIBILITY_PROPOSAL.md` is superseded by `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md`.
- WBS-LEAF-01–06 and WP-UX01–06 remain closed/frozen. Keep WP-SI04 blocked. Same single branch, zero-cost, no merge/deployment/live Sheets/Drive/browser/identity/trigger/email/destructive tests.

## Latest continuation instructions — 2026-12-20

The seven-field `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` was explicitly approved by the programme owner on 2026-12-20. Proceed with its implementation; do not ask for approval again and do not add fields beyond the approved seven without a new decision.

Read these first: `ROADMAP.md`, `SESSION_HANDOFF.md`, `DEVELOPMENT_STATUS.md`, `WP-SI03_SCHEDULING_GANTT_AUDIT.md`, `WP-SI03_SCHEDULE_RULE_MATRIX.md`, `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`, `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`, and `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md`.

Schema v3 source is 28 application-owned tabs / 428 ordered fields. Seven new fields are already wired through the schema, additive migration source, schema-v2 restore mapping, Project/Activity/Task/Progress_Updates APIs, forms, baseline metadata and major progress consumers. No live spreadsheet migration/restore has been executed. LOE remains disabled; full EVM is deferred.

Next: finish the source-to-consumer audit for remaining raw/stale progress and roll-up weight consumers, including reports/exports/Portfolio/PMO; inspect every approval/baseline capture partial-failure path; close remaining tests after any source change; then update the SI03 exit audit and formal closure decision. Do not start WP-SI04 until SI03 closes.

Regression runs currently green are recorded in ROADMAP.md and SESSION_HANDOFF.md. The source tests do not replace live Sheets/Drive, Apps Script runtime, browser or identity/role acceptance, which remain excluded. Continue on the same single branch, use free tools only, and do not merge, deploy, execute live triggers/email or run destructive operations.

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


## WP-SI04 latest continuation override — 2026-12-20

This section supersedes older continuation text above that says WP-SI04 is blocked or that SI03 is still the active milestone. The owner previously accepted WP-SI03 closure limitations and WP-SI04 is now active.

**Current work:** WP-SI04 Progress Measurement & Calculation Governance, SI04-F10 baseline/weight governance.

**Owner decision already approved:** all structural parent changes require WBS_Schedule approval before mutation and a new baseline revision after successful Project roll-up:
- Activity moved to another Module.
- Task moved to another Module or Activity.

**Implemented on the sole working branch** pms-modernization/workspace-actions-and-compact-forms:
- Code.gs: approval checks and baseline capture in apiSaveSubWbsLocked_ and apiSaveActivityLocked_.
- tests/wbs_consumer_parity.test.js: regression assertions for pre-write approval, baseline capture and retained manual-weight deferral.
- WP-SI04_CALCULATION_RULE_AND_EDGE_CASE_MATRIX.md: approved policy and implementation record.

**Exact tested source commit:** a35729cc69b28babf4f7c8cb7f549dddaa0b7639.
- WBS Consumer Parity run 50568317691: 135/135 passed.
- WP-SI01 Consolidated Source Regression run 50568317653: 265/265 passed.
- Both are Node source/mock regressions only.

**Pull request:** #109, remains Draft, open and unmerged. Do not merge or deploy. Keep main untouched.

**Next actions:** continue SI04-F10 edge-case review for combined parent/weight changes, baseline capture uncertainty and reconciliation. Then complete remaining SI04 calculation/consumer audit and prepare the WP-SI04 exit-gate evidence. Preserve manual weighting's approved-recalculation deferral. Do not claim operational acceptance.

**Operating boundary:** same single branch; zero-cost tools only; no merge, deployment, live Sheets/Drive, Apps Script runtime, browser identity/role, live trigger/email, or destructive test.


## SI04-F10 implementation refinement — structural reparent precedence (2026-12-20)

A source review identified an interaction between the newly approved structural-reparent baseline rule and the pre-existing manual-weight-only recalculation deferral. If both changes were submitted together, the prior condition could skip Project roll-up and defer the structural baseline, contrary to the approved requirement.

**Correction:** manual weight-only edits still defer until explicit approved recalculation. When a save also reparents an Activity or Task, the structural change takes precedence: it forces Project roll-up and, after successful roll-up, baseline revision capture. This applies to Activity-to-Module and Task-to-Module/Activity moves.

Regression coverage added for both save paths. Exact-head CI for the new source/test commits is pending; do not treat the earlier green 135/135 and 265/265 run as verification of this refinement.


## SI04-F10 exact-head verification update — 2026-12-20

The reparent governance refinement is now source-regression green.

**Implemented controls:**
- Activity reparent and Task Module/Activity reparent require WBS_Schedule approval before persistence.
- Structural reparent takes precedence over manual weight-only deferral: it forces Project roll-up and baseline capture after successful roll-up.
- Task reparent preflight simulates the target parent assignment and validates manual Module allocations, Module child Activity/direct-Task allocations, and Activity Task allocations before writing.
- Activity reparent preflight now recognizes the configured roll-up basis as well as legacy Progress_Method.
- Manual weight-only edits retain their existing approved-recalculation deferral.

**Exact verification:**
- Code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349.
- Regression test commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity run 50568709029: 136/136 passed.
- WP-SI01 Consolidated Source Regression run 50568708973: 266/266 passed.
- WP-SI03 Progress Measurement Contract run 50568691254: 11/11 passed.
- WP-SI02 Source Integrity run 50568691334: 151/151 passed.
- Additional green suites on the code commit: Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

These are zero-cost Node source/mock tests only. Runtime/browser/live Sheets/Drive/identity/role/production acceptance remains untested. PR #109 remains Draft/open/unmerged; main is untouched.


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


## Current continuation state — 2026-12-20

The owner approved the change-aware baseline revision policy. Implementation is committed on pms-modernization/workspace-actions-and-compact-forms (PR #109 Draft/open/unmerged): Code commits d903efe252ef1bd1e2404ddb810ca2ebd3285d5e and d3f686ad4c18ef11d453258d4bdbd7051ab709ab; regression commit acd52b01127b3321d3afee0ccc21abd76eb499bd. No duplicate revision for unchanged recalculation; revisions for baseline-defining changes; detect deferred manual weight changes; exclude actual progress/status/timestamps; initial baseline creation; fail closed for malformed latest snapshot; explicit manual capture preserved. New baseline snapshots include project schedule baseline/planned dates. First action next session: check exact-head CI run 50570389735 and test results, correct failures on same branch, rerun, then refresh WP-SI04 exit evidence. Keep PR Draft/unmerged, main untouched, zero-cost only, no deployment/live Sheets/Drive/browser/identity acceptance.


## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## Current continuation state — 2026-12-20 final source review

SI04-F13 owner-approved implementation is on the active branch; final baseline source review complete. Snapshot covers Project progress config/schedule, Module/Activity/Task rows and active dependencies; separate finance/risk/issue/resource/procurement tables are explicitly out of scope for this progress/schedule baseline. Expanded test commit ece1bcd3cece4c3b86b930b9f4f818258de136b6 passed WP-SI01 270/270 (50571309424) and WBS Consumer Parity 140/140 (50571309429). WP-SI04 awaits owner's formal closure decision. Operational Apps Script runtime/browser/live Sheets/Drive/identity/role acceptance remains excluded residual risk. Keep PR #109 Draft/open/unmerged; main untouched; same branch only; zero-cost tools; no deployment.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.


## Current WP-SI05 execution instruction — 2026-12-20

Read `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md` first. Continue the source-only audit of Progress Log lifecycle, approval/application integrity, Weekly Report snapshot provenance, Project Overview weekly narratives, Portfolio/Executive Dashboard/PMO consumers and CSV/print/export parity. Inspect all writer/reader call sites, import/restore and audit/partial-failure paths. Build an evidence-backed gap register and deterministic test plan before source changes. Preserve SI03/SI04 progress measurement and baseline contracts. Do not treat Progress Logs as current progress, rewrite historical reports, add schema/header changes, or change approval/permission semantics without a documented case and owner approval. Same branch, zero-cost, no merge/deployment/live data/runtime/browser/identity/trigger/email/destructive operations.


## WP-SI05 continuation update — 2026-12-20

WP-SI05 audit: `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md`. Completed source-only remediation F01/F09/F10/F11/F12; focused CI 50572442958 passed 7/7, and eight affected/existing regression workflows passed on source head 1f8f083. Continue on the same branch. Next, seek owner policy decision on F02–F04: (a) only dedicated review API can set Approved/Rejected; (b) all reviewed Progress Logs are immutable for all roles, corrections use a new linked/superseding log; (c) a log already applied cannot be rejected without separately approved compensating correction, never silent rollback. Then proceed with F05 Weekly Report write/delete partial-failure recovery and F06/F15 preserving original submitter/submission timestamp. F07/F08/F13 require retention/reporting-calendar policy. Do not change high-impact business semantics or schema without owner approval. No live data, deployment, merge, paid service or operational acceptance.


## WP-SI05 owner-approved lifecycle controls — 2026-12-20

Owner approved F02–F04. Implemented review-only status transitions (save API always sets Submitted), immutable reviewed logs for all roles, new correction logs linked to reviewed originals using [Correction of LOG-ID] in Notes, and prohibition on rejecting a log with a successful APPLY_PROGRESS_LOG audit event. UI actions now appear only for Submitted logs. Seven focused tests passed in run 50573273129 (job 156049871162; head de409b364131aab0f773848cf4c357c365a018ae). Continue on the same branch with F05 Weekly Report transaction/recovery, F06/F15 attribution and chronology, then F07/F08/F13 retention/calendar/snapshot policy. No schema migration, live operations, deployment, paid tools or merge. WP-SI05 remains open.


## WP-SI05 verified Progress Log governance checkpoint — 2026-12-20

F02–F04 are implemented per owner approval: save API always forces Submitted; reviewed logs are immutable for all roles; corrections are new logs referencing reviewed originals in Notes as [Correction of LOG-ID] with same project and WBS scope; applied logs cannot be rejected; no speculative rollback. UI no longer exposes status selection or submitter override. Lifecycle regression 8/8 passed (run 50573662748, job 156051070572, test head c9db8a6fcb7098732f7cfb7c2fc68ffee2a1f320). Nine affected suites passed on source head 7e4816c20615ded9db56b111e58ba45d2bfe0328 (runs 50573650755, 50573650775, 50573650768, 50573650839, 50573650756, 50573650753, 50573650754, 50573650769, 50573650752). Continue with F05 Weekly Report transaction/recovery and F06/F15 submission provenance, then F07/F08/F13. Keep one branch, no schema migration, live operations, deployment, paid tools or merge. WP-SI05 remains open.


## WP-SI05 continuation — 2026-12-20

F02–F05 implemented at source level. Progress Log lifecycle suite 8/8 (run 50574126751); Weekly Report mutation recovery suite 6/6 (run 50574126725). Weekly Report API save/delete share a script lock; partial failures re-read state and attempt a secondary reconciliation audit, preserving the original error; delete invalidates cache; no speculative retry or restore. Weekly Report Contract 50573958996, SI01 50573959000 and SI02 50573958986 passed on head bef9205. Next focus F06/F15 immutable original submitter/submission date and update chronology, then F07 retention and F08/F13 reporting calendar/snapshot provenance/duplicate identity. Lock covers only these API endpoints, not manual edits/external integrations; secondary audit is best effort. No schema migration, live operation, deployment, paid service or merge. WP-SI05 remains open.


## Latest owner-directed continuation — 2026-12-20

Continue **WP-SI07 — Frontend–API–Process Flow Alignment Audit** first. The programme owner explicitly reassigned the original WP-SI07 scope to **WP-SI08**, deferred unchanged and not started. This is a superseding scope decision over older text stating that the fixed programme ended at WP-SI06 or that no WP-SI07 should be introduced. Do not revive the older restriction.

Read WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md first. Continue on branch pms-modernization/workspace-actions-and-compact-forms and PR #109 (Draft/Open/Unmerged); do not create a branch, merge or deploy.

Audit baseline: ebb092de9b8c2072eacdb6360b1acc110e2024b3. Initial inventory found 69 unique allowlisted dashboard API methods with matching server definitions and recorded SI07-F01 through F05. The audit remains IN PROGRESS until the request/response, permission, schema and process matrix is complete and each finding has an owner disposition. Do not change application source or behavior without separate approval.

Keep these boundaries:
- WP-SI08 remains deferred. Do not invent or revise its original scope; carry it forward intact from the prior owner-approved scope record when authorized.
- WP-FIN01 Workstream B remains separate; do not decide or implement currency/EVM policies inside SI07.
- Preserve the schema-v5 fail-closed Finance/Procurement write gate.
- No live Sheets/Drive, account/role, restore, deployment, merge, paid service, trigger/email or destructive operation.
- Report source/mock evidence only; never imply Apps Script runtime, browser or production acceptance.
- Tie all tests to exact tested commit SHAs and retain operational residual risks.

The next audit pass should complete form payload-to-server signature/validation maps for the remaining domains, compare API outputs with screen fields and report consumers, verify permission-dependent screen paths, and reconcile every finding with prior closed packages before proposing bounded corrections.


## WP-SI07 call-expression verification update — 2026-12-20

Static RPC scan: 77 frontend .api*() invocations (including dispatcher calls), 69 distinct private dashboard API methods. All 69 have backend definitions and are allowlisted. No required-argument arity mismatch; two calls omit only trailing optional/defaulted arguments (Progress Log applyToSchedule and user-status audit reason). Do not treat this as completion of the full field-level contract audit. Continue mapping payload fields, defaults, server validations, permissions, response shapes, schema compatibility and process outcomes. Read WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md.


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

No database header/schema, stored data, permission matrix, Progress Log approval policy, financial/currency policy or new user-facing capability was added. F02 and F03 remain unresolved/deferred. The full SI07 request/response, field, schema, permission and process-flow matrix is not yet complete; WP-SI07 remains IN PROGRESS. WP-SI08 remains deferred and unchanged.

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


## Latest WP-SI07 continuation override — PMO digest findings (2026-12-20)

Continue WP-SI07 on `pms-modernization/workspace-actions-and-compact-forms` in `vryburanfh-prog/PMS-VRY`. Read the actual branch HEAD before edits; the last verified HEAD was `4b74043e177f474c0c7da56d66a578bc9a34942b`. PR #109 remains Draft/open/unmerged; main untouched.

F01/F04/F05 were owner-approved, implemented and regression-verified as recorded in the WP-SI07 audit. The latest read-only PMO digest trace added:
- F06: frontend dispatch success predicate expects `recipients[]`, but backend returns `recipientsCount` with `status: SENT` and `dispatchId`.
- F07: preview uses current alert/schedule options, while manual and scheduled server-side rebuilds use default options; client textarea body is intentionally ignored by the server.
- F08: manual and scheduled dispatch paths have no stable idempotency/serialization guard; current trigger UID validation only rejects stale triggers.

These are findings only; do not change behavior until owner approval. Preserve server-side digest reconstruction and permission checks. F02/F03 remain dependent on WP-FIN01. Continue the remaining frontend/API field-level contract audit and document evidence. WP-SI08 remains deferred. Zero-cost only; no new branch, merge, deployment, live Sheets/Drive, email/trigger execution, destructive testing or operational acceptance.


## Latest WP-SI07 continuation override — cross-module mutation findings

Continue on the existing branch only. F09: Project Controls, Team Workload, Weekly Report, Procurement and Financial delete paths use generic success-only responses; UI does not verify deleted identity, and recovery semantics differ. F10: Project Controls and Team Workload mutation sequences do not serialize the complete ID allocation/validation/write/audit lifecycle. The shared append/update helpers lock only individual writes; `generateNextId_` itself is unlocked, so simultaneous creates can plausibly allocate the same ID. These are source-level findings only; do not implement without explicit owner approval. Preserve module-specific rollback/partial-failure behavior. F01/F04/F05 remain implemented; F02/F03 remain WP-FIN01 dependencies; F06–F08 are digest findings. WP-SI07 stays active; WP-SI08 deferred. Zero-cost only; no merge, deployment, live Sheets/Drive, email, trigger or production operations.


**Latest WP-SI07 checkpoint (2026-12-20):** B12 added F14–F16 (digest-trigger state/cleanup visibility, blank hour normalization, and Client Presentation selection truncation). B13 confirmed 75 direct call expressions across 71 private APIs, all defined and allowlisted, and found F17: `refreshUsersList()` has no failure callback for its `apiGetBootstrapData()` refresh. F14–F17 await owner disposition; no code changes have been made for these findings. Continue exact nested response-property and schema-v7 crosswalk work. WP-SI07 is ACTIVE / IN PROGRESS; WP-SI08 is the deferred original scope.


**Latest B14 continuation note:** F18–F21 are now recorded: Gantt quick-update malformed-success acceptance; Project-scope confirmation gaps in WBS/Progress Log/baseline mutations; digest reconciliation key/status confirmation; and typed success validation for schema migration/Start Fresh. F14–F21 await owner disposition. Continue exact per-method nested response/schema reconciliation; do not implement these findings before approval.


## WP-SI07 continuation — B15 API argument parity recheck (2026-12-20)

- Rechecked the current 75 direct private API call expressions against the 71 server method signatures across Code.gs, DigestDispatchLedger.gs and Security.gs.
- Confirmed all 71 methods are defined and allowlisted; no excess arguments and no missing required arguments were found. Two trailing optional/legacy arguments are omitted: unused applyToSchedule on apiSaveProgressLog and optional audit reason on apiToggleUserStatus (server default applies).
- This confirms method/signature arity only. Full nested response-property and exact schema-v7 field crosswalk remains open. F14–F21 await owner disposition; no code or tests changed.
- Continue WP-SI07 on the same branch; WP-SI08 remains the original WP-SI07 scope, deferred unchanged. Do not close WP-SI07 until the remaining response/schema crosswalk, owner dispositions, focused regressions and exit review are complete.


## WP-SI07 — Approved F14–F21 remediation implementation checkpoint (2026-12-20)

The owner approved all eight findings F14–F21. Bounded source/UI corrections have been implemented on the existing development branch; focused regression coverage was added and wired into the API Dispatcher Contract workflow. This section supersedes earlier statements that F14–F21 awaited owner disposition.

Implemented:
- F14: Digest status counts only the configured trigger UID; stale matching triggers are reported separately and cleanup warnings are shown to administrators. The configured trigger UID is not exposed in the UI response.
- F15: A blank trigger-hour input maps to the documented default 08:00; explicit 0 remains valid.
- F16: Client Presentation selection is visibly capped at 200 WBS items; the server rejects payloads above 200 instead of silently truncating them.
- F17: User-list refresh now has a failure callback that distinguishes a confirmed status mutation from a failed list refresh.
- F18: Gantt quick-update requires explicit success, the exact Activity_ID or leaf Activity Sub_WBS_ID, matching Project_ID and the correct roll-up response field (rollSummary for Task quick-update; rollupSummary for leaf Activity progress).
- F19: WBS archive/delete typed responses now include Project_ID; the UI checks Project scope for archive/delete, Progress Log review and baseline capture.
- F20: Digest reconciliation returns Request_Key; the UI requires exact Request_Key, requested resolution status and a nonblank Dispatch_ID.
- F21: Schema-v7 migration and Start Fresh UI handlers fail closed on malformed/unknown success responses. Start Fresh's typed success now includes backupId, which the UI verifies with operationId, backupUrl, clearedTabs and counts.

Implementation commits: 952baea7583a7292d7da23c36096cd7d1927a0cf and fd7445c3a6de2f710ebb566f4ea274bbbb9075fc; focused test/workflow commit: e163847fe9b1d6b66450ce3efd199c77847e3771.

The new tests/wp_si07_f14_f21_regression.test.js covers the eight finding groups and is included in .github/workflows/api-dispatch-contract.yml. Exact-head CI is currently pending; do not mark the remediations regression-verified until the focused workflow and relevant existing workflows finish successfully on the exact tested head. The branch remains PR #109 Draft/open/unmerged; main remains untouched. No deployment, Apps Script runtime, browser, live Sheets/Drive, trigger execution, email dispatch or paid service was used.

WP-SI07 remains ACTIVE / IN PROGRESS. Full nested response-property coverage for all 71 private dashboard APIs and the residual exact schema-v7 form/header crosswalk remain open. WP-SI08 remains DEFERRED / NOT STARTED and retains the original WP-SI07 scope.


## WP-SI07 F14–F21 exact-head regression verification (2026-12-20)

The focused F14–F21 regression suite was added to the API Dispatcher Contract workflow. The first run exposed a missing Administrator-context stub in the F14 isolated test fixture; the fixture was corrected and the full workflow rerun. The corrected exact tested commit is 62381e122934156803279e31f05a8626171c193d.

Successful GitHub Actions evidence on that exact commit:
- API Dispatcher Contract Regression: run 50636399818 — success (includes tests/wp_si07_f14_f21_regression.test.js).
- Progress Log Lifecycle Governance Regression: run 50636399811 — success.
- Weekly Report Mutation Recovery Regression: run 50636404136 — success.
- Progress Log Lifecycle Governance Regression: run 50636404121 — success.
- Weekly Report Contract Regression: run 50636404147 — success.

The initial API Dispatcher run on e163847fe9b1d6b66450ce3efd199c77847e3771 failed only because the F14 test fixture omitted isPhase17Admin_; the fixture was corrected and the exact-head rerun passed. Do not treat this as an application-code failure. These are Node.js source/mock tests, not Apps Script runtime, browser, live spreadsheet, trigger execution or email-delivery acceptance.

Latest exact source/test head: 62381e122934156803279e31f05a8626171c193d. Latest branch head after documentation-only updates: 0e27343538679014886e7e31b9d03a1f62b16c90. PR #109 remains Draft/open/unmerged; main is untouched. WP-SI07 remains ACTIVE / IN PROGRESS pending the remaining 71-method nested response-property review, exact schema-v7 form/header crosswalk and final exit review. WP-SI08 remains DEFERRED / NOT STARTED.


## WP-SI07 continuation — B16 nested response audit (2026-12-20)

- Rebuilt the current frontend API inventory: 75 direct invocation expressions / 71 distinct private methods (26 read-model endpoints and 45 other mutation/export/database/admin/dispatch/presentation endpoints); prior definition/allowlist parity remains 71/71.
- Began nested response-consumer tracing across state-backed renderers, response helper functions and server return objects. Confirmed Project Overview, Executive Dashboard, digest trigger status, readiness, presentation scope options, employee directory and reference-map contracts; remaining nested row/conditional variants for all 71 methods are still open.
- Reconfirmed the F18 roll-up mapping against endpoint implementations: leaf Activity progress returns `rollupSummary`; Task Gantt quick-update returns `rollSummary`. The shared UI mapping and regression expectation are aligned; test now asserts both backend endpoint fields.
- Added source-only findings F22–F26 for manual backup/template result confirmation, 29-vs-30 restore status wording, ignored Progress Log application outcome, incomplete restore success validation, and the legacy user-status success handler. These findings await owner disposition; no F22–F26 implementation has been made.
- F18 correction/test commit: `b062780978fa0085d3d829ed076d07bb5ef14b62`; endpoint-bound regression assertion commit: `daaea99a2537764815893b69cc1ac83cfb834b7b`. Exact-head CI for the latest changes is pending.
- WP-SI07 remains ACTIVE / IN PROGRESS. WP-SI08 remains DEFERRED / NOT STARTED. No merge, deployment, live Sheets/Drive change, browser/runtime acceptance, trigger execution, email dispatch or paid service was used.

## WP-SI07 continuation — B17 schema-v7 form/header crosswalk (2026-12-20)

- Read all eight current application source files: Code.gs, Database.gs, DatabaseSchema.gs, DigestDispatchLedger.gs, ProgressMeasurement.gs, Security.gs, index.html and Presentation.html.
- Confirmed schema v7 defines 30 tabs and 462 ordered headers; the 25 primary DB_CONFIG tabs use the logical names Module, Activity and Task for the Project → Module → Activity → Task hierarchy, plus five optional ancillary tabs.
- Reconciled all 30 tabs to their UI/API ownership paths. Existing B4–B11 evidence covers the editable Project/WBS, registry, procurement/finance, progress/weekly, workload, escalation, snapshot, presentation, digest and database-transfer workflows; system-owned tables are classified separately.
- Two schema design questions were recorded: Task.Sub_Sub_WBS_ID is present in the schema manifest but has no reference in any of the eight application source files (F27); Progress Log Correction_Of_Log_ID is accepted and validated by the form/API but persisted only as a [Correction of <Log_ID>] prefix in Notes, not as a normalized header (F28). No schema or live database changes were made.
- Users.Assigned_Project_IDs is not an unused header: it is retained as a legacy migration/backfill source when no active Project_Assignments exist; current runtime assignments are normalized in Project_Assignments. Progress Log correction IDs are preserved in Notes as described, so this is a normalization decision rather than confirmed data loss.
- F22–F28 await owner disposition. WP-SI07 remains ACTIVE / IN PROGRESS. WP-SI08 remains DEFERRED / NOT STARTED. Operational validation remains reserved for the final user-led stage.

## WP-SI07 continuation — F22–F26 approved remediation implemented (2026-12-20)

Owner approved F22–F26. All five bounded corrections were implemented on the existing branch; no F27/F28 schema change was made.

- **F22:** Backup API now preserves a successful created-file reference when the post-copy audit write fails, returning an explicit auditWarning instead of throwing as though no copy existed. Backup and template UI callbacks require success, file ID, name and URL; template also requires schema version, positive tab count and positive header count. Uncertain creation failures tell the operator to inspect Drive/Audit_Logs before retrying.
- **F23:** Restore progress text now uses the actual preflight imported-tab count; the stale hardcoded “29-tab” message is removed.
- **F24:** Progress Log review UI now distinguishes an Approved log from schedule application. It reports application.applied:false, reason and target; missing application outcome is treated as incomplete/uncertain and triggers inspection guidance.
- **F25:** Restore UI now requires operation ID, backup ID/URL, updated-tab and preserved-tab arrays, and reconciled restored/imported/schema tab counts and header count before displaying completion. A malformed resolved success is explicitly marked UNVERIFIED — DO NOT RETRY.
- **F26:** Legacy user-status handler now requires success === true, exact returned User_ID and the requested Is_Active value before confirming the mutation; mismatch refreshes the list and instructs inspection.

Focused regression suite: **21/21 passed**, including all five new F22–F26 checks. The suite is now included in the Progress Log Lifecycle workflow. Exact-head GitHub Actions checks: **14/14 completed successfully** at 62aa74b6cd35c4e7e033d6b490f475251f596fa7, including database import/preflight, WP-SI01 consolidated, WP-SI02, API dispatcher, WBS consumer/leaf, progress reporting/security, weekly report, dependency/archive and Progress Log lifecycle workflows.

Application source changes are limited to Code.gs and index.html; regression coverage is in tests/wp_si07_f14_f21_regression.test.js; workflow integration is in .github/workflows/progress-log-lifecycle.yml. No live Google Sheets/Drive operations were executed. F27–F28 remain deferred design decisions pending final live database audit. The remaining nested response contract crosswalk and WP-SI07 source-level exit review are still open. WP-SI07 remains ACTIVE / IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.

## WP-SI07 continuation — B19 additional read-model consumer audit (2026-12-20)

- Cross-checked 13 additional read-model API contracts and their direct frontend consumers: alert thresholds, bootstrap, cross-module work, escalations, portfolio, PMO digest dispatch ledger, project module report, Project Register, role/access administration, schedule risk, session context, snapshots/templates and user list.
- Confirmed their top-level response envelopes and principal nested collection/row properties align with the current renderer expectations. The PMO digest ledger intentionally removes Recipients_Fingerprint before returning records to the UI.
- Identified one additional confirmed frontend filter mismatch: the cross-module work API emits module='Activity' for its Activity records, while the UI filter option submits 'Sub_WBS'. Because the renderer filters by exact equality, selecting that option hides all Activity records. Its visible option label also retains the old Sub_WBS terminology. Recorded as F29; no source change has been made pending owner disposition.
- F29 is a bounded UI correction candidate: align the option value to Activity and display the current hierarchy terminology; add a regression verifying the Activity filter returns Activity rows.
- F14–F26 are owner-approved and source-implemented. F27–F28 remain deferred schema decisions. WP-SI07 remains ACTIVE / IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.

## WP-SI07 continuation — F29 approved, implemented and verified (2026-12-20)

Owner approved F29. The cross-module work filter option now submits the API's canonical module value `Activity` and displays the current label `Activity` instead of legacy `Sub_WBS (Tasks)`. The strict-equality renderer behavior is unchanged. A focused regression executes the renderer with an Activity API row and verifies that the row remains visible and the Activity option is selected.

- F29 implementation commit: `671cd41e888f87893fe77ac1d0370bebb77ea627`.
- Exact-head GitHub Actions: **14/14 successful**; includes Progress Log Lifecycle regression with the new WP-SI07 test file.
- No backend endpoint, database schema/header, live Google Sheet, Drive artifact, or runtime data was changed.
- PR #109 remains Open / Draft / Unmerged. Main remains untouched.
- F27–F28 remain deferred until final live database/historical-consumer audit.
- WP-SI07 remains ACTIVE / IN PROGRESS; remaining nested API response-property crosswalk and source-level exit review remain open. WP-SI08 remains DEFERRED / NOT STARTED.


## WP-SI07 continuation — B21 read-response contract tranche and new findings (2026-12-20)

- Re-read all eight current application source files and traced seven remaining dashboard read APIs plus the separate public Client Presentation retrieval endpoint.
- Confirmed the response/consumer contracts for WBS and schedule, Gantt/baselines, Project Controls registry, Progress/Weekly Reports, project reference-name directory, digest trigger status/history, system readiness, and published Client Presentation retrieval.
- Identified **SI07-F30**: the WBS API returns `canEditActivities`, and the WBS list displays Task Edit actions using that capability, but `editActivity()` checks the nonexistent `APP_STATE.wbsData.canEditTasks`. The Task edit action therefore exits before opening the form. Existing regression coverage missed this because its negative assertion checks `data.canEditTasks`, not the actual `APP_STATE.wbsData.canEditTasks` access.
- Identified **SI07-F31**: the System Readiness API labels the canonical `Activity` sheet as `Sub-WBS / Tasks`; the UI renders that stale label directly, contrary to the approved Project → Module → Activity → Task terminology.
- F30/F31 are documented source findings awaiting owner disposition. Recommended fixes are limited to aligning the Task editor guard with the existing `canEditActivities` capability and correcting the readiness label to `Activity`, with focused regressions. No code, schema, live data, permission, deployment or operational behavior was changed in this audit checkpoint.
- The API inventory remains 75 direct frontend invocation expressions / 71 distinct private dashboard API methods, all previously reconciled to server definitions and the dispatcher allowlist. B21 advances the read-response tranche but does not complete nested response/field coverage for all 71 APIs.
- F14–F26 and F29 remain owner-approved and source-implemented with their recorded regression evidence. F27/F28 remain deferred schema decisions pending final live-sheet and historical-consumer verification. F30/F31 await owner disposition.
- WP-SI07 remains ACTIVE / IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED. PR #109 remains Draft/open/unmerged; main untouched. Zero-cost only; no deployment, live Sheets/Drive mutation, trigger execution, email dispatch, destructive tests or operational acceptance.
- Next: obtain owner disposition for F30/F31; after approval, implement only the two bounded corrections with focused tests, rerun affected exact-head regressions, then continue the remaining all-API response/schema crosswalk and WP-SI07 exit review.


## SI07-F33 — Team Workload mutation recovery (APPROVED / IMPLEMENTED — 2026-12-20)

Owner approved bounded partial-failure recovery for Team Workload create, update and delete. The implementation uses the existing Audit_Logs and Team_Workload tables only; no schema, tab, permission or financial-policy changes were made.

- Added ordered mutation context and stage tracking. Create tracks the assignment insert and CREATE audit; update tracks the assignment update and UPDATE audit; delete tracks row deletion/cache invalidation and DELETE audit.
- Before each write-capable stage, the stage is marked as attempted. It is added to completedStages only after the helper returns successfully.
- Pre-write rejection returns success:false, partialFailure:false, outcome:'rejected'. Once a write has been attempted, failure returns success:false, partialFailure:true, outcome:'uncertain', operation, project/assignment IDs, completed stages, failed stage, journaled and error.
- The failure path attempts an existing Audit_Logs entry with action TEAM_WORKLOAD_PARTIAL_FAILURE. If that write also fails, journaled:false makes the missing journal explicit.
- No automatic rollback or row recreation is attempted. A failed insert/update/delete helper or audit operation can leave its exact persistence outcome unknown; stage tracking is not an ACID transaction or exactly-once guarantee. Operators must inspect Team_Workload and Audit_Logs before retrying.
- Frontend save/delete handlers now recognize explicit uncertain results, refresh the Team Workload view and broader data after uncertain responses or transport failures, and warn against blind retries. Normal successful response shapes remain unchanged.
- Added failure-injection regressions for create write failure, update audit failure, delete audit failure, and frontend uncertain/transport refresh behavior. Existing allocation/date/WBS validation tests remain in place.

**Verification boundary:** source-level Node.js regression and exact-head GitHub Actions are required before marking this finding verified. Live Apps Script, browser and Google Sheets acceptance remain reserved for the owner after WP-SI07 source closure.

Continue from the exact branch head after this checkpoint. First verify the exact-head GitHub Actions result for F33. If any test fails, inspect the actual failure and fix only the regression/application defect demonstrated. Then resume remaining WP-SI07 API/frontend response-property and schema-field reconciliation, permission/visibility and conditional process-flow checks. Do not merge, deploy, run live Sheets/browser/runtime acceptance, create replacement work packages, or change schema without evidence and explicit approval. After all source-level findings are resolved/disposed, prepare the WP-SI07 exit review and user-led live validation checklist.


### SI07-F33 exact-head source verification

- Implementation/test commit: 2462832bc2fb2b95f548cdb7a87ab65229740b47; final assertion-format correction: 333986e0bd4059386886db6d0c6eac749025fa74.
- Team Workload suite is included in WP-SI01 Consolidated Source Regression. Exact-head run 50646372530 passed **307/307 tests, 0 failed**, including create write-failure, update audit-failure, delete audit-failure, and frontend uncertain/transport refresh tests (test numbers 128–131 in that run).
- Exact-head GitHub Actions at 333986e0bd4059386886db6d0c6eac749025fa74: **17/17 completed successfully, 0 failed**. This includes WP-SI01, WP-SI02, API Dispatcher, database schema/import, WBS, progress, permission, weekly-report and recovery suites.
- An earlier exact-head run on 2462832bc2fb2b95f548cdb7a87ab65229740b47 exposed one legacy source-test assertion expecting a space in the Assigned_Project_ID object property. The source formatting was corrected without changing behavior; the final exact-head rerun passed all 17 workflows.
- Static/source CI evidence only. No Apps Script runtime, browser, live Google Sheets/Drive, user identity or operational acceptance was performed.
- F33 is now **IMPLEMENTED / SOURCE-REGRESSION VERIFIED**. WP-SI07 remains ACTIVE / IN PROGRESS pending the remaining API response/schema crosswalk and final source-level exit review.


## SI07-F34 — Project Controls registry mutation recovery gap (PENDING OWNER DISPOSITION — 2026-12-20)

### Source evidence

- apiSaveProjectControlRecordLocked_ validates the configured registry payload and scope, then directly calls updateRecordById_ or insertRecord_ followed by writeAuditLog_. It has no mutation stage context or partial-failure response. If the primary record write completes but its audit write fails, the caller receives a failure even though the record may already have changed.
- apiDeleteProjectControlRecordLocked_ deletes the configured registry row and then writes its audit entry. If audit writing fails, no bounded partial-failure journal or explicit uncertain outcome is returned.
- submitControlsRegistryForm and deleteControlsRegistryRecord validate normal success envelopes, but their transport/server failure handlers only display an error. They do not refresh the registry or direct the operator to inspect the target record and Audit_Logs before retrying.
- Existing Project Controls tests cover required fields, enumerations, date/URL validation, WBS scope, allowlisted fields and typed deletion confirmation. They do not inject record-write/audit-write failures for registry create, update or delete.

### Recommended bounded correction

Reuse the SI07-F33 recovery pattern for the Project Controls registry's create/update/delete paths: stage tracking before each write attempt; preserve normal success envelopes; return an explicit rejected result before writes and an uncertain partial-failure result after a write attempt; attempt an existing Audit_Logs journal entry with registry key, Project_ID, record ID, completed stages and failed stage; set journaled:false if that journal also fails; and refresh the registry UI after uncertain results or transport failures with inspect-before-retry guidance. Do not add schema, do not claim atomicity, and do not attempt automatic rollback of registry rows.

**Owner decision required:** approve or narrow SI07-F34 before implementation. No code, schema, live data, permission or operational behavior has been changed for this finding.


## SI07-F34 continuation update — 2026-12-20

SI07-F34 was approved and implemented. Exact tested commit: `5a78fddbed626f9369bcfb2580ae61708782028f`; focused Project Controls mutation recovery: **9/9 passed**; 7/7 associated exact-head GitHub Actions push/PR workflows succeeded. The implementation covers registry create/update/delete uncertain outcomes, best-effort Audit_Logs journaling, unchanged success envelopes, cache invalidation after delete, and frontend inspect-before-retry refresh behavior. No schema or live data change. See `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` B27 for evidence.

Next: continue remaining nested API response/schema-field and conditional process-flow reconciliation. WP-SI07 remains ACTIVE; do not merge/deploy or perform live testing yet. Preserve unresolved F27/F28 and financial/currency/EVM limitations for exit reporting. Owner-led live testing remains after WP-SI07.


## Next continuation checkpoint — SI07-F35 (2026-12-21)

Continue on the existing branch `pms-modernization/workspace-actions-and-compact-forms` and PR #109. Read the current tracking/audit documents before making further changes.

Completed in this checkpoint: fresh static reconciliation of 80 frontend API invocation expressions / 72 distinct names including `apiDispatch` / 71 private dashboard methods. All 71 private methods are defined across the six root Apps Script source files and are in the Security dispatcher allowlist. Three additional allowlist entries are not direct dashboard callsites (database import, Google credential login and WBS depth save). The PMO digest ledger read/reconciliation response fields were traced end-to-end and align with frontend expectations; existing digest-ledger, integrity and dispatcher-contract tests cover the slice. No application source change was warranted.

Next: continue nested response/schema-field and conditional success/failure/transport reconciliation across remaining API families. Prioritize multi-collection read payloads, nullable/unavailable values, scope/identity confirmation, permission-filtered data and error branches. Add a bounded correction only when a reproducible source mismatch is established, with focused regression and exact-head CI.

WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 are retired from the roadmap and must not be revived as deferred/replacement packages. Keep F27/F28 and financial/currency/EVM policy questions visible as unresolved owner/live-validation limitations. Do not merge, deploy or perform live Apps Script/browser/Google Sheets/Drive acceptance; the owner will conduct live validation after WP-SI07 source closure. Preserve zero-cost and single-branch controls.


## Pending owner decision — SI07-F36 (2026-12-21)

A source/schema mismatch was found in `apiGetCrossModuleWorkData`: Activity rows are read from the canonical Activity sheet, but the date fallback lists omit `Baseline_Start_Date`, `Baseline_Finish_Date`, and `Actual_Finish_Date`. Baseline-only rows can have blank date windows and may not be classified overdue/due soon. Proposed bounded correction: add canonical baseline fields to existing fallback lists and Actual_Finish_Date as final fallback; preserve compatibility candidates; add a deterministic regression. No source change has been made pending owner approval. See F36 / B29.

Do not merge/deploy or perform live Apps Script/browser/Sheets/Drive validation. WP-SI07 remains the final active source-development package; WP-SI08 and WP-FIN01 remain retired. Preserve zero-cost and single-branch controls.


## Latest checkpoint — SI07-F36 closed at source level (2026-12-21)

Approved F36 correction is implemented and verified. `apiGetCrossModuleWorkData` Activity date mapping prioritizes `Baseline_Start_Date` / `Baseline_Finish_Date`, retains legacy aliases, and uses `Actual_Finish_Date` as final finish fallback. Two tests verify baseline-only date windows, overdue/due-soon classification, actual-finish fallback and field order. Final focused API Dispatcher Contract suite: 69/69 passed, 0 failed (run 50648060991). Latest exact source head `582b35710695dee46e73d3e8b5beea6ed3943605`: 15/15 push and 4/4 PR workflows successful. The first test attempt revealed a test-fixture regex issue; corrected and rerun successfully.

Continue the remaining WP-SI07 nested response/schema-field and conditional success/failure/transport crosswalk. F36 closure does not close WP-SI07. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Preserve F27/F28 and financial/currency/EVM policy limitations. User-led live validation occurs only after WP-SI07 source closure.


## Latest continuation checkpoint — SI07-F37 implemented; CI pending (2026-12-21)

The owner approved SI07-F37. Implemented in the existing branch: `apiGetProjectOverviewData` preserves null `Earned_Weight` when effective Module progress is unavailable; the Project Overview weekly narrative now uses `formatProjectProgress_` for Current WBS Actual and Earned / Assigned Weight, displaying N/A for unavailable values while retaining 0.0% for valid zero. Added two regression tests in `tests/wp_si07_frontend_api_alignment.test.js`.

Exact source/test head: `8ae38ea06a5f27d81825a51f2a26b3148650034c`. Push Actions runs 50648844360 and 50648844423 were queued at last inspection. CI is pending; verify exact-head workflow status and review failures before marking F37 closed. No claims of passing tests until successful results are returned.

Continue WP-SI07 crosswalk after F37 verification. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge, deployment, live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Keep F27/F28 and financial/currency/EVM policy matters visible as unresolved owner/live-validation limitations.


## Latest continuation checkpoint — SI07-F37 closed at source level (2026-12-21)

F37 has been implemented and verified. `apiGetProjectOverviewData` preserves null `Earned_Weight` when effective Module progress is unavailable; the Project Overview weekly narrative uses `formatProjectProgress_` for Current WBS Actual and Earned / Assigned Weight, showing N/A for unavailable values while preserving 0.0% for valid zero. Two focused regression tests were added. An initial test-only regex syntax error was corrected.

Exact tested source/test head: `3707e2951e15d2d8a3c0291f7329351e7c46df4b`. API Dispatcher Contract Regression 50649207295: 71/71 passed; Progress Log Lifecycle Governance Regression 50649207296: 22/22 passed; all 4/4 PR workflows succeeded (50649211052, 50649211022, 50649210978, 50649210963). F37 is closed at source level only.

Continue WP-SI07 crosswalk. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge, deployment, live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Keep F27/F28 and financial/currency/EVM policy matters visible as unresolved owner/live-validation limitations.


## Pending owner decision — SI07-F38 (2026-12-21)

A Portfolio response mismatch was found: the backend counts progress-unavailable visible Projects in `progressUnavailableCount`, but omits `progressUnavailableProjects` from the returned `kpis`. The frontend renders a Progress Unavailable card from that missing field and passes `pRes.kpis` directly to the renderer, so the card shows a dash. Proposed bounded correction: return the existing count in `kpis.progressUnavailableProjects` and add focused backend/UI contract regressions. No schema, calculation, permission or feature change. Await owner approval before source edits.


## Latest continuation checkpoint — SI07-F38 closed at source level (2026-12-21)

F38 has been implemented and verified. `apiGetPortfolioData().kpis` now returns `progressUnavailableProjects: progressUnavailableCount`, with the existing visible, access-filtered and user-filtered Project scope preserved. The Portfolio UI already consumed this property; no UI change was needed. Two regression tests were added.

Exact tested source/test head: `68747c3d480f8b2554f04a4b949334e2c9f2afb6`. API Dispatcher Contract Regression 50649509177: 73/73 passed; Progress Log Lifecycle Governance Regression 50649509184: 22/22 passed; all 4/4 PR workflows succeeded — 50649514619, 50649514624, 50649514603, 50649514615. F38 is closed at source level only.

Continue WP-SI07 crosswalk. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge, deployment, live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Keep F27/F28 and financial/currency/EVM policy matters visible as unresolved owner/live-validation limitations.


## Pending owner decision — SI07-F39 (2026-12-21)

A cross-endpoint archive-flag mismatch was found. The shared `isTruthySheetFlag_` helper recognizes true/TRUE/YES/1 as archived. `apiGetProjectWbsAndSchedule` excludes archived Task rows with that helper, but `apiGetGanttAndBaselines` checks only the literal TRUE string and can include Tasks marked YES or 1. Proposed bounded correction: use `!isTruthySheetFlag_(r.Is_Archived)` in the Gantt Task filter and add tests for true/TRUE/YES/1 and false/blank values. No schema, hierarchy, dependency, permission or feature change. Await owner approval before source edits.


## Latest continuation checkpoint — SI07-F39 closed at source level (2026-12-21)

F39 implemented and verified. Gantt and WBS/Schedule now use the shared `isTruthySheetFlag_` helper for Module, Activity, and Task archive filters. TRUE/YES/1 and boolean true are archived; false/blank remain active. Two regressions added.

Exact tested head `2da562266fc5f3a3ce3ea13b445a958eac68b207`: API Dispatcher Contract 75/75 passed; Progress Log Lifecycle Governance 22/22 passed; all four PR workflows passed (9/9, 11/11, 21/21, 22/22; run IDs 50650857442, 50650857468, 50650857451, 50650857462). F39 source-level closure only.

Continue WP-SI07 crosswalk. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge, deployment, live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Keep F27/F28 and financial/currency/EVM policy matters visible as unresolved owner/live-validation limitations.


## Latest continuation checkpoint — F40–F43 closed at source level (2026-12-21)

F40–F43 have been implemented and source-verified using the existing shared archive helper:
- F40 normalized eight archive checks in Progress/Weekly Reports, Team Workload, Controls Registry, and Procurement/Financial APIs.
- F41 aligned Portfolio's default project archive filter while retaining access-first filtering and privileged-role authorization for `includeArchived`.
- F42 normalized all ten archive checks in database import preflight.
- F43 normalized Project Controls WBS scope, WBS projection, parent-chain validation, and progress summary.

Evidence: F40 API 76/76 + four PR workflows pass; F41 API 77/77 + four PR workflows pass; F42 preflight 24/24, WP-SI02 182/182, WP-SI01 307/307 + four PR workflows pass; F43 API 79/79, Progress Measurement 12/12, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, preflight 24/24 and associated PR workflows pass. Latest exact source/test head `dcd048654a92667c5699a33a1b872306290db98a`.

Continue WP-SI07 API/frontend field-level and process-flow crosswalk. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive testing. WP-SI08 and WP-FIN01 remain removed. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — SI07-F44 closed at source level (2026-12-21)

F44 aligned all five remaining frontend archive checks in `index.html` with the shared server archive semantics using client helper `isArchivedFlag_`. TRUE/YES/1 and boolean true are archived; false/blank remain active. Added regression. `Presentation.html` had no archive flag comparisons.

Exact tested head `c2ee41388a23b565d9c0a2128a25ccef8232d84e`: API 80/80, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, Progress Reporting Security 7/7; 12/12 triggered push workflows successful. F39–F44 archive consistency work closed at source level.

Continue WP-SI07 API/frontend contract and process-flow crosswalk. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain removed. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — B39 WBS/Gantt read-response crosswalk complete (2026-12-21)

B39 confirmed that `apiGetProjectWbsAndSchedule` and `apiGetGanttAndBaselines` expose the fields consumed by their current loaders, renderers, dependency/integrity panels, and edit capability gates. Two focused tests added; exact head `93a2acb603a4e48d5d989505a32935681b0e6c6a`: API 82/82, Progress Log 22/22, PR workflows 4/4 successful (21/21, 11/11, 9/9, 22/22). No application source/schema change.

Continue remaining nested read/mutation response crosswalk, exact ordered schema-v7 field mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired; preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — F45/F46 null-versus-zero presentation corrections complete (2026-12-21)

F45 corrected Project Overview weighted progress rows/chart/earned-weight total; F46 corrected Gantt Module/Activity/Task progress and earned-weight columns/total. Both preserve unavailable nulls as N/A and keep numeric zero distinct. Exact tested head `87da27638c94816f2ce9a047bd2b752b9929f128`: API 84/84, Project Progress Integrity 37/37, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182; 12/12 exact-head push workflows successful. Four associated PR workflows passed on the immediately preceding test commit.

Continue full 71-method nested read/mutation response crosswalk, exact ordered schema-v7 field mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — F47 Progress Log prefill correction complete (2026-12-21)

F47 corrected Progress Log Task selection so `actualPct: null` no longer becomes a zero prefill. Quantity-based/unavailable selections clear the percentage field; numeric zero remains zero; switching Tasks clears stale values; the UI warns not to assume zero. Exact tested head `55c38b69272ba57c33e656d541b03ebdd54af664`: API 85/85, WBS Consumer 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182, Project Progress Integrity 37/37, Database Import Preflight 24/24; 12/12 exact-head push workflows successful. Four PR workflows passed on the immediately preceding test commit.

Continue remaining nested read/mutation API response crosswalk, exact ordered schema-v7 field mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — SI07-F48 Portfolio payload minimization complete (2026-12-21)

F48 removed unused Portfolio KPI values and `moduleVisibility`, plus their unused Permits/Approvals/Team_Workload/Procurement/Financial reads and Phase 10 lock. The API now reads only the source modules used by its current 13 KPI cards and retains composite permission checks for those sources. Dedicated Procurement/Financial modules and Executive Dashboard remain unchanged. Exact tested head `77249c73eb80d58164b139c476eae8629b2e0008`: API 86/86, Composite Permission 16/16, Database Schema 48/48, WP-SI01 306/306, Progress Log 22/22; 7/7 exact-head push workflows and 4/4 PR workflows successful.

Continue remaining nested read/mutation API response crosswalk, exact ordered schema-v7 field mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — B40 Project Overview response crosswalk complete (2026-12-21)

B40 verified the Project Overview API against its renderer, weighted chart, weekly narrative panel and client report output. All consumed nested fields/record arrays are present; milestones are intentionally summarized as `milestoneSummary`. No application source change. Exact tested head `9558bbd737ae8d017372fbeab14edd5933da7dde`: API 87/87, Progress Log 22/22, PR workflows 4/4 successful.

Continue remaining nested read/mutation API response crosswalk, exact ordered schema-v7 mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — F49 implementation pending exact-head CI

F49 restores the Progress API's `allActivities` response and stores it in phase8 UI state for the existing Progress Log edit consumer; filtered `activities` remains the new-log selection list. Focused regression added. Exact-head CI has passed; F49 is closed at source level.


## SI07-F49 — CLOSED at source level (2026-12-21)

Exact-head verification completed. `apiGetProgressAndWeeklyReports` retains both arrays with distinct purposes: filtered `activities` for new Progress Log choices and `allActivities` for existing log edit resolution. `openProgressAndWeeklyReportsModule` now stores both in `APP_STATE.phase8State`, and the default state initializes `allActivities: []`. `editDailyLog` resolves an existing log's Task from the all-active-Task cache. This fixes the missing loader assignment without changing new-log eligibility or backend progress rules.

Exact tested source/test head `e1f56c723da5d69ef86d5f55ba710d05ddc016f8`: API Dispatcher Contract 88/88 (50655385379), Progress Log Lifecycle Governance 22/22 (50655385497); associated PR workflows 4/4 successful — Progress Log Lifecycle 22/22 (50655348969), Weekly Report Contract 21/21 (50655348948), Weekly Report Mutation Recovery 11/11 (50655348991), Project Controls Registry Mutation Recovery 9/9 (50655348932). F49 closed at source level only.


## Latest continuation checkpoint — B41 Team Workload response crosswalk complete (2026-12-21)

B41 verified Team Workload response fields against the active loader and renderer. Project assignments, accessible-project resource rollup, nested assignment details, Module/Activity dropdown references, and permissions align. No application source change. Exact tested head `f28950d8c5938433a4221f50bee24c519c5bbf25`: API 89/89, Progress Log 22/22, Weekly Report Mutation Recovery 11/11 successful.

Continue remaining nested read/mutation API response crosswalk, exact ordered schema-v7 mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest continuation checkpoint — F50 Registry row-index minimization complete (2026-12-21)

F50 strips internal `_rowIndex` from Project Controls Registry API records; the UI has no consumer for it and continues using stable record IDs. Exact tested head `c78e6e84e1a3446d8eb764a5f7331e891487f25f`: API 90/90, Database Schema 48/48, WP-SI02 181/181, WBS Consumer 141/141, WP-SI01 306/306, Progress Measurement 12/12, Registry Recovery 9/9, Import Preflight 24/24; 15/15 exact-head push workflows successful.

Continue remaining API response and mutation crosswalk, exact ordered schema-v7 mapping, conditional failure/uncertain outcome checks, and WP-SI07 source exit review. Keep branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## Latest checkpoint — WP-SI07-F101 closed at source/test level (2026-12-21)

F101 corrected one stale Project Controls Registry recovery test assertion. The current UI save handler correctly captures `requestedProjectId` and `requestedRegistryKey`, verifies that both still identify the active workspace before refreshing, and suppresses refresh when the workspace changes. The test now asserts this contract, including the guarded refresh branch. No application source, API, permission, schema or data change.

Exact test head `97e51041d502ba776dd79dd8bb1c794f882e8b0c`: **7/7** exact-head GitHub Actions workflows succeeded. Project Controls Registry Mutation Recovery **9/9** (push 50730530003 and PR 50730534590); Progress Log Lifecycle **22/22** (push 50730530025 and PR 50730534628); Weekly Report Contract **21/21** (PR 50730534595); Weekly Report Mutation Recovery **11/11** (PR 50730534606); WP-SI02 Source Integrity **181/181** (push 50730529986). F101 closed at source/test level only.

Continue remaining mutation callback inventory, exact API-to-schema-v7 field crosswalk, conditional failure/uncertain-outcome review and consolidated WP-SI07 source-level exit assessment. Preserve existing branch `pms-modernization/workspace-actions-and-compact-forms`, PR #109 Draft/open/unmerged, schema v7 freeze (30 tabs / 462 ordered headers), zero-cost controls and user-led live validation only after WP-SI07 source closure. Do not merge, deploy, create branches, add features, use paid services, or perform live Apps Script/Sheets/Drive/browser/identity/email acceptance. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain unresolved.


## WP-SI07-F102 — Project Register stale-workspace callback protection (2026-12-21)

Source review found that Project Register save and Project archive/restore callbacks could refresh or reset the active UI after the user switched Project while a request was in flight. The bounded frontend correction captures the initiating workspace Project ID for Project create/update and archive/restore flows. A late response now reports the outcome against the original target and returns without resetting the current form or refreshing the new workspace; a late restore-status error cannot open a second status prompt after a workspace switch. Current-context behavior and existing API/business rules are preserved. No backend API, permission, schema v7, data or feature change.

Regression coverage: runtime callback tests for archive and restore success/failure after a workspace switch, plus source-contract checks for Project Register save success/failure guards. An initial test attempt exposed an overly broad test assertion that scanned beyond the stale-callback branch into the normal success path; the assertion was narrowed to the guarded branch (test-only correction; no product-code change).

Exact tested source/test head: `75361a811444870c760031543be84775896fa20c`. Exact-head CI: **6/6 workflows succeeded** — push API Dispatcher Contract **189/189** (run 50730850289); push Progress Log Lifecycle **22/22** (50730850321); pull_request Progress Log Lifecycle **22/22** (50730855080); Project Controls Registry Mutation Recovery **9/9** (50730855158); Weekly Report Contract **21/21** (50730855120); Weekly Report Mutation Recovery **11/11** (50730855194). All reported 0 failures and 0 skips. F102 is closed at source/mock level only; live operational acceptance remains excluded.

Next: continue remaining source-level mutation callback inventory, complete the exact API-to-schema-v7 field crosswalk and conditional failure/uncertain-outcome review, then perform the consolidated WP-SI07 source-level exit assessment. Keep PR #109 Draft/open/unmerged, the existing single branch and schema v7 frozen (30 tabs / 462 ordered headers). No merge, deployment, paid services, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before the user's final validation. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


## WP-SI07-F103 — User Administration stale-form callback protection (2026-12-21)

Source review found that a delayed successful User update could close a different User's editor if the operator opened another account before the first response returned. A delayed successful User creation could also reset a newer Add User draft. The frontend now compares the current edit target with the captured User_ID before closing the editor, and compares the complete Add User draft (email, username, password, name, role, position, department and selected Project assignments) with the submitted payload before resetting it. A changed editor/draft is preserved while the completed operation is reported and the user list is refreshed. Server-side User Administration mutation behavior, identity/permission checks, APIs, schema and stored data are unchanged.

Regression coverage exercises both stale-response paths. Exact tested source/test head: `81075b2bdbcb05330f34b1cb0c128124f7b50026`. Exact-head CI: **6/6 workflows succeeded** — push API Dispatcher Contract **191/191** (run 50731218820); push Progress Log Lifecycle **22/22** (50731218789); pull_request Progress Log Lifecycle **22/22** (50731225334); Project Controls Registry Mutation Recovery **9/9** (50731225374); Weekly Report Contract **21/21** (50731225338); Weekly Report Mutation Recovery **11/11** (50731225325). All reported 0 failures and 0 skips. F103 is closed at source/mock level only; live identity/browser/runtime acceptance remains excluded.

Continue remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review and consolidated WP-SI07 source-level exit assessment. Preserve PR #109 Draft/open/unmerged, the existing single branch, schema v7 freeze (30 tabs / 462 ordered headers), zero-cost policy and user-led live validation after WP-SI07. No merge, deployment, paid service, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. WP-SI08/WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


## WP-SI07-F104 — User Administration out-of-order read-response isolation — CLOSED (2026-12-21)

**Finding.** Two independent read callbacks could apply obsolete results after a newer User Administration request: (1) overlapping `reloadAdminUsersList_` calls could let an older user-list response overwrite a more recent list; (2) overlapping `openEditUserModal_` calls could let a delayed response for an earlier User_ID populate the editor after a different User_ID had most recently been requested. These are client-side response-ordering defects; they do not require a backend API or database change.

**Bounded correction.** Each user-list reload now advances a monotonically increasing request sequence and ignores success/failure callbacks unless they belong to the latest request. Edit-user loading captures the requested User_ID and ignores success/failure callbacks if a different User_ID has since been requested. The verified response must still contain the exact requested User_ID before populating the form. No API signatures, permissions, identity rules, schema-v7 headers, or persisted records changed.

**Regression evidence.** Added deterministic callback-order tests: newest list response wins; a late response for User A cannot replace the editor after User B was requested. During the wider regression sweep, three old test assertions were found to expect obsolete callback strings from before F94/F99 (Progress Log review uncertainty text, Project ID argument capture, and Gantt leaf-edit Project capture). Updated only those assertions to test the current captured-Project/uncertain-outcome contract; application behavior was not weakened or reverted.

**CI evidence.** All **11/11** relevant workflow runs across the two sequential source/test heads succeeded, with 0 failures and 0 skips: head `e824c00e862a0cea3e46535bd4d3ca56c7539c61` — WP-SI01 Consolidated Source **306/306** (run 50732194967), WBS Consumer Parity **141/141** (50732195019), WBS Leaf Regression **105/105** (50732194954), Progress Log Lifecycle **22/22** (50732195018), plus pull_request Project Controls Registry Recovery **9/9** (50732200527), Weekly Report Contract **21/21** (50732200523), Weekly Report Mutation Recovery **11/11** (50732200517), Progress Log Lifecycle **22/22** (50732200522); head `fcae50bb9183c39df3ff2ec7be06db30e0e2e460` — Progress Reporting Output Security **7/7** (50732186600), API Dispatcher Contract **193/193** (50732186684), Progress Log Lifecycle **22/22** (50732186618). The F104-focused tests were also included in the API Dispatcher and Progress Log Lifecycle runs at head `bd0d588aa361ac14850e16c16fbcb575900e91e3`: **193/193** and **22/22**, respectively; its four PR regression workflows also passed (Project Controls 9/9, Progress Log 22/22, Weekly Report Contract 21/21, Weekly Report Mutation Recovery 11/11).

**Disposition.** F104 CLOSED at source/mock level only. Live Apps Script, browser, Google Sheets, Drive and identity acceptance remain reserved for the user's final validation. WP-SI07 remains ACTIVE; this finding does not close the work package.


## WP-SI07-F105 — Session refresh response ordering and authentication-generation isolation — CLOSED (2026-12-21)

**Finding.** Periodic `refreshSessionContext_` calls could overlap. A slower earlier response could replace a newer authenticated context, including role/assignment navigation. A response already in flight could also arrive after explicit sign-out or after a new bootstrap began. Server APIs continue to enforce authorization, but stale client context could misrepresent the active session and UI access.

**Bounded correction.** Session refresh now uses a monotonically increasing request sequence, captures the auth token used when the request starts, and applies success/failure results only when the request remains latest, explicit sign-out is absent, and the current auth token still matches. Logout invalidates pending refresh requests; a new app bootstrap also invalidates older refreshes. No server API, session-token format, permission model, database or schema changes.

**Regression evidence.** Deterministic tests verify newest refresh wins, an old response cannot overwrite the current role context, and a response arriving after explicit sign-out cannot repopulate it. One initial test-harness expectation incorrectly assumed a same-role refresh should trigger no UI role application; corrected to assert that only the newest response applies. Final F105 test head `0ab86e26aec5c4c02ea2bd4d84baa20126e4a27a`: API Dispatcher **196/196**, Progress Log Lifecycle **22/22**, Project Controls Registry Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; all 6 associated push/PR workflows succeeded.

**Disposition.** F105 CLOSED at source/mock level only; live authentication/session and browser validation remain reserved for the user's final validation.

## WP-SI07-F106 — Bootstrap response invalidation across logout and reauthentication — CLOSED (2026-12-21)

**Finding.** The one-time `initApp` bootstrap request had no lifecycle guard. If its response arrived after logout, it could still hide the login state or repopulate the authenticated shell; an earlier bootstrap could also finish after a newer bootstrap had started.

**Bounded correction.** Each bootstrap now captures a request sequence and auth-token snapshot. Both success and failure callbacks return without touching the UI unless the request is still current, explicit sign-out is absent, and the token remains unchanged. Logout invalidates pending bootstrap callbacks; a new bootstrap invalidates earlier bootstrap and session-refresh callbacks. No API, identity, permissions, schema or data change.

**Regression evidence.** Three deterministic tests cover success-after-sign-out, failure-after-sign-out, and an older bootstrap response arriving after a newer bootstrap starts. Final tested source/test head `f90e58c2d0fad4066baa4626ce98da58aa72ffea`: API Dispatcher **199/199**, Progress Log Lifecycle **22/22**, Project Controls Registry Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; all 6 associated push/PR workflows succeeded. The F106 source commit `b6fe2b6fa9a21713f54dab13d11c53384aaecc1c` also passed **16/16** triggered source regression workflows (including WP-SI01 **306/306**, WP-SI02 **181/181**, WBS Consumer Parity **141/141**, WBS Leaf **105/105**, and Database Import Preflight **24/24**), all with zero failures and skips.

**Disposition.** F106 CLOSED at source/mock level only; real sign-in, sign-out, session expiry, reauthentication and browser acceptance remain reserved for the user's final validation. WP-SI07 remains ACTIVE; this does not close the work package.


## WP-SI07 semantic schema/header crosswalk — bounded assessment (2026-12-21)

The dynamic/compatibility adapter crosswalk is reconciled at source/mock level; no schema or application-code change was warranted:

- The shared database CRUD layer reads the actual header row and maps records/patches by header name. It does not depend on fixed numeric column positions for ordinary table reads, appends, or updates.
- The PMO digest dispatch ledger is intentionally positional against its dedicated ordered-header constant. Its sheet initializer/reader rejects any ordered-header mismatch before reservation/dispatch; this is a deliberate strict contract, not a dynamic adapter gap.
- The only general row-version adapters found in ProgressMeasurement.gs are the strict v2-to-current mapping for documented additive progress fields and the strict v3 Weekly_Reports mapping for retention fields. Both require the exact expected source header sequence and map by header name; unsupported tabs or mismatched sequences fail closed. The database restore preflight has explicit v3/v4-to-v7 Weekly_Reports handling and requires exact current ordered schema for other tables/versions.
- Phase 10 Procurement/Financial adapters are separate field-level compatibility adapters: canonical/legacy aliases are explicit; identity duplicates and conflicting aliases fail closed; unsupported physical fields disable writes; diagnostics are read-only; canonical and legacy reads/writes are covered by tests/phase10_schema_adapter.test.js.
- The legacy additive security migration appends missing headers without reordering existing columns. It is not a schema-v7 normalizer; the schema validator and full-restore preflight detect ordered-header drift rather than silently rearranging data. No automatic reorder or migration was introduced.

**Disposition:** semantic schema/header adapter gate CLOSED at source/mock level with the above boundaries recorded. Schema v7 remains frozen at 30 tabs / 462 ordered headers. This does not certify live workbook conformance; final live Sheets validation remains with the user. Remaining WP-SI07 work is limited to uncovered mutation lifecycle paths and conditional failure/uncertain-outcome paths; do not reopen the completed API inventory or adapter crosswalk without new evidence.


## WP-SI07-F108 — Digest Trigger save uncertain-outcome reconciliation — CLOSED (2026-12-21)

Source review confirmed a specific partial-success path: apiSaveDigestTriggerConfig_ can persist the new trigger configuration, then throw CONFIG_SAVED_AUDIT_FAILED if the audit write fails. The prior UI failure callback presented this as a generic save failure and did not reload the authoritative trigger status, creating an unsafe retry ambiguity.

The frontend failure callback now distinguishes the explicit CONFIG_SAVED_AUDIT_FAILED marker from other transport/server failures. For the same active Project it clearly states that configuration was saved but audit failed (or that the outcome may be unknown), prohibits retry pending reconciliation, and reopens Digest Schedule so apiGetDigestTriggerStatus reloads the authoritative configuration/trigger state. If the user changed Projects, it reports the original Project and does not reopen or refresh the new workspace. Backend trigger creation, property persistence, old-trigger cleanup and audit semantics are unchanged; no schema/API/permission change.

Regression coverage: same-Project audit-failure reload and no-retry warning; stale Project failure does not hijack the current workspace. Exact tested source/test head: 8c3ac422f8b08af481370ba975979187854bb250 (source commit a77dab207a9774a52bc7f27fb34b821b28a2dc7c). Exact-head CI: **6/6 workflows succeeded**, zero failures/skips — API Dispatcher **203/203** (push run 50736972565); Progress Log Lifecycle **22/22** (push 50736972586 and PR run 50736981241); Weekly Report Contract **21/21** (PR run 50736981268); Weekly Report Mutation Recovery **11/11** (PR run 50736981201); Project Controls Registry Mutation Recovery **9/9** (PR run 50736981294).

F108 is CLOSED at source/mock level only. Live Apps Script trigger operations, actual audit persistence, time-driven execution, email delivery and browser acceptance remain deferred to the user's final operational validation. WP-SI07 remains ACTIVE pending the remaining bounded mutation/conditional-failure exit review.


## WP-SI07-F109 / F110 — Snapshot and Project archive uncertain-outcome reconciliation — CLOSED (2026-12-21)

**F109 — PMO Snapshot capture.** The backend distinguishes `WRITE_ROLLED_BACK`, `UNKNOWN_DO_NOT_RETRY`, and `SAVED_AUDITED_REFRESH_FAILED`. The frontend now translates these outcomes into explicit operator guidance, reloads the authoritative snapshot archive for the same active Project, preserves the original idempotency key, and never refreshes a different Project after a workspace switch. Regression tests verify the rolled-back path reuses the same key and the unknown path does not hijack the switched workspace. Backend snapshot/idempotency/persistence semantics are unchanged.

**F110 — Project archive/restore.** The backend already reads back state and writes a partial-failure audit event when Project persistence fails, and journals primary audit failure after the Project state update. The frontend previously alerted but did not reload the Project Register on same-workspace uncertain failures; malformed success confirmations also lacked an authoritative refresh. The UI now refreshes the Project Register for same-workspace uncertain/mismatched outcomes, while the existing workspace guard prevents refreshing a different active Project. The `RESTORE_STATUS_REQUIRED` validation path remains non-mutating and does not trigger an unnecessary refresh. No backend/schema/permission change.

Exact tested source/test head: `3a4c83e0bac82bf644768851e265d01c01c12474`. Exact-head CI: **6/6 associated push/PR workflows succeeded**, zero failures/skips — API Dispatcher **207/207**; Progress Log Lifecycle **22/22** (push and PR); Weekly Report Contract **21/21**; Weekly Report Mutation Recovery **11/11**; Project Controls Registry Recovery **9/9**.

F109 and F110 are CLOSED at source/mock level only. PMO_Snapshots/Audit_Logs persistence, Project archive/restore in the live workbook, and actual browser/workspace behavior remain subject to the user's final live validation. Continue only the bounded remaining mutation/failure review; do not reopen completed API inventory, schema/header crosswalk, F107, F108, F109, or F110 absent new evidence.


## WP-SI07-F111 — Project Register form save uncertain-outcome reconciliation — CLOSED (2026-12-21)

The Project create/update server call may have completed its write even when the Apps Script transport/failure callback fires. The prior same-workspace UI handler restored the button and showed a generic error but did not reload the authoritative Project Register. It now explicitly warns that the outcome may be unknown, advises inspection of the Project and Audit_Logs before retry, and refreshes the register for reconciliation. The existing changed-workspace guard remains first and returns without refreshing the newly selected Project or disturbing its form. The successful response path, including policy recalculation and baseline-capture warnings, is unchanged.

A source-level regression verifies the same-workspace reconciliation warning/refresh and asserts that the stale-workspace error branch does not refresh. The first test attempt exposed an overbroad test assertion (it included the separate success handler); the assertion was narrowed to the `onErr` callback, and the corrected exact-head run is green.

Exact tested source/test head: `a9df8347ca6374d652b8066e01b20ebb9a4e3779`. Exact-head CI: **6/6 associated push/PR workflows succeeded**, zero failures/skips — API Dispatcher **208/208**; Progress Log Lifecycle **22/22** (push and PR); Weekly Report Contract **21/21**; Weekly Report Mutation Recovery **11/11**; Project Controls Registry Recovery **9/9**.

F111 is CLOSED at source/mock level only. Actual Project create/update persistence and Audit_Logs behavior remain for the user's final live Google Sheets validation. Continue the remaining bounded mutation/failure review; do not reopen F107–F111 without new evidence.


## Next live-test item — LIVE-UI-001

Investigate/fix the Users & Permissions edit-form validation issue reported 2026-12-23. The source correction is committed (UI `4fe0ca0da6ae4c1a57cd3c5832e93a5df04bb77b`; regression `207db35a04639e11d798d822a6157702c9875522`). Check exact-head CI first. Then, only in the isolated test Apps Script project, verify that active username/password non-Administrators can be edited with blank email, Save succeeds, Cancel/X closes, and Google-authenticated/Administrator accounts still require email. Keep the defect open until CI and live retest evidence are recorded. No deployment or production mutation.


## 2026-12-23 — WBS deletion-blocked notification presentation and blocker-count discrepancy

- Owner-provided expected UX: a concise SYSTEM NOTIFICATION stating that permanent deletion was blocked, confirming no deletion occurred, listing every dependent Activity, Task and Progress Log with identifiers/descriptions/status where available, and recommending Archive.
- Reproduced the source-level frontend defect: the failure handler searched for a double-escaped newline marker while the backend formatter emits the marker followed by an actual newline. The structured diagnostic therefore fell through to the generic uncertain-outcome message and exposed the internal error code.
- Corrected SOURCE_CODE/index.html to recognize the marker independently of newline encoding, normalize escaped/actual line breaks, and present the diagnostic under a user-facing SYSTEM NOTIFICATION heading. The raw marker is not shown to the user.
- Added a regression assertion in tests/wbs_leaf_regression.test.js for marker recognition and notification presentation.
- IMPORTANT unresolved data-integrity finding: the owner's live example reports only one Progress Log blocker (LOG-0020), whereas the expected hierarchy contains four blockers (Activity ACT-021, Task TSK-045, Progress Logs LOG-018 and LOG-019). The UI correction does not explain or resolve this backend collector/runtime data mismatch. Do not mark the diagnostic work complete until the source-level collector is checked against the canonical Module → Activity → Task parent fields and Progress Log references, regression fixtures cover all four blockers, and the isolated live retest returns the complete list.
- No delete guard was weakened; no records were deleted, archived, or modified. No live Google Sheets inspection, deployment, merge, or production operation was performed. PR #109 remains Draft/open/unmerged on the existing development branch.
- Exact commits: frontend e8857a4c350ff4ac5e89495cd774432545a3a4d2; regression test 4ce04d3cf5eaf5b4fa690f708b63eec64331dcb2. Exact-head CI is pending; do not claim the test passed until CI reports it.


## Continuation — WBS deletion-blocked notification

Latest source change normalizes project IDs and relationship keys in `buildWbsDeleteBlockers_` before matching Module → Activity → Task and Progress Log references. It adds regression coverage for ACT-021, TSK-045, LOG-018, LOG-019, whitespace-padded keys, an additional direct Module-linked log, and cross-project exclusions. Source commit: `bb17d91f6166d66d9e0c6091890b436827d4d5c7`; current branch/PR head: `a3a4cd8c04cf645b7e94494513532785355eae7a`.

**Next actions:** (1) Exact-head GitHub Actions for `a3a4cd8c04cf645b7e94494513532785355eae7a` passed 4/4: WP-SI01 Consolidated Source Regression, WBS Leaf Regression, WBS Consumer Parity Regression, and Progress Log Lifecycle Governance Regression. (2) Synchronize the exact source to the isolated test Apps Script project and retest a dummy Module with dependent Activity, Task and Progress Logs. Confirm the alert lists every blocker, confirms no deletion occurred, hides internal error markers, and recommends Archive. (3) If rows remain missing, inspect the actual workbook headers and exact `Project_ID`, `Parent_Main_WBS_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, and Log ID values; do not guess or broaden relationships without evidence. (4) Update all three tracking documents with final CI and live-test disposition.

Whitespace normalization is a source-hardening correction, not a confirmed explanation of the reported live data discrepancy. No live database write, deployment, merge, or real-record deletion/archive was performed. PR #109 remains Draft/open/unmerged.


## 2026-12-23 — Rejected Progress Log / WBS hard-delete governance decision

**Disposition: retain the existing referential-integrity hard-delete guard; do not make Rejected Progress Logs non-blocking without a safe historical-reference design.**

Source review confirms that `buildWbsDeleteBlockers_()` currently treats every project-scoped Progress Log referencing a Module, Activity or Task as a hard-delete blocker, without filtering by `Approval_Status` / `Status`. The deletion endpoint checks these blockers before deleting the WBS row. Progress Logs retain hierarchy identifiers, so simply excluding Rejected logs would leave a historical record pointing to a deleted WBS entity.

**Approved operating recommendation:**
- Keep Rejected Progress Logs as retained audit evidence; do not silently delete them or erase their WBS references.
- Keep Rejected logs out of approved progress application and project progress roll-up. Rejection is not approval and must not change execution progress.
- If the Module is no longer operationally required but its Progress Log history must remain, archive the Module rather than hard-delete it.
- Do not introduce a status-based hard-delete exception until a reviewed lifecycle mechanism preserves traceability (for example, a controlled tombstone/retention reference or an explicit, audited log disposition that does not orphan the record).
- A separate controlled Progress Log withdrawal/void/retention policy may be assessed later; it must preserve original submission, reviewer, rejection reason and timestamps.

**Verification boundary:** this is a source-level policy assessment, not a live Google Sheets diagnosis. No source code, database schema, records or production data were changed. Existing source/mock tests do not establish the live record's exact references. The operator should use the WBS blocker diagnostic to identify the exact Progress Log ID and retain/archive the Module while the record remains linked. Any future implementation must add regression cases for Submitted, Approved and Rejected logs and prove that no historical references are orphaned.



## 2026-12-23 — Progress Log rejection / Module deletion source inspection

**Inspection findings (source only; no live database access):**

1. `apiReviewProgressLogLocked_()` accepts only `Submitted` logs for review and writes the decision to `Approval_Status` as `Approved` or `Rejected`. It records the reviewer in `Approved_By` for either decision. It does not accept or persist a dedicated rejection reason/comment in the reviewed record.
2. `apiSaveProgressLogLocked_()` makes Approved and Rejected logs immutable and instructs users to submit a new correction log referencing the original. Correction logs must retain the original execution scope.
3. Approved progress is the only status accepted by `applyApprovedProgressLogToExecutionTarget_()`; the shared progress-evidence check also requires `Approval_Status === 'Approved'`. Rejected logs therefore do not qualify as approved execution evidence through these paths.
4. `buildWbsDeleteBlockers_()` currently blocks hard deletion for every linked Progress Log regardless of `Approval_Status`. Its description builder reads `row.Status`, while the review workflow stores the review outcome in `row.Approval_Status`. Consequently the diagnostic can identify a Log_ID but omit/misreport its actual review outcome.
5. The hard-delete guard is run before the physical WBS row deletion. Removing Rejected logs from this guard alone would leave their retained Progress Log rows referencing a deleted Module/Activity/Task. That is not an acceptable integrity fix.
6. The reviewed source path does not establish the exact live blocker(s) for the user's Module. Only a read-only live inspection of that project's Progress_Updates and WBS references can establish the exact Log_ID and row values.

**Recommended next source correction (not yet implemented):**
- Correct the WBS diagnostic to display `Approval_Status` (with a safe fallback to legacy `Status`) and include the reviewer field where available.
- Keep all linked logs as hard-delete blockers until a traceability-preserving disposition/tombstone mechanism is designed and tested.
- Assess a dedicated rejection rationale only after confirming the existing Progress_Updates header contract and migration policy; do not add a column or alter the live database by assumption.
- Keep Archive as the safe operational option when rejected evidence must be retained.

**Verification boundary:** this inspection changed no source code, tests, database schema, live rows, or deployment. Source-level findings are based on the current development branch. The user's exact live Module/Progress Log relationship remains unverified and must be inspected in the isolated test database / final live-acceptance stage. Regression coverage is required for Submitted, Approved, Rejected and legacy rows using only `Status` before changing the diagnostic.


## Next action — verify WBS deletion diagnostic status/reviewer correction (2026-12-23)

- Recheck GitHub Actions for exact tested head `f7cd85f00bca661941ad2140cff59ae2b6978bc0`; do not infer success from queued runs or earlier commits.
- Review the focused diff for `SOURCE_CODE/Code.gs` and `tests/wbs_leaf_regression.test.js`. The only intended source change is the shared Progress Log description helper and its three callsites inside `buildWbsDeleteBlockers_()`.
- Confirm no hard-delete guard, archive, approval/rejection workflow, API signature, schema, or live data changed. Rejected logs must continue blocking hard deletion until a traceability-preserving disposition design is approved.
- After source-level CI passes, perform the owner-led isolated test-database/browser retest at the final live-acceptance stage. Capture the exact blocking Log_ID, Approval_Status/legacy Status, reviewer and WBS references. Do not use production data or claim live verification before that retest.
- Keep PR #109 Draft/open/unmerged; no merge, deployment, paid service, or production mutation.


## CI follow-up — WBS diagnostic correction

The new Module deletion diagnostic regression passed on `f7cd85f00bca661941ad2140cff59ae2b6978bc0`; Progress Log Lifecycle Governance also passed. WBS Leaf, WBS Consumer Parity and WP-SI01 Consolidated failed because an existing notification-heading assertion at `tests/wbs_leaf_regression.test.js:2672` expects a frontend expression not present in current `SOURCE_CODE/index.html`. Do not mark CI green. Keep this unrelated assertion unchanged unless separately authorized/scoped; reconcile it as a follow-up. The new source correction remains limited to Progress Log status/reviewer descriptions in `buildWbsDeleteBlockers_()`. No schema/live data/deletion rule/other module changed. PR #109 remains Draft/open/unmerged; no deployment or merge.


## Next action — Milestone save confirmation defect

- Before retrying, verify the original Milestones tab and Audit_Logs read-only for the attempted Project and time. Identify whether a new `Milestone_ID` exists or an existing row changed; do not infer persistence from the success alert alone.
- Apply only the frontend correction in `submitControlsRegistryForm()`: derive a nonblank identity field from `APP_STATE.registryState.idCol` (the server-provided `Milestone_ID`), and use that same value for edit payload construction and mutation confirmation/failure reporting. Do not alter backend persistence, audit, schema, other registries, or Project Register.
- Add targeted create/edit regression tests: create response with Milestone_ID confirms; edit payload uses Milestone_ID (never an `undefined` key); update response confirms existing ID; missing ID contract is rejected before dispatch.
- Run focused and broader relevant workflows; document exact SHA and outcomes. Keep zero-budget, current-branch, no-merge/no-deploy constraints. Live workbook verification remains owner-led and read-only before retry.


## Continuation — LIVE-F117 registry save identity contract

Before further work, re-read the current tracking documents and branch head. LIVE-F117 is a confirmed frontend source defect affecting all seven Project Controls registry save/edit tabs. Use `APP_STATE.registryState.idCol` (populated from backend `res.idCol`) rather than `schema.idCol` in `submitControlsRegistryForm()`. Validate the field before dispatch; never create an `undefined` payload key. Preserve backend allowlists, persistence, audit and strict response checks. Add tests covering all seven registry identity fields, create and edit response confirmation, and missing-id abort. The investigation made no source/test/live-data changes. Do not retry user's reported saves until rows and Audit_Logs are read-only reconciled. Keep existing branch and zero-cost/no-merge/no-deploy rules.


## LIVE-F117 continuation update

Correction is committed on the existing branch: use validated `APP_STATE.registryState.idCol` rather than missing `schema.idCol` in the shared registry save handler. Missing identity aborts before RPC. Regression test added for all seven registry identity mappings and the handler's create/edit/guard contract. Source SHA: `783344a48589201e238b30c3dd535a6fed8cc71c`; test SHA: `2c411111687ccee4371e59b4ad775a9ada9423e5`. Verification is pending: local test execution unavailable and commit-specific Actions lookup returned no runs. Next, execute focused tests and inspect exact-head CI; only then mark source verification complete. Live row/Audit_Logs reconciliation still needed before user retries. No merge/deploy/live mutation.


### Verification update after fixture correction (2026-12-23)
- WP-SI02 Source Integrity Regression on source commit `783344a48589201e238b30c3dd535a6fed8cc71c`: passed.
- Project Controls Registry Mutation Recovery Regression on the same source commit: passed; all 11 tests passed, including backend create/update/delete recovery and mutation confirmation diagnostics.
- API Dispatcher Contract Regression on test commit `2c411111687ccee4371e59b4ad775a9ada9423e5`: failed 1 of 233 tests. The sole failure was existing F98 test fixture `Controls Registry save remains bound...` because the fixture omitted the now-required `registryState.idCol` and still defined `schema.idCol`. The fixture was corrected in commit `2009c150b63492cdee83ddf8b0dfbbaada22d871` to model the server-provided identity contract. A new Actions run for that corrective commit was not returned by the commit-specific lookup, so the rerun is still unverified. The other 232 tests in that run passed.
- Separate workflows on source commit also showed existing failures in WBS Leaf, WBS Consumer Parity, WP-SI01 Consolidated, and API Dispatcher. These are outside this targeted correction; do not claim overall branch CI green. The previously known WBS Leaf/consumer parity assertion drift remains outside this fix.
- The source-level correction is therefore supported by passing WP-SI02 and registry server recovery suites, but the full frontend regression suite still needs rerun against the fixture-correction commit. No live Google Sheets or browser acceptance has been performed.



## LIVE-F117 continuation — exact-head CI passed; live reconciliation remains

Current LIVE-F117 source correction is committed on the existing branch. Source commit: `783344a48589201e238b30c3dd535a6fed8cc71c`; focused test commit: `2c411111687ccee4371e59b4ad775a9ada9423e5`; corrected F98 fixture commit: `2009c150b63492cdee83ddf8b0dfbbaada22d871`.

Exact-head GitHub Actions for the fixture correction passed:
- API Dispatcher Contract Regression — run `51281719825`.
- Progress Log Lifecycle Governance Regression — run `51281719886`.
WP-SI02 Source Integrity passed on the source commit, and Project Controls Registry Mutation Recovery passed 11/11 on the source commit. The previous API Dispatcher failure was the stale F98 fixture, now corrected and verified.

**Next required action:** complete read-only reconciliation of the original Milestones and Deliverables attempts against their register tabs and `Audit_Logs`. Do not retry either save until that reconciliation is complete. If no connected read-only Google Sheets access is available, ask the owner for a sanitized export/screenshot of the relevant project-scoped rows and time-window audit entries. Then record persistence status for each attempt separately. Only after reconciliation may the owner sync the exact branch source to an isolated Apps Script test project and perform controlled create/edit retests.

Do not claim all branch CI is green. Do not merge, deploy, mutate live data, create paid services, or create another branch. Re-read all tracking documents and current source before further changes.


## LIVE-F117 continuation — exact-head CI passed; live reconciliation remains

LIVE-F117 source correction is committed on the existing branch. Source commit: `783344a48589201e238b30c3dd535a6fed8cc71c`; focused test commit: `2c411111687ccee4371e59b4ad775a9ada9423e5`; corrected F98 fixture commit: `2009c150b63492cdee83ddf8b0dfbbaada22d871`.

Exact-head GitHub Actions for the fixture correction passed:
- API Dispatcher Contract Regression — run `51281719825`.
- Progress Log Lifecycle Governance Regression — run `51281719886`.
WP-SI02 Source Integrity passed on the source commit, and Project Controls Registry Mutation Recovery passed 11/11 on the source commit. The previous API Dispatcher failure was the stale F98 fixture, now corrected and verified.

**Next required action:** complete read-only reconciliation of the original Milestones and Deliverables attempts against their register tabs and `Audit_Logs`. Do not retry either save until reconciliation is complete. If no connected read-only Google Sheets access is available, ask the owner for a sanitized export/screenshot of the relevant project-scoped rows and time-window audit entries. Then record persistence status for each attempt separately. Only after reconciliation may the owner sync the exact branch source to an isolated Apps Script test project and perform controlled create/edit retests.

Do not claim all branch CI is green. Do not merge, deploy, mutate live data, create paid services, or create another branch. Re-read all tracking documents and current source before further changes.


## Continuation — LIVE-F117 audit evidence received (2026-12-23)


## LIVE-F117 — owner-supplied Audit_Logs evidence update (2026-12-23)

The owner supplied five live Audit_Logs entries for Project PRJ-BSCS:
- AUD-00147 (15:48:16): CREATE_MILESTONES / MLS-0002 — Offshore Completion Ceremony, Module MOD-006.
- AUD-00148 (15:53:17): CREATE_DELIVERABLES / DEL-0004 — initial TESTING record, Module MOD-001 / Activity ACT-028.
- AUD-00149 (15:55:43): DELETE_DELIVERABLES / DEL-0001 — Marine Survey Deliverables record, Module MOD-002.
- AUD-00150 (15:55:58): DELETE_DELIVERABLES / DEL-0004 — deletion of the initial TESTING record.
- AUD-00151 (15:58:14): CREATE_DELIVERABLES / DEL-0004 — replacement Marine Survey and Engineering Design Final Deliverable Package, Module MOD-002 / Activity ACT-036.

This owner-supplied evidence supersedes earlier statements that no relevant Audit_Logs entries had been inspected. The initial MLS-0002 and DEL-0004 create operations are audit-confirmed. DEL-0004 was subsequently deleted and recreated under the same ID with materially different details; the replacement payload in AUD-00151, not the deleted TESTING payload in AUD-00148, is the latest supplied create evidence. DEL-0001 deletion is also logged, but whether it was intentional is not established.

Audit entries confirm logged operations; they do not independently prove current register-tab contents. Required read-only reconciliation: inspect the current Milestones row MLS-0002 and Deliverables row DEL-0004; verify DEL-0001 is absent and ask the owner whether that deletion was intentional. Do not retry/recreate MLS-0002 or DEL-0004, and do not repeat the DEL-0001 deletion. After row reconciliation, controlled create/edit retesting may proceed only in an isolated Apps Script test project using the corrected branch source.

LIVE-F117 source correction and focused automated verification remain complete as previously recorded. Current row reconciliation and isolated live retest remain pending. No source, test, schema, or live data was changed by this evidence update. No merge, deployment, or production mutation. Do not claim all branch CI is green; retain the existing branch and zero-budget constraints.

Next session: perform only read-only row checks for MLS-0002 and DEL-0004, confirm absence/intent for DEL-0001, then update disposition. Never retry these operations before reconciliation. Do not merge or deploy.


## Apps Script source push workflow — current instructions

The owner approved a workflow-only copy on default branch `main` so the GitHub website can show the manual Actions launcher. Main commit: `655d56dd6f2e5e5cca66b296513a73f5656d610c`. The same workflow file exists on the modernization branch and was re-fetched to verify identical content. No application source was copied/merged to main.

To run in GitHub web UI: Actions → **Push PMS-VRY Source to Apps Script (Test Only)** → Run workflow → choose branch `pms-modernization/workspace-actions-and-compact-forms` → Run workflow. Selecting `main` will cause the job to be skipped by its branch guard. Before running, the repository must have Actions secrets `GAS_TEST_SCRIPT_ID` and `GAS_CLASPRC_JSON` configured. Keep the Script ID pointed at the isolated test project.

The workflow pushes all `SOURCE_CODE/*.gs` and `SOURCE_CODE/*.html` after pulling/preserving the target's existing manifest. It does not deploy or create a web-app version and does not migrate/mutate Google Sheets. Status is PREPARED / NOT YET RUN: do not claim secrets are configured, source was pushed, or live acceptance passed until a successful Actions run and separate runtime checks are observed.


## Apps Script test-push workflow correction — 2026-12-23

- First manual run failed at `clasp push --force` with `Conflicting files found`. Authentication, target-project pull, manifest retrieval, and source staging completed; no successful source push or deployment was reported.
- Corrected `.github/workflows/appsscript-test-source-push.yml` on this modernization branch (commit `1ec1b958e43e0f2600e1df5a7f791a1f9d72fed6`). The workflow now removes pulled local source representations from the temporary staging directory, converts repository `.gs` files to clasp's local `.js` representation, overlays repository HTML, checks required files and source/staging file counts, then pushes the repository source as the complete application source set.
- The target manifest is retained and hash-checked. The workflow remains restricted to the isolated TEST Apps Script Script ID secret; it does not create a version or deploy a web app and does not run database migrations.
- Pending: rerun the workflow from `pms-modernization/workspace-actions-and-compact-forms`; inspect the complete log and confirm the push result. Until a successful run is observed, do not claim that Apps Script source has been updated. No production project or Google Sheets data was intentionally modified.


## Apps Script test-source push — successful run — 2026-12-23

- Manual GitHub Actions run #2 completed successfully: run ID `51288678475`, head commit `0b7442760b58b3281d69f4598abbfa97719b840b`, branch `pms-modernization/workspace-actions-and-compact-forms`.
- GitHub job inspection confirms all steps succeeded, including target project pull, source replacement/staging, and `clasp push --force` to the isolated TEST Apps Script project.
- This confirms the source push command completed successfully for the configured TEST Script ID. It does not constitute Apps Script runtime/browser acceptance, Google Sheets integration testing, or a web-app deployment.
- The workflow preserves the pulled `appsscript.json` manifest and does not create a version/deploy or run database migrations. Production project and production spreadsheet remain outside this workflow's target.
- Follow-up: perform controlled functional verification in the isolated test project; retain live production acceptance for the separately agreed final stage.


## 2026-12-23 — LIVE-F118 Client role export and workload scope hardening

**Owner request:** investigate Client role backend and frontend permissions. Static review confirmed the Client role is intended to be read-only across the project workspace, excluding Procurement & Logistics and Financial Monitoring, with no import/export grant under its server-side permission ceiling.

**Confirmed concerns and corrections:**
- The project module report endpoint previously authorized `view` but did not separately authorize `export`. It now requires both for the requested module. Project Progress reports continue to require WBS/Schedule view permission because the response includes derived project progress.
- Frontend module report and Project Overview export controls now follow the effective `permissions[module].export` grant; handlers also re-check that grant before opening a report. This is UI control only; backend authorization remains authoritative for server-generated report data.
- Team Workload resource roll-up previously aggregated across every project assigned to the account. For Client role only, the roll-up is now limited to the currently selected project; existing non-Client multi-project roll-up behavior is unchanged. Project assignments returned by the endpoint remain scoped to the active project.

**Regression coverage:** added tests in `tests/wp_si07_frontend_api_alignment.test.js` for report export authorization, Client workload roll-up scoping, and frontend export permission gating. Exact final source/test head: `57363e3e9998a359e2c6b3990053135f6f38a87c`. API Dispatcher Contract Regression passed (run `51298210667`); Progress Log Lifecycle Governance Regression passed (run `51298210440`). Additional workflows triggered by the source changes passed on intermediate source head `931fd24c3265b0d6cdf05e9dfaf7ed908b80f9f6`: WP-SI02 Source Integrity, WP-SI01 Consolidated Source, Composite Permission, Project Progress and Client Presentation Security, Progress Reporting Output Security, Database Schema, Database Import Preflight, WBS Leaf, WBS Consumer Parity, Dependency and Archive Recovery, and Project Controls Registry Mutation Recovery. These automated checks are source-level evidence only.

**Open policy decision (not changed):** Project Overview includes risks/issues and Weekly Report narrative fields such as management-attention requirements, concerns and next steps. Client currently has view grants for those modules. No field-level redaction was introduced because the intended Client disclosure policy for those fields has not yet been explicitly defined. Confirm whether those narrative fields are approved for external Client visibility before altering the data contract.

**Live acceptance:** pending. No TEST Apps Script source push, deployment update, production deployment, merge, Role_Permissions sheet edit, database mutation, or live Client-account test was performed. PR #109 remains open/draft/unmerged. Next: sync exact tested source to isolated TEST Apps Script project and verify Client cannot generate module/overview exports, cannot see cross-project workload roll-up, cannot access procurement/finance/admin/import-export/audit pages, cannot mutate records, and cannot access unassigned Project IDs. Also verify authorized view pages still load normally.


## 2026-12-23 — LIVE-F119 Client project-only interface correction (source and regression coverage)

**Owner requirements:** Client accounts must not see Portfolio Dashboard, Project Register, Users & Permissions, Team Workload, Procurement & Logistics, or Financial Monitoring; login must land on a project-selection message and show the assigned project workspace only after selection; no Add Module, Add Activity, or Add Task controls; remove the Client Deck button.

**Source changes in `SOURCE_CODE/index.html`:** introduced a dedicated Client project-selection landing view and Client-role detection; fresh Client login clears any prior selected-project UI state and opens the landing view; successful project-list refresh populates the project selector while retaining only a still-authorized selected project; deselection returns to the landing view. Client top-level PMO navigation and Team Workload/Procurement/Financial tabs are hidden independently of the underlying project-list retrieval permission. The Client Deck action button was removed. WBS Module/Activity/Task form panels and generated add triggers are suppressed for Client, while the read-only hierarchy and dependency tables remain visible. Project-list load failure now clears stale dropdown options, selected project state and project navigation, and presents a clear Client landing error rather than leaving stale options available.

**Permission boundary:** retained the Client Portfolio `Can_View` grant required by the existing assigned-project list retrieval flow; this is not exposed as a Portfolio screen or navigation option. No Role_Permissions data, backend authorization, schema, or live Google Sheets data was changed. Backend read-only and project-assignment enforcement remains authoritative.

**Regression coverage added:** `tests/wp_si07_frontend_api_alignment.test.js` checks Client-role detection, hidden PMO navigation and excluded modules, project-first landing and selection transitions, hidden WBS creation triggers/forms, Client Deck button removal, and stale project-selector clearing. Automated test execution and CI are pending; do not claim pass until exact-head workflows complete. No Apps Script TEST source push, deployment, merge, or production action was performed. Await isolated TEST browser acceptance for Client login, assigned-project selection, project-only navigation, WBS read-only display, and no stale selector options after a simulated list-load failure.

**Branch:** `pms-modernization/workspace-actions-and-compact-forms`; PR #109 remains draft/open/unmerged. Zero-cost policy and existing branch isolation retained.


### LIVE-F119 direct-route hardening and exact-head CI update — 2026-12-23

A final UI authorization review tightened direct navigation as well as hiding menu entries: Client accounts are now denied direct UI switches to Project Register and Users & Permissions, and direct calls to `selectProjectTab()` reject Team Workload, Procurement & Logistics and Financial Monitoring even if a stale or broader page-access map were present. Role-navigation reconciliation also treats Register and Users as unavailable to Client and safely falls back to the selected project workspace or project-selection landing.

**Exact-head CI:** all 14 workflows triggered by source/test commit `f5e9c107b79f6ef0235df4134c007539a058650f` completed with conclusion `success`: API Dispatcher Contract (51306126303), Project Progress and Client Presentation Security (51306126137), Dependency and Archive Recovery (51306126259), Project Controls Registry Mutation Recovery (51306126095), WP-SI02 Source Integrity (51306126130), WBS Leaf (51306126222), Weekly Report Contract (51306126296), WP-SI01 Consolidated Source (51306126138), WBS Consumer Parity (51306126139), Database Import Preflight and Recovery (51306126205), Progress Log Lifecycle Governance (51306126116), Composite Permission (51306126114), Database Schema (51306126228), and Progress Reporting Output Security (51306126009). These are exact-head automated workflow results for the first Client-interface implementation commit; the follow-up direct-route hardening commit still requires its own CI.

**Still pending:** isolated TEST Apps Script source push and Client-account browser acceptance. No live source push, deployment, database mutation, merge or production action.


### LIVE-F119 final exact-head CI verification — 2026-12-23

The follow-up direct-route hardening commit `9fa82b18981efcefd0baedab3e5711894185f955` completed all 14 triggered GitHub Actions workflows successfully: API Dispatcher Contract (51306396413), Project Progress and Client Presentation Security (51306396579), Dependency and Archive Recovery (51306396365), Project Controls Registry Mutation Recovery (51306396598), WP-SI02 Source Integrity (51306396341), WBS Leaf (51306396328), Weekly Report Contract (51306396366), WP-SI01 Consolidated Source (51306396333), WBS Consumer Parity (51306396332), Database Import Preflight and Recovery (51306396334), Progress Log Lifecycle Governance (51306396389), Composite Permission (51306396387), Database Schema (51306396450), and Progress Reporting Output Security (51306396390). All conclusions were `success`.

**Source implementation and automated regression coverage are complete.** Isolated TEST Apps Script source push, deployment/version update, and Client browser/live acceptance have not been performed. The source remains on the existing modernization branch; PR #109 remains draft/open/unmerged. Do not report runtime or browser acceptance as passed until the owner completes those checks.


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


## LIVE-F121 — PPCS login-first startup; suppress automatic Google-session bootstrap (2026-12-23)

**Owner-reported live behavior:** opening the web app showed the loading/dashboard state ("Signing In"), attempted Google-account/session verification automatically, and then returned to the PPCS login panel when that verification failed. This did not match the intended login-first user experience.

**Root cause confirmed in source:** the page-load tail called `initApp()` whenever the explicit-sign-out flag was absent, including when no PPCS session token existed. `initApp()` called `apiGetBootstrapData()`; without a PPCS token, `getCurrentUserContext_()` attempted to identify the visitor through `Session.getActiveUser().getEmail()`. The loading box was also initially visible, and the application shell was not in its logged-out state until JavaScript reached the end of the large page.

**Source correction on the existing modernization branch:**
- The document now starts in the logged-out visual state, so the PPCS login card is the first visible interface rather than the loading/dashboard shell.
- Added `initializePpcsStartup_()`: no PPCS token means show the PPCS login panel immediately and do not call bootstrap or attempt Google identity lookup; a stored PPCS token restores the shell and is validated through the existing bootstrap path.
- Explicit sign-out clears any stale PPCS token and leaves the login panel visible.
- A rejected/expired token is cleared on bootstrap rejection or transport failure before returning to login.
- Google Identity initialization still renders the Google sign-in button; no automatic `google.accounts.id.prompt()` was added. Google authentication remains user-initiated.

**Changed files and commits:**
- `SOURCE_CODE/index.html`: `5705045107837c14365c11c2a7de4a8e042b3dc1`.
- `tests/wp_si07_frontend_api_alignment.test.js`: `457c0a7fe6cb57239ce3096a9f9a6eff4607f0cf`.

**Regression coverage added:** unauthenticated first load does not invoke `initApp()`; existing PPCS token restores the shell; explicit sign-out clears stale token; invalid/expired token failure clears the token; Google Identity remains button-rendered without One Tap prompt.

**Scope and safety:** no server authentication logic, Google OAuth credential verification, user permissions, database schema/data, deployment configuration, TEST Apps Script project, or production deployment was changed. No deployment or live browser test has been performed. PR #109 remains open/draft/unmerged; zero-cost policy and branch isolation remain in force.

**Next verification:** inspect exact-head GitHub Actions results for the source and test commits. Once automated checks pass, sync only to the isolated TEST Apps Script project through the established workflow and test: (1) anonymous first load shows PPCS login immediately; (2) no Google verification starts until the Google button is clicked; (3) username/password login works; (4) Google sign-in works when explicitly selected; (5) valid PPCS session restores; (6) expired/invalid session returns to login. Do not touch production.


### LIVE-F121 verification addendum — fixture compatibility and exact-head regression results

The first API Dispatcher Contract run on source/test commits `5705045107837c14365c11c2a7de4a8e042b3dc1` / `457c0a7fe6cb57239ce3096a9f9a6eff4607f0cf` exposed one regression-test fixture issue: an existing stale-bootstrap test's mocked `sessionStorage` did not implement the newly used `removeItem()` method. The production logic was retained; the test fixture was corrected to model browser `sessionStorage` accurately in test commit `ddb7acb00e519cf9d20f7c320db59e3e7520c76a`.

**Corrected exact-head CI:** API Dispatcher Contract run `51319131918` — success; Progress Log Lifecycle Governance run `51319131938` — success. The other 13 source-triggered regression workflows for source commit `5705045107837c14365c11c2a7de4a8e042b3dc1` completed successfully. Thus the original API workflow failure was isolated to a test double, fixed, and rerun successfully; no production defect was identified by that failure.


### LIVE-F122 — Google account retry button wording

**User-reported UI refinement:** the login panel's secondary button label, “Retry signed-in Google account,” was unclear.

**Source review:** the control invokes `retryGoogleAuthentication_()`, which retries `apiGetSessionContext` for the browser's currently signed-in Google identity. It does not initiate the Google Identity sign-in flow; the separate Google-rendered button above it remains the explicit Google sign-in action.

**Correction:** changed only the secondary control's visible label to **“Retry Google account check”** so its wording matches its existing behavior. No authentication flow, API call, token handling, permission rule, or deployment setting was changed.

**Regression coverage:** added an assertion that the retry control retains its existing handler and API action while displaying the corrected label.

**Verification boundary:** source and test changes are committed to the existing modernization branch. Automated CI and TEST browser acceptance remain pending; no Apps Script push, deployment, or production change was performed.


### LIVE-F123 — Remove duplicate Google retry control

**User-approved UI decision:** retain one Google authentication action on the login panel and remove the separate retry button. The Google Identity-rendered control is the sole Google sign-in option; the username/password form remains unchanged.

**Source correction:** removed the secondary “Retry Google account check” button and its now-unreferenced `retryGoogleAuthentication_()` handler. The existing Google Identity `renderButton` initialization and its user-initiated authentication callback remain intact. No automatic Google prompt, API behavior, credential verification, permissions, or deployment settings were introduced or changed.

**Regression coverage:** replaced the prior retry-label assertion with checks that the login panel retains the Google Identity button container and renderer, contains no duplicate retry control/handler, and does not invoke One Tap automatically.

**Verification boundary:** committed to the existing modernization branch only. Automated CI is pending; no TEST Apps Script push, deployment, or production change was performed.


### LIVE-F123 correction — Restore button; change label only

**Correction to the previous implementation:** the user explicitly wanted the existing Google account control retained and its label changed to **“Continue with Google”**. Removing the control and its handler was incorrect.

**Final source change:** restored the secondary login control and its original `retryGoogleAuthentication_()` handler, with only the visible label changed to “Continue with Google”. The handler's existing `apiGetSessionContext` behavior is preserved. The separate Google Identity-rendered button and all other login/authentication behavior remain unchanged.

**Regression coverage:** updated the frontend test to require the retained control, exact requested label, original session-context handler, and Google Identity renderer.

**Verification boundary:** source and test are committed to the existing modernization branch. CI pending. No TEST Apps Script push or production deployment was performed.


### WP-UX — Project Overview KPI drill-downs

**User-requested feature:** Project Overview record-based KPI cards now open a right-side drill-down panel instead of acting as static summaries.

**KPI scope:** Pending Deliverables, Open Risks, Open Issues, Open Approvals, and Milestones Achieved. Progress, earned project weight, and Project Status remain non-list summary indicators.

**Panel behavior:** Shows the selected project's matching records with available reference/ID, description/title, status, owner, and relevant date. Each row offers **View details**, which opens the existing read-only record details modal. Empty results display an explicit no-matching-records message. The drawer closes on backdrop/close controls and is guarded against showing stale data after the selected project changes.

**Status consistency:** Deliverables exclude approved/closed/completed; risks exclude closed/resolved/accepted; issues exclude closed/resolved; approvals exclude approved/approved-with-comments/approved-with-conditions/rejected. Milestones show all active project milestones so achieved, ongoing, and delayed records can be inspected.

**Authorization and data integrity:** Approval records are returned only when the caller is an administrator or has explicit `Approvals.view` permission; otherwise the KPI remains unavailable/disabled and no approval detail records are sent. Approval counts now use the same active, non-archived project-scoped records as the drill-down. Milestone and approval records omit internal sheet row indexes. No schema, sheet data, credentials, deployment settings, or production resources were changed.

**Regression coverage:** Added checks for all five clickable KPI cards, drawer and record-detail behavior, project scoping, approval-view authorization, response contract validation, and status filtering for each list.

**Verification boundary:** Source, tests, and tracking updates are committed to the existing modernization branch. CI and TEST browser acceptance are pending. No TEST Apps Script push or production deployment was performed.


**CI verification update:** The first API Dispatcher run exposed two test-fixture/assertion issues (the existing Project Overview response fixture lacked the newly required milestone/nullable-approval fields, and the approval button is rendered conditionally in the template). Both test-only issues were corrected; no runtime source rollback was required. The exact source/test head `39ec546674439206ec60a7ce4a830a52f4b2539c` then passed API Dispatcher Contract Regression and Progress Log Lifecycle Governance Regression. The API Dispatcher log confirms **248 tests passed, 0 failed**, including all three new KPI drill-down tests. TEST Apps Script/browser verification remains pending; no TEST push or deployment was performed.


### Next session — LIVE-F124 Escalations response contract

The user reported the Exception & Escalation Workflow warning: “Escalation response is incomplete or malformed. Refresh the Escalations view before relying on these records.”

Root cause was confirmed: overdue Schedule Risk candidates returned by apiGetEscalationsDataLocked_() omitted scopeType, which is mandatory under isConfirmedEscalationsResponse_(). The source projection was corrected to return scopeType: 'PROJECT', normalized project identity/link fields, and string-safe title/notes. F89 regression coverage was added.

Commits: source 97436f04e104e9c4d74306df0b02fff67ccfd681; test 6c2505737a415184c4545fface74ac659a3add25.

Next: inspect exact-head GitHub Actions results; fix any test-only issues if found; then report source-level outcome and use only the approved TEST verification process. Do not push to Apps Script or deploy to production without explicit authorization. Do not modify live Google Sheets data/schema during this defect fix.


## 2026-12-24 — Baseline integrity CI reconciliation

The first source-hardening commit triggered three broader regression failures because the existing `baseline capture audits an audit-write failure after the baseline row is inserted` test fixture did not simulate the new read-back lookup. The production read-back guard was retained. The fixture was updated to return the inserted baseline row by Baseline_ID, preserving the original assertion that a subsequent CREATE_BASELINE audit failure is recorded as a partial persistence outcome.

**Latest verified CI evidence:**
- API Dispatcher Contract Regression — run `51388175397`, success; this executes `tests/wp_si07_frontend_api_alignment.test.js`, including the three new baseline-integrity regressions.
- Progress Log Lifecycle Governance Regression — run `51389780282`, success.
- WBS Consumer Parity Regression — run `51389780196`, success.
- WP-SI01 Consolidated Source Regression — run `51389780308`, success.
- WBS Leaf Regression — run `51389780205`, success.

The three broader suites that initially failed passed after the fixture correction. This confirms the failure was in stale test setup, not a reason to remove read-back verification. The latest fixture correction commit is `91062f5db6a6233175234454fdc85a3c6394730d`. Source hardening commits remain `a1898197680384ed5a0dd25f488dfc005aebf3cc`, `bbdf3978f8cb44c66c3a62dedf69461b5e56cb64`, and `d76613701c7199f222344973e0b24513499b7dda`.

**Current disposition:** Applicable source regression workflows are green on the corrected branch state. PR #109 remains Draft/open/unmerged; `main` untouched. No Apps Script push, live Sheets read/write, deployment, merge, or production action occurred. The affected live Project_Baselines and Audit_Logs entries remain to be inspected read-only by the owner before any retry of the affected weight change. WP-PERF06 remains open for final user-controlled live/runtime/browser verification; no performance improvement claim is made.


## 2026-12-24 — Owner-led read-only baseline incident evidence and source-path assessment

The owner completed read-only inspection of the live `CENTRAL PROJECT REPORTING DATABASE` for `PRJ-BSCS`. Raw sheet inspection confirms `Project_Baselines` contains one matching row: `BL-001`, Revision 1, with an empty `Snapshot_JSON` (0 characters). No `BL-002` row was found. `Audit_Logs` contains two matching partial-failure events: `AUD-00122` for `BL-001` at 2026-12-22 04:44:07 UTC and `AUD-00124` for `BL-002` at 2026-12-22 05:06:34 UTC. Both records have empty `Previous_Value`, `Updated_Value`, and `Reason_For_Change`. The owner cannot confirm whether either baseline row or its snapshot was manually deleted/cleared; manual alteration remains a possible but unverified explanation. Do not classify this as application-caused data loss.

**Source-path review (repository branch only):** `apiCreateProjectBaselineLocked_` builds a JSON snapshot, inserts the baseline, reads it back, validates the JSON object, and then writes `CREATE_BASELINE`. Its catch path calls `auditProjectBaselinePartialFailure_` with persistence stage, insert flags, attempted record, and error. `writeAuditLog_` is designed to serialize non-empty previous/updated values. The current `index.html` weighted-recalculation handler calls `showBaselineRevisionResult_`, which has a distinct failure notification when `baselineCapture.success` is false; the direct baseline-capture handler also checks the returned success and baseline identity before showing success. Thus the repository source contains explicit failure-notification paths, but this does not prove which version was deployed or what the owner actually saw during the December 22 attempts.

**Unresolved discrepancy:** the repository failure-audit path is designed to populate diagnostic values, while the two live audit rows are blank. Possible explanations include deployed-source/version mismatch, failed/altered audit persistence, or manual modification of audit cells. Available evidence does not distinguish them. No notification defect is confirmed; notification accuracy in the actual December 22 execution remains unverified.

**Next controlled action:** stop additional live database probes. Compare the exact deployed Apps Script source/version (especially `apiCreateProjectBaselineLocked_`, `auditProjectBaselinePartialFailure_`, `writeAuditLog_`, and the frontend baseline notification handlers) with this repository branch, and review retained Apps Script execution details if available. Continue source-level diagnosis and regression coverage only where an evidenced gap is found. No baseline retry, recalculation, weight change, row edit/delete/repair, deployment, merge, rebase, or `main` modification is authorized by this investigation. WP-PERF06 remains open pending cause disposition and owner-controlled final validation.


## 2026-12-24 — Follow-up source review: baseline persistence, audit payload, and UI notification

Reviewed current repository source on `pms-modernization/workspace-actions-and-compact-forms` (read-only; no source changes). `apiCreateProjectBaselineLocked_` constructs `Snapshot_JSON`, inserts the row, reads it back, checks exact snapshot equality, parses it as a JSON object, and only then writes `CREATE_BASELINE`. Its catch path calls `auditProjectBaselinePartialFailure_` with a structured payload containing `Persistence_Stage`, insert-attempt/completion flags, the attempted baseline record, and the error message. `writeAuditLog_` serializes non-null updated values and the reason into the corresponding audit columns. Therefore, if this exact source version executed through that failure-audit call, its intended audit payload should not be empty. The live blank payloads remain unexplained and are consistent with—but do not prove—deployed-source divergence, a different/older audit implementation, post-write manual clearing, or a partial/altered persistence path.

The weighted-recalculation path first writes `RECALCULATE_PROGRESS`, then separately calls baseline capture and returns `baselineCapture` with its own success/uncertain/error state. The UI has explicit separate messaging: the recalculation handler calls `showBaselineRevisionResult_`; the direct capture handler verifies response success and matching Baseline_ID/Project_ID before showing success; policy-update handling also displays an uncertain-capture warning. This confirms the repository includes failure-notification branches, but cannot establish which deployment or message was active/seen on 2026-12-22.

**Coverage observation:** the inspected `tests/project_progress_integrity.test.js` covers progress-policy behavior and stubs baseline capture in related tests, but no dedicated test was found in that file for the baseline insert/read-back/partial-failure audit payload sequence. This is a candidate narrow regression-test gap, not yet an approved source change. Do not add a speculative fix until deployed-source comparison and failure-stage evidence establish an actionable defect.

**Current disposition:** repository source notification paths are present; notification defect is not confirmed. Live baseline data is incomplete, but manual deletion/clearing remains possible and application-caused data loss is not established. Next evidence required from owner: deployment/version details for the December 22 deployment and any retained Apps Script execution records for the two attempts. No further live database probing is required at this stage. Continue with source/deployment comparison only; no recalculation, baseline retry, row mutation, repair, deployment, merge, rebase, or main-branch modification.

## Client Deck launcher restoration — 2026-12-24

**Finding:** The Client Deck modal and server APIs remained in the active source, but the workspace-header launcher had been removed during the Client project-only interface change. This unintentionally removed the entry point for Administrators and other privileged project-management roles as well as hiding it from Clients.

**Correction on branch pms-modernization/workspace-actions-and-compact-forms:** restored a compact Client Deck action in the Project Workspace header. The action is shown only when a project is selected and the signed-in role is Administrator, Project Director, Project Manager, or Assistant Project Manager. Client, Management, and Project Team Member roles do not receive the launcher. The click handler independently rejects non-privileged roles and requires explicit Client_Presentation_Export view and export grants before opening the generator.

**Security boundary retained:** no role grants, permission ceilings, server authorization, or live Role_Permissions rows were changed. apiGetPresentationScopeOptions continues to require privileged-role authorization plus Client_Presentation_Export view; apiGenerateClientPresentation continues to require privileged-role authorization plus Client_Presentation_Export export and source-module permissions. The button's visibility does not grant access. Administrators will see the launcher but must still have the explicit module grants configured before generating or publishing a deck.

**Regression coverage:** replaced the obsolete assertion that the launcher must be absent with checks for privileged-role visibility, Client/Management exclusion, project-selection visibility, front-end permission gating, and the existing server-side view/export checks. Automated execution and exact-head CI are pending; no pass is claimed until observed.

**Acceptance boundary:** source changes only. No live Sheets permission changes, Apps Script runtime/browser test, deployment, merge, or paid service was performed. The owner-controlled runtime/browser acceptance remains pending.

**Exact-head regression result — 2026-12-24:** the first API Dispatcher run on e86434ee8d0805438cc6aa072ed4d5611d28f54d exposed one existing Client Deck loader test fixture that did not supply the newly required privileged-role and explicit permission context. The fixture was corrected without weakening the production guards. The corrected source/test head 2d3c5b1ff46690a5f37167a00da0194d481a539b passed the API Dispatcher Contract Regression: **259/259 passed, 0 failed, 0 skipped** (run 51396270089). This is source/mock CI only; it does not establish browser, Apps Script runtime, or live Sheets acceptance.


## Continuation instruction — 2026-12-24 scoped export action change

Continue from the latest head of `pms-modernization/workspace-actions-and-compact-forms`. The owner approved removal of the shared `Export Report` action only on Project Overview and Gantt Chart. The separate Project Overview `Build Overview Report` stays. Other tabs' shared exports stay permission-gated. Gantt view/render/baseline functions stay; only the Gantt-specific print/export branch was removed. Client Deck is retained in full, including launcher, frontend/backend, routes, permissions, Presentation.html, module registration, schema and data. Do not re-open the retired Client Deck removal request.

Latest source commit: `03ba4af5c0c07b38f3278dc444a39e615b073256`; test commit: `d66b16d98c1edc87fa223ac3ea79c90b03ca2146`. F72A/F72B tests added; exact-head CI still needs execution/confirmation. Record results and update this continuation document and handoff. No merge/deployment/Apps Script push/live Sheets/main-branch modification. Preserve zero-cost policy and defer live/browser/runtime acceptance to final user-led testing.


**CI status update:** The first API Dispatcher attempt failed only because an older assertion still expected the previous shared-export visibility expression (260/261); the new tests passed. The assertion was corrected. On `e75086ae9e2cf759ee08ff612098cb431a436139`, API Dispatcher #691 passed 261/261 and Progress Log Lifecycle Governance #4060 passed 28/28 (zero failures/skips). Continue to defer browser/runtime/live Sheets acceptance, deployment and merge.


**Final source/test state:** The Gantt Chart shared-export permission mapping was removed along with its print/export branch; Project Overview's Projects mapping remains for Build Overview Report. Final source commit `04adc610c51412fb8aab85d70853368bc03c2173`, test commit `82062b4fa6a0dbba43f29120810a44030093f776`. API Dispatcher #693 passed 261/261 and Progress Log Lifecycle #4066 passed 28/28 (zero failures/skips). Documentation-only commits may follow; do not alter the tested source/test state without rerunning the applicable regressions.
