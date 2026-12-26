# WP-MDB07 — Gantt and Baseline Read-Only Endpoint Pilot

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetGanttAndBaselines(projectId)`  
**Regression:** `tests/multi_database_gantt_read_service.test.js`

## 1. Purpose and boundary

This is the second bounded read-only consumer pilot under MDB07-05. It replaces implicit current-workbook reads in the Gantt/baseline endpoint with CENTRAL authentication plus a server-selected PROJECT context. It does not change progress calculations, dependency resolution rules, output fields, UI behavior or write APIs.

## 2. Authorization and storage ownership

The endpoint:
1. Validates a nonblank trimmed Project_ID before any context lookup.
2. Resolves the trusted CENTRAL context.
3. Resolves the CENTRAL authenticated-user context from the active RPC bearer token.
4. Requests the `Gantt_Chart.view` permission/assignment gate and the registry-selected PROJECT context.
5. Asserts that the returned context is a PROJECT context.
6. Reads the single CENTRAL `Projects` record used for project-level progress policy and response metadata.
7. Reads the following tables only through that PROJECT context:

| PROJECT table | Use |
|---|---|
| `Module` | WBS Module rows |
| `Activity` | WBS Activity rows |
| `Task` | Scheduled execution Tasks |
| `Progress_Updates` | Explicit milestone evidence source |
| `Schedule_Dependencies` | Active and legacy dependency projection |
| `Project_Baselines` | Baseline revisions |

No client Spreadsheet_ID or database ID is accepted. The endpoint no longer calls `assertPermission_`, `findRecordRowById_`, `getTableRecords_`, `getMasterSpreadsheet_` or `SpreadsheetApp.openById`. The project resolver remains the only code that opens the registry-bound PROJECT workbook, after the CENTRAL authorization and registry/journal gates.

## 3. Progress evidence context correction

The initial Gantt dependency review found that `getEffectiveTaskActualProgress_()` calls `hasApprovedProgressEvidenceForTask_()`, which historically read `Progress_Updates` through the legacy global table reader. That hidden dependency would have allowed a multi-database Gantt request to mix evidence from the wrong workbook.

The helper chain now accepts an optional explicit evidence-row argument:

- `hasApprovedProgressEvidenceForTask_(task, progressEvidenceRows)`
- `getEffectiveTaskActualProgress_(task, method, progressEvidenceRows)`
- `buildProjectWbsProgressProjection_(project, mainWbsList, subWbsList, activities, progressEvidenceRows)`

When an explicit array is provided, including an empty array, it is authoritative. An invalid explicit value fails closed; it never falls back to the global reader. Only legacy callers omitting the argument retain the previous `getTableRecords_(Progress_Updates)` fallback. The Gantt endpoint passes the PROJECT-local `Progress_Updates` snapshot into the WBS projection.

This preserves existing single-workbook consumers while ensuring the new context-bound caller uses only the selected PROJECT evidence source. No schema/header change was made.

## 4. Response and permission compatibility

The response surface remains the same:
`success`, `project`, `mainWbs`, `subWbs`, `activities`, `progressIntegrity`, orphan diagnostics, `dependencies`, `dependencyIntegrity`, `baselines`, `canEdit`, `canManageControls` and `canApprove`.

The access check remains `Gantt_Chart.view`. Existing WBS edit/approve booleans remain presentation metadata derived from the caller's permissions; they do not replace authorization in separate write endpoints.

## 5. Regression evidence

- `tests/progress_evidence_context.test.js`: 6/6 compatibility PASS. Covers explicit approved evidence, empty/mismatched evidence, legacy fallback when omitted, invalid explicit input, milestone progress evaluation, and WBS projection pass-through.
- `tests/multi_database_gantt_read_service.test.js`: 6/6 compatibility PASS. Covers CENTRAL-before-PROJECT resolution, exact table ownership, same local Module/Activity/Task/Dependency/Baseline IDs across two projects, no reads on auth/assignment failure, blank Project_ID rejection, response surface and absence of legacy generic reads.
- The existing focused Gantt assertion in `tests/project_progress_integrity.test.js` was updated to assert the fifth evidence-row argument and the PROJECT-local `Progress_Updates` read.

## 6. Verification limitations and transitional caveat

The seven dedicated multi-database suites passed 58/58 in an isolated V8 compatibility harness that executed the checked-in test source with mocked Node and Apps Script APIs. This is not a native Node test-runner result or Apps Script runtime verification. GitHub Actions were not triggered. No browser, live property, Spreadsheet, Drive, permissions, trigger, email or snapshot operation was performed.

The global `apiDispatch` and direct-call authentication wrapper still perform the legacy authentication pre-check before the endpoint body. The endpoint also performs the new explicit CENTRAL authentication/resolver path. This remains a transition arrangement; it does not constitute a global API gateway migration.

No production migration, merge, deployment or cutover is authorized or performed.
