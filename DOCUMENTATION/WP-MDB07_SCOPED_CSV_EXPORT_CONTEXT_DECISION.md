# WP-MDB07-07O — Scoped CSV Export Context Binding

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiExportScopedDatasetCsv(datasetKey, projectId)`  
**UI caller:** Scoped CSV download flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_scoped_csv_export_contexts.test.js`

## 1. Scope

The single endpoint supports four exact dataset keys: `workload`, `procurement`, `financials` and `portfolio`. All four paths now use typed CENTRAL/PROJECT contexts; no legacy active-workbook reader remains in the endpoint.

## 2. Single-Project exports

- `workload`: existing Team_Workload.export gate remains; resolve the selected PROJECT context using Team_Workload/export and read PROJECT `Team_Workload`, filtering by Assigned_Project_ID.
- `procurement`: existing Phase 10 permission alias resolver remains; resolve the selected PROJECT context using Procurement_Logistics/export and read PROJECT `Procurement_Logistics`.
- `financials`: existing Phase 10 permission alias resolver remains; resolve the selected PROJECT context using Financial_Monitoring/export and read PROJECT `Financial_Monitoring`.

Existing dataset keys, module/audit labels, filenames, row filters, CSV headers and response shape remain unchanged. Internal `_rowIndex` is removed from CSV record projections, matching the legacy reader.

## 3. Portfolio export

Portfolio export reads CENTRAL `Projects`, applies the existing global-viewer/assigned-project scope, and resolves each visible Project independently for PROJECT `Module`, `Activity`, `Task` and `Progress_Updates`.

Each Project's own progress evidence is passed explicitly to the WBS progress projection. Duplicate CENTRAL Project_ID values fail closed. Required resolver/table read failures abort CSV preparation rather than silently undercounting portfolio rows. Calculation-level progress failures retain the existing UNAVAILABLE row status and do not prevent the rest of the export, matching the prior behavior.

Existing Projects.view, WBS_Schedule.view and Projects.export gates remain. When a specific Project_ID is supplied, the existing permission-scope behavior remains; the portfolio export continues to span all visible Projects as before.

## 4. Audit integrity

CSV serialization still completes before a success audit is written. A read or serialization failure produces no success audit. If audit persistence fails after CSV preparation, the endpoint continues to return `success:false`, `uncertain:true` and the explicit warning not to treat the export as verified.

## 5. Regression evidence

Fourteen focused Node test cases were added. At source commit `1719fb2e7c758dee820a5ed39229a8c1bcd40e98` and test checkpoint `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`, the committed endpoint source passed **14/14 deterministic behavior checks** in an isolated V8 compatibility harness.

Coverage includes all four dataset paths, exact context/module selection, row scoping, blank/unsupported input rejection, permission ordering, portfolio fan-out and progress evidence, duplicate CENTRAL IDs, fail-closed source reads, unavailable progress handling, audit ordering, uncertain audit failure and removal of legacy active-workbook readers.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 6. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07O is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
