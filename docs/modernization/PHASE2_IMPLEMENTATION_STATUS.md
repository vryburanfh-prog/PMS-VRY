# Phase 2 Implementation Status

**Checkpoint:** 2026-12-03  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/phase2-mainline`  
**Pull request:** [#104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104) — draft, not merged  
**Disposition:** Phase 2 implementation in progress; no deployment performed. Latest code-tested source commit: `06c12fd3d257cb1b7624e033bd44f84a571cecf0` (the subsequent commit only updates a regression-test expectation for the separate presentation template).

## What is implemented on this branch

- Dependency-free CPM and EVM calculation modules with validation and explicit unavailable states for undefined ratios or missing inputs.
- PMS-specific read-only adapters for Activities_Schedule, Schedule_Dependencies, Project_Baselines snapshots, weighted progress, Financial_Monitoring, Risks, Issues, and Milestones.
- Native Apps Script read-only endpoints:
  - `apiGetProjectControlsInputs(projectId)`
  - `apiGetPortfolioControlsSummary(filters)`
- CPM and approved-baseline snapshot quality summaries in Apps Script.
- Permission-aware Portfolio Project Controls Watchlist and per-project drill-down.
- Baseline drift, unbaselined activity, snapshot-only activity, overdue milestone, delayed activity, high/critical risk, open issue, over-budget, and over-commitment indicators.
- Deterministic read-only early-warning alerts per project, stable alert IDs, severity counts, and portfolio watchlist summaries. Informational data-coverage gaps are separated from actionable warnings; no alerts are persisted or emailed.
- Configurable weighted multi-dimension health scoring engine. Every metric direction, threshold, weight, and status-point mapping is explicit; the score is withheld if any configured metric is unavailable.
- Synthetic hand-calculated CPM staging fixture and regression tests.
- Authenticated API allowlist updates and portfolio KPI unavailable-state handling.
- WBS Schedule permission is enforced for portfolio progress fields and progress KPIs; rollups are unavailable unless every visible project has valid progress inputs.
- Denied schedule access now suppresses all schedule-derived report values, including baseline, progress, and delay metrics.
- Financial warning rules reject missing, negative, non-finite, or incomplete budget/commitment/actual-spend amounts instead of coercing them to zero. The Node project adapter applies the same unavailable-state rules.
- The Procurement & Financial Monitoring read-only API now preserves incomplete budget, committed, actual, variance, and burn values as null; portfolio totals are withheld if any required source amount is missing or invalid. Its UI displays unavailable amounts as an em dash and keeps genuine zero amounts distinct.
- Weighted progress requires complete, valid activity weights and 0–100 progress values; impossible calendar dates are rejected.
- Portfolio milestone warnings recognize Complete/Closed/Achieved statuses, validate actual calendar dates, and support Target_Date/Due_Date fallbacks. The Phase 2 portfolio controls view renders unavailable progress as an em dash rather than a fabricated 0%.
- Legacy project-overview progress displays were hardened: WBS weighted rows, earned-weight totals, overall completion donut, weekly narrative metrics, Gantt progress banner, Phase 8 progress KPIs, and the main portfolio progress chart now preserve missing/invalid/out-of-range progress as unavailable. Real zero remains valid. Invalid weight bases also withhold dependent earned-weight calculations.
- Apps Script project-overview and progress-report endpoints now preserve missing/invalid progress, WBS weight bases, and quantities as null instead of converting them to zero. The weekly earned-weight calculation is withheld when its required progress or weight inputs are unavailable.
- Added `tests/project-overview-progress-display.test.js`; the regression covers both browser calculations and server-side nullable helpers and is included in Project Controls, Project Health, and PMO Snapshot Integrity workflows.
- **Remaining legacy reporting gaps:** `Presentation.html` still has separate progress fallback-to-zero behavior. The legacy `apiGetExecutiveDashboardData` executive portfolio finance rollup still coerces incomplete financial amounts to zero and requires separate contract and consumer review before changing its output.

## Automated validation

Latest successful GitHub Actions runs for the current source changes (Project Controls/Health on `06c12fd3d257cb1b7624e033bd44f84a571cecf`; PMO Snapshot on the subsequent test-only commit `d64aab95b1b964bb1637040c6cb337b2527917e3`):

| Workflow | Run | Result |
|---|---:|---:|
| Project Controls Tests | [46925939801](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46925939801) | 88 passed, 0 failed |
| Project Health Tests | [46925939847](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46925939847) | 97 passed, 0 failed |
| PMO Snapshot Insert Integrity Tests | [46926070189](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46926070189) | 144 passed, 0 failed |

**All three workflows passed: 88 + 97 + 144 test executions, 0 failures.** Workflow suites overlap; this is not a unique-test count. These are GitHub Actions Node/mock/static regression results. They do not prove Apps Script deployment or live Google Sheets behavior.

## Calculation and data limitations

- CPM currently supports Finish-to-Start dependencies with zero lag only.
- CPM duration values are baseline working-day units; the engine does not apply a project workweek, weekend, holiday, resource calendar, or date conversion. The configured Apps Script project timezone is used for reporting cutoffs.
- The native Apps Script CPM summary and the Node CPM engine are separately implemented; the Node modules are not imported directly by Apps Script.
- The EVM calculation engine is tested, but live PMS PV and EV are deliberately not inferred. Existing budget, commitment, and actual-spend fields do not establish an approved time-phased cost baseline. SPI/CPI/EVM forecasts must remain unavailable until suitable approved baseline and control-period data exists.
- No cost-baseline schema migration, new persistent alert registry, scheduled notifications, or automatic threshold configuration is included in this checkpoint.
- Project and module access checks are enforced server-side. The dashboard is read-only.

## Outstanding Phase 2 work

1. Complete PR #104 review and final CI status verification; keep changes off `main` until review/approval.
2. Audit remaining legacy presentation/report and executive-finance paths. `Presentation.html` still has separate progress fallback-to-zero behavior; legacy `apiGetExecutiveDashboardData` and `apiGetProcurementFinancialData` still coerce incomplete financial amounts to zero. Do not treat those legacy paths as covered by the new strict project-controls adapter.
3. Extend CPM relationship/calendar support only with independently verified date and working-calendar rules.
4. Define approved time-phased cost baseline and control-period actual-cost source requirements before wiring EVM to live PMS records.
5. Approve organization-owned threshold, weight, direction and score-point configuration before enabling any numeric project-health score in the application. The generic scoring engine is implemented, but no production scoring policy is assumed.
6. Add persistent alert lifecycle, ownership/acknowledgment, aging, closure and audit design; do not enable email or scheduled notifications by default.
7. Extend baseline/current schedule comparison and forecast reporting without writing calculated values back to approved baseline or source records.
8. Prepare controlled staging validation using synthetic data, permission test accounts, and an isolated Apps Script + spreadsheet copy. Production remains out of scope.

## Safety boundary

No production Apps Script project, Google Sheet, Script Property, trigger, baseline, or deployment was modified. No schema migration or notification dispatch was performed. PR #104 remains draft and unmerged.

## Acceptance and governance documents

- [PHASE2_ACCEPTANCE_CHECKLIST.md](PHASE2_ACCEPTANCE_CHECKLIST.md) — repository, automated validation, staging, governance, and release gates.
- [PHASE2_ALERT_LIFECYCLE_DESIGN.md](PHASE2_ALERT_LIFECYCLE_DESIGN.md) — proposed persistent alert lifecycle; not implemented.
- [PHASE2_EVM_DATA_REQUIREMENTS.md](PHASE2_EVM_DATA_REQUIREMENTS.md) — required time-phased PV/EV/AC data contract; not yet available in the current PMS source schema.
