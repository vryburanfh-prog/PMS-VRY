# WP-MDB07 Executive Dashboard Portfolio Read Audit

**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Scope:** Static source/UI/permission/storage audit only  
**Decision:** DEFER CONVERSION — multi-Project identity, source completeness and provenance contract are not yet safe to implement as a bounded endpoint substitution.

## 1. Endpoint and UI caller

- Server endpoint: `SOURCE_CODE/Code.gs` — `apiGetExecutiveDashboardData(activeProjectId)`.
- UI caller: Executive Dashboard modal loader in `SOURCE_CODE/index.html`; passes the currently selected Project_ID to the endpoint.
- The selected Project_ID is only a focus/report-target marker. The endpoint aggregates all projects visible to the authenticated user; it is not a single-Project read.
- The endpoint remains on the API allowlist and is invoked by the existing UI. This audit does not change either.

## 2. Authorization boundary

The endpoint currently:
1. Calls `assertPermission_('Projects', 'view', pid || null)`.
2. Calls `assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Progress', 'Weekly_Reports', 'WBS_Schedule'])`.
3. Applies visible-project filtering using global-viewer status or `assignedProjectIds`.
4. Reads Financial_Monitoring and Procurement_Logistics only when their respective view permissions are present.

The existing permission checks must remain ahead of all database resolution and source reads. The audit did not change permission semantics or role policy.

## 3. Current storage reads and context leaks

The endpoint still uses legacy active-workbook access paths:

| Data | Current helper/path | Target ownership implied by accepted manifests |
|---|---|---|
| Projects | `safePhase11Records_(projects)` | CENTRAL / Projects |
| Team_Workload | `safePhase11Records_(workload)` | PROJECT / Team_Workload, per visible Project |
| Financial_Monitoring | `safePhase11Records_(financials)` | PROJECT / Financial_Monitoring, per visible Project |
| Procurement_Logistics | `safePhase11Records_(procurement)` | PROJECT / Procurement_Logistics, per visible Project |
| Progress_Updates | `safePhase11Records_(progress)` | PROJECT / Progress_Updates, per visible Project |
| Weekly_Reports | `safePhase11Records_(weekly)` | PROJECT / Weekly_Reports, per visible Project |
| Module | `getTableRecords_(MAIN_WBS)` | PROJECT / Module, per visible Project |
| Activity | `getTableRecords_(SUB_WBS)` | PROJECT / Activity, per visible Project |
| Task | `getTableRecords_(ACTIVITIES)` | PROJECT / Task, per visible Project |
| Audit_Logs | `safePhase11Records_(audit)` | CENTRAL / Audit_Logs under the central audit policy |

The shared `safePhase11Records_()` resolves the master/active spreadsheet and wraps errors, but does not bind the read to a CENTRAL or PROJECT context. For financial/procurement it additionally calls `getPhase10StorageContract_()`, which inspects headers through `getMasterSpreadsheet_()`; it does not use a registry-selected PROJECT manifest contract. The endpoint therefore cannot be safely fixed by replacing only the Projects read or by changing one generic helper.

## 4. Identity and aggregation blocker

The dashboard deduplicates workload using:

`(Employee_ID || Employee_Name).toLowerCase()`

This is unsafe as a cross-Project identity rule:
- Global uniqueness and stability of Employee_ID across independent project databases are not proven.
- Employee_Name is not a reliable identity key and can merge different people with the same name.
- A per-Project context fan-out alone does not resolve the identity collision or establish whether allocations should be combined across Projects.

Do not merge workload rows by Employee_Name, and do not assume Employee_ID is globally unique. This is the same unresolved identity contract affecting Team Workload and Alert Thresholds.

## 5. Progress evidence and failure semantics

The dashboard calculates progress from Module, Activity and Task records but calls `buildProjectWbsProgressProjection_()` without an explicit PROJECT-local Progress_Updates evidence snapshot. The helper can fall back to a generic reader. A future conversion must pass each Project's own evidence rows explicitly, as done in the bounded Project Overview and Portfolio conversions.

The endpoint also uses safe/legacy readers whose failure behavior is not an adequate per-Project completeness contract for portfolio aggregation. A converted implementation must distinguish:
- project database resolution failure;
- required source-table read/schema failure;
- progress calculation unavailable;
- permission-denied optional financial/procurement sections; and
- genuinely empty source data.

It must not silently omit a Project or convert a failed read into a zero-valued portfolio KPI.

## 6. Decision

**Do not convert `apiGetExecutiveDashboardData()` in this increment.** A safe conversion depends on:
1. An accepted cross-Project employee identity contract (including collision handling and whether a global person registry is required).
2. An explicit per-Project source completeness/freshness/provenance policy for all dashboard metrics.
3. A defined CENTRAL Audit_Logs scope and redaction contract.
4. PROJECT-manifest-derived Phase 10 normalization for each Project, without active-workbook header inspection.
5. Explicit PROJECT-local Progress_Updates evidence passed to all progress projections.
6. Preservation of the existing response/UI contract, including explicit unavailable states and optional financial/procurement visibility.

These are architecture/aggregation decisions, not safe mechanical reader substitutions. No source, UI, permission, schema, test, live data, or deployment changes were made.

## 7. Related bounded audit — Project Register

`apiGetProjectRegisterData(filters)` was also checked as a candidate. It already:
- gates the Project_Register page using trusted CENTRAL-derived user context;
- reads CENTRAL Projects through the typed CENTRAL context;
- resolves each visible Project separately through the trusted PROJECT resolver;
- reads PROJECT Module, Activity, Task and Progress_Updates through typed context readers;
- passes each Project's own Progress_Updates evidence explicitly into the progress projection;
- fails closed on duplicate CENTRAL Project_ID values; and
- returns explicit per-Project UNAVAILABLE / PERMISSION_DENIED progress state instead of substituting zero.

Its UI caller is the Project Register loader in `SOURCE_CODE/index.html`. Because this path is already context-bound, no duplicate conversion or test increment was created. The existing per-Project unavailable-state behavior should remain visible to the UI; it must not be interpreted as valid zero progress.

## 8. Verification and next action

- Static source inspection only; no tests were run for this audit.
- No Apps Script runtime, browser, live Sheets/Drive/Script Properties, migration, merge, deployment, trigger or cutover operation occurred.
- Next: continue one bounded read-service audit at a time. Keep Executive Dashboard, Team Workload and Alert Thresholds deferred until the shared identity and portfolio provenance decisions are accepted. Do not modify generic readers globally.
