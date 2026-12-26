# WP-MDB07-07K — Schedule Risk Multi-Project Context Read

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetScheduleRiskData(activeProjectId, options)`  
**UI caller:** Schedule Risk panel/modal load flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_schedule_risk_project_context.test.js`

## 1. Audit conclusion and source ownership

Schedule Risk is a multi-Project scan. The endpoint now reads CENTRAL `Projects` and resolves each visible Project independently. The following sources are PROJECT-owned and read from each matching PROJECT context:
- `Activity`
- `Task`
- `Milestones`
- `Deliverables`
- `Permits`

The activeProjectId remains a focus marker for matching risk items; it does not narrow the scan to a single Project. This preserves the existing portfolio behavior.

## 2. Authorization and scope

- The existing privileged management role check remains first.
- Existing `Projects.view` and composite source-view checks for WBS_Schedule, Milestones, Deliverables and Permits remain before PROJECT resolution.
- CENTRAL Projects are read through the request-scoped CENTRAL context.
- Duplicate nonblank CENTRAL Project_ID values fail closed.
- Visible project scope continues to use global-viewer or assigned-project visibility. If activeProjectId is supplied, the existing privileged assignment check remains and matching risk items are marked as focus.
- Each visible Project is resolved with the trusted authenticated-user context, Project_ID, WBS_Schedule and view before project-local tables are read.

## 3. Completeness and risk calculation behavior

Each PROJECT table read uses only the matching PROJECT context and is filtered to that Project_ID. Required resolution/read failures propagate; the endpoint no longer uses `safePhase15Rows_()` and its legacy active-workbook reader path. It does not silently omit unavailable project sources.

The existing risk rules remain unchanged: lookahead clamping, Activity/Task/Milestone/Deliverable/Permit date events, forecast-to-baseline fallback, actual-date suppression, completed/cancelled/closed exclusions, permit approval/expiration rules, invalid populated date rejection, overdue/due-soon ordering, counts, digest text and response keys.

## 4. Regression evidence

Thirteen focused Node test cases were added. At source commit `2d6e6d52239567afffde0bdaa3fbc7434077fc10` and test checkpoint `38dffc1c0caca8730c9175a4316ce5310d245bac`, the committed endpoint source passed **13/13 deterministic behavior checks** in an isolated V8 compatibility harness.

Coverage includes CENTRAL/PROJECT ownership, assigned visibility, focus semantics, permission ordering, duplicate CENTRAL IDs, fail-closed source reads, lookahead bounds, event sorting/counts, completed-record filtering, fallback/actual-date behavior, permit rules, invalid dates and removal of legacy source helpers.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 5. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07K is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
