# WP-CR13 — Live Read-only Schema Audit & Evidence Collection

**Date:** 2026-12-23  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Live read-only audit executed; detailed evidence review pending  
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

Owner-run execution completed on **2026-12-23 at 11:02 AM local time** (report timestamp `2026-12-23T03:02:01.815Z`).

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

The execution log reported completion. The long JSON log was truncated by Apps Script, so the exact live header arrays and complete migration preflight result have **not yet been reviewed**. The historical baseline is not substituted for these live values.

## 4. Safety properties and limitations

- No spreadsheet writes, header additions, data backfill, sheet creation/deletion, Drive, mail, trigger, lock, or property-service operations.
- No automatic repair or column insertion.
- A `READY_FOR_STAGING_ONLY` preflight is not approval to modify a spreadsheet.
- Any duplicate, blank, unexpected, out-of-order or additional missing header must be investigated before staging.
- Optional lazy-created tabs, including `PMO_Digest_Dispatches`, are reported separately.
- `Roles` and `Import_Export_History` remain outside schema mutation scope and must be preserved.
- This collector is not a full workbook backup or content-integrity checksum.

## 5. Next evidence collection step

The current Apps Script execution log truncates the complete report. Synchronize the updated audit collector from this branch and rerun `runPMSDatabaseSchemaReadOnlyAudit()`. The updated collector will log a compact review packet with:
- spreadsheet identity and safety flags;
- required/optional/extra tab summary;
- expected and actual ordered headers for the five mismatched tabs;
- missing, unexpected, blank and duplicate header indicators;
- the complete migration preflight result.

No migration, backup, restore, import/export, digest dispatch, trigger operation, or schema repair is to be run during this evidence step.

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
- [ ] Compact live mismatch/preflight evidence review.
- [ ] Backup and disposable staging evidence under separate controlled authorization.
- [ ] Production adapter review and explicit migration approval.

**Disposition: LIVE READ-ONLY AUDIT EXECUTED; HEADER MISMATCHES IDENTIFIED; MIGRATION REMAINS NOT AUTHORIZED.**
