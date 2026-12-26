# WP-MDB07 — WBS and Schedule Read-Only Endpoint Pilot

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectWbsAndSchedule(projectId)`  
**Regression:** `tests/multi_database_wbs_read_service.test.js`

## 1. Purpose

This is the third bounded read-only endpoint pilot under MDB07-05. It moves the existing WBS/Task/schedule view endpoint from implicit current-workbook reads to the CENTRAL authenticated-user context and server-selected PROJECT context. It does not change progress formulas, WBS hierarchy, dependency validation, write APIs, UI caller or response contract.

## 2. Authorization and read ownership

The endpoint:
1. Trims and validates Project_ID before any database context lookup.
2. Resolves the trusted CENTRAL context.
3. Resolves the CENTRAL authenticated-user context from the active RPC bearer token.
4. Requests the `WBS_Schedule.view` permission/assignment gate and registry-selected PROJECT context.
5. Asserts the returned role is PROJECT.
6. Reads exactly one matching project record from CENTRAL `Projects`.
7. Reads the following tables only from that PROJECT context:

| PROJECT table | Use |
|---|---|
| `Module` | Main WBS / module rows |
| `Activity` | Activity WBS rows |
| `Task` | Scheduled execution Tasks |
| `Schedule_Dependencies` | Dependency records and integrity projection |
| `Progress_Updates` | Explicit Task milestone evidence source |

The endpoint no longer uses `assertPermission_`, `findRecordRowById_`, `getTableRecords_`, `getMasterSpreadsheet_`, `SpreadsheetApp.openById` or `getEffectiveTaskActualProgress_` directly. The resolver remains the only component that opens the exact registry-bound PROJECT spreadsheet after CENTRAL authorization/registry checks.

## 3. Progress projection and duplicate-read prevention

The endpoint reads PROJECT-local `Progress_Updates` and passes that same array into `buildProjectWbsProgressProjection_(... , progressEvidenceRows)`. The projection computes Task actual progress once, using the explicit evidence array. The endpoint uses `progressProjection.activityProgressById[Activity_ID]` when shaping each returned Task.

This avoids a second direct call to `getEffectiveTaskActualProgress_()`, which could otherwise fall back to the legacy global progress table reader and bypass the selected PROJECT context. Orphan/invalid Task handling remains represented by the existing projection and task-parent validation outputs.

Explicit evidence arrays remain authoritative, including an empty array; an invalid explicit value fails closed. Legacy callers that omit the optional evidence argument retain the single-workbook fallback.

## 4. Response and UI compatibility

The endpoint retains its existing response keys:
- `success`, `progressSummary`, `rollupWeightBasis`, `legacyProgressMethod`
- `mainWbs`, `subWbs`, `activities`
- `progressIntegrity`, `dependencies`, `dependencyIntegrity`
- `wbsHierarchyDepth`
- `canManageWbs`, `canCreateWbsStructures`, `canEditWbsStructures`
- `canCreateActivities`, `canEditActivities`, `canCreate`, `canEdit`

The `SOURCE_CODE/index.html` caller remains unchanged. Permission display flags are retained; write operations continue to be authorized by their own server-side mutation endpoints.

## 5. Regression evidence

Six checked-in tests pass in the isolated compatibility harness:
- CENTRAL auth and `WBS_Schedule.view` occur before project-detail reads.
- CENTRAL `Projects` and the five PROJECT tables are read from their correct owners.
- Identical Module, Activity, Task and Dependency IDs across two PROJECT databases remain isolated.
- Authentication or resolver denial blocks CENTRAL/PROJECT detail reads.
- Blank Project_ID is rejected before CENTRAL lookup.
- Response keys and role-specific capability flags remain present; source contains no legacy generic database reader or second milestone evidence helper call.

The test's two-project collision case returns project-specific module/task data even though the local identifiers are identical.

## 6. Limitations

The eight dedicated multi-database suites pass 64/64 in the isolated V8 compatibility harness with mocked Node and Apps Script APIs. This is not native Node test-runner execution or Apps Script runtime evidence. GitHub Actions were not triggered. No browser, live Script Property, Spreadsheet, Drive file, permission, trigger, email, snapshot, migration, merge, deployment or cutover operation occurred.

The existing global `apiDispatch` and direct-call authentication wrappers still perform the legacy authentication pre-check before the endpoint body. This pilot adds explicit CENTRAL auth/resolution in the endpoint but does not constitute global gateway migration.
