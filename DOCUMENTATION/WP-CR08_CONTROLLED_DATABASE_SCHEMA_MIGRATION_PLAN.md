# WP-CR08 — Controlled Database Schema Migration Plan

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Plan prepared; no live operation or schema change authorized  
**Related work:** WP-CR02 Database Structure Audit; WP-CR07 Weekly Report Schema Mutation Governance

## 1. Objective

Prepare a controlled, evidence-based migration for the 14 missing headers reported by the user's read-only live audit. Preserve every existing record, field value, header, workbook-only tab and workbook setting. Apply only approved schema-v8 fields, in canonical order, after an independently verified backup and explicit migration authorization.

This plan is not permission to execute the migration.

## 2. Evidence baseline and limits

The user-reported live audit (2026-12-22) recorded these mismatches:

| Application tab | Expected headers | Found | Missing |
|---|---:|---:|---|
| Projects | 28 | 27 | 1 |
| Activity | 35 | 31 | 4 |
| Task | 32 | 31 | 1 |
| Progress_Updates | 14 | 13 | 1 |
| Weekly_Reports | 32 | 25 | 7 |
| **Total** | **141** | **127** | **14** |

The reported tabs existed. The same audit said all other required/optional tabs were present. `Roles` and `Import_Export_History` are workbook-only and must remain untouched. `PMO_Digest_Dispatches` is optional/lazy-created.

This is user-provided evidence, not a new live inspection. The current schema-v8 manifest is the source authority: 30 application-owned tabs, 469 ordered headers, 25 required and five optional/lazy-created application tabs. The reference Excel workbook inspected under WP-CR02 is not proof of the live workbook's present state.

**Execution gate:** Repeat the read-only live readiness audit immediately before any migration. If counts, names, order, duplicates, blank headers, tab presence or extra tabs differ from the evidence baseline, stop and re-baseline this plan.

## 3. Exact header scope

| Tab | Missing canonical field(s) | Intended purpose / source consumer |
|---|---|---|
| Projects | `Rollup_Weight_Basis` | Explicit project roll-up weighting basis; consumed by progress roll-up logic |
| Activity | `Progress_Measurement_Method` | Activity progress measurement contract |
| Activity | `Target_Quantity` | Planned quantity for quantity-based measurement |
| Activity | `Actual_Quantity` | Achieved quantity for quantity-based measurement |
| Activity | `Unit_Of_Measure` | Unit associated with target/actual quantities |
| Task | `Progress_Measurement_Method` | Task progress measurement contract |
| Progress_Updates | `Evidence_Reference` | Evidence traceability for approved progress updates |
| Weekly_Reports | `Report_Status` | Weekly Report lifecycle state |
| Weekly_Reports | `Voided_At` | Void timestamp |
| Weekly_Reports | `Voided_By` | Actor responsible for voiding |
| Weekly_Reports | `Void_Reason` | Recorded reason for voiding |
| Weekly_Reports | `Corrects_Report_ID` | Link from a corrected report to the report it corrects |
| Weekly_Reports | `Snapshot_Source` | Provenance of the report snapshot |
| Weekly_Reports | `Snapshot_As_Of` | Effective timestamp of the report snapshot |

The four Activity fields are part of the canonical `Activity` schema. The database implementation may retain legacy internal constant names for that tab; migration targeting must use the physical tab name reported by the live schema diagnostic and the canonical schema manifest, not a guessed alias.

## 4. Critical source-path finding — do not use the broad migration as the repair

The current `SOURCE_CODE/Database.gs` contains `runPMSecurityMigration_()`. Its implementation creates a backup, then runs a broad series of `ensureSheetAndHeaders` operations, adds fields beyond this 14-header scope, and performs data backfills and other RBAC / assignment / WBS migration work.

It is therefore **not an acceptable targeted repair mechanism** for this work package. Do not invoke it for the 14 missing headers. Its broader side effects exceed the approved migration scope and may modify other schema/data domains.

The existing `apiCreateDatabaseBackupCopy()` backup path creates a full spreadsheet copy and reopens it for structural verification of tab count, tab order/names, row/column dimensions and header rows. That is useful evidence, but it does not compare every cell value or establish a full cell-by-cell content checksum. Backup verification must therefore be supplemented by the migration-specific pre/post evidence described below. Do not assume the existing import/restore workflow is a safe schema patcher; its preflight governs full-database restore, not this partial migration.

WP-CR07 also ensures Weekly Report save/delete/void no longer append retention headers implicitly. Those operations will fail closed until the seven Weekly Report headers are present.

## 5. Non-negotiable migration principles

1. **Backup first:** Create and verify a full native Google Sheets copy before any mutation.
2. **No destructive operations:** Do not delete, rename, overwrite, reorder or repurpose existing headers.
3. **Canonical positioning:** Add each missing field at its schema-v8 position only if the live preflight proves existing headers are an ordered subsequence of the canonical list. If not, stop; do not silently reorder.
4. **Exact scope:** Only the 14 named fields may be added. Any additional missing, duplicate, blank, unexpected or reordered header is a stop condition.
5. **No speculative data backfill:** Do not infer values from status, notes, progress percentages, historical reports or adjacent columns.
6. **Preserve workbook-only content:** Retain `Roles`, `Import_Export_History`, formatting, validation rules, protections, named ranges, filters, frozen panes and all other tabs/settings.
7. **Idempotency:** A rerun must detect that an approved field is already present and must not add a duplicate or modify existing values.
8. **Auditable execution:** Record the operator, approval, timestamp, source spreadsheet identity, backup identity, exact fields, before/after manifests, outcome and any uncertainty.
9. **Stop on uncertainty:** If the write outcome is uncertain, do not retry blindly. Re-run read-only reconciliation first.

## 6. Data treatment — headers only; no historical value fabrication

The initial approved migration scope is structural only. Newly added cells below each new header remain blank for existing rows unless a separate field-specific backfill plan is reviewed and explicitly approved.

- `Rollup_Weight_Basis`: do not infer a project weighting basis from existing weights or progress.
- `Progress_Measurement_Method`: do not infer a method from completion percentages or status.
- `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure`: do not derive quantities or units from notes, task names or progress logs.
- `Evidence_Reference`: do not convert Notes into evidence links or invent references.
- `Report_Status`: do not classify historical reports as submitted, draft, voided or corrected without authoritative evidence.
- `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`: leave blank for existing reports unless independently verified source evidence and a separate approved backfill specification exist.
- `Snapshot_Source`, `Snapshot_As_Of`: do not assign a provenance or timestamp retroactively. Do not use the current migration time as a substitute for the historical snapshot time.

No rows are to be deleted, rewritten or reordered as part of this header-only migration.

## 7. Controlled execution sequence (future authorized session only)

### Gate A — Read-only revalidation
- Run the existing readiness diagnostic and export/capture the complete header exception report.
- Confirm the same five tabs and exactly 14 missing fields.
- Confirm all existing header names are unique and nonblank.
- Confirm existing headers are an ordered subsequence of the canonical schema-v8 header list.
- Record row counts, last used columns, formulas, filters/protections and relevant workbook metadata without exposing sensitive row values.
- Stop on any variance.

### Gate B — Backup and backup verification
- Use the established full-database backup-copy capability only after confirming the current operator is authorized.
- Record the backup file ID and timestamp in the controlled migration record.
- Reopen the backup and verify all tab names/order, row/column dimensions and header rows against the source.
- Supplement the existing structural verification with a migration-specific pre-migration content-integrity check for the five affected tabs and an inventory of workbook-level features.
- Confirm the backup can be opened by the intended recovery operator. Do not perform a restore rehearsal against the live workbook.

### Gate C — Staging rehearsal
- Use a separate disposable copy of the backup, never the live spreadsheet.
- Apply only the 14 headers to the five affected tabs at canonical positions.
- Verify exact schema-v8 header order for the affected tabs, no duplicate/blank headers, unchanged existing values, unchanged row counts and no unrelated sheet changes.
- Run the relevant import/export preflight, schema diagnostics and regression/consumer checks against the staged copy where the environment safely supports it.
- Test Weekly Report save/delete/void schema validation against the completed staged schema using a controlled test copy.
- Discard the staging copy after recording evidence, or retain it as a clearly labelled rehearsal artifact under the approved storage policy.

### Gate D — Explicit go/no-go authorization
Before live execution, present the user with:
- Read-only revalidation report.
- Backup ID and verification evidence.
- Exact 14-field insertion manifest and positions.
- Staging rehearsal results.
- Data-preservation comparison.
- Rollback procedure and named operator.
- Any remaining risks.

No live write occurs until the user explicitly approves the exact migration scope and target spreadsheet.

### Gate E — Live header-only migration
- Acquire the application/script lock and revalidate the target identity.
- Recheck all preconditions immediately before the first write.
- Insert only missing fields at approved canonical positions; do not write historical row values.
- After each affected tab, record the completed tab and resulting header manifest.
- If any write fails or outcome is uncertain, stop immediately and preserve the backup and execution journal. Do not continue to other tabs or retry blindly.

### Gate F — Post-migration verification
- Re-run read-only schema readiness diagnostics.
- Confirm the five affected tabs match their canonical ordered headers.
- Confirm all 30 application-owned tabs remain present with required/optional status unchanged.
- Confirm `Roles` and `Import_Export_History` remain present and untouched.
- Compare pre/post row counts, existing column values, formula counts and workbook-level settings.
- Run source-level and staged/runtime-safe consumer checks for progress measurement, evidence references, Weekly Report lifecycle and digest/dashboard data access.
- Record all evidence and any deviations. Structural success alone does not authorize production cutover.

## 8. Rollback and uncertain outcomes

- The verified full backup is the recovery source; never delete or overwrite it during migration.
- If no live write occurred, leave the target untouched and close the attempt as blocked.
- If a partial write occurred, stop further writes, preserve the journal, capture the current read-only state and compare it to the backup.
- Do not delete newly added columns as an automatic rollback: other concurrent writes or user edits may have occurred after the partial operation.
- A rollback by full restore is a separate high-impact operation requiring its own preflight, backup, explicit authorization and controlled recovery window. The existing restore endpoint is not to be invoked automatically by this plan.
- If the state cannot be proven, mark the outcome `UNKNOWN — MANUAL RECONCILIATION REQUIRED`; do not claim success.

## 9. Scope boundaries

**Included:** 14 approved header additions across five tabs; read-only revalidation; backup verification; staging rehearsal; exact before/after schema evidence; rollback planning.

**Excluded:** Historical data backfill; header renaming/reordering/deletion; other schema upgrades; new columns outside the 14; workbook redesign; formula or validation changes; user/role/assignment migration; broad security migration; import/full restore; digest schedule changes; deployment, merge, trigger or email operations; paid tools/services.

## 10. Exit criteria

- [x] The 14-field scope is reconciled to the schema-v8 manifest and known consumers.
- [x] The broad `runPMSecurityMigration_()` path is identified as out of scope and explicitly excluded.
- [x] Backup verification limitations are documented.
- [x] No historical data defaults or speculative backfills are authorized.
- [x] Staging, go/no-go, execution, verification and rollback gates are defined.
- [ ] Fresh read-only live audit confirms the baseline.
- [ ] Backup created and verified in an explicitly authorized session.
- [ ] Staging rehearsal passes.
- [ ] User explicitly approves the exact live migration.
- [ ] Live migration and post-migration verification pass.

## 11. Current disposition

**PLAN READY — EXECUTION NOT AUTHORIZED.** This work package changes documentation only. No live spreadsheet, Apps Script project, Drive file, trigger, email, deployment or merge was modified or invoked.
