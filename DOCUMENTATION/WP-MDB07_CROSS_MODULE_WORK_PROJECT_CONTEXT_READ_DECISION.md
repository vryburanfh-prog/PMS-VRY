# WP-MDB07-07L — Cross-Module Work Multi-Project Context Read

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetCrossModuleWorkData(activeProjectId, options)`  
**UI caller:** Cross-Module Work panel/modal load flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_cross_module_work_project_context.test.js`

## 1. Audit conclusion and source ownership

Cross-Module Work is a multi-Project scan. The endpoint now reads CENTRAL `Projects` and resolves each visible Project independently. The following PROJECT-owned sources are read only from their matching PROJECT context:
- `Activity`
- `Milestones`
- `Deliverables`
- `Permits`

The activeProjectId behavior remains unchanged: it is returned as the selected panel scope input while the server continues to build the visible-project portfolio item set.

## 2. Authorization and scope

- Existing privileged management role check remains first.
- Existing `Projects.view` and composite source-view checks for WBS_Schedule, Milestones, Deliverables and Permits remain before PROJECT resolution.
- CENTRAL Projects are read through the request-scoped CENTRAL context.
- Duplicate nonblank CENTRAL Project_ID values fail closed.
- Global-viewer/assigned-project visibility is unchanged.
- Each visible Project is resolved with the trusted authenticated-user context, Project_ID, WBS_Schedule and view before project-local source reads.

## 3. Completeness and calculation behavior

Each visible Project's source records are filtered by Project_ID and appended only to the matching module spec. Required resolver/read failures propagate; the endpoint no longer uses the legacy `safePhase11Records_()` / `safePhase15Rows_()` active-workbook paths or silently substitutes empty source arrays.

Existing module mappings, start/end field priority, date parsing/formatting, owner selection, progress-field selection, done-status normalization, zero-progress promotion for completed records, risk-state calculation, lookahead bounds, item shape, counts and response keys remain unchanged.

## 4. Regression evidence

Thirteen focused Node test cases were added. At source commit `575db35f25ba528726ccee1f92a9afcfb317e7fa` and test checkpoint `55779c41589e75c4acd51388a86e261364be6ff6`, the committed endpoint source passed **13/13 deterministic behavior checks** in an isolated V8 compatibility harness.

Coverage includes CENTRAL/PROJECT ownership, assignment visibility, active-project input behavior, permission ordering, duplicate CENTRAL IDs, fail-closed source reads, lookahead bounds, completed status/100% behavior, item date/owner/progress projection, date fallback priority and removal of legacy source helpers.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 5. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07L is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
