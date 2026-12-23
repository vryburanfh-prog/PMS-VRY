# WP-CR07 — Weekly Report Schema Mutation Governance

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Complete at source and exact-head regression level; live schema migration remains deferred.

## 1. Objective

Prevent ordinary Weekly Report record operations from silently changing the physical Google Sheets schema. Preserve the approved rule that schema changes require a completed audit and explicit authorization.

## 2. Finding

The former `ensureWeeklyReportRetentionHeaders_()` helper appended seven missing fields to `Weekly_Reports` and invalidated the table cache. It was called from save, delete and void operations. Consequently, an ordinary record action—including deleting a Draft report—could mutate the workbook structure without a separate migration decision.

## 3. Implementation

The helper is replaced by `assertWeeklyReportRetentionHeaders_()`, a read-only contract validator.

Required fields:
- `Report_Status`
- `Voided_At`
- `Voided_By`
- `Void_Reason`
- `Corrects_Report_ID`
- `Snapshot_Source`
- `Snapshot_As_Of`

If any required field is missing or duplicated, the operation fails with `SCHEMA_MIGRATION_REQUIRED` and identifies the affected field names. The validator does not insert columns, write header cells, invalidate caches or attempt automatic repair. Save, delete and void all use the validator before record mutation.

## 4. Scope and boundaries

**Included**
- Remove schema-writing behavior from the Weekly Report mutation path.
- Validate required lifecycle/provenance header presence and uniqueness.
- Fail safely with actionable migration-required diagnostics.
- Add automated regression coverage for read-only behavior and all three mutation call sites.
- Update programme tracking and handoff documents.

**Excluded**
- Live Google Sheets inspection or repair.
- Header insertion, renaming, reordering, deletion or data backfill.
- Changes to Weekly Report lifecycle rules, permissions, audit behavior or record contents.
- Changes to canonical schema definitions.
- Deployment, merge, trigger or email operations.
- Any paid service or new branch.

## 5. Acceptance criteria

- [x] Missing required headers produce `SCHEMA_MIGRATION_REQUIRED`.
- [x] Duplicate required headers produce `SCHEMA_MIGRATION_REQUIRED`.
- [x] No column insertion, header write or cache invalidation occurs during validation.
- [x] Save, delete and void call the read-only validator.
- [x] Exact-head CI passes with zero failed/skipped tests.
- [ ] Live workbook migration remains a separate, explicitly approved activity.

## 6. Verification and disposition

Automated regression is in `tests/weekly_report_mutation_recovery.test.js`. ****Exact-head regression:** Exact tested source/test head: `140bb9d66bf39443b6e97a32eb952c123f80a273`. All **15/15 associated push workflows passed**, zero failed/skipped: WP-SI01 Consolidated **344/344** (run `51226529724`), WP-SI02 Source Integrity **203/203** (run `51226529843`), Weekly Report Contract **21/21** (run `51226529653`), and Weekly Report Mutation Recovery **12/12** (run `51226529723`), plus the other 11 associated regression workflows. Suite counts overlap and are not additive. The source implementation was introduced in commit `f9bfd70548881ce3a556bdec6f9dd021a20ce24e` and verified at the later exact head. This is source-level governance hardening only; it does not resolve the live Weekly_Reports header mismatch and does not authorize cutover.

