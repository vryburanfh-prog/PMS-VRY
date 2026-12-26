# WP-MDB07-07D — Progress and Weekly Reports PROJECT Read Service

**Status:** Implemented — source / compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProgressAndWeeklyReports(projectId)`  
**UI caller:** Project Progress / Weekly Reports loader in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_progress_weekly_reports_read_service.test.js`

## 1. Audit conclusion and bounded scope

The endpoint is a single-Project read service with a bounded storage set. It composes Progress logs, optional Weekly Reports, and the Project WBS hierarchy for the requested Project_ID. It is not a portfolio fan-out. The accepted V9 manifests place the Project directory in CENTRAL and Progress_Updates, Weekly_Reports, Module, Activity and Task in PROJECT.

The source audit identified one hidden context leak: `buildProjectWbsProgressProjection_()` and `getEffectiveTaskActualProgress_()` can consult legacy global Progress_Updates when the explicit evidence array is omitted. The endpoint now supplies the same PROJECT-local evidence array to both calculation paths.

## 2. Authorization and database resolution

The endpoint now:
1. Normalizes and rejects a blank/whitespace Project_ID before creating or resolving any database context.
2. Obtains the trusted request-scoped CENTRAL context.
3. Retains the existing `Progress.view` permission and assignment check.
4. Retains the existing `WBS_Schedule.view` composite-source permission check.
5. Resolves the registry-selected PROJECT context through `resolveProjectDatabaseContext_()`, which independently verifies authorization, assignment, registry, journal, database identity and V9 PROJECT manifest before opening the selected workbook.
6. Asserts that the returned context is a PROJECT context.

The optional `Weekly_Reports.view` permission still controls whether Weekly_Reports is read. No permission is inferred from a role name or client argument.

## 3. Exact storage ownership

| Context | Table | Purpose |
|---|---|---|
| CENTRAL | `Projects` | Project metadata and progress method |
| PROJECT | `Progress_Updates` | Progress log list and approved milestone evidence |
| PROJECT | `Weekly_Reports` | Optional weekly report list, only when view permission is true |
| PROJECT | `Module` | Module/WBS hierarchy |
| PROJECT | `Activity` | Activity hierarchy |
| PROJECT | `Task` | Scheduled execution Tasks |

All table reads use `getPmsContextTableRecords_()` with the corresponding typed context. The endpoint no longer uses `getTableRecords_()`, `getCachedTableRecords_()`, `findRecordRowById_()`, `getMasterSpreadsheet_()` or `SpreadsheetApp.openById()`.

Central Project_ID matches must be unique; missing or duplicate rows fail closed. Project-local progress evidence is passed explicitly to `buildProjectWbsProgressProjection_()` and `getEffectiveTaskActualProgress_()`, preventing a hidden fallback to the legacy active workbook.

## 4. Compatibility retained

- Existing endpoint name and single Project_ID argument remain unchanged.
- Existing UI caller in `index.html` remains unchanged.
- Existing Progress and WBS source permission gates remain mandatory.
- Weekly Reports remain optional according to the existing `Weekly_Reports.view` permission.
- Project Team Member progress-log filtering remains scoped to the authenticated submitter.
- Existing response keys, progress calculations, WBS hierarchy, orphan diagnostics and permission flags remain unchanged.
- A whitespace-only Project_ID is now rejected before CENTRAL context creation; previously it passed the pre-trim truthiness check.

## 5. Regression evidence

Nine focused Node test cases were added in `tests/multi_database_progress_weekly_reports_read_service.test.js`. They cover blank IDs, authorization-before-resolution, registry failure, exact table ownership, optional Weekly Reports access, Project Team Member log filtering, explicit progress evidence propagation, duplicate CENTRAL Project_ID rejection and absence of legacy storage paths.

At source/test checkpoint `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`, the committed endpoint source compiled and passed **10/10 deterministic behavior checks** in an isolated V8 compatibility harness with mocked CENTRAL/PROJECT contexts and table readers. This is not a native Node test-runner result. The checked-in Node test file was not executed by Node because the environment could not resolve `github.com` for repository checkout. No GitHub Actions run is claimed.

## 6. Operational boundary

No native Node, Apps Script runtime, browser, live Script Property, Google Sheets/Drive, permission, migration, trigger, email, merge, deployment or cutover operation was performed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively with this increment.

No schema, manifest, permission model, API response contract, UI caller, persisted record or live database was changed.

**Disposition:** MDB07-07D is complete at source / isolated compatibility level. WP-MDB07 remains In Progress. Continue only after a separate static audit of the next bounded service; do not batch-convert endpoints.
