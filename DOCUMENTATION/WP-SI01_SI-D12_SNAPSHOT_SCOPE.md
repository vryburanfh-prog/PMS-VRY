# SI-D12 — Project Snapshot Zero-Value Scope

**Status:** Source-level implementation complete; Apps Script runtime and live-workbook acceptance remain pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Implementation commit:** `d9cfeb766f6dfb7c8ccfa1a955e27ab1e48e4bad`

## 1. Defect and approved rule

The prior snapshot calculator treated a selected project's zero budget and zero actual spend as a signal to use portfolio totals. A legitimate zero-value project could therefore receive unrelated portfolio-wide financial values in its project snapshot.

**Approved rule:** portfolio summary values are used only when the requested snapshot scope is explicitly portfolio-wide (blank Project_ID). A project-scoped snapshot must use the exact selected project's Executive Dashboard row. A missing project row is not a zero-value project and must not fall back to portfolio totals.

## 2. Implementation

Updated `computePhase19CurrentMetrics_(pid)`:

- Resolves the selected project against the authorized `apiGetExecutiveDashboardData(pid).projectRows` result before calculating downstream metrics.
- Throws an explicit error when a nonblank Project_ID is not present in the authorized Executive Dashboard result.
- Uses that project's Budget_Amount, Committed_Amount (when available), Actual_Spend and calculated budget variance even when budget and actual are both zero.
- Uses `summary.portfolioBudget`, `portfolioCommitted`, `portfolioActual` and `portfolioVariance` only in the explicit portfolio branch where `pid` is blank.
- Does not create a snapshot sheet or append a snapshot when the selected project cannot be resolved; the capture endpoint calculates metrics before calling `ensurePhase19Sheet_`.

No physical schema, snapshot header, historical snapshot, finance record or Project row was changed. SI-D08 remains separate: the Executive/portfolio source still does not provide the committed-cost aggregation required to populate committed totals reliably.

## 3. Regression evidence

Updated `tests/project_progress_integrity.test.js` with focused snapshot-scope cases:

1. A project with zero budget and zero actual retains zero values despite nonzero portfolio totals.
2. A project with nonzero values uses only its own values; blank portfolio scope uses portfolio totals.
3. A missing project row throws explicitly and blocks snapshot sheet creation.
4. Static contract assertion ensures portfolio totals are selected only by the explicit portfolio branch.

**Project Progress Integrity Regression:** 16 passed, 0 failed (run 50478090121; commit `737c0da0f017a76768e1aceeff3f1130f4a9353a`).

The composite-permission regression fixture was updated to supply an authorized project row before testing downstream permission denial; **Composite Permission Regression:** 16 passed, 0 failed (run 50478130534; commit `1ef361da985df730261fc56306f2a4fccaea7fbf`).

The other affected regression suites passed after the source change: Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. Combined current source-level evidence across eight workflows: **302 passed, 0 failed**.

## 4. Boundaries

No live Google Sheets read/write, snapshot capture, Apps Script runtime, browser, identity/role or production acceptance was performed. No physical schema change, historical rewrite, deployment, merge, paid service or destructive test occurred. This is source-level implementation and regression evidence only.
