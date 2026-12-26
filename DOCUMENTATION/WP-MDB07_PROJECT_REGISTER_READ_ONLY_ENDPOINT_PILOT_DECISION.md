# WP-MDB07 — Project Register Read-Only Endpoint Pilot

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectRegisterData(filters)`  
**Regression:** `tests/multi_database_project_register_read_service.test.js`

## 1. Purpose

This is a bounded portfolio-facing read service conversion. It keeps the existing Project Register response structure and archive filter while sourcing the page policy and project rows from CENTRAL and deriving each project's WBS progress from its own verified PROJECT database.

## 2. Trusted page authorization

The service resolves CENTRAL and derives the authenticated-user context from the active RPC bearer token. It calls the new `assertPmsPageAccess_(ctx, 'Project_Register')` before reading the CENTRAL Projects table. The helper first verifies the private branded/frozen authenticated-user context, then requires the page key to be explicitly enabled in the CENTRAL-derived `pageAccess` policy.

Page denial is terminal for the request. It does not return a blank register or read project details.

The user-visible project list is filtered to assigned Project_IDs for non-Administrators; Administrators use the existing global-portfolio policy. Duplicate Project_IDs in CENTRAL fail closed with `CENTRAL_PROJECT_ID_DUPLICATE`.

## 3. Per-project access and source ownership

For each visible CENTRAL Projects row, the service independently requests `WBS_Schedule.view` through `resolveProjectDatabaseContext_()`, validates the PROJECT context, and reads only:

| PROJECT table | Purpose |
|---|---|
| `Module` | Project module/WBS rows |
| `Activity` | Activity WBS rows |
| `Task` | Task-level execution rows |
| `Progress_Updates` | Approved binary milestone evidence |

The service passes this evidence snapshot to `buildProjectWbsProgressProjection_()` and calculates each project's summary independently. It does not load all Projects' operational rows into one shared legacy table collection and does not merge records by employee or other local IDs.

## 4. Completeness and failure semantics

Existing CENTRAL project metadata is retained even when a project database cannot be read or the user lacks `WBS_Schedule.view`. In those cases:
- `Effective_Overall_Planned_Progress` is `null`;
- `Effective_Overall_Actual_Progress` is `null`;
- `Progress_Data_Quality` is `PERMISSION_DENIED` or `UNAVAILABLE`;
- `Progress_Unavailable_Reason` carries the explicit reason.

The service never substitutes 0 for unavailable progress and never silently removes an assigned, visible project from the result because its PROJECT database is not readable. Archived rows are included only when the existing `includeArchived` filter is true. Because the PROJECT resolver currently requires an effectively ACTIVE registry entry, an archived project whose registry is no longer ACTIVE remains visible as CENTRAL metadata but its WBS progress is explicitly UNAVAILABLE; this is not bypassed.

## 5. Response and UI compatibility

The existing response remains:
`{ success: true, projects, includeArchived }`.

The existing `index.html` caller and `isConfirmedProjectRegisterResponse_` validation remain unchanged. The endpoint no longer calls legacy `assertPageAccess_`, `assertPermission_`, `getTableRecords_`, `findRecordRowById_` or `getMasterSpreadsheet_`.

## 6. Regression evidence

Six focused tests pass in the compatibility harness:
1. Trusted CENTRAL page denial happens before Projects/detail reads.
2. Only assigned projects are processed; each project reads its own Module, Activity, Task and Progress_Updates.
3. Per-project permission denial returns null progress and `PERMISSION_DENIED`, not false zero.
4. Missing/unavailable project binding and unavailable progress summaries return null progress and `UNAVAILABLE`.
5. Archived-project filter and response keys remain stable.
6. Duplicate CENTRAL Project_ID fails closed and the endpoint body has no legacy generic reader.

A separate four-case page-access suite passes for role-allowed access, denied pages, blank/unregistered page names, and caller-created/unbranded context rejection.

## 7. Limitations

The service regression source was executed in an isolated compatibility harness with mocked data/context sources. It is not native Node test-runner or Apps Script runtime evidence. GitHub Actions were not triggered. No browser, live Script Property, Spreadsheet, Drive, permission, migration, merge, deployment or cutover operation occurred.

The existing global `apiDispatch` and direct-call authentication wrappers still perform the legacy authentication pre-check. This is not a global RPC gateway migration.
