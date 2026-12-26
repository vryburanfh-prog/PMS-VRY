# WP-MDB07-07C — Client Project Options CENTRAL Read Service

**Status:** Implemented — source / compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetClientProjectOptions()`  
**UI caller:** Client workspace project selector in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_client_project_options_read_service.test.js`

## 1. Purpose and bounded scope

Move the Client project-selector read from the implicit active-workbook table reader to the trusted CENTRAL database context. This is a CENTRAL-owned directory read, not a PROJECT database read or a portfolio fan-out. No PROJECT workbook is opened.

## 2. Authorization and request context

The endpoint obtains the existing request-scoped context through `getOrCreatePmsCentralRequestContext_()`, then retains the current authenticated-user view and the existing Client-only role restriction. The existing `Projects.view` permission check remains mandatory and occurs before the table read.

The assigned Project_ID set continues to come from the authenticated CENTRAL-derived user context. Each returned row is still rechecked with `assertProjectAssignment_()`. Client-supplied arguments cannot select a spreadsheet or widen the assigned-project set.

## 3. Storage ownership and response contract

- `Projects` is read only through `getPmsContextTableRecords_(centralRequestContext.centralContext, DB_CONFIG.TABS.PROJECTS)`.
- The endpoint no longer calls `getTableRecords_()`, `getCachedTableRecords_()`, `getMasterSpreadsheet_()`, `SpreadsheetApp.openById()`, or the PROJECT resolver.
- The no-assignment fast path returns `{ success: true, projects: [] }` without reading the table.
- Archived Projects remain excluded.
- The existing response keys and selected Project fields remain unchanged.
- The endpoint remains Client-only; no Administrator or other-role behavior is added.

## 4. Regression evidence

The checked-in Node test file contains seven focused test cases covering:
1. CENTRAL context ownership, response compatibility and assignment filtering.
2. No assigned projects means no Projects table read.
3. Authentication/context failure before any table read.
4. Projects.view denial before the read.
5. Non-Client role denial before the read.
6. CENTRAL read failure propagation and absence of a legacy fallback.
7. Caller arguments cannot select a spreadsheet or widen project scope.

At the committed source/test head `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`, the committed endpoint source was compiled and exercised in an isolated V8 compatibility harness with mocked context/table functions: **8/8 behavior checks passed**. This is not a native Node test-runner result. The checked-in Node test file itself was not executed by Node because the environment could not resolve `github.com` for checkout. No GitHub Actions run was returned for this commit.

## 5. Limitations and operational boundary

No native Node suite, Apps Script runtime, browser, live Script Property, Google Sheets/Drive, permission, migration, trigger, email, merge, deployment or cutover operation was performed. The existing 129/129 selected MDB07 baseline is prior mock-compatibility evidence and was not rerun as a cumulative suite at this head.

No schema, manifest, API response, permission policy, UI caller, persisted record or live database was changed. The source change is limited to explicit CENTRAL context routing for this one read endpoint.

**Disposition:** MDB07-07C is complete at source / isolated compatibility level. WP-MDB07 remains In Progress. Continue with a separate static dependency audit before selecting another endpoint; do not batch-convert services.
