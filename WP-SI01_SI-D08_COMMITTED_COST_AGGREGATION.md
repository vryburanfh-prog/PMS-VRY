# SI-D08 — Canonical Financial Committed-Cost Aggregation

**Status:** Source-level implementation complete; Apps Script runtime and live-workbook acceptance remain pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `0ae095d76ed2ee71c57766631781115e2c542b72`

## 1. Defect and approved rule

The PMO snapshot calculator expected `Committed_Amount` in the Executive Dashboard project row and `portfolioCommitted` in the Executive summary, but neither value was supplied. Consequently, snapshot committed totals collapsed to zero.

The approved SI-D08 rule is to use **one Financial_Monitoring aggregation source**, permission-gated by `Financial_Monitoring.view`. The canonical field is `Committed_Amount`; the SI-D01-approved legacy physical alias is `Committed_Cost`. Procurement records are not a source for this metric. Do not infer committed costs from purchase orders or procurement line values without a separate approved business rule.

## 2. Shared committed aggregation contract

Added `summarizePhase10CommittedAmounts_(records, physicalHeaders)` as the single aggregation helper used by both the project-scoped Phase 10 Financial API and the Executive Dashboard.

- The physical header must contain `Committed_Amount` or the approved legacy alias `Committed_Cost`.
- Financial rows are normalized through the SI-D01 Phase 10 adapter before aggregation.
- A blank/zero committed value with an available, conflict-free field contributes zero; legitimate zero remains numeric zero.
- If the physical field is absent, a canonical/legacy alias conflict exists, or a populated value is nonnumeric, the helper returns `available: false`, `total: null`, and a reason code. It never silently substitutes zero for unavailable data.
- The helper reads only Financial_Monitoring records. Procurement rows are not consulted.

## 3. Executive, project and portfolio integration

`apiGetExecutiveDashboardData` now:

- reads Financial_Monitoring rows only when the caller has `Financial_Monitoring.view`;
- exposes `Committed_Amount`, `Committed_Available` and an unavailable reason on each project row;
- exposes `portfolioCommitted`, `committedAvailable` and an unavailable reason in the portfolio summary;
- returns null/unavailable rather than zero when finance access is denied, the physical committed field is absent, a canonical/legacy conflict exists, or a value is invalid;
- keeps project and portfolio committed totals scoped to visible Projects and Finance rows.

`apiGetProcurementFinancialData` uses the same helper for its project financial rows and summary, so the Financial module does not display an artificial zero when the field is unavailable. The Executive report and Unified PMO Digest now include committed totals and preserve the unavailable/restricted state.

## 4. PMO snapshot and UI consumers

- `computePhase19CurrentMetrics_(pid)` carries a numeric zero when committed data is available and genuinely zero; it carries null when unavailable.
- `apiCapturePmoSnapshot` persists the null value as blank/unavailable rather than coercing it to zero. Existing historical snapshots are not rewritten.
- The snapshot modal shows Current Committed and renders unavailable explicitly.
- Financial and weekly/handover report templates show “Unavailable” when committed is null, while still displaying `0.00` for a valid zero.
- Archived snapshot history now displays the stored `Total_Committed` column and labels blank historical values as unavailable.
- The Procurement/Financial summary card displays “Unavailable” when the shared Financial field contract cannot supply a committed total.

No schema/header change was made; `PMO_Snapshots.Total_Committed` already exists.

## 5. Regression evidence

Expanded `tests/project_progress_integrity.test.js` to cover:

- canonical `Committed_Amount` and legacy `Committed_Cost` availability;
- valid zero totals, missing physical header, alias conflict and nonnumeric values;
- project and portfolio committed totals from Financial_Monitoring only (a deliberately large Procurement committed-like value is ignored);
- permission-denied behavior without reading Financial_Monitoring;
- unavailable versus zero in project snapshots, portfolio snapshots, Executive reports and PMO templates;
- snapshot capture preserving null/blank committed data rather than writing zero;
- project-scoped Phase 10 Financial API parity with the shared helper;
- whole Code.gs syntax parsing.

**Project Progress Integrity Regression:** 24 passed, 0 failed (run 50479203282).  
**WP-SI01 Consolidated Source Regression:** 215 passed, 0 failed (run 50479434574; commit `0ae095d76ed2ee71c57766631781115e2c542b72`).

The consolidated run executes Database Schema and Phase 10 adapter, Composite Permission, WBS Leaf, WBS Consumer Parity, Project Progress, Weekly Report, Dependency/Archive Recovery and Database Import Preflight suites together.

## 6. Boundaries

No live Google Sheets read/write, snapshot capture, Apps Script runtime, browser, identity/role or production acceptance was performed. No physical schema/header migration, historical rewrite, deployment, merge, paid service or destructive test occurred. The implementation is source-level and regression-verified only.
