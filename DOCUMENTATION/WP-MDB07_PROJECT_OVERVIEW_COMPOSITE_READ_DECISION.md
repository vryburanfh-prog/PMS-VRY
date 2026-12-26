# WP-MDB07-07G — Project Overview Composite Read Service

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectOverviewData(projectId)`  
**UI caller:** Project Overview dashboard request/render flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_project_overview_composite_read_service.test.js`

## 1. Audit conclusion and source ownership

This endpoint is a single-Project composite read. Its source ownership is split:

**CENTRAL**
- `Projects` — authoritative project identity, status, dates, description and progress method.

**PROJECT**
- `Module`, `Activity`, `Task` — execution hierarchy (legacy DB_CONFIG constants map to these exact V9 table names).
- `Progress_Updates` — task progress evidence.
- `Deliverables`, `Risks`, `Issues`, `Milestones`, `Weekly_Reports` — project operational and reporting domains.
- `Approvals` — conditional approval summary and records, only when the existing approval visibility rule permits it.

The ownership matches the accepted CENTRAL V2 and PROJECT V2 role manifests. The endpoint does not read PROJECT-owned tables from CENTRAL or open a second project's database.

## 2. Authorization and project binding

- Blank/whitespace Project_ID is rejected before context creation.
- The existing `Projects.view` check and the existing composite source-view permission check remain before PROJECT registry resolution.
- The resolver receives the trusted request-scoped CENTRAL database context and authenticated-user context, Project_ID, `WBS_Schedule`, and `view`. It performs the established assignment/permission, registry uniqueness, lifecycle, schema-manifest, provisioning-journal, spreadsheet identity and physical manifest checks before returning a PROJECT context.
- The endpoint asserts the returned context is PROJECT.
- The CENTRAL Projects rows are read through the typed CENTRAL context; the endpoint independently fails closed if the target Project_ID is missing or duplicated.
- Every project-local table read uses the selected PROJECT context. No active-workbook generic table reader or direct spreadsheet lookup remains in this endpoint.

## 3. Progress-evidence context integrity

The endpoint reads PROJECT `Progress_Updates` once and passes that exact snapshot explicitly to `buildProjectWbsProgressProjection_()`. This prevents milestone-binary evidence checks from silently falling back to the generic active-workbook reader. Existing progress calculation, quantity/duration/manual-weight semantics, WBS validation, archive filtering, weighting and summary output remain unchanged.

## 4. Approval visibility

The existing rule remains unchanged: Administrators may view approvals; other callers need explicit `Approvals.view`. The endpoint does not require approval permission for the rest of Project Overview. If approval visibility is absent, it does not read `Approvals` and returns null approval summary/records as before. If permitted, `Approvals` is read from the same PROJECT context.

## 5. Compatibility and regression evidence

The existing UI caller, endpoint signature, response keys, project fields, WBS/Task projections, narrative selection, weekly-report normalization, status summaries, approval summary and record projections remain unchanged.

Eleven focused Node test cases were added. At source/test checkpoint `e3a85a6cc2a6b84c8f2e530115f3199cf79ca7ff`, the committed endpoint source passed **11/11 deterministic behavior checks** in an isolated V8 compatibility harness with mocked typed contexts and table readers. Coverage includes CENTRAL/PROJECT ownership, blank ID, permission ordering, duplicate project rejection, explicit progress evidence, conditional approvals, read-failure propagation and response compatibility.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 6. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07G is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
