# WP-MDB07 — Project Reference-Names Read-Only Endpoint Pilot

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectReferenceNames(projectId)`  
**UI caller:** details-modal reference-name directory loader in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_reference_names_read_service.test.js`

## 1. Purpose

This is the fifth bounded read-only project service moved to the multi-database context path. It replaces the active-workbook generic table reads in the existing reference-name directory with a server-selected PROJECT context. It is project-local reference data only; it is not a cross-project employee directory or portfolio aggregation.

## 2. Composite authorization preservation

The previous endpoint required:
- an authenticated current user;
- assignment to the requested Project_ID;
- `WBS_Schedule.view`;
- `Team_Workload.view`.

The converted flow uses the private CENTRAL request context and applies both source permissions before any PROJECT detail read:
1. `authorizePmsProjectOperation_(central, user, projectId, 'Team_Workload', 'view')`;
2. `resolveProjectDatabaseContext_(central, user, projectId, 'WBS_Schedule', 'view')`, which repeats the WBS permission/assignment gate and verifies the registry, journal, selected spreadsheet and PROJECT V2 manifest;
3. `assertPmsDatabaseContext_(projectContext, 'PROJECT')`.

The first check deliberately occurs before the resolver so a caller lacking Team Workload source permission cannot cause a PROJECT registry lookup/open. The resolver itself checks WBS Schedule view and assignment before any PROJECT spreadsheet open. Administrator behavior remains consistent with the central authorization helper's existing global-admin policy; registry/lifecycle/schema gates still apply.

## 3. Table ownership

| Table | Owner | Use |
|---|---|---|
| `Projects` | CENTRAL | Project ID/name directory |
| `Module` | PROJECT | Module reference names |
| `Activity` | PROJECT | Activity reference names |
| `Task` | PROJECT | Task reference names |
| `Team_Workload` | PROJECT | Employee ID/name options for this project |

All five reads use `getPmsContextTableRecords_()` with the matching typed context. No client storage ID is accepted. No active workbook, generic table reader or cached global reader remains in this endpoint.

Employee options are filtered by the requested `Assigned_Project_ID` and keyed only within that project's Team_Workload rows. The service does not merge employees across projects by Employee_ID or Employee_Name; global person identity remains unresolved and unchanged.

## 4. Response and UI compatibility

The endpoint retains the response keys and values:
- `success`
- `projectId`
- `project`
- `mainWbs`
- `subWbs`
- `activities`
- `employees`

The existing `index.html` details-modal caller remains unchanged. The endpoint continues to omit archived Module/Activity/Task records and returns the same ID-to-label maps. It also preserves existing project-specific employee filtering.

## 5. Regression evidence

Six tests pass in `tests/multi_database_reference_names_read_service.test.js`:
1. Both source permissions are enforced before PROJECT reads; CENTRAL Projects and the four PROJECT tables have correct ownership.
2. Identical local Module, Activity, Task and Employee_ID values across PRJ-A and PRJ-B return separate project-specific maps.
3. Team_Workload permission denial happens before the PROJECT resolver and all table reads.
4. PROJECT registry failure happens before any detail table read.
5. Blank Project_ID is rejected before a CENTRAL request context is created.
6. Source inspection finds no legacy generic readers; the existing UI caller is preserved.

The allowlist inventory regression was updated and remains 8/8. `apiGetProjectReferenceNames` is now classified as a PROJECT-resolver endpoint rather than a legacy composite-only endpoint.

## 6. Verification limits

The focused service suite passed 6/6 in the isolated shared-global compatibility harness with mocked Node/Apps Script services. Native Node, deployed Apps Script, browser, live Google resources and GitHub Actions were not used. No live permission, Spreadsheet, Drive, migration, merge, deployment or cutover operation occurred.
