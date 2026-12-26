# WP-MDB07-07H — Project Module Report Read/Export Service

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectModuleReportData(projectId, moduleKey)`  
**UI caller:** Project Module Report export/print flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_project_module_report_read_service.test.js`

## 1. Audit conclusion and source ownership

The endpoint is a single-Project report/export service. It selects one report source by the existing module key. All report tables are PROJECT-owned under the accepted PROJECT V2 manifest; project identity remains CENTRAL-owned.

The supported module map is preserved: Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics and Financial_Monitoring. The Project Progress branch additionally reads PROJECT Module, Activity and Task for its current WBS progress summary.

## 2. Authorization and project binding

- Blank Project_ID is rejected before permission checks or context creation.
- The existing module view and export permission checks remain in the same order. Project Progress retains its additional WBS_Schedule.view gate.
- The trusted request-scoped CENTRAL context and authenticated-user context are passed to `resolveProjectDatabaseContext_()` with the selected module and `export` action. PROJECT resolution therefore retains the established assignment, registry uniqueness, lifecycle, schema-manifest, provisioning-journal, spreadsheet identity and physical-manifest checks before opening/returning the selected PROJECT context.
- The project identity row is read from CENTRAL Projects using the typed reader. Missing and duplicate Project_ID matches fail closed.
- The selected report table and Project Progress WBS tables are read only from the selected PROJECT context. No generic active-workbook reader or direct spreadsheet lookup remains in this endpoint.

## 3. Phase 10 normalization contract correction

The previous Procurement/Financial report branch called `getPhase10StorageContract_()`, which inspected the active workbook through `getMasterSpreadsheet_()`. That helper was a hidden cross-database context leak.

The report endpoint now derives the Phase 10 normalization contract from the immutable PROJECT V2 role manifest. The typed PROJECT reader validates the physical headers and ownership; the existing canonical/legacy alias normalization remains in place. The existing `withPhase10MutationLock_()` wrapper is retained around these reads. No mutation or schema change was introduced.

## 4. Progress evidence and visibility behavior

For Project Progress, the endpoint retains the complete PROJECT Progress_Updates source snapshot for current progress evidence calculation, while preserving the existing Project Team Member owner filter on the report's returned log rows. The snapshot is passed explicitly to `buildProjectWbsProgressProjection_()`, preventing hidden generic-reader fallback.

Weekly report normalization, output row projection, current progress calculation, response keys, module labels and report export UI flow remain unchanged.

## 5. Date serialization compatibility

The typed context reader returns native Date values. The endpoint normalizes Date-valued fields to the legacy `yyyy-MM-dd` representation before returning report/project records, matching the previous generic reader behavior.

## 6. Regression evidence

Twelve focused Node test cases were added. At source commit `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5` and test checkpoint `4208742d9a7ae5510ebcede2ea2414e9c9874d5d`, the committed endpoint source passed **12/12 deterministic behavior checks** in an isolated V8 compatibility harness with mocked typed contexts and table readers. Coverage includes CENTRAL/PROJECT ownership, blank ID, unsupported module, view/export/WBS permission ordering, duplicate project rejection, Project Team Member log filtering versus full progress evidence, weekly normalization, Phase 10 manifest contract/alias normalization, current progress response and date serialization.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 7. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07H is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
