# WP-MDB07-07M — Procurement and Financial Project Read Service

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProcurementFinancialData(projectId)`  
**UI caller:** Procurement and Financials module load flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_procurement_financial_project_read.test.js`

## 1. Audit conclusion and source ownership

This is a single-Project read service. The endpoint now resolves the selected PROJECT database using the trusted CENTRAL request context. It reads PROJECT-owned `Procurement_Logistics`, `Financial_Monitoring` and `Module` records only from that PROJECT context. It does not need a separate CENTRAL Projects row because the existing API response only returns the supplied Project_ID plus project-local module/report data.

## 2. Authorization and project binding

- Blank/whitespace Project_ID is rejected before permission checks.
- Existing `Procurement_Logistics.view` and `Financial_Monitoring.view` checks remain before PROJECT resolution.
- The resolver uses `Procurement_Logistics` / `view` with the trusted authenticated-user context and Project_ID, then the endpoint asserts PROJECT context.
- The existing Phase 10 mutation lock remains around typed reads, normalization, summaries and diagnostics.

## 3. Phase 10 manifest contract and diagnostics

The endpoint no longer calls `safeGetRecordsBySheetName_()`, `getPhase10StorageContract_()` or `getTableRecords_()`. It derives procurement and financial contracts from the immutable PROJECT V2 role manifest, preserving supported identity headers and legacy aliases.

The shared `getPhase10WriteCompatibility_()` helper now accepts an optional supplied contract; existing callers that omit it retain their legacy behavior. This endpoint passes its manifest-derived contracts to compatibility checks and schema diagnostics. Raw typed rows retain physical `_rowIndex` for diagnostics; normalized UI records continue to omit that internal locator.

## 4. Preserved behavior

Procurement/financial alias normalization, committed amount availability/reasons, budget/actual/variance/burn calculations, procurement value/status summaries, project Module list/archive filtering, schema diagnostics, response keys, and separate Procurement/Financial create/edit/delete capability flags remain unchanged. Required typed read failures propagate instead of being converted into empty arrays.

## 5. Regression evidence

Twelve focused Node test cases were added. At source commit `8c03a3d8af60dd0de1581418a28bd6d0503aba70` and test checkpoint `b5de8bf6a767265823ade8740713523b05bdfd63`, the committed endpoint source passed **12/12 checked-in deterministic behavior cases** in an isolated V8 compatibility harness. Additional harness checks confirmed physical diagnostic row-index preservation.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 6. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07M is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
