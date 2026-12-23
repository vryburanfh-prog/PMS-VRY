# WP-CR13 — Live Read-only Schema Audit & Evidence Collection

**Date:** 2026-12-23  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Read-only audit collector implemented; owner-run live execution pending  
**Related work:** WP-CR02, WP-CR08, WP-CR09, WP-CR11, WP-CR12

## 1. Purpose and boundary

Provide one manually invoked Apps Script function that captures the current master spreadsheet identity, all schema-owned application tabs, ordered row-1 headers, used dimensions, workbook-only tabs, and the WP-CR09 migration preflight for the five proposed migration targets.

The collector is strictly read-only. It is not a migration executor, backup creator, staging process, or authorization. The user must run it in the container-bound master spreadsheet Apps Script project and return the complete execution log for review.

**No live audit has been run by this work package.** The 2026-12-22 header counts remain historical user-reported evidence only.

## 2. Implemented collector

New source: `SOURCE_CODE/DatabaseSchemaReadOnlyAudit.gs`  
Entry point: `runPMSDatabaseSchemaReadOnlyAudit()`

The collector:
- Resolves the active container-bound master spreadsheet through the existing `getMasterSpreadsheet_()` helper.
- Records spreadsheet name, ID and URL, plus an audit timestamp.
- Reads all schema-v8 application tabs (30 schema-owned tabs), required/optional status, actual presence, last row/column, data-row count and ordered row-1 header values.
- Records workbook-only `Roles` and `Import_Export_History` presence and dimensions without treating them as application schema tabs.
- Lists extra tabs without changing or deleting them.
- Runs `buildPMSDatabaseSchemaMigrationPreflight_()` against the actual five migration-target header arrays.
- Logs and returns a JSON report with `executionMode: READ_ONLY`, `mutationPerformed: false`, and `liveMutationAuthorized: false`.

It reads headers with `getDisplayValues()`; it does not read or export business-row cell values. It does not capture formatting, formulas, validations, protections, named ranges, filters, frozen panes or other workbook metadata. Those are separate backup/staging evidence requirements under WP-CR11/WP-CR12.

The report does not attempt to identify the executing person's email or role. The operator should identify themselves in the evidence handoff outside the report if required.

## 3. Safety properties and limitations

- No `setValue`, `setValues`, append, clear, delete, insert, copy, Drive, mail, trigger, lock, or property service calls.
- No writes to spreadsheet data, headers, schema, script properties, or logs stored in the workbook.
- No automatic repair or column insertion.
- A `READY_FOR_STAGING_ONLY` preflight is not approval to modify a spreadsheet.
- A missing required target tab, extra/missing header, duplicate, blank, unexpected field or order mismatch must be treated as NO-GO and investigated.
- Optional lazy-created tabs, including `PMO_Digest_Dispatches`, are reported separately and are not treated as missing required tabs.
- `Roles` and `Import_Export_History` are inventoried as workbook-only tabs and remain outside schema mutation scope.
- This collector is not a full workbook backup or content-integrity checksum.

## 4. Owner-run procedure (not yet performed)

When the owner is ready to begin the live evidence session:

1. Confirm the intended master spreadsheet and its bound Apps Script project.
2. Review the source change on the approved branch. Synchronize the approved source into the bound Apps Script project using the owner's normal controlled source-sync procedure. A source sync is not a web-app deployment; do not deploy or merge as part of this audit.
3. In the Apps Script editor, select `runPMSDatabaseSchemaReadOnlyAudit` and run it manually.
4. Confirm the authorization prompt, if presented, is for the existing spreadsheet-bound script. Do not approve unrelated scopes or a request to modify spreadsheet content.
5. Copy the complete execution log / returned JSON and provide it for review. Preserve the spreadsheet ID and timestamp.
6. Do not run any migration, backup, restore, import/export, digest dispatch, trigger operation, or schema repair during this audit.

If the function is not available after source synchronization, stop and report the exact editor error. Do not substitute `runPMSecurityMigration_()`, `createPMSDatabaseTemplateFromSchema_()`, backup/restore, or another setup/migration function.

## 5. Review and decision rules

The returned report will be checked against:
- Schema version 8 and all 30 application-owned tab contracts.
- The exact five physical target tabs and 14-field WP-CR08 allowlist.
- Required and optional tab semantics.
- Duplicate, blank, unexpected, out-of-order and additional missing headers.
- Actual workbook-only and extra-tab presence.
- The current spreadsheet identity against the intended master workbook.

Only if the actual target state remains eligible will a separate backup/staging evidence work package proceed. Any discrepancy, missing evidence, wrong spreadsheet identity, or uncertain execution result means STOP / NO-GO.

## 6. Current status

- [x] Re-read WP-CR08 through WP-CR12 and current schema-v8 source before implementation.
- [x] Implemented the owner-run read-only audit collector.
- [x] Added fixture-based regression coverage for the 14-field preflight, missing required/optional tabs, workbook-only tabs and read-only behavior.
- [x] Added the regression suite to Database Schema Regression.
- [ ] Exact-head CI verification.
- [ ] Owner-run live read-only audit and evidence review.
- [ ] Backup and disposable staging evidence under separate controlled authorization.
- [ ] Production adapter review and explicit migration approval.

**Disposition: READ-ONLY AUDIT COLLECTOR PREPARED — LIVE AUDIT NOT YET RUN; NO MIGRATION AUTHORIZED.**
