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
