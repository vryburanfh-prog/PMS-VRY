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
## Live-test handoff — LIVE-F116 exact WBS deletion blockers (2026-12-23)

Permanent WBS deletion now returns specific project-scoped blocker details instead of only a generic child-record/history message. For Module: lists linked Activities, Tasks and Progress Logs. For Activity: lists child Tasks and linked Progress Logs. For Task: lists Progress Logs and schedule Dependencies with predecessor/successor context. Each item includes its record ID and available descriptive fields; category totals and a capped list are shown. UI says no deletion was performed for this guard rejection, not that the outcome is unknown. No cascade mutation; archive remains the safe alternative. Final tested source/test head `bcac5dcad6bbe2c4a1447357b9a46a0b8013fdc1`: API Dispatcher 232/232 (`51273557126`), Progress Log Lifecycle (`51273557150`), WBS Leaf (`51273419956`), WBS Consumer Parity (`51273421780`) passed. Sync to isolated Apps Script project and test Module, Activity and Task blockers plus cross-project exclusion and safe delete. No production deployment or live mutation. Details in `LIVE_TEST_DEFECT_REGISTER.md` → LIVE-F116.

---

## Live-test handoff — LIVE-F115 global browser dialog modernization (2026-12-23)

The remaining native browser `confirm()` and `prompt()` cases have been investigated and migrated globally in `SOURCE_CODE/index.html`. Shared SYSTEM CONFIRMATION and SYSTEM INPUT dialogs now complement SYSTEM NOTIFICATION. All prior prompt/confirm use cases are covered: WBS archive/delete, baseline capture, Project archive/restore, registry delete, daily progress delete/review, Weekly Report delete/void, workload/procurement/financial deletes, database repair/restore/migration/Start Fresh, digest reconciliation, password reset, user deletion, and user status changes. Every executable native `confirm()` / `prompt()` call in the main app HTML has been eliminated. Inputs preserve cancellation/defaults; typed confirmation requirements remain; temporary password entry is masked. Final source/test head `80e2e29584688041f706da70e370af64c6aee35e`: API Dispatcher Contract 230/230 passed (`51271384444`), Progress Log Lifecycle passed (`51271384392`), inline script syntax validated. Tests now use async dialog adapters. Live acceptance still required after exact branch sync to isolated Apps Script project; verify alert, confirm, input, cancellation, typed destructive phrase, masked password field, dark theme and mobile layout. No production deployment or live mutation. Full details: `LIVE_TEST_DEFECT_REGISTER.md` → LIVE-F115.

---

## Live-test handoff — LIVE-F114 Progress Log Delete (2026-12-23)

Source/test work is complete on `pms-modernization/workspace-actions-and-compact-forms`. `Project Progress` now offers Delete for Submitted logs to authorized users. Server allows privileged roles with Progress delete permission and Project Team Members to delete only their own Submitted logs under Progress edit permission. Approved/Rejected logs and logs with an `APPLY_PROGRESS_LOG` audit event remain undeletable. Every deletion is audited with the prior record; partial failures trigger reconciliation guidance. WBS hard-delete guards were deliberately preserved; use Archive when reviewed progress history remains. Final tested head `4cbbd125c3c8bd63cb18be7bdc15f684f3559c09`: Progress Log Lifecycle 28/28 passed (push `51268526796`, PR `51268536582`); Weekly Report Contract `51268536685`, Weekly Report Mutation Recovery `51268536467`, Project Controls Registry Mutation Recovery `51268536491` passed. Initial failure was a test-only stale permission-expression assertion, corrected before final green runs. Live test only after syncing exact source to isolated Apps Script test project: delete disposable Submitted log, verify row removed and prior values retained in Audit_Logs; then verify WBS deletion is available only if no other references remain. Verify own-log restriction for Team Members and no Delete for Approved/Rejected. No deployment or live data operation. Full record: `LIVE_TEST_DEFECT_REGISTER.md` → LIVE-F114.

---



## UI handoff — SYSTEM NOTIFICATION dialog verified (2026-12-23)

All dashboard `window.alert()` calls now display a branded in-app **SYSTEM NOTIFICATION** dialog rather than a browser-native alert naming the Apps Script embedded origin. Message rendering uses `textContent`; accessibility, focus, responsive layout, and dark theme are covered. `confirm()` and `prompt()` remain native browser dialogs. Source commit `2a1de7c974fae0844e3f794fe9b0412bafd86ef5`; final test commit `7b2e4b833509e8fab3e853187f7f459313743cc2`. Exact-head workflows passed: API Dispatcher Contract `51267148197`; Progress Log Lifecycle `51267148184`. An initial test-only regex syntax failure (72/73) was corrected; final exact-head rerun passed. Next live step: sync branch source to isolated Apps Script test project and verify alerts show SYSTEM NOTIFICATION without the origin string. No deployment occurred.



## UI handoff — SYSTEM NOTIFICATION dialog (2026-12-23)

The application now routes existing `window.alert()` calls to an in-app modal titled **SYSTEM NOTIFICATION**, removing the long Apps Script embedded-page origin from ordinary alerts. Message text is inserted via `textContent`; dialog includes accessible alert-dialog semantics, OK focus, responsive layout and dark-theme styling. Native `confirm()` and `prompt()` are intentionally unchanged in this scope because they collect synchronous decisions/typed input. Source commit `2a1de7c974fae0844e3f794fe9b0412bafd86ef5`; regression tests commit `186047fcec040974d4ddf1074e4b7a282f06107d`. Exact-head workflows `51266894778` (API Dispatcher Contract) and `51266894781` (Progress Log Lifecycle) were queued at documentation time. Check final results, inspect failures if any, then record outcomes. No deployment/live browser acceptance has occurred.



## Live testing handoff — shared mutation response serialization (2026-12-23)

Source audit found a response-shape hazard: `updateRecordById_()` returns raw spreadsheet Date cells, unlike the normalized database read helpers; several mutation APIs return those records. A recursive serializer was added at `Security.gs:apiDispatch()` to normalize nested Date values using the Apps Script timezone, while preserving strict client confirmation and all write/audit behavior. Source commit `424e63bcb0969eb9fa9dc22d7daf0e593cba4294`; API Dispatcher tests passed 226/226 (run `51265346346`). Latest additional exact-head checks all passed: Database Schema `51265547823`, WP-SI01 `51265547735`, Progress Log Lifecycle `51265559382`, Weekly Report Contract `51265559480`, Weekly Report Mutation Recovery `51265559349`, Project Controls Registry Recovery `51265559311`, WP-SI02 `51265429410`. LIVE-F113 awaits isolated Apps Script retest; do not claim live closure. Owner confirmed Project and Audit_Logs persisted during the original attempt. LIVE-F112 remains open. No deployment/live data operation. Consult `LIVE_TEST_DEFECT_REGISTER.md`.



## Live testing handoff — shared mutation response serialization (2026-12-23)

Cross-form source audit found `updateRecordById_()` returns raw spreadsheet `Date` cells in `previous`/`updated`, unlike database read helpers that normalize Dates. Multiple API mutation endpoints return those updated records; all dashboard RPCs use `apiDispatch()`. Added a common response serializer at the dispatcher boundary to normalize nested Date values, omit unsupported object properties, normalize undefined array entries, and reject circular results. Strict frontend identity/scope checks remain unchanged. Source commit `be1550ca03a09f8239e8af09047aebb07dfbef66`; regression test commit `22a4f210149076bac9d325bb3c13eb44522522e7`. Exact-head CI must be checked before marking verified. LIVE-F113's observed Project write and Audit_Logs entry were confirmed by the owner; alert was a false-negative confirmation. This correction is not deployed. After CI, owner must synchronize exact source to isolated Apps Script test project and retest Project plus representative WBS, Controls Registry, Progress, Weekly Report, Team Workload, Procurement/Financial and User edit/save flows as relevant. If still failing, compare live API dispatcher and inspect sanitized execution log. LIVE-F112 remains open. See `LIVE_TEST_DEFECT_REGISTER.md`.



## Live defect handoff — Project save response and cross-form audit (2026-12-23)

Owner confirmed LIVE-F113's attempted Project update was recorded in both `Projects` and `Audit_Logs`. Treat this specific attempt as successfully persisted/audited despite the frontend's false-negative “no structured server response” alert. The technical cause of the missing/unaccepted response remains open. The user also requested investigation across all other edit/save forms. Initial inventory shows the shared strict confirmation helper is used in Project Register, Module/Activity/Task WBS, Controls Registry, generic record forms, and selected progress/reporting flows. Continue by mapping every frontend mutation handler to its exact backend return contract and adding focused regression coverage; do not weaken validation globally. LIVE-F112 (password-login User edit requires Email) remains open. See `LIVE_TEST_DEFECT_REGISTER.md`. No source fix or live data mutation has been made yet.



## Live testing handoff — 2026-12-23

The authoritative live defect record is [`LIVE_TEST_DEFECT_REGISTER.md`](LIVE_TEST_DEFECT_REGISTER.md). Open defects: LIVE-F112 (username/password User edit unexpectedly requires Email; inspect role and boolean `Has_Password_Login` response) and LIVE-F113 (Project Register success callback received no structured response; do not retry until the original Project row and `Audit_Logs` are reconciled). Current source review confirms the Project backend is designed to return `{success:true, project:...}`; live source synchronization/serialization/runtime cause is not yet established. No source fix or live data mutation has been performed for these reports. Next: collect sanitized runtime evidence, reconcile the Project write outcome, compare live Apps Script source with the existing development branch, then implement only the smallest evidence-backed fix and regression test. Keep both defects open until user live retest passes.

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

## WP-CR11 — Database lifecycle consolidation handoff (2026-12-23)

**Current state:** User approved a six-function Database Management target. The branch is `pms-modernization/workspace-actions-and-compact-forms`; PR #109 remains Draft/open/unmerged. Latest source/test checkpoint: `3c49e172191d25b650f1ca50322489114b82ab37`; branch tip after tracking-document updates: `afcb5b144045d9e81786e64cea83c45ced050c08`.

**Six responsibilities:** (1) Audit Database Completeness through read-only Cutover; (2) Repair Database Structure from an approved schema-v8 plan; (3) Back Up Current Database; (4) Restore from Previous Database; (5) Start Fresh Database while preserving agreed security/login data and rebuilding Role_Permissions from the approved baseline; (6) Database Integrity Verification and Operation History.

**Confirmed source gaps:** Start Fresh currently preserves existing Role_Permissions and does not call `seedDefaultPermissions_()`. It also preserves System_Settings, all Audit_Logs, PMO_Digest_Dispatches, Roles and Import_Export_History; it clears Project_Assignments and operational tabs. Exact preservation of Users, credentials, sessions, login audit events, settings and workbook-only rows must be resolved from dependencies before changing reset behavior. Existing `seedDefaultPermissions_()` is additive and preserves explicit permission values; if reset is intended to restore the full approved baseline, its invocation/preceding row handling must be designed and tested deliberately.

**UI gaps:** database transfer modal exposes disabled blank-template creation and schema-v7 upgrade; neither belongs in the six-function target. Scoped CSV export remains in Governance / Data Exports and is not a full-workbook export. Backup is structural verification only. Restore is sequential and lacks full destination read-back verification.

**Next actions:** inspect settings and authentication/audit consumers; define a precise preservation/clear/reseed manifest; implement the controlled repair and post-operation verification paths only where source contracts support them; simplify the modal and wire Cutover navigation; add tests; rerun exact-head CI; update all tracking docs. Do not run a live reset, restore, backup, migration, or staging copy. No deployment or merge.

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

> **OWNER-DIRECTED PROGRAMME CHANGE — 2026-12-20:** WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap; they are not deferred or planned work packages. Retain older mentions and supporting records only as historical audit evidence. WP-SI07 is the final active source-development package; after its source-level exit, the user conducts live testing and validation. Financial/currency/EVM policy questions remain unresolved limitations and must be disclosed, not silently treated as resolved.

> **LATEST HANDOFF — 2026-12-20:** WP-SI01–WP-SI06 are closed at their documented source-development boundaries. **WP-SI07 is the FINAL ACTIVE SOURCE-DEVELOPMENT WORK PACKAGE.** F01/F04/F05, F06–F26, F29, F30 and F31 are owner-approved and source-implemented with regression evidence. F27/F28 and financial/currency policy questions remain unresolved limitations to be explicitly carried into the exit report and owner-led live validation. Schema v7 is 30 tabs / 462 ordered headers; 71/71 private dashboard API methods are defined and allowlisted; complete nested response/schema-field reconciliation remains in progress. WP-SI08 and WP-FIN01 are removed from the active programme by owner direction; historical records remain audit-only. After WP-SI07 source-level closure, the user conducts live testing and validation. Continue only on pms-modernization/workspace-actions-and-compact-forms; PR #109 Draft/open/unmerged; main untouched; zero-cost only; no merge, deployment or live operations.

> **HISTORICAL HANDOFF — WP-SI06 kickoff (superseded by the current WP-SI07 handoff above):** WP-SI04 was formally closed at source-development level. WP-SI05 was formally CLOSED at source-development level by explicit owner approval on 2026-12-20. **WP-SI06 — UI/UX, Database & System-Wide Conformance — was then active for audit/discovery only.** Operational runtime/browser/live-data/identity/trigger/email/production checks remain residual risks. Continue only on `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged; `main` untouched; zero-cost only; no merge, deployment or live operations.

## Current checkpoint — WP-SI05 closed / WP-SI06 kickoff

- Repository: `vryburanfh-prog/PMS-VRY`.
- Branch: `pms-modernization/workspace-actions-and-compact-forms`.
- Source/test checkpoint: `e1bacbc9bdf19b9dcc0bf7c1fb7e87bfc56a2d17`; current branch HEAD before this documentation refresh: `e9d40d4f776c1e8c632655ad8e29c31300883b4a`.
- PR #109: Draft / Open / Unmerged. `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- WP-SI05: CLOSED — source-level completion, owner approved 2026-12-20; all operational limitations remain residual risks.
- WP-SI06: active for audit/discovery only; establish full UI/UX, database, architecture and system-wide conformance matrix.
- Exit-gate artifact: `WP-SI05_EXIT_GATE_AUDIT.md`.
- Next action: complete WP-SI06 baseline inventory and evidence register. No feature/schema changes without evidence and separate owner approval.

## 1. Work completed

WBS-LEAF-02 — **Done: binding execution-mode contract documented**.

Created [WBS_LEAF_EXECUTION_CONTRACT.md](WBS_LEAF_EXECUTION_CONTRACT.md), commit `1fd014076a66c75b79c5ff1bd74cd27c013fbcdf`.

The contract resolves the decisions identified by WBS-LEAF-01. It is the binding design baseline for backend, targeted UI and regression work.

## 2. Key contract decisions

- **Leaf Activity:** zero non-archived Tasks under an active Activity. Activity owns progress/status and may be directly updated by authorized schedule editors.
- **Task-bearing Activity:** one or more non-archived Tasks. Task progress owns the Activity roll-up; Activity progress/status are calculated/read-only.
- **Archived Tasks** do not make an Activity Task-bearing. Cancelled but non-archived Tasks remain active and retain their frozen weighted contribution.
- **Direct Module→Task compatibility** is retained. A nonblank invalid/archived parent reference is an orphan exception, not a direct Task.
- **First Task added:** record the previous Activity leaf snapshot in audit history; do not copy it into the new Task or double count it.
- **Last Task archived/removed:** preserve the Activity's last Task-derived values as the new leaf starting point.
- **Activity-only Progress Logs:** submit/review/apply with server-side scope validation; only approved logs apply while the Activity remains a leaf. Repeated application is idempotent; stale snapshots cannot overwrite newer applied progress.
- **Archive/reparent:** block parent archive while active children remain; preserve IDs/history and validate full parent chain on reparent/restore.
- **Weighting/status:** retain existing configured weighting methods/fallbacks and existing Cancelled/Closed meaning. Empty Modules/Projects resolve to 0% rather than stale values or false completion.
- **Consistency/security:** all relevant mutations recalculate under a server-side mutation guard; preserve role ceilings, project scope and audit controls.
- No new database headers/columns are required by the contract baseline. The contract explicitly does not add quantity fields to Activity records.

See the full contract for exact rules, status behavior, progress log scope identifiers, API/UI requirements and acceptance criteria.

## 3. Work-package status

| ID | Work package | Status |
|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | **Done — contract baseline** |
| WBS-LEAF-03 | Backend persistence and roll-up | **Next — Not started** |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Not started |
| WBS-LEAF-06 | Documentation and closure | Not started |

WP-UX01 through WP-UX06 remain closed/frozen. WBS-LEAF-04 remains the only place for strictly necessary WBS behavior UI changes; it is not WP-UX07.

## 4. Repository and verification

- One branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- No application source or database schema changed during WBS-LEAF-02.
- No merge to or modification of `main`; no deployment.
- Zero-cost only; no paid service, live spreadsheet mutation, account/role change or destructive test.
- Contract consistency check: documented all 12 areas identified by the source audit (execution mode, direct Module Tasks, progress ownership, Activity logs, transitions, parent archive/delete, recalculation, weighting/status, authorization, audit/history and UI/API contract).
- No automated application tests were run; no repository-local test harness was identified in WBS-LEAF-01.
- Browser, keyboard/mobile, Apps Script runtime, live Google Sheets and identity/role verification remain **Not Tested** and reserved for the user's final stage.

## 5. Next concrete action

Begin WBS-LEAF-03 — Backend Persistence & Roll-up. Re-read `WBS_LEAF_EXECUTION_CONTRACT.md` and inspect current server source before each implementation increment. Implement server-side execution-mode detection, first/last-Task transition guards, leaf Activity progress update and Activity-only Progress Log application, archive/reparent integrity, all recalculation triggers, weighting/empty-parent consistency and audit history.

Do not begin WBS-LEAF-04 UI changes until backend behavior and source-level regression coverage are in place. Keep all changes on the same branch.

---

# Latest session handoff — WBS-LEAF-03 roll-up integrity increment

**Session date:** 2026-12-18  
**Work package:** WBS-LEAF-03 — Backend Persistence & Roll-up (**In Progress**)  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Starting HEAD:** `0fd056c02b69628e871f0f94e7c6da9a384c3cb0`  
**Source commits:** `0cea0531983fc628c762267c3fb0810dcebb566b`, `f19c57e62b2bac584f44fde2afa07c91d1f5745e`  
**Latest source commit at handoff update:** `f19c57e62b2bac584f44fde2afa07c91d1f5745e`  
**Main baseline:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison after source commits:** 339 ahead / 0 behind

## Work completed in this increment

- Re-read the authoritative programme status, UX/UI plan, WBS roadmap, session handoff, continuation prompt, source audit and binding execution contract before editing.
- Verified the only two branches are `main` and the approved development branch. No branch switch or creation occurred.
- Updated `Database.gs` to build validated active Task groups against active Module and Activity parents. Only a blank `Sub_WBS_ID` is treated as a deliberate direct Module Task; invalid nonblank Activity references are surfaced as orphan Task IDs/count and excluded from normal roll-up.
- Excluded Activities whose parent Module is missing or archived from the active roll-up population.
- Preserved Activity values when no valid active Tasks exist, retaining Activity-as-leaf behavior.
- Made empty Modules resolve to 0% planned/actual in both manual and standard weighting paths. Empty Module status preserves On Hold/Cancelled/Closed; otherwise it becomes Not Started. Projects with no active Modules resolve to 0% planned/actual.
- Preserved existing manual allocation validation, configured weighting bases/fallbacks and Task quantity calculation. No sheet schema/header, IDs, or records were changed.

## Verification and limitations

- Static source checks confirmed the legacy orphan-as-direct filters are absent, both weighting paths use the validated Task grouping, empty Module/Project zero-result paths are present, and source delimiters are balanced.
- These are static checks only. No automated application test harness was available; no JavaScript runtime/parser, Apps Script runtime, browser, live Google Sheets, identity/role or destructive test was run.
- Browser acceptance, actual Apps Script runtime verification, and live Google Sheets/identity checks remain **Not Tested**, reserved for the user's final stage.
- No deployment, merge, `main` modification, paid service, live data mutation, or account/role change.

## Work-package status

| ID | Work package | Status |
|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | **Done — contract baseline** |
| WBS-LEAF-03 | Backend persistence and roll-up | **In Progress — roll-up integrity increment committed** |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Not started |
| WBS-LEAF-06 | Documentation and closure | Not started |

WP-UX01 through WP-UX06 remain Done for source-level scope, closed and frozen. WBS-LEAF-04 is not WP-UX07.

## Next concrete action

Continue WBS-LEAF-03 by implementing one authoritative server-side Activity execution-mode helper and integrating it into the guarded Task create/archive/restore paths. Preserve the previous Activity snapshot on first-Task transition and the last Task-derived snapshot on last-Task transition. Then implement Activity-leaf progress/log application and stale/idempotency checks. Inspect each current API and caller before editing. Keep all work on the same branch and do not begin UI work.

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


## 2026-12-18 — WBS-LEAF-03 continuation checkpoint

Starting HEAD `9921618a657ace829d551fd6d2aabf652cf3868b` on the sole approved branch. Implemented two source commits:
- `662fd78b63613454a114b076448fa0a8e558b7c0`: `apiSaveMainWbs` now uses the shared WBS execution mutation lock; existing behavior moved intact to `apiSaveMainWbsLocked_`.
- `f3a8cdcc1c89c2f9d262970c4baace8f9f84b32c`: `apiRecalculateWeightedProgress` now locks the optional Progress_Method write, roll-up and audit as one guarded operation.

Both changes preserve public signatures, response shapes, record fields, audit actions, UI handlers and manual-weight rules. Module save does not recalculate after each save because the UI saves Modules individually and manual weights may be temporarily incomplete during a valid redistribution.

Checks: full `Code.gs` and `Database.gs` parsed via `new Function(source)`; targeted source assertions passed. No Apps Script runtime, browser, live Sheets, concurrency or production operation was performed.

Important outstanding finding: Project Register edits send `Progress_Method` to `apiUpdateProject`, which currently writes that field directly without the shared WBS lock or recalculation. Resolve this path before WBS-LEAF-03 closure. Next, finish the remaining mutation-entry-point audit and deterministic source-level regression coverage. WBS-LEAF-04 remains blocked until backend closure evidence is complete.


## 2026-12-18 — Project weighting-method consistency checkpoint

Starting HEAD: `01e5e683f3a15b71e7bce1a6c303d357ddb62a75`.

Commits:
- `56ffee2100110274034d444710441ebc0d7dda3e`: `apiUpdateProject` now shares the WBS mutation lock; actual `Progress_Method` changes trigger a project roll-up; failed roll-ups restore the previous method and write `ROLLBACK_PROGRESS_METHOD_CHANGE`.
- `3dfc2da7bb50da0df85af3f519e208db3a4691c8`: the dedicated `apiRecalculateWeightedProgress` path now also restores the previous method on a failed method-change roll-up.

Checks: `Code.gs` syntax parsing and targeted static assertions passed. No runtime/live Sheets/concurrency test. Compensating recovery does not provide transaction semantics; if the Project Register path fails during roll-up, other fields in the same Project update may already have persisted.

Next: complete a full inventory of schedule/progress mutation endpoints, verify each write path's lock/recalculation behavior, and add dependency-free deterministic source-level regression coverage. WBS-LEAF-04 remains blocked.


## 2026-12-18 — WBS mutation inventory checkpoint

- `2933b2c1fb4062746666a767fb038fc50377e8f8`: baseline capture is now serialized with WBS mutations so the snapshot reads and insert cannot interleave with guarded execution changes.
- `5425110e04e7012eaefd8ed2e4b2cbce1d8078d6`: Project Register method changes additionally require `WBS_Schedule.edit`; existing `Projects.edit` remains required. Roll-up audit uses the authorized WBS context and failure restores the prior method.
- Audited public mutation paths: Activity/Task save, leaf Activity progress, archive/restore/delete, Module save, Gantt quick update, Progress Log submit/review, weighted recalculation and baseline capture all use the shared lock. `apiSaveProjectWbsDepth` is a fixed-depth compatibility no-op.
- No existing test directory/package/test harness found in the branch tree. Next: add dependency-free deterministic source regression coverage, then close remaining source audit gaps. No Apps Script runtime, live Sheets, concurrency or browser test.


## 2026-12-18 — deterministic regression artifact checkpoint

Added `tests/wbs_leaf_regression.test.js` (Node built-ins only; no dependencies). Intended command: `node --test tests/wbs_leaf_regression.test.js`. It contains 10 test groups for source parsing, execution mode, status semantics, lock coverage, method-change permission/rollback, manual weights, Progress Log approval/idempotency/staleness and orphan handling.

The artifact parses. Independently executed helper checks for leaf/task-bearing mode and status derivation, and 22 targeted source assertions passed. Full Node test runner was not run because container network DNS could not retrieve the GitHub checkout. Do not mark it passed; run it when a checkout is available.

Test commits: `dd664b7ad82e8dbe8316ad8d332c8d135dadde85`, `ea536d0c3733595167c9586bdbf62e82d921c5b9`, `d7bdcdba9ac4238256347111b4114a524bdaf40b`, `62454900262e26d885dd4ba4b8867472c2945b88`.

Next: inspect and extend the deterministic regression artifact as needed, then execute it from an available checkout; keep WBS-LEAF-03/WBS-LEAF-05 open until actual results are recorded.


## 2026-12-18 — GitHub-native regression handoff

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Checkpoint before changes:** `fd649e717dc021aa745d577cf0c534a140d12e9f`  
**Implementation commits:** `2d6d4d91eeeb24e6e1d917fb9781d19185770c50` (Progress Log regression case); `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8` (GitHub Actions workflow).

- Rechecked the source/UI contract: the form submits through `apiSaveProgressLog`; review buttons use `apiReviewProgressLog`. Save does not apply or recalculate execution progress. The server limits Project Team Members to their own unreviewed records; the review endpoint requires `Progress.approve` and is the only application path.
- Added a test for this boundary and a zero-dependency GitHub Actions workflow running `node --test tests/wbs_leaf_regression.test.js` with Node 20.
- Workflow run `50311978906` was observed as **queued**. Do not claim test success until completion. Inspect run jobs and logs first.
- Branch enumeration completed through both pages: only `main` and the approved development branch. Starting comparison: 409 ahead / 0 behind; main SHA `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- No deployment, live Sheets mutation, account/role change, merge, paid service, or production operation.

**Next action:** retrieve and inspect workflow run `50311978906`; then continue deterministic test coverage for execution-mode transitions, archive/restore/reparent compensation and roll-up behavior. Keep WBS-LEAF-03 and WBS-LEAF-05 open; WBS-LEAF-04 remains blocked.


## 2026-12-18 — GitHub Actions result

- Run `50311978906` completed successfully. Node 20 executed `node --test tests/wbs_leaf_regression.test.js`: **12 passed, 0 failed, 0 skipped**; test duration 74.47 ms. The job checkout SHA was `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8`, and the logs were inspected. This is source-level Node regression evidence, not Apps Script runtime or live Sheets evidence.


2026-12-18 — WBS transition/reparent regression checkpoint

- Added five additional deterministic checks, expanding the suite from 12 to 16 cases. The suite now source-checks Task archive/restore transition audit and Activity reparent child-reference synchronization/compensation; it executes the actual roll-up function in an isolated harness and verifies Task-bearing→leaf snapshot retention under both automatic and manually approved weighting; it also locks in the current no-roll-up-on-single-Module-save behavior while manual sibling weights are staged.
- GitHub Actions run `50312778982`: **success**, 16 passed / 0 failed / 0 skipped. Node 20 test duration 54.06 ms; complete TAP output inspected. Checkout commit `0a1311495b61d21c79858bf17d36082f0b010033`.
- Reparent compensation is not fault-injected; it is verified through source assertions only. No Apps Script runtime, Sheets, browser, identity/role, concurrency or deployment testing.
- Open item: single Module saves do not trigger roll-up by design because manual weights are edited one record at a time and intermediate sibling totals may be invalid. Shared lock is present; no normalization. A batch weight editor/contract is a future design decision, not an unapproved scope addition.
- Keep WBS-LEAF-03/05 open and WBS-LEAF-04 blocked. Continue audit of all remaining schedule/progress mutation entry points and weighted roll-up edge cases.


2026-12-18 — Progress Log application failure audit checkpoint

- Found and fixed a failure-audit gap in `apiReviewProgressLogLocked_`: if application threw before the lower-level roll-up failure audit (notably invalid Log_Date validation), the review decision was recorded but the application failure was not separately visible. The handler now writes `PROGRESS_LOG_APPLICATION_FAILED` to existing Audit_Logs with requested/applied flags and original error, then rethrows. Audit persistence failure does not replace the original error. Approval is still retained as evidence; this is not a transaction.
- Source commit `6b38fa1a9435298b0a9a7c5395ecfc1f2254c7af`; test commit `7a3e1d085ac7fb87942d2da78757d21d412938dd`.
- GitHub Actions run `50313284976` succeeded: **17/17 passed**, 0 failed, 0 skipped; Node 20; 93.04 ms. Logs and steps inspected.
- Continue reviewing direct schedule/progress writers, permission boundaries and partial-failure recovery. Keep WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked. No Apps Script runtime, live Sheets, browser, concurrency or deployment tests.


2026-12-18 — Project archive guard checkpoint

- Corrected Project archive behavior: `apiArchiveProject` now participates in the shared WBS mutation lock and delegates to `apiArchiveProjectLocked_`. Archiving a Project is blocked while any child Module, Activity or Task remains active. No child cascade or mutation; Project restore remains available. Existing Project edit permission and archive/restore audit records remain.
- Regression coverage verifies lock wrapper, active-child rejection with no write, archive after all children are archived, and restore. GitHub Actions run `50314128988`: **18/18 passed**, 0 failed, 0 skipped; Node 20, 74.25 ms; full TAP output inspected.
- Commits: `20cc9ea566875c2a0e0ac1593cfa4d85703a077e`, `9a4c875f5fb6436bac06fec2551d62a9df59172b`, `56b07c0033277ee0c8d5b61978e83f0786362e21`.
- Next: inspect partial failure behavior when `apiSaveActivityLocked_` saves a Task then synchronizes predecessor Dependency rows. Keep WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked. No live runtime/Sheets/browser/identity tests.


# Latest session handoff — Task save/dependency partial-failure audit

**Date:** 2026-12-18  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Starting HEAD:** `75218703c5c0e5ef856dbd767b3d32fca3700523`  
**Source commit:** `26610289eb169754a6f4230a86c7a2da092d3c78`  
**Regression commit:** `778a665b035305a73a9d4ac85f323ac1fe00ab48`

`apiSaveActivityLocked_` writes the Task row, synchronizes active predecessor dependencies, then recalculates the Project. These operations are not transactional. Added `auditActivitySavePartialFailure_` with explicit persistence stage flags and `ACTIVITY_SAVE_PARTIAL_FAILURE` audit action. The original error is rethrown even if the best-effort audit itself fails. Added regression coverage for the failure audit and audit-write failure behavior.

**Verification:** GitHub Actions run `50314732332` success; logs show checkout SHA `778a665b035305a73a9d4ac85f323ac1fe00ab48`, Node 20.20.2, 20 passed / 0 failed / 0 skipped (90.93 ms). No Apps Script runtime or Google Sheets fault injection.

**Important limitation:** No automatic rollback was added. A partial Task/dependency write can remain and needs controlled reconciliation; the audit breadcrumb does not make it atomic. Do not represent this as transaction consistency.

**Next:** inspect dependency schema, dependency writers/readers and audit history retention; determine whether compensation can safely restore prior dependency links and Task state. Then audit Gantt quick-update and baseline restore failure paths. Preserve one branch, zero-cost, no deployment/merge/live Sheets. WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked; UX packages remain frozen.

### CI confirmation — 2026-12-18

The second push-triggered run `50314768666` for test commit `778a665b035305a73a9d4ac85f323ac1fe00ab48` has completed successfully. Its job log confirms **20 passed, 0 failed, 0 skipped** (Node 20; 62.23 ms). This supersedes the earlier pending status for that run; no additional source change was made.

## 2026-12-18 — Dependency model and Gantt quick-update failure audit

- Re-read the dependency schema and traced all repository-local writers/readers. `Schedule_Dependencies` stores `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, and `Remarks`; legacy Activity predecessor fields are retained for compatibility. Runtime Task save is the only Code.gs dependency mutation path found; Database.gs has the idempotent legacy-field migration writer. Readers include WBS/Gantt retrieval, cycle detection, Task deletion protection, baseline capture and roll-up dependency filtering. Removed links are soft-deactivated, not deleted; existing matching links are reactivated/updated, preserving dependency IDs/history. No schema change or destructive cleanup was introduced.
- Confirmed Task-save failure audit from prior increment is necessary because a dependency update can fail after the Task row has persisted. No safe automatic compensation was introduced: restoring multiple dependency rows after an uncertain Sheets write could itself fail and could overwrite a concurrent/historical change. Existing stage audit plus manual reconciliation remains the safer documented boundary.
- Audited `apiQuickUpdateGanttActivityLocked_`: it updates the Task row then recalculates Project roll-up. A roll-up failure previously propagated without a Gantt-level partial-write audit. Added `GANTT_UPDATE_PARTIAL_FAILURE` with Task/Project IDs, persistence stage, attempted-update payload, task-write and roll-up flags, and original error. The handler rethrows the original error if audit writing fails and only returns success from inside the guarded try after roll-up and normal success audit complete. This is audit/reconciliation visibility, not rollback.
- Source commits: `9bffc445c000f4b53dea0f16d2ed7b9b0df7fc8a` (initial Gantt failure audit) and `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (scope/return correction). Regression commit: `6cc698ca30355c99fd8bc3ffadaca326312531d1`.
- GitHub Actions run `50315425503` passed on source commit `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (20 tests; full run inspected). Run `50315459498` passed on test commit `6cc698ca30355c99fd8bc3ffadaca326312531d1`: **21 passed, 0 failed, 0 skipped**, Node 20; 80.68 ms. Job logs inspected.
- Remaining: inspect baseline capture partial insert/audit failure and the full remaining public mutation inventory. Keep manual-weight staged Module save limitation explicit. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. No merge/deployment/live Sheets mutation/paid service/runtime verification.

# Latest session handoff — baseline and schedule mutation failure audit

Date: 2026-12-18
Branch: pms-modernization/workspace-actions-and-compact-forms
Latest implementation/test commit: 89dbf52259efab3abaa02623ffae130229cba4ec

Completed:
1. Added baseline partial-failure audit BASELINE_CREATE_PARTIAL_FAILURE for insert/audit stages, including baseline ID/revision and original error.
2. Added Module partial-save audit MAIN_WBS_SAVE_PARTIAL_FAILURE; retained staged manual-weight behavior with no per-save roll-up.
3. Preserved original errors when leaf Activity and Activity(Sub-WBS) roll-up audit writes fail.
4. Added regression coverage for baseline insert/audit failures, Module partial save audit, and roll-up audit masking.

Verification: GitHub Actions run 50316898729 succeeded on checkout SHA 89dbf52259efab3abaa02623ffae130229cba4ec: 27 passed, 0 failed, 0 skipped, Node 20. Earlier 25/25 run 50316659626 also succeeded. The initial baseline test run failed because the isolated VM did not inject the new helper; this was corrected and the final passing checkout was verified in job logs.

Important boundaries: failure audits are reconciliation breadcrumbs, not transactions or automatic rollback. If a baseline insert/audit call fails, inspect baseline ID/revision before retrying. No live Apps Script/Sheets fault injection or browser/runtime verification was run.

Next: continue the bounded public schedule mutation audit: Activity reparent child-Task batch/audit compensation; Sub-WBS save/reparent partial persistence; weighted-method rollback/audit failure handling; archive/delete roll-up exception audit behavior. Preserve the single branch, zero-cost policy, WBS hierarchy and manual-weight staging. WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked; UX packages frozen; final user-led acceptance remains pending.

# Activity reparent compensation handoff — 2026-12-18

Branch: pms-modernization/workspace-actions-and-compact-forms
Source commit: 2c6b86c0f0bfc359ef3fbf2c8ea519bef8853c55
Tested checkpoint: 7c0bb70925b09633c1e9d155e012478afed24bf0

Completed:
- Guarded child Task Module-reference batch updates plus per-Task audit writes during Activity reparent.
- Added verified best-effort compensation to restore child Task references when a failure occurs before the Activity save.
- Rereads persisted Activity parent after uncertain update failure; only compensates if the Activity remains at the old parent. If unreadable, leaves Task references untouched and records reconciliation detail rather than guessing.
- Added ACTIVITY_REPARENT_PARTIAL_FAILURE and ACTIVITY_REPARENT_COMPENSATION_FAILED best-effort audit paths.
- GitHub Actions run 50318144486 passed 32/32, 0 failed, 0 skipped, Node 20; checkout SHA confirmed as 7c0bb70925b09633c1e9d155e012478afed24bf0.

Important: Apps Script Sheets writes are not transactional. Compensation is best-effort; reconcile the Activity Parent_Main_WBS_ID and every child Task Main_WBS_ID if compensation is incomplete or parent state is unreadable. Earlier test-only CI attempts exposed stale assertions and a literal escaped newline; corrected before final green run.

Next: inspect Sub-WBS create/update persistence and audit partial failures, then weighted-method rollback/audit failures, then archive/delete roll-up failure auditing. Maintain one branch, zero-cost, no live Sheets/runtime/browser acceptance, no deployment/merge.

# Latest handoff — WBS mutation failure audit (2026-12-18)

Branch: pms-modernization/workspace-actions-and-compact-forms
Latest tested commit: 05e40f555604be76858b953d7228a3af6064e142

Completed in this continuation:
- Activity reparent: guarded child Task batch updates and per-Task audits; best-effort compensation with count verification; reread Activity parent after uncertain Activity update; no speculative rollback when unreadable. Actions run 50318144486 passed 32/32.
- Weighted Progress_Method: rollback update and rollback audit errors are caught separately; original roll-up failure remains visible; PROGRESS_METHOD_CHANGE_ROLLBACK_FAILED audit added. Actions run 50318459164 passed 34/34.
- WBS archive/restore/delete: stage flags and WBS_MUTATION_PARTIAL_FAILURE audit; archive roll-up failure and delete roll-up failure audits are best-effort and preserve original errors.
- Latest Actions run 50318628455 passed **38/38**, 0 failed, 0 skipped, Node 20. Job log confirms checkout SHA 05e40f555604be76858b953d7228a3af6064e142.

Boundaries: all compensation/audit is best-effort across separate Sheets operations, not transactional. Reconcile persisted records and Project roll-up after any partial-failure event. No live Apps Script/Sheets/browser fault injection was performed.

Next: inspect Sub-WBS create/update row-write then audit failures; initial Progress_Method write uncertain outcome; successful roll-up followed by final audit failure; Project archive/restore partial failures. Keep one branch, zero-cost, no deployment/merge/live data mutation. UX packages frozen; final user acceptance reserved.


# Latest handoff — Activity create/update partial-failure audit (2026-12-18)

- Branch: `pms-modernization/workspace-actions-and-compact-forms`
- Source commit: `2949b3115acc097dbfff5c9ef20cddde53cdbd95`
- Regression commit: `3b1f892f821ed991e34262fb94430bfdaf9f68fc`
- Actions run `50319766019`: **40 passed, 0 failed, 0 skipped**, Node 20; checkout SHA and full TAP summary inspected.

Completed: non-reparent Activity create/update now uses `auditSubWbsSavePartialFailure_` and `SUB_WBS_SAVE_PARTIAL_FAILURE` to capture attempted/completed row write, primary audit stage, Activity/Project identifiers, attempted record and original error. Secondary audit failure cannot mask the original. Reparent logic, roll-up logic, IDs, schemas and API contracts are unchanged.

Boundary: no rollback/transaction/idempotent retry claim. If insert/update throws, inspect the Activity ID and persisted row before retrying because the write outcome may be uncertain.

Next: inspect initial Project Progress_Method write uncertainty; audit successful weighted recalculation followed by final audit failure; then add Project archive/restore partial-persistence auditing. Add deterministic tests and inspect the existing free Actions run logs. WBS-LEAF-03/05 In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. Browser, Apps Script runtime, live Sheets and identity/role acceptance remain Not Tested and reserved for the user's final stage. No merge/deploy/live data/paid services/branch changes.


# Latest handoff — Project method/recalculation/archive failure audit (2026-12-18)

- Branch: `pms-modernization/workspace-actions-and-compact-forms`
- Source commits: `7330e17a72985fa197ef2fd615dd997918152cd0`, `fee9320acedb239e19db54b129b4c138fec58e8f`, `26eb29eaee2faa4439f6af4a902bde0b98e7d7eb`
- Final regression commit: `dd29a476e792e8e46810f0a8331e82099facefdc`
- Actions run `50321044293`: **46 passed, 0 failed, 0 skipped**, Node 20; checkout SHA and TAP summary inspected.

Completed:
1. Failed initial Project Progress_Method update rereads persisted Project state where possible and writes `PROGRESS_METHOD_CHANGE_WRITE_FAILED`; classifications are requested persisted / previous remains / other / unknown. Does not start roll-up or speculate with rollback; original error is rethrown.
2. Weighted roll-up success followed by primary audit failure writes best-effort `WEIGHTED_RECALCULATION_AUDIT_FAILED`; original audit exception is rethrown and no success response is returned.
3. Project archive/restore row-write uncertainty and primary audit failure write `PROJECT_ARCHIVE_PARTIAL_FAILURE` with requested/persisted state and stage.

Boundary: audit breadcrumbs are best-effort over separate Sheets writes, not a transaction. If reread fails, state is unknown; inspect Project row and audit history before retrying. No schema/API/ID/business-rule changes, cascade, or speculative rollback.

Next: re-read all seven tracking/contract files; inspect complete Project/Progress mutation inventory and remaining uncovered partial-write paths. Preserve WBS-LEAF-03/05 In Progress and WBS-LEAF-04 blocked until source audit/regression closure. UX packages frozen. Browser, Apps Script runtime, live Sheets and identity/role acceptance remain final-stage Not Tested items. No merge/deploy/live mutation/paid service/branch changes.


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

# Latest session handoff — Structural Integrity Programme approved and documented

**Session date:** 2026-12-19  
**Session scope:** Programme charter, roadmap and continuation baseline prepared; no WP-SI01 audit work performed.  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Verified starting HEAD:** `f53fc723aaf8702c9c2ce2f968850fc0ac1f045f` (2026-12-19T01:41:15Z)  
**Main baseline:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison before documentation update:** 668 ahead / 0 behind.  
**Available branches:** `main` and `pms-modernization/workspace-actions-and-compact-forms` only.

## User-approved decisions

- Strict structural hardening; no feature additions.
- Complete Google Sheets/source schema audit first.
- Schema changes only when supported by evidence and after separate explicit user approval.
- Preserve one existing development branch and all zero-cost / no-production-operation constraints.

## Documents established

- `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md` — binding programme charter, exclusions, six fixed WPs, field classification, architecture principles, acceptance criteria and schema approval gate.
- `ROADMAP.md` — updated with the approved programme sequence and package gates; existing WBS roadmap retained as historical workstream context.
- `SESSION_HANDOFF.md` — this current handoff.
- `NEXT_SESSION_CONTINUATION_PROMPT.md` — updated with mandatory preflight and WP-SI01 first action.
- `DEVELOPMENT_STATUS.md` — current programme checkpoint and repository controls.

## Fixed work-package status

| ID | Work package | Status |
|---|---|---|
| WP-SI01 | System Architecture & Source-of-Truth Audit | **Next — Not Started** |
| WP-SI02 | WBS & Database Structural Integrity | Not Started |
| WP-SI03 | Scheduling & Gantt Standardization | Not Started |
| WP-SI04 | Progress Measurement & Calculation Governance | Not Started |
| WP-SI05 | Progress Logs, Reporting & Performance Reconciliation | Not Started |
| WP-SI06 | UI/UX, Database & System-Wide Conformance | Not Started |

No additional work package is authorized.

## Prior baseline carried forward

- WBS-LEAF-01 through WBS-LEAF-06: complete at documented/source-level scope. Final recorded regression evidence: 93 passed, 0 failed, 0 skipped; Actions run 50425550417; exact tested checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb`.
- WP-UX01 through WP-UX06: done at source-level scope and frozen. No WP-UX07.
- Browser/responsive/keyboard/assistive technology, actual Apps Script runtime, live Sheets persistence, identity/roles and end-to-end acceptance remain **Not Tested / Pending User Acceptance**.
- Historical status/count differences remain historical; WP-SI01 must reconcile the authoritative current record rather than silently rewrite history.

## Work performed in this session

- Read the current branch's roadmap, development status, UX/UI modernization plan, session handoff, continuation prompt, WBS source audit and WBS execution contract.
- Verified the active branch exists and is the only development branch besides `main`.
- Verified branch HEAD and commit date through GitHub; compared the branch with `main`.
- Prepared programme documentation only. No application source, test, database schema, live sheet, production data, account/role setting, or workflow was changed.
- No automated tests were run; documentation-only work is not application verification.

## Next concrete action

Begin WP-SI01 in the next session. First reread the complete current `DEVELOPMENT_STATUS.md`, `UX_UI_MODERNIZATION.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, `NEXT_SESSION_CONTINUATION_PROMPT.md` and programme charter; verify branch, latest HEAD/date, full branch list and main comparison. Then map source-of-truth ownership, readers/writers, APIs, calculation functions, mutation paths and reporting consumers. Record evidence and status conflicts. Do not modify schema or application source during the audit.


## Current session continuation — WP-SI01 PMO Database Import/Export audit (2026-12-19)

The user asked to continue the recommended source-of-truth audit and specifically inspect the existing PMO Tools Database Import/Export functions for reuse with a proposed code-defined schema generator in a separate `.gs` file.



### WP-SI01 interim evidence — PMO Database Import / Export and schema generation review (2026-12-19)

**Status:** WP-SI01 remains In Progress. This is a source-only audit checkpoint, not a completed WP-SI01 exit decision.

**Repository preflight:** active branch `pms-modernization/workspace-actions-and-compact-forms`; verified HEAD `ab832032e519fbf6302e810301f4fd5fdb6857d3` (2026-12-19T01:55:34Z); `main` remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison 673 ahead / 0 behind; complete branch listing contains only `main` and the approved development branch. No branch switch or source change.

**Source reviewed:** `Database.gs` (blob `5b87cf5d9319104eefaddac751b3b7ba51afa8d6`), `Code.gs` (blob `adbe749d3bf6bc7d4f0d709546a326b5bb6dc841`), and `index.html` (Database Import/Export PMO Tools entry, modal and client handlers). Relevant source locations: `Database.gs` lines 1–55, 77–153, 739–989; `Code.gs` lines 6640–6818; `index.html` lines 6249–6265 and 6672.

**Confirmed current design:**
- `DB_CONFIG.TABS` centrally names 25 physical tabs, but defines no canonical ordered header lists, field metadata, requiredness, types, defaults, or schema version.
- Generic database readers/writers obtain their field names from the physical sheet's first row. `getMasterSpreadsheet_()` resolves the active container-bound spreadsheet.
- `runPMSecurityMigration_()` contains partial, additive header arrays for selected tables; it is not a complete schema definition or full database generator. It creates only selected missing tabs, appends missing headers, performs data backfills/migrations, creates a backup, and explicitly does not automatically roll back if migration fails. It must not be repurposed as a blank-database generator without a separate evidence-based design.
- The existing PMO Tools entry is Administrator-labelled and calls the existing backup, template, import and Start Fresh server functions.
- **Create Database Copy** duplicates the entire current spreadsheet through Drive, including tabs and data; it is a full snapshot/backup, not a schema export.
- **Create Blank Template** creates a new spreadsheet but copies header rows from whatever tabs currently exist in the active database. Missing source tabs are silently skipped. Therefore it is not independent of the physical database and does not generate from an authoritative code-defined schema.
- **Import from Google Sheets** validates exact header text and order only for tabs present in both source and destination. Missing configured tabs on either side are skipped; extra/unconfigured tabs, duplicate headers, schema version, field types, required values, duplicate identifiers and relationship integrity are not checked by this preflight. After the header pass it creates a full backup, clears data in matched destination tabs and writes source rows. The function has no explicit compensating rollback if a later table write or audit write fails; the lock prevents concurrent script mutations but does not make multi-sheet writes atomic.
- **Start Fresh Database** is a separate destructive allowlist reset. It is explicitly excluded from this audit's operations and must remain separate from schema generation/validation.

**Preliminary finding:** the existing PMO Tools transfer capability is a useful integration point, but current template creation and import validation are anchored to the physical sheets rather than a complete source-controlled schema contract. No complete schema manifest/generator was found in the reviewed `.gs` sources. The partial migration routine is not a substitute for one.

**Candidate alignment (proposal only; not approved for implementation yet):**
1. After the full field/header/API audit, define a complete ordered schema manifest in a dedicated `.gs` file (candidate name `DatabaseSchema.gs`). Do not infer or freeze fields from the current live sheet alone.
2. Keep generation separate from normal startup and normal API reads/writes. First target blank/new spreadsheets and read-only schema diagnostics; do not silently reconcile the active database.
3. Reuse the existing PMO Tools entry and existing transfer flow rather than creating a parallel feature: generate blank templates from the manifest; make import preflight compare every required table/header against the manifest; produce a validation/preview result before any replacement; retain full-copy export as backup.
4. Preserve the current import/backup behavior until a full impact and failure-recovery design is documented. A backup copy is not equivalent to a guaranteed rollback; Apps Script multi-sheet operations must not be described as atomic.
5. Keep Start Fresh as an independent destructive action; do not wire it into schema generation.

**Open audit questions:** complete header inventories and consumers for all 25 tabs; whether all configured tabs are required for every deployment; extra/legacy tab compatibility; formula/format/data-validation expectations; field types and blank/default semantics; import row-level integrity checks; failure recovery after partial writes; and whether schema versioning can be represented without adding an unapproved sheet/column.

**Boundaries:** no application source, schema, test, live spreadsheet, production data, PMO Tool action, deployment, account/role setting or destructive operation was changed or executed. No Apps Script runtime or live Sheets test was performed. This evidence is static source inspection only.


**Next concrete action:** continue WP-SI01 by mapping all database tabs, schema/header declarations, record builders, readers/writers and API consumers. Then trace the core WBS, schedule, progress, Progress Log, reporting and export paths. Keep the generator as an audit-only proposal until the complete field inventory and migration/failure-recovery impact are known.


## WP-SI01 — correction and implementation handoff (2026-12-19)

- Re-read current `Database.gs` on the approved branch. Confirmed `DB_CONFIG.TABS.MAIN_WBS = 'Module'`, `SUB_WBS = 'Activity'`, and `ACTIVITIES = 'Task'`. The earlier mismatch report was stale and is superseded.
- The uploaded workbook has 29 tabs: all 25 configured tabs are present; four additional tabs are not currently configured: `Escalations`, `Client_Presentations`, `Roles`, and `Import_Export_History`.
- Implemented provisional `DatabaseSchema.gs` manifest for the 25 configured tabs, a read-only validator helper, and updated `apiCreateDatabaseTemplateCopy()` to create blank templates from the manifest.
- Commits: `9366819abb5cad4083f9cb2bb6f0561784792ba2`; `905a21123a2f1fd3abbc38191feb1ecb0d75d0d6`.
- The manifest is header-only. Do not infer data types, requiredness, defaults, formulas, or business rules from the header list. Full reader/writer/API audit and migration/import impact remain pending.
- No active database sheet or record was changed. No import, export, Start Fresh, template generation, runtime, browser, deployment, or production operation was executed.
- Next: add automated tests for schema validation logic; map all 25 tabs to record builders, readers, writers, APIs, and migration behavior; investigate the four extra workbook tabs. Keep current import replacement behavior unchanged until a separately evidenced validation and recovery design is complete.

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


## Structural Integrity & Project Controls — session handoff (2026-12-19)

**Current work package:** WP-SI01 — System Architecture & Source-of-Truth Audit (In Progress). Six-package scope remains frozen. WP-SI02 is not started.

**Repository control:** `vryburanfh-prog/PMS-VRY`, branch `pms-modernization/workspace-actions-and-compact-forms`. At the start of this continuation, HEAD was `a3c2e936bb7963df99181669660796f534cae8eb`; `main` was `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison 792 ahead / 0 behind. Branch pagination confirmed only main plus the approved branch.

**Latest audit findings:**
- Weekly Report Ongoing/Pending UI keys are not normalized to API keys; raw list/edit/print readers also use the UI keys rather than persisted canonical fields. Management-support is persisted through `Management_Attention_Required` and Project Overview reads it, but Weekly Reports UI reads the dropped alias.
- Phase 10 Procurement/Financial APIs and executive/alert consumers use the newer contract; Portfolio KPI code still reads workbook-era logistics and financial fields.
- Project restore always sets status Active; prior status is not retained. Archive requires child Module/Activity/Task records already archived.
- Assignment sync preserves history by deactivating removed rows and adding new rows when a previous assignment is inactive. User deactivation does not itself deactivate assignments.
- Import covers 25 configured tabs, skips absent tabs, checks exact header order on matches, then clears/rewrites sequentially without compensating rollback. Start Fresh clears 19 operational tabs and excludes three ancillary app-owned tabs.

**Files updated:** `WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md`, `WP-SI01_DATABASE_SCHEMA_AUDIT.md`, `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md`, `DEVELOPMENT_STATUS.md`, and this handoff / continuation record.

**Not performed:** no source-code/schema changes, live Sheets, import, Start Fresh, template generation, deployment, merge, paid tools, browser acceptance or Apps Script runtime test. No new CI result.

**Next:** continue WP-SI01 permission/module-name parity and trace the remaining financial/procurement readers and snapshots; complete calculation/data-flow and mutation/recovery maps; then record WP-SI01 exit decision. Do not begin WP-SI02 early.


### Additional security finding

The latest Security.gs / Code.gs pass found a source-level permission-consumer inconsistency: Executive Dashboard honors effective Procurement_Logistics and Financial_Monitoring view permissions, but Alert Thresholds reads both datasets without checking those module view flags. PMO Digest and snapshot metrics consume that alert output. Treat this as a high-priority authorization gap; no runtime permission rows or live behavior were tested.


**Permission alias check completed:** Security.gs explicitly maps Phase 10 short names (`Procurement`, `Financials`) and display aliases to the canonical module keys. The save/read/export name differences therefore resolve correctly. The outstanding authorization gap is limited to Alert Thresholds failing to enforce module view flags, unlike Executive Dashboard.


## Latest handoff — Structural Integrity & Project Controls (2026-12-19)

**Current WP:** WP-SI01 In Progress; WP-SI02–WP-SI06 Not Started. Six-package scope is fixed.

**Repository controls:** `vryburanfh-prog/PMS-VRY`; only approved branch `pms-modernization/workspace-actions-and-compact-forms`; main baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; last verified compare was 805 ahead / 0 behind. Branch search pagination returned main and approved branch only. Reverify exact HEAD before the next write.

**New critical finding:** Phase 10 Procurement/Financial API payloads do not match the legacy sample-workbook manifest. Procurement only shares five field names with the 12-field API record; Financial only shares Project_ID and Remarks with the 10-field API record. Financial_ID is not a header (manifest uses Financial_Record_ID). The header-based serializer silently drops unmatched properties, so financial IDs and amounts/categories/descriptions are not persisted under the current schema. Portfolio consumes legacy columns; Executive Dashboard and Alert Thresholds consume newer columns absent from the manifest. PMO Digest and snapshots inherit the inconsistency. Snapshot committed amount is also not provided by the executive project-row shape. Details are in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.

**Manifest correction:** current schema version 2 = 28 tabs / 421 headers. Earlier 27/408 references are historical. The prior 8-pass schema regression run targeted the older 27-tab manifest; no current-version CI is claimed. Template readiness remains false.

**Next:** complete remaining downstream report/export/snapshot and Progress Log/approval/apply/WBS calculation consumer tracing; complete source-of-truth, calculation/data-flow and mutation/recovery matrices; then record WP-SI01 exit decision. No WP-SI02 before formal WP-SI01 closure.

**Not performed:** no code/schema edits, CI run, live Sheets, Apps Script runtime, import/reset, deployment, production mutation, merge or paid tool. User-reserved operational acceptance remains pending.


### Progress Log / WBS flow checkpoint

Progress Log submission is evidence-only; approval is a separate permission-gated decision; application of an Approved log is separately requested; then the WBS engine recalculates parent and Project progress. The Task/Activity target and parent chain are validated, Activity-only logs are leaf-only, and Audit_Logs provides duplicate/stale snapshot guards. The roll-up supports standard quantity/duration/weight methods and strict manual allocations. Partial failure breadcrumbs exist but do not provide cross-sheet atomicity or automatic rollback. Full trace is in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.


### Gantt / baseline / dependency trace

Gantt uses current WBS records and active Schedule_Dependencies. Saved baselines are immutable revisioned snapshots used for baseline date comparison only. Task predecessor fields and Schedule_Dependencies are both persisted; the Task save path synchronizes them, but partial multi-write failure can leave them divergent. Stage-aware audit captures the Task/dependency state; a controlled reconciliation procedure remains to be designed.


### Additional progress source-of-truth finding

Project Register Add/Edit exposes Overall Planned/Actual Progress as editable fields. The API persists these directly and only recalculates when Progress_Method changes; it has no server-side range validation. This allows Project progress to bypass the WBS roll-up even though all major consumers treat the Project fields as current progress. Resolved at source/API level: direct Project progress edits are rejected; Project progress is derived from the WBS roll-up. Regression coverage exists in Project Progress Integrity.

## Progress-method naming normalization — 2026-12-19

The Project Register select's first option submits `Approved Task Weights`, while server defaults and several API/read-model fallbacks use `Approved Activity Weights`. The roll-up engine treats both values through the same default WBS/Activity-weight branch (only Quantity-Based, Duration-Based and Manually Approved are explicit branches), so this is currently a stored-label/contract inconsistency rather than a distinct calculation formula. It can nevertheless cause unnecessary `methodChanged` detection and recalculation when a project changes between the two strings. A canonical enum/legacy alias decision belongs in the progress-method contract; do not rewrite historical Project values silently.


### CI evidence correction

The last schema regression pass is valid for the current schema version 2 / 28-tab / 421-header content: run #23, ID `50433255326`, tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`, **8 passed / 0 failed**. Current DatabaseSchema.gs, schema test and workflow blob SHAs are identical to that checkout. No new run was triggered by documentation-only changes. The consolidated WP-SI01 source-of-truth and defect register is `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.


## Latest session handoff — 2026-12-19

**Current:** Structural Integrity & Project Controls, WP-SI01 In Progress; WP-SI02–WP-SI06 Not Started. No WP-SI01 exit decision yet.

**Repository control:** `vryburanfh-prog/PMS-VRY`, branch `pms-modernization/workspace-actions-and-compact-forms`; latest verified commit `0913831e19f62a93dd478cf8883476bd192704c4`; main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 847 ahead / 0 behind. Branch pagination: only main plus approved branch.

**Current schema evidence:** version 2 = 28 tabs / 421 headers. Schema Regression run #23, ID `50433255326`, tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`, 8 passed / 0 failed; current manifest/test/workflow blobs match tested checkout.

**Consolidated audit artifact:** `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md` (SI-D01–SI-D09, SI-U01–SI-U12). Highest blockers: Phase 10 Procurement/Financial schema mismatch; Project Register direct progress override; Alert Thresholds module permission gap; Weekly Report payload/read mismatch. Also recorded: dependency dual-write recovery, archive restore status policy, import partial-state recovery, and PMO snapshot committed amount missing.

**Completed traces:** Progress Log evidence/review/apply/WBS roll-up; Gantt/baseline/dependency; project progress second writer and Progress_Method alias. No app code/schema changed; documentation only. No new CI run, runtime, live Sheets, import/reset, deployment, merge or production mutation. WBS Leaf run #107 remains 92 passed / 1 failed, separate from schema CI.

**Next:** finish remaining Portfolio/Executive/Alert/Digest/Snapshot/report/export consumer trace and full calculation/mutation recovery maps; disposition SI-D/SI-U items; then formal WP-SI01 exit decision. Do not begin WP-SI02 before closure.


### Additional calculation-consumer finding

In Quantity-Based Accomplishment mode, the server roll-up derives Task progress from quantities but does not update stored Task.Actual_Progress. Project Overview and Gantt display that raw stored value, so Task-level visuals can disagree with the Project roll-up. Project Overview also omits the server engine's minimum weight fallback in zero-basis cases. Added SI-D10 to the consolidated register; no code changed.

## Latest continuation checkpoint — 2026-12-19 06:12 UTC

- Latest verified commit: `c19acbb9dccde9f0c5552b8f9ce1486cf5e137c0`.
- Branch comparison: approved branch is **861 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only main and the approved branch.
- Defect register now includes **SI-D01–SI-D10**. New SI-D10 records Quantity-Based Task progress display divergence: server roll-up derives actual progress from quantities, but Project Overview and Gantt display the unchanged stored Task Actual_Progress; Project Overview also omits the engine's minimum weight fallback for zero-basis rows.
- Consolidated register: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No application source/schema changes, CI run, live Sheet, runtime, import/reset, deployment, merge or production mutation in this documentation-only continuation.


### Additional hierarchy finding

Gantt parent validation is weaker than the server roll-up: it can attach a Task by Sub_WBS_ID without validating Main_WBS_ID against the Activity parent, or render an invalid nonblank Sub_WBS_ID Task as an unlinked/direct Task. The server roll-up excludes those rows as orphans. Gantt can therefore show work that is not included in Project progress. Added SI-D11; no code changed.

## Latest continuation checkpoint — 2026-12-19 06:14 UTC

- Latest verified commit: `6a4bc5a2e7b80012486ebce3b0fde2563bc6094f`.
- Approved branch comparison: **873 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only `main` and the approved branch.
- Consolidated defect register now contains **SI-D01–SI-D11**: one Critical, five High, four Medium and one Low source-level findings. SI-D10 covers Quantity-Based Task display/weight divergence; SI-D11 covers Gantt rendering/weighting of orphan or mismatched Task parent references that the server roll-up excludes.
- Consolidated audit: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No source/schema change, CI run, live Sheets/runtime operation, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Superseding final checkpoint — 2026-12-19

This section supersedes the immediately preceding 873-ahead checkpoint. Fresh verification before this update found commit `4e129b41231dc9ab7e5a4c3fde239a305f8e473b`, branch **878 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`, and only the two expected branches after full pagination. Defect register is SI-D01–SI-D11 (one Critical, five High, four Medium, one Low). SI-D10 and SI-D11 are both high-priority progress display/hierarchy conformance findings. WP-SI01 remains In Progress and not ready to close.


## Latest handoff checkpoint — 2026-12-19

- Repository: `vryburanfh-prog/PMS-VRY`
- Approved branch only: `pms-modernization/workspace-actions-and-compact-forms`
- HEAD: `5657087256414efafcd72f4e8955ef6dcbd5004a`; main: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison **883 ahead / 0 behind**. Branch pagination complete; only main and approved branch.
- WP-SI01 remains In Progress. Fixed six-package scope unchanged. Do not start WP-SI02 until formal WP-SI01 exit decision.
- Defect register now SI-D01–SI-D12: 1 Critical, 5 High, 5 Medium, 1 Low. New SI-D12: selected-project PMO snapshot may receive portfolio budget/actual totals if that project's own budget and actual are both zero.
- Latest audit: Executive Dashboard permission gates checked; Alert Thresholds missing Financial/Procurement module view checks; PMO snapshot inherits this and has SI-D08 committed-total omission plus SI-D12 zero-value fallback; reports enforce mapped module view/project scope; CSV exports use dataset export permissions and formula injection mitigation; Weekly Report aliases remain mismatched.
- No app source/schema changes, no CI, runtime/browser, live Sheets, import/reset, deployment, merge or production mutation in this continuation.
- Next: complete remaining consumer coverage, then write explicit reconciliation/policy decisions and WP-SI01 exit assessment. Maintain all user-reserved final acceptance checks as pending.


## Additional permission audit checkpoint — 2026-12-19

- Added SI-D13 (High): composite Project/PMO endpoints read one or more source modules without consistently enforcing those modules' view permissions. Confirmed in Executive Dashboard (Team_Workload), Alert Thresholds (Workload/Financial/Procurement), Schedule Risk (WBS Tasks/Milestones/Deliverables/Permits), Cross-Module Work (same source families), and Project Overview (WBS/Deliverables/Risks/Issues/Milestones/Weekly Reports). Project Module Reports do enforce module view.
- Actual live role assignments and denied module flags are not inspected; do not claim a live account is affected. Required: permission matrix and negative authorization tests.
- Defect count: 13 — 1 Critical, 6 High, 5 Medium, 1 Low. No app/schema change. WP-SI01 remains In Progress.

## Superseding repository checkpoint — 2026-12-19 06:19 UTC

This checkpoint supersedes earlier same-day branch counts and defect totals. Verified branch HEAD is `bb8e331c57f718878936125cd396bb0cb31d4d07` (2026-12-19T06:19:36Z); main baseline remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison is **897 ahead / 0 behind**. Branch inventory remains only `main` and the approved `pms-modernization/workspace-actions-and-compact-forms` branch. Comparison from prior verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a` shows documentation-only changes; no application source or schema files changed in these continuation commits.

Consolidated source-level defect register: **SI-D01–SI-D13; 1 Critical, 6 High, 5 Medium, 1 Low**. WP-SI01 remains In Progress. WP-SI02–WP-SI06 remain Not Started. No new CI, Apps Script runtime, browser, live Sheets, identity/role, import/reset, deployment, merge or production mutation was performed.

## Decision and recovery proposal added — 2026-12-19

Created `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as a draft proposal covering SI-D01–SI-D13, canonical field/identity mapping, progress ownership, module permission enforcement, dependency/import/archive recovery, snapshot correctness, regression evidence and WP-SI01 exit criteria. It is explicitly **not approved for implementation** and authorizes no schema/data/source change. Use it as the next review artifact; resolve remaining decisions and approval boundaries before WP-SI01 closure.


## API authorization inventory handoff — 2026-12-19

- Reviewed 79 Code.gs `api*` entry points for direct guards, custom guards and locked-wrapper delegation. No additional unguarded endpoint was identified in this static pass. Public client deck token lookup is an intentional bearer-link exception requiring valid 32-hex token and PUBLISHED status.
- Expanded SI-D13 to include Project Reference Names (employee IDs/names), Project Overview, Portfolio aggregate KPIs, Client Presentation scope options/generation, alongside Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work.
- See Section 7 of `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` for proposed per-endpoint permission policy. Distinguish source detail, aggregate-only KPI values, supporting reference labels and external disclosure. Defect total remains 13.


## Additional high-priority permission finding — SI-D14

- Task save authorization and WBS UI capability flags use `Task`, but the permission catalogue contains `Task`, not `Task`. Non-Administrator Task create/edit is therefore denied by the missing permission object; UI Task editor flags are false for all roles.
- Proposed mapping: legacy `Task` → `Task`; confirm before implementation. No code/schema change.
- Register: 14 findings — 1 Critical, 7 High, 5 Medium, 1 Low. Regression must cover all six roles, ownership restrictions, server API and UI flags.

### SI-D14 static permission-key cross-check — 2026-12-19

A literal cross-check of Code.gs `assertPermission_('...')` arguments and literal `ctx.permissions['...']` reads against Security.gs `SYSTEM_MODULES` found exactly one unresolved key in both sets: `Task`. All other literal keys map to the 22 configured system modules or the documented Procurement/Financial aliases. This strengthens the SI-D14 source finding; it does not replace role/runtime tests. The proposed canonical mapping remains `Task` → `Task`, subject to approval.

## Canonical Task permission key adopted — 2026-12-19

The permission catalogue, role ceilings, Management view policy, Task server authorization and Task UI capability checks now use **Task** as the single canonical module key. The prior SI-D14 key mismatch is resolved in source; SI-D14 is closed as a code-contract defect, while regression validation remains pending. The defect register returns to **13 open findings: 1 Critical, 6 High, 5 Medium, 1 Low**.

Important deployment boundary: no live Google Sheet was inspected or changed. Existing Role_Permissions rows in any deployed workbook may still use the former module key. Those rows would not match the new canonical key and could cause their per-action restrictions to be ignored in favor of role ceilings. Before deployment, inspect the actual rows and perform a controlled, backed-up data-key migration (or confirm no legacy rows exist). Do not assume this repository source change migrated any workbook.


## Approval and next execution checkpoint — 2026-12-19

User approved `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as the implementation baseline. Continue WP-SI01 (not WP-SI02) on `pms-modernization/workspace-actions-and-compact-forms`. First implementation target: SI-D01 Procurement/Financial storage adapter and regression matrix, governed by `WP-SI01_SI-D01_CANONICAL_MAPPING.md`. Keep unmapped semantics fail-closed; preserve physical legacy fields/IDs. No live Sheets, physical header changes, migration/backfill, deployment, merge or paid services.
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

Next action: continue SI-D01 with schema-aware UI behavior and canonical/mixed-schema CRUD tests. Do not start SI-D02 until SI-D01 evidence and reconciliation are complete.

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

## Latest handoff — WP-SI01 / SI-D01 primary-write recovery (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Latest HEAD:** `1f88042434161f6a53b966575227ba3622f77e91`  
**Comparison:** 1,084 ahead / 0 behind `main`  
**Work package:** WP-SI01 — In Progress  
**Defect:** SI-D01 — In Progress

### Completed in this increment
- Re-read authoritative tracking documents and the approved SI-01 decision/recovery plan before source work.
- Inspected the Phase 10 Procurement/Financial CRUD APIs and found primary-write exceptions were not compensated if the underlying Sheets helper threw after a partial/persisted write (audit-write failures already had compensation).
- Added read-back and compensating recovery for create, update, and delete failures across both Procurement and Financial APIs. Updates only restore fields whose current values match known before/after values; unexpected third-party values fail closed for manual reconciliation.
- Reviewed the reconciliation CSV endpoint and UI: both module view permissions are required server-side; export is project-scoped and excludes cell values, record identity values, and financial amounts; examples are capped and truncation is disclosed.
- Added four isolated regression tests. Database Schema Regression #75 passed with 48/48 tests; the preceding #74 test-fixture failure was corrected before the successful run.

### Important boundaries
- Compensation is best-effort under the Apps Script script lock, not ACID. Manual/external edits are outside the lock and may cause a fail-closed manual-reconciliation outcome.
- No live Google Sheets access or mutation, physical header/schema change, data migration, deployment, merge, PR, or paid service occurred.
- Apps Script runtime, browser, user identity/role, and operational acceptance remain Not Tested and reserved for the user's final stage.

### Next concrete action
Complete the SI-D01 exit-evidence review against `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`. Verify the source/test evidence and all SI-D01 acceptance checklist items, record any residual uncertainty explicitly, and do not start SI-D02 until SI-D01 and WP-SI01 closure decisions are documented.

## Latest handoff — SI-D01 source closeout / SI-D03-SI-D13 active (2026-12-19 09:15 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source checkpoint:** `b0592f2b4dac26cb989bfe8f4e90f748b46c133f`  
**Main checkpoint:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**WP-SI01:** In Progress

### Work completed
- SI-D01 source-level implementation complete: canonical adapter/identity handling, legacy read-only fail-closed behavior, downstream normalization, redacted reconciliation, formula-safe CSV, lock and compensating recovery for audit failures and uncertain primary writes.
- SI-D03: Alert Thresholds now checks workload, financial and procurement view permissions before source reads.
- SI-D13: source-module guard applied to Project Overview, Portfolio, Executive Dashboard, Schedule Risk, Cross-Module Work, Project Reference Names and Escalations.
- Financial/procurement dashboard values are null/Restricted when access is absent.
- Client presentation requires separate `Client_Presentation_Export` view/export grants and selected source-module permissions. No role has a default grant, including Administrator. No live permission rows were changed.
- Published token-based deck retrieval remains the intentional public exception.

### CI evidence
- Database Schema Regression #82: 48 passed, 0 failed.
- WBS Leaf Regression #148: 93 passed, 0 failed.
- Composite Permission Regression #3: 7 passed, 0 failed.

### Boundaries and cautions
- SI-D03/SI-D13 remain In Progress pending negative integration tests through Digest/Escalation/Snapshot and UI restricted-state verification.
- Do not grant Client_Presentation_Export until authorized roles are explicitly selected. Role permission rows have not been changed or seeded in live Sheets.
- No live Sheets access/mutation, Apps Script runtime/browser acceptance, deployment, merge, paid service, or production operation occurred.
- SI-D02 remains Not Started; continue the approved sequence with SI-D03/SI-D13.

### Next concrete action
Add runtime-mocked negative integration tests for source permission denial through Alert Thresholds, Escalations, Unified PMO Digest and Snapshot metric calculation. Then inspect the UI rendering for restricted Portfolio/Executive metrics and presentation permission messaging.

## Latest handoff — SI-D01/SI-D02/SI-D03/SI-D09/SI-D13 complete at source level (2026-12-19 09:30 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `c132f38390e803e2f83207941e12f10040c46358`  
**Main checkpoint:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**WP-SI01:** In Progress

### Completed source-level findings
- SI-D01: canonical Procurement/Financial adapter and identity handling; fail-closed legacy schema; redacted, formula-safe reconciliation; primary-write and audit-failure recovery.
- SI-D02: Project Register no longer writes overall planned/actual progress. API create/update direct writes are range-validated and rejected; WBS roll-up remains the Project-level writer.
- SI-D03: Alert Thresholds requires workload, financial and procurement view permissions; Escalations checks all source permissions before reading stored escalation rows.
- SI-D09: canonical `Approved Activity Weights`; `Approved Task Weights` is a read alias; existing raw labels are preserved.
- SI-D13: composite endpoint source gates, restricted KPI values, default-deny `Client_Presentation_Export` entitlement, and guarded Digest/Snapshot paths.

### CI evidence
- Composite Permission #12: 15 passed, 0 failed.
- Project Progress Integrity #7: 11 passed, 0 failed.
- Database Schema #91: 48 passed, 0 failed.
- WBS Leaf #161: 93 passed, 0 failed.

### Next action
Proceed with SI-D10 and SI-D11 together, as specified by the approved recovery-plan sequence. Read the updated tracking documents and inspect current source before editing. Do not start SI-D04/SI-D12 or SI-D05–SI-D08 out of sequence.

### Boundaries
No live Sheets or Apps Script runtime/browser acceptance; no production role grants, migration, deployment, merge, paid service or destructive test. `Client_Presentation_Export` is denied by default for all roles until explicit grants are approved. `main` is restored to its pre-session SHA; continue only on the approved branch.

## Latest handoff — SI-D10 / SI-D11 source-level closeout (2026-12-19 09:43 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `046d98cc73e4ef2af821834fb6b838e360d4543f`  
**Main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**WP-SI01:** In Progress

### Completed source-level findings
- SI-D01, SI-D02, SI-D03, SI-D09 and SI-D13 remain source-level complete.
- SI-D10: Overview/Gantt consume the shared effective Task progress and assigned-weight projection. Quantity/duration basis and zero-basis fallback are consistent with the engine. No derived values are written to Task rows.
- SI-D11: Overview/Gantt use the canonical parent-chain validator. Orphans are listed separately and excluded from valid progress totals; no automatic repair or reparenting. Valid direct Module→Task remains supported.
- Immutable baseline JSON continues to capture raw source arrays, not derived projection fields.

### Passing CI evidence
- WBS Leaf #184: 95 passed, 0 failed.
- WBS Consumer Parity #2: 102 passed, 0 failed.
- Project Progress Integrity #27: 11 passed, 0 failed.
- Database Schema #105: 48 passed, 0 failed.
- Composite Permission #22: 15 passed, 0 failed.

### Next concrete action
Proceed with SI-D04 — Weekly Report canonical/legacy field mapping across submit, API normalization, historical read, edit, display, print and export. Follow the approved decision plan and inspect all affected consumers before editing. Do not skip ahead to SI-D05–SI-D08 or SI-D12.

### Boundaries
No live Sheets or Apps Script runtime/browser acceptance, schema migration, production role grant, deployment, merge, paid service or destructive test occurred. Continue only on the same approved branch.

## Latest handoff — SI-D10/SI-D11 source complete (2026-12-19 10:05 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `632bcc3279d958509ab231624c82843405c7410f`  
**Main checkpoint:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**WP-SI01:** In Progress

### Completed source-level findings
SI-D01, SI-D02, SI-D03, SI-D09, SI-D10, SI-D11 and SI-D13. SI-D10/SI-D11 now have shared effective progress/weight and parent-chain helpers used by the roll-up engine, Project Overview and Gantt. Raw Task progress is preserved; invalid parent rows remain unchanged and appear only in diagnostic state, with zero assigned/earned weight.

### CI evidence
- WBS Consumer Parity #6: 103 passed, 0 failed.
- Project Progress Integrity #28: 12 passed, 0 failed.
- Database Schema #106: 49 passed, 0 failed.
- Composite Permission #25: 16 passed, 0 failed.

### Next action
Proceed with SI-D05, SI-D06, SI-D07 and SI-D08 together, as specified by the approved recovery-plan sequence. SI-D04 and SI-D12 are the final sequence. Read the updated tracking documents and inspect current source before editing.

### Boundaries
No live Sheets or Apps Script runtime/browser acceptance; no production role grants, migration, deployment, merge, paid service or destructive test. Continue only on the approved branch; `main` remains unchanged.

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

## Latest handoff — SI-D04 complete; next SI-D05/SI-D06 (2026-12-19 09:50 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`  
**Main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**WP-SI01:** In Progress

### Completed source-level findings
SI-D01, SI-D02, SI-D03, SI-D04, SI-D09, SI-D10, SI-D11 and SI-D13.

SI-D04: canonical Weekly Report fields are now used by the save API and all UI consumers. Historical aliases are handled through one canonical-first adapter. Legacy columns and stored historical values remain unchanged. No physical schema migration occurred.

### Passing CI evidence
- Weekly Report Contract #5: 5 passed, 0 failed.
- WBS Leaf #189: 95 passed, 0 failed.
- WBS Consumer Parity #8: 102 passed, 0 failed.
- Project Progress Integrity #33: 11 passed, 0 failed.
- Database Schema #109: 48 passed, 0 failed.
- Composite Permission #27: 15 passed, 0 failed.

### Next concrete action
Proceed with SI-D05 and SI-D06 together, exactly as the next slice in Section 4 of the approved recovery plan. Inspect the dependency relation write/read/recovery paths and Project archive/restore status history before editing. Do not start SI-D07/SI-D08/SI-D12 in this slice.

### Current remaining findings
SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12 (0 Critical, 0 High, 5 Medium, 0 Low). WP-SI01 remains In Progress.

### Boundaries
No live Sheets or Apps Script runtime/browser acceptance, schema migration, historical backfill, production role grant, deployment, merge, paid service or destructive test occurred. Continue only on the same approved branch.

## Superseding sequence correction — SI-D04 is complete; SI-D05/SI-D06 are next (2026-12-19 10:18 UTC)

The immediately preceding correction that named SI-D04 as next is stale and is superseded by the later verified programme checkpoint. **SI-D04 is already Source-level implementation complete**, documented in `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md` and the later DEVELOPMENT_STATUS / ROADMAP / SESSION_HANDOFF checkpoints. Do not repeat SI-D04.

The remaining findings are **SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12**: 5 total — **0 Critical, 0 High, 5 Medium, 0 Low**. The next approved slice is **SI-D05 and SI-D06 together** (Section 4, step 5). SI-D07, SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## Latest handoff — SI-D05 / SI-D06 complete (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`  
**WP-SI01:** In Progress

### Completed

- SI-D05: canonical Schedule_Dependencies relation; read-only reconciliation; Task save validation and audit journal; no automatic legacy edge backfill.
- SI-D06: restore pre-archive Project_Status from audit history; explicit status required for legacy records without recoverable history; partial-failure recovery evidence.

See `WP-SI01_SI-D05_DEPENDENCY_RECONCILIATION.md` and `WP-SI01_SI-D06_PROJECT_ARCHIVE_RESTORE_STATUS.md`.

### CI

Project Progress Integrity 12/12; WBS Leaf 95/95; WBS Consumer Parity 103/103; Database Schema 49/49; Weekly Report Contract 5/5; Composite Permission 16/16; Dependency and Archive Recovery 9/9. Total 289/289.

### Next action

Proceed with SI-D07 — import preflight, coverage and controlled recovery. SI-D08 and SI-D12 remain later. Re-read the tracking documents and inspect current source before editing. Verify the current branch HEAD and remote branches; the source/test checkpoint above predates documentation-only commits.

### Boundaries

No live Sheets/runtime/browser acceptance, physical migration, historical rewrite, role grant, import execution, deployment, merge, paid service or destructive test. `main` remains unchanged.

## Latest handoff — SI-D07 source-level complete (2026-12-19 10:43 UTC)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Current HEAD:** `7017fa3f0e700bb063e22a04b335e46a33e81b09`  
**Main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison before documentation update:** 1,275 ahead / 0 behind. Two remote branches only; no open PR.  
**WP-SI01:** In Progress.

### Completed
- SI-D07 source-level import preflight and controlled recovery.
- Fixed standard Google Sheets ID parsing in both preview/import endpoints.
- Added explicit UI state when partial-failure audit journaling is unavailable.
- Dedicated evidence: `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

### CI
- Import Preflight/Recovery #5: 9/9.
- Seven existing regression suites passed at the source correction: 289/289 combined.
- UI-related regression workflows passed after the follow-up UI message change.

### Remaining
SI-D08 and SI-D12 remain open (both Medium). SI-D08's dependency on SI-D01 is resolved, but committed-cost aggregation remains outstanding. Do not mark it complete.

### Next action
Proceed with SI-D12, exactly as Section 4, step 7 of the approved recovery plan. Then ensure SI-D08 receives an explicit implementation/disposition before WP-SI01 exit and the consolidated source regression. No new work package or branch.

### Boundaries
No live Sheet import/restore, Apps Script runtime/browser/identity acceptance, schema migration, production role grant, deployment, merge, paid service or destructive test. `main` is unchanged.

## Latest handoff — SI-D12 source-level complete (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `1ef361da985df730261fc56306f2a4fccaea7fbf`  
**Main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison:** 1,289 ahead / 0 behind. Two remote branches only; no open PR.  
**WP-SI01:** In Progress.

### Completed
- SI-D12: project snapshot financial values no longer fall back to portfolio totals when project budget/actual are zero.
- Missing project rows are distinguished from valid zero-value project rows and block snapshot capture before sheet creation.
- Dedicated evidence: `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`.

### CI
Project Progress Integrity 16/16; Composite Permission 16/16; Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. **Total 302/302**.

### Remaining
Only SI-D08 remains open (Medium). SI-D01's dependency is resolved, but committed-cost aggregation is not implemented. Keep committed cost distinct from Procurement and distinguish unavailable from zero.

### Next action
Proceed with SI-D08: inspect canonical Financial adapter/mapping, Executive Dashboard project/portfolio aggregation and snapshot consumers; implement permission-gated committed totals from the approved Financial source and regression-test project/portfolio parity plus unavailable/zero semantics. Then run the consolidated source regression. No new work package or branch.

### Boundaries
No live Sheets/runtime/browser/identity acceptance, historical migration, physical schema change, import/restore, deployment, merge, paid service or destructive test. `main` remains unchanged.

## Latest handoff — SI-D08 complete; WP-SI01 exit gate pending (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Consolidated source regression:** #1 — 215 passed, 0 failed.  
**WP-SI01:** In Progress. **WP-SI02:** Not Started.

### Completed source-level findings
SI-D01–SI-D13 are complete; SI-D14 is closed. Latest SI-D08 adds canonical/legacy Financial committed-cost aggregation and preserves unavailable-versus-zero across Executive, Phase 10 Financial, PMO Digest, snapshots and UI. Evidence: `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md`.

### Exit-gate work remaining
See `WP-SI01_EXIT_GATE_AUDIT.md`.
1. Complete the dynamic reader/writer/consumer call graph for all 28 source-owned tabs, including known external/manual-use uncertainties.
2. Consolidate Progress Log apply and user multi-tab recovery into an operator crosswalk with audit markers and safe retry/no-retry guidance.
3. Re-run the consolidated suite if any source/test files change; then record the WP-SI01 exit decision.

Do not start WP-SI02 before the exit decision. No new branch.

### Boundaries
No live Sheets, import/restore, runtime/browser/identity acceptance, physical schema change, historical rewrite, deployment, merge, paid service or destructive test. `main` remains unchanged.

## Latest handoff — WP-SI01 source-level complete; WP-SI02 next (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**WP-SI01:** Complete at source level.  
**WP-SI02:** Ready to start; field/header/relationship audit only.  
**Consolidated CI:** #2 — 223 passed, 0 failed (run 50480503649; tested commit `ee23be38ca7f38dc4f7202e514891170be8fdb58`).

### WP-SI01 closeout
- SI-D01–SI-D13 source-level complete; SI-D14 closed.
- Source-owned tab crosswalk: `WP-SI01_SOURCE_TAB_CONSUMER_CROSSWALK.md`.
- Mutation/recovery procedures: `WP-SI01_MUTATION_RECOVERY_CROSSWALK.md`.
- Final exit record: `WP-SI01_EXIT_GATE_AUDIT.md`.
- User Admin mutations serialized with shared ScriptLock; last active trusted Administrator cannot be deleted, deactivated or demoted by application Users Admin operations.
- No live Sheets/runtime/browser/identity/production acceptance occurred.

### Next action — WP-SI02
Read the programme charter and all current WP-SI01 exit evidence, then inspect the full code-defined schema manifest, workbook sample and every field/header/relationship consumer. Classify every field (Essential, Operational, Derived, Historical, Compatibility, Redundant, Unused or Uncertain). Do not change headers, generate/migrate live templates, rename/delete fields or mutate the workbook. Produce evidence-based field/header/relationship inventory and any separate schema proposal for explicit approval.

No new branch. Keep WP-SI02 source-only and zero-cost.

## Latest handoff — WP-SI02 started (2026-12-19)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Starting HEAD:** `29fa2cefa6392848b85ebd0a1e298f02276f8889` (2026-12-19 11:17:26 UTC)  
**Main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison:** 1,339 ahead / 0 behind. Two remote branches only; no open PR.  
**WP-SI01:** Complete at source level. **WP-SI02:** In Progress.  
**WP-SI01 consolidated source regression:** 223 passed / 0 failed (run 50480503649; tested commit `ee23be38ca7f38dc4f7202e514891170be8fdb58`).

### Completed this step
- Re-read the current Development Status, UX/UI Modernization, Roadmap, Session Handoff, Continuation Prompt, approved programme charter, WP-SI01 exit audit and source/relationship evidence.
- Located the user's prior-uploaded `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` in Library and inspected its structure without exposing row values.
- Confirmed the current source manifest has 28 tabs / 421 headers; DB_CONFIG has 25 core tabs; three lazy-created application-owned tabs are optional.
- Confirmed the sample has 29 visible tabs / 424 nonblank headers / 514 non-empty data rows. All 25 DB_CONFIG tabs are present; Escalations and Client_Presentations are present; PMO_Snapshots is absent; Roles and Import_Export_History are workbook-only.
- Per-tab header counts align across the 27 shared tabs, but exact ordered names/order still require direct comparison.
- Static field-name scan across 15 current source/test files found `Task.Sub_Sub_WBS_ID` has no literal reference outside DatabaseSchema.gs. It remains Uncertain, not approved Unused.
- Recorded preliminary classification and relationship findings in `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.

### Next concrete action
Perform exact ordered-header comparison and complete the field-contract inventory for the WBS core: Projects, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Project_Baselines. Reconcile WBS_Hierarchy_Depth, Sub_Sub_WBS_ID, generic Parent_WBS_ID metadata, Activity predecessor fields, direct Module→Task compatibility, and dependency/Progress Log relationship rules. No source/schema changes are authorized by this audit.

### Boundaries
No live Sheets, Apps Script runtime/browser/identity acceptance, schema/header mutation, historical rewrite, template generation, migration/backfill, import/Start Fresh, deployment, merge, paid service or destructive test. Preserve all IDs, headers, rows, history and compatibility paths. WP-SI03–WP-SI06 remain Not Started.

## WP-SI02 continuation — exact sample header match and type findings (2026-12-19)

- Exact ordered-header comparison completed for the supplied workbook: 27 shared tabs / 408 headers / **zero mismatches**.
- `PMO_Snapshots` is absent but optional in the current manifest; `Roles` and `Import_Export_History` are workbook-only/externally uncertain.
- Sample type/format anomalies: `Projects.WBS_Hierarchy_Depth` has two date-typed/date-formatted populated cells and one numeric cell despite numeric source semantics; `System_Settings.Setting_Value` contains text and boolean types; `Deliverables.Revision_Number` mixes text/numeric but UI declares text.
- Historical compatibility correction: `Task.Sub_Sub_WBS_ID` has no current literal app/test consumer outside the manifest, but it is retained in sample `Audit_Logs` before/after JSON snapshots. It must remain Historical + Compatibility / Uncertain, not Unused.
- Detailed evidence: `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.

**Next:** complete the field contract inventory for Projects, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Project_Baselines; trace every field to current writers/readers/validation/calculation/UI consumers. No schema changes or live operations.

## WP-SI02 WBS core follow-up — 2026-12-19

Additional source-level findings recorded:
- `Projects.WBS_Hierarchy_Depth` is a legacy/compatibility field with inconsistent semantics: create clamp 1–3, Module/Activity threshold checks, but backward-compatible depth endpoint always returns 2 and active dashboard is fixed two-tier.
- `Task.Actual_Duration` exists in the Task schema and is populated in one sample row, but current Task save does not write it and Task/Gantt consumers use dates. Keep Historical/Compatibility/Uncertain.
- `Task.Sub_Sub_WBS_ID` remains in historical Audit_Logs before/after JSON snapshots. Do not classify it Unused.
- Corrected `WBS_LEAF_EXECUTION_CONTRACT.md` so its internal Task mapping points to the physical `Task` sheet.

The exact sample header comparison remains complete (27 shared tabs / 408 headers / zero mismatches). See `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`. Next: detailed field contracts for the WBS core; no schema/source-code change.

## WP-SI02 WBS core inventory checkpoint — 2026-12-19

Source-backed field-contract first pass completed for 149/421 fields across seven tabs:
- Projects + Module: 54 fields — `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md`.
- Activity + Task: 62 fields — `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md`.
- Schedule_Dependencies + Progress_Updates + Project_Baselines: 33 fields — `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md`.

Key findings: Task Is_Archived blank is treated active; Task Actual_Duration is present but no current Task writer/reader was found; Sub_Sub_WBS_ID appears in historical Audit_Logs snapshots; WBS_Hierarchy_Depth has inconsistent fixed-depth semantics; Schedule_Dependencies is canonical; Progress_Updates is evidence until approved application; Baseline snapshots include archived WBS rows but active dependencies only.

**Next concrete action:** inventory Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions (remaining 21 tabs / 272 fields), then other Project Controls and finance/procurement/reporting tables. WP-SI02 remains In Progress; no schema/code/live data change.

## WP-SI02 user/auth inventory checkpoint — 2026-12-19

Field-contract first pass now covers 12/28 manifest tabs / 200/421 fields. The five-table user/auth/permission inventory is `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md` (51 fields).

Key findings: Users.Assigned_Project_IDs is legacy compatibility; Project_Assignments has unresolved paired role/status/timestamp fields; Role_ID and Department_Or_Team are API aliases, not physical headers; Auth_Credentials/Auth_Sessions contain secret verifier material and values were not reproduced; Role_Permissions is capped by role ceilings, Task is canonical, and Client_Presentation_Export remains default-deny. User deletion was source-inspected only.

**Next:** inventory remaining 16 tabs / 221 fields, starting with Project Controls and then Weekly Reports/Team Workload, Procurement/Financial and ancillary tables. No live accounts, roles, credentials, sessions or sheets were changed.

## WP-SI02 Project Controls/workload checkpoint — 2026-12-19

Inventory coverage now 20/28 tabs / 314/421 fields. New document `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md` covers Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals and Team_Workload (114 fields).

Key findings for later remediation: generic Project Controls save does not validate WBS references or enforce UI-required/enum/date/numeric rules; Risk Probability/Impact invalid values fall back to 3; Team_Workload WBS references are not validated and per-row allocation >100 is accepted; registry/workload delete is physical with Audit_Logs before-image. No code fix was made.

**Next:** remaining 8 tabs / 107 fields: Weekly_Reports, Procurement_Logistics, Financial_Monitoring, System_Settings, Audit_Logs, Escalations, Client_Presentations, PMO_Snapshots. Continue inventory before proposing changes.

## WP-SI02 continuation handoff — 2026-12-19 (28/28 field inventory complete)

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Protected baseline:** `main`; no merge authorized.  
**WP-SI01:** Complete at source level; SI-D01–SI-D13 complete and SI-D14 closed.  
**WP-SI02:** In Progress — first-pass field inventory complete; cross-consumer/relationship reconciliation remains.

### Verified inventory

- Schema-v2 manifest: 28 tabs / 421 ordered fields.
- Six field-contract documents cover all 28 tabs / 421 fields.
- Sample workbook: 27 shared tabs / 408 headers, exact ordered-name parity, zero mismatches.
- Optional PMO_Snapshots is absent from sample; Roles and Import_Export_History are workbook-only / externally uncertain.
- Consolidated matrix: `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md`.
- Detailed audit: `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.

### Key findings to preserve

Project→Module→Activity→Task hierarchy with valid direct Module→Task exception; canonical Schedule_Dependencies; Progress_Updates evidence/application separation; historical baseline snapshots; legacy User assignment aliases; generic Project Controls server validation gaps; Team_Workload parent/percentage gaps; Weekly Report aliases; SI-D01 no-guessing Procurement/Financial mapping; Audit_Logs redaction/identity concerns; Client Presentation rawMetrics/notes and publication-state exposure; PMO Snapshot portfolio scope; compatibility/uncertain WBS and Task fields.

These are audit findings, not authorization to change code, headers, schema, API behavior, permissions, retention or history.

### Next concrete action

Trace all 421 fields across writers/readers and dynamic consumers, prioritizing import/export/backup/restore, generic registry configuration, JSON snapshots, Weekly Reports, Client Presentation public output, PMO Digest/Snapshot and external/manual workbook use. Build the relationship matrix, then produce an evidence-backed remediation decision package. Do not implement remediation during the inventory phase.

### Controls

Continue only on the approved branch. No new branch, main modification, merge, deployment, paid service, live Sheets, live identity/role, import/restore, public token, migration, or destructive test. Preserve uncertain/external semantics and all historical values. Re-read complete `DEVELOPMENT_STATUS.md` and `UX_UI_MODERNIZATION.md` before the next step.

## WP-SI02 cross-consumer audit checkpoint — 2026-12-19

**First-pass inventory:** complete, 28/28 tabs and 421/421 fields.  
**Cross-consumer audit:** In Progress; first focused pass completed for Project Controls, Team_Workload, Client Presentations and PMO Snapshots.

### New source-level findings

- Generic Project Controls save does not enforce configured WBS references or server-side UI constraints; it accepts payload fields outside the browser form schema.
- Project Controls and Team_Workload save perform record lookup/ownership checks before permission authorization; delete paths authorize before lookup.
- Generic CRUD lacks Phase 10-style mutation lock/compensation; delete precedes Audit_Logs write.
- Team_Workload WBS references, allocation finite/upper/integer bounds, dates and statuses are incompletely validated.
- Registry and workload renderers have unescaped database-to-HTML sinks; Repository URL is interpolated into href.
- No dedicated Project Controls/Team_Workload CRUD regression suite is present.

### Corrected source verification

- Client Presentation public sanitizer strips rawMetrics/speaker/presenter notes; explicit PUBLISHED status is required; Presentation.html has no notes UI.
- PMO Snapshot visibility correctly limits portfolio/blank snapshots to global viewers; Snapshot/Escalation audits use their own row IDs.
- Remaining: Client Presentation existing-header reconciliation, generation audit gap and timestamp-based ID uniqueness; Snapshot header and append/audit failure behavior.

### Next action

Continue import/export/backup/restore and JSON snapshot writer/reader trace, then Weekly Reports/report exports and PMO Digest/Snapshot. Do not implement fixes until the cross-consumer audit and remediation decision package are complete.

## WP-SI02 cross-consumer audit checkpoint — import/export/backup/restore pass (2026-12-19)

Added `WP-SI02_IMPORT_EXPORT_BACKUP_RESTORE_AUDIT.md`.

### Confirmed source findings

- 25-tab import scope excludes optional Escalations, PMO_Snapshots and Client_Presentations plus workbook-only Roles / Import_Export_History.
- Preflight is read-only and validates ordered headers, duplicate primary IDs, formulas and selected relationships; it is not a full field validation or full Progress_Updates tuple validator.
- Import backs up and journals 25 sequential writes; it is non-atomic and has a DO NOT RETRY uncertain response after mutation failure, but no automatic restore.
- Full backup copies all tabs; import-based restore does not restore excluded optional/workbook-only tabs.
- Start Fresh clears 19 tabs but leaves optional ancillary data untouched and has no per-table partial-failure journal/compensation.
- CSV export formula-escapes values; Phase 10 reconciliation output is metadata-only; safePhase12Rows_ can mask read failures as empty exports; unknown export keys fall through to Projects.

### CI evidence

On source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: Consolidated Source Regression #11 223 passed / 0 failed; Composite Permission #63 16 passed / 0 failed.

### Next

Trace Weekly Reports, report builder/export and PMO Digest/Snapshot/JSON snapshot readers and writers. Then finish relationship matrix and remediation decision package. No live operation or source/schema change occurred.

## WP-SI02 consumer audit checkpoint — Weekly Reports / Digest / Snapshot (2026-12-19)

Added `WP-SI02_WEEKLY_REPORT_DIGEST_SNAPSHOT_CONSUMER_AUDIT.md`.

### Key findings

- Weekly Report primary reader and Project Overview normalize legacy aliases; generic module-report export does not.
- Server-side Weekly Report percentage bounds are not enforced; mutation audit-failure recovery is absent.
- Progress & Weekly Reports endpoint returns WBS lookup rows without explicit WBS_Schedule.view.
- Digest builder propagates source permission failures, but direct email dispatch accepts arbitrary caller text without source-module revalidation; email precedes audit.
- Digest trigger config can persist before trigger creation; hour 0 becomes 8; scheduled sends are not audited.
- Snapshot/Escalation lazy-sheet helpers do not validate existing headers; read errors become empty arrays; append/update before audit lacks compensation; snapshot capture has no idempotency guard.
- Existing tests cover aliases, scope and digest builder permission propagation but not the identified failure/dispatch/trigger/export gaps.

### Next

Finish remaining report/export/JSON snapshot consumers and build the complete field-level relationship matrix. Then prepare a consolidated evidence-backed remediation decision package. Do not implement changes until approved.

## WP-SI02 relationship matrix checkpoint — 2026-12-19

Created `WP-SI02_RELATIONSHIP_MATRIX.md`, consolidating the first-pass relationship edges for all 28 schema-v2 tables / 421 fields.

It covers Project→Module→Activity→Task, direct Module→Task, Schedule_Dependencies, Progress_Updates target combinations, Project_Baselines embedded snapshots, Users/Project_Assignments/Auth, Role_Permissions logical keys, Project Controls and Team_Workload WBS references, Weekly Reports, Procurement/Financial, System_Settings, polymorphic Audit_Logs, Escalations, Client Presentations and PMO Snapshots.

**Still open:** complete every remaining field writer/reader and external/manual consumer trace; reconcile the matrix against all import/export/backup/restore/report/JSON snapshot paths; consolidate source findings into a remediation decision package. Do not implement code/schema changes until decisions are explicitly approved.

## WP-SI02 report / schedule-risk audit checkpoint — 2026-12-19

Added `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

**New priority finding:** Schedule Risk uses date/status field names that do not match the schema-v2 contracts for Activity, Milestones, Deliverables and Permits; it does not read the Task table. This can hide due/overdue records and Task deadlines. Procurement Alert Thresholds uses Delivery_Status while the schema retains distinct Manufacturing_Status and Logistics_Status. Do not infer a mapping.

Phase 11/14/15/18/19/12 safe readers convert read/schema failures into empty arrays, so dashboards/alerts/digests may report clean zero counts when source data is unavailable. Project Overview and Portfolio use current field names and generally propagate errors.

**Next:** consolidate all WP-SI02 findings into a defect-to-field-to-consumer register and draft evidence-backed decisions. No code/schema changes until approved.

## WP-SI02 consolidated defect register checkpoint — 2026-12-19

Created `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`, mapping 20 provisional findings to fields/tables, writer/reader consumers, priority, evidence, proposed response and open decisions. It includes the Schedule Risk mapping defect, silent aggregate read failures, generic Project Controls/Workload gaps, digest dispatch, import/restore/Start Fresh, Weekly Report parity, Procurement status semantics, ancillary recovery, audit redaction and compatibility decisions.

**Next:** draft a separate evidence-backed remediation decision package and request approval before any source/schema implementation.

## WP-SI02 decision package checkpoint — 2026-12-19

Created `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md`, containing 16 proposed decisions (D01–D16), recommended implementation order and source-only test plan.

The package is draft-only. No code/schema change has been made. Do not implement D01–D16 until the user explicitly approves the package or a defined subset. Keep WP-SI02 In Progress until remaining external/manual consumer uncertainty and decision approval are resolved.

## WP-SI02 implementation checkpoint — 2026-12-19

The user approved all D01–D16 in `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md`. Source implementation pass 01 is documented in `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`.

Implemented D01–D16 source changes: schema-correct Schedule Risk and Task inclusion; strict aggregate reader availability; Project Controls API allowlist/WBS validation; Team_Workload 0–100/date/status/WBS validation; Progress WBS permission; Weekly Report validation/export parity; server-generated Digest dispatch; safe trigger replacement and scheduled audit; ancillary headers/compensation/Snapshot idempotency; import semantic checks and Start Fresh backup/journal/recovery; audit redaction; canonical assignment status; preserved Activity predecessor/legacy WBS semantics; Client Presentation generation audit/UUID; and Project Controls/Workload output encoding.

**Important correction:** Activity has Baseline_Finish_Date and Actual_Finish_Date only; no Activity Forecast_Finish_Date exists. Task has forecast/baseline/actual finish fields. Do not reintroduce a forecast alias for Activity.

WP-SI02 CI passed at `832a2a4b9d10326e5004cf96bde1a377434b133b`. Existing Project Progress/Client Presentation and WP-SI01 Consolidated workflows had test-harness-only failures; mocks are now updated and full workflow rerun is the next step.

**Residual:** D10 remains partial (25-table import is not full 28-tab restore); external/manual consumer review remains open; SI02-F20 is deferred because it was not included in approved D01–D16. No live operations, email, trigger execution, deployment, merge or paid service.

## WP-SI02 CI rerun checkpoint — 2026-12-19

Final source/mock CI reruns succeeded:
- WP-SI01 Consolidated Regression — run `50490145974`.
- Project Progress and Client Presentation Security Regression — run `50490146021`.
- WP-SI02 Source Integrity Regression — run `50489830696`.

All three jobs completed successfully, including the test steps. The previous harness-only failures are closed.

Remaining WP-SI02 work is not another generic CI rerun: reconcile external/manual workbook consumer uncertainty, document D10's 25-table importer versus 28-tab full restore gap, and keep SI02-F20 deferred unless separately approved. No live or production acceptance is implied.



## WP-SI02 exit-gate reconciliation — 2026-12-19

Read `WP-SI02_EXIT_GATE_AUDIT.md` before further work. The approved D01–D16 implementation and final source/mock cross-suite CI reruns are complete. WP-SI02 remains In Progress for three explicit residuals: (1) external/manual workbook consumers are Unknown because only repository evidence and the supplied sample were inspected; (2) D10 is still a 25-table importer, not a full 28-tab restore; (3) SI02-F20 unknown CSV dataset-key fallback is deferred and unchanged because it was outside D01–D16. The five commits after the CI-tested source checkpoint are documentation-only. Do not implement a full restore or SI02-F20 without separate explicit approval. Do not begin WP-SI03 before a WP-SI02 exit decision or an explicit programme sequence change.


## WP-SI02 follow-up decision package — 2026-12-19

Read `WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md` before proposing further WP-SI02 source changes. D17 (full 28-tab restore) and D18 (scoped CSV unknown-key/read-availability contract) were approved and implemented at source level. External consumer inventory found no Excel workbooks, external scripts/automations, external dashboards/reports, manual copying/reporting or external Roles/Import_Export_History consumers. WP-SI02 is formally CLOSED; see `WP-SI02_EXIT_GATE_AUDIT.md`.


## WP-SI02 D17 / D18 implementation handoff — 2026-12-19

The user explicitly approved both D17 and D18. Read `WP-SI02_EXIT_GATE_AUDIT.md`, `WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md`, and `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md` before the next step.

**D17 source implementation:** full restore now covers all 28 schema-v2 application-owned tabs / 421 ordered fields. Escalations, PMO_Snapshots and Client_Presentations are included; a missing optional application tab on source or destination blocks. Workbook-only Roles and Import_Export_History and unrelated destination tabs are preserved. Full backup is re-opened through Drive before writes. Per-tab start/completion audit events, RST operation IDs, backup references, exact completed/attempted tab, stage and DO NOT RETRY response are provided. The restore is sequential/non-atomic. New explicit Restore API endpoints exist; former Import API names remain compatibility aliases.

**D18 source implementation:** only exact `portfolio`, `workload`, `procurement`, `financials` dataset keys are accepted. Unknown/padded/case-mismatched keys are rejected before reads. Valid empty exports remain successful. Read/schema/permission errors are surfaced. CSV serialization precedes success audit; audit failure returns explicit uncertain non-download status.

**Source/mock verification at checkpoint `606693af12dc5ecf1a526373c57b32ac4e19664d`:** WP-SI02 run 50493238453 (126/126); Database Import Preflight run 50493238509 (14/14); WP-SI01 Consolidated run 50493238477 (230/230); Project Progress/Client Presentation Security 50493238441; WBS Consumer Parity 50493238408; WBS Leaf 50493238375; Dependency/Archive Recovery 50493238366; Weekly Report Contract 50493238473 — all successful.

No live Google Sheets/Drive operations, backup/import/restore/Start Fresh, Apps Script runtime, browser/identity acceptance, triggers, email, deployment or merge occurred. External/manual workbook consumers remain Unknown. Keep WP-SI02 In Progress and do not start WP-SI03 until a formal WP-SI02 exit decision or explicit sequence change. Continue on `pms-modernization/workspace-actions-and-compact-forms`, free tools only.



## WP-SI02 consumer-integrity review update — 2026-12-19

User confirmation received: no external Excel workbooks, no external scripts/automations, no external dashboards/reports, no manual copying/reporting, and no external use of workbook-only `Roles` / `Import_Export_History`; no additional details. Record as **user-confirmed: no known external consumers**.

Bounded repository inspection at branch HEAD `e7db6403234b67733bb28f17f6a6dd4374a36032` covered `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, and `Presentation.html`. Sheet I/O calls are server-side; HTML pages delegate to Apps Script APIs. No application read/write path for `Roles` or `Import_Export_History` was found. No live workbook, external account or external file was inspected.

D17/D18 are already approved and implemented at source/mock level; do not repeat old handoff language that describes the 25-tab importer or SI02-F20 as outstanding. Next step: reconcile the WP-SI02 exit audit and issue a formal exit recommendation/decision. Do not start WP-SI03 until that decision is recorded.


## Formal WP-SI02 closure and WP-SI03 handoff — 2026-12-19

The programme owner explicitly approved formal WP-SI02 closure at the documented source/mock acceptance level. WP-SI02 is **CLOSED**. Its exit basis is recorded in WP-SI02_EXIT_GATE_AUDIT.md: 28/28 tabs / 421/421 fields, sample workbook header reconciliation, relationship/consumer audits, D17/D18 implementation and source/mock CI evidence, user-confirmed no known external consumers, and bounded repository consumer scan.

No live Sheets/Drive operation, Apps Script runtime/browser/identity acceptance, production deployment, merge, paid service or destructive operation occurred. These remain outside the accepted closure level.

**WP-SI03 — Scheduling & Gantt Standardization is now IN PROGRESS.** Read WP-SI03_SCHEDULING_GANTT_AUDIT.md before continuing. Initial work is source discovery and schedule rule mapping only; do not change application source until the source-to-consumer matrix and evidence-backed gap register are complete. Preserve the fixed six-package sequence; WP-SI04 remains blocked until WP-SI03 formally closes. Continue on pms-modernization/workspace-actions-and-compact-forms.


## WP-SI03 current source-discovery checkpoint — 2026-12-19

Read WP-SI03_SCHEDULING_GANTT_AUDIT.md and WP-SI03_SCHEDULE_RULE_MATRIX.md before continuing. SI03-A has mapped primary WBS/Gantt APIs, baseline capture, Task save/quick-edit paths, duration/variance helpers, Schedule Risk, Project Overview, Portfolio, hierarchical WBS export and Client Presentation fact packet.

Confirmed source findings are logged as SI03-G01 through SI03-G14. Priority investigation areas: blank forecast values default to baseline during Task save and Gantt quick edit; Forecast_Start_Date is supported by schema/API but absent from inspected UI; dependency normalization accepts decimal lag while read projection requires whole-number lag; Gantt tick labels may shift one date in positive UTC offsets; explicit duration overrides lack visible finite/nonnegative validation; date-sensitive APIs use different timezone paths. These do not authorize code changes yet.

Next: complete date/duration writer trace including import/restore and all reports; inspect Gantt axis and dependency UI end-to-end; establish business semantics for lag precision/calendar days, forecast fallback, duration overrides and timezone. No source changes under WP-SI03 yet. WP-SI02 is CLOSED; WP-SI04 remains blocked. Same branch and free-tool constraints continue.


Latest SI03-A/SI03-B addendum: gap register now runs SI03-G01–G17. New items G15–G17 cover import/restore validation (WBS date pairs not ordered, negative durations not rejected, decimal lag accepted despite read projection requiring integer), Project Forecast_Completion_Date defaulting to Contract_Completion_Date, and Project actual dates omitted from Project Overview / Client Presentation projections. Read the latest WP-SI03_SCHEDULING_GANTT_AUDIT.md and WP-SI03_SCHEDULE_RULE_MATRIX.md; do not rely on older G01–G14 counts. No source changes have been made.


## WP-SI03 approved progress-measurement standard — 2026-12-19

The programme owner approved the integrated Project Controls Framework: quantity-based physical progress as preferred default; weighted milestone/step measurement for staged work; evidence-based manual percentage as a controlled exception; Level of Effort (LOE) only for genuine time-phased support work; separate roll-up weighting; weighted WBS aggregation; distinct Planned Progress, Physical Actual Progress, schedule performance and EVM; baseline/status-date/date-calendar governance; and integrated monitoring/reporting controls.

Created `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` as the binding target design. Important source finding: the current Project `Progress_Method` combines multiple concepts. Quantity-Based Accomplishment derives Task progress from quantities; Manually Approved WBS Weights controls sibling allocation; Approved Activity Weights uses existing WBS weights; Duration-Based Weighting uses Baseline_Duration as a roll-up weight basis and does NOT calculate elapsed-time physical progress. The target design explicitly separates execution-level measurement method from roll-up weight basis and preserves legacy behavior through a compatibility adapter.

Current physical schema constraints: Task has Target_Quantity, Actual_Quantity and Unit_Of_Measure; Activity and Module do not. Task has Activity_Weight; Activity/Module use WBS_Weight. Progress_Updates is an evidence/approval record. Do not imply quantity or milestone measurement is already supported at every hierarchy level, do not add schema fields without a field contract and migration/restore compatibility review, and do not treat Project Milestones as WBS execution children without an explicit relationship design.

**Next:** complete the source-to-consumer and legacy compatibility matrix for measurement methods, weight bases, LOE, Progress_Updates, WBS roll-up, EVM and reports; then define minimum API/schema changes and tests before application source implementation. No WP-SI03 application source change is made by this documentation increment. Continue on the same branch; WP-SI04 remains blocked. No live Sheets/Drive, deployment, merge, paid service, trigger/email execution or destructive test.


## WP-SI03 progress consumer parity checkpoint — 2026-12-19

The source-to-consumer trace now includes SI03-G28 and SI03-G29. Client Presentation generation reads raw Task `Actual_Progress` rather than the shared effective quantity-derived projection used by Project Overview/Gantt. The Progress Log data API filters candidate Tasks and displays raw `Actual_Progress`, so a quantity-derived-complete Task may remain selectable and display inconsistently. Both are confirmed source-level consumer parity gaps and must be included in regression coverage. See `WP-SI03_SCHEDULING_GANTT_AUDIT.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`.

Current SI03 findings: G01–G29. No application source/schema behavior has changed. Continue the remaining PMO/Portfolio/financial and export trace, then finalize the minimum compatibility/schema proposal before source implementation.

## 2026-12-19 continuation checkpoint — WP-SI03

Continue on the only branch `pms-modernization/workspace-actions-and-compact-forms`. The approved integrated project-controls standard is in `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`. Read `ROADMAP.md`, `DEVELOPMENT_STATUS.md`, `NEXT_SESSION_CONTINUATION_PROMPT.md`, `WP-SI03_SCHEDULING_GANTT_AUDIT.md`, `WP-SI03_SCHEDULE_RULE_MATRIX.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md` before further work.

Source trace now includes SI03-G01–G33. New G28–G33 findings cover equal-weight Portfolio average, aggregate Executive Dashboard financial/progress fields, PMO operational snapshot scope, schedule baseline omissions, Weekly Report historical snapshots, and stored parent vs derived Task values. Do not label current financial or PMO summaries as EVM. No WP-SI03 application source/schema change has been made.

Next: complete the minimal additive data/API contract for per-execution measurement method, independent roll-up weight basis, frozen baseline policy, status date, and future EVM data readiness. Assess Activity-leaf quantity without violating the leaf Activity contract; define weighted milestone representation using real child Tasks only where WBS semantics fit; keep LOE a controlled separate capability. Then map schema setup/repair, import/restore, permissions, audit and report consumers; create dependency-free regression coverage before source edits. Keep WP-SI04 blocked and preserve zero-cost/no-live-operation exclusions. WBS-LEAF-05 remains a separate open regression/reconciliation stream.


## WP-SI03 Gantt tick correction — 2026-12-19

SI03-G11 has been corrected at source level in `index.html`: Gantt tick labels now format local year/month/day components rather than converting local midnight to a UTC ISO date. Added a deterministic positive-UTC-offset boundary regression. CI on exact tested checkout `0e8d4e61439572353d2df237f1b5224af45e4090`: WBS Leaf Regression run 50508489948 **96/96 passed**; WBS Consumer Parity run 50508490004 success; WP-SI01 Consolidated Source Regression run 50508489978 success. Browser and actual Apps Script runtime timezone acceptance remain Not Tested.

The schema/API proposal `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` is prepared for review. No schema change or progress-method behavior change has been made. The next implementation gate is approval of the seven proposed additive fields and compatibility rules; full EVM remains separately phased because time-phased PV and WBS-linked dated actual-cost data are not present in the current schema.

## Latest handoff — WP-SI03, 2026-12-19

WBS-LEAF-01–06 are complete at source-level scope. The G11 Gantt date-label correction is already implemented and verified (96/96 WBS Leaf Regression; WBS Consumer Parity and WP-SI01 consolidated regressions succeeded at exact tested checkpoint `0e8d4e61439572353d2df237f1b5224af45e4090`). Do not duplicate this work.

WP-SI03 is In Progress; findings G01–G36 are in `WP-SI03_SCHEDULING_GANTT_AUDIT.md`. The overall integrated Project Controls standard is approved. The seven-field additive schema/API proposal is `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` and was approved on 2026-12-20; coordinated source implementation is in progress. LOE remains disabled pending time-phased earning/calendar support; EVM remains phased because current financial data is not time-phased or WBS-linked.

G36 confirms coordinated changes are required across Project create/update, Activity/Task save, Progress Log save/review/application, forms, schema manifest/migration, baseline capture, 28-tab restore mapping, and every progress consumer. No progress-measurement or schema change has been made. The older `WP-SI03_PROGRESS_DATA_API_COMPATIBILITY_PROPOSAL.md` is superseded.

Next: complete remaining source-to-consumer reconciliation, baseline failure-path review, final regression checkpoint and formal WP-SI03 exit audit. Do not request the seven-field approval again. Keep same branch, zero-cost, no live Sheets/Drive/runtime/browser/identity/deployment/merge/trigger/email/destructive actions. WP-SI04 remains blocked.

## Remote branch discovery and repository checkpoint — 2026-12-19/20

- Remote branch discovery was paginated to completion: page 1 returned `main` and `pms-modernization/workspace-actions-and-compact-forms`; page 2 returned no further branches. No additional development branch exists in the repository listing.
- `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7` — protected baseline; do not modify or merge without explicit authorization.
- Active development branch: `pms-modernization/workspace-actions-and-compact-forms`; latest verified HEAD: `5e7b263319a129ca592683be64fe5c8d56cdf887`; commit date: `2026-12-19T16:07:27Z`; purpose: sole continuing branch for completed UX/WBS source-level work and the active WP-SI03 Scheduling, Gantt & Integrated Project Controls programme.
- Branch comparison: active branch is 1,693 commits ahead and 0 behind `main`; no merge performed.

### Schema v3 restore compatibility detail

The seven-field proposal now explicitly defines schema v2 (28 tabs / 421 ordered fields) to schema v3 (28 tabs / 428 ordered fields). All seven fields are appended to existing header arrays. Restore preview must accept only exact schema-v2 or schema-v3 source manifests, map v2 rows by header name with blank defaults for the seven new fields, keep the v3 destination strict, and block mixed/unknown/reordered schemas. The existing migration helper's Drive backup side effect must never be executed against live data in this workstream. Regression coverage is in-memory only.

## Latest session handoff — 2026-12-20

**Current programme:** WP-SI03 — Scheduling, Gantt & Integrated Project Controls — In Progress. WP-SI01 and WP-SI02 are closed; WP-UX01–06 and WBS-LEAF-01–06 remain closed/frozen.

**Approval:** The programme owner approved `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` on 2026-12-20. Do not ask for this approval again. The seven-field schema/API contract is implemented at source level.

**Implementation:** schema v3 (28 tabs / 428 ordered fields); additive migration; exact schema-v2→v3 restore mapping; method-specific Activity/Task measurement; evidence-backed Progress Updates; separate roll-up weight basis; technical/manual weight validation; approval-controlled weight revisions and baseline capture; effective progress in Project Overview/WBS/Gantt/Progress Log/Client Presentation. LOE disabled; full EVM deferred until WBS-linked time-phased PV/EV/AC exists. No live migration or restore was executed.

**Regression evidence:** WBS Leaf 98/98 run 50514767429; WBS Consumer Parity 106/106 run 50514767423; WP-SI01 Consolidated 236/236 run 50514767413; WP-SI02 Source Integrity 126/126 run 50514566768; WP-SI03 Progress Measurement 9/9 run 50514753806; DB Import Preflight 17/17 run 50514359967; DB Schema 49/49 run 50514360011; Project Progress/Presentation 36/36 run 50514360014; Weekly Report 7/7 run 50514359962; Composite Permission 16/16 run 50514359992; Dependency/Archive 9/9 run 50514360076. All passed as dependency-free source tests. No live Apps Script runtime/browser/identity acceptance.

**Next actions:** complete raw/stale progress consumer audit across remaining reports/exports/portfolio/PMO; review policy and WBS-weight baseline revision failure paths; verify test harnesses for all changed APIs; run the complete relevant regression set after the last source edit; update the SI03 exit audit. Do not close WP-SI03 until these steps are complete.

**Operating boundary:** same single branch `pms-modernization/workspace-actions-and-compact-forms`; zero-cost; no merge/deployment, paid services, live Sheets/Drive, live triggers/email or destructive tests. WP-SI04 remains blocked.

## Remote branch discovery and source checkpoint — 2026-12-20

- Remote branch discovery was paginated to completion: page 1 returned `main` and `pms-modernization/workspace-actions-and-compact-forms`; page 2 returned no additional branches.
- Protected baseline `main`: `0f1439266b090af71eee4bc06fc8c67f4da7bce7`.
- Active development branch: `pms-modernization/workspace-actions-and-compact-forms`; verified pre-handoff HEAD: `4d7ee5244fce17f8383c4f94b1afa512cc08226f`; commit date: `2026-12-19T17:08:00Z`; purpose: sole continuing branch for closed UX/WBS source work and the active WP-SI03 integrated Project Controls implementation.
- Branch comparison at this checkpoint: 1,829 commits ahead and 0 behind `main`. No merge was performed.
- Latest application-source checkpoint (no application-source edits after this point): `1aff8c6b9a9f95509f11949a19f3e9e670e454b3`; subsequent commits through this handoff are test/documentation updates.
- The full regression evidence and test run IDs are listed in the authoritative current-state banner and `ROADMAP.md`. All listed suites passed; no live Apps Script/Sheets/Drive/runtime acceptance was run.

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


## WP-SI04 session handoff — approved reparent governance (2026-12-20)

Owner approved mandatory WBS approval and baseline revision for Activity/Task structural parent changes. Implemented on pms-modernization/workspace-actions-and-compact-forms.

- Activity reparent: WBS_Schedule approval is checked before mutation; successful roll-up is followed by baseline capture.
- Task Module/Activity reparent: same approval and baseline sequence.
- Existing audit, child-reference synchronization, compensation and uncertain-outcome protections retained.
- Manual WBS weight changes continue to defer baseline capture until approved recalculation.
- SI04 matrix updated with the approved rule.

Exact tested commit a35729cc69b28babf4f7c8cb7f549dddaa0b7639:
- WBS Consumer Parity: run 50568317691, 135/135 passed.
- WP-SI01 Consolidated Source Regression: run 50568317653, 265/265 passed.

PR #109 remains Draft/open/unmerged. main untouched. No deployment or operational acceptance. Continue WP-SI04 source audit; no paid tools or live data operations.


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


## 2026-12-20 continuation — WP-SI04 baseline decision approved

Owner approved change-aware baseline revisions. Implementation is on pms-modernization/workspace-actions-and-compact-forms, PR #109, still Draft/open/unmerged. Code commits: d903efe252ef1bd1e2404ddb810ca2ebd3285d5e and d3f686ad4c18ef11d453258d4bdbd7051ab709ab. Regression tests commit: acd52b01127b3321d3afee0ccc21abd76eb499bd. Behavior: initial baseline if none; new revision only when baseline-defining state differs; unchanged recalculation returns no duplicate revision; actual progress/status/timestamps excluded; manual weight edits detected on recalculation; malformed latest snapshot fails closed; explicit manual capture remains unchanged. Next: inspect exact-head CI run 50570389735, fix failures on same branch, rerun and update evidence. Do not merge/deploy or perform live Sheet/Drive/browser/identity tests.


## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## 2026-12-20 — WP-SI04 final source review completed

The baseline scope is verified: Project progress configuration/schedule, Module, Activity, Task and active Schedule_Dependencies only. No separate finance/risk/issue/resource/procurement collections are part of this progress/schedule baseline. Normalizer exclusions preserve operational actual/progress/status/timestamps/audit and free-text notes while retaining structured planning/weight/measurement/target/hierarchy/schedule fields. Expanded CI passed on test commit ece1bcd3cece4c3b86b930b9f4f818258de136b6: WP-SI01 270/270 run 50571309424; WBS Consumer Parity 140/140 run 50571309429. Formal WP-SI04 closure now awaits owner decision only; do not merge/deploy or perform live tests. Keep PR #109 Draft/open/unmerged and main untouched.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.


## 2026-12-20 — WP-SI04 closure and WP-SI05 kickoff

Owner-approved WP-SI04 closure is recorded in `WP-SI04_EXIT_GATE_AUDIT.md`. WP-SI05 source audit kickoff is recorded in `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md`. Start with full Progress_Updates / Weekly_Reports lifecycle and consumer mapping; do not implement until the evidence-backed gap register and business-rule matrix are complete. SI04 operational limitations remain residual risks.


## WP-SI05 latest handoff — 2026-12-20

Read `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md`. Implemented F01/F09/F10/F11/F12 on the same branch: removed misleading save-time apply checkbox, stable Progress Log CSV columns, escaped Phase 8 log table/print output and formula-safe CSV encoding. Added 7-test focused suite and workflow; run 50572442958 passed 7/7. Eight affected/existing regression workflows also passed on source head 1f8f083. Continue by resolving owner decisions F02–F04 (approval/edit/reject-after-apply), then design Weekly Report partial-failure recovery and submission provenance F05/F06/F15. No source change to those high-impact business policies without owner approval. No schema change/live ops/deployment/merge.


## 2026-12-20 — WP-SI05 Progress Log governance implementation

Owner approved all three lifecycle policies and F02–F04 are implemented. Read section 20 of WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md and inspect Code.gs, index.html, tests/progress_log_lifecycle.test.js. The dedicated lifecycle workflow run 50573273129 passed 7/7 (job 156049871162, head de409b364131aab0f773848cf4c357c365a018ae). Correction references use the existing Notes field ([Correction of LOG-ID]), not a schema migration. Next priority: F05 Weekly Report partial-failure recovery/concurrency, then F06/F15 immutable submitter/submission chronology. F07/F08/F13 remain policy/design items. WP-SI05 is still OPEN; do not merge/deploy or claim live operational validation.


## WP-SI05 latest verified checkpoint — 2026-12-20

F02–F04 are implemented and approved. The form no longer exposes Approval Status and submitter attribution is read-only/authenticated. Focused lifecycle suite passed 8/8: run 50573662748, job 156051070572, test head c9db8a6fcb7098732f7cfb7c2fc68ffee2a1f320. Nine affected workflows passed on source head 7e4816c20615ded9db56b111e58ba45d2bfe0328: Weekly Report 50573650755; SI02 50573650775; WBS Leaf 50573650768; SI01 50573650839; WBS Consumer 50573650756; Import Preflight 50573650753; Dependency/Archive 50573650754; Reporting Output Security 50573650769; Project Progress/Client Presentation Security 50573650752. One initial red result was a stale test expectation; the aligned rerun passed. Next: F05 Weekly Report partial-failure recovery/concurrency, then F06/F15 immutable original submitter/submission chronology; F07/F08/F13 remain policy/design. WP-SI05 open; no live acceptance, merge or deployment.


## WP-SI05 latest checkpoint — 2026-12-20

F02–F05 source remediation implemented. Progress Log governance suite 8/8 passed (50574126751, job 156052544989). Weekly Report mutation recovery suite 6/6 passed (50574126725, job 156052544672). Recovery covers serialized API create/update/delete, primary audit failure reread, secondary reconciliation audit, delete cache invalidation, original-error preservation, and no speculative retry/restore. Weekly Report Contract 50573958996, WP-SI01 50573959000 and WP-SI02 50573958986 passed on head bef9205. Read sections 20–22 of WP-SI05 audit. Next: F06/F15 preserve original submitter/submission chronology on edit; F07 retention policy; F08/F13 calendar/snapshot provenance and duplicate tie-break. Note lock does not cover manual sheet edits/external integrations and secondary audit is best effort. WP-SI05 remains OPEN; no live acceptance, merge or deployment.


## 2026-12-20 — WP-SI05 F06/F15 completion handoff

- Active branch: `pms-modernization/workspace-actions-and-compact-forms`.
- Current repository head at handoff preparation: `7098e8644c3614cc5a11fde96a93c8815f54e95f`.
- WP-SI05 F06/F15 implemented in `Code.gs`: preserve original Weekly Report `Submitted_By` and `Submission_Date` on edits; use existing `UPDATE_WEEKLY_REPORT` audit events for editor chronology; Project Overview chooses latest report by immutable submission chronology with deterministic `Report_ID` tie-break.
- Regression tests added in `tests/weekly_report_contract.test.js`: original attribution/date preservation, audit editor attribution, chronological selection and deterministic tie handling.
- Weekly Report Contract Regression: **9/9 passed**, run `50574651991`, combined code/test checkout `1105dce3f4d2ca8d5beeaa773f4e26df415a8f0c`.
- All 13 workflows in the same affected regression batch completed successfully; details are recorded in `DEVELOPMENT_STATUS.md` and `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md`.
- Documentation/status follow-ups were committed after the tested checkout; no executable application/test logic changed after it.
- `main` remains at `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. PR #109 remains Open/Draft/Unmerged. No deployment, live Sheets/Drive mutation, schema migration, paid service or merge.
- WP-SI05 remains OPEN. Next work is to reconcile the outstanding F07 retention policy and F08/F13 reporting calendar, snapshot provenance and duplicate-report identity/tie-break policy. Do not add headers or change retention/calendar policy without the required owner decisions. Continue on this same branch only.


## Session handoff — WP-SI05 F07 Weekly Report retention (2026-12-20)

**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 remains Draft/open/unmerged. `main` remains untouched.

**Owner-approved policy:** Draft-only hard deletion; Submitted/Approved reports retained and voided only with a mandatory reason; voided history retained and excluded from active Project Overview; legacy blank status treated as Submitted.

**Implemented files:** `Code.gs`, `DatabaseSchema.gs`, `Database.gs`, `ProgressMeasurement.gs`, `index.html`, Weekly Report/schema/import regression tests, WP-SI05 audit and status documentation.

**Schema v4:** Adds `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`. Header additions append without reordering or rewriting existing rows. New reports are Submitted. Approved and Voided reports are immutable. The delete API permits only Draft; `apiVoidWeeklyReport` retains row and audits actor/time/reason. Legacy blank status is Submitted. Import adapters support schema-v2/v3 to v4. A creator can launch a correction from a voided report; the new report stores a server-validated `Corrects_Report_ID` reference to the same-project voided original.

**Verification completed:** The following affected regression workflows completed successfully on the final relevant source/test revisions: Weekly Report Contract (run `50576474392`), Weekly Report Mutation Recovery (`50576298332`), Database Schema (`50576633970`), Database Import Preflight (`50576398496`), WP-SI01 Consolidated (`50576633976`), WP-SI02 Source Integrity (`50576398520`), and WP-SI03 Progress Measurement (`50576637679`). The broader regression batch also passed the UI, WBS Leaf/Consumer Parity, Dependency/Archive, Project Progress/Presentation Security, Progress Reporting Output Security, Progress Log Lifecycle and Composite Permission suites. Earlier failures were traced to outdated v3 fixture/header-count expectations and mock defaults; those were corrected before the final green runs.

**No live operation:** No Sheets/Drive migration, Apps Script runtime/browser/identity test, deployment, merge, paid service or main-branch change.


## WP-SI05 continuation — ISO 8601 reporting calendar

Owner approved `YYYY-Www` ISO 8601 week identifiers and exact Monday–Sunday reporting periods for new Weekly Report saves. Server-side validation and focused regression cases have been added on the existing branch. Historical records remain unchanged and readable through the legacy path. Duplicate Project/Module/Week blocking remains undecided and was not added. Next verify exact-head CI, then inspect restore/import preflight for compatible validation without rewriting legacy rows. No live Sheet operation, deployment or merge.


## WP-SI05 ISO calendar controls — verified

Implemented strict ISO 8601 validation for new Weekly Report saves and restore preflight. Legacy non-ISO historical report periods remain importable with a warning, without rewriting source rows. The UI now shows `YYYY-Www` and Monday–Sunday examples. Duplicate Project/Module/Week prevention is not yet a policy decision.

Green source/mock runs: Weekly Report Contract 15/15 (50577815423), Mutation Recovery 11/11 (50577815241), Progress Log Lifecycle 8/8 (50577815242), Database Import Preflight 20/20 (50577750105), WP-SI02 164/164 (50577750109), WP-SI01 281/281 (50577750176). Next: continue the remaining WP-SI05 snapshot-provenance and consumer-parity work. No live Sheets/Drive changes, runtime/browser acceptance, deployment or merge.


## WP-SI05 continuation — schema v5 snapshot provenance

Owner approved `Snapshot_Source` and `Snapshot_As_Of` in Weekly_Reports. Schema manifest advanced to v5 (28 tabs / 435 headers). New saves distinguish server-calculated WBS snapshots from explicit user-attested percentages; timestamp is server-generated. Legacy reports retain unknown provenance and existing values; restore preflight maps schema v4 additively to v5 with blank provenance fields and retains v2/v3 compatibility. Current-head CI is pending. Next: run focused and consolidated source regressions, fix any failures, then review snapshot provenance across output consumers. No live Sheets/Drive migration, deployment or merge.

### WP-SI05 handoff — schema v5 provenance verified

Implemented approved Weekly Report snapshot provenance (`Snapshot_Source`, `Snapshot_As_Of`) on the existing branch. New reports distinguish server-calculated WBS values from user-attested values; system percentages are calculated server-side; manual percentages require explicit valid values; timestamps are server-generated. Historical provenance is not inferred, and legacy values/timestamps remain unchanged. Schema v5 is 28 tabs / 435 headers; restore v2/v3/v4 compatibility retained.

Current head: `6e34cc5c3e38316c4009bb3912df7f55aa8c05f8`. Green runs: Weekly Report Contract 50579484325; Mutation Recovery 50579373253; Database Schema 50579373235; Database Import Preflight 50579466583; WP-SI01 50579484328; WP-SI02 50579484314; WP-SI03 50579373270; Progress Log Lifecycle 50579373255; Progress Reporting Output Security 50579466619. PR #109 remains draft/open/unmerged. Next continue WP-SI05 consumer-parity and snapshot-attribution audit, without live Sheets/Drive changes or deployment.


## WP-SI05 — provenance consumer parity completed

Snapshot provenance now appears in Project Overview, Weekly Report cards, CSV, print/PDF and canonical module-report exports. Project Overview exposes snapshot source/as-of separately from immutable submission time. Restore preflight validates allowed source values and timezone-qualified ISO timestamps; blank or incomplete legacy provenance is preserved as unknown. Executive Dashboard regression confirms current progress is WBS-derived while submitted logs/reports are counts only. Duplicate same-week submissions remain allowed; latest selection is deterministic by immutable submission chronology and Report_ID tie-break.

Green runs: Database Import Preflight 50579791026; Weekly Report Contract 50579771106; WP-SI01 50580008054; Project Progress/Presentation Security 50580008071; WP-SI02 50579791016; WP-SI03 50579771247; Database Schema 50579771194; Progress Log Lifecycle 50580008047. PR #109 remains draft/open/unmerged. No live Sheet migration, deployment, merge or paid service.


## WP-SI05 source-level completion checkpoint

WP-SI05 source remediation is complete and ready for owner closure review. F01–F15 have been resolved/verified or bounded; duplicate Project/Module/Week reports remain allowed with deterministic latest selection by immutable submission chronology and Report_ID tie-break (no hard-block policy approved). Current source/test head: e1bacbc9bdf19b9dcc0bf7c1fb7e87bfc56a2d17.

Latest green runs: Weekly Report Contract 50580196458; WP-SI01 50580196362; WP-SI02 50580196192; Project Progress/Presentation Security 50580166010; Database Import Preflight 50580166053; Database Schema v5 50579771194; WP-SI03 50579771247; Weekly Report Mutation Recovery 50579771145. Residual limitations: no Apps Script runtime/browser acceptance, live Sheets/Drive validation, Google identity/role acceptance, production deployment or merge. PR #109 remains draft/open/unmerged.


## 2026-12-20 — WP-SI05 exit-gate handoff

The authoritative source-level exit assessment is complete. The application/test checkpoint `e1bacbc9bdf19b9dcc0bf7c1fb7e87bfc56a2d17` is followed only by documentation commits; all recorded relevant source/mock suites passed. The current documentation head at the start of this handoff refresh was `e9d40d4f776c1e8c632655ad8e29c31300883b4a`. No application source, tests, database headers, historical rows or live data were changed during this exit-gate documentation pass. Await owner approval before marking WP-SI05 closed.


## 2026-12-20 — WP-SI05 closure / WP-SI06 handoff

The owner approved WP-SI05 closure at source-development level. Four latest relevant PR-head CI checks passed (50580734792, 50580734784, 50580734791, 50580729967). WP-SI06 is the final fixed package. Begin with audit/discovery only: map current source, schema, API, permission, UX/UI, Gantt, progress, reports, import/export, audit and recovery contracts; classify conformance and residual risk. No new feature, schema mutation, deployment, merge, live operation or paid service.


## 2026-12-20 — WP-SI06 active work package

WP-SI05 has been formally closed by owner approval at source-development level. WP-SI06 — UI/UX, Database & System-Wide Conformance — is now the active final package, limited initially to audit/discovery. Read `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. First tasks: reconcile authoritative statuses across programme docs and build a source-to-contract-to-consumer matrix. Preserve Project → Module → Activity → Task, existing IDs, schema/headers, APIs, permissions and zero-cost controls. No new feature/schema change, live Sheets/Drive operation, deployment, merge or paid service. Keep PR #109 Draft/open/unmerged on the same branch. Browser/runtime/identity/live-data operational acceptance remains deferred and must not be claimed passed.


## WP-SI06 first conformance findings — 2026-12-20

The initial UI-to-server audit recorded three source-level findings in `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`: (1) five UI-invoked API methods are absent from the 66-entry `PMS_API_ALLOWLIST_` and are rejected by `apiDispatch` (leaf Activity progress, Weekly Report void, Phase 10 reconciliation export, restore preflight and restore execution); their server-side operation permissions were verified in source, so the confirmed issue is dispatcher availability, not an established authorization bypass; (2) the Database Transfer UI still states schema-v2 / 421 headers while the current manifest/test record is schema-v5 / 435; (3) blank-template generation is intentionally server-gated but the UI still presents an enabled action. Proposed bounded corrections are documented but **not yet approved or implemented**. No application source or schema changed. Await owner disposition before remediation.


## 2026-12-20 — WP-SI06 continuation checkpoint

Continue WP-SI06 audit/discovery on `pms-modernization/workspace-actions-and-compact-forms` and PR #109 (Draft/open/unmerged). Programme status reconciliation is recorded in Section 10 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`: WP-SI01–WP-SI05 closed at source-level boundaries; WP-UX01–WP-UX06 source-level complete; WP-SI06 active. The three findings in Section 9 remain proposed only; do not implement until owner approval. Next audit work is the source-to-contract-to-consumer map across schema, relationships, financial/procurement, reports, import/export, authorization and recovery. Preserve all zero-cost/no-merge/no-deployment/no-live-data controls.


## 2026-12-20 — WP-SI06 transfer audit checkpoint

Completed the schema-v5 transfer compatibility trace in Section 11 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Next continue the source-to-contract-to-consumer matrix across financial/procurement, reports/exports, hierarchy relationships, authorization and uncertain mutation recovery. Preserve the current three unapproved findings; do not implement them without owner approval. No live import/restore, schema change, deployment or merge.


## 2026-12-20 — WP-SI06 approved remediation checkpoint

Owner approved and the bounded SI06-F01/F02/F03 changes are implemented. Review Section 12 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Five API methods were added to the allowlist with operation guards preserved; new tests and `.github/workflows/api-dispatch-contract.yml` were added; schema disclosure now states v5 / 435; blank-template action is disabled in UI and remains disabled server-side. Check the workflow result for the latest commit before claiming regression pass. Continue the remaining WP-SI06 audit (financial/procurement, reporting/export, hierarchy, authorization and mutation recovery). No merge, deployment, live data operation, template creation or paid service.


## 2026-12-20 — WP-SI06 approved corrections verified

SI06-F01/F02/F03 are implemented and source/mock CI verified. Dedicated API Dispatcher Contract Regression run 50582501639 passed; WP-SI02 source integrity rerun 50582583123 passed after updating its stale schema-v2 wording expectation. Other relevant runs are recorded in audit Section 12.5. Continue WP-SI06 source-only cross-domain audit; no deployment, merge, live Sheets/Drive operations or production acceptance.


## 2026-12-20 — WP-SI06 financial/procurement checkpoint

Completed source trace of the Procurement & Financial Monitoring module. Legacy schema adapters fail closed, expose explicit unsupported fields, and disable create/edit where the current physical headers cannot safely persist the canonical form. New SI06-F04: `apiGetProcurementFinancialData` omits `deliveryStatusFieldAvailable` from summary although the UI consumes it; this suppresses the open-delivery KPI when that physical field exists. Proposed bounded one-field propagation plus regression is pending owner approval. See Section 13 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Do not implement F04 until approved. Continue remaining reporting/export and hierarchy/authorization/recovery source traces.


## 2026-12-20 — WP-SI06 reporting/export checkpoint

Reporting/export cross-check is recorded in Section 14 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md`. Scoped CSV, Phase 10 redacted reconciliation, Portfolio/Executive Dashboard, PMO digest and report consumers have existing source/mock coverage; no additional defect confirmed in this pass. Actual email/trigger/browser/visual/live export acceptance remains not tested. SI06-F04 is the only new finding awaiting owner approval. Next complete hierarchy relationship and mutation-recovery source trace, then reconcile all findings and exit criteria.


## 2026-12-20 — WP-SI06 hierarchy/recovery checkpoint

Section 15 of `WP-SI06_SYSTEM_WIDE_CONFORMANCE_AUDIT.md` records the WBS hierarchy, direct Module→Task, Activity leaf/Task-bearing, dependency, archive/reparent/delete and mutation-recovery cross-check. No additional defect confirmed in this pass; runtime/live recovery remains untested. SI06-F04 (deliveryStatusFieldAvailable omitted from the procurement API summary) was implemented and regression-verified. WP-SI06 has since been formally closed at source-development level by programme-owner approval; retain all operational acceptance limitations as open risks.


## 2026-12-20 — WP-SI06 current checkpoint

F01/F02/F03 are implemented and source/mock CI verified. F04 is the only new open source finding: `apiGetProcurementFinancialData` does not pass through `deliveryStatusFieldAvailable` although the UI consumes it; current schema-v5 does not contain this field, so the issue is conditional to physical layouts that do. The proposed correction is one response property plus a regression test, with no schema/data changes. Owner approved implementation; the correction is complete and regression-verified. See Sections 16–17 of the SI06 audit. PR #109 remains Draft/Open/Unmerged on the same branch. Do not deploy, merge or touch live Sheets/Drive.


## 2026-12-20 — WP-SI06 F04 implementation handoff

Owner approved SI06-F04. Implemented on the existing branch: `Code.gs` passes `procurementStatusSummary.deliveryStatusFieldAvailable` through the `apiGetProcurementFinancialData` response summary; `tests/phase10_schema_adapter.test.js` protects the API-to-UI contract. No schema/header/data changes. Focused CI and final SI06 exit review are next. Preserve PR #109 Draft/open/unmerged, same branch only, zero-cost tools, and all runtime/browser/live Sheets/Drive/identity/trigger/email/production residual risks.


## 2026-12-20 — WP-SI06 exit recommendation

All four conformance findings are resolved at source/mock level. F04 affected regressions passed: Database Schema Regression 49/49 (50584387208), WP-SI01 Consolidated Source Regression (50584387231), Progress Log Lifecycle Governance Regression (50584387200). WP-SI06 is formally CLOSED at source-development level by owner approval on 2026-12-20; operational runtime/browser/live database/identity/restore/trigger/email/report/production acceptance remain OPEN risks. preserve PR #109 draft/open/unmerged and the single active branch.


## 2026-12-20 — WP-SI06 closure confirmed / next-session handoff

WP-SI06 is formally CLOSED at source-development level, with programme-owner approval. F01–F04 are implemented and source/mock regression-verified. Continue the modernization roadmap with the next approved work package, not by reopening SI06 absent new evidence. Keep all operational validation limitations explicitly OPEN: Apps Script runtime, browser/responsive/accessibility, live Sheets/Drive, identity/roles, live restore/recovery, trigger/email, live exports/report rendering and production/operator acceptance. PR #109 remains Draft/Open/Unmerged; preserve the single branch, zero-cost constraints, and no merge/deployment/live-data changes without separate approval.

## Historical archive — WP-FIN01 handoff (retired by owner direction)

**Active branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 — Draft / Open / Unmerged  
**WP-FIN01-A audit commit:** `9fd72049dab425fbed9cedcf5f1c341cbd46fcd1` (the subsequent commits update programme documentation only).  
**Current work package:** WP-FIN01 — Financial Data Integrity & EVM Readiness  
**State:** Programme owner approved WP-FIN01. Workstream A source audit is complete; Workstream B policy design is next.

### Completed this session
- Inspected active-branch schema-v5 physical fields and Project Register financial fields.
- Traced Phase 10 financial/procurement storage adapters, alias normalization, compatibility checks, diagnostics, CRUD, permissions and recovery.
- Traced portfolio/executive metrics, alert thresholds, scoped CSV exports, PMO snapshot metrics and existing Project_Baselines snapshot scope.
- Added [WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md](WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md).
- Recorded WP-FIN01 status and next steps in ROADMAP.md and DEVELOPMENT_STATUS.md.

### Key findings to carry forward
1. Current schema-v5 Financial_Monitoring has 12 legacy physical headers; Procurement_Logistics has 17. Canonical full-form fields are missing and current UI compatibility gates correctly block unsupported create/edit.
2. Approved financial aliases are narrow; Payment_Status is not Financial_Status; Payment_Milestone is not a WBS/cost account; procurement quantity stages and manufacturing/logistics statuses must not be collapsed.
3. Financial budget/actual totals are coerced to zero for missing/invalid values in several consumers.
4. Financial totals are currency-blind despite Project-level Currency and no transaction currency on financial/procurement rows.
5. Combined Procurement/Financial read endpoint requires both view permissions, unlike separate permission handling in portfolio/executive consumers and exports.
6. Current baseline snapshots exclude Financial/Procurement; no time-phased PMB, dated actual-cost ledger, status-date EVM series or monetary PV/EV/AC exists.
7. SI-D08 remains authoritative: committed cost comes only from Financial_Monitoring; procurement must not be substituted.

### Next session / next work
Proceed with Workstream B policy design and prepare explicit programme-owner decision recommendations covering:
- Project Approved_Budget vs sum of Financial line budgets and Contract_Value distinction.
- Control-account / work-package / WBS cost ownership, including shared/indirect cost treatment.
- Single-currency-per-project constraint vs multi-currency/FX governance.
- Commitment, incurred/accrued actual, invoice, payment, forecast and procurement receipt/acceptance definitions.
- Actual-cost transaction granularity, provenance, posting periods and late postings.
- Time-phased budget distribution, reporting-period granularity, status date and period close.
- EV earning methods by work type; keep WBS physical progress separate from EV.
- PMB approval/revision history and reproducible status-date results.
- Forecast assumptions and explicit unavailable/not-calculable behavior.

### Boundaries / residual risks
No application code, schema-v5 headers, existing financial/procurement rows, historical records, live Google Sheets/Drive, deployment, merge, or paid service was changed or authorized. No CI run is claimed for the documentation-only audit. Apps Script runtime, live workbook headers/data, Google identity/roles, browser UX, exports, triggers/email, import/restore and production acceptance remain operational residual risks. Follow-on implementation requires separate approval after policy design.


## Historical archive — earlier WP-SI07 / WP-SI08 sequencing (superseded by owner direction)

**Active work package:** WP-SI07 — Frontend–API–Process Flow Alignment Audit.  
**Deferred:** WP-SI08 — original WP-SI07 scope, unchanged / not started.  
**Branch:** pms-modernization/workspace-actions-and-compact-forms.  
**PR:** #109 — Draft / Open / Unmerged.  
**Audit source baseline:** ebb092de9b8c2072eacdb6360b1acc110e2024b3.  
**Primary artifact:** WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md.

The owner directed this order on 2026-12-20. It supersedes the older charter's fixed six-package/no-SI07 language. The original WP-SI07 scope is not separately defined in the current programme files; do not invent or change that scope. Carry it intact to WP-SI08 when authorized.

### Completed in this checkpoint
- Traced the dashboard's tokenized API dispatcher, endpoint allowlist and backend method definitions.
- Identified 69 unique private dashboard API methods; all match the allowlist and server definitions. Two allowlisted methods are not referenced by the current UI and require lifecycle classification, not automatic removal.
- Mapped the main UI form/process paths for Project, Module, Activity, Task, Gantt, Progress Log, Weekly Reports, Project Controls, workload, Finance/Procurement, user admin, PMO, exports and client presentation.
- Recorded SI07-F01 through F05 in the dedicated audit.
- Reconfirmed the existing combined Finance/Procurement view-permission dependency and schema-v5 fail-closed compatibility controls.
- Confirmed current user-admin source returns Has_Password_Login and hides Reset Password for Google-only users; this is source evidence only.

### Findings to carry forward
1. SI07-F01 (High): reviewer confirmation Cancel still submits an Approved decision with schedule application false; user cancellation does not cancel approval.
2. SI07-F02 (Medium): Finance/Procurement save APIs do not validate nonblank Main_WBS_ID against the same Project; current schema-v5 gate blocks unsupported writes but the canonical path needs validation before enablement.
3. SI07-F03 (Medium): finance/procurement amounts have no explicit project currency code in the returned API/UI display.
4. SI07-F04 (Medium): Gantt measured-progress backend branch references ctx before its declaration; current UI disables measured Actual_Progress edits.
5. SI07-F05 (Low): several save handlers accept anything except explicit success:false, and Project Register does not verify the response before clearing the form.

### Next actions
- Complete the remaining request/response field, validation, permission and data-source matrix. Reuse prior SI04/SI05/SI06 and WP-FIN01 audit evidence instead of reopening closed findings.
- Prepare a bounded owner decision for each SI07 finding. No application behavior change is authorized merely by recording a finding.
- Keep WP-FIN01 Workstream B distinct; resolve currency/EVM rules there before proposing any financial model implementation.
- Add deterministic tests only after the specific correction is approved; tie every run to the exact tested commit.
- Keep PR #109 Draft/open/unmerged, same branch only. Do not merge, deploy, run live Sheets/Drive operations, change accounts/roles, run production acceptance or use paid services.
- Preserve operational residual risks: Apps Script runtime, browser/accessibility, live spreadsheet data, identity/permissions, import/restore, triggers/email, live export/report rendering and production/operator acceptance.

No application source, schema, test behavior or live system was changed in this audit checkpoint. No CI run is claimed.


### WP-SI07 static call signature check — 2026-12-20

The final .api*() call-expression scan counted **80 frontend API invocation expressions (including five apiDispatch calls)**, including dispatcher calls; these cover **71 distinct private dashboard API methods**. All 69 methods match a backend definition and are on the dispatcher allowlist. No required-argument arity mismatch was found. Two callers omit only optional trailing values (Progress Log applyToSchedule; user-status audit reason). Continue the field-by-field contract trace; method availability and argument count alone do not prove payload/schema/permission/process correctness. Full details: WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md.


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


---

## Latest handoff — WP-SI07 PMO digest contract audit (2026-12-20)

- Current HEAD: `4b74043e177f474c0c7da56d66a578bc9a34942b`.
- WP-SI07 remains active; WP-SI08 remains deferred.
- The owner-approved F01/F04/F05 fixes and their source/mock CI evidence are recorded above and in `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`.
- New read-only findings: F06 manual digest dispatch response shape mismatch (frontend expects `recipients[]`, backend returns `recipientsCount`); F07 preview thresholds can differ from the server-rebuilt email; F08 manual and scheduled digest dispatch have no stable idempotency/serialization guard.
- The server correctly ignores browser-supplied digest body text and rebuilds content from authorized server-side data. Preserve this security boundary.
- No code, test, workflow, schema, trigger, email or live data was changed in this audit increment. F06–F08 require owner disposition before behavior-changing remediation.
- Continue the broader field-level API/permission/process trace. Do not merge PR #109, deploy, start WP-SI08, or perform live operations. Zero-cost only.


## Latest handoff — cross-module mutation audit (2026-12-20)

New read-only findings F09/F10 are in `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`:
- F09: several delete APIs return generic `success: true` only; UI does not verify deleted identity, and partial-failure semantics differ by module.
- F10: Project Controls and Team Workload do not lock the complete ID allocation/read/validate/write/audit transaction. `insertRecord_` locks only append, while `generateNextId_` reads without a lock, leaving a plausible concurrent duplicate-ID race.
No source or test code changed. These require owner approval before remediation. Continue source audit on the same branch; do not merge, deploy, perform live operations, or start WP-SI08.


## 2026-12-20 — F09/F10/F12 approved implementation checkpoint

Owner approved the full F09–F13 recommendation package, including F13 Option B. Source changes on the existing branch:
- Code.gs commit `779b61f2c5d6b7984bddb9085b62cd52215e0931`: lock wrappers for Project Controls and Team Workload mutations; typed delete responses.
- Code.gs commit `099b983cc1fd31bc658593c28adc21e05f83207e`: corrected Team Workload wrapper boundary.
- index.html commit `6ac0feec7467748067955005f83757de761bf50e`: frontend checks status, entity type, record ID and project ID before accepting delete completion.
- tests commit `89a1bc61a443be02dda3c07c0c51cc03d683a816`: F09/F10 source/mock regression assertions.
- Code.gs commit `58e7f97da640f1c090ab1c89df150ca3c0ba84f7`: lock wrapper for escalation upsert (F12).
- tests commit `d978b66ac36673ff4bf6696f7c5727d0bcfa7d68`: F12 lock regression assertion.

CI evidence for this exact increment is not yet complete. Existing queued/running runs from the prior head are not proof for the latest head. F11 and F13 are approved but not implemented. Do not close F09/F10/F12 until the exact tested source/test head is green and failure-stage coverage is complete. Do not merge, deploy, or perform live Sheets/Drive operations. WP-SI08 remains deferred.


## Latest handoff — WP-SI07 F09–F13 implemented; schema v7 (2026-12-20)

**Active branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 — Draft / Open / Unmerged  
**Latest source/test head at this checkpoint:** `f1c738157751a5a1c94a05c791e98c8866b2795e`  
**Main:** untouched; branch remains ahead of main.

Owner approval covers F09–F13, including F13 Option B. Implementation is on the existing development branch:
- F09 typed delete responses and matching frontend identity/scope checks.
- F10 lock-protected Project Controls and Team Workload save/delete workflows.
- F11 exact snapshot Request_Key persistence, SHA-256 ID, serialized idempotency, scope conflict and v6-to-v7 migration.
- F12 lock-protected escalation upsert and reads.
- F13 PROJECT/PORTFOLIO scope, normalized Escalation_Project_Links, governance-role restrictions, scoped visibility, resource-capacity candidate promotion and UI.

Schema v7 is 30 tabs / 462 ordered headers. Schema-v6 source/destination restore mapping and backup-first destination migration are covered; Start Fresh appends old ancillary headers only after backup and journal creation.

**Verified Node/source-mock evidence:** API Dispatcher Contract passed on f1c738157751a5a1c94a05c791e98c8866b2795e (run 50622653847), including the explicit schema-migration safeguards; WP-SI01, WP-SI02, WP-SI03, Database Schema, Database Import/Restore and Composite Permission passed on ac378013ec2558b9218eef1e9110f3f270283993 (runs 50622633993, 50622634055, 50622634039, 50622633984, 50622634013 and 50622633985); Start Fresh, Weekly Report and Progress Log regression suites passed on their latest recorded checkpoints. The focused API workflow includes F09–F13 regressions and active-project/governance checks.

**Next:** consolidate the complete WP-SI07 field/schema/permission/process matrix, inspect the latest exact PR head, run the final combined source regression set, then prepare a WP-SI07 exit assessment. Do not start WP-SI08 or close WP-SI07 prematurely.

**Hard limits remain:** zero-cost only; no merge, deployment, production test, live Google Sheets/Drive mutation, real multi-user concurrency rehearsal, browser acceptance, account/role operation, email/trigger execution or paid service. Operational validation limitations remain explicit residual risks.

### Explicit live-database migration safeguard — 2026-12-20

A final lifecycle review removed automatic v6-to-v7 header mutation from ordinary Escalations and PMO Snapshot reads. Legacy reads now return `SCHEMA_MIGRATION_REQUIRED` without changing the spreadsheet. A new Administrator-only `apiMigrateDatabaseSchemaV7` workflow requires the exact confirmation phrase `MIGRATE SCHEMA V7`, validates the legacy headers, creates and verifies a complete spreadsheet copy, records a persistent operation journal, and only then appends `Scope_Type` / `Request_Key` and creates `Escalation_Project_Links`. Partial outcomes are explicitly marked `PARTIAL_UNKNOWN`; no blind retry is advised. The Database Transfer UI exposes the deliberate backup-and-migrate action. This API has not been invoked against the live database.


## WP-SI07 continuation — field-level contract matrix tranche B2 (2026-12-20)

- Re-read the current WP-SI07 finding register, API/process-flow audit, development status, session handoff and existing remaining API field-level matrix before continuing.
- Consolidated tranche B2 into the existing authoritative `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`; removed the accidental duplicate matrix file to keep one source of truth.
- B2 covers the 71 distinct private frontend API methods (75 direct frontend call expressions), server signatures, major payload fields, permissions, data mappings, and exact Project Controls registry required fields/enums/date/URL checks, Progress Log measurement/evidence rules, Weekly Report period/correction/lifecycle rules, digest trigger configuration and Client Presentation option limits.
- Confirmed the two unreferenced allowlisted methods are owner-approved to remain as guarded non-UI compatibility endpoints; no removal/deprecation is proposed in WP-SI07.
- Updated the audit to point to the consolidated matrix and accurately record the approved dormant-API disposition. No application source or schema changed in this tranche.
- Latest documentation head: `fa006435fcbb3bf227a169b158bb92b9122f21a4`; PR #109 remains Draft/open/unmerged; main remains untouched.
- Exact-head CI runs at this documentation head: push run 50628919513 (Progress Log Lifecycle Governance) and pull-request runs 50628923866, 50628923994, 50628923914 were still in progress/queued at handoff preparation. Do not claim terminal success until rechecked.
- Remaining WP-SI07 work: transcribe exact response fields for selected complex read models; complete UI form-to-schema header crosswalk and standard dispatcher failure-envelope verification; reconcile exact-head regression evidence; retain F02/F03 as WP-FIN01 dependencies and all operational acceptance limitations.
- WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**. Same branch, zero-cost only; no merge, deployment, live Sheets/Drive mutation, destructive test, trigger/email execution or paid service.


## WP-SI07 continuation — field-level contract matrix tranches B2/B3 (2026-12-20)

- Consolidated the new API contract work into the pre-existing authoritative `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`; the accidental duplicate matrix file was removed.
- B2 documents 71 distinct private frontend API methods, 75 direct UI invocation expressions, payload/signature groups, source tables and permissions; exact Project Controls required fields/enums/date/URL rules; Progress Log quantity/manual evidence rules; Weekly Report required period and lifecycle/correction rules; digest trigger bounds; and Client Presentation scope/input limits.
- B3 transcribes the top-level response properties for Project Register, Portfolio, Project Overview, Gantt/Baselines, Escalations and Executive Dashboard. It also records the real dispatcher contract: authenticated allowlisted dispatch, auth context cleanup in finally, method-specific success shapes, and thrown server exceptions forwarded through the Apps Script failure callback (no universal JSON error envelope).
- The two dormant APIs are owner-approved to remain as guarded non-UI compatibility endpoints; no removal/deprecation is in scope.
- Exact source/test blob comparison confirms Code.gs, Database.gs, DatabaseSchema.gs, DigestDispatchLedger.gs, ProgressMeasurement.gs, Security.gs, index.html and the focused API/PMO/Project Controls/Team Workload tests are identical to tested source checkpoint `f1c738157751a5a1c94a05c791e98c8866b2795e`.
- Terminal exact-head source/mock suites on documentation head `fa006435fcbb3bf227a169b158bb92b9122f21a4`: Progress Log Lifecycle 8/8 (push run 50628919513; PR run 50628923866); Weekly Report Mutation Recovery 11/11 (run 50628923994); Weekly Report Contract 21/21 (run 50628923914). API Dispatcher Contract 46/46 (run 50622653847) at the identical source/test checkpoint.
- Current documentation head: `63fac4a4b049610558da10e234368e070467df1a`; PR #109 Draft/open/unmerged; branch 2,635 ahead / 0 behind main. These documentation-only commits do not alter the tested source/test blobs.
- Remaining WP-SI07 exit work: complete UI form-to-canonical-header crosswalk for all registry/forms; check selected mutation nested response consumers (presentation, digest, snapshot, restore and user lifecycle); reconcile full exact-head test set and residual risks. F02/F03 remain WP-FIN01 dependencies.
- WP-SI07 remains **IN PROGRESS**. WP-SI08 remains **DEFERRED / NOT STARTED**. No merge, deployment, live Sheets/Drive mutation, destructive test, real trigger/email execution or paid service.


## WP-SI07 continuation — B9 mutation-response hardening and verification (2026-12-20)

- Closed a remaining F05 response-confirmation gap discovered during B8 review: snapshot capture and escalation upsert returned refreshed collections without an explicit mutation identity.
- Added backward-compatible server mutation metadata to snapshot capture (CAPTURED / ALREADY_CAPTURED, Snapshot_ID, exact Request_Key and Project/Portfolio scope) and escalation upsert (CREATED / UPDATED, Escalation_ID, scope and linked-project set).
- Updated the frontend to require the matching metadata and matching refreshed record before clearing snapshot request state or presenting escalation save/resolve as confirmed.
- Added focused tests for valid/invalid IDs, scope, status, linked-project sets and same-key snapshot replay.
- API Dispatcher Contract Regression passed **51/51** (push run 50630124483); Progress Log Lifecycle passed **8/8** (push run 50630124491 and PR run 50630129079); Weekly Report Contract passed **21/21** (run 50630129035); Weekly Report Mutation Recovery passed **11/11** (run 50630129050).
- Current source/test files Code.gs, index.html, tests/pmo_snapshot_idempotency.test.js and tests/wp_si07_frontend_api_alignment.test.js are byte-identical to tested head `fd28927658728e2475eb066c72e0e0ae59c51fba`; later commit `c91897c4b5bbed50301872ea174d19bd4e782170` is documentation-only.
- PR #109 remains Draft/open/unmerged; branch 2,647 ahead / 0 behind main. No merge, deployment, live Sheets/Drive operation, email/trigger execution or paid service.
- WP-SI07 remains **IN PROGRESS**. Remaining exit work: finish field-to-schema crosswalks for residual domains, verify remaining mutation response consumers, and prepare final exit/residual-risk recommendation. F02/F03 remain WP-FIN01 dependencies; WP-SI08 remains deferred.


## WP-SI07 continuation — B10 final mutation response sweep (2026-12-20)

- Completed the remaining active UI mutation response review. Team Workload save now verifies both Assignment_ID and Assigned_Project_ID; Procurement/Financial deletes and Weekly Report delete/void now require typed identity, entity/status and Project confirmation; Administrator password reset now returns and verifies the exact User_ID.
- B9 snapshot/escalation identity metadata and UI checks remain in place.
- Source/mock CI: API Dispatcher Contract **53/53** (run 50630764325); WP-SI01 Consolidated **294/294** (run 50630783611); Progress Log Lifecycle **8/8** (push 50630783562 and PR 50630787465); Weekly Report Mutation Recovery **11/11** (50630787477); Weekly Report Contract **21/21** (50630787481). All passed.
- Tested application source at fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f matches the Code.gs/index.html source blobs at 1bf9cdb7fc412a9c29a51721853cb4e4f097c30f; frontend API alignment tests match the tested checkpoint 15d8efbd63f869459ffb28efb2757d0b552a5923. The current later commits are documentation-only.
- Latest documented PR #109 state remains Draft/open/unmerged; main untouched; latest known compare before this documentation update: 2,664 ahead / 0 behind.
- Remaining WP-SI07 work: complete residual form-to-schema crosswalks for digest/trigger and presentation, review any remaining mutation/read response consumers, and prepare formal exit recommendation. F02/F03 remain WP-FIN01 dependencies.
- WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**. No merge, deployment, live Sheets/Drive action, real email/trigger execution, or paid service.


## WP-SI07 continuation — contract matrix tranches B2–B11 (2026-12-20)

- Consolidated all API contract work into the single authoritative `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md`; no duplicate matrix remains.
- Completed source-level crosswalks for Project Controls (7/7 registries), Project Register, Module/Activity/Task, Progress Logs, Weekly Reports, Team Workload, Procurement, Financial Monitoring, PMO digest, snapshots, escalations, database transfer, Client Presentation and active user-admin mutations.
- Closed the remaining F05 identity confirmation gaps with additive typed responses for snapshots/escalations, finance/procurement deletion, weekly report delete/void and password reset; Workload save now verifies Project scope. UI confirms exact record identity and status before success/refresh.
- API Dispatcher Contract **53/53** (run 50630764325); WP-SI01 Consolidated **294/294** (run 50630783611); Progress Log Lifecycle **8/8** (runs 50630783562 and 50630787465); Weekly Report Mutation Recovery **11/11** (run 50630787477); Weekly Report Contract **21/21** (run 50630787481). All passed.
- All six .gs files, index.html and focused SI07 snapshot/frontend/user-admin tests are byte-identical to tested source/test checkpoint `fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f`. Later commits are documentation-only.
- Latest documentation head: `de06f030352db813972966f3566af06c2e82a5dd`; PR #109 Draft/open/unmerged; branch 2,673 ahead / 0 behind main. Main untouched.
- Remaining exit work: complete the final form-to-canonical-header crosswalk for residual modules and review the remaining read/mutation response consumers; reconcile all residual risks and prepare formal WP-SI07 exit recommendation. F02/F03 remain WP-FIN01 dependencies.
- WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**. No merge, deployment, live spreadsheet/Drive operation, email or trigger execution, or paid service.


## Latest handoff — WP-SI07 B12 digest trigger and Client Presentation boundary review (2026-12-20)

- Correct package mapping: WP-SI07 is the active Frontend–API–Process Flow Alignment work package. WP-SI08 is the original WP-SI07 scope, deferred unchanged. Historical “WP-SI07 paused in its original scope” language refers only to that transferred scope.
- Current source-only review completed B11 digest-trigger and Client Presentation request/response crosswalk, then identified F14–F16: stale digest-trigger status/cleanup visibility; blank trigger hour becoming 00:00 instead of 08:00; and Client Presentation silently truncating WBS selections above 200.
- Findings are recorded in `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`, `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` and `WP-SI07_FINDING_DISPOSITION_REGISTER.md`. F14–F16 await owner disposition; no source/test/schema/live operation changed.
- Latest B10 source/mock evidence is recorded in the matrix. Verify the remaining B10 Weekly Report Mutation Recovery run is terminal before citing the full set as green.
- Next: complete exact response and nested-response schemas for all 71 private dashboard APIs; reconcile all field references against schema-v7 ordered headers and import/restore aliases; obtain owner dispositions for F14–F16; implement only approved bounded corrections and add focused regressions; then prepare the WP-SI07 exit gate.
- WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED. Same branch and zero-cost controls remain. PR #109 stays Draft/open/unmerged; `main` untouched. Operational acceptance remains reserved for the final user-led stage.


## WP-SI07 continuation — B13 API inventory and frontend failure-callback sweep (2026-12-20)

- Re-scanned the active `index.html`, backend definitions and `PMS_API_ALLOWLIST_`: 75 direct private API call expressions across 71 distinct methods; all 71 have server definitions and are allowlisted. The three additional allowlist entries are the two owner-approved dormant compatibility endpoints and the separate Google credential login route.
- Added a top-level response-key index for additional read/report/database endpoints to the authoritative API matrix. The complete per-method nested response-property and mutation identity/lifecycle crosswalk remains open; no universal JSON failure envelope is assumed because server exceptions use Apps Script failure callbacks.
- Audited frontend API callsite failure handling. One gap was found: `refreshUsersList()` calls `apiGetBootstrapData()` with a success handler only after user-status changes. If the refresh fails, the stale list has no visible refresh-failure state. Recorded as SI07-F17; awaits owner disposition.
- F14–F17 are source-level findings awaiting owner disposition. No application source, tests, schema, permissions, live data, trigger, email, deployment or merge changed.
- Next: continue the per-method nested response crosswalk and schema-v7 field reconciliation; obtain owner dispositions for F14–F17; implement only approved bounded corrections with focused regressions; prepare WP-SI07 exit recommendation after exact-head evidence review.
- WP-SI07 remains ACTIVE / IN PROGRESS. WP-SI08 remains DEFERRED / NOT STARTED with its original scope unchanged.


## WP-SI07 continuation — B14 mutation-response confirmation sweep (2026-12-20)

- Compared the remaining active mutation callbacks with their exact server response contracts. Added F18–F21: Gantt quick-update accepts malformed success responses; WBS archive/delete and Progress Log/baseline confirmations omit or skip Project-scope verification; digest reconciliation does not confirm the requested key/status/dispatch identity; schema migration and Start Fresh UI handlers do not strictly validate typed success payloads.
- Findings are documented in the WP-SI07 audit, response matrix and finding register. F14–F21 are source-level findings awaiting owner disposition; no application source, tests, schema, permissions, live database, trigger, email, deployment or merge changed.
- Current dashboard API inventory remains 75 direct private API call expressions / 71 distinct private methods; all 71 are defined and allowlisted. One missing API failure callback is separately recorded as F17.
- Remaining work: complete all 71 method nested-response properties and schema-v7 field reconciliation; obtain owner dispositions for F14–F21; implement only approved bounded corrections with focused regressions; then prepare the WP-SI07 source-level exit recommendation.
- WP-SI07 remains ACTIVE / IN PROGRESS. WP-SI08 remains DEFERRED / NOT STARTED with the original WP-SI07 scope unchanged. Zero-cost, same-branch and no-merge/deployment/live-operation controls remain.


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

**Next session:** confirm the exact-head CI result for F33, then continue the remaining nested API response/schema-field and conditional-flow crosswalk. Preserve F27/F28 and financial/currency/EVM policy items as unresolved owner/live-validation limitations. Keep the existing branch and zero-cost/no-deployment/no-merge boundaries.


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


## SI07-F34 implementation handoff — 2026-12-20

Approved SI07-F34 is implemented and exact-head source/mock CI verified at `5a78fddbed626f9369bcfb2580ae61708782028f`. Focused Project Controls registry mutation suite: **9/9 passed**. Exact-head associated workflows: **7/7 successful** (Project Controls Recovery push/PR; Progress Log Lifecycle push/PR; Weekly Report Mutation Recovery; Weekly Report Contract; WP-SI02 Source Integrity). See the B27 / SI07-F34 verification entry in `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` for the detailed stage contract and run IDs.

Continue WP-SI07; do not declare package closure. Remaining priority is nested API response/schema-field and conditional success/failure reconciliation, followed by the source-level exit review and owner-led live validation checklist. F27/F28 and financial/currency/EVM questions remain disclosed unresolved limitations. Keep same branch, Draft PR, zero-cost policy, no merge/deployment, and defer browser/Apps Script/live Sheets acceptance until after WP-SI07.


## Current continuation checkpoint — SI07-F35 (2026-12-21)

- Current branch: `pms-modernization/workspace-actions-and-compact-forms`; PR #109 remains Draft/open/unmerged.
- SI07-F34 remains implemented and exact-head source-regression verified (9/9 focused tests; 7/7 associated workflows at its tested commit).
- SI07-F35 static inventory: 80 frontend API invocation expressions; 72 distinct names including `apiDispatch`; 71 private APIs. All 71 are defined across six root `.gs` files and allowlisted. Three additional allowlist entries are not direct dashboard callsites: database import, Google credential login, and WBS depth save.
- PMO digest ledger read/reconciliation nested response fields align with frontend consumption; existing focused tests cover the response gates/state machine/authorization. No application change was justified in this slice.
- Continue the all-family nested response/schema-field and conditional success/failure/transport crosswalk. Prioritize read payload nested collections, null/unavailable states, scope/identity confirmations and permission-filtered data.
- WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 were removed from the roadmap and must not be recreated. Retain F27/F28 and financial/currency/EVM policy matters as unresolved owner/live-validation decisions.
- Do not merge/deploy or perform live Apps Script/browser/Sheets/Drive testing. The user will conduct live validation after WP-SI07 source closure.


## New pending finding — SI07-F36 (2026-12-21)

Cross-Module Work's Activity source reads the canonical Activity sheet but omits `Baseline_Start_Date` / `Baseline_Finish_Date` and `Actual_Finish_Date` from its date fallback lists. Baseline-only Activity rows can lose their date window and avoid overdue/due-soon classification. The bounded recommendation is to add canonical baseline dates and actual finish as fallback candidates and add a focused regression. Owner disposition is pending; no source change has been made. See audit F36 / matrix B29.

Continue WP-SI07 only; WP-SI08 and WP-FIN01 remain retired from the roadmap. Keep same branch, zero-cost, no merge/deploy, and defer live validation until WP-SI07 source closure.


## SI07-F36 completion — 2026-12-21

F36 is CLOSED at source level. Activity date mapping in `apiGetCrossModuleWorkData` prioritizes canonical `Baseline_Start_Date` / `Baseline_Finish_Date`, retains legacy aliases, and uses `Actual_Finish_Date` last. Two deterministic tests cover baseline-only windows, overdue/due-soon classification, actual-finish fallback and candidate order. Final focused API Dispatcher suite: 69/69 pass, 0 fail (run 50648060991). Latest exact source head `582b35710695dee46e73d3e8b5beea6ed3943605`: 15/15 push and 4/4 PR workflows success. A first test-only fixture regex issue was corrected before final verification.

Next: continue remaining WP-SI07 API-family nested response/schema-field and conditional success/failure/transport reconciliation. Do not treat F36 as WP-SI07 closure. Same branch and PR #109; no merge/deploy/live runtime/browser/Sheets/Drive testing. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## SI07-F37 checkpoint — 2026-12-21

- Owner approved the bounded correction for Project Overview unavailable progress.
- Backend preserves `Earned_Weight: null` when effective Module progress is unavailable.
- Frontend narrative uses the shared formatter for Current WBS Actual and Earned / Assigned Weight: unavailable displays N/A; legitimate zero remains 0.0%.
- Added two focused regressions in `tests/wp_si07_frontend_api_alignment.test.js`.
- Source/test head: `8ae38ea06a5f27d81825a51f2a26b3148650034c`.
- Exact-head push runs 50648844360 and 50648844423 were queued at last inspection; verification remains pending. Do not mark F37 closed until they complete successfully.
- Continue WP-SI07 after verifying CI and inspecting remaining multi-collection/nullability/permission/conditional-flow contracts. Same branch and Draft PR #109; no merge/deploy/live validation. WP-SI08 and WP-FIN01 remain retired; preserve F27/F28 and financial/currency/EVM policy limitations.


## SI07-F37 completion — 2026-12-21

F37 is CLOSED at source level. Project Overview weekly-narrative API output now preserves null Earned_Weight whenever effective Module progress is unavailable. The frontend formats Current WBS Actual and Earned / Assigned Weight with the shared formatter: unavailable values show N/A; valid zero remains 0.0%. Two focused regressions were added. Exact tested source/test head `3707e2951e15d2d8a3c0291f7329351e7c46df4b`: API Dispatcher Contract 71/71 pass (50649207295), Progress Log Lifecycle Governance 22/22 pass (50649207296), and 4/4 PR workflows successful (50649211052, 50649211022, 50649210978, 50649210963). A test-only regex syntax issue in an earlier attempt was corrected before final success.

Next: continue remaining WP-SI07 API-family nested response/schema-field, nullable-state, permission-filtering and conditional success/failure/transport crosswalk. F37 closure does not close WP-SI07. Same branch and Draft PR #109; no merge/deploy/live runtime/browser/Sheets/Drive testing. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## New pending finding — SI07-F38 (2026-12-21)

Portfolio KPI mismatch: `apiGetPortfolioData` counts unavailable visible Projects in `progressUnavailableCount` but omits `kpis.progressUnavailableProjects`. The frontend includes a Progress Unavailable card bound to that property and passes the API KPI object directly to the renderer, so the card currently displays a dash. Proposed bounded correction: expose the existing scoped count in the KPI object and add response/UI contract regressions. No schema, calculation, permission or feature change. Owner approval pending; no source change made.


## SI07-F38 completion — 2026-12-21

F38 is CLOSED at source level. The Portfolio API now exposes `kpis.progressUnavailableProjects` from the existing unavailable-project counter, preserving the existing access- and user-filtered Project scope. The frontend KPI already consumed this property; no UI change was required. Two focused regressions were added. Exact tested source/test head `68747c3d480f8b2554f04a4b949334e2c9f2afb6`: API Dispatcher Contract 73/73 pass (50649509177), Progress Log Lifecycle Governance 22/22 pass (50649509184), and 4/4 PR workflows successful (50649514619, 50649514624, 50649514603, 50649514615). F38 closure is source-level only.

Next: continue WP-SI07 remaining API-family nested response/schema-field, nullable-state, permission-filtering, and conditional success/failure/transport crosswalk. Same branch and Draft PR #109; no merge/deploy/live runtime/browser/Sheets/Drive testing. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## New pending finding — SI07-F39 (2026-12-21)

Gantt and WBS/Schedule disagree on archived Task filtering. `isTruthySheetFlag_` recognizes TRUE/YES/1; WBS/Schedule uses it to exclude Tasks, but Gantt checks only the literal TRUE string and can include YES/1 archived Tasks. Proposed bounded correction: use the shared truthy helper for the Gantt Task filter and add value-matrix regressions. No schema, hierarchy, dependency, permission or feature change. Owner approval pending; no source change made.


## SI07-F39 completion — 2026-12-21

F39 is CLOSED at source level. Gantt and WBS/Schedule now use the shared archive flag helper for Module, Activity, and Task filtering; TRUE/YES/1 and boolean true are consistently treated as archived, while false/blank remain active. Two regressions added. Exact tested head `2da562266fc5f3a3ce3ea13b445a958eac68b207`: API Dispatcher Contract 75/75 (50650853696), Progress Log Lifecycle Governance 22/22 (50650853705), and PR workflows 4/4 successful (50650857442, 50650857468, 50650857451, 50650857462). Source-level closure only.

Next: continue WP-SI07 remaining API-family nested response/schema-field, nullable-state, permission-filtering, and conditional success/failure/transport crosswalk. Same branch and Draft PR #109; no merge/deploy/live runtime/browser/Sheets/Drive testing. WP-SI08 and WP-FIN01 remain retired. Preserve F27/F28 and financial/currency/EVM policy limitations.


## SI07-F40–F43 completion — 2026-12-21

Four additional archive-consistency findings have been corrected and verified:
- F40: remaining Progress/Weekly Reports, Team Workload, Controls Registry, and Procurement/Financial read APIs use the shared helper (8 checks).
- F41: Portfolio default project archive filtering uses the shared helper, preserving existing access and role restrictions.
- F42: all ten database import-preflight hierarchy archive checks use the shared helper.
- F43: Project Controls WBS reference validation, WBS progress projection, parent-chain validation, and progress summary use the shared helper.

Verified suites: F40 API 76/76, Progress Log 22/22, PR workflows 4/4; F41 API 77/77, Progress Log 22/22, PR workflows 4/4; F42 preflight 24/24, WP-SI02 182/182, WP-SI01 307/307, Progress Log 22/22, PR workflows 4/4; F43 API 79/79, Progress Measurement 12/12, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, preflight 24/24, and associated PR workflows successful. F40–F43 source-level closure only.

Continue WP-SI07 API/frontend contract crosswalk. PR #109 remains Draft/open/unmerged. No merge, deployment, Apps Script runtime, browser acceptance, or live Sheets/Drive testing. WP-SI08 and WP-FIN01 remain retired. Keep F27/F28 and financial/currency/EVM policy limitations visible.


## SI07-F44 completion — 2026-12-21

F44 is CLOSED at source level. Added frontend `isArchivedFlag_` and aligned all five remaining `index.html` archive checks with server TRUE/YES/1 semantics. Added a focused regression. Exact tested head `c2ee41388a23b565d9c0a2128a25ccef8232d84e`: API 80/80, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, Progress Reporting Security 7/7; 12/12 triggered push workflows succeeded. F39–F44 archive-flag consistency work is source-level complete.

Continue WP-SI07 remaining API/frontend response-field, nullable-state, permission, and process-flow crosswalk. PR #109 remains Draft/open/unmerged. No merge/deploy/live Apps Script/browser/Sheets/Drive validation.


## SI07 B39 completion — 2026-12-21

B39 source-reconciled `apiGetProjectWbsAndSchedule` and `apiGetGanttAndBaselines` against their active loaders, renderers, dependency/integrity panels, and edit capability gates. Consumed response fields align. Compatibility/summary fields not directly used by the current UI were retained; no API breaking change or application source/schema change.

Two focused regressions added. Exact tested head `93a2acb603a4e48d5d989505a32935681b0e6c6a`: API 82/82, Progress Log 22/22, and PR workflows 4/4 successful (21/21, 11/11, 9/9, 22/22). B39 source-level closure only.

Next: continue nested response and process-flow crosswalk for remaining API families, then complete ordered schema-v7 mapping and WP-SI07 source exit review. PR #109 remains Draft/open/unmerged; no merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07-F45 / F46 completion — 2026-12-21

F45 and F46 are CLOSED at source level. Project Overview and Gantt now preserve unavailable progress/earned-weight values as null and render N/A rather than converting them to zero. Numeric zero remains distinct. Exact tested head `87da27638c94816f2ce9a047bd2b752b9929f128`: API 84/84, Project Progress Integrity 37/37, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182; all 12/12 exact-head push workflows succeeded. Four associated PR workflows also succeeded on the preceding test commit. No backend calculation/schema/permission changes.

Continue remaining nested API response/mutation contracts and ordered schema-v7 mapping. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07-F47 completion — 2026-12-21

F47 is CLOSED at source level. Progress Log Task selection no longer prefills unavailable current progress as zero; it clears the field for unavailable/Quantity-based values, preserves genuine zero, clears stale values on Task change, and warns the user not to assume 0%. Exact tested head `55c38b69272ba57c33e656d541b03ebdd54af664`: API 85/85, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182, Project Progress Integrity 37/37, Database Import Preflight 24/24; all 12/12 exact-head push workflows succeeded. Four associated PR workflows passed on the preceding test commit.

F45–F47 source-level completion; continue remaining API nested response/mutation contracts and ordered schema-v7 mapping. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07-F48 completion — 2026-12-21

F48 is CLOSED at source level. Portfolio now returns only the 13 KPI fields consumed by the current dashboard. Removed six unused KPI values and unused `moduleVisibility`, along with Permits/Approvals/Team_Workload/Procurement/Financial reads and the associated Phase 10 lock. Composite permission requirements now match the five source modules actually consumed. Dedicated Procurement/Financial modules and Executive Dashboard remain unchanged. Exact tested head `77249c73eb80d58164b139c476eae8629b2e0008`: API 86/86, Composite Permission 16/16, Database Schema 48/48, WP-SI01 306/306, Progress Log 22/22; 7/7 exact-head workflows and 4/4 PR workflows successful.

Continue remaining API response/mutation contract crosswalk and ordered schema-v7 mapping. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07 B40 completion — 2026-12-21

B40 reconciled `apiGetProjectOverviewData` with the Project Overview renderer, weighted chart, weekly narrative panel, and client report output. Nested fields and record arrays consumed by the UI are present. Milestones are summarized through `milestoneSummary`; no separate milestone array is expected. No application source change. Exact tested head `9558bbd737ae8d017372fbeab14edd5933da7dde`: API 87/87, Progress Log 22/22, PR workflows 4/4 successful. Source-level closure only.

Continue remaining API response/mutation contract crosswalk. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07-F49 completion checkpoint — 2026-12-21

F49 implementation is complete but not yet CI-verified. The Progress API returns `allActivities` alongside filtered `activities`; the frontend loader now stores the full active-Task list for the existing Progress Log edit handler, and the default state initializes it. New-log selection remains filtered. F49 is now closed at source level; exact-head regression/workflow results are recorded below.


## SI07-F49 — CLOSED at source level (2026-12-21)

Exact-head verification completed. `apiGetProgressAndWeeklyReports` retains both arrays with distinct purposes: filtered `activities` for new Progress Log choices and `allActivities` for existing log edit resolution. `openProgressAndWeeklyReportsModule` now stores both in `APP_STATE.phase8State`, and the default state initializes `allActivities: []`. `editDailyLog` resolves an existing log's Task from the all-active-Task cache. This fixes the missing loader assignment without changing new-log eligibility or backend progress rules.

Exact tested source/test head `e1f56c723da5d69ef86d5f55ba710d05ddc016f8`: API Dispatcher Contract 88/88 (50655385379), Progress Log Lifecycle Governance 22/22 (50655385497); associated PR workflows 4/4 successful — Progress Log Lifecycle 22/22 (50655348969), Weekly Report Contract 21/21 (50655348948), Weekly Report Mutation Recovery 11/11 (50655348991), Project Controls Registry Mutation Recovery 9/9 (50655348932). F49 closed at source level only.


## SI07 B41 completion — 2026-12-21

B41 reconciled Team Workload API response fields against the active loader and renderer. Current-project assignments, accessible-project resource rollup, nested assignment fields, Module/Activity dropdown references, and permission flags align. No application source change. Exact tested head `f28950d8c5938433a4221f50bee24c519c5bbf25`: API 89/89, Progress Log 22/22, Weekly Report Mutation Recovery 11/11 successful. Source-level closure only.

Continue remaining API family response/mutation crosswalk. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## SI07-F50 completion — 2026-12-21

F50 is CLOSED at source level. Project Controls Registry API records now omit internal `_rowIndex`, which the frontend does not consume. Stable record-ID behavior is unchanged. Exact tested head `c78e6e84e1a3446d8eb764a5f7331e891487f25f`: API 90/90, Database Schema 48/48, WP-SI02 181/181, WBS Consumer 141/141, WP-SI01 306/306, Progress Measurement 12/12, Project Controls Registry Recovery 9/9, Import Preflight 24/24; all 15/15 push workflows succeeded.

Continue remaining API data projection and mutation response crosswalk. PR #109 remains Draft/open/unmerged. No merge/deploy/live runtime/browser/Sheets/Drive validation.


## WP-SI07-F71 completion — 2026-12-21

Cross-Module Work now validates its complete read envelope, Project/lookahead identity, item field types and risk states, and summary count consistency. Request sequencing protects overlapping loads; Project/lookahead changes and malformed responses cannot populate stale data. Exact tested head `d00878e77703a912e4e2fce2089c8577c175ed45`: API Dispatcher 122/122, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining read/report and mutation contract crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live runtime/browser/Sheets/Drive validation.


## WP-SI07-F72 completion — 2026-12-21

Project Module Report export now rejects malformed, mismatched or incomplete report envelopes before printing. Project Progress report progress values preserve unavailable state and valid numeric zero; other report modules require `currentProgress: null`. Exact tested head `7a1553513d88ed1a96b6b2cdf619b013f666212a`: API Dispatcher 124/124, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining read/report and mutation lifecycle crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F73 completion — 2026-12-21

Client Presentation scope options are now bound to the requested Project in the API envelope and validated before caching. The UI rejects malformed WBS/deck options, progress inconsistencies, and late/superseded callbacks. The initial test-only sandbox assertion was corrected; no further application change was needed. Exact tested head `3fa0f6973aca82141e9fcecfecef2a2c1b1e475e`: API Dispatcher 126/126, 0 failures/skips; all six associated corrected push/PR workflows succeeded. Continue remaining read/report and mutation lifecycle crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge/deployment/live operational validation.


## WP-SI07-F74 completion — 2026-12-21

Cutover Readiness now validates the complete System Readiness response and the tab-check summary before rendering; stale overlapping or changed-Project callbacks are ignored. Exact tested head `c802ade4a0633c93f04a5610e0a314f648c84690`: API Dispatcher 128/128, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining read/report and mutation lifecycle crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F75 completion — 2026-12-21

Project Controls Registry now rejects malformed, wrong-module or wrong-Project responses before setting registry state. Overlapping module loads and stale Project callbacks cannot overwrite the active registry view. Exact tested head `b04ecf93c1aa693e616fd397167359ca96a316e1`: API Dispatcher 130/130, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining read/report and mutation lifecycle crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F76 completion — 2026-12-21

Procurement/Financial read responses are validated before module state is replaced; malformed summaries, schema diagnostics or permission flags no longer become silent defaults. Request sequencing protects the current Project view. Exact tested head `ac239952c7aff16360f0a4f518d3600d1a5bf5b9`: API Dispatcher 132/132, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining API response/mutation contracts, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F77 completion — 2026-12-21

Progress and Weekly Reports now require the full typed Project-bound envelope before replacing module state. Progress unavailability remains explicit null, weekly visibility must align with the permission flag, and Task/edit projections must be internally consistent. Stale Project/overlapping callbacks are ignored. Exact tested head `31afb817de4beb558370c10e192433f7abe82569`: API Dispatcher 134/134, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining API/report and mutation lifecycle crosswalk, exact schema-v7 mapping and source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F78 completion — 2026-12-21

Team Workload now validates the complete Project-bound assignment/rollup response before rendering. The rollup is checked against employee assignment detail for active assignment count, unique active Projects, incremental one-decimal allocation total and over-allocation status. Project changes and superseded callbacks cannot replace current state. Exact tested head `ab07951b455b326e949cd0f9f2870bb878ef1fa5`: API Dispatcher 136/136, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining source contracts and final WP-SI07 exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F79 completion — 2026-12-21

Digest Trigger Status is now explicitly bound to the active Project/portfolio context and validated before rendering. Non-admin recipient redaction is enforced at the UI contract boundary; trigger counts, schedule fields and dispatch history are type-checked. Stale/overlapping responses are ignored. Exact tested head `928890dc9cb13cc80f2b0a6b3dfd88237f0a838b`: API Dispatcher 138/138, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining digest/mutation outcomes, exact schema-v7 mapping and WP-SI07 source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F80 completion — 2026-12-21

Unified PMO Digest preview is now explicitly bound to active Project context and the normalized request options. The UI validates non-empty digest text, count fields and high-alert consistency before rendering; stale callbacks cannot replace a newer or different-Project preview. Exact tested head `9f590ea7501f048d20625a38e8229d3d0daa3bcb`: API Dispatcher 140/140, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining dispatch/ledger mutation contracts, exact schema-v7 mapping and WP-SI07 source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F81 completion — 2026-12-21

PMO Digest Dispatch Ledger reads now include the active Project context and are validated for initialization state, bounded record count, unique request/dispatch IDs, allowed statuses, metadata and recipient-fingerprint redaction. Overlapping and stale Project callbacks are ignored. Exact tested head `99713ed8067d8a12eddccd8f6d8d59e55c5dc50b`: API Dispatcher 143/143, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining digest mutation outcomes and final source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F82 completion — 2026-12-21

Digest Trigger configuration saves now validate the returned config and trigger status against the submitted payload and selected Project. Mismatched/uncertain outcomes no longer render as confirmed saves; the user is directed to reload and reconcile trigger status before retrying. Exact tested head `8c37e8736a3e60fa0b1d589d33dbeef337d1bbb1`: API Dispatcher 145/145, 0 failures/skips; all six associated push/PR workflows succeeded. Continue remaining mutation outcome contracts and final source exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F83 completion — 2026-12-21

Manual digest dispatch responses are now bound to the exact browser request key and Project/portfolio scope. The UI validates the dispatch ID, recipient count, duplicate marker and status/reconciliation semantics before clearing the session key; PENDING/UNKNOWN outcomes keep the key locked. Existing idempotency/ledger behavior is unchanged. Exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`: API Dispatcher 148/148, 0 failures/skips; all seven associated push/PR/source-integrity workflows succeeded. Continue remaining mutation response contracts and final WP-SI07 exit review. PR #109 remains Draft/open/unmerged; no merge, deployment or live operational validation.


## WP-SI07-F101 — Project Controls Registry recovery regression alignment (2026-12-21)

A PR-triggered Project Controls Registry Mutation Recovery run on the F100 test head exposed one stale test assertion: it expected the former registry-state alias `st.key`, while the current save handler correctly captures and uses `requestedRegistryKey` together with the initiating Project ID. The application implementation already protected the initiating Project/registry context and suppressed refresh after a workspace switch. Corrected the regression to assert the current captured-context contract, including the no-refresh-on-changed-context branch. No application behavior, backend API, permission, schema, or data changed.

Exact regression/test head: `97e51041d502ba776dd79dd8bb1c794f882e8b0c`. Exact-head CI: **7/7 workflows succeeded** — push WP-SI02 Source Integrity (50730529986), Project Controls Registry Mutation Recovery (50730530003; **9/9 passed**), Progress Log Lifecycle (50730530025; **22/22 passed**); pull_request Project Controls Registry Mutation Recovery (50730534590; **9/9 passed**), Weekly Report Contract (50730534595; **21/21 passed**), Weekly Report Mutation Recovery (50730534606; **11/11 passed**), Progress Log Lifecycle (50730534628; **22/22 passed**). WP-SI02 Source Integrity log reports **181/181 passed**. F101 is closed at source/test level only; live operational acceptance remains excluded.

Continue the remaining source-level mutation callback inventory, exact API-to-schema-v7 field crosswalk, conditional failure/uncertain-outcome review, and consolidated WP-SI07 source-level exit assessment. Keep PR #109 Draft/open/unmerged and the existing single branch. Schema v7 remains frozen (30 tabs / 462 ordered headers); no merge, deployment, paid services, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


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


## Current live-test defect — LIVE-UI-001 (2026-12-23)

The owner reported that editing a username/password account in Users & Permissions forces an email address and blocks saving. Source inspection confirmed a static `required` attribute in the edit modal, while the backend already permits blank email for a non-Administrator with an active password credential.

A focused UI correction is now committed:
- Source: `4fe0ca0da6ae4c1a57cd3c5832e93a5df04bb77b`
- Test: `207db35a04639e11d798d822a6157702c9875522`
- The form derives email requirement from `Has_Password_Login` and selected role. Password-login non-Administrators may retain blank email; Google-authenticated and Administrator accounts still require email. Role changes recalculate the rule.
- Regression test added to `tests/wp_si07_frontend_api_alignment.test.js`.

**Next:** Check exact-head CI for commit `207db35a04639e11d798d822a6157702c9875522`. If green, have the owner synchronize that exact source to the isolated test Apps Script project and retest the password-login edit flow, including Save and both close controls. Confirm that Google-authenticated and Administrator validation remains required. If the modal still cannot close, capture the exact browser behavior separately; the existing close controls are type=button and are not subject to native required-field submission validation.

No deployment, merge, live database write, credential mutation or production operation was performed. PR #109 remains draft/open/unmerged.


## 2026-12-23 — WBS deletion-blocked notification presentation and blocker-count discrepancy

- Owner-provided expected UX: a concise SYSTEM NOTIFICATION stating that permanent deletion was blocked, confirming no deletion occurred, listing every dependent Activity, Task and Progress Log with identifiers/descriptions/status where available, and recommending Archive.
- Reproduced the source-level frontend defect: the failure handler searched for a double-escaped newline marker while the backend formatter emits the marker followed by an actual newline. The structured diagnostic therefore fell through to the generic uncertain-outcome message and exposed the internal error code.
- Corrected SOURCE_CODE/index.html to recognize the marker independently of newline encoding, normalize escaped/actual line breaks, and present the diagnostic under a user-facing SYSTEM NOTIFICATION heading. The raw marker is not shown to the user.
- Added a regression assertion in tests/wbs_leaf_regression.test.js for marker recognition and notification presentation.
- IMPORTANT unresolved data-integrity finding: the owner's live example reports only one Progress Log blocker (LOG-0020), whereas the expected hierarchy contains four blockers (Activity ACT-021, Task TSK-045, Progress Logs LOG-018 and LOG-019). The UI correction does not explain or resolve this backend collector/runtime data mismatch. Do not mark the diagnostic work complete until the source-level collector is checked against the canonical Module → Activity → Task parent fields and Progress Log references, regression fixtures cover all four blockers, and the isolated live retest returns the complete list.
- No delete guard was weakened; no records were deleted, archived, or modified. No live Google Sheets inspection, deployment, merge, or production operation was performed. PR #109 remains Draft/open/unmerged on the existing development branch.
- Exact commits: frontend e8857a4c350ff4ac5e89495cd774432545a3a4d2; regression test 4ce04d3cf5eaf5b4fa690f708b63eec64331dcb2. Exact-head CI is pending; do not claim the test passed until CI reports it.


## 2026-12-23 — WBS deletion blocker relationship normalization

Continued the deletion-blocked notification work. `buildWbsDeleteBlockers_` previously used exact, untrimmed string comparisons for project ownership and hierarchy/log references. It now normalizes these comparison keys before resolving Module → Activity → Task and linked Progress Log records. The deletion guard and diagnostic-only behavior are unchanged.

A regression fixture now checks Activity ACT-021, Task TSK-045, Progress Logs LOG-018 and LOG-019, an additional Module-linked log, whitespace-padded keys, and exclusion of unrelated cross-project rows. Source commit `bb17d91f6166d66d9e0c6091890b436827d4d5c7`; test commit `a3a4cd8c04cf645b7e94494513532785355eae7a`. Exact-head CI: **4/4 associated workflows succeeded** — WP-SI01 Consolidated Source Regression, WBS Leaf Regression, WBS Consumer Parity Regression, and Progress Log Lifecycle Governance Regression. Source/mock verification is complete; the actual isolated workbook retest remains pending.

The reported live omission is not conclusively explained without inspecting the isolated workbook's actual row values and headers. Do not assert that whitespace was the live root cause. After CI passes, retest against the isolated test database and record the exact relationship values if any blocker is still omitted. No deployment, merge, or live database operation was performed.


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


## 2026-12-23 — WBS deletion diagnostic status/reviewer correction

The focused source correction is committed on the existing branch. `buildWbsDeleteBlockers_()` now describes each linked Progress Log using `Approval_Status` first and legacy `Status` as fallback, and adds `Approved_By` where present. Module, Activity and Task blocker descriptions share the same helper. The delete guard and every lifecycle rule are unchanged; Rejected logs remain retained blockers.

Regression fixture covers Rejected and Approved outcomes (including conflicting legacy Status values), legacy Status-only Submitted, Approval_Status-only Submitted, reviewer rendering and cross-project exclusion. Source commit `b20091b6ee4351fb1550601a70aa34efd8ce0dd9`; test/exact head `f7cd85f00bca661941ad2140cff59ae2b6978bc0`. Exact-head workflows were queued when checked (WBS Leaf, WBS Consumer Parity, Progress Log Lifecycle Governance); recheck before claiming CI success.

No schema, live records, API contract, unrelated source, deployment or merge was changed. PR #109 remains Draft/open/unmerged. Live workbook/browser retest remains pending.


### Exact-head CI result — 2026-12-23

The new focused Module deletion diagnostic test passed (WBS Leaf test 14), and Progress Log Lifecycle Governance passed. Three broader workflows failed on the existing notification-heading assertion at `tests/wbs_leaf_regression.test.js:2672`, which expects `alert(diagnosticText.trim())` but does not match the current `SOURCE_CODE/index.html`. The new status/reviewer test did not fail. Overall CI is not green. This unrelated assertion was left untouched to preserve the agreed scope; reconcile it separately before treating the broader suite as green. No unrelated frontend/source edit, merge, deployment or live DB operation was performed.


## 2026-12-23 — Milestone save error inspection

The Milestone save alert is explained by a source-level client contract mismatch. The backend registry config correctly declares `Milestone_ID`; the registry loader stores this as `APP_STATE.registryState.idCol`; but `submitControlsRegistryForm()` uses `schema.idCol`, which is absent from `REGISTRY_SCHEMAS.Milestones`. The returned record can therefore contain `Milestone_ID` while the client checks `record[undefined]`, producing the reported false-negative success confirmation. The same reference is used to construct an edit payload; when an edit ID is present, source predicts an unsupported `undefined` payload key and rejection before write. Verify actual live state before retry.

This resembles the earlier Project Register issue only at the generic save-confirmation layer: Project Register passes explicit `Project_ID`; this Milestone defect is caused by reading the wrong registry identity-field property. Server create/update code writes the Milestones row and corresponding Audit_Logs event before returning success. No live register/audit read was performed, so actual create/edit persistence remains unconfirmed. Do not retry until read-only verification by Milestone_ID, Project_ID and matching Audit_Logs event.

No code or data changed in this inspection. Proposed narrow fix: use the loaded `APP_STATE.registryState.idCol` consistently in the Milestone registry save handler, with a guard and create/edit regression tests. No schema or other registry behavior should change.


## Session handoff — LIVE-F117 cross-tab entry-form identity defect

Latest source audit: all seven Project Controls registry tabs share one defect in `submitControlsRegistryForm()`: the handler uses `schema.idCol`, but no registry schema defines it. The authoritative ID field is already returned by the backend as `res.idCol` and stored in `APP_STATE.registryState.idCol`. A create may persist and audit before the UI falsely reports missing identity; an edit may send an `undefined` payload property and be rejected by the server allowlist. Affected: Milestones, Deliverables, Permits, Risks, Issues, Repository, Approvals. Other shared-validator forms checked (Project, Module, Activity, Task, Daily Progress Log, Weekly Report, Procurement, Financial) pass explicit identity fields. No code/test/live data changed. Do not retry reported Milestones/Deliverables attempts before read-only row and Audit_Logs reconciliation. Next: implement narrow validated state.idCol correction and focused regression tests across all seven registries, run relevant exact-head CI, update defect register; keep live acceptance separate. No merge/deploy.


## Handoff — LIVE-F117 correction committed; verification pending

LIVE-F117 source correction is committed. Shared registry form now reads the server-provided `APP_STATE.registryState.idCol`, aborts before dispatch if missing, and uses it consistently for edit payloads and response confirmation. Seven-registry mapping/handler regression coverage was added to `tests/wp_si07_frontend_api_alignment.test.js`. Commits: `783344a48589201e238b30c3dd535a6fed8cc71c` (source), `2c411111687ccee4371e59b4ad775a9ada9423e5` (test). Still required: run focused F05/wp_si07 tests, check exact-head GitHub Actions, then document outcomes. Do not ask the user to retry Milestones/Deliverables before read-only row and Audit_Logs reconciliation. No live data changes, merge, or deployment.


### Verification update after fixture correction (2026-12-23)
- WP-SI02 Source Integrity Regression on source commit `783344a48589201e238b30c3dd535a6fed8cc71c`: passed.
- Project Controls Registry Mutation Recovery Regression on the same source commit: passed; all 11 tests passed, including backend create/update/delete recovery and mutation confirmation diagnostics.
- API Dispatcher Contract Regression on test commit `2c411111687ccee4371e59b4ad775a9ada9423e5`: failed 1 of 233 tests. The sole failure was existing F98 test fixture `Controls Registry save remains bound...` because the fixture omitted the now-required `registryState.idCol` and still defined `schema.idCol`. The fixture was corrected in commit `2009c150b63492cdee83ddf8b0dfbbaada22d871` to model the server-provided identity contract. A new Actions run for that corrective commit was not returned by the commit-specific lookup, so the rerun is still unverified. The other 232 tests in that run passed.
- Separate workflows on source commit also showed existing failures in WBS Leaf, WBS Consumer Parity, WP-SI01 Consolidated, and API Dispatcher. These are outside this targeted correction; do not claim overall branch CI green. The previously known WBS Leaf/consumer parity assertion drift remains outside this fix.
- The source-level correction is therefore supported by passing WP-SI02 and registry server recovery suites, but the full frontend regression suite still needs rerun against the fixture-correction commit. No live Google Sheets or browser acceptance has been performed.



## LIVE-F117 — exact-head CI result and remaining live reconciliation

The corrected F98 test fixture is now verified by exact-head GitHub Actions on `2009c150b63492cdee83ddf8b0dfbbaada22d871`:
- API Dispatcher Contract Regression: passed, run `51281719825`.
- Progress Log Lifecycle Governance Regression: passed, run `51281719886`.

Together with WP-SI02 Source Integrity Regression passing on source commit `783344a48589201e238b30c3dd535a6fed8cc71c` and Project Controls Registry Mutation Recovery passing 11/11 on that source commit, the targeted LIVE-F117 source correction has the required focused automated evidence. The previous 1/233 API Dispatcher failure was a stale test fixture; the fixture now supplies `registryState.idCol` and the exact-head rerun passed.

**Still open:** the user's original Milestones and Deliverables save attempts have not been reconciled against the live registry tabs and `Audit_Logs`. Do not ask the user to retry yet. Obtain read-only evidence for the original project, target record and approximate attempt time; check whether a row was inserted/updated and whether the matching audit event exists. If no authorized read-only Google Sheets route is available, ask the user to inspect/export those specific rows and matching audit entries without retrying.

No full-branch-green claim, local Node execution claim, live acceptance, deployment, merge or data mutation. PR #109 remains draft/open/unmerged; retain the existing branch and zero-budget constraints.


## LIVE-F117 — exact-head CI result and remaining live reconciliation

The corrected F98 test fixture is now verified by exact-head GitHub Actions on `2009c150b63492cdee83ddf8b0dfbbaada22d871`:
- API Dispatcher Contract Regression: passed, run `51281719825`.
- Progress Log Lifecycle Governance Regression: passed, run `51281719886`.

Together with WP-SI02 Source Integrity Regression passing on source commit `783344a48589201e238b30c3dd535a6fed8cc71c` and Project Controls Registry Mutation Recovery passing 11/11 on that source commit, the targeted LIVE-F117 source correction has focused automated evidence. The previous 1/233 API Dispatcher failure was a stale test fixture; the fixture now supplies `registryState.idCol` and the exact-head rerun passed.

**Still open:** the original Milestones and Deliverables save attempts have not been reconciled against the live registry tabs and `Audit_Logs`. Do not retry yet. Obtain read-only evidence for the original project, target record and approximate attempt time; check whether a row was inserted/updated and whether the matching audit event exists. If no authorized read-only Google Sheets route is available, ask the owner to inspect/export those specific rows and matching audit entries without retrying.

No full-branch-green claim, local Node execution claim, live acceptance, deployment, merge or data mutation. PR #109 remains draft/open/unmerged; retain the existing branch and zero-budget constraints.


## Handoff — LIVE-F117 audit evidence received (2026-12-23)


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


## Apps Script test-source push workflow — launcher now available

The owner approved adding the manual workflow file to `main` solely to expose GitHub's browser-based `workflow_dispatch` launcher. The identical `.github/workflows/appsscript-test-source-push.yml` exists on both `main` and `pms-modernization/workspace-actions-and-compact-forms`. Main workflow-only commit: `655d56dd6f2e5e5cca66b296513a73f5656d610c`; the file content was re-fetched and verified identical to the modernization branch.

Run it from GitHub **Actions → Push PMS-VRY Source to Apps Script (Test Only) → Run workflow**, and select `pms-modernization/workspace-actions-and-compact-forms` in the branch dropdown before starting. Do not select `main`: the job guard will skip any other ref. Before running, configure repository Actions secrets `GAS_TEST_SCRIPT_ID` (isolated test Apps Script Script ID) and `GAS_CLASPRC_JSON` (clasp authentication JSON). Never place these values in chat or source code.

Workflow is manual-only and test-target-only. It checks out the modernization branch, pulls the target manifest, overlays complete `SOURCE_CODE` Apps Script files and pushes with clasp. No deployment/version creation or spreadsheet/database migration is performed. No workflow run, secret verification, Apps Script push, or live runtime acceptance has occurred yet. The workflow-only addition to `main` does not merge the modernization branch or application source.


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


### LIVE-F124 — Exception & Escalation Workflow malformed response

**Symptom:** Escalations displayed the malformed/incomplete response warning.

**Confirmed cause:** The backend's overdue Schedule Risk candidate projection omitted scopeType, while the frontend response validator requires every candidate to declare PROJECT or PORTFOLIO. One overdue schedule item therefore invalidated the complete Escalations response.

**Correction:** The backend now emits scopeType: 'PROJECT', normalized projectId, matching projectIds, and string-safe title/notes for each overdue schedule candidate. Added F89 regression coverage for both accepted valid projection and rejected missing-scope projection.

**Commits:** source 97436f04e104e9c4d74306df0b02fff67ccfd681; test 6c2505737a415184c4545fface74ac659a3add25.

**Pending:** Confirm exact-head CI, then perform controlled TEST browser acceptance and verify logged records plus live exception suggestions. No live sheet, TEST Apps Script project, or production deployment was touched.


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


## Next session handoff — 2026-12-24 report action scope

Latest bounded change on `pms-modernization/workspace-actions-and-compact-forms`: shared `Export Report` is suppressed and direct-call guarded on Project Overview and Gantt Chart only. Project Overview `Build Overview Report` is retained; shared exports on all other tabs remain permission-gated and intact. The Gantt-specific print/export branch was removed; Gantt rendering and baseline functionality remain untouched. Client Deck is retained in full after the owner's revised decision; do not remove or refactor any Client Deck launcher, UI, backend, routes, permissions, presentation template, module definitions, schema or data.

Source commit: `03ba4af5c0c07b38f3278dc444a39e615b073256`. Regression test commit: `d66b16d98c1edc87fa223ac3ea79c90b03ca2146`. New F72A/F72B tests are in `tests/wp_si07_frontend_api_alignment.test.js`; exact-head automated execution remains pending. Next action: inspect the exact current branch head, run the applicable API Dispatcher/frontend regression workflow and record its exact run/head/result. If a test fails, diagnose only within this scope. Do not merge, deploy, push to Apps Script, modify live Sheets or touch `main`. Browser, role, runtime and live Sheets acceptance remain at the final owner-led validation stage.


**Exact-head CI disposition:** API Dispatcher run #690 initially failed one stale test expectation (260/261; new assertions passed). The expectation was corrected. Current test head `e75086ae9e2cf759ee08ff612098cb431a436139` passed API Dispatcher #691 (261/261) and Progress Log Lifecycle Governance #4060 (28/28), with zero failures/skips. This does not replace browser, Apps Script runtime or live Sheets acceptance.


**Final implementation and CI:** The shared export mapping for Gantt Chart was also removed (Project Overview's Projects mapping remains for Build Overview Report). Final source commit `04adc610c51412fb8aab85d70853368bc03c2173`; final regression test commit `82062b4fa6a0dbba43f29120810a44030093f776`. Exact-head API Dispatcher #693: 261/261 passed; Progress Log Lifecycle #4066: 28/28 passed; zero failures/skips. Next session should treat these as source-level regressions only and preserve pending browser/runtime/live Sheets acceptance.
