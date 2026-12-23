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

# PMO Tools — Database Management Scope and Functional Contract

**Status:** Owner-approved scope  
**Approval basis:** User's explicit approval of six responsibilities on 2026-12-23  
**Repository:** vryburanfh-prog/PMS-VRY  
**Branch:** pms-modernization/workspace-actions-and-compact-forms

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


## Functional flow

```text
Audit Database (Cutover authoritative audit)
        |
        v
Repair Database (safe structural corrections)
        |
        v
Post-repair Integrity Verification
        |
        +------> Operation History

Back Up Current Database
        |
        +------> Recovery prerequisite for authorized Repair / Restore / Start Fresh
                         |
             +-----------+-----------+
             v                       v
      Restore Previous         Start Fresh Database
             |                       |
             +-----------+-----------+
                         v
             Post-operation Integrity Verification
                         |
                         v
                 Operation History
```

## Required audit/repair report fields

For each finding, report: database tab; expected versus actual state; header name and canonical position where applicable; finding category; severity; proposed action; whether automatic correction is safe; action taken or reason blocked; and post-repair verification result.

For each lifecycle operation, report: operation ID; operation type; start/completion time; initiating administrator where available; target/source identity; backup reference; completed/skipped/blocked/uncertain status; affected tab/row counts where applicable; verification result; and recovery instruction.

## Non-negotiable safeguards

- No silent data loss, automatic duplicate-record deletion, guessed field mappings, or unclassified-tab mutation.
- No claim of atomic multi-sheet transactions.
- No blind retry after an uncertain partial operation.
- No automatic rollback unless a separately designed and approved recovery procedure explicitly supports it.
- No live mutation, backup creation, restore, reset, migration, deployment, merge, or paid service outside the applicable authorization and final acceptance gates.
