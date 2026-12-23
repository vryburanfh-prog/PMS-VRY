# WP-CR09 — Read-only Schema Migration Preflight & In-memory Rehearsal

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Source implementation and exact-head regression verification complete  
**Related work:** WP-CR02, WP-CR07, WP-CR08

## 1. Objective

Provide a deterministic, fail-closed planner for the 14 specifically approved schema-v8 header additions. The planner must establish whether the current header arrays are eligible for a staging rehearsal and produce exact canonical insertion positions without reading or writing a spreadsheet.

## 2. Scope

**Included**
- Pure, deterministic comparison against `getPMSDatabaseSchema_()`.
- Exact target tabs: Projects, Activity, Task, Progress_Updates and Weekly_Reports.
- Exact approved missing-field allowlist: the 14 fields in WP-CR08.
- Duplicate, blank, unexpected, out-of-order and unapproved-missing-header detection.
- Ordered insertion manifest and in-memory simulation against mocked header arrays.
- Regression tests wired into Database Schema Regression and WP-SI01 Consolidated workflows.

**Excluded**
- Any SpreadsheetApp, DriveApp, LockService, PropertiesService or Apps Script service call.
- Live spreadsheet inspection, backup creation, staging-copy creation or mutation.
- Production migration executor, column insertion, data backfill, row/value writes, cache invalidation or restore.
- Changes to the canonical 30-tab / 469-header schema-v8 manifest.
- Deployment, merge, trigger, email or paid service operations.

## 3. Implementation

Added `buildPMSDatabaseSchemaMigrationPreflight_(actualHeadersByTab)` to `SOURCE_CODE/DatabaseSchema.gs`.

The helper:
- Reads only the code-defined schema manifest and caller-supplied in-memory header arrays.
- Requires all five physical target-tab arrays.
- Detects duplicate, blank, unexpected and out-of-order existing headers.
- Blocks any missing field outside the exact WP-CR08 allowlist.
- Produces canonical 1-based insertion positions for only the missing approved headers.
- Returns `READY_FOR_STAGING_ONLY` only when all five target arrays satisfy the contract.
- Always returns `liveMutationAuthorized: false`; it has no write-capable code path.
- Returns no operations when any blocker exists.

The helper is a planning primitive, not a migration executor. A ready result is not approval to modify any Google Sheet.

## 4. In-memory rehearsal

The new test suite constructs mock header arrays from the schema-v8 manifest with the approved fields omitted. It applies the returned insertion manifest to in-memory arrays and confirms that the result exactly matches the canonical order for all five tabs.

The suite also verifies:
- The 14-field manifest and canonical positions.
- Idempotent no-op behavior when all five tabs are already canonical.
- Fail-closed behavior for duplicate, blank, unexpected, out-of-order and unapproved missing headers.
- Blocking when a target header array is absent or invalid input is supplied.
- The planner contains no spreadsheet, Drive or Apps Script service calls.

This is a deterministic in-memory rehearsal only. It is not a rehearsal on a Google Sheets copy and does not establish live workbook state.

## 5. Regression

New test file: `tests/schema_migration_preflight.test.js`.

The test file is included in:
- `.github/workflows/database-schema-regression.yml`
- `.github/workflows/wp-si01-consolidated-regression.yml`

Exact tested source/test head `e7df56aadbc8474a2d0f8d187aa90386e2f6b5d0`: Database Schema Regression **67/67** (run `51228008690`), WP-SI01 Consolidated **350/350** (run `51228008743`), and associated Progress Log Lifecycle Governance **22/22** (run `51228008666`); all zero failures/skips. The first two suites include this package's six tests; counts overlap and are not additive.

## 6. Exit criteria

- [x] Canonical schema-v8 source reviewed.
- [x] Exact five-tab / 14-field allowlist encoded.
- [x] Pure read-only preflight planner implemented.
- [x] Planner cannot authorize live mutation.
- [x] In-memory rehearsal and fail-closed tests added.
- [x] Relevant regression workflow commands updated.
- [x] Exact-head regression workflows pass: Database Schema Regression **67/67** (run `51228008690`); WP-SI01 Consolidated **350/350** (run `51228008743`); associated Progress Log Lifecycle Governance **22/22** (run `51228008666`). All zero failures/skips. The WP-SI01 and Database Schema suites include this work package's six tests; suite counts overlap and are not additive.
- [ ] WP-CR08 Gate A fresh live audit remains a separate explicitly authorized final-acceptance activity.
- [ ] Backup, Google Sheets staging-copy rehearsal, explicit migration approval and live execution remain separate future gates.

## 7. Current disposition

**SOURCE PLANNER VERIFIED — LIVE MIGRATION NOT AUTHORIZED.** Exact tested source/test head: `e7df56aadbc8474a2d0f8d187aa90386e2f6b5d0`. No live Google Sheet, Drive file, Apps Script runtime, trigger, email, deployment or merge was accessed or changed. The broad `runPMSecurityMigration_()` remains excluded from the targeted repair.
