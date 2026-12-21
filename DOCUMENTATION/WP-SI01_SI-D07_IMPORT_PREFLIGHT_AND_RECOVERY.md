# SI-D07 — Multi-Tab Import Preflight and Controlled Recovery

**Status:** Source-level implementation complete; Apps Script runtime and live-workbook acceptance remain pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `7017fa3f0e700bb063e22a04b335e46a33e81b09`  
**Main checkpoint:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`

## 1. Approved scope and table coverage

The import contract covers all **25** configured `DB_CONFIG.TABS` tables. It does not infer import scope from whichever tabs happen to exist in the source.

- Three optional/lazy application tables are excluded and left untouched: `Escalations`, `PMO_Snapshots`, and `Client_Presentations`.
- Workbook-only `Roles` and `Import_Export_History` are excluded and left untouched.
- Unknown source tabs outside the approved scope and exclusions block import until classified.
- Destination-only tabs outside the configured scope are preserved and reported.
- The 25-table scope includes sensitive records: Users, credentials, sessions, Role_Permissions, Project_Assignments, System_Settings and Audit_Logs. The UI explicitly warns that these rows are replaced.

No sheet is created, renamed, deleted, or physically migrated by preflight/import.

## 2. Read-only preflight contract

`buildDatabaseImportPreflight_` is read-only and produces a report plus an in-memory table plan. It checks:

1. Every configured source and destination tab exists; it does not silently create missing tabs.
2. Source and destination headers both match the schema-v2 ordered header manifest exactly.
3. Blank and duplicate headers are rejected.
4. Duplicate/blank primary identifiers in nonblank source rows are rejected.
5. Source formulas are rejected because the import contract transfers values, not formulas. Destination data-area formulas are rejected because import would clear them.
6. Unknown source tabs block import; known exclusions and destination-only tabs are explicitly reported.
7. Project references, User references, authentication-to-User references, Module/Activity/Task parent references, dependency endpoints/types/lags/multiple active relations/cycles, Progress_Updates references and cross-module record references are checked before mutation.
8. The preflight report gives the exact configured table list, source row counts, destination row counts, excluded tabs, warnings and bounded issue examples.

The preview endpoint is administrator-only and read-only. The import endpoint repeats preflight under the script lock immediately before backup creation; a preview result is not treated as a permanent authorization to import stale data.

## 3. Mutation and uncertain-state contract

- The importer obtains a ScriptLock before its second preflight and retains it through completion/failure handling.
- A full spreadsheet backup is created before the first destination table mutation.
- The operation uses a generated operation ID and records import-start, table-start, table-completed, import-completed and partial-failure audit events.
- Each of the 25 configured tables is replaced sequentially. This is **not atomic** and no multi-sheet transaction or automatic rollback is claimed.
- On any error after mutation begins, the result is marked `uncertain: true`, includes the exact backup ID/URL, completed table list, attempted table, persistence stage and a DO NOT RETRY recovery instruction.
- Errors before the first destination mutation are reported as not applied (`uncertain: false`); the backup, if already created, is retained for inspection.
- If the partial-failure audit write itself fails, the API returns `journalWritten: false`. The UI explicitly tells the Administrator to verify Audit_Logs manually.

Audit_Logs is one of the 25 imported tables. The import-start and earlier table journal rows may be replaced when the Audit_Logs table itself is imported; the final/partial summary is written after that table operation. Preserve the returned operation ID, backup ID/URL, completed/attempted table list and persistence stage as recovery evidence. Do not rely only on earlier per-table journal rows.

## 4. Controlled recovery procedure

If the UI reports **IMPORT STATE UNCERTAIN — DO NOT RETRY**:

1. Do not retry the same import, run Start Fresh, edit destination rows, or attempt an automatic restore.
2. Preserve the displayed operation ID, source/destination IDs, exact backup ID/URL, completed tables, attempted table, persistence stage, error and journal-written status.
3. Check the import events in Audit_Logs. If `journalWritten` is false, or the audit table may have been replaced, verify the operation details manually and preserve the UI result as evidence.
4. Verify that the named backup is the full spreadsheet copy created for this operation and that it contains the expected 25 configured tabs and ordered headers. Do not assume that the existence of a backup proves a successful restore.
5. Only after an authorized recovery decision, use that verified backup spreadsheet as the source of a new import through the same preflight/confirmation workflow. This will create a second backup of the current destination before replacing the 25 configured tables from the verified recovery source.
6. Verify the restored core tables and record the recovery outcome. The three optional ancillary tables and workbook-only tabs are outside this import contract and remain untouched by it.

This is a controlled, operator-directed recovery route, not an automatic rollback. A live restore was not performed or claimed.

## 5. Defect found and corrected during SI-D07 validation

Both `apiPreviewDatabaseImportFromGoogleSheet` and `apiImportDatabaseFromGoogleSheet` contained an over-escaped spreadsheet-ID regular expression (`[-\\\\w]{25,}`). That pattern did not accept ordinary alphanumeric Google Sheets IDs. It was corrected to `[-\\w]{25,}` in both endpoints. The preview regression now passes a standard URL containing an ordinary spreadsheet ID; the import failure-injection test also exercises the corrected ID parsing path.

## 6. Regression evidence

Added `tests/database_import_preflight.test.js` and `.github/workflows/database-import-preflight.yml`.

**Database Import Preflight and Recovery Regression #5** (run ID `50477692435`, commit `7017fa3f0e700bb063e22a04b335e46a33e81b09`): **9 passed, 0 failed**.

Coverage includes:
- all 25 configured table coverage and exclusion reporting;
- missing source tab and read-only destination behavior;
- duplicate primary IDs and invalid WBS references;
- ordinary spreadsheet ID parsing through the preview endpoint;
- ordered-header drift, formulas and unclassified source tabs;
- injected clear failure at every configured table boundary;
- backup-before-mutation ordering, exact attempted/completed table reporting and DO NOT RETRY response;
- audit-write failures before mutation, at table-start, after mutation, at final completion and at partial-failure journaling;
- UI disclosure of sensitive table replacement, exact table coverage and missing partial-failure audit state.

Other affected regression workflows passed after the import source correction and UI change: Database Schema, Composite Permission, Dependency and Archive Recovery, WBS Leaf, WBS Consumer Parity, Project Progress Integrity and Weekly Report Contract.

## 7. Boundaries and residual acceptance

No live Google Sheet was opened, imported, cleared, restored or otherwise mutated. No Apps Script runtime, browser, identity/role, production, or end-to-end restore acceptance was performed. No physical schema/header migration, deployment, merge, paid service or destructive test occurred. The import remains an Administrator-only operational capability and must be exercised only during the user's separately authorized acceptance stage.
