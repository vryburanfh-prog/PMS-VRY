# WP-CR10 — Automated Schema Migration Executor Design & Adapter Verification

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Source implementation and exact-head CI verification complete  
**Related work:** WP-CR07, WP-CR08, WP-CR09

## 1. Objective

Advance the 14-header migration from a read-only planner to a deterministic, fail-closed execution orchestration contract that can be tested without Apps Script or Google Sheets services. This package does not authorize or implement a live-workbook execution path.

## 2. Exact scope

Targets remain exactly five schema-v8 tabs and the 14 approved headers:
- Projects: `Rollup_Weight_Basis`
- Activity: `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure`
- Task: `Progress_Measurement_Method`
- Progress_Updates: `Evidence_Reference`
- Weekly_Reports: `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`, `Snapshot_Source`, `Snapshot_As_Of`

**Included**
- Dependency-injected adapter orchestration in `SOURCE_CODE/DatabaseSchemaMigration.gs`.
- Lock acquisition/release contract supplied by the adapter.
- Fresh in-memory header reads and reuse of the WP-CR09 allowlist/preflight.
- Revalidation of each target tab immediately before each individual insertion.
- Header-only insertion requests at canonical 1-based positions.
- Per-operation journal intent and verified-completion events.
- Read-after-write verification before proceeding. Lock-release failure after an otherwise completed run changes the result to `UNCERTAIN` and is surfaced to the caller.
- Stop-on-first-error behavior; uncertain writes are never blindly retried.
- In-memory fake-adapter tests for success, idempotency, invalid preflight, lock failure, concurrent drift, uncertain write and failed verification.

**Excluded**
- Any production Apps Script adapter or callable API endpoint.
- Any SpreadsheetApp, DriveApp, LockService, PropertiesService, trigger, email or browser operation.
- Live workbook audit, backup, staging-copy creation, migration, rollback or restore.
- Data backfill, row/value/formula edits, sheet creation/deletion, header rename/reorder, formatting or validation changes.
- Deployment, merge, paid service or new branch.

## 3. Execution contract

`executePMSDatabaseSchemaMigrationWithAdapter_(adapter)` requires five explicit adapter capabilities: `acquireLock`, `releaseLock`, `readHeaders`, `insertHeaderBefore` and `appendJournal`.

The orchestration:
1. Rejects an incomplete adapter and requires a successful lock token.
2. Reads all five target header arrays and runs the WP-CR09 read-only preflight.
3. Produces no write requests when any target is invalid or contains unapproved drift.
4. Journals the start and each header insertion intent.
5. Re-reads the relevant tab before each write and stops if its header sequence changed.
6. Attempts one header insertion, then immediately re-reads and compares the complete ordered header array.
7. Continues only after exact verification; otherwise returns `UNCERTAIN` and stops.
8. Journals completion only after every planned insertion is verified.
9. Releases only a successfully acquired adapter lock.

A write call that throws is treated as uncertain because a remote service may have committed before the response was lost. No automatic retry or compensating deletion is attempted. A caller must reconcile the actual tab and journal before any further action.

The runner always returns `liveMutationAuthorized: false`. It has no built-in Apps Script adapter and is not wired to a production endpoint. Adapter tests prove orchestration behavior only; they do not prove Google Sheets API semantics, Drive backup integrity, runtime quotas, lock behavior in Apps Script, or live workbook state.

## 4. Safety invariants

- Only the WP-CR08 14-field allowlist can be planned.
- All five target tabs must pass the canonical schema-v8 preflight before the first write.
- No row data or existing header content is rewritten.
- No unapproved header is inserted, deleted, renamed or reordered.
- No operation proceeds after changed preconditions or an uncertain write.
- No retry occurs after a write attempt with an unknown outcome.
- Lock, journal and read/insert capabilities are injected; none are silently obtained from Apps Script services.
- No live mutation authorization is inferred from a successful adapter test.

## 5. Regression coverage

New test file: `tests/schema_migration_executor.test.js`.  
New source file: `SOURCE_CODE/DatabaseSchemaMigration.gs`.

The Database Schema Regression workflow now includes the executor source path and runs both migration planner and executor adapter tests. CI results will be recorded only after the exact branch head is inspected.

## 6. Exit criteria

- [x] Existing branch and WP-CR08/WP-CR09 constraints re-read.
- [x] Adapter-only executor orchestration added; no production adapter.
- [x] Lock, allowlist, per-write precondition, journal and post-write verification contracts implemented.
- [x] Uncertain writes stop without retry or automatic rollback.
- [x] Adapter regression tests added.
- [x] Database Schema Regression workflow wired to the new source/test.
- [x] Exact-head CI passes with zero failures/skips: Database Schema Regression **76/76** (run `51229358443`) and Progress Log Lifecycle Governance Regression **22/22** (run `51229358426`); zero failures/skips. Counts belong to separate suites and are not additive.
- [x] Source review confirms the runner has no production adapter/API call path and no direct Apps Script service dependency; all I/O capabilities are injected.
- [ ] WP-CR11 backup-integrity design and disposable Google Sheets staging rehearsal remain separate gates.
- [ ] Fresh live audit, real backup, staging copy, explicit user approval and live migration remain deferred.

## 7. Current disposition

**ADAPTER EXECUTOR IMPLEMENTED AND VERIFIED — LIVE MIGRATION NOT AUTHORIZED.** Exact tested source/test head: `681732a779d5bfb4d16229c33d3a63b3a635ebb3`. No live Google Sheet, Drive file, Apps Script runtime, trigger, email, deployment or merge was accessed or changed. The broad `runPMSecurityMigration_()` remains excluded.
