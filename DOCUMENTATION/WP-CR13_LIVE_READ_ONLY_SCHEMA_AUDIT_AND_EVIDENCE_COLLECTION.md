# WP-CR13 — Live Read-only Schema Audit & Evidence Collection

**Date:** 2026-12-23  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Latest live read-only audit confirms all 30 application tabs and canonical schema; Gate 1 passed  
**Related work:** WP-CR02, WP-CR08, WP-CR09, WP-CR11, WP-CR12

## 1. Purpose and boundary

Provide one manually invoked Apps Script function that captures the current master spreadsheet identity, all schema-owned application tabs, ordered row-1 headers, used dimensions, workbook-only tabs, and the WP-CR09 migration preflight for the five proposed migration targets.

The collector is strictly read-only. It is not a migration executor, backup creator, staging process, or authorization.

## 2. Implemented collector

Source: `SOURCE_CODE/DatabaseSchemaReadOnlyAudit.gs`  
Entry point: `runPMSDatabaseSchemaReadOnlyAudit()`

The collector:
- Resolves the active container-bound master spreadsheet through `getMasterSpreadsheet_()`.
- Records spreadsheet identity and audit timestamp.
- Reads all schema-v8 application tabs (30 schema-owned tabs), required/optional status, presence, dimensions, data-row count and ordered row-1 header values.
- Records workbook-only `Roles` and `Import_Export_History` presence and dimensions without treating them as application schema tabs.
- Lists extra tabs without changing or deleting them.
- Runs `buildPMSDatabaseSchemaMigrationPreflight_()` against the actual five migration-target header arrays.
- Returns the complete report, including the full 30-tab inventory.
- Logs a compact review packet containing the summary, five mismatch details and migration preflight, avoiding Apps Script's execution-log truncation of the complete inventory.

It reads headers with `getDisplayValues()`; it does not read or export business-row cell values. It does not capture formatting, formulas, validations, protections, named ranges, filters, frozen panes or other workbook metadata. Those are separate backup/staging evidence requirements under WP-CR11/WP-CR12.

## 3. Live audit evidence received

Owner-run executions completed on **2026-12-23 at 11:02 AM and 11:13 AM local time**. The detailed compact report timestamp is `2026-12-23T03:13:50.091Z`.

Confirmed from the returned execution log:
- Spreadsheet: `CENTRAL PROJECT REPORTING DATABASE`
- Spreadsheet ID: `1pjhm_CfPMlFgXdiV79gCCBVL8uBalOE1F1IbJu78SVo`
- Execution mode: `READ_ONLY`
- `mutationPerformed: false`
- `liveMutationAuthorized: false`
- 30 application tabs expected; 29 present in the audit's inventory count.
- No missing required application tabs.
- Missing optional tab: `PMO_Digest_Dispatches`.
- Extra workbook tabs: `Roles`, `Import_Export_History`.
- Header mismatch tabs: `Projects`, `Activity`, `Task`, `Progress_Updates`, `Weekly_Reports`.
- No missing required tabs; `PMO_Digest_Dispatches` is the sole missing optional tab.
- Workbook-only tabs `Roles` and `Import_Export_History` are present and remain outside application schema scope.
- The second execution logged the full five-tab mismatch details. All 14 missing headers exactly match the approved WP-CR08 allowlist:
  - `Projects`: `Rollup_Weight_Basis` (1)
  - `Activity`: `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure` (4)
  - `Task`: `Progress_Measurement_Method` (1)
  - `Progress_Updates`: `Evidence_Reference` (1)
  - `Weekly_Reports`: `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`, `Snapshot_Source`, `Snapshot_As_Of` (7)
- Every mismatch detail reports zero unexpected headers, blank header positions and duplicate headers.
- Existing headers are reported in canonical order. The preflight summary is `READY_FOR_STAGING_ONLY`, `readyForStagingOnly: true`, `blockers: []`, and `liveMutationAuthorized: false`.

The Apps Script log still reports a truncation notice because the serialized review packet is large; however, the full five mismatch details and top-level preflight status/blockers are visible in the supplied execution log. The tail of the per-tab preflight object is truncated, so retain the returned function value or rerun with a smaller logging payload if a complete per-tab preflight artifact is required. No live write was performed.

## 4. Safety properties and limitations

- No spreadsheet writes, header additions, data backfill, sheet creation/deletion, Drive, mail, trigger, lock, or property-service operations.
- No automatic repair or column insertion.
- A `READY_FOR_STAGING_ONLY` preflight is not approval to modify a spreadsheet.
- Any duplicate, blank, unexpected, out-of-order or additional missing header must be investigated before staging.
- Optional lazy-created tabs, including `PMO_Digest_Dispatches`, are reported separately.
- `Roles` and `Import_Export_History` remain outside schema mutation scope and must be preserved.
- This collector is not a full workbook backup or content-integrity checksum.

## 5. Next evidence collection step

Gate 1 is complete. The current audit establishes exact eligibility for the fixed 14-header scope and permits planning the separate backup/staging gate. It does not provide backup evidence or authorize Drive copies, staging mutations, or production changes.

WP-CR11/WP-CR12 Gate 2 requires a full native workbook backup, consistent pre-copy and reopened-copy snapshots, typed cell/formula comparison, supported metadata comparison, and recovery-access verification. The existing backup-copy verifier is structural-only and is not sufficient by itself. A separate disposable staging copy and rehearsal are Gate 3.

No backup or staging operation has been run. Do not run migration, restore, import/export, digest dispatch, trigger operations or schema repair during this audit package.

## 6. Review and decision rules

The live report must be checked against:
- Schema version 8 and all 30 application-owned tab contracts.
- The exact five physical target tabs and 14-field WP-CR08 allowlist.
- Required and optional tab semantics.
- Duplicate, blank, unexpected, out-of-order and additional missing headers.
- Current spreadsheet identity against the intended master workbook.

Only if the actual target state remains eligible will a separate backup/staging evidence work package proceed. Any discrepancy, missing evidence, wrong spreadsheet identity, or uncertain execution result means STOP / NO-GO.

## 7. Current status

- [x] Implemented the owner-run read-only audit collector.
- [x] Regression coverage for 14-field preflight, missing required/optional tabs, workbook-only tabs and read-only behavior.
- [x] Exact-head CI verification for original collector.
- [x] Owner-run live read-only audit execution.
- [x] Compact live mismatch/preflight evidence review; exact 14-field allowlist confirmed and preflight returned `READY_FOR_STAGING_ONLY`.
- [ ] Backup and disposable staging evidence under separate controlled authorization.
- [ ] Production adapter review and explicit migration approval.

**Disposition: WP-CR13 GATE 1 PASSED — EXACT 14-FIELD SCOPE CONFIRMED FOR STAGING PLANNING; LIVE MUTATION REMAINS NOT AUTHORIZED.**


## 8. Latest owner-run audit confirmation — 2026-12-23 11:33 AM local

A further owner-run read-only audit was supplied after the 14 headers were repositioned and the optional digest-dispatch tab became present.

- Audit timestamp: `2026-12-23T03:33:58.731Z`.
- Target workbook identity remains `CENTRAL PROJECT REPORTING DATABASE`, ID `1pjhm_CfPMlFgXdiV79gCCBVL8uBalOE1F1IbJu78SVo`.
- Execution mode: `READ_ONLY`; `mutationPerformed: false`; `liveMutationAuthorized: false`.
- All 30 of 30 schema-owned application tabs are present.
- No missing required or optional tabs; `PMO_Digest_Dispatches` is now present.
- Workbook-only `Roles` and `Import_Export_History` remain present and outside application schema scope.
- No schema header mismatches; all 469 schema-v8 headers are represented by the 30-tab schema inventory.
- All five previously affected tabs report exact expected/actual header counts and `existingHeadersOrdered: true`; no missing, duplicate, blank, unexpected or out-of-order headers.
- Migration preflight: `READY_FOR_STAGING_ONLY`, `readyForStagingOnly: true`, `blockers: []`, `operations: []`.

This 11:33 AM audit supersedes the earlier 29/30 inventory and missing-optional-tab observation. It confirms schema Gate 1 is complete. It does not verify business-row values, workbook metadata, backup integrity, staging, digest schedule configuration, trigger visibility beyond the current user, or production readiness.

**Updated disposition: WP-CR13 GATE 1 PASSED — ALL 30 APPLICATION TABS AND CANONICAL SCHEMA CONFIRMED; LIVE MUTATION REMAINS NOT AUTHORIZED.**
