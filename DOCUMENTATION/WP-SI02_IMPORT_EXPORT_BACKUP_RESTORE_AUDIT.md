# WP-SI02 — Import, Export, Backup and Restore Consumer Audit

**Status:** Source-level audit pass complete for the inspected paths; broader consumer trace remains open.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Work package:** WP-SI02 — WBS & Database Structural Integrity  
**Source checkpoint:** `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad` (2026-12-19T11:55:11Z)

## 1. Source paths inspected

- `DatabaseSchema.gs`: 28-tab / 421-field schema-v2 manifest; three optional application-owned tabs; blank-template endpoint remains gated by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`.
- `Code.gs`: `apiCreateDatabaseBackupCopy`, `apiCreateDatabaseTemplateCopy`, `buildDatabaseImportPreflight_`, `apiPreviewDatabaseImportFromGoogleSheet`, `apiImportDatabaseFromGoogleSheet`, `apiStartFreshDatabase`, `apiExportScopedDatasetCsv`, `convertRecordsToCsv_`, `apiExportPhase10ReconciliationReport`, `safePhase12Rows_`, and `apiGetProjectModuleReportData`.
- `index.html`: Database Transfer preflight/confirmation, backup, import and Start Fresh UI; scoped CSV export caller.
- Tests: `database_import_preflight.test.js`, `database_schema.test.js`, `phase10_schema_adapter.test.js`.

## 2. Import scope and preflight

- Import is limited to the 25 configured core tabs. The three lazy ancillary tabs (`Escalations`, `PMO_Snapshots`, `Client_Presentations`) and workbook-only `Roles` / `Import_Export_History` are explicitly excluded.
- Source and destination must both contain every configured tab and exact ordered headers matching the 25-tab subset of schema v2. Blank/duplicate headers, source/destination header mismatch, duplicate primary IDs, source formulas, destination data-area formulas, missing tabs and unclassified source tabs block import.
- Preflight checks selected foreign-key relationships: Project references, assignment/auth user references, Activity→Module, Task→Module/Activity, Project Controls/Team_Workload WBS references when populated, active dependency edges/cycles, and some Progress_Updates target references.
- Preflight is read-only. It reports counts, table coverage, issue/warning metadata and explicitly warns that user/authentication/permission/assignment/settings/audit records are replaced.
- Preflight does **not** constitute full field-contract validation. It does not comprehensively enforce requiredness, enum values, field-specific numeric/date formats, assignment paired-field precedence, Risk probability/impact rules, workload allocation bounds, or every Progress_Updates target-combination/parent-chain rule. It checks a Progress_Updates Task ID and Module/Activity references independently but does not fully prove that the supplied target tuple matches the Task's own parent chain or that an Activity-only log remains a leaf.
- Generic import relationship validation accepts a populated Sub_WBS_ID when the same-Project Activity exists even if its Main_WBS_ID is blank; parent matching is only enforced when a main ID is also supplied. Whether this is valid for every Project Controls table is not established.
- Phase 10 alias/identity conflict diagnostics are not explicitly invoked by the generic import preflight. Header parity blocks schema drift but does not itself prove canonical/legacy identity and value reconciliation for Procurement/Financial.

## 3. Import mutation and recovery

- Import takes a script lock, reruns preflight, creates a full spreadsheet copy before the first mutation, writes an operation-start audit record, then processes each of the 25 tables sequentially with table-start and table-complete journal entries.
- A failure after mutation returns an explicit uncertain state, exact completed/attempted table, stage, backup ID/URL and a DO NOT RETRY instruction. Partial-failure audit write failure is separately surfaced.
- Import is **not atomic** and does not automatically restore. The backup is an operator recovery source, not an automatic rollback.
- The lock protects only code paths that cooperate with the same script lock; it does not make a multi-table Google Sheets import transactional.
- Because the importer excludes the three optional application-owned tabs and workbook-only tabs, importing a backup is **not a complete whole-spreadsheet restore** of those excluded tabs. They remain untouched in the destination.
- Existing tests inject failures across all 25 configured table boundaries and distinguish journal failures before/after mutation. They do not prove runtime behavior against live Google Sheets.

## 4. Backup and Start Fresh

- `apiCreateDatabaseBackupCopy` makes a full Drive copy and then writes an audit entry. It does not take the database script lock or perform a pre-copy schema/data consistency check. If the audit write fails after copy creation, the backup may exist even though the API call reports failure.
- `apiStartFreshDatabase` takes the script lock, validates all 19 reset-table names/header rows, creates a full backup, then clears data rows from a fixed 19-tab allowlist. It preserves Users, Auth_Credentials, Auth_Sessions, Role_Permissions, System_Settings and Audit_Logs.
- The Start Fresh allowlist does **not** include the three optional ancillary tabs (`Escalations`, `PMO_Snapshots`, `Client_Presentations`) or workbook-only tabs. Their old rows can remain after the operation even though the UI describes clearing operational project data. Whether they should be retained or cleared requires an explicit policy decision.
- Start Fresh has no per-table start/completion journal and no catch/compensation path. A failure after one or more table clears can leave a partially cleared database; the function only releases the lock in `finally`. The final audit is written after all clears, so a mid-operation failure can occur without a partial-failure audit or structured uncertain-state response.
- No dedicated Start Fresh regression test was found in the current test inventory. No Start Fresh or backup operation was executed during this audit.

## 5. Export and report consumers

- Scoped CSV export supports workload, Procurement, Financial and portfolio Projects. Project scope/permission is checked; workload/Phase 10 exports write audit entries. Phase 10 reads are normalized through the storage adapter and protected by the Phase 10 mutation lock.
- `convertRecordsToCsv_` escapes CSV delimiters/quotes/newlines and prefixes formula-like cells (including headers) to reduce spreadsheet formula injection.
- Phase 10 reconciliation export returns metadata/row references/field names only, not underlying cell values; it is permission-scoped and formula-safe.
- `safePhase12Rows_` catches any read/schema error and returns an empty array. Callers such as scoped CSV export can therefore return a successful empty export after a source-read failure rather than distinguishing unavailable data from a valid zero-row dataset. This should be evaluated for fail-closed behavior.
- Unknown `datasetKey` values in `apiExportScopedDatasetCsv` fall through to the Projects export branch rather than being rejected. Current UI uses known keys; direct API callers can receive a different dataset than requested.
- `apiGetProjectModuleReportData` returns all fields for the selected Project-scoped table (with `_rowIndex` removed); Project Progress adds a Team Member ownership filter. Report-builder/export consumers still require full field-level cross-check, especially historical aliases and sensitive columns.
- There is no dedicated whole-database restore endpoint. Importing a previously created backup is the available source-level route and remains limited to 25 configured tabs.

## 6. Regression evidence

On source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`:
- WP-SI01 Consolidated Source Regression #11 / run `50484237314`: 223 passed, 0 failed.
- Composite Permission Regression #63 / run `50484237325`: 16 passed, 0 failed.

Import regression coverage includes all 25 configured table boundaries, ordered-header mismatch, formula cells, unclassified tabs, duplicate IDs, broken WBS references, backup-before-mutation, journal ordering, no-retry uncertain state, and partial-failure audit failure. Schema tests verify 28 tabs / 421 fields and template gate. These are dependency-free source/mock tests, not live Sheets or restore acceptance.

## 7. Open decisions — do not implement during audit

1. Define whether “backup restore” must restore all 28 schema tabs or only 25 configured core tabs; decide treatment of optional ancillary and workbook-only tabs.
2. Define Start Fresh semantics for optional ancillary tables and add an explicit, separately approved reset allowlist if required.
3. Define per-table Start Fresh journaling/uncertain recovery before any future use.
4. Decide whether the general backup copy must coordinate with all mutation locks and/or capture a schema/data consistency manifest.
5. Define the complete import field validation contract, including Progress_Updates target tuple, Project Controls/Team_Workload WBS references, field types/enums/ranges, assignment pairs, and Phase 10 identity/alias diagnostics.
6. Decide fail-closed behavior for `safePhase12Rows_` read failures and unknown export dataset keys.
7. Trace all remaining report/export consumers and external/manual workbook use before final WP-SI02 closeout.

## 8. Boundaries

No source code, schema, header, record, workbook, credential, permission, backup, import, restore or Start Fresh operation was changed or executed. No live Sheet, Apps Script runtime, browser, identity/role, public token, migration, deployment, merge, paid service or destructive test occurred.

**Disposition:** Import/export/backup/restore source audit pass 01 documented. WP-SI02 remains In Progress pending the remaining field consumers, relationship matrix and remediation decision package.
