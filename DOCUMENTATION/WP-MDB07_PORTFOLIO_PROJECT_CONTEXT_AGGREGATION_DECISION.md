# WP-MDB07-07I — Portfolio Multi-Project Context Aggregation

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetPortfolioData(filters)`  
**UI caller:** Portfolio dashboard load/filter flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_portfolio_project_context_aggregation.test.js`

## 1. Audit conclusion and ownership

The Portfolio endpoint is a genuine multi-Project aggregation. It is not safe to replace its legacy readers with a single PROJECT context. Its sources are now explicitly partitioned:

**CENTRAL**
- `Projects` — portfolio identity, assignment visibility, archive flag, metadata and filter options.

**Per visible PROJECT database**
- `Module`, `Activity`, `Task` — execution hierarchy and progress roll-up.
- `Progress_Updates` — task progress evidence.
- `Milestones`, `Risks`, `Issues`, `Deliverables` — portfolio operational KPIs.

The endpoint resolves each visible Project independently through the trusted CENTRAL registry resolver. No project-local data is sourced from a different Project workbook.

## 2. Authorization and visible scope

- The existing Portfolio.view gate and composite WBS_Schedule/Milestones/Risks/Issues/Deliverables view checks remain before PROJECT resolution.
- CENTRAL Projects are read through the request-scoped CENTRAL context.
- Duplicate nonblank CENTRAL Project_ID values fail closed before any PROJECT resolution.
- Existing global-viewer/assigned-project visibility, archive behavior, projectId/manager/client/status/health/priority/search filters are preserved.
- Each remaining visible Project is resolved using the request-scoped authenticated-user context, Project_ID, WBS_Schedule and view. The existing resolver continues to enforce assignment, registry uniqueness, lifecycle, schema, provisioning journal, spreadsheet identity and physical-manifest checks.
- Each project-local read uses only the returned PROJECT context.

## 3. Aggregation and completeness behavior

Each visible Project's source set is read and retained independently. Progress projection receives that Project's own Module/Activity/Task rows and its own Progress_Updates evidence snapshot. This prevents cross-project evidence leakage and hidden active-workbook fallback.

Portfolio domain KPI arrays are built from the corresponding project-local records for the resolved visible Project set. If any visible Project's required source read or resolution fails, the endpoint fails rather than returning a deceptively partial portfolio KPI. Progress-calculation unavailability retains the existing per-project UNAVAILABLE marker and prevents the average portfolio progress from being reported as complete.

All existing KPI calculations, status logic, filters, project response fields, filter option lists and response keys are preserved.

## 4. Archive flag normalization hardening

The endpoint now normalizes `includeArchived` once through `isTruthySheetFlag_()` and uses that boolean for both the privilege gate and archive filtering. This closes the prior inconsistency where a string such as `"FALSE"` was truthy in one branch but false under the shared flag parser. Non-privileged callers cannot request archived records using boolean or string truthy values.

## 5. Date serialization

The typed context reader returns native Date values. Portfolio project records and project-local KPI source records are normalized to the legacy `yyyy-MM-dd` representation before calculations and response construction.

## 6. Regression evidence

Fourteen focused Node test cases were added. At source commit `cd4d2eecafa954d6354412d0b67b83d9873d717f` and test checkpoint `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b`, the committed endpoint source passed **14/14 deterministic behavior checks** in an isolated V8 compatibility harness with mocked CENTRAL/PROJECT contexts and table readers.

Coverage includes per-project source isolation, assignment and selected-project filtering, duplicate CENTRAL IDs, permission ordering, fail-closed source reads, project-local progress evidence, unavailable progress behavior, KPI aggregation, archive handling, all metadata filters and date serialization.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 7. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07I is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
